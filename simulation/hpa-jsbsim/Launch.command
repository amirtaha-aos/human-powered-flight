#!/bin/zsh
set -e
TASK_SIM_DIR="$(cd -- "$(dirname -- "$0")" && pwd)"
if [[ -x "$TASK_SIM_DIR/../../.venv/bin/python" ]]; then
  exec "$TASK_SIM_DIR/../../.venv/bin/python" "$TASK_SIM_DIR/serve.py" --port 0 --open
else
  exec python3 "$TASK_SIM_DIR/serve.py" --port 0 --open
fi
