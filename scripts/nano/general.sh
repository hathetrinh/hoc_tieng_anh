#!/bin/sh
# Usage: scripts/nano/general.sh STEPS. Trains every weight on nano-work/general (made by general.py) and
# writes the stage-one model to nano-work/base-general. Then run: BASE=nano-work/base-general train.sh ...
# FROM, DATA and TO continue from another stage-one model, on another folder, into another model folder.
set -eu
cd "$(dirname "$0")/../.."
steps=$1 from=${FROM:-nano-work/base-f32} data=${DATA:-nano-work/general} to=${TO:-nano-work/base-general}
out=$to-run
py=nano-work/.venv/bin/python
mkdir -p "$out"
# The published weights are bfloat16, too coarse for small full-weight updates.
[ -d nano-work/base-f32 ] || $py -m mlx_lm convert --hf-path nano-work/base --mlx-path nano-work/base-f32 --dtype float32
$py -m mlx_lm lora --config scripts/nano/general.yaml --train --model "$from" \
  --data "$data" --iters "$steps" --adapter-path "$out/adapter" > "$out/train.log" 2>&1 \
  || { tail -20 "$out/train.log"; echo "training failed"; exit 1; }
rm -rf "$to"
$py -m mlx_lm fuse --model "$from" --adapter-path "$out/adapter" --save-path "$to"
