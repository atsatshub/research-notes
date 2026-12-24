"""サイト全体の静的チェック（ブラウザ不要。任意の補助ツール）。

使い方（リポジトリのルートで）:
    python3 -I tools/check_site.py

CLAUDE.md のルールのうち、ファイルを読むだけで確かめられるものを調べる。問題がなければ「ALL OK」と出る。
- 全ページ: lang="ja"・文字コード・viewport・アイコン・site.js・canonical・OGP・「本文へ移動」のリンク、
  RSS の案内（<head> とフッター）、閉じ忘れタグ、重複 id、日本の字体にない漢字（簡体字など）
- 記事
  - <head>: canonical・og:url が記事の URL と、og:title・og:description が title・description と一致、
    共有されたときの画像（og:image）が最初の写真、構造化データ（JSON-LD）の題名・日付が本文と一致
  - 日付: 調査日、sitemap.xml の lastmod（更新日があれば更新日）、
    期限のある記事（p.ended-note）の書き方と、トップのカードの data-ends、期限を過ぎた知らせが hidden のままでないか
  - つながり: index.html への掲載、パンくずのカテゴリ、出典番号 [n] と出典一覧の対応・連番・件数、
    ページ内リンク・記事間リンク
  - 書き方: 表の table-wrap、画像の alt、取り消し線、【 】プレースホルダの残り、「すべて開く」ボタン、
    文字数（要点まとめ 45字・ひとこと 35字・「くわしく」の箇条書き 60字。目安は40字前後）、1文に強調は1か所まで
- トップ: 記事カードの data-seq（追加順の通し番号）、サムネイルと写真の出典、カテゴリのアイコン（data-icon）
- 外への送信・スクリプト（GitHub と揃える機能の鍵を、ほかのスクリプトに読まれないようにするため）:
  読み込むスクリプトは assets/ の3つだけ（ほかは構造化データの JSON-LD だけ）、iframe・on〜= の属性・外部の画像や
  スタイルがない、assets/*.js が HTML を文字列で書き込んだり文字列をスクリプトとして動かしたりしない、
  通信先はサイト自身と api.github.com だけ
- assets/style.css: --font の先頭が日本語のフォントか、ダークの色が2か所とも同じか
- 作り直しが要るもの: 検索用のデータ・関連する記事・RSS がいまの記事の内容と合っているか（tools/update_pages.py）
- 見直し予定（tools/review_plan.md）: 全記事が1行ずつあり、月の書き方が正しいか（時期が来た記事は tools/review_due.py で出す）
"""
import datetime
import json
import os
import re
import sys
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from urllib.parse import urlsplit

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common  # noqa: E402
import make_data  # noqa: E402
import review_due  # noqa: E402
import update_pages  # noqa: E402
from common import BASE, plain  # noqa: E402

RUN_UPDATE = "（tools/update_pages.py を実行）"
RUN_THUMBS = "（tools/make_thumbs.py を実行）"


def find(pattern, s, flags=0):
    """最初に一致したところの1つ目のかっこの中身。なければ None"""
    m = re.search(pattern, s, flags)
    return m.group(1) if m else None


# ==================== 全ページ ====================
class TagChecker(HTMLParser):
    VOID = {"meta", "link", "br", "img", "input", "hr", "wbr", "source", "area", "col", "embed", "param", "track"}
    OPTIONAL_END = {"p", "li", "dt", "dd", "tr", "td", "th", "option"}

    def __init__(self):
        super().__init__()
        self.stack, self.errors, self.ids = [], [], []

    def handle_starttag(self, tag, attrs):
        d = dict(attrs)
        if "id" in d:
            self.ids.append(d["id"])
        if tag not in self.VOID:
            self.stack.append((tag, self.getpos()))

    def handle_endtag(self, tag):
        if tag in self.VOID:
            return
        for i in range(len(self.stack) - 1, -1, -1):
            if self.stack[i][0] == tag:
                bad = [t for t, _ in self.stack[i + 1:] if t not in self.OPTIONAL_END]
                if bad:
                    self.errors.append(f"閉じ忘れ {bad}（</{tag}> の前、{self.getpos()}）")
                del self.stack[i:]
                return
        self.errors.append(f"対応のない </{tag}>（{self.getpos()}）")


