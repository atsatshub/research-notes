"""見直しの時期が来た記事を出す（任意の補助ツール）。

使い方（リポジトリのルートで）:
    python3 -I tools/review_due.py            # 今月（日本時間）までに見直す記事と、期限のある記事
    python3 -I tools/review_due.py 2027-04    # その月までに見直す記事
    python3 -I tools/review_due.py --all      # 全記事を、見直す月の順に

見直す月と確かめることは tools/review_plan.md に書く（記事ごとに1行）。
出すもの:
1. 見直しの時期が来た記事（見直す月が、指定した月かそれより前）。月ごとに、確かめることと一緒に出す
2. 期限のある記事（p.ended-note の data-ends）のうち、この31日のうちに期限が過ぎたもの・これから31日以内に期限が来るもの
3. 表の誤り（表にない記事、記事のない行、月の書き方の誤り、同じ記事が2行）。あれば終了コード 1

見直したら、記事を直し（更新日・免責欄の一言）、review_plan.md の月を次に見直す月へ送る。
"""
import datetime
import os
import re
import sys

# -I（隔離モード）ではこのフォルダが検索先に入らないので、自分で足してから読み込む
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import make_data  # noqa: E402
import update_pages  # noqa: E402

PLAN_PATH = "tools/review_plan.md"
ROW_RE = re.compile(r"^\|\s*([a-z0-9][a-z0-9-]*)\s*\|\s*([^|]*?)\s*\|\s*([^|]*?)\s*\|\s*$")


def read_plan():
    """review_plan.md を読み、（{記事名: (YYYY-MM, 確かめること)}, [誤り]）を返す"""
    plan, errs = {}, []
    with open(PLAN_PATH, encoding="utf-8") as f:
        for n, line in enumerate(f, 1):
            m = ROW_RE.match(line.rstrip("\r\n"))
            if not m:
                continue
            name, month, what = m.groups()
            if not re.fullmatch(r"20\d\d-(0[1-9]|1[0-2])", month):
                errs.append(f"{PLAN_PATH} {n}行目: 月は YYYY-MM で書く（{name}: {month}）")
                continue
            if not what:
                errs.append(f"{PLAN_PATH} {n}行目: 確かめることが空（{name}）")
            if name in plan:
                errs.append(f"{PLAN_PATH} {n}行目: {name} が2行ある")
            plan[name] = (month, what)
    return plan, errs


def plan_errors():
    """表の誤りと、表と記事の食い違い（check_site.py も使う）"""
    plan, errs = read_plan()
    names = [a["name"] for a in make_data.read_index()]
    errs += [f"{PLAN_PATH} にない記事: {n}（1行足す）" for n in names if n not in plan]
    errs += [f"{PLAN_PATH} の {n} に当たる記事が index.html にない" for n in plan if n not in names]
    return errs


def short_title(title):
    """記事の題名の「：」より前（カードで大きく出る部分）"""
    return title.split("：")[0]


def main():
    if not os.path.exists("CLAUDE.md"):
        sys.exit("リポジトリのルートで実行してください")
    sys.stdout.reconfigure(errors="backslashreplace")
    args = sys.argv[1:]
    today = update_pages.today_jst()
    show_all = "--all" in args
    until = next((a for a in args if re.fullmatch(r"20\d\d-(0[1-9]|1[0-2])", a)), today[:7])
    plan, _ = read_plan()
    titles = {a["name"]: short_title(a["title"]) for a in make_data.read_index()}

    # 1. 見直しの時期が来た記事
    due = sorted((m, n, w) for n, (m, w) in plan.items() if n in titles and (show_all or m <= until))
    head = "全記事の見直す月" if show_all else f"{until} までに見直す記事"
    print(f"== {head}（{len(due)}本）")
    month = None
    for m, n, w in due:
        if m != month:
            month = m
            print(f"[{m}]")
        print(f"  - {n}（{titles[n]}）: {w}")

    # 2. 期限のある記事
    ends = update_pages.article_ends()
    day = datetime.date.fromisoformat(today)
    soon = (day + datetime.timedelta(days=31)).isoformat()
    ago = (day - datetime.timedelta(days=31)).isoformat()
    over = sorted((d, n) for n, d in ends.items() if ago <= d < today)
    near = sorted((d, n) for n, d in ends.items() if today <= d <= soon)
    if over or near:
        print("== 期限のある記事")
        for d, n in over:
            print(f"  - {n}: {d} に期限が過ぎた（記事とカードに「終了」が出ている。続きの記事を書くか決める）")
        for d, n in near:
            print(f"  - {n}: {d} に期限（31日以内）")

    # 3. 表の誤り
    errs = plan_errors()
    if errs:
        print("== 表の誤り")
        for e in errs:
            print("  -", e)
    sys.exit(1 if errs else 0)


if __name__ == "__main__":
    main()
