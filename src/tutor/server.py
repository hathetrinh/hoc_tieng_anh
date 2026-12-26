from functools import partial
import ipaddress
import json
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import re
import secrets
import subprocess
import sys
from threading import BoundedSemaphore
from urllib.request import urlopen

if __package__:
    from .dictionary import compact_entry, lookup, parse_lookup
    from .skills import ACTIVE, QUESTION, grade
else:
    from dictionary import compact_entry, lookup, parse_lookup
    from skills import ACTIVE, QUESTION, grade

MODEL = "qwen3:4b"
TOKEN = secrets.token_urlsafe(16)
SLOT = BoundedSemaphore(1)
# Pass learner text through stdin, never as executable JavaScript.
DETECT_LANGUAGE = """
ObjC.import("NaturalLanguage")
const data = $.NSFileHandle.fileHandleWithStandardInput.readDataToEndOfFile
const text = $.NSString.alloc.initWithDataEncoding(data, $.NSUTF8StringEncoding)
ObjC.unwrap($.NLLanguageRecognizer.dominantLanguageForString(text)) || "und"
"""


def is_english(sentence):
    # Mask accented proper names after English prepositions for detection only.
    sample = re.sub(
        r"\b(?i:in|from|to|at|near)\s+([A-ZĐ]\w*(?:\s+[A-ZĐ]\w*)*)",
        lambda m: m[0].replace(m[1], "London")
        if not m[1].isascii() and all(w.istitle() for w in m[1].split()) else m[0],
        sentence,
    )
    result = subprocess.run(
        ["/usr/bin/osascript", "-l", "JavaScript", "-e", DETECT_LANGUAGE],
        input=sample.encode(), stdout=subprocess.PIPE, timeout=5, check=True,
    )
    return result.stdout.strip() == b"en"


def ask_model(sentence, prompt, schema, limit, *, model=None):
    body = json.dumps({
        "model": model or MODEL, "stream": False, "think": False,
        "format": schema,
        "options": {"num_predict": limit, "temperature": 0},
        "messages": [{"role": "system", "content": prompt},
                     {"role": "user", "content": sentence}],
    }).encode()
    with urlopen("http://127.0.0.1:11434/api/chat", body, timeout=90) as response:
        return json.loads(json.load(response)["message"]["content"])


def tutor(sentence, version=None):
    if not is_english(sentence):
        return {"original": sentence, "context": "language", "correction": "", "edits": [], "kind": "none"}

    return grade(sentence, ask_model, version or ACTIVE[MODEL])


def dictionary_entry(word, context):
    try:
        result = lookup(word, context, ask_model)
    except (ValueError, TypeError, KeyError):
        if MODEL != "qwen3:0.6b":
            raise
        result = {"source": "missing"}
    if result["source"] == "local":
        return result
    used = MODEL
    if MODEL == "qwen3:0.6b" and result["source"] == "missing":
        used = "qwen3:4b"
        result = compact_entry(word, context, partial(ask_model, model=used))
    return dict(result, model=used)


class Handler(BaseHTTPRequestHandler):
    def reply(self, status, data, mime="text/plain"):
        body = data.encode()
        self.send_response(status)
        self.send_header("Content-Type", mime + "; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def setup(self):
        super().setup()
        self.connection.settimeout(10)

    def do_GET(self):
        if self.path != "/":
            return self.reply(404, "")
        self.reply(200, Path(__file__).with_name("index.html").read_text().replace("{{MODEL}}", MODEL).replace("{{QUESTION}}", QUESTION), "text/html")

    def do_POST(self):
        if self.path not in ("/practice", "/dictionary"):
            return self.reply(404, "")
        if not secrets.compare_digest(self.headers.get("Authorization", "").encode(),
                                      f"Bearer {TOKEN}".encode()):
            return self.reply(403, "Mở lại đường dẫn đầy đủ từ Mac.")
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if not 0 < size <= (4096 if self.path == "/dictionary" else 2000):
                raise ValueError
            sentence = self.rfile.read(size).decode().strip()
            if self.path == "/dictionary":
                try:
                    word, context = parse_lookup(sentence)
                except ValueError:
                    return self.reply(400, "Nhập từ hoặc cụm từ tiếng Anh tối đa 60 ký tự.")
            elif not 0 < len(sentence) <= 500:
                raise ValueError
        except ValueError:
            return self.reply(400, "Nhập từ 1 đến 500 ký tự.")
        if not SLOT.acquire(False):
            return self.reply(429, "Gia sư đang bận. Thử lại sau nhé.")
        try:
            data = dictionary_entry(word, context) if self.path == "/dictionary" else tutor(sentence)
            self.reply(200, json.dumps(data, ensure_ascii=False), "application/json")
        except subprocess.SubprocessError:
            self.reply(503, "Không kiểm tra được ngôn ngữ. Hãy thử lại.")
        except (OSError, ValueError, TypeError, KeyError):
            self.reply(503, "Không nhận được phản hồi từ Ollama.")
        finally:
            SLOT.release()


if __name__ == "__main__":
    host = ipaddress.IPv4Address(sys.argv[1])
    if not host.is_private or host.is_unspecified:
        sys.exit("Cần địa chỉ mạng nội bộ.")
    port = 8765
    if sys.argv[2:] == ["--lite"]:
        MODEL = "qwen3:0.6b"
        port = 8766
    with ThreadingHTTPServer((str(host), port), Handler) as server:
        print(f"http://{host}:{port}/#{TOKEN}", flush=True)
        server.serve_forever()
