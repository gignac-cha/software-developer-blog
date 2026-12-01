#!/bin/sh
# Uploads every Markdown file in samples/posts to the R2 bucket as posts/<file>.
# Usage: sh scripts/upload-sample-posts.sh --local | --remote
set -eu

BUCKET_NAME="software-developer-blog-posts"
TARGET="${1:---local}"

for file in samples/posts/*.md; do
  key="posts/$(basename "$file")"
  pnpm exec wrangler r2 object put "$BUCKET_NAME/$key" \
    --file "$file" \
    --content-type "text/markdown; charset=utf-8" \
    "$TARGET"
done
