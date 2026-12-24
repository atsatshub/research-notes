"""tools/ のツールが共通で使う部品（これ自体は実行しない）。

サイトの公開 URL・サイト名と、ファイルの読み書き、HTML からの読み取りをまとめてある。
読み込む側は、次の2行を import の後に書く（-I（隔離モード）では tools/ が検索先に入らないため）。
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import common
"""
import datetime
import glob
import html
import os
import re
import sys

BASE = "https://atsatshub.github.io/research-notes/"
SITE = "雑学アーカイブ"
ROOT_PAGES = ["index.html", "about.html", "privacy.html", "404.html"]

DATE = r"\d{4}-\d\d-\d\d"
SURVEYED_RE = re.compile(rf'調査日: <time datetime="({DATE})">')
UPDATED_RE = re.compile(rf'更新日: <time datetime="({DATE})">')
# 期限のある記事（セール・催しなど）の知らせ
ENDS_RE = re.compile(rf'<p class="ended-note" data-ends="({DATE})"( hidden)?>')
# トップページのカテゴリの見出しと、記事カード
HEADING = r'<h3 class="article-group-title"(?: data-icon="(?P<icon>[^"]*)")?>(?P<heading>.*?)</h3>'
CARD = (r'<li(?: data-seq="(?P<seq>\d+)")?(?: data-ends="(?P<ends>[^"]*)")?>\s*'
        r'<a class="article-card" href="articles/(?P<name>[a-z0-9-]+)\.html">(?P<inner>.*?)</a>\s*</li>')
INDEX_RE = re.compile(HEADING + "|" + CARD, re.S)


# ---------- 実行する場所・日付 ----------
def require_root():
    """リポジトリのルートで実行しているかを確かめる"""
    if not os.path.exists("CLAUDE.md"):
        sys.exit("リポジトリのルートで実行してください")


def today_jst():
    """日本時間のきょう（YYYY-MM-DD）"""
    return datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=9))).strftime("%Y-%m-%d")


# ---------- ファイル ----------
def long_path(path):
    """Windows で 260 文字を超えるパスも開けるようにする（作業フォルダが深いときのため）"""
    return "\\\\?\\" + os.path.abspath(path) if os.name == "nt" else path


def read(path):
    """ファイルを読む（改行は、CRLF でも \\n として読む）"""
    with open(long_path(path), encoding="utf-8") as f:
        return f.read()


def write_if_changed(path, text):
    """中身が変わるときだけ書く（改行は LF。.gitattributes と同じ）。書いたら True"""
    if os.path.exists(long_path(path)) and read(path) == text:
        return False
    with open(long_path(path), "w", encoding="utf-8", newline="\n") as f:
        f.write(text)
    return True


def paths(pattern):
    """glob の結果を、名前の順・「/」区切りで返す（Windows では「articles\\xxx.html」になるので、そろえる）"""
    return sorted(p.replace(os.sep, "/") for p in glob.glob(pattern))


def article_name(path):
    """articles/xxx.html → xxx"""
    return os.path.basename(path)[:-len(".html")]


# ---------- HTML からの読み取り ----------
def plain(fragment, sep=""):
    """タグと出典番号 [n] を除いた文字列（&amp; などは元の文字に戻し、空白は1つにまとめる）"""
    fragment = re.sub(r'<a class="ref"[^>]*>.*?</a>', "", fragment, flags=re.S)
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", sep, fragment))).strip()


def description(page):
    """<meta name="description"> の中身"""
    return html.unescape(re.search(r'name="description" content="([^"]*)"', page).group(1))


def article_dates(page):
    """記事の（調査日, 最後の更新日）。更新していなければ、どちらも調査日。調査日がなければ None"""
    surveyed = SURVEYED_RE.search(page)
    if not surveyed:
        return None
    return surveyed.group(1), (UPDATED_RE.findall(page) or [surveyed.group(1)])[-1]


def short_title(title):
    """記事の題名の前半（「：」または「？ 」まで。カードで大きく出る部分）"""
    return re.split(r"：|(?<=？)\s+", title)[0]


def read_index():
    """トップページの（カテゴリの一覧, 記事カードの一覧）を、書いてある順に返す。
    カテゴリ: {"name", "icon"}、カード: {"name"（記事名）, "seq", "ends", "cat"（カテゴリ名）, "icon", "inner", "html"}"""
    page = re.sub(r"<!--.*?-->", "", read("index.html"), flags=re.S)
    cats, cards = [], []
    for m in INDEX_RE.finditer(page):
        if m.group("heading") is not None:
            cats.append({"name": re.sub(r"（.*?）", "", plain(m.group("heading"))).strip(), "icon": m.group("icon")})
            continue
        card = {k: m.group(k) for k in ("name", "seq", "ends", "inner")}
        card.update(cat=cats[-1]["name"] if cats else "", icon=cats[-1]["icon"] if cats else None, html=m.group(0))
        cards.append(card)
    return cats, cards
