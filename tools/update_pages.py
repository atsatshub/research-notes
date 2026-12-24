"""全ページに、検索エンジン向けの情報と共通の部品を入れる（任意の補助ツール）。

使い方（リポジトリのルートで）:
    python3 -I tools/update_pages.py            # 全ページ（articles/*.html とトップなど）
    python3 -I tools/update_pages.py articles/xxx.html   # 指定したページだけ

何度実行しても同じ結果になる（すでに入っていれば作り直すだけ）。build_article.py も最後にこれを呼ぶ。

入れるもの:
1. 「本文へ移動」のリンク（<body> の直後）と、移動先の <main id="main">
2. 記事: パンくずのカテゴリを、トップページの絞り込み（index.html?cat=カテゴリ）へのリンクにする
3. 構造化データ（JSON-LD）
   - 記事: Article（題名・説明・調査日・更新日・画像）と BreadcrumbList（トップ › カテゴリ › 記事）
   - トップ: WebSite
   題名・説明・日付は、そのページの <h1>・description・調査日（更新日）から作る。
   記事の題名や日付を直したら、もう一度このツールを実行する（check_site.py が食い違いを知らせる）。
4. 記事: SNS で共有されたときの画像（og:image）を、その記事の最初の写真にする
5. RSS（feed.xml）の案内: <head> の <link rel="alternate">（RSS リーダーが自動で見つける）と、フッターのリンク
6. 期限のある記事（セール・催しなど。記事の冒頭に <p class="ended-note" data-ends="YYYY-MM-DD" hidden>）
   - 記事: 期限（その日まで）を過ぎていたら hidden を外す（スクリプトが動かなくても知らせが出るように）。
     期限の前は hidden のままで、assets/article.js が期限の翌日から出す
   - トップ: 記事カードの <li> に、記事と同じ data-ends を付ける（assets/index.js がカードに「終了」の印を出す）

全ページを対象にしたとき（ページを指定しないとき）は、最後に tools/make_data.py と同じ処理をして、
検索用のデータ（assets/search-index.json）・関連する記事（assets/related/）・RSS（feed.xml）も作り直す。
"""
import json
import os
import re
import sys
from urllib.parse import quote

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common  # noqa: E402
import make_data  # noqa: E402
from common import BASE, SITE, plain  # noqa: E402

SKIP = '<a class="skip-link" href="#main">本文へ移動</a>'
FEED_TITLE = SITE + " 新着記事"
FEED_LABEL = "RSS（新着記事）"
LD_RE = re.compile(r'[ \t]*<script type="application/ld\+json">.*?</script>\r?\n', re.S)
CSS_RE = re.compile(r'([ \t]*)<link rel="stylesheet" href="([^"]*)assets/style\.css">')
PRIVACY_RE = re.compile(r'([ \t]*)<li><a href="[^"]*privacy\.html">プライバシーポリシー</a></li>(\r?\n)')
CARD_RE = re.compile(r'(<li data-seq="\d+")(?: data-ends="[^"]*")?(>\s*<a class="article-card" href="articles/([a-z0-9-]+)\.html")')
CRUMB_RE = re.compile(r'(<p class="breadcrumb"><a href="\.\./index\.html">トップ</a> › )(?:<a href="[^"]*">)?([^<]+)(?:</a>)?</p>')


# ---------- 構造化データ ----------
def ld_script(data, nl):
    body = json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
    return f'  <script type="application/ld+json">{body}</script>{nl}'


def article_ld(path, s):
    url = BASE + path
    h1 = plain(re.search(r"<h1>(.*?)</h1>", s, re.S).group(1))
    surveyed, updated = common.article_dates(s)
    crumb = re.search(r'<p class="breadcrumb">(.*?)</p>', s, re.S)
    cat = plain(crumb.group(1)).split("›")[-1].strip() if crumb else ""
    images = [BASE + "assets/ogp.png"]
    for src in re.findall(r'<img src="(images/[^"]+)"', s):
        u = BASE + "articles/" + src
        if u not in images:
            images.append(u)
    org = {"@type": "Organization", "name": SITE, "url": BASE + "about.html"}
    article = {
        "@type": "Article",
        "headline": h1,
        "description": common.description(s),
        "inLanguage": "ja",
        "datePublished": surveyed,
        "dateModified": updated,
        "mainEntityOfPage": url,
        "image": images,
        "author": org,
        "publisher": dict(org, logo={"@type": "ImageObject", "url": BASE + "assets/apple-touch-icon.png"}),
    }
    items = [{"@type": "ListItem", "position": 1, "name": "トップ", "item": BASE}]
    if cat:
        items.append({"@type": "ListItem", "position": 2, "name": cat, "item": BASE + "?cat=" + quote(cat)})
    items.append({"@type": "ListItem", "position": len(items) + 1, "name": h1})
    return {"@context": "https://schema.org", "@graph": [article, {"@type": "BreadcrumbList", "itemListElement": items}]}


