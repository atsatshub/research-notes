/*
  ブラウザでの表示チェック（Playwright を使う任意の補助ツール。サイト本体はこれに依存しない）

  使い方（リポジトリのルートで）:
    node tools/check_pages.js                     # 全記事
    node tools/check_pages.js articles/xxx.html   # 指定した記事だけ
  （4本ずつ並行して調べる。トップページは毎回調べる）

  確認すること（記事ごと）
  - 幅375・1024px × ライト・ダークで、JSエラーがない・ページが横にはみ出さない
  - 「くわしく」(details.item-more) が最初は閉じていて、「すべて開く」で全部開き、もう一度押すと閉じる
  - 出典 [n]: マウスを乗せると吹き出しが出る、タップすると移動せずに吹き出しが出る（画面内に収まる）、
    #src-n で開くと出典一覧が開く、リンク切れの [n] がない
  - 幅320px と「文字を大きめ」で、ページが横にはみ出さない／表の中だけが横にスクロールしていないか（参考表示）
  - 指示文（.note.prompt）に「コピー」ボタンがあり、題名と出典番号を除いた文がコピーされる
  - 印刷時（ダーク設定でも）本文が暗い文字になる
  トップページ: 記事数の表示、カテゴリのボタン、検索の動作
  問題がなければ最後に「ALL OK」と出る。

  Playwright が入っていない環境では、npm で入れるか、使える環境で実行する（CLAUDE.md の方針により、
  サイトのファイルには package.json などを置かない）。
*/
const { chromium } = require("playwright");
const fs = require("fs");
const http = require("http");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const AT_ONCE = 4; // 並行して調べる記事の数

// トップの検索で確かめる言葉と、上から2件までに出てほしい記事（assets/index.js）
const SEARCHES = [
  ["英語の勉強", "ai-eigo-gakushu-2026"],
  ["中国出張", "qingdao-shuccho-2026"],
  ["ふるさと納税 いつまで", "furusato-nozei-2026"],
  ["パソコンの買い方", "pc-kosupa-kaikata-2026"],
  ["AIの料金", "ai-yuryo-plan-2026"],
  ["ITパスポートの勉強法", "it-passport-1week"],
  ["ロードバイク おすすめ", "roadbike-hajimekata"],
  ["確定申告のやり方", "kakutei-shinkoku-2026"],
  ["SSD", "pc-storage-zousetsu-2026"],
];

let browser;
let failures = 0;
const notes = [];

function ok(cond, message) {
  if (cond) return;
  failures++;
  console.log("  FAIL", message);
}

const pageWidth = (p) => p.evaluate(() => document.documentElement.scrollWidth);

// 新しい画面でページを開いて fn を実行する（setup はページを開く前に行うこと）
async function withPage(url, options, fn, setup) {
  const context = await browser.newContext(options);
  try {
    const p = await context.newPage();
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    if (setup) await setup(p);
    await p.goto(url);
    await fn(p, errors);
  } finally {
    await context.close();
  }
}

// ---------- 記事 ----------
const allFolded = (p, open) => p.$$eval("details.item-more", (d, want) => d.every((x) => x.open === want), open);

async function checkFolding(p, f) {
  const btn = p.locator("button.expand-all");
  ok(await btn.isVisible(), `${f}: すべて開くボタンが見えない`);
  await btn.click();
  ok(await allFolded(p, true), `${f}: すべて開くで開かない`);
  ok((await pageWidth(p)) <= 375, `${f}: 全部開くと横にはみ出す`);
  await btn.click();
  ok(await allFolded(p, false), `${f}: もう一度押しても閉じない`);
}

async function checkRefHover(p, f) {
  await p.locator("a.ref:visible").first().hover(); // 閉じた「くわしく」の中の番号は飛ばす
  await p.waitForTimeout(100);
  ok(!!(await p.$(".ref-pop")), `${f}: マウスを乗せても吹き出しが出ない`);
  await p.mouse.move(5, 5);
  await p.waitForTimeout(400);
  ok(!(await p.$(".ref-pop")), `${f}: 吹き出しが消えない`);
}

