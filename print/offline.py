"""Build a self-contained interview copy from an explicit set of public files."""
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
import html
import posixpath as path
import re
import markdown

ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / "docs"
SITE = "https://hicojuxy.github.io/ai-pm-portfolio/"
GIT = "https://github.com/hicojuxy/ai-pm-portfolio"
ARTICLES = {
    "cases/patchlens.md": "01　问答需求与验收",
    "cases/atuan.md": "02　工作助手与确认",
    "cases/punpun.md": "03　首次使用与计时",
    "research/discovery.md": "04　用户研究与竞品",
    "experiments/protocol.md": "05　实验预设条件",
    "experiments/README.md": "06　逐题结果与复核",
    "analytics/README.md": "07　埋点与 SQL",
    "research/pilot.md": "08　试点与成本",
}
PUBLIC = ["index.html", "review.html", "pilot.html", "portfolio.pdf", "home.js",
          "study.html", "study.css", "study.js",
          "review.js", "pilot.js", "evidence.js", "style.css", "review.css", "sample.json",
          "examples/registration.html", "examples/handover.html", "examples/retrieval.html",
          "examples/LICENSE-Atuan.txt"]
DATA = ["analytics/events.csv", "analytics/funnel.sql", "analytics/check.py",
        "experiments/cases.csv", "experiments/release-list.json", "experiments/corpus.json",
        "experiments/snapshot.json", "experiments/run.py", "experiments/export.py",
        "experiments/test_evidence.py"]
RUNS = ["experiments/runs/" + p + ".json" for p in ("cuda", "cpu", "ollama", "studio", "vulkan")]
FILES = {}


def put(target, body):
    assert ".." not in target and not target.startswith("/") and target not in FILES
    FILES[target] = body if isinstance(body, bytes) else body.encode("utf-8")


def note_path(src):
    return "notes/" + src.replace("/", "-")[:-3] + ".html"


def data_path(src):
    return "data/" + src + (".txt" if src.endswith(".py") else "")


def target(url, source=""):
    """Map public project destinations, keeping external source attribution intact."""
    raw, sep, frag = html.unescape(url).partition("#")
    if not raw:
        return url
    suffix = sep + frag
    if raw.startswith(SITE):
        return (raw[len(SITE):] or "index.html") + suffix
    if raw.startswith(GIT + "/tree/main/") or raw.startswith(GIT + "/blob/main/"):
        src = raw.split("/main/", 1)[1]
    elif raw.startswith("https://github.com/hicojuxy/punpun-ai/blob/main/docs/runs/"):
        src = "experiments/runs/" + path.basename(raw)
    elif raw.startswith(("https:", "mailto:", "http:")):
        return url
    elif not source:
        return url
    else:
        src = path.normpath(path.join(path.dirname(source), raw))
    src = src.rstrip("/")
    if src in ARTICLES:
        return note_path(src) + suffix
    if src + "/README.md" in ARTICLES:
        return note_path(src + "/README.md") + suffix
    if src == "README.md":
        return "index.html" + suffix
    if src.startswith("docs/"):
        return src[5:] + suffix
    if src == "experiments/runs":
        return "notes/index.html#runs"
    if src in DATA + RUNS:
        return data_path(src) + suffix
    return url


def translate(page, source=""):
    def replace(match):
        url = match[2]
        local = target(url, source)
        if local.startswith(("https:", "http:", "mailto:", "#")):
            return match[0]
        prefix = "../" if source else ""
        return f'{match[1]}="{prefix}{local}"'
    return re.sub(r'(href|src)="([^"]+)"', replace, page)


def page_html(title, body, current=""):
    links = "".join(f'<a href="{path.basename(note_path(src))}"'
                    + (' aria-current="page"' if src == current else '') + f'>{label}</a>'
                    for src, label in ARTICLES.items())
    return f"""<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>{html.escape(title)} · hicojuxy</title>
<link rel="icon" href="../assets/punpun.svg"><link rel="stylesheet" href="notes.css"></head>
<body><header><nav><a href="../index.html">← AI 产品经理作品集</a>
<a href="index.html">离线资料目录</a></nav></header>
<main>{body}</main><aside>{links}</aside>
<footer><span>hicojuxy · 资料随离线版保存，外部项目需联网。</span>
<a href="../index.html">返回作品集</a></footer></body></html>"""


