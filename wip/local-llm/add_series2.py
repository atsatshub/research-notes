import sys, re, importlib.util
def load(p):
    s = importlib.util.spec_from_file_location("c", p); m = importlib.util.module_from_spec(s); s.loader.exec_module(m); return m
L = sys.argv[1]
DATE = '2026-12-20'; DATE_JA = '2026年12月20日'
pc = load(L + "/pc_cfg.py")
kh = load(L + "/kihon_cfg.py")
cards = [
  # (cfg, seq, desc, insert before this li)
  (pc, 114, 'メモリの計算、帯域と速さ、GPU・Mac・大容量メモリの機械の比べ方、メモリの値上がり', '      <li data-seq="113">\r\n'),
  (kh, 115, '名前の読み方、量子化と品質、ファイルの安全性、入手と照合、バックアップ、評価の読み方', '      <li data-seq="112">\r\n'),
]
p = "index.html"
t = open(p, encoding="utf-8", newline="").read()
for c, seq, desc, before in cards:
    assert c.SLUG not in t and f'data-seq="{seq}"' not in t
    assert t.count(before) == 1, before
    li = (f'      <li data-seq="{seq}">\r\n'
          f'        <a class="article-card" href="articles/{c.SLUG}.html">\r\n'
          f'          <span class="article-card-thumb"><img src="articles/images/thumbs/{c.SLUG}.jpg" width="480" height="360" alt="" loading="lazy" decoding="async"></span>\r\n'
          f'          <span class="article-card-title">{c.TITLE}</span>\r\n'
          f'          <span class="article-card-desc">{desc}</span>\r\n'
          f'          <span class="article-card-date">調査日: <time datetime="{DATE}">{DATE_JA}</time></span>\r\n'
          f'        </a>\r\n'
          f'      </li>\r\n')
    t = t.replace(before, li + before)
open(p, "w", encoding="utf-8", newline="").write(t)

s = open("sitemap.xml", encoding="utf-8", newline="").read()
nl = "\r\n" if "\r\n" in s else "\n"
root = re.search(r'<url><loc>https://atsatshub.github.io/research-notes/</loc><lastmod>[0-9-]+</lastmod></url>', s).group(0)
new_root = root[:root.index('<lastmod>')] + f'<lastmod>{DATE}</lastmod></url>'
s = s.replace(root, new_root)
k = s.index(new_root) + len(new_root)
s = s[:k] + "".join(f'{nl}  <url><loc>https://atsatshub.github.io/research-notes/articles/{c.SLUG}.html</loc><lastmod>{DATE}</lastmod></url>' for c, _, _, _ in cards) + s[k:]
open("sitemap.xml", "w", encoding="utf-8", newline="").write(s)

r = open("tools/review_plan.md", encoding="utf-8", newline="").read()
nl = "\r\n" if "\r\n" in r else "\n"
anchor = '| local-llm-uncensored | 2027-03 | 改造版の数と削除、もとのモデルの規約、判決・条例の動き |' + nl
assert r.count(anchor) == 1
r = r.replace(anchor, anchor + nl.join([
 '| local-llm-pc | 2027-01 | メモリとGPUの値段、新しいGPU・Mac・大容量メモリの機械、ツールのメモリの設定（変わりがとても速い） |',
 '| local-llm-model-kihon | 2027-03 | ツールの保存場所とコマンド、Hugging Faceの保存の方針、配布が終わった例、ベンチマークの入れ替わり |',
]) + nl)
open("tools/review_plan.md", "w", encoding="utf-8", newline="").write(r)
print("ok")
