import sys, re, importlib.util
def load(p):
    s = importlib.util.spec_from_file_location("c", p); m = importlib.util.module_from_spec(s); s.loader.exec_module(m); return m
L = sys.argv[1]
DATE = '2026-12-19'; DATE_JA = '2026年12月19日'
cards = [
  (load(L+"/str_cfg.py"), 113, 'Strataの仕組み、対応するGPU、モデルごとのメモリ、速さの報告、安全面'),
  (load(L+"/mod_cfg.py"), 112, '最上位から家庭向けまでの主なモデルの大きさ・メモリ・ライセンス・評価'),
  (load(L+"/unc_cfg.py"), 111, '改造の種類、答えの質、選ぶ前に見るところ、危険、規約と日本の法律'),
]
p = "index.html"
t = open(p, encoding="utf-8", newline="").read()
anchor = '    <h3 class="article-group-title" data-icon="series">社会人お得技ノート（全8回）</h3>\r\n'
assert t.count(anchor) == 1 and 'ローカルLLMノート' not in t
lis = ''
for c, seq, desc in cards:
    assert c.SLUG not in t
    lis += (f'      <li data-seq="{seq}">\r\n'
            f'        <a class="article-card" href="articles/{c.SLUG}.html">\r\n'
            f'          <span class="article-card-thumb"><img src="articles/images/thumbs/{c.SLUG}.jpg" width="480" height="360" alt="" loading="lazy" decoding="async"></span>\r\n'
            f'          <span class="article-card-title">{c.TITLE}</span>\r\n'
            f'          <span class="article-card-desc">{desc}</span>\r\n'
            f'          <span class="article-card-date">調査日: <time datetime="{DATE}">{DATE_JA}</time></span>\r\n'
            f'        </a>\r\n'
            f'      </li>\r\n')
block = ('    <h3 class="article-group-title" data-icon="series">ローカルLLMノート（全8回）</h3>\r\n'
         '    <p>自分のパソコンでAIを動かす「ローカルLLM」を、パソコン・ツール・モデル・安全の8回に分けて調べたシリーズです。①入門は、いまは「パソコン・ネット・AI」の「ローカルLLMの始め方」です。</p>\r\n'
         '    <ul class="article-list">\r\n' + lis + '    </ul>\r\n\r\n')
t = t.replace(anchor, block + anchor)
open(p, "w", encoding="utf-8", newline="").write(t)
s = open("sitemap.xml", encoding="utf-8", newline="").read()
nl = "\r\n" if "\r\n" in s else "\n"
root = re.search(r'<url><loc>https://atsatshub.github.io/research-notes/</loc><lastmod>[0-9-]+</lastmod></url>', s).group(0)
new_root = root[:root.index('<lastmod>')] + f'<lastmod>{DATE}</lastmod></url>'
s = s.replace(root, new_root)
k = s.index(new_root) + len(new_root)
s = s[:k] + "".join(f'{nl}  <url><loc>https://atsatshub.github.io/research-notes/articles/{c.SLUG}.html</loc><lastmod>{DATE}</lastmod></url>' for c,_,_ in cards) + s[k:]
open("sitemap.xml", "w", encoding="utf-8", newline="").write(s)
r = open("tools/review_plan.md", encoding="utf-8", newline="").read()
nl = "\r\n" if "\r\n" in r else "\n"
r = r.rstrip("\r\n") + nl + nl.join([
 '| **ローカルLLMノート** | | |',
 '| local-llm-strata | 2027-01 | 新しい版で変わる対応GPU・パック・メモリの目安・安全面（変わりがとても速い） |',
 '| local-llm-models-2026 | 2027-02 | 新しいモデルの公開、評価サイトの順位、ライセンスの変更 |',
 '| local-llm-uncensored | 2027-03 | 改造版の数と削除、もとのモデルの規約、判決・条例の動き |',
]) + nl
open("tools/review_plan.md", "w", encoding="utf-8", newline="").write(r)
print("ok")
