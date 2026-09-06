#!/bin/bash
set -e

requested_version=$1
npm version "$requested_version" --no-git-tag-version >/dev/null
version=$(node -p "require('./package.json').version")
update_text="## $version\n\nGenerated from schema version $schema_version.\n"
sed -i "6i$update_text" CHANGELOG.md
