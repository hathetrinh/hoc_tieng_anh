"""Write nano-work/review.html, where a person flags wrong reference answers."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
PAGE = """<!doctype html><html lang="vi"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Duyệt 300 câu Daylish Nano</title>
<style>body{font:17px/1.5 system-ui;max-width:760px;margin:auto;padding:20px 16px 110px;background:#f5f5ec;color:#153b35}
h2{font-size:19px;margin:30px 0 8px}article{background:#fff;border:1px solid #dce4db;border-radius:14px;padding:12px 14px;margin:8px 0}
article.bad{border:2px solid #b3402a;background:#fff3ee}.a{font-weight:650}.ok{color:#126552}.tag{font-size:13px;color:#50665e}
button{font:inherit;border:1px solid #126552;background:#fff;color:#126552;border-radius:10px;padding:6px 12px;margin-top:6px}
textarea{display:none;width:100%;box-sizing:border-box;font:inherit;margin-top:8px;border-radius:8px;border:1px solid #adbeb7;padding:8px}
.bad textarea{display:block}footer{position:fixed;inset:auto 0 0;background:#153b35;color:#fff;padding:12px 16px;display:flex;gap:12px;align-items:center;justify-content:space-between}</style>
<h1>Duyệt 300 câu kiểm tra</h1>
<p>Dòng xanh là các câu trả lời được tính đúng. Chỉ bấm <b>Có vấn đề</b> khi đáp án sai, nhãn sai hoặc còn cách sửa khác cũng đúng, rồi ghi ngắn gọn. Câu không bấm được coi là ổn. Lựa chọn tự lưu trên trình duyệt này.</p>
<main></main><footer><span id="n"></span><button id="save">Tải kết quả</button></footer>
<script type="application/json" id="rows">@@ROWS@@</script><script>
const rows=JSON.parse(document.getElementById('rows').textContent),key='daylish-nano-review-1',
 notes=JSON.parse(localStorage.getItem(key)||'{}'),main=document.querySelector('main');
const LABEL={fit:'Trả lời đúng câu hỏi',time:'Sai thời điểm: chỉ gợi ý, không đổi thì',unrelated:'Lạc đề: giữ nguyên câu',unsure:'Không rõ ý: giữ nguyên câu'};
const el=(tag,cls,text)=>{const e=document.createElement(tag);e.className=cls||'';e.textContent=text||'';return e};
const keep=()=>{localStorage.setItem(key,JSON.stringify(notes));document.getElementById('n').textContent=Object.keys(notes).length+' câu có vấn đề'};
let last;for(const r of rows){if(r.question!==last){main.append(el('h2','',r.question));last=r.question}
 const c=el('article',r.id in notes?'bad':'');c.append(el('div','tag',LABEL[r.context]),el('div','a',r.answer));
 if(r.group==='correct')c.append(el('div','ok','✓ Câu đã đúng, giữ nguyên'));
 if(r.group==='error')r.accepted.forEach(t=>c.append(el('div','ok','→ '+t)));
 const t=el('textarea');t.placeholder='Sai ở đâu, hoặc câu nên là gì?';t.value=notes[r.id]||'';t.oninput=()=>{notes[r.id]=t.value;keep()};
 const b=el('button','','Có vấn đề');b.onclick=()=>{if(c.classList.toggle('bad'))notes[r.id]=t.value;else delete notes[r.id];keep()};
 c.append(b,t);main.append(c)}
document.getElementById('save').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(notes,null,1)],{type:'application/json'}));a.download='review.json';a.click()};keep();
</script></html>"""


def render(rows):
    return PAGE.replace("@@ROWS@@", json.dumps(rows, ensure_ascii=False).replace("<", "\\u003c"))


if __name__ == "__main__":
    lines = (ROOT / "tests/nano/test.jsonl").read_text().splitlines()
    output = ROOT / "nano-work/review.html"
    output.parent.mkdir(exist_ok=True)
    output.write_text(render([json.loads(line) for line in lines]))
    print(output)
