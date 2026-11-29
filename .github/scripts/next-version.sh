#!/usr/bin/env bash
# Prints the next version tag, using the vMAJOR.MINOR tags that already exist in this checkout.
#   - no tags yet:      v1.1
#   - normal update:    same major, minor + 1   (v1.4 -> v1.5)
#   - BUMP=major:       next major, minor 1     (v1.5 -> v2.1)
set -euo pipefail
last=$(git tag -l 'v[0-9]*.[0-9]*' | grep -E '^v[0-9]+\.[0-9]+$' | sort -V | tail -n1 || true)
if [ -z "$last" ]; then echo "v1.1"; exit 0; fi
major=${last#v}; major=${major%%.*}
minor=${last##*.}
if [ "${BUMP:-minor}" = "major" ]; then echo "v$((major + 1)).1"; else echo "v${major}.$((minor + 1))"; fi
