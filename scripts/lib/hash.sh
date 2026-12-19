#!/usr/bin/env bash

ballshow_hash_file() {
    local target_file="$1"

    if command -v sha256sum >/dev/null 2>&1; then
        sha256sum "$target_file" | awk '{print $1}'
        return
    fi

    if command -v shasum >/dev/null 2>&1; then
        shasum -a 256 "$target_file" | awk '{print $1}'
        return
    fi

    printf '%s\n' ""
}