def check_tags(path, s):
    p = TagChecker()
    p.feed(s)
    yield from p.errors[:3]
    if p.stack:
        yield f"閉じていないタグ {[t for t, _ in p.stack][:5]}"
    dup = sorted({i for i in p.ids if p.ids.count(i) > 1})
    if dup:
        yield f"重複 id {dup}"


# 日本の字体にない漢字（簡体字など、中国語の字）。cp932 か JIS X 0213 で書ける字だけを日本語の漢字とみなす
# （2026年12月、オーナーの指摘で追加。中国語の字が混ざると、AI が書いた文章のように見えるため）
CJK = re.compile(r"[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]")


def is_japanese_kanji(ch):
    for codec in ("cp932", "euc_jis_2004"):
        try:
            ch.encode(codec)
            return True
        except UnicodeEncodeError:
            pass
    return False


def check_kanji(path, s):
    bad = [ch for ch in sorted(set(CJK.findall(s))) if not is_japanese_kanji(ch)]
    if bad:
        yield "日本の字体にない漢字（中国語の字）: " + "".join(bad[:20])


def check_parts(path, s):
    """どのページにも要る部品"""
    need = ['<html lang="ja">', 'charset="utf-8"', 'name="viewport"', 'rel="icon"', "assets/site.js",
            'class="skip-link" href="#main"', '<main class="container" id="main">']
    if path != "404.html":
        need += ['rel="canonical"', "og:url", "og:title", "og:description", "twitter:card"]
    for n in need:
        if n not in s:
            yield "ない: " + n
    if not re.search(r'<link rel="alternate" type="application/rss\+xml" title="[^"]+" href="[^"]*feed\.xml">', s):
        yield 'RSS の案内（<link rel="alternate">）がない' + RUN_UPDATE
    if not re.search(rf'<li><a href="[^"]*feed\.xml">{re.escape(update_pages.FEED_LABEL)}</a></li>', s):
        yield "フッターに RSS のリンクがない" + RUN_UPDATE


# ==================== 記事 ====================
class Site:
    """記事を調べるときに見比べる、サイト全体の情報"""

    def __init__(self):
        cats, cards = common.read_index()
        self.cards = cards
        self.cats = cats
        self.card_of = {c["name"]: c for c in cards}
        self.sitemap = dict(re.findall(r"<loc>([^<]+)</loc>(?:<lastmod>([\d-]+))?", common.read("sitemap.xml")))


def check_meta(path, s, site):
    """<head> の URL・題名・説明・画像"""
    if find(r'rel="canonical" href="([^"]+)"', s) != BASE + path:
        yield "canonical が記事のURLと違う"
    if find(r'og:url" content="([^"]+)"', s) != BASE + path:
        yield "og:url が記事のURLと違う"
    og_title = find(r'og:title" content="([^"]+)"', s)
    if not og_title or not find(r"<title>(.*?)</title>", s).startswith(og_title):
        yield "og:title が title と違う"
    desc = find(r'name="description" content="([^"]+)"', s)
    if not desc or desc != find(r'og:description" content="([^"]+)"', s):
        yield "og:description が description と違う"
    if find(r'og:image" content="([^"]+)"', s) != update_pages.og_image(s):
        yield "og:image が記事の最初の写真になっていない" + RUN_UPDATE
    if "assets/article.js" not in s:
        yield "article.js がない"


