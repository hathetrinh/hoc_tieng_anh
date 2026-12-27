#!/bin/sh
# Usage: scripts/nano/export.sh NAME. Fuses the adapter and creates Ollama models NAME:q8 and NAME:q4.
# llama-quantize comes from: cmake -S nano-work/llama.cpp -B nano-work/llama-build && cmake --build ... --target llama-quantize
# Set BASE to another model folder to train a different student.
set -eu
cd "$(dirname "$0")/../.."
name=$1 out=nano-work/$1
py=nano-work/.venv/bin/python
$py -m mlx_lm fuse --model "${BASE:-nano-work/base}" --adapter-path "$out/adapter" --save-path "$out/fused"
$py nano-work/llama.cpp/convert_hf_to_gguf.py "$out/fused" --outtype f16 --outfile "$out/f16.gguf"
$py nano-work/llama.cpp/convert_hf_to_gguf.py "$out/fused" --outtype q8_0 --outfile "$out/q8.gguf"
nano-work/llama-build/bin/llama-quantize "$out/f16.gguf" "$out/q4.gguf" Q4_K_M
modelfile() {
  printf 'FROM %s\nTEMPLATE """{{ range .Messages }}<|im_start|>{{ .Role }}\n{{ .Content }}<|im_end|>\n{{ end }}<|im_start|>assistant\n"""\nPARAMETER stop <|im_end|>\n' "$1"
}
modelfile ./q8.gguf > "$out/Modelfile.q8"
modelfile ./q4.gguf > "$out/Modelfile.q4"
ollama create "$name:q8" -f "$out/Modelfile.q8"
ollama create "$name:q4" -f "$out/Modelfile.q4"
rm "$out/f16.gguf"