async function checkLayouts(url, f) {
  for (const [width, colorScheme] of [[375, "light"], [375, "dark"], [1024, "light"], [1024, "dark"]]) {
    await withPage(url, { viewport: { width, height: 800 }, colorScheme }, async (p, errors) => {
      const at = `${f} ${width} ${colorScheme}`;
      ok(errors.length === 0, `${at}: JSエラー ${errors}`);
      ok((await pageWidth(p)) <= width, `${at}: 横にはみ出す`);
      ok(await allFolded(p, false), `${f}: くわしくが最初から開いている`);
      if (colorScheme !== "light") return;
      if (width === 375 && (await p.$("details.item-more"))) await checkFolding(p, f);
      if (width === 1024 && (await p.$("a.ref"))) await checkRefHover(p, f);
    });
  }
}

async function checkRefTap(url, f) {
  await withPage(url, { viewport: { width: 375, height: 740 }, hasTouch: true, isMobile: true }, async (p) => {
    if (!(await p.$("a.ref"))) return;
    const before = await p.evaluate(() => location.hash);
    await p.locator("a.ref:visible").first().tap();
    await p.waitForTimeout(150);
    ok(!!(await p.$(".ref-pop")), `${f}: タップで吹き出しが出ない`);
    ok((await p.evaluate(() => location.hash)) === before, `${f}: タップでページが移動した`);
    const box = await p.$eval(".ref-pop", (e) => e.getBoundingClientRect().toJSON()).catch(() => ({ left: 0, right: 9999 }));
    ok(box.left >= 0 && box.right <= 375, `${f}: 吹き出しが画面からはみ出す`);
  });
}

// #src-n で出典一覧が開く・リンク切れの [n]
async function checkSources(url, f) {
  await withPage(url + "#src-2", { viewport: { width: 375, height: 740 } }, async (p) => {
    await p.waitForTimeout(200);
    if (await p.$("#sources")) ok(await p.$eval("#sources", (d) => d.open), `${f}: #src-2 で出典一覧が開かない`);
    const lost = await p.$$eval("a.ref", (as) => as.filter((a) => !document.querySelector(a.getAttribute("href"))).length);
    ok(lost === 0, `${f}: 行き先のない [n]`);
  });
}

// 幅320px・文字大きめ（はみ出しは FAIL、表の中だけの横スクロールは参考表示）
async function checkTight(url, f) {
  const large = (p) => p.addInitScript(() => { try { localStorage.setItem("rn-font", "large"); } catch (e) {} });
  for (const [width, setup, label] of [[320, null, "幅320"], [375, large, "幅375・文字大きめ"]]) {
    await withPage(url, { viewport: { width, height: 800 } }, async (p) => {
      await p.evaluate(() => document.querySelectorAll("details").forEach((d) => (d.open = true)));
      ok((await pageWidth(p)) <= width, `${f}: ${label}で横にはみ出す`);
      const tables = await p.$$eval(".table-wrap:not(.is-wide)", (t) => t.filter((x) => x.scrollWidth > x.clientWidth + 1).length);
      if (tables) notes.push(`${f}: ${label}で表${tables}個が表の中で横スクロール（許容範囲か目で確認）`);
    }, setup);
  }
}

// 指示文のコピー（ボタンの数と、題名を除いた文が入るか）
async function checkCopy(url, f) {
  if (!/class="note prompt"/.test(fs.readFileSync(path.join(ROOT, f), "utf8"))) return;
  const fakeClipboard = (p) => p.addInitScript(() =>
    Object.defineProperty(navigator, "clipboard", { value: { writeText: (t) => ((window.__copied = t), Promise.resolve()) } }));
  await withPage(url, { viewport: { width: 375, height: 740 } }, async (p) => {
    const boxes = await p.$$eval(".note.prompt", (x) => x.length);
    ok((await p.$$eval(".note.prompt > .copy-btn", (x) => x.length)) === boxes, `${f}: コピーボタンのない指示文がある`);
    const copied = await p.evaluate(async () => {
      const out = [];
      for (const x of document.querySelectorAll(".note.prompt")) {
        for (let d = x.closest("details"); d; d = d.parentElement.closest("details")) d.open = true;
        window.__copied = "";
        x.querySelector(".copy-btn").click();
        await new Promise((r) => setTimeout(r, 0));
        const lines = window.__copied.split("\n").length;
        out.push(window.__copied.length > 10 && lines > x.querySelectorAll("br").length && !/\[\d+\]/.test(window.__copied));
      }
      return out;
    });
    ok(copied.every(Boolean), `${f}: コピーした指示文が違う ${copied}`);
  }, fakeClipboard);
}

