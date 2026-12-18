#!/usr/bin/env bash
# Real image and volume rehearsal. Only disposable resources are touched.
set -euo pipefail
cd "$(dirname "$0")/.."
suffix="$(node -e 'process.stdout.write(require("node:crypto").randomBytes(8).toString("hex"))')"
name="omnisocial-qa-$suffix"
volume="$name-db"
image="omnisocial-qa:$suffix"
fixture="$(mktemp -d)"
chmod 700 "$fixture"
cleanup() {
  docker rm -f "$name" >/dev/null 2>&1 || true
  docker volume rm "$volume" >/dev/null 2>&1 || true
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
docker volume create "$volume" >/dev/null
boot() {
  docker run --detach --name "$name" --network none --env-file "$fixture/runtime.env" \
    --env OMNI_HOSTED_UI=1 --env OMNI_SCHEDULER_MODE=off --env "ALLOW_REGISTRATION=$1" \
    --env HOST=127.0.0.1 --env OMNI_QUIET_LOG=1 \
    --mount "type=volume,source=$volume,target=/data" "$image" >/dev/null
  for _ in {1..45}; do
    if docker exec "$name" node -e 'fetch("http://127.0.0.1:3000/health").then(r=>{if(!r.ok)process.exit(1)}).catch(()=>process.exit(1))' 2>/dev/null; then return; fi
    sleep 1
  done
  echo "Disposable container never became healthy." >&2
  docker logs "$name" >&2
  return 1
}
boot 1
docker exec -i "$name" node - create <scripts/qa_docker_volume_fixture.cjs >"$fixture/state.json"
docker stop --time 15 "$name" >/dev/null
docker rm "$name" >/dev/null
boot 0
docker exec -i "$name" node - verify "$(cat "$fixture/state.json")" <scripts/qa_docker_volume_fixture.cjs
