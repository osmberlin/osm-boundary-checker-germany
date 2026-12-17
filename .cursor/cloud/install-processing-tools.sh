#!/usr/bin/env bash
set -euo pipefail

sudo apt-get update
sudo DEBIAN_FRONTEND=noninteractive apt-get install -y osmium-tool gdal-bin unzip
bash "$(dirname "${BASH_SOURCE[0]}")/../../scripts/ci/install-manby.sh"

echo "Processing tools installed: osmium-tool, gdal-bin (ogr2ogr), manby, unzip"
