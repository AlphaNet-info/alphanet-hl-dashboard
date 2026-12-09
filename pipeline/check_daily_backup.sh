#!/bin/bash
# Local fallback for delayed hosted schedules. Credentials stay in gh's keychain.
set -eu -o pipefail
export PATH="/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin"
repo=AlphaNet-info/alphanet-hl-dashboard
workflow=update-data.yml
day=$(date -u -v-1d +%F)
# Allow the cloud job 45 minutes after UTC midnight.
if [[ $(date -u +%H%M) < 0045 ]]; then exit 0; fi
last=$(curl -fsS --retry 2 --max-time 20 https://alphanet-hl-dashboard.vercel.app/data/health.json | /usr/bin/python3 -c 'import json,sys; print(json.load(sys.stdin)["last_day"])')
[[ "$last" < "$day" ]] || exit 0
GH_TOKEN=$(gh auth token --user AlphaNet-info)
export GH_TOKEN
# If data is already committed, let publication finish; don't recollect it.
remote=$(gh api "repos/$repo/contents/data/health.json?ref=main" -H 'Accept: application/vnd.github.raw+json' | /usr/bin/python3 -c 'import json,sys;print(json.load(sys.stdin)["last_day"])')
[[ "$remote" < "$day" ]] || exit 0
busy=$(gh run list -R "$repo" --workflow "$workflow" --limit 20 --json status --jq '[.[] | select(.status != "completed")] | length')
[[ "$busy" == 0 ]] || exit 0
gh workflow run "$workflow" -R "$repo" --ref main