def build():
    FILES.clear()
    for name in PUBLIC:
        file = DOCS / name
        if name in ("index.html", "pilot.html", "review.html", "study.html"):
            page = translate(file.read_text(encoding="utf-8"))
            page = re.sub(r'<a [^>]*href="offline.zip"[^>]*>[^<]+</a>',
                          '<a class="under" href="notes/index.html">阅读八份离线资料 →</a>', page)
            page = page.replace(f'<a class="wide" href="{GIT}">GitHub ↗</a>',
                                '<a class="wide" href="notes/index.html">离线资料</a>')
            put(name, page)
        elif name == "home.js":
            source = file.read_text(encoding="utf8")
            put(name, re.sub(r"https://github.com/hicojuxy/punpun-ai/blob/[^/]+/docs/runs/",
                                     "data/experiments/runs/", source))
        else:
            put(name, file.read_bytes())
    for img in sorted((DOCS / "assets").iterdir()):
        if img.suffix in (".svg", ".png"):
            put("assets/" + img.name, img.read_bytes())
    for src in DATA + RUNS:
        put(data_path(src), (ROOT / src).read_bytes())
    put("notes/notes.css", (ROOT / "print/notes.css").read_bytes())
    for src, label in ARTICLES.items():
        article = markdown.markdown((ROOT / src).read_text(encoding="utf8"),
                                    extensions=["tables", "fenced_code", "sane_lists"])
        article = translate(article, src)
        article = article.replace("<table>", '<div class="t"><table>').replace("</table>", "</table></div>")
        put(note_path(src), page_html(label, article, src))
    def linked(items):
        return "<ul>" + "".join(f'<li><a href="../{data_path(s)}">{s}</a></li>' for s in items) + "</ul>"
    intro = """<h1>离线资料目录</h1><p>从一个决定开始。<a href="../review.html#N01">复核一次误返回</a>，
也可以<a href="../index.html#atuan">试试待办冲突</a>或<a href="../pilot.html">改变试点假设</a>。
这里的文档与数据随包保存。向招聘方转发时可以使用<a href="../portfolio.pdf">四页 PDF</a>。</p>"""
    intro += "<h2>案例与研究</h2><ol>" + "".join(
        f'<li><a href="{path.basename(note_path(s))}">{t[3:]}</a></li>' for s,t in ARTICLES.items()) + "</ol>"
    intro += '<h2 id="runs">五条推理路径</h2>' + linked(RUNS)
    intro += "<h2>评测与分析文件</h2><p>代码以纯文本保存，完整运行说明请查阅"
    intro += f'<a href="{GIT}/blob/main/REPRODUCE.md">仓库说明</a>。</p>' + linked(DATA)
    put("notes/index.html", page_html("离线资料目录", intro))
    put("打开说明.txt", "\ufeff解压后双击 index.html。八份文档在 notes/index.html，四页作品集为 portfolio.pdf。\r\n"
        "演示、评审与测算可离线使用。实时版本检查、原项目及外部网页需联网。数据示例与实测边界见各页说明。\r\n"
        + SITE + "\r\n")
    for name, content in FILES.items():
        if not name.endswith(".html"):
            continue
        for url in re.findall(r'(?:src|href)="([^"]+)"', content.decode("utf8")):
            if url.startswith(("#", "https:", "mailto:", "data:", "http:")):
                continue
            local = path.normpath(path.join(path.dirname(name), url.split("#",1)[0].split("?",1)[0]))
            assert local in FILES, (name, url)
    dest = DOCS / "offline.zip"
    with ZipFile(dest, "w") as archive:
        for name, content in sorted(FILES.items()):
            info = ZipInfo(name, date_time=(2026, 12, 29, 0, 0, 0))
            info.create_system = 0
            info.external_attr = 0x20
            archive.writestr(info, content, compress_type=ZIP_DEFLATED, compresslevel=9)
    print(len(FILES), "files,", dest.stat().st_size, "bytes")


if __name__ == "__main__":
    build()