def check_ld(path, s, site):
    """構造化データ（題名・日付が本文と同じか）"""
    try:
        article = json.loads(find(r'<script type="application/ld\+json">(.*?)</script>', s, re.S) or "")["@graph"][0]
    except (ValueError, KeyError, IndexError):
        yield "構造化データ（JSON-LD）がない" + RUN_UPDATE
        return
    surveyed, updated = common.article_dates(s) or ("", "")
    want = {
        "headline": plain(find(r"<h1>(.*?)</h1>", s, re.S) or ""),
        "datePublished": surveyed,
        "dateModified": updated,
        "mainEntityOfPage": BASE + path,
    }
    for k, v in want.items():
        if article.get(k) != v:
            yield f"構造化データの {k} が本文と違う" + RUN_UPDATE


def check_dates(path, s, site):
    """調査日と、sitemap.xml の lastmod"""
    dates = common.article_dates(s)
    if not dates:
        yield "調査日の <time> がない"
    lastmod = site.sitemap.get(BASE + path)
    if not lastmod:
        yield "sitemap.xml にない"
    elif dates and lastmod != dates[1]:
        yield f"sitemap の lastmod {lastmod} が {dates[1]} と違う"


def check_ends(path, s, site):
    """期限のある記事（セール・催しなど）: 書き方と、トップのカードの data-ends"""
    note = common.ENDS_RE.search(s)
    end = note.group(1) if note else None
    if 'class="ended-note"' in s:
        try:
            datetime.date.fromisoformat(end or "")
        except ValueError:
            yield '期限の知らせは <p class="ended-note" data-ends="YYYY-MM-DD" hidden> の形で書く'
    card = site.card_of.get(common.article_name(path))
    if card and card["ends"] != end:
        yield "トップのカードの data-ends が記事の期限と違う" + RUN_UPDATE
    if note and note.group(2) and common.today_jst() > end:
        yield "期限を過ぎたのに、知らせが hidden のまま" + RUN_UPDATE


def check_listed(path, s, site):
    """トップの一覧にあるか、パンくずのカテゴリが一覧の見出しと同じ名前か"""
    if common.article_name(path) not in site.card_of:
        yield "index.html の記事一覧にない"
    cat = find(r'<p class="breadcrumb"><a href="\.\./index\.html">トップ</a> › <a href="\.\./index\.html\?cat=[^"]+">([^<]+)</a></p>', s)
    if not cat:
        yield "パンくずのカテゴリがリンクになっていない" + RUN_UPDATE
    elif cat not in {c["name"] for c in site.cats}:
        yield "パンくずのカテゴリが index.html の見出しにない: " + cat


def check_sources(path, s, site):
    """出典番号と出典一覧"""
    ids = [int(x) for x in re.findall(r'id="src-(\d+)"', s)]
    refs = {int(x) for x in re.findall(r'href="#src-(\d+)"', s)}
    if ids != list(range(1, len(ids) + 1)):
        yield "出典の id が 1 からの連番になっていない"
    if refs - set(ids):
        yield f"出典一覧にない番号を参照 {sorted(refs - set(ids))}"
    if set(ids) - refs:
        yield f"本文で参照していない出典 {sorted(set(ids) - refs)}"
    if find(r"<summary>出典（(\d+)件）</summary>", s) != str(len(ids)):
        yield "「出典（N件）」の件数が違う"
    if "閲覧日はいずれも" not in s:
        yield "閲覧日の一文がない"


def check_links(path, s, site):
    for a in re.findall(r'href="#([\w-]+)"', s):
        if not a.startswith("src-") and f'id="{a}"' not in s:
            yield "ページ内リンク先がない #" + a
    for a in re.findall(r'href="((?!https?:|#|\.\./|mailto:)[^"#]+\.html)', s):
        if not os.path.exists(os.path.join("articles", a)):
            yield "記事間リンク先がない " + a


