#!/bin/bash
# Draft, not in the game: Blackline, the dark suit for Reid. Builds suit_blackline.bin, _far.bin and .json into the folder given as the first word.
#   PY=<python with bpy, numpy, scipy, scikit-image>  bash build.sh <output folder> [keep]
# Needs the tools folder of the game (suit_flesh.py and what it reads). keep: only the hard parts anew, the cloth of the last run. About two to four minutes.
# hero_night.py: body, plates, wings. hero_heads.py: the heads, `rescue` is his. suit_blackline.py puts the two together. halflight_night_wip.*: the first version with the closed helmet.
# blades.json: the twelve blades of the wings for the code of the suit: joints, axis, angles shut, half open and open, the light, how they lie when he crouches.
set -e
here="$(cd "$(dirname "$0")" && pwd)"; out="$(mkdir -p "$1" && cd "$1" && pwd)"; shift
export CAST_OUT="$out" CAST_CACHE="${CAST_CACHE:-$out}" HERO_CACHE="${HERO_CACHE:-$out}" SUIT_GRID="${SUIT_GRID:-.004}" RAYS="${RAYS:-24}" PYTHONPATH="$here/../../../tools"
cd "$here/../../../tools"; "${PY:-python3}" -W ignore "$here/suit_blackline.py" "$@"
