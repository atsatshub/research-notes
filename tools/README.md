# tools/ — 記事づくりの補助ツール

サイト本体（HTML・CSS・素のJS）はこのフォルダに**依存しません**。記事を作る・確かめるときに使う任意の道具です。
どれもリポジトリのルートで実行します。Python は `-I`（隔離モード）で実行します。

| ファイル | 役割 |
|---|---|
| `build_article.py` | 下書き（`[[key]]` で出典を参照）と出典リスト（`sources.py`）から、出典番号を自動で振った完成版を作る |
| `update_pages.py` | 全ページに「本文へ移動」のリンク、パンくずのカテゴリへのリンク、構造化データ（JSON-LD）、共有されたときの画像（og:image＝記事の最初の写真）、RSS の案内を入れる。期限のある記事（`p.ended-note`）は、期限をトップのカードに写し、期限を過ぎていれば知らせを出したままにする。何度実行してもよい。`build_article.py` も最後にこれを呼ぶ。全ページを対象にしたときは、最後に `make_data.py` と同じ処理もする |
| `make_data.py` | 検索用のデータ（`assets/search-index.json`。記事の中の見出し・要点）、関連する記事（`assets/related.json`。本文の言葉の近さで4件）、RSS（`feed.xml`）を作る。ふだんは `update_pages.py` が呼ぶので、単独で実行しなくてよい |
| `make_thumbs.py` | 記事一覧のサムネイルを作る（各記事の最初の写真を 4:3 に切り抜いて `articles/images/thumbs/` へ。どの記事にも写真を1枚以上入れる）。トップ末尾の「記事一覧の写真の出典」も作り直す。Pillow が必要。何度実行してもよい |
| `drop_source.py` | 公開済みの記事から出典を1件消し、後ろの番号を詰める |
| `check_site.py` | HTML を読むだけでできるチェック（head・canonical・sitemap・出典の対応・文字数ルール・サムネイルと写真の出典、検索用のデータ・関連する記事・RSS が古くないか、決めたもの以外のスクリプト・通信先がないか、など） |
| `check_pages.js` | ブラウザ（Playwright）での表示チェック（はみ出し・折りたたみ・出典の吹き出し・印刷・トップの検索） |
| `check_links.py` | 外部リンクが開けるか（200 以外を表示） |
| `shot.js` | ページの一部をスクリーンショットして目で確認する |

## 新しい記事を作る流れ

1. **調査**: 公的機関・公式サイトの情報を集める（CLAUDE.md 第2章の優先順位）。
   - 調べものはサブエージェントに分けて並行で行ってよい。ただし、記事に書く数字・日付・条件は、**自分で公式ページを開いて確かめてから**使う。
   - 確かめられなかったことは載せないか、記事の「今回確認できなかった点」（`.note`）に書く。
   - 自動アクセスを拒むサイト（403 など）は、ブラウザ相当の取得（WebFetch）で読む。ブラウザのふりをするヘッダーを付けて回避することはしない。
2. **下書き**: 作業用フォルダ（リポジトリの外）に `article_src.html` と `sources.py` を作る。
   - `article_src.html` は `template.html` をもとに書く。head（canonical・OGP・site.js）も最初から入れる。
   - 出典を参照する場所に `[[key]]`、出典一覧を置く場所に `<!-- SOURCES -->` と書く。
   - `sources.py` の形式は `build_article.py` の説明を参照。
3. **ビルド**: `python3 -I tools/build_article.py <下書き> <sources.py> articles/<ファイル名>.html`
4. **一覧への追加**: `index.html`（新しい記事が上、カテゴリは `h3.article-group-title`、`<li data-seq="いま一番大きい番号＋1">`）と `sitemap.xml` に追加する。トップページの `lastmod` も追加した日にする。
   - 記事のパンくずのカテゴリ名は、`index.html` の見出しと同じにする（`update_pages.py` がリンクにする）。
   - 追加したら `python3 -I tools/update_pages.py` を実行する。構造化データと共有用の画像（og:image）が入り、検索用のデータ・関連する記事・RSS も作り直される。
   - 公開済みの記事の題名・説明・調査日・更新日・見出しを直したときも、`python3 -I tools/update_pages.py` を実行する（検索用のデータなども作り直される。古いままだと `check_site.py` が知らせる）。
   - `python3 -I tools/make_thumbs.py` で、一覧のサムネイルと「記事一覧の写真の出典」を作る（記事の最初の写真を差し替えたら `--force`）。
     ほかの記事と同じ写真になる・被写体が写真の端にあるときは、`make_thumbs.py` の `ADJUST` で使う写真や切り抜く位置を変える。
