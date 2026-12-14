#!/bin/sh
# Project-only installer for explicitly approved, pinned sources.
set -eu
root=$(CDPATH='' cd -- "$(dirname -- "$0")/../.." && pwd)
cd "$root"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT HUP INT TERM
install_source() {
  name=$1 url=$2 ref=$3
  git init -q "$tmp/$name"
  git -C "$tmp/$name" fetch -q --depth=1 "$url" "$ref"
  actual=$(git -C "$tmp/$name" rev-parse FETCH_HEAD)
  test "$actual" = "$ref"
  git -C "$tmp/$name" checkout -q --detach "$ref"
}
copy_skill() {
  source=$1 target=".agents/skills/$(basename "$1")"
  if [ -d "$target" ]; then
    diff -qr -x __pycache__ "$source" "$target" >/dev/null || {
      printf 'Not overwriting a different installed skill: %s\n' "$target" >&2
      return 1
    }
  else
    cp -R "$source" "$target"
  fi
}
mkdir -p .agents/skills
install_source superpowers https://github.com/obra/superpowers.git 522986dabe61efd8bee711a6ffe30df679cf6195
for source in "$tmp/superpowers/skills/"*; do
  [ -f "$source/SKILL.md" ] && copy_skill "$source"
done
install_source ui-ux https://github.com/nextlevelbuilder/ui-ux-pro-max-skill.git dc798091282c826f85948d65968ac75492e62b9d
copy_skill "$tmp/ui-ux/.claude/skills/ui-ux-pro-max"
npm ci --prefix tools/product-workflow --ignore-scripts --no-audit --no-fund
OPENSPEC_TELEMETRY=0 DO_NOT_TRACK=1 tools/product-workflow/node_modules/.bin/openspec init --scope project --tools codex --language en --no-animation .
