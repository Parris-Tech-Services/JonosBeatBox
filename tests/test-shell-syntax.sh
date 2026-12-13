#!/usr/bin/env bash
set -euo pipefail

root=$(cd "$(dirname "$0")/.." && pwd)
count=0
while IFS= read -r -d '' script; do
  bash -n "$script"
  count=$((count + 1))
done < <(find "$root" -type f -name '*.sh' -not -path '*/.git/*' -print0)
printf 'Shell syntax: %s scripts passed\n' "$count"
