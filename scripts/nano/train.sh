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
  --data "$data" --iters "$steps" --adapter-path "$out/adapter"
sh scripts/nano/export.sh "$name"