def check_markup(path, s, site):
    """表・画像・使わないことにしている書き方"""
    for m in re.finditer(r"<table", s):
        if "table-wrap" not in s[:m.start()].rstrip()[-40:]:
            yield "table-wrap で囲んでいない表がある"
    if re.search(r"<img(?![^>]*\balt=)", s):
        yield "alt のない画像がある"
    if re.search(r"<(del|s)>|line-through", s):
        yield "取り消し線（見え消し）がある"
    if "【" in re.sub(r'<ol class="sources">.*?</ol>', "", s, flags=re.S):
        yield "【 】のプレースホルダが残っている可能性"
    if 'class="item-card"' in s and 'class="expand-all"' not in s:
        yield "「すべて開く」ボタンがない"


def check_length(path, s, site):
    """文字数と強調"""
    summary = find(r'<section class="summary"(.*?)</section>', s, re.S)
    if summary is None:
        yield "要点まとめがない"
    else:
        lines = [plain(li) for li in re.findall(r"<li>(.*?)</li>", summary, re.S)]
        if not 3 <= len(lines) <= 5:
            yield f"要点まとめが {len(lines)} 行（3〜5行）"
        for t in lines:
            if len(t) > 45:
                yield f"要点まとめ {len(t)}字: {t}"
    for t in map(plain, re.findall(r'<p class="item-point">(.*?)</p>', s, re.S)):
        if len(t) > 35:
            yield f"ひとこと {len(t)}字: {t}"
    for box in re.findall(r'<details class="item-more">(.*?)</details>', s, re.S):
        for t in map(plain, re.findall(r"<li>(.*?)</li>", box, re.S)):
            if len(t) > 60 and len(re.sub(r"[ -~]", "", t)) > 40:
                yield f"くわしく {len(t)}字: {t[:40]}…"
    for frag in re.findall(r"<(?:li|p|dd|td)[^>]*>(.*?)</(?:li|p|dd|td)>", s, re.S):
        if frag.count("<strong>") > 1:
            yield "1文に強調が2つ: " + plain(frag)[:40]


PAGE_CHECKS = (check_kanji, check_tags, check_parts)
ARTICLE_CHECKS = (check_meta, check_ld, check_dates, check_ends, check_listed, check_sources, check_links,
                  check_markup, check_length)


def check_page(path, site):
    s = common.read(path).replace("\r\n", "\n")
    errs = [e for check in PAGE_CHECKS for e in check(path, s)]
    if path.startswith("articles/"):
        errs += [e for check in ARTICLE_CHECKS for e in check(path, s, site)]
    return errs


# ==================== トップページ ====================
def check_cards(site):
    """記事カードの data-seq と、サムネイル・写真の出典"""
    seqs = [c["seq"] for c in site.cards]
    if None in seqs or len(set(seqs)) != len(seqs):
        yield "記事カードの data-seq がない、または重複している"
    credits = set(make_data.thumb_credits())
    for card in site.cards:
        slug = card["name"]
        thumbs = re.findall(r'<span class="article-card-thumb"><img src="([^"]+)" width="\d+" height="\d+" alt=""[^>]*></span>', card["inner"])
        if len(thumbs) != 1 or card["inner"].count("article-card-thumb") != 1:
            yield f"{slug}: サムネイルがない、2つ以上ある、または書き方が違う（記事に写真 figure.photo を1枚以上入れ、tools/make_thumbs.py を実行）"
        elif thumbs[0] != f"articles/images/thumbs/{slug}.jpg" or not os.path.exists(common.long_path(thumbs[0])):
            yield f"{slug}: サムネイルの画像がない、または名前が違う: {thumbs[0]}" + RUN_THUMBS
        if slug not in credits:
            yield f"{slug}: 「記事一覧の写真の出典」に行がない" + RUN_THUMBS
    for slug in sorted(credits - set(site.card_of)):
        yield f"{slug}: 一覧にない記事の写真の出典が残っている" + RUN_THUMBS


