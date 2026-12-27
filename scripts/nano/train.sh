#!/bin/sh
# Usage: scripts/nano/train.sh NAME DATA_FOLDER STEPS
# Needs nano-work/.venv (mlx-lm 0.32.2, torch 2.16.0, transformers 5.27.1, gguf 0.19.0), the
# HuggingFaceTB/SmolLM2-360M-Instruct files in nano-work/base, and llama.cpp 5ddea817 in nano-work/llama.cpp.
set -eu
cd "$(dirname "$0")/../.."
name=$1 data=$2 steps=$3 out=nano-work/$1
py=nano-work/.venv/bin/python
mkdir -p "$out"
$py -m mlx_lm lora --config scripts/nano/lora.yaml --train --model nano-work/base \
  --data "$data" --iters "$steps" --adapter-path "$out/adapter" 2>&1 | tee "$out/train.log"
# Keep the saved checkpoint with the lowest validation loss. The test set plays no part in this choice.
best=$(awk '/Val loss/ { step=$2; sub(":", "", step); for (i = 1; i <= NF; i++) if ($i == "loss") loss=$(i+1) + 0
  if (step % 200 == 0 && (min == "" || loss < min)) { min=loss; at=step } } END { printf "%07d", at }' "$out/train.log")
echo "best checkpoint: $best"
if [ -f "$out/adapter/${best}_adapters.safetensors" ]; then
  cp "$out/adapter/${best}_adapters.safetensors" "$out/adapter/adapters.safetensors"
fi
sh scripts/nano/export.sh "$name"
