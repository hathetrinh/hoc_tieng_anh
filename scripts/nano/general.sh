#!/bin/sh
# Usage: scripts/nano/general.sh STEPS. Trains every weight on nano-work/general (made by general.py) and
# writes the stage-one model to nano-work/base-general. Then run: BASE=nano-work/base-general train.sh ...
set -eu
cd "$(dirname "$0")/../.."
steps=$1 out=nano-work/general-run
py=nano-work/.venv/bin/python
mkdir -p "$out"
# The published weights are bfloat16, too coarse for small full-weight updates.
[ -d nano-work/base-f32 ] || $py -m mlx_lm convert --hf-path nano-work/base --mlx-path nano-work/base-f32 --dtype float32
$py -m mlx_lm lora --config scripts/nano/general.yaml --train --model nano-work/base-f32 \
  --data nano-work/general --iters "$steps" --adapter-path "$out/adapter" > "$out/train.log" 2>&1 \
  || { tail -20 "$out/train.log"; echo "training failed"; exit 1; }
rm -rf nano-work/base-general
$py -m mlx_lm fuse --model nano-work/base-f32 --adapter-path "$out/adapter" --save-path nano-work/base-general