def check_icons(site):
    """カテゴリの見出しのアイコン"""
    defined = set(re.findall(r'\[data-icon="([a-z]+)"\]\s*\{[^}]*--icon:', common.read("assets/style.css")))
    for cat in site.cats:
        if not cat["icon"]:
            yield f"カテゴリの見出しに data-icon がない: {cat['name']}"
        elif cat["icon"] not in defined:
            yield f"アイコン {cat['icon']} が assets/style.css に定義されていない"


# ==================== 外への送信・スクリプト ====================
# assets/site.js は、設定した人だけ、読んだ記事の記録を GitHub（api.github.com）と揃える。
# その鍵はブラウザの localStorage にあり、同じサイトで動くスクリプトなら読めてしまうので、
# 読み込むスクリプトと通信先を、ここで決めたものだけに保つ（増やすときは、鍵への影響を考えてから足す）
ALLOWED_SCRIPTS = {prefix + f"assets/{name}.js"
                   for prefix in ("", "../", urlsplit(BASE).path)  # トップなど・記事・404.html
                   for name in ("site", "article", "index")}
# assets/*.js で使わないもの（HTML を文字列で書き込む、文字列をスクリプトとして動かす、外へ送る道具）
JS_FORBIDDEN = ["innerHTML", "outerHTML", "insertAdjacentHTML", "document.write", "eval(", "new Function",
                "XMLHttpRequest", "sendBeacon", "WebSocket", "EventSource", "importScripts", "import(",
                'setTimeout("', "setTimeout('", 'setInterval("', "setInterval('"]
# assets/*.js に書いてよい URL（通信先は api.github.com だけ。もう1つは鍵を作るページへのリンク）
JS_URLS = ("https://api.github.com", "https://github.com/settings/personal-access-tokens/new")
# fetch( の行き先の書き方（サイト自身のファイルか、GitHub の API）
FETCH_TARGETS = ("siteBase() + ", '"assets/', "SYNC_API + ")


def check_page_scripts(s):
    """ページの中のスクリプトと、外部のファイル"""
    for attrs in re.findall(r"<script\b([^>]*)>", s, re.I):
        src = find(r'\bsrc="([^"]*)"', attrs)
        if src is not None:
            if src not in ALLOWED_SCRIPTS:
                yield f"読み込んでよいスクリプトではない: {src}"
        elif 'type="application/ld+json"' not in attrs:
            yield f"ページの中にスクリプトがある（<script{attrs}>）"
    for tag in ("iframe", "frame", "object", "embed", "base", "applet"):
        if re.search(rf"<{tag}\b", s, re.I):
            yield f"<{tag}> がある"
    if re.search(r"<[a-zA-Z][^>]*\son[a-z]+\s*=", s):
        yield "on〜= の属性（ページの中のスクリプト）がある"
    for tag, attr, url in re.findall(r'<(img|source|video|audio|track|link|form|input)\b[^>]*?\b(src|srcset|href|action|formaction)="((?:https?:)?//[^"]*)"', s, re.I):
        if not url.startswith(BASE):
            yield f"外部のファイルを読む・外へ送る <{tag} {attr}>: {url}"


def strip_js_comments(code):
    """/* */ と、行の先頭からの // を除く（文字列の中の「https://」は残す）"""
    code = re.sub(r"/\*.*?\*/", "", code, flags=re.S)
    return re.sub(r"^\s*//.*$", "", code, flags=re.M)


def check_js(code):
    code = strip_js_comments(code)
    for w in JS_FORBIDDEN:
        if w in code:
            yield f"使わないことにしているもの: {w}"
    for url in re.findall(r"""["'`]((?:https?:)?//[^"'`]*)""", code):
        # 「https://api.github.com.example」のような、名前の続く別のサイトは通さない
        if not any(url == u or url.startswith(u + "/") for u in JS_URLS):
            yield f"決めた先以外の URL: {url}"
    for m in re.finditer(r"\bfetch\(\s*", code):
        if not code[m.end():m.end() + 20].startswith(FETCH_TARGETS):
            yield f"fetch の行き先が決めた形ではない: {code[m.end():m.end() + 40]!r}"
    if "SYNC_API" in code and 'var SYNC_API = "https://api.github.com";' not in code:
        yield "SYNC_API が api.github.com ではない"


