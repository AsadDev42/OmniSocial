#!/usr/bin/env bash
# Real image, volume and SQLite snapshot rehearsal. Only disposable resources are touched.
set -euo pipefail
cd "$(dirname "$0")/.."
suffix="$(node -e 'process.stdout.write(require("node:crypto").randomBytes(8).toString("hex"))')"
name="omnisocial-qa-$suffix"
volume="$name-db"
backup_volume="$name-backup"
restore_volume="$name-restore"
image="omnisocial-qa:$suffix"
fixture="$(mktemp -d)"
chmod 700 "$fixture"
cleanup() {
  docker rm -f "$name" >/dev/null 2>&1 || true
  docker volume rm "$volume" "$backup_volume" "$restore_volume" >/dev/null 2>&1 || true
  docker image rm "$image" >/dev/null 2>&1 || true
  rm -f -- "$fixture/runtime.env" "$fixture/state.json"
  rmdir -- "$fixture"
}
trap cleanup EXIT
umask 077
node - <<'JS' >"$fixture/runtime.env"
const {randomBytes}=require('node:crypto');
for(const key of ['JWT_SECRET','TOKEN_ENCRYPTION_KEY'])
  console.log(key+'='+randomBytes(32).toString('hex'));
JS
docker build --tag "$image" .
for scratch_volume in "$volume" "$backup_volume" "$restore_volume"; do
  docker volume create "$scratch_volume" >/dev/null
done
boot() {
  docker run --detach --name "$name" --network none --env-file "$fixture/runtime.env" \
    --env OMNI_HOSTED_UI=1 --env OMNI_SCHEDULER_MODE=off --env "ALLOW_REGISTRATION=$1" \
    --env HOST=127.0.0.1 --env OMNI_QUIET_LOG=1 \
    --mount "type=volume,source=$2,target=/data" "$image" >/dev/null
  for _ in {1..45}; do
    if docker exec "$name" node -e 'fetch("http://127.0.0.1:3000/health").then(r=>{if(!r.ok)process.exit(1)}).catch(()=>process.exit(1))' 2>/dev/null; then return; fi
    sleep 1
  done
  echo "Disposable container never became healthy." >&2
  docker logs "$name" >&2
  return 1
}
# Hosts mount a disk that belongs to root. The container must take it over and then drop root.
docker run --rm --network none --mount "type=volume,source=$volume,target=/data" "$image" \
  sh -c "mkdir /data/lost+found && chown -R 0:0 /data && chmod 700 /data/lost+found"
boot first "$volume"
server_uid="$(docker exec "$name" sh -c "awk '/^Uid:/{print \$2, \$3}' /proc/1/status")"
if [[ "$server_uid" != "1000 1000" ]]; then
  echo "The server must not run as root (uid $server_uid)." >&2
  exit 1
fi
docker exec -i "$name" node - create <scripts/qa_docker_volume_fixture.cjs >"$fixture/state.json"
docker stop --time 15 "$name" >/dev/null
docker rm "$name" >/dev/null
boot 0 "$volume"
docker exec -i "$name" node - verify "$(cat "$fixture/state.json")" <scripts/qa_docker_volume_fixture.cjs

docker stop --time 15 "$name" >/dev/null
docker rm "$name" >/dev/null

# SQLite can need a shared-memory sidecar when opening a WAL database.
# This is a stopped disposable source volume; the snapshot CLI opens its
# database read-only. The checkpoint is mounted read-only for restoration.
docker run --rm --network none \
  --mount "type=volume,source=$volume,target=/source" \
  --mount "type=volume,source=$backup_volume,target=/data" "$image" \
  node backend/scripts/snapshot-sqlite.cjs \
  --source /source/omnisocial.sqlite --out /data/checkpoint.sqlite

restore_checkpoint() {
  docker run --rm --network none \
    --mount "type=volume,source=$backup_volume,target=/backup,readonly" \
    --mount "type=volume,source=$restore_volume,target=/data" "$image" \
    node backend/scripts/snapshot-sqlite.cjs \
    --source /backup/checkpoint.sqlite --out /data/omnisocial.sqlite
}
restore_checkpoint
if second_restore="$(restore_checkpoint 2>&1)"; then
  echo "Restore unexpectedly overwrote its existing destination." >&2
  exit 1
fi
if [[ "$second_restore" != *"Destination already exists. Choose a new path."* ]]; then
  printf '%s\n' "$second_restore" >&2
  exit 1
fi

# Only the recovered volume is attached. This cannot read the original database.
boot 0 "$restore_volume"
docker exec -i "$name" node - restore "$(cat "$fixture/state.json")" <scripts/qa_docker_volume_fixture.cjs
