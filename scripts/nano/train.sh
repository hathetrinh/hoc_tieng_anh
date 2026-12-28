#!/bin/sh
# Usage: scripts/nano/train.sh NAME DATA_FOLDER STEPS
# Needs nano-work/.venv (mlx-lm 0.32.2, torch 2.16.0, transformers 5.27.1, gguf 0.19.0), the
# HuggingFaceTB/SmolLM2-360M-Instruct files in nano-work/base, and llama.cpp 5ddea817 in nano-work/llama.cpp.
# Set BASE to another model folder to train a different student.
set -eu
cd "$(dirname "$0")/../.."
name=$1 data=$2 steps=$3 out=nano-work/$1
py=nano-work/.venv/bin/python
mkdir -p "$out"
$py -m mlx_lm lora --config scripts/nano/lora.yaml --train --model "${BASE:-nano-work/base}" \
  --data "$data" --iters "$steps" --adapter-path "$out/adapter" > "$out/train.log" 2>&1 \
  || { tail -20 "$out/train.log"; echo "training failed"; exit 1; }
# Keep the saved checkpoint with the lowest validation loss. The test set plays no part in this choice.
best=$($py scripts/nano/best.py "$out/train.log")
echo "best checkpoint: $best"
cp "$out/adapter/${best}_adapters.safetensors" "$out/adapter/adapters.safetensors"
# The other checkpoints of this run take about 2 GB and are no longer needed.
rm -f "$out"/adapter/0*_adapters.safetensors
sh scripts/nano/export.sh "$name"
