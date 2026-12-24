/*
  サイト共通スクリプト（ライブラリなし。外へ送るのは、設定した人だけが使う「GitHub と揃える」機能の通信だけ）
  全ページの <head> で defer なしで読み込む（表示設定をちらつきなく反映するため）。

  ファイルの分け方
  - assets/site.js    … 全ページ共通（このファイル）
  - assets/article.js … 記事ページだけで使うもの（</body> の直前で defer で読み込む）
  - assets/index.js   … トップページだけで使うもの（同じく defer）
  article.js と index.js は、このファイルの最後の「共通の道具」（window.RN）を使い、
  RN.onPage に渡した関数で、それぞれのページの準備をする。

  このファイルの中身
  1. 表示設定（文字サイズ・配色）を、この端末のブラウザに保存して反映する
  2. 小さな道具（要素を作る・コピー・サイトの中のファイルを読む・調査日からの経過）
  3. この端末に残す記録（ブラウザの localStorage だけ。外には送らない）
     - あとで読む: 記事の「あとで読む」で保存し、トップの「保存した記事」で一覧する
     - お気に入り: 記事の「☆ お気に入り」で入れ、カードに「お気に入り」の印を出し、トップの「お気に入り」で一覧する
     - 読んだ記事: 読み進んだ割合と章を記録し、カードに「読みかけ」「読了」の印を出す。
       メニューの「この端末の記録」で、記録をやめる・消すことができる
     - 前回の訪問より後に追加された記事に「新着」の印を出す
  4. GitHub と揃える（3 の例外）: 閲覧者が自分の GitHub の非公開リポジトリと鍵を設定したときだけ、
     読んだ記事の記録とお気に入りをそのリポジトリ（api.github.com）と揃え、ほかの端末でも印を出す
     （設定の入口は「#sync-setup」を付けて開いたメニュー）
  5. 記事カード: 題名を「：」の前後で分け、後ろを小さく表示する。印とカテゴリ名を添える。
     期限（data-ends="YYYY-MM-DD"、その日まで）を過ぎた記事には「終了」の印を付ける
     （期限は記事の p.ended-note に書き、tools/update_pages.py がトップのカードにも写す）
  6. ヘッダーの「メニュー」（この記事の目次・記事を探す・カテゴリ・ページ・表示設定・この端末の記録）
*/
(function () {
  "use strict";

  var root = document.documentElement;
  var RN = (window.RN = {}); // article.js・index.js と共用する道具（中身は最後に入れる）

  // ==================== 表示設定 ====================

  var KEY_THEME = "rn-theme";
  var KEY_FONT = "rn-font";

  function load(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (e) {
      return null;
    }
  }

  function save(key, value) {
    try {
      if (value) window.localStorage.setItem(key, value);
      else window.localStorage.removeItem(key);
    } catch (e) {
      /* 保存できない環境では、その場だけ反映する */
    }
  }

  function applyTheme(value) {
    if (value === "light" || value === "dark") root.setAttribute("data-theme", value);
    else root.removeAttribute("data-theme");
  }

  function applyFont(value) {
    if (value === "large") root.setAttribute("data-font", value);
    else root.removeAttribute("data-font");
  }

  applyTheme(load(KEY_THEME));
  applyFont(load(KEY_FONT));

  // ==================== 小さな道具 ====================

  var IS_WEB = /^https?:$/.test(location.protocol); // file:// で直接開いたときは、ほかのファイルを読めない
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var SCROLL = reduceMotion ? "auto" : "smooth";

  function ready(fn) {
    if (document.readyState !== "loading") fn();
    else document.addEventListener("DOMContentLoaded", fn);
  }

  // 要素を作る（attrs は属性、text は中の文字）
  function el(tag, attrs, text) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      node.setAttribute(k, attrs[k]);
    });
    if (text) node.textContent = text;
    return node;
  }

  // 条件に合う要素を配列で返す
  function all(node, selector) {
    return Array.prototype.slice.call(node.querySelectorAll(selector));
  }

  // リストの項目（直下の <li>）を配列で返す
  function listItems(list) {
    return Array.prototype.filter.call(list.children, function (c) {
      return c.tagName === "LI";
    });
  }

  function isPlainObject(v) {
    return !!v && typeof v === "object" && !Array.isArray(v);
  }

  // 要素の先頭が見えるところまで、画面を送る
  function scrollToTop(node) {
    node.scrollIntoView({ block: "start", behavior: SCROLL });
  }

  // アドレス欄の URL を、移動せずに書き換える
  function replaceUrl(url) {
    if (IS_WEB && window.history && history.replaceState) history.replaceState(null, "", url);
  }

  // 文字列をクリップボードへ（できたかどうかを done に伝える）
  function copyText(text, done) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        function () {
          done(true);
        },
        function () {
          done(false);
        }
      );
    } else {
      done(false);
    }
  }

  // サイトの基準の場所（トップなら ""、記事なら "../"）。ヘッダーのロゴのリンクから求める
  function siteBase() {
    var home = document.querySelector(".site-title");
    var href = home ? home.getAttribute("href") || "" : "";
    return href.replace(/index\.html$/, "");
  }

  // いま開いているページの名前（例: articles/data-center.html → data-center）
  function pageName() {
    return location.pathname.split("/").pop().replace(/\.html$/, "");
  }

  // サイトの中のファイルを読む（type は "text" か "json"）
  function fetchSite(path, type) {
    if (!IS_WEB || !window.fetch) return Promise.reject(new Error("ファイルを読めない環境"));
    return fetch(siteBase() + path).then(function (res) {
      if (!res.ok) throw new Error(path + " を読めない");
      return res[type]();
    });
  }

  // サイトの中の HTML を読み、文書（Document）にして返す
  function fetchPage(path) {
    if (!window.DOMParser) return Promise.reject(new Error("HTML を読めない環境"));
    return fetchSite(path, "text").then(function (html) {
      return new DOMParser().parseFromString(html, "text/html");
    });
  }

  // 調査日・更新日からの経過（「（3日前）」のように、日付の後ろに添える）
  function daysSince(iso) {
    var then = new Date(iso + "T00:00:00+09:00").getTime();
    if (isNaN(then)) return null;
    return Math.max(0, Math.floor((Date.now() - then) / 86400000));
  }

  function agoText(days) {
    if (days === null) return "";
    if (days < 1) return "今日";
    if (days < 31) return days + "日前";
    if (days < 365) return Math.floor(days / 30) + "か月前";
    return Math.floor(days / 365) + "年以上前";
  }

  function addAgo(timeEl) {
    var iso = timeEl.getAttribute("datetime");
    var text = agoText(daysSince(iso));
    if (!text || (timeEl.nextSibling && timeEl.nextSibling.className === "ago")) return;
    timeEl.insertAdjacentElement("afterend", el("span", { class: "ago" }, "（" + text + "）"));
  }

  // 期限（data-ends="YYYY-MM-DD"。その日まで）を過ぎたか。この端末の日付で比べる
  function isEnded(ymd) {
    if (!/^\d{4}-\d\d-\d\d$/.test(ymd || "")) return false;
    var d = new Date();
    var today = d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
    return today > ymd;
  }

  // ==================== この端末に残す記録（ブラウザの localStorage だけ。外には送らない） ====================

  var KEY_SAVED = "rn-saved"; // あとで読む: 記事名の配列（新しく保存したものが先）
  var KEY_READ = "rn-read"; // 読んだ記事: { 記事名: [開いた時刻, いちばん先まで読んだ割合, 最後にいた章の id, そのときの割合] }
  var KEY_HISTORY = "rn-history"; // "off" のとき、読んだ記事を記録しない
  var KEY_SEEN = "rn-seen"; // トップで見た新着: [前回までに見た通し番号, いま見ている通し番号, 区切りを進めた時刻]
  // お気に入り: { 記事名: [入れた・外した時刻, 1＝お気に入り / 0＝外した] }
  // （外した記録も残す。GitHub と揃えるときに、外したことをほかの端末へ伝えるため）
  var KEY_FAV = "rn-fav";
  var SAVED_MAX = 200; // 保存できる記事の数
  var FAV_MAX = 1000; // お気に入りの記録の数（超えたら、外した記録、古い記録の順に捨てる）
  var READ_MAX = 1000; // 読んだ記事の記録の数（超えたら、開いただけの記録、古い記録の順に捨てる）
  var READ_DONE = 90; // この割合まで読んだら「読了」
  var READ_PART = 10; // この割合まで読んだら「読みかけ」（開いてすぐ閉じた記事は数えない）
  var SEEN_HOURS = 6; // 前の訪問からこの時間があいたら、「新着」の区切りを進める

  function loadJson(key, fallback) {
    try {
      var v = JSON.parse(load(key));
      return v === null || v === undefined ? fallback : v;
    } catch (e) {
      return fallback;
    }
  }

  function savedList() {
    var v = loadJson(KEY_SAVED, []);
    return Array.isArray(v)
      ? v.filter(function (x) {
          return typeof x === "string";
        })
      : [];
  }

  function setSaved(slug, on) {
    var list = savedList().filter(function (x) {
      return x !== slug;
    });
    if (on) list.unshift(slug);
    save(KEY_SAVED, list.length ? JSON.stringify(list.slice(0, SAVED_MAX)) : "");
  }

  function favMap() {
    var v = loadJson(KEY_FAV, {});
    return isPlainObject(v) ? v : {};
  }

  // お気に入りの記事名（新しく入れたものが先）
  function favList() {
    var m = favMap();
    return Object.keys(m)
      .filter(function (k) {
        return Array.isArray(m[k]) && m[k][1] === 1;
      })
      .sort(function (a, b) {
        return (m[b][0] || 0) - (m[a][0] || 0);
      });
  }

  // お気に入りの記録を FAV_MAX までにする（外した記録、古い記録の順に捨てる）
  function pruneFav(m) {
    var keys = Object.keys(m);
    if (keys.length <= FAV_MAX) return m;
    keys
      .sort(function (a, b) {
        return (m[b][1] || 0) - (m[a][1] || 0) || (m[b][0] || 0) - (m[a][0] || 0);
      })
      .slice(FAV_MAX)
      .forEach(function (k) {
        delete m[k];
      });
    return m;
  }

  function setFav(slug, on) {
    var m = mergeFav(favMap(), {}, 0); // 形の崩れた記録を落としてから足す
    m[slug] = [Date.now(), on ? 1 : 0];
    save(KEY_FAV, JSON.stringify(pruneFav(m)));
    // 少し待って GitHub と揃える（設定した人だけ）
    scheduleSync(1500);
  }

  function historyOn() {
    return load(KEY_HISTORY) !== "off";
  }

  function readMap() {
    var v = loadJson(KEY_READ, {});
    return isPlainObject(v) ? v : {};
  }

  // 読んだ割合（0〜100）と、いまいる章を記録する
  function recordRead(slug, percent, sectionId) {
    if (!historyOn() || !slug) return;
    var map = readMap();
    var old = Array.isArray(map[slug]) ? map[slug] : [0, 0, "", 0];
    var entry = [Date.now(), Math.max(old[1] || 0, percent), old[2] || "", old[3] || 0];
    // 最後にいた場所は、本文を読み進めたときだけ書き換える（開いてすぐ閉じても、前回の続きが消えないように）
    if (percent >= READ_PART) {
      entry[2] = sectionId || "";
      entry[3] = percent;
    }
    map[slug] = entry;
    save(KEY_READ, JSON.stringify(pruneRead(map)));
    // 「読みかけ」「読了」に変わったら、少し待って GitHub と揃える（設定した人だけ）
    if (readState(old) !== readState(entry)) scheduleSync(3000);
  }

  // 記録の数を READ_MAX までにする（開いただけの記録、古い記録の順に捨てる）
  function pruneRead(map) {
    var keys = Object.keys(map);
    if (keys.length <= READ_MAX) return map;
    keys
      .sort(function (a, b) {
        var ra = readState(map[a]) ? 1 : 0;
        var rb = readState(map[b]) ? 1 : 0;
        return rb - ra || (map[b][0] || 0) - (map[a][0] || 0);
      })
      .slice(READ_MAX)
      .forEach(function (k) {
        delete map[k];
      });
    return map;
  }

  // 記録からの状態: "done"（最後まで読んだ）/ "part"（途中まで）/ ""（なし）
  function readState(entry) {
    if (!Array.isArray(entry)) return "";
    if ((entry[1] || 0) >= READ_DONE) return "done";
    return (entry[1] || 0) >= READ_PART ? "part" : "";
  }

  // 「続きから読む」を出してよい記録か（途中まで読んでいて、最後にいた場所が記事の頭ではない）
  function canResume(entry) {
    return readState(entry) === "part" && (entry[3] || 0) >= READ_PART;
  }

  // 「新着」の区切り（これより大きい通し番号の記事が、前回の訪問より後に追加されたもの）を返す。
  // newest は、いま一番新しい記事の通し番号。
  // 前の訪問から時間があいていたら区切りを進めるので、同じ訪問のあいだは「新着」の印が残る
  function lastSeen(newest) {
    var now = Date.now();
    var seen = loadJson(KEY_SEEN, null);
    if (!Array.isArray(seen) || seen.length !== 3) seen = [newest, newest, now];
    else if (now - seen[2] > SEEN_HOURS * 3600000) seen = [seen[1], newest, now];
    else seen[1] = newest;
    save(KEY_SEEN, JSON.stringify(seen));
    return seen[0];
  }

  // ==================== GitHub と揃える（読んだ記事の記録とお気に入りを、ほかの端末と共有する。設定した人だけ） ====================

  // 閲覧者が、自分の GitHub の非公開リポジトリと、そのリポジトリの中身だけを読み書きできる鍵
  // （Fine-grained personal access token。「github_pat_」で始まる）をメニューで設定したときだけ動く。
  // 設定の入口は、URL に「#sync-setup」を付けて開いたときのメニュー（ふだんのメニューには出さない）。
  // - 送るもの: 読んだ記事の記録のうち「読みかけ」「読了」の分（記事名・読み進んだ割合・最後にいた章・時刻）、
  //   お気に入り（記事名・入れた／外した時刻）と、記録を消した時刻。送り先は api.github.com だけ。
  //   参照元（どのページから送ったか）は送らない。「あとで読む」は送らない
  // - 鍵: この端末の localStorage にだけ置き、画面には出さない
  // - 揃える時: ページを開いたとき、「読みかけ」「読了」に変わったとき、お気に入りを入れた・外したとき、
  //   ページを離れる・隠れるとき、1分以上たってからページに戻ったとき。
  //   書き込むのは中身が変わったときだけ（書き込むたびにコミットが1つ増える）
  // - 合わせ方: 記事ごとに、読み進んだ割合は大きいほう、最後にいた章は新しいほう。
  //   お気に入りは、入れた・外したのうち新しいほう。記録を消した時刻より前の記録は捨てる
  var SYNC_API = "https://api.github.com";
  var SYNC_FILE = "reading-log.json";
  var SYNC_HASH = "#sync-setup";
  var KEY_SYNC = "rn-sync"; // { repo: "持ち主/リポジトリ名", token: 鍵 }
  var KEY_SYNC_STATE = "rn-sync-state"; // { at: 最後に揃えた時刻, err: 最後に失敗した理由, clearAt: この端末で記録を消した時刻 }
  var syncRemote = null; // 最後に読み書きした GitHub の記録 { sha, data }（ページを離れるときの書き込みに使う）
  var syncBusy = null; // 揃えている途中の Promise（重ねて動かさない）
  var syncAgain = false; // 揃えている途中に、もう一度揃える必要が出たか
  var syncHiding = false; // ページを離れるときの書き込みの途中か
  var syncTimer = 0;
  var syncReadHooks = []; // GitHub の記録でこの端末の記録（読んだ記事・お気に入り）が変わったときに、印を描き直す関数
  var syncStatusHooks = []; // 揃えた結果（成功・失敗）が変わったときに、表示を直す関数

  var SYNC_MESSAGES = {
    auth: "鍵が正しくないか、期限が切れています。新しい鍵を入れてください。",
    missing: "リポジトリが見つからないか、鍵がこのリポジトリを使えません。",
    forbidden: "GitHub に断られました。鍵の権限（Contents の読み書き）か、回数の上限を確かめてください。",
    public: "公開のリポジトリです。読んだ記事が誰でも見られてしまうので使えません。非公開のリポジトリを使ってください。",
    conflict: "ほかの端末と同時に書き込みました。あとでもう一度揃えます。",
    net: "GitHub につながりませんでした。あとでもう一度揃えます。"
  };

  function syncConfig() {
    var c = loadJson(KEY_SYNC, null);
    return c && typeof c.repo === "string" && typeof c.token === "string" && c.repo && c.token ? c : null;
  }

  function syncState() {
    var s = loadJson(KEY_SYNC_STATE, {});
    return isPlainObject(s) ? s : {};
  }

  function setSyncState(patch) {
    var s = syncState();
    Object.keys(patch).forEach(function (k) {
      s[k] = patch[k];
    });
    save(KEY_SYNC_STATE, JSON.stringify(s));
  }

  // 揃える設定があり、読んだ記事を記録していて、通信できるページか
  function syncActive() {
    return !!syncConfig() && historyOn() && !!window.fetch && IS_WEB;
  }

  function runHooks(list) {
    list.forEach(function (fn) {
      try {
        fn();
      } catch (e) {
        /* 表示の描き直しに失敗しても、揃える処理は続ける */
      }
    });
  }

  // 記録の1件を確かめて整える（GitHub から読んだものも、この形にそろえる）
  function cleanEntry(e) {
    if (!Array.isArray(e)) return null;
    var t = Number(e[0]) || 0;
    if (t <= 0) return null;
    return [
      t,
      Math.max(0, Math.min(100, Number(e[1]) || 0)),
      typeof e[2] === "string" && e[2].length <= 100 ? e[2] : "",
      Math.max(0, Math.min(100, Number(e[3]) || 0))
    ];
  }

  // 2つの記録を合わせる。cleared（記録を消した時刻）以前の記録は捨てる
  function mergeRead(a, b, cleared) {
    var out = {};
    function put(slug, raw) {
      var x = cleanEntry(raw);
      if (!x || x[0] <= cleared || !/^[a-z0-9-]{1,100}$/.test(slug)) return;
      var cur = out[slug];
      if (!cur) {
        out[slug] = x;
        return;
      }
      var newer = x[0] >= cur[0] ? x : cur;
      var older = newer === x ? cur : x;
      var place = newer[2] ? newer : older; // 最後にいた章は、新しいほう（章がなければ古いほう）
      out[slug] = [newer[0], Math.max(cur[1], x[1]), place[2], place[3]];
    }
    [a, b].forEach(function (m) {
      Object.keys(m || {}).forEach(function (k) {
        put(k, m[k]);
      });
    });
    return out;
  }

  // GitHub に置く分（「読みかけ」「読了」だけ。記事名の順に並べて、書き込みの差分を見やすくする）
  function shareable(map) {
    var out = {};
    Object.keys(map)
      .sort()
      .forEach(function (k) {
        if (readState(map[k])) out[k] = map[k];
      });
    return out;
  }

  // 書き込むかどうかを決める要約（印・続きから読む章・記録を消した時刻が変わったときだけ書く）
  function readSig(map, cleared) {
    return (
      String(cleared || 0) +
      "|" +
      Object.keys(map)
        .filter(function (k) {
          return readState(map[k]);
        })
        .sort()
        .map(function (k) {
          var st = readState(map[k]);
          return k + ":" + st + (st === "part" ? ":" + (map[k][2] || "") : "");
        })
        .join(",")
    );
  }

  // お気に入りの2つの記録を合わせる（記事ごとに、入れた・外したのうち新しいほう）。cleared 以前の記録は捨てる
  function mergeFav(a, b, cleared) {
    var out = {};
    [a, b].forEach(function (m) {
      Object.keys(m || {}).forEach(function (k) {
        var e = m[k];
        if (!Array.isArray(e) || !/^[a-z0-9-]{1,100}$/.test(k)) return;
        var x = [Number(e[0]) || 0, e[1] === 1 ? 1 : 0];
        if (x[0] <= (cleared || 0)) return;
        var cur = out[k];
        // 同じ時刻なら、外したほうを採る（どの端末でも同じ結果になるように）
        if (!cur || x[0] > cur[0] || (x[0] === cur[0] && x[1] < cur[1])) out[k] = x;
      });
    });
    return out;
  }

  // GitHub に置くお気に入り（数を絞り、記事名の順に並べる）
  function shareFav(map) {
    var m = pruneFav(map);
    var out = {};
    Object.keys(m)
      .sort()
      .forEach(function (k) {
        out[k] = m[k];
      });
    return out;
  }

  // お気に入りの要約（外した記録も含める。入れた・外したことをほかの端末へ伝えるため）
  function favSig(map) {
    return Object.keys(map || {})
      .sort()
      .map(function (k) {
        return k + ":" + map[k][0] + ":" + map[k][1];
      })
      .join(",");
  }

  // 書き込むかどうかを決める要約（読んだ記事の印・お気に入り・記録を消した時刻）
  function syncSig(data) {
    return readSig(data.read, data.cleared) + "#" + favSig(data.fav);
  }

  // この端末の記録と、GitHub の記録（base）を合わせて、GitHub に置く中身を作る
  function syncData(base, cleared) {
    return {
      v: 1,
      cleared: cleared,
      read: shareable(mergeRead(readMap(), base.read, cleared)),
      fav: shareFav(mergeFav(favMap(), base.fav, cleared))
    };
  }

  function toB64(str) {
    var bytes = new TextEncoder().encode(str);
    var bin = "";
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }

  function fromB64(b64) {
    var bin = atob(String(b64).replace(/\s/g, ""));
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  function syncError(kind) {
    var e = new Error(kind);
    e.kind = kind;
    return e;
  }

  function statusKind(res) {
    if (res.status === 401) return "auth";
    if (res.status === 403 || res.status === 429) return "forbidden";
    if (res.status === 404) return "missing";
    if (res.status === 409 || res.status === 422) return "conflict";
    return "net";
  }

  function repoPath(cfg) {
    return "/repos/" + cfg.repo.split("/").map(encodeURIComponent).join("/");
  }

  // GitHub の API を呼ぶ（鍵は Authorization の見出しで送る。Cookie と参照元は送らない。古い応答を使い回さない）
  function ghRequest(cfg, method, path, body, keepalive) {
    var opts = {
      method: method,
      cache: "no-store",
      credentials: "omit",
      referrerPolicy: "no-referrer",
      headers: { Accept: "application/vnd.github+json", Authorization: "Bearer " + cfg.token }
    };
    if (body) {
      opts.headers["Content-Type"] = "application/json";
      opts.body = JSON.stringify(body);
    }
    if (keepalive) opts.keepalive = true;
    return fetch(SYNC_API + path, opts).catch(function () {
      throw syncError("net");
    });
  }

  // GitHub の記録を読む（まだファイルがなければ空の記録）
  function syncPull(cfg) {
    return ghRequest(cfg, "GET", repoPath(cfg) + "/contents/" + SYNC_FILE).then(function (res) {
      if (res.status === 404) return { sha: null, data: { v: 1, cleared: 0, read: {}, fav: {} } };
      if (!res.ok) throw syncError(statusKind(res));
      return res.json().then(function (j) {
        var d = {};
        try {
          d = JSON.parse(fromB64(j.content || "")) || {};
        } catch (e) {
          d = {};
        }
        var cleared = Number(d.cleared) || 0;
        var read = isPlainObject(d.read) ? d.read : {};
        var fav = isPlainObject(d.fav) ? d.fav : {};
        return {
          sha: j.sha || null,
          data: { v: 1, cleared: cleared, read: shareable(mergeRead(read, {}, cleared)), fav: shareFav(mergeFav(fav, {}, cleared)) }
        };
      });
    });
  }

  // GitHub に置くファイルの中身（JSON。1記事1行にして、GitHub で差分を見やすくする）
  function syncText(data) {
    function block(m) {
      var keys = Object.keys(m || {});
      var lines = keys.map(function (k) {
        return "\n  " + JSON.stringify(k) + ": " + JSON.stringify(m[k]);
      });
      return "{" + lines.join(",") + (keys.length ? "\n " : "") + "}";
    }
    return '{\n "v": 1,\n "cleared": ' + (Number(data.cleared) || 0) + ',\n "read": ' + block(data.read) + ',\n "fav": ' + block(data.fav) + "\n}\n";
  }

  // GitHub に書き込む（sha は読んだときのもの。ほかの端末が先に書いていたら conflict になる）
  function syncPush(cfg, sha, data, keepalive) {
    var body = { message: "読んだ記事とお気に入りの記録を更新", content: toB64(syncText(data)) };
    if (sha) body.sha = sha;
    return ghRequest(cfg, "PUT", repoPath(cfg) + "/contents/" + SYNC_FILE, body, keepalive).then(function (res) {
      if (!res.ok) throw syncError(statusKind(res));
      return res.json().then(function (j) {
        return (j && j.content && j.content.sha) || null;
      });
    });
  }

  // GitHub の記録を、この端末の記録に取り込む。印が変わったら描き直す
  function applyRemote(data) {
    var cleared = Math.max(data.cleared || 0, syncState().clearAt || 0);
    var local = readMap();
    var merged = pruneRead(mergeRead(local, data.read, cleared));
    var changed = readSig(local, 0) !== readSig(merged, 0);
    if (JSON.stringify(local) !== JSON.stringify(merged)) save(KEY_READ, JSON.stringify(merged));
    var localFav = favMap();
    var mergedFav = pruneFav(mergeFav(localFav, data.fav, cleared));
    if (favSig(localFav) !== favSig(mergedFav)) {
      save(KEY_FAV, JSON.stringify(mergedFav));
      changed = true;
    }
    if (changed) runHooks(syncReadHooks);
    return cleared;
  }

  // 1回分: 読む → 取り込む → 変わっていれば書き込む（ほかの端末と重なったら、読み直して2回まで繰り返す）。
  // force のときは、ファイルがまだなければ作る（設定したときに、書き込めるかを確かめるため）
  function syncRound(cfg, tries, force) {
    return syncPull(cfg).then(function (remote) {
      syncRemote = remote;
      var cleared = applyRemote(remote.data);
      var data = syncData(remote.data, cleared);
      var same = syncSig(data) === syncSig(remote.data);
      if (same && (remote.sha || !force)) return;
      return syncPush(cfg, remote.sha, data, false).then(
        function (sha) {
          syncRemote = { sha: sha, data: data };
        },
        function (e) {
          if (e.kind === "conflict" && tries < 2) return syncRound(cfg, tries + 1, force);
          throw e;
        }
      );
    });
  }

  // GitHub と揃える（設定がなければ何もしない）。結果は rn-sync-state に残す
  function syncNow(force) {
    var cfg = syncConfig();
    if (!cfg || !syncActive()) return Promise.resolve(false);
    if (syncBusy) {
      syncAgain = true;
      return syncBusy;
    }
    syncBusy = syncRound(cfg, 0, force)
      .then(
        function () {
          setSyncState({ at: Date.now(), err: "" });
          return true;
        },
        function (e) {
          setSyncState({ err: (e && e.kind) || "net" });
          return false;
        }
      )
      .then(function (ok) {
        syncBusy = null;
        runHooks(syncStatusHooks);
        if (syncAgain) {
          syncAgain = false;
          scheduleSync(1000);
        }
        return ok;
      });
    return syncBusy;
  }

  function scheduleSync(ms) {
    if (!syncConfig()) return;
    clearTimeout(syncTimer);
    syncTimer = setTimeout(function () {
      syncNow(false);
    }, ms);
  }

  // ページを離れる・隠れるとき: 最後に読んだ GitHub の記録をもとに、変わった分だけを書き込む
  // （読み直す時間がないので1回だけ。ほかの端末と重なって失敗しても、次に開いたときに揃う）
  function syncOnHide() {
    var cfg = syncConfig();
    if (!cfg || !syncActive() || !syncRemote || syncBusy || syncHiding) return;
    var cleared = Math.max(syncRemote.data.cleared || 0, syncState().clearAt || 0);
    var data = syncData(syncRemote.data, cleared);
    if (syncSig(data) === syncSig(syncRemote.data)) return;
    syncHiding = true;
    // 閉じたあとも送り終えられるように keepalive を付ける（送れる大きさの上限 64KB に収まるときだけ）
    syncPush(cfg, syncRemote.sha, data, syncText(data).length < 45000).then(
      function (sha) {
        syncHiding = false;
        syncRemote = { sha: sha, data: data };
        setSyncState({ at: Date.now(), err: "" });
      },
      function () {
        syncHiding = false;
      }
    );
  }

  // 設定する（鍵の形・リポジトリが非公開か・書き込めるかを確かめてから保存する）。結果を done(エラーの種類 or "") に渡す
  function setupSync(repo, token, done) {
    repo = String(repo || "").trim();
    token = String(token || "").trim();
    if (!/^[A-Za-z0-9-]{1,39}\/[A-Za-z0-9._-]{1,100}$/.test(repo)) {
      done("リポジトリは「持ち主/名前」の形で入れてください。");
      return;
    }
    if (!/^github_pat_[A-Za-z0-9_]{20,}$/.test(token)) {
      done("鍵は「github_pat_」で始まる、権限を絞れる鍵（Fine-grained personal access token）を使ってください。");
      return;
    }
    if (!window.fetch || !window.TextEncoder) {
      done("このブラウザでは使えません。");
      return;
    }
    var cfg = { repo: repo, token: token };
    // 確かめられなかったときは、前の設定に戻す
    var prevConfig = load(KEY_SYNC);
    var prevState = load(KEY_SYNC_STATE);
    var saved = false;
    ghRequest(cfg, "GET", repoPath(cfg))
      .then(function (res) {
        if (!res.ok) throw syncError(statusKind(res));
        return res.json();
      })
      .then(function (j) {
        if (!j || j.private !== true) throw syncError("public");
        save(KEY_SYNC, JSON.stringify(cfg));
        save(KEY_SYNC_STATE, "");
        saved = true;
        syncRemote = null;
        return syncRound(cfg, 0, true);
      })
      .then(
        function () {
          setSyncState({ at: Date.now(), err: "" });
          runHooks(syncStatusHooks);
          done("");
        },
        function (e) {
          if (saved) {
            save(KEY_SYNC, prevConfig || "");
            save(KEY_SYNC_STATE, prevState || "");
            syncRemote = null;
          }
          done(SYNC_MESSAGES[(e && e.kind) || "net"] || SYNC_MESSAGES.net);
        }
      );
  }

  // 揃えるのをやめる（鍵をこの端末から消す。記録は残る）
  function stopSync() {
    save(KEY_SYNC, "");
    save(KEY_SYNC_STATE, "");
    syncRemote = null;
  }

  // 揃えた結果を、人が読む文にする
  function syncStatusText() {
    var cfg = syncConfig();
    if (!cfg) return "";
    if (!historyOn()) return "読んだ記事の記録を「残さない」にしているので、揃えていません（お気に入りも揃えません）。";
    var st = syncState();
    if (st.err) return SYNC_MESSAGES[st.err] || SYNC_MESSAGES.net;
    if (!st.at) return "まだ揃えていません。";
    var d = new Date(st.at);
    var two = function (n) {
      return (n < 10 ? "0" : "") + n;
    };
    return "GitHub の「" + cfg.repo + "」と揃えています（最後に揃えた時刻: " + (d.getMonth() + 1) + "月" + d.getDate() + "日 " + two(d.getHours()) + ":" + two(d.getMinutes()) + "）。";
  }

  // 人の手で直す必要がある失敗か（つながらない・重なったは、あとで自然に揃うので数えない）
  function syncNeedsAction() {
    var err = syncConfig() && historyOn() ? syncState().err : "";
    return err === "auth" || err === "missing" || err === "forbidden" || err === "public";
  }

  // ==================== 記事一覧と記事カード ====================

  // カテゴリ名は見出しから「（全8回）」などの補足を除いたもの
  function categoryName(h) {
    var c = h.cloneNode(true);
    // index.js が見出しに足した件数（.group-count）は名前に含めない
    all(c, ".group-count").forEach(function (n) {
      n.remove();
    });
    return c.textContent.replace(/（.*?）/g, "").trim();
  }

  // 見出し（h3.article-group-title）と、その下の記事リストを組にして返す
  function readGroups(doc) {
    var groups = [];
    all(doc, "h3.article-group-title").forEach(function (h) {
      var parts = [h];
      var list = null;
      for (var n = h.nextElementSibling; n && !n.matches("h3.article-group-title"); n = n.nextElementSibling) {
        parts.push(n);
        if (n.matches("ul.article-list")) {
          list = n;
          break;
        }
      }
      if (!list) return;
      groups.push({ name: categoryName(h), icon: h.getAttribute("data-icon") || "", heading: h, list: list, parts: parts, lis: listItems(list) });
    });
    return groups;
  }

  // 記事カードの題名を「：」（または「？ 」）の前後で分け、後ろを .article-card-sub にする
  // （例: 「健康診断の結果の見方」＋「数値の意味と再検査の目安…」。前半だけで何の記事か分かるように）
  // あわせて、数字と単位・短いかっこ書き・カタカナ語・漢字の熟語を keepWords でまとめ、
  // 「（2026年⏎版）」「勉⏎強法」のような切れ方をしないようにする
  function splitTitles(rootEl) {
    all(rootEl, ".article-card-title").forEach(function (t) {
      if (t.children.length) return;
      var doc = t.ownerDocument || document;
      var m = t.textContent.match(/^(.+?)(：|？\s+)(.+)$/);
      var whole = t.textContent;
      t.textContent = "";
      if (!m) {
        keepWords(t, whole, doc);
        return;
      }
      keepWords(t, m[2] === "：" ? m[1] : m[1] + "？", doc);
      t.appendChild(doc.createTextNode(" "));
      var sub = doc.createElement("span");
      sub.className = "article-card-sub";
      keepWords(sub, m[3], doc);
      t.appendChild(sub);
    });
  }

  // 途中で改行させたくないまとまり（上から順に試す。12字を超えたものは普通に折り返す）:
  // 短いかっこ書き／数字と単位（「約」「令和」なども）／英字＋カタカナ（ITパスポート）／カタカナ語／英数字の語／
  // 漢字の語（「買い替え」のような複合語や、送りがなも）／よく出るひらがなの語。
  // あとに続く「の」「を」「から」などの助詞もまとまりに含め、文節の切れ目で改行させる
  var KANJI = "[\\u4E00-\\u9FFF々]";
  var HIRA_WORD = "まとめ|しくみ|おすすめ|ちがい|ことわざ|こと|もの|とき|ため|など";
  var PARTICLES = "からの|までの|からは|までは|には|では|とは|での|への|との|から|まで|より|で(?!き)|[のをにはがとへもや]";
  var PARTICLE = "(?:(?!" + HIRA_WORD + ")(?:" + PARTICLES + "))";
  // 送りがなのあとの助詞（「始めやすい」の「や」は助詞ではないので除く）
  var PARTICLE_AFTER_OKURI = "(?:(?!" + HIRA_WORD + ")(?:" + PARTICLES.replace("とへもや", "とへも") + "))";
  // 送りがな（助詞になりやすい字と、次の語の頭になりやすい「お」「ご」以外のひらがな）
  var OKURI = "(?:(?!" + HIRA_WORD + ")(?![のをにはがでとへもおご])[ぁ-ゖ])";
  // 次の語の頭（ここで切れてよい）
  var WORD_START = "[おご]|でき|" + HIRA_WORD;
  var UNIT = "(?:か月|か所|か国|段階|週間|日間|年目|年間|時間|[年月日版倍分円%％件代歳人本時回位校社点級語選つ℃D])";
  var NUM = "[0-9][0-9.,]*(?:万|億)?" + UNIT + "*";
  var KEEP_RE = new RegExp([
    "（[^（）・、]{1,8}）",
    "(?:(?:令和|平成|約|第|最大)?(?:" + NUM + ")+(?:[〜~](?:" + NUM + ")+)?" +
      "|[A-Z]{2,4}[ァ-ヺー]{2,6}(?![ァ-ヺー])|[ァ-ヺー]{2,}|[A-Za-z][A-Za-z0-9.+\\-]*)" + PARTICLE + "?",
    "[おご]?" + KANJI + "+(?:" + OKURI + KANJI + "+)*" +
      "(?:" + OKURI + "{1,4}(?:" + PARTICLE_AFTER_OKURI + "|(?=[^ぁ-ゖ]|$|" + WORD_START + "))|" + PARTICLE + ")?",
    "やって|やった|おきたい|おくべき|できる|やすい|みんなの|なぜ|もとづく|とり方|でき方|ため方|" + HIRA_WORD
  ].join("|"), "g");
  var ENDS_WITH_PARTICLE = new RegExp("(?:" + PARTICLES + ")$");
  var STARTS_WORD = new RegExp("^(?:[^ぁ-ゖ]|" + WORD_START + ")");
  // この字の前では改行しない（句読点・閉じかっこ・小さい字・長音）
  var NO_START = /^[、。，．・：；！？!?）」』】〉》ーぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮヵヶ々]/;

  // まとまりは .kw（中では切らない）にする。まとまりが助詞で終わるときや、次が別の語のときは、
  // 後ろに <wbr> を置いて、そこで改行できるようにする
  function keepWords(target, text, doc) {
    var last = 0;
    text.replace(KEEP_RE, function (word, at) {
      if (word.length < 2 || word.length > 12) return word;
      if (at > last) target.appendChild(doc.createTextNode(text.slice(last, at)));
      var span = doc.createElement("span");
      span.className = "kw";
      span.textContent = word;
      target.appendChild(span);
      last = at + word.length;
      var rest = text.slice(last);
      if (rest && !NO_START.test(rest) && (STARTS_WORD.test(rest) || ENDS_WITH_PARTICLE.test(word))) {
        target.appendChild(doc.createElement("wbr"));
      }
      return word;
    });
    if (last < text.length) target.appendChild(doc.createTextNode(text.slice(last)));
  }

  // 新しい順（追加順の通し番号 data-seq が大きい順。なければ調査日の新しい順）
  function newestFirst(lis) {
    return lis
      .map(function (li, i) {
        var t = li.querySelector(".article-card-date time[datetime]");
        return { li: li, i: i, seq: parseInt(li.getAttribute("data-seq"), 10) || 0, date: t ? t.getAttribute("datetime") : "" };
      })
      .sort(function (a, b) {
        if (a.seq !== b.seq) return b.seq - a.seq;
        if (a.date !== b.date) return a.date < b.date ? 1 : -1;
        return a.i - b.i;
      })
      .map(function (x) {
        return x.li;
      });
  }

  var indexPromise = null;
  // index.html のカテゴリと記事を { groups, doc } で返す
  // （トップではその場の内容、ほかのページでは読み込む。読み込みは1回だけ）
  function loadIndex() {
    if (!indexPromise) {
      indexPromise = document.querySelector(".article-search-box")
        ? Promise.resolve(document)
        : fetchPage("index.html");
      indexPromise = indexPromise.then(function (doc) {
        return { groups: readGroups(doc), doc: doc };
      });
    }
    return indexPromise;
  }

  // 読み取った記事一覧を、メニューなどでも使えるように渡す（トップページから）
  function setIndex(groups) {
    indexPromise = Promise.resolve({ groups: groups, doc: document });
  }

  // 記事カードのファイル名から「.html」を除いたもの（例: articles/data-center.html → data-center）
  function slugOf(li) {
    var a = li.querySelector("a.article-card");
    return a ? (a.getAttribute("href") || "").split("/").pop().replace(/\.html$/, "") : "";
  }

  // カードの調査日の行に、カテゴリ名を添える（カテゴリの見出しがない並び＝新しい順・関連する記事で見せる）
  function addCatLabel(li, name) {
    var date = li.querySelector(".article-card-date");
    if (!date || !name || date.querySelector(".card-cat")) return;
    var doc = li.ownerDocument || document;
    var span = doc.createElement("span");
    span.className = "card-cat";
    span.textContent = name;
    date.appendChild(span); // 日付の文字のあとに置く（入りきらないときは、印だけが次の行に回る）
  }

  // カードの調査日の行に、印（期限が過ぎた記事の「終了」と、この端末の記録からの読みかけ・読了・お気に入り・
  // 保存済み・新着）を添える（favs はお気に入りの記事名の配列。省くとその場で読む）
  function addFlags(li, slug, saved, map, isNew, favs) {
    var date = li.querySelector(".article-card-date");
    if (!date) return;
    all(date, ".card-flag").forEach(function (n) {
      n.remove();
    });
    var doc = li.ownerDocument || document;
    function flag(cls, text) {
      var span = doc.createElement("span");
      span.className = "card-flag " + cls;
      span.textContent = text;
      date.appendChild(span); // 日付の文字のあとに置く（入りきらないときは、印だけが次の行に回る）
    }
    if (isEnded(li.getAttribute("data-ends"))) flag("is-ended", "終了");
    var state = readState(map[slug]);
    if (state === "done") flag("is-done", "読了");
    else if (state === "part") flag("is-part", "読みかけ");
    if ((favs || favList()).indexOf(slug) !== -1) flag("is-fav", "★お気に入り");
    if (saved.indexOf(slug) !== -1) flag("is-saved", "保存済み");
    if (isNew) flag("is-new", "新着");
  }


  // ==================== メニュー（目次・記事を探す・カテゴリ・ページ・表示設定・記録） ====================

  function button(cls, text, onClick) {
    var b = el("button", { type: "button", class: cls }, text);
    b.addEventListener("click", onClick);
    return b;
  }

  function setupMenu() {
    var header = document.querySelector(".site-header .container");
    if (!header) return;
    var nav = header.querySelector(".site-nav");
    if (!nav) {
      nav = el("nav", { class: "site-nav", "aria-label": "サイト内" });
      header.appendChild(nav);
    }
    markCurrentPage(nav);

    var menu = createMenu();
    var tocBtn = addTocSection(menu);
    addFindSection(menu);
    addCategorySection(menu);
    addPageSection(menu);
    addViewSection(menu);
    addRecordSection(menu);

    if (tocBtn) {
      nav.classList.add("has-toc-btn");
      nav.appendChild(tocBtn);
    }
    nav.appendChild(menu.btn);
    header.appendChild(menu.panel);
    document.body.appendChild(menu.scrim);
    // 「#sync-setup」を付けて開いたら、メニューの「ほかの端末と揃える（GitHub）」を開く
    if (location.hash === SYNC_HASH) RN.openSyncSetup();
  }

  // いま開いているページのリンクに印を付ける
  function markCurrentPage(nav) {
    function place(path) {
      return path.replace(/index\.html$/, "");
    }
    all(nav, "a.nav-link").forEach(function (a) {
      if (place(a.pathname) === place(location.pathname)) a.setAttribute("aria-current", "page");
    });
  }

  // メニューの枠: 開け閉めのボタン（btn）・中身（panel）・背景（scrim）。
  // open(true / false) で開け閉めし、開くたびに onOpen の関数を呼ぶ。
  // section(題) は見出しつきの区切りを足す。keep に入れた部品は、押してもメニューを閉じない
  function createMenu() {
    var btn = el("button", { type: "button", class: "tools-btn menu-btn", "aria-expanded": "false", "aria-controls": "site-menu", "aria-label": "メニューを開く" });
    var icon = el("span", { class: "menu-icon", "aria-hidden": "true" });
    for (var i = 0; i < 3; i++) icon.appendChild(el("span"));
    // ラベルは「メニュー」と「閉じる」を同じ場所に重ねておき、見せるほうを CSS で切り替える
    // （文字数が違ってもボタンの幅が変わらないので、隣の「記事一覧」などが動かない）
    var label = el("span", { class: "menu-btn-label" });
    label.appendChild(el("span", { class: "menu-btn-text is-closed" }, "メニュー"));
    label.appendChild(el("span", { class: "menu-btn-text is-opened" }, "閉じる"));
    btn.appendChild(icon);
    btn.appendChild(label);

    var panel = el("div", { class: "tools-panel menu-panel", id: "site-menu", role: "dialog", "aria-label": "メニュー", tabindex: "-1", hidden: "" });
    var scrim = el("div", { class: "menu-scrim", hidden: "" });
    var menu = { btn: btn, panel: panel, scrim: scrim, keep: [btn], onOpen: [], open: open, section: section };

    function open(state) {
      panel.hidden = !state;
      scrim.hidden = !state;
      btn.setAttribute("aria-expanded", state ? "true" : "false");
      btn.setAttribute("aria-label", state ? "メニューを閉じる" : "メニューを開く");
      btn.classList.toggle("is-open", state);
      // 開いている間は、画面の下の「続きから読む」の案内と「↑」ボタンをメニューの上に重ねない
      root.classList.toggle("menu-open", state);
      if (state) {
        menu.onOpen.forEach(function (fn) {
          fn();
        });
      }
    }

    function section(title) {
      var s = el("section", { class: "menu-section" });
      s.appendChild(el("h2", { class: "menu-title" }, title));
      panel.appendChild(s);
      return s;
    }

    btn.addEventListener("click", function () {
      open(panel.hidden);
      if (!panel.hidden) panel.focus();
    });
    scrim.addEventListener("click", function () {
      open(false);
    });
    document.addEventListener("click", function (e) {
      // 押したボタンが、押した直後に作り直されて画面から外れたとき（GitHub と揃える欄など）は、外を押したとみなさない
      if (panel.hidden || !e.target.isConnected || panel.contains(e.target)) return;
      var kept = menu.keep.some(function (b) {
        return b.contains(e.target);
      });
      if (!kept) open(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !panel.hidden) {
        open(false);
        btn.focus();
      }
    });
    return menu;
  }

  // トップページを開いているときは、移動せずに、その場で一覧を切り替える（want は RN.showList に渡すもの）
  function showOnTopPage(menu, want) {
    return function (e) {
      if (!RN.showList) return;
      e.preventDefault();
      menu.open(false);
      RN.showList(typeof want === "function" ? want() : want);
    };
  }

  // 1. この記事の目次（記事ページだけ）。ヘッダーに置く「目次」ボタン（横の目次が出ない幅で使う）を返す
  function addTocSection(menu) {
    var toc = document.querySelector("main article .toc ol");
    if (!toc) return null;
    var list = el("ol", { class: "menu-list menu-toc" });
    all(toc, "a[href^='#']").forEach(function (a) {
      var li = el("li");
      var link = el("a", { href: a.getAttribute("href") }, a.textContent);
      link.addEventListener("click", function () {
        menu.open(false);
      });
      li.appendChild(link);
      list.appendChild(li);
    });
    menu.section("この記事の目次").appendChild(list);

    // 押すとメニューを先頭（この記事の目次）から開き、いま読んでいる章に移る準備をする
    var btn = el("button", { type: "button", class: "tools-btn toc-btn", "aria-controls": "site-menu", "aria-label": "この記事の目次を開く" }, "目次");
    btn.addEventListener("click", function () {
      menu.open(menu.panel.hidden);
      if (menu.panel.hidden) return;
      menu.panel.scrollTop = 0;
      (list.querySelector("a.is-current") || list.querySelector("a") || menu.panel).focus({ preventScroll: true });
    });
    menu.keep.push(btn);
    return btn;
  }

  // 2. 記事を探す（トップページの検索へ。トップではその場で絞り込む）
  function addFindSection(menu) {
    var sec = menu.section("記事を探す");
    var top = siteBase() + "index.html";
    var form = el("form", { class: "search-form menu-search", action: top, method: "get", role: "search" });
    var q = el("input", { type: "search", name: "q", class: "search-input", placeholder: "キーワード", "aria-label": "キーワードで記事を探す", autocomplete: "off" });
    form.appendChild(q);
    form.appendChild(el("button", { type: "submit" }, "探す"));
    form.addEventListener("submit", showOnTopPage(menu, function () {
      return { q: q.value };
    }));
    sec.appendChild(form);
    sec.appendChild(button("random-btn menu-random", "どれか1本開く", openRandom));

    // お気に入り・保存した記事（あとで読む）: トップの一覧を、その記事だけにして開く（2つを1行にまとめる）
    var links = el("div", { class: "menu-lists" });
    function listLink(name) {
      var a = el("a", { class: "menu-saved", href: top + "?list=" + name });
      a.addEventListener("click", showOnTopPage(menu, { list: name }));
      links.appendChild(a);
      return a;
    }
    var fav = listLink("fav");
    var saved = listLink("saved");
    sec.appendChild(links);
    function count() {
      fav.textContent = "★お気に入り（" + favList().length + "）";
      saved.textContent = "保存した記事（" + savedList().length + "）";
    }
    count();
    menu.onOpen.push(count); // 閉じている間に増減した分を、件数に映す
  }

  // おまかせ: いまのページ以外から1本選んで開く
  function openRandom() {
    loadIndex()
      .then(function (index) {
        var links = [];
        index.groups.forEach(function (g) {
          g.lis.forEach(function (li) {
            if (slugOf(li) && slugOf(li) !== pageName()) links.push(li.querySelector("a.article-card").getAttribute("href"));
          });
        });
        if (links.length) location.href = siteBase() + links[Math.floor(Math.random() * links.length)];
      })
      .catch(function () {
        location.href = siteBase() + "index.html";
      });
  }

  // 3. カテゴリ（はじめて開いたときに一度だけ作る）
  function addCategorySection(menu) {
    var list = el("ul", { class: "menu-list menu-cats" });
    menu.section("カテゴリから探す").appendChild(list);
    var top = siteBase() + "index.html";
    function add(link) {
      var li = el("li");
      li.appendChild(link);
      list.appendChild(li);
    }
    var filled = false;
    menu.onOpen.push(function () {
      if (filled) return;
      filled = true;
      loadIndex()
        .then(function (index) {
          index.groups.forEach(function (g) {
            var a = el("a", { href: top + "?cat=" + encodeURIComponent(g.name) });
            if (g.icon) a.appendChild(el("span", { class: "menu-cat-icon", "data-icon": g.icon, "aria-hidden": "true" }));
            a.appendChild(el("span", { class: "menu-cat-name" }, g.name));
            a.appendChild(el("span", { class: "chip-count" }, String(g.lis.length)));
            a.addEventListener("click", showOnTopPage(menu, { cat: g.name }));
            add(a);
          });
        })
        .catch(function () {
          add(el("a", { href: top }, "記事一覧で探す"));
        });
    });
  }

  // 4. ページ（フッターのリンクと同じもの）
  function addPageSection(menu) {
    var list = el("ul", { class: "menu-list menu-pages" });
    all(document, ".site-footer .footer-nav a").forEach(function (a) {
      var li = el("li");
      li.appendChild(a.cloneNode(true));
      list.appendChild(li);
    });
    menu.section("ページ").appendChild(list);
  }

  // 1つだけ選ぶ設定。options は [値, 表示する文字] の並び。選んだ値を key で保存し、onChange を呼ぶ
  function radioGroup(title, key, options, onChange) {
    var now = load(key) || "";
    var fs = el("fieldset", { class: "tools-group" });
    fs.appendChild(el("legend", {}, title));
    options.forEach(function (opt) {
      var label = el("label", { class: "tools-option" });
      var input = el("input", { type: "radio", name: key, value: opt[0] });
      input.checked = opt[0] === now;
      input.addEventListener("change", function () {
        save(key, opt[0]);
        onChange(opt[0]);
      });
      label.appendChild(input);
      label.appendChild(document.createTextNode(opt[1]));
      fs.appendChild(label);
    });
    return fs;
  }

  // 5. 表示設定
  function addViewSection(menu) {
    var sec = menu.section("表示設定");
    sec.id = "display-settings";
    sec.appendChild(radioGroup("文字の大きさ", KEY_FONT, [["", "標準"], ["large", "大きめ"]], applyFont));
    sec.appendChild(radioGroup("配色", KEY_THEME, [["", "自動（端末の設定）"], ["light", "ライト"], ["dark", "ダーク"]], applyTheme));
    sec.appendChild(el("p", { class: "tools-note" }, "設定はこの端末のブラウザにだけ保存されます。"));
  }

  // 6. この端末の記録（あとで読む・お気に入り・読んだ記事）: 記録をやめる・消す。GitHub と揃える（設定した人だけ）
  function addRecordSection(menu) {
    var sec = menu.section("この端末の記録");
    sec.appendChild(radioGroup("読んだ記事の記録", KEY_HISTORY, [["", "残す"], ["off", "残さない"]], function (v) {
      // 残さないにしたら、いまある記録も消す（GitHub と揃えるのも止まる）
      if (v === "off") save(KEY_READ, "");
      runHooks(syncStatusHooks);
      if (v === "") syncNow(false);
    }));
    var clear = button("random-btn clear-btn", "保存した記事・お気に入り・記録を消す", function () {
      clearRecords(clear);
    });
    sec.appendChild(clear);
    var note = el("p", { class: "tools-note" });
    sec.appendChild(note);
    sec.appendChild(createSyncBox(menu, note));
  }

  function clearRecords(btn) {
    var syncing = syncActive();
    var ask = syncing
      ? "「あとで読む」で保存した記事、お気に入り、読んだ記事の記録を消します。GitHub と揃えているので、GitHub とほかの端末の、お気に入りと読んだ記事の記録も消えます。よろしいですか？"
      : "「あとで読む」で保存した記事、お気に入り、読んだ記事の記録を、この端末から消します。よろしいですか？";
    if (!window.confirm(ask)) return;
    [KEY_SAVED, KEY_FAV, KEY_READ, KEY_SEEN].forEach(function (key) {
      save(key, "");
    });
    if (!syncing) {
      location.reload();
      return;
    }
    // 消した時刻を GitHub に残す（ほかの端末は、次に揃えたときに、それより前の記録を捨てる）。
    // 送れなくても時刻はこの端末に残るので、次に開いたときに送る
    setSyncState({ clearAt: Date.now() });
    btn.disabled = true;
    var timeout = new Promise(function (done) {
      setTimeout(done, 5000);
    });
    Promise.race([syncNow(false), timeout]).then(function () {
      location.reload();
    });
  }

  // 「ほかの端末と揃える（GitHub）」の欄。設定した端末と、「#sync-setup」を付けて開いたときだけ出す。
  // recNote は、記録の置き場所の説明（揃えているかどうかで文が変わる）
  function createSyncBox(menu, recNote) {
    var box = el("div", { class: "sync-box", id: "sync-setup" });
    var shown = location.hash === SYNC_HASH; // 設定していなくても出すか
    var editing = false; // 鍵を入れ替える欄を開いているか

    function draw() {
      var cfg = syncConfig();
      recNote.textContent = cfg
        ? "「あとで読む」は、この端末のブラウザにだけ保存されます。お気に入りと読んだ記事の記録は、この端末と、下の GitHub のリポジトリに保存されます。"
        : "「あとで読む」、お気に入り、読んだ記事の記録は、この端末のブラウザにだけ保存されます（外には送られません）。";
      box.textContent = "";
      box.hidden = !cfg && !shown;
      if (box.hidden) return;
      box.appendChild(el("p", { class: "sync-title" }, "ほかの端末と揃える（GitHub）"));
      var status = el("p", { class: "sync-status", role: "status", "aria-live": "polite" });
      box.appendChild(status);
      if (cfg) {
        drawActions(cfg, status);
      } else {
        box.appendChild(
          el("p", { class: "tools-note" }, "自分の GitHub の非公開リポジトリに、読んだ記事の記録（記事名・読み進んだ割合・最後にいた章・時刻）とお気に入りを置いて、ほかの端末でも「読みかけ」「読了」「お気に入り」の印を出します。")
        );
        box.appendChild(setupForm(null, status));
      }
      var note = el("p", { class: "tools-note" }, "鍵は、そのリポジトリだけを選び、Contents の読み書きだけを許した Fine-grained personal access token にしてください。鍵はこの端末のブラウザにだけ保存し、GitHub（api.github.com）にだけ送ります。");
      note.appendChild(el("a", { href: "https://github.com/settings/personal-access-tokens/new", target: "_blank", rel: "noopener" }, "鍵を作る（GitHub）"));
      box.appendChild(note);
    }

    // 揃えている端末: いまの状態と、「いま揃える」「鍵を入れ替える」「揃えるのをやめる」
    function drawActions(cfg, status) {
      status.textContent = syncStatusText();
      status.classList.toggle("is-error", syncNeedsAction());
      var row = el("div", { class: "sync-actions" });
      var now = button("random-btn", "いま揃える", function () {
        now.disabled = true;
        status.textContent = "揃えています…";
        syncNow(false).then(draw);
      });
      row.appendChild(now);
      // 鍵の期限切れなどでは、鍵を入れる欄を最初から出す（そのときは開け閉めのボタンを出さない）
      var mustRekey = syncState().err === "auth";
      if (!mustRekey) {
        var rekey = button("random-btn", editing ? "入れ替えをやめる" : "鍵を入れ替える", function () {
          editing = !editing;
          draw();
        });
        rekey.setAttribute("aria-expanded", editing ? "true" : "false");
        row.appendChild(rekey);
      }
      row.appendChild(button("random-btn", "揃えるのをやめる", function () {
        if (!window.confirm("この端末で GitHub と揃えるのをやめ、鍵をこの端末から消します。この端末と GitHub の記録は残ります。よろしいですか？")) return;
        stopSync();
        shown = true;
        draw();
        runHooks(syncStatusHooks);
      }));
      box.appendChild(row);
      if (editing || mustRekey) box.appendChild(setupForm(cfg, status));
    }

    // リポジトリと鍵を入れる欄
    function setupForm(cfg, status) {
      var form = el("form", { class: "sync-form" });
      function field(id, type, label) {
        form.appendChild(el("label", { class: "sync-label", for: id }, label));
        var input = el("input", { type: type, id: id, class: "search-input", autocomplete: "off", autocapitalize: "off", spellcheck: "false" });
        form.appendChild(input);
        return input;
      }
      var repo = field("sync-repo", "text", "リポジトリ（持ち主/名前）");
      var token = field("sync-token", "password", "鍵（github_pat_ で始まるもの）");
      var host = location.hostname;
      repo.value = cfg ? cfg.repo : /\.github\.io$/.test(host) ? host.split(".")[0] + "/reading-log" : "";
      var go = el("button", { type: "submit", class: "random-btn" }, cfg ? "新しい鍵で揃える" : "保存して揃える");
      form.appendChild(go);
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        go.disabled = true;
        status.textContent = "確かめています…";
        var key = token.value;
        token.value = ""; // 入れた鍵を画面に残さない
        setupSync(repo.value, key, function (err) {
          go.disabled = false;
          if (err) {
            status.textContent = err;
            status.classList.add("is-error");
            return;
          }
          editing = false;
          draw();
        });
      });
      return form;
    }

    draw();
    syncStatusHooks.push(function () {
      // 鍵を入れている途中は、欄を作り直さない
      var focus = document.activeElement;
      if (!box.contains(focus) || focus.tagName !== "INPUT") draw();
    });
    // トップの「揃えられていません」と「#sync-setup」から開く（メニューの中だけを、この欄まで送る）
    RN.openSyncSetup = function () {
      shown = true;
      draw();
      menu.open(true);
      menu.panel.scrollTop = Math.max(0, box.getBoundingClientRect().top - menu.panel.getBoundingClientRect().top + menu.panel.scrollTop - 8);
    };
    return box;
  }

  // ==================== 共通の道具（article.js・index.js から使う） ====================

  var pageSetups = [];

  RN.el = el;
  RN.all = all;
  RN.listItems = listItems;
  RN.copyText = copyText;
  RN.scrollBehavior = SCROLL;
  RN.scrollToTop = scrollToTop;
  RN.replaceUrl = replaceUrl;
  RN.pageName = pageName;
  RN.fetchSite = fetchSite;
  RN.fetchPage = fetchPage;
  RN.addAgo = addAgo;
  RN.isEnded = isEnded;
  // この端末の記録
  RN.savedList = savedList;
  RN.setSaved = setSaved;
  RN.favList = favList;
  RN.setFav = setFav;
  RN.historyOn = historyOn;
  RN.readMap = readMap;
  RN.recordRead = recordRead;
  RN.canResume = canResume;
  RN.lastSeen = lastSeen;
  RN.syncNeedsAction = syncNeedsAction;
  // GitHub の記録で、この端末の記録（読んだ記事・お気に入り）が変わったときに呼ぶ関数を足す
  RN.onRecords = function (fn) {
    syncReadHooks.push(fn);
  };
  // GitHub と揃えた結果（成功・失敗）が変わったときに呼ぶ関数を足す
  RN.onSyncStatus = function (fn) {
    syncStatusHooks.push(fn);
  };
  // 記事一覧とカード
  RN.readGroups = readGroups;
  RN.loadIndex = loadIndex;
  RN.setIndex = setIndex;
  RN.slugOf = slugOf;
  RN.newestFirst = newestFirst;
  RN.splitTitles = splitTitles;
  RN.addCatLabel = addCatLabel;
  RN.addFlags = addFlags;
  // ページを読み終え、メニューを作ったあとに動かす関数を足す
  RN.onPage = function (fn) {
    pageSetups.push(fn);
  };
  // メニューの「ほかの端末と揃える（GitHub）」を開く（createSyncBox が入れる）
  RN.openSyncSetup = null;
  // トップの一覧を、検索語（q）・カテゴリ（cat）・お気に入りや保存した記事（list）で切り替える（index.js が入れる）
  RN.showList = null;

  ready(function () {
    setupMenu();
    pageSetups.forEach(function (fn) {
      fn();
    });
    // GitHub と揃える（設定した人だけ。設定がなければ何もしない）。
    // 離れるときの書き込みは、記事ページがその時点の記録を残したあとに動くよう、ここで登録する
    syncNow(false);
    window.addEventListener("pagehide", syncOnHide);
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "hidden") syncOnHide();
      else if (Date.now() - (syncState().at || 0) > 60000) syncNow(false);
    });
  });
})();
