#!/bin/bash
REPO_DIR="/Users/choewonjun/Desktop/포폴/포폴메인화면"
GIT="/usr/bin/git"
FSWATCH="/opt/homebrew/bin/fswatch"

cd "$REPO_DIR" || exit 1

"$FSWATCH" -o -l 2 --exclude '\.git' "$REPO_DIR" | while read -r _; do
    cd "$REPO_DIR" || exit 1
    if [ -n "$("$GIT" status --porcelain)" ]; then
        "$GIT" add -A
        "$GIT" commit -q -m "자동 저장: $(date '+%Y-%m-%d %H:%M:%S')"
        "$GIT" push -q origin main
    fi
done