async function checkPrint(url, f) {
  await withPage(url, { colorScheme: "dark" }, async (p) => {
    await p.emulateMedia({ media: "print" });
    const color = await p.evaluate(() => getComputedStyle(document.body).color);
    ok(color === "rgb(31, 35, 40)", `${f}: 印刷時の文字色が ${color}`);
  });
}

async function checkArticle(f) {
  const url = "file://" + path.join(ROOT, f);
  for (const check of [checkLayouts, checkRefTap, checkSources, checkTight, checkCopy, checkPrint]) {
    await check(url, f).catch((e) => ok(false, `${f}: 途中で止まった（${check.name}）: ${e.message.split("\n")[0]}`));
  }
  console.log("checked", f);
}

// ---------- トップページ ----------
// 検索用のデータは file:// では読めないので、手元のサーバーから開く
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".jpg": "image/jpeg" };

function startServer() {
  const server = http.createServer((req, res) => {
    const file = path.join(ROOT, path.normalize(decodeURIComponent(req.url.split("?")[0])));
    fs.readFile(file, (e, data) => {
      res.writeHead(e ? 404 : 200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream" });
      res.end(e ? "" : data);
    });
  });
  return new Promise((done) => server.listen(0, "127.0.0.1", () => done(server)));
}

async function checkSearch(p, word, want) {
  await p.fill("#article-search", word);
  await p.waitForFunction(() => /件見つかりました（全.*見出し/.test(document.querySelector(".article-count").textContent), null, { timeout: 5000 })
    .catch(() => ok(false, `index: 「${word}」で、記事の中の見出しを探していない`));
  const top = await p.$$eval("ul.article-list > li", (l) => l.filter((x) => x.offsetParent).slice(0, 2).map((x) => x.querySelector(".article-card").getAttribute("href")));
  ok(top.includes(`articles/${want}.html`), `index: 「${word}」で ${want} が上に出ない（${top.join("、")}）`);
}

async function checkTop() {
  const server = await startServer();
  await withPage(`http://127.0.0.1:${server.address().port}/index.html`, { viewport: { width: 375, height: 800 } }, async (p, errors) => {
    const count = (selector) => p.$$eval(selector, (x) => x.length);
    const total = await count("ul.article-list > li > .article-card");
    ok((await count("ul.article-list .article-card-thumb")) === total, "index: サムネイルのない記事カードがある（tools/make_thumbs.py）");
    ok((await p.textContent(".article-count")).includes(`全${total}件`), "index: 記事数の表示が違う");
    ok((await count(".category-chips .chip")) === (await count("h3.article-group-title")) + 1, "index: カテゴリのボタンの数が違う");
    await p.fill("#article-search", "zzzz-no-hit");
    await p.waitForTimeout(100);
    ok(await p.isVisible(".search-empty"), "index: 該当なしの表示が出ない");
    for (const [word, want] of SEARCHES) await checkSearch(p, word, want);
    await p.fill("#article-search", "");
    ok((await count(".flat-list > li")) === 0, "index: 検索をやめても、カテゴリ別の並びに戻らない");
    ok(errors.length === 0, "index: JSエラー " + errors);
    ok((await pageWidth(p)) <= 375, "index: 横にはみ出す");
    console.log("checked index.html（" + total + "件）");
  });
  server.close();
}

async function main() {
  const listed = fs.readdirSync(path.join(ROOT, "articles")).filter((f) => f.endsWith(".html")).sort().map((f) => "articles/" + f);
  const queue = process.argv.length > 2 ? process.argv.slice(2) : listed;
  browser = await chromium.launch();
  const worker = async () => { while (queue.length) await checkArticle(queue.shift()); };
  await Promise.all(Array.from({ length: AT_ONCE }, worker));
  await checkTop();
  await browser.close();
  notes.sort().forEach((n) => console.log("  NOTE", n));
  console.log(failures ? `${failures} FAILURES` : "ALL OK");
  process.exit(failures ? 1 : 0);
}

main();
