#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"
message="${1:-fix: harden browser configuration and setup checks}"
branch="$(git branch --show-current)"

git add -A
git commit -m "$message"
git push -u origin "$branch"
