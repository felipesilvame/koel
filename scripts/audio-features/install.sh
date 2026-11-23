#!/usr/bin/env bash
#
# Sets up what scripts/analyze_track.py needs: a virtual environment with Essentia, and the models.
# Safe to run again, e.g. after a Python upgrade breaks the environment.
#
#   sudo scripts/audio-features/install.sh [target directory]
#
# The models are MTG-UPF's, for non-commercial use (CC BY-NC-SA 4.0): https://essentia.upf.edu/models/
set -euo pipefail

VENV_DIR="${1:-/opt/koel-mir-venv}"
MODELS_URL="https://essentia.upf.edu/models"
SOURCE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
MODELS_DIR="$VENV_DIR/models"

is_intact() {
  [[ -f "$2" ]] && echo "$1  $2" | sha256sum --check --status
}

if ! python3 -c 'import ensurepip' 2> /dev/null; then
  apt-get update
  apt-get install --yes python3-venv
fi

if [[ -f "$VENV_DIR/pyvenv.cfg" ]]; then
  python3 -m venv --upgrade "$VENV_DIR"
  "$VENV_DIR/bin/python" -m ensurepip --upgrade
else
  python3 -m venv "$VENV_DIR"
fi

"$VENV_DIR/bin/python" -m pip install --only-binary :all: --requirement "$SOURCE_DIR/requirements.txt"

mkdir -p "$MODELS_DIR"

while read -r checksum path; do
  model="$MODELS_DIR/$(basename "$path")"

  if is_intact "$checksum" "$model"; then
    continue
  fi

  echo "Downloading $(basename "$path")"
  curl --fail --silent --show-error --location --retry 3 "$MODELS_URL/$path" --output "$model.part"

  if ! is_intact "$checksum" "$model.part"; then
    echo "$(basename "$path") is not the file this version of Koel was tested with." >&2
    exit 1
  fi

  mv "$model.part" "$model"
done < "$SOURCE_DIR/models.sha256"

chmod -R a+rX "$VENV_DIR"

"$VENV_DIR/bin/python" -c 'import essentia.standard' 2> /dev/null
echo "Ready: $VENV_DIR"