def index_ld(s):
    return {"@context": "https://schema.org", "@type": "WebSite", "name": SITE, "url": BASE, "inLanguage": "ja",
            "description": common.description(s)}


def og_image(s):
    """記事の HTML から、共有されたときに出す画像の URL を返す（最初の写真。なければサイト共通の画像）"""
    photo = re.search(r'<figure class="photo">\s*<img src="(images/[^"]+)"', s)
    return BASE + ("articles/" + photo.group(1) if photo else "assets/ogp.png")


# ---------- ページに入れる部品（どれも、HTML の文字列を受け取って、入れた HTML を返す） ----------
def add_skip_link(s):
    """1. 「本文へ移動」のリンクと、移動先の id"""
    if SKIP not in s:
        s = re.sub(r"(<body[^>]*>)(\r?\n)", lambda m: m.group(0) + "  " + SKIP + m.group(2), s, count=1)
    if 'id="main"' not in s:
        s = s.replace('<main class="container">', '<main class="container" id="main">', 1)
    return s


def link_breadcrumb(s):
    """2. 記事: パンくずのカテゴリを、絞り込みへのリンクにする
    （すでにリンクになっていても、カテゴリ名からリンク先を作り直す。カテゴリ名を変えたときのため）"""
    def crumb(m):
        cat = m.group(2).strip()
        return f'{m.group(1)}<a href="../index.html?cat={quote(cat)}">{cat}</a></p>'
    return CRUMB_RE.sub(crumb, s, count=1)


def set_ld(s, data, nl):
    """3. 構造化データ（</head> の直前に置く。あれば作り直す）"""
    return LD_RE.sub("", s).replace("</head>", ld_script(data, nl) + "</head>", 1)


def set_og_image(s):
    """4. 記事: 共有されたときの画像"""
    image = og_image(s)
    return re.sub(r'(<meta property="og:image" content=")[^"]*(">)', lambda m: m.group(1) + image + m.group(2), s, count=1)


def add_feed_links(s, nl):
    """5. RSS の案内（<head> と、フッターの「プライバシーポリシー」の次）"""
    css = CSS_RE.search(s)
    if not css:
        return s
    indent, prefix = css.groups()
    if 'type="application/rss+xml"' not in s:
        link = f'{indent}<link rel="alternate" type="application/rss+xml" title="{FEED_TITLE}" href="{prefix}feed.xml">{nl}'
        s = s[:css.start()] + link + s[css.start():]
    if f'feed.xml">{FEED_LABEL}</a>' not in s:
        s = PRIVACY_RE.sub(lambda m: m.group(0) + f'{m.group(1)}<li><a href="{prefix}feed.xml">{FEED_LABEL}</a></li>{m.group(2)}', s, count=1)
    return s


def show_ended_note(s):
    """6. 期限のある記事: 期限を過ぎたら、知らせの hidden を外す"""
    m = common.ENDS_RE.search(s)
    if m and m.group(2) and common.today_jst() > m.group(1):
        s = s[:m.start(2)] + s[m.end(2):]
    return s


def set_card_ends(s):
    """6. トップ: 記事カードに、記事の期限を写す"""
    ends = article_ends()

    def card(m):
        end = ends.get(m.group(3))
        return m.group(1) + (f' data-ends="{end}"' if end else "") + m.group(2)
    return CARD_RE.sub(card, s)


def article_ends():
    """記事ごとの期限（記事名 → YYYY-MM-DD）。期限のない記事は入れない"""
    found = ((p, common.ENDS_RE.search(common.read(p))) for p in common.paths("articles/*.html"))
    return {common.article_name(p): m.group(1) for p, m in found if m}


def apply(path, s):
    """ページの HTML（文字列）を受け取り、部品を入れた HTML を返す。path は「articles/xxx.html」の形。"""
    nl = "\r\n" if "\r\n" in s else "\n"
    s = add_skip_link(s)
    if path.startswith("articles/"):
        s = link_breadcrumb(s)
        s = set_ld(s, article_ld(path, s), nl)
        s = set_og_image(s)
        s = show_ended_note(s)
    elif path == "index.html":
        s = set_ld(s, index_ld(s), nl)
        s = set_card_ends(s)
    return add_feed_links(s, nl)


def main():
    common.require_root()
    targets = [p.replace(os.sep, "/") for p in sys.argv[1:]]
    pages = targets or common.paths("articles/*.html") + common.ROOT_PAGES
    changed = [p for p in pages if common.write_if_changed(p, apply(p, common.read(p)))]
    print(f"{len(pages)} ページを確認、{len(changed)} ページを更新")
    if not targets:  # 全ページのときは、検索用のデータ・関連する記事・RSS も作り直す
        make_data.update()


if __name__ == "__main__":
    main()
