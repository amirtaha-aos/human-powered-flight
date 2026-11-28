#!/bin/sh
set -eu
cd "$(dirname "$0")"
exec python3 -B hpa3d/app.py --port 0