5. **確認**:
   - `python3 -I tools/check_site.py` → `ALL OK` になるまで直す
   - `node tools/check_pages.js articles/<新しい記事>.html` → `ALL OK`
   - `python3 -I tools/check_links.py articles/<新しい記事>.html`
   - `node tools/shot.js ...` で、グラフ・表・カードを幅375pxで目で見る（ライトとダーク）
6. **公開**（CLAUDE.md 第6章でオーナーが了承済み）:
   - 作業ブランチにコミットしてプッシュし、プルリクエストを作って `main` にマージする。
   - 直前の PR がマージ済みなら、作業ブランチを `origin/main` から作り直してから始める。
   - GitHub の MCP ツールでマージするときは、`expectedHeadSha` に 40 文字の完全な SHA を渡す（`git rev-parse HEAD`）。
   - マージ後、公開URL（`https://atsatshub.github.io/research-notes/...`）が 200 を返し、新しい内容が出るまで待って確かめる（反映は通常1〜3分）。

## 公開済みの記事を直すとき

- 完成版の HTML を直接編集してよい（下書きは残っていないことがある）。出典を消すときは `drop_source.py` を使う。
- 事実を更新したら、記事冒頭に「更新日」を追加し、免責欄に「〇年〇月〇日更新: 何を更新したか」を一言書く。`sitemap.xml` の lastmod も更新日にする（CLAUDE.md 第3章）。
- 言い回しの修正だけなら更新日は付けなくてよい。
- リンク切れ（`check_links.py` で 404）は、まずブラウザ相当の取得（WebFetch）で本当に開けないか確かめる（自動アクセスを拒むだけのサイトもある）。
  直すときは、新しいURL → 同じ資料の新しい版 → Internet Archive の保存版 → 別の公的な出典 の順で探し、どれもなければその文を消す。
  - 保存版は `https://web.archive.org/web/<時刻>/<元のURL>` をリンク先にし、題名の後ろに「（PDF、保存版、2026年9月2日時点）」のように書く。
  - 差し替えた行の末尾には「（閲覧日 〇年〇月〇日）」を付ける。数字が変わった・文を消したときは、更新日と免責欄の一言も足す。
  - 月ごとに置き換わる統計（IPA の月次の統計など）は、古い月のファイルが消えるので、新しい月の数字に直す。

## 期限のある記事（セール・催し・きっぷなど）

- 期間が決まったものを扱う記事は、冒頭（`ul.article-meta` の直後）に `<p class="ended-note" data-ends="YYYY-MM-DD" hidden>…</p>` を置く（書き方は `template.html`）。
  `data-ends` は、その記事が役に立つ最後の日（セールの最終日・利用期間の最終日・閉幕日など）。
- 期限を過ぎると、`assets/site.js` が記事の知らせを出し、トップ・関連する記事のカードに「終了」の印を付ける（閲覧者の端末の日付で判断）。
- `update_pages.py` が、期限をトップのカード（`<li data-seq="…" data-ends="…">`）に写す。期限のあとに実行すると、記事の `hidden` も外す（スクリプトが動かない環境でも知らせが出る）。
- `check_site.py` は、書き方の誤り、カードと記事の期限の食い違い、期限を過ぎたのに `hidden` が残っていることを知らせる（どれも `update_pages.py` の実行で直る）。
- 知らせの文は、終わったこと・数字がいつのものか・次にも使える部分を、2〜3文で書く。セールが次の年も開かれるときは、記事を新しく書くか更新して、`data-ends` を新しい期限にする。

## Playwright について

`check_pages.js` と `shot.js` は Playwright（Chromium）を使います。Claude Code のクラウド環境では最初から入っていて、
`require('playwright')` がどこからでも使えます。ほかの環境では別途用意してください
（サイトのリポジトリに `package.json` などは置きません）。
