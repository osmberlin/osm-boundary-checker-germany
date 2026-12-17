#!/usr/bin/env bash
# Installs the pinned manby release (Linux) into /usr/local/bin. Used by data-refresh.yml and
# .cursor/cloud/install-processing-tools.sh. When you bump the version, copy the checksums from the
# SHA256SUMS file of the release and compare the tiles of a few datasets with the previous version.
set -euo pipefail

MANBY_VERSION='0.2.10'

case "$(uname -s)-$(uname -m)" in
  Linux-x86_64)
    target='x86_64-unknown-linux-gnu'
    sha256='a1bcc488a48ae650171e34045463135a3a33aeb2fcf3eb9dbf6a760c7806f9aa'
    ;;
  Linux-aarch64)
    target='aarch64-unknown-linux-gnu'
    sha256='d4c2837fc6bb1d1642985016756a49bf962569e07bebe9039e11ba82b4623e59'
    ;;
  *)
    echo "No pinned manby binary for $(uname -s)-$(uname -m); see README.md, Prerequisites." >&2
    exit 1
    ;;
esac

tmp_dir="$(mktemp -d)"
trap 'rm -rf "$tmp_dir"' EXIT

archive="manby-${target}.tar.gz"
curl -fsSL --retry 3 -o "$tmp_dir/$archive" \
  "https://github.com/birkskyum/manby/releases/download/v${MANBY_VERSION}/${archive}"
echo "${sha256}  ${tmp_dir}/${archive}" | sha256sum --check --quiet
tar -xzf "$tmp_dir/$archive" -C "$tmp_dir"
sudo install -m 0755 "$tmp_dir/manby-${target}/manby" /usr/local/bin/manby
manby --version