def check_security():
    pages = common.paths("*.html") + common.paths("articles/*.html") + common.paths(make_data.RELATED_DIR + "/*.html")
    for f in pages:
        yield from (f"{f}: {e}" for e in check_page_scripts(common.read(f)))
    for f in common.paths("assets/*.js"):
        yield from (f"{f}: {e}" for e in check_js(common.read(f)))
    if re.search(r"@import|url\(\s*['\"]?(?:https?:)?//", common.read("assets/style.css"), re.I):
        yield "assets/style.css: 外部のファイルを読んでいる（@import または url(http…)）"


# ==================== スタイル・sitemap・作り直しが要るもの ====================
def check_css():
    css = common.read("assets/style.css")
    # 日本語のフォントを先頭に置く（system-ui などが先だと、端末によって漢字や句読点が中国語の字形で表示される）
    font = find(r"--font:\s*([^;]+);", css) or ""
    first = font.split(",")[0].strip().strip('"')
    if first in ("", "system-ui", "-apple-system", "BlinkMacSystemFont", "sans-serif", "serif") or re.search(r"\bsystem-ui\b", font):
        yield "--font の先頭が日本語のフォントでない、または system-ui が入っている"
    # ダークの色は、端末の設定のときと、表示設定で選んだときの2か所に同じものを書く
    dark = [re.findall(r"([\w-]+):\s*([^;]+);", body) for body in (
        find(r':root:not\(\[data-theme="light"\]\)\s*\{([^}]*)\}', css) or "",
        find(r':root\[data-theme="dark"\]\s*\{([^}]*)\}', css) or "")]
    if not dark[0] or dark[0] != dark[1]:
        yield "ダークの色が、端末の設定のときと表示設定で選んだときとで違う: " + ", ".join(
            sorted({name for name, _ in set(dark[0]) ^ set(dark[1])}))


def check_sitemap(site):
    for loc in site.sitemap:
        if not os.path.exists(loc.replace(BASE, "") or "index.html"):
            yield f"存在しないページ {loc}"


def check_data():
    """検索用のデータ・関連する記事・RSS が、いまの記事の内容と合っているか"""
    for p in make_data.summarize(make_data.stale()):
        yield f"{p} が古い、またはない" + RUN_UPDATE
    try:
        ET.parse(make_data.FEED_PATH)
    except (OSError, ET.ParseError) as e:
        yield f"{make_data.FEED_PATH} を XML として読めない: {e}"


def main():
    common.require_root()
    # Windows の端末（cp932 など）で「¥」などを表示できず止まらないようにする
    sys.stdout.reconfigure(errors="backslashreplace")
    site = Site()
    results = [(f, check_page(f, site)) for f in common.paths("articles/*.html") + common.ROOT_PAGES]
    results += [
        ("index.html（記事カード・サムネイル）", check_cards(site)),
        ("index.html（カテゴリのアイコン）", check_icons(site)),
        ("外への送信・スクリプト", check_security()),
        ("assets/style.css", check_css()),
        ("sitemap.xml", check_sitemap(site)),
        ("検索用データ・関連する記事・RSS", check_data()),
        ("見直し予定", review_due.plan_errors()),
    ]
    total = 0
    for title, errs in results:
        errs = list(errs)
        if errs:
            print("==", title)
            for e in errs:
                print("  -", e)
            total += len(errs)
    print("ALL OK" if total == 0 else f"{total} 件の指摘")
    sys.exit(1 if total else 0)


if __name__ == "__main__":
    main()
