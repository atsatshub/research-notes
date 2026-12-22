/*
  サイト共通スクリプト（ライブラリなし。外へ送るのは、設定した人だけが使う「GitHub と揃える」機能の通信だけ）
  <head> で defer なしで読み込む（表示設定をちらつきなく反映するため）。
  1. 表示設定（文字サイズ・配色）を、この端末のブラウザに保存して反映する
  2. ヘッダーに「メニュー」ボタンを追加する（この記事の目次・記事を探す・カテゴリ・ページ・表示設定）
  3. 記事ページ: 読了の目安、調査日からの経過、読み進み具合のバー、共有ボタン、
     トップへ戻るボタン、印刷時に折りたたみをすべて開く、
     広い画面では本文の横に目次を出し、いま読んでいる章に印を付ける（メニューの目次にも）、
     記事の最後に「関連する記事」を出す（assets/related/記事名.html の4件だけを読む。
     読めないときは index.html を読み、同じカテゴリの記事。サムネイルの写真の出典も添える）
  4. トップページ: 記事の検索（空白か助詞で区切った言葉を、すべて含む記事。言い換え（SYNONYMS）でも当て、
     関連の高い順に並べる。ぴったりの記事がないときは近い記事を出す）・カテゴリ絞り込み、
     カテゴリごとの「残りを表示」、調査日からの経過。
     検索は、カードの題名・説明に加えて、記事の中の見出し・要点まで探す
     （assets/search-index.json を、検索欄を使うときに読む。一致した章へのリンクをカードの下に出す）。
     並び順は「カテゴリ別」「新しい順」「古い順」を切り替えられる
     （以前あった「新着記事」の枠は、新しい順の一覧と重なるのでなくした）。
     「どれか1本開く」は記事を1本選んで開く。
     記事カードの題名は「：」の前後で分け、後ろを小さく表示する。
     検索語・カテゴリ・並び順は URL（?q=…&cat=…&sort=new または old）に残すので、共有や「戻る」で同じ状態に戻れる
  5. この端末に残す記録（ブラウザの localStorage だけ。外には送らない）
     - あとで読む: 記事の「あとで読む」で保存し、トップの「保存した記事」で一覧する
     - お気に入り: 記事の「☆ お気に入り」で入れ、カードに「お気に入り」の印を出し、トップの「お気に入り」で一覧する
     - 読んだ記事: 読み進んだ割合と章を記録し、カードに「読みかけ」「読了」の印を出す。
       読みかけの記事を開くと「続きから読む」を出す。メニューの「この端末の記録」で、記録をやめる・消すことができる
     - 前回の訪問より後に追加された記事に「新着」の印を出す
     - 例外として、閲覧者が自分の GitHub の非公開リポジトリと鍵を設定したときだけ、
       読んだ記事の記録とお気に入りをそのリポジトリ（api.github.com）と揃え、ほかの端末でも印を出す
       （設定の入口は「#sync-setup」を付けて開いたメニュー。くわしくは下の「GitHub と揃える」）
  6. 記事ページの道具: 指示文の箱（.note.prompt）のコピーボタン、見出しへのリンクのコピー、横に長い表の「横にスクロールできます」、
     誤りを知らせるリンク（GitHub の Issue）。検索結果から章へ移るときは、検索語を記事の中で目立たせる
  7. 期限のある記事（セール・催しなど）: 期限（data-ends="YYYY-MM-DD"、その日まで）を過ぎたら、
     記事の冒頭の知らせ（p.ended-note）を出し、記事カードに「終了」の印を付ける。
     期限は記事の p.ended-note に書き、tools/update_pages.py がトップのカード（li）にも写す
  assets/search-index.json と assets/related/ は tools/make_data.py が作る
*/
(function () {
  "use strict";

  var KEY_THEME = "rn-theme";
  var KEY_FONT = "rn-font";
  var root = document.documentElement;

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
    if (value === "large") root.setAttribute("data-font", "large");
    else root.removeAttribute("data-font");
  }

  applyTheme(load(KEY_THEME));
  applyFont(load(KEY_FONT));

  // ---------- この端末に残す記録（表示設定と同じく、ブラウザの localStorage だけ。外には送らない） ----------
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
    return v && typeof v === "object" && !Array.isArray(v) ? v : {};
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
    return v && typeof v === "object" && !Array.isArray(v) ? v : {};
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

  // 期限（data-ends="YYYY-MM-DD"。その日まで）を過ぎたか。この端末の日付で比べる
  function isEnded(ymd) {
    if (!/^\d{4}-\d\d-\d\d$/.test(ymd || "")) return false;
    var d = new Date();
    var today = d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
    return today > ymd;
  }

  // カードの調査日の行に、印（期限が過ぎた記事の「終了」と、この端末の記録からの読みかけ・読了・お気に入り・
  // 保存済み・新着）を添える（favs はお気に入りの記事名の配列。省くとその場で読む）
  function addFlags(li, slug, saved, map, isNew, favs) {
    var date = li.querySelector(".article-card-date");
    if (!date) return;
    Array.prototype.forEach.call(date.querySelectorAll(".card-flag"), function (n) {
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

  // ---------- GitHub と揃える（読んだ記事の記録とお気に入りを、ほかの端末と共有する。設定した人だけ） ----------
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
    return s && typeof s === "object" && !Array.isArray(s) ? s : {};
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
    return !!syncConfig() && historyOn() && !!window.fetch && /^https?:$/.test(location.protocol);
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
        var obj = function (v) {
          return v && typeof v === "object" && !Array.isArray(v) ? v : {};
        };
        return {
          sha: j.sha || null,
          data: { v: 1, cleared: cleared, read: shareable(mergeRead(obj(d.read), {}, cleared)), fav: shareFav(mergeFav(obj(d.fav), {}, cleared)) }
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

  function ready(fn) {
    if (document.readyState !== "loading") fn();
    else document.addEventListener("DOMContentLoaded", fn);
  }

  function el(tag, attrs, text) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      node.setAttribute(k, attrs[k]);
    });
    if (text) node.textContent = text;
    return node;
  }

  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------- 調査日からの経過 ----------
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

  // ---------- 記事一覧（index.html）の読み取り ----------
  // カテゴリ名は見出しから「（全8回）」などの補足を除いたもの
  function categoryName(h) {
    var c = h.cloneNode(true);
    // site.js が見出しに足した件数（.group-count）は名前に含めない
    Array.prototype.forEach.call(c.querySelectorAll(".group-count"), function (n) {
      n.remove();
    });
    return c.textContent.replace(/（.*?）/g, "").trim();
  }

  // 見出し（h3.article-group-title）と、その下の記事リストを組にして返す
  function readGroups(doc) {
    var groups = [];
    Array.prototype.forEach.call(doc.querySelectorAll("h3.article-group-title"), function (h) {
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
      var items = Array.prototype.filter.call(list.children, function (c) {
        return c.tagName === "LI";
      });
      groups.push({ name: categoryName(h), icon: h.getAttribute("data-icon") || "", heading: h, list: list, parts: parts, lis: items });
    });
    return groups;
  }

  // 記事カードの題名を「：」（または「？ 」）の前後で分け、後ろを .article-card-sub にする
  // （例: 「健康診断の結果の見方」＋「数値の意味と再検査の目安…」。前半だけで何の記事か分かるように）
  // あわせて、数字と単位・短いかっこ書き・カタカナ語・漢字の熟語を keepWords でまとめ、
  // 「（2026年⏎版）」「勉⏎強法」のような切れ方をしないようにする
  function splitTitles(rootEl) {
    Array.prototype.forEach.call(rootEl.querySelectorAll(".article-card-title"), function (t) {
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

  // ---------- 記事一覧の読み込み（メニューと「同じカテゴリの記事」で共用） ----------
  // サイトの基準の場所（トップなら ""、記事なら "../"）。ヘッダーのロゴのリンクから求める
  function siteBase() {
    var home = document.querySelector(".site-title");
    var href = home ? home.getAttribute("href") || "" : "";
    return href.replace(/index\.html$/, "");
  }

  var indexPromise = null;
  // index.html のカテゴリと記事を { groups, doc } で返す
  // （トップではその場の内容、ほかのページでは読み込む。読み込みは1回だけ）
  function loadIndex() {
    if (indexPromise) return indexPromise;
    if (document.querySelector(".article-search-box")) {
      indexPromise = Promise.resolve({ groups: readGroups(document), doc: document });
    } else if (!window.fetch || !window.DOMParser || !/^https?:$/.test(location.protocol)) {
      indexPromise = Promise.reject(new Error("index を読めない環境"));
    } else {
      indexPromise = fetch(siteBase() + "index.html")
        .then(function (res) {
          return res.ok ? res.text() : Promise.reject(new Error("index を読めない"));
        })
        .then(function (html) {
          var doc = new DOMParser().parseFromString(html, "text/html");
          return { groups: readGroups(doc), doc: doc };
        });
    }
    return indexPromise;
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

  // トップページの検索・絞り込みを外から動かす窓口（setupIndex が入れる）
  var indexApi = null;
  // メニューの「ほかの端末と揃える（GitHub）」を開く（setupMenu が入れる）
  var openSyncSetup = null;

  // ---------- メニュー（目次・記事を探す・カテゴリ・ページ・表示設定） ----------
  function setupMenu() {
    var header = document.querySelector(".site-header .container");
    if (!header) return;
    var nav = header.querySelector(".site-nav");
    if (!nav) {
      nav = el("nav", { class: "site-nav", "aria-label": "サイト内" });
      header.appendChild(nav);
    }
    var base = siteBase();

    // いま開いているページのリンクに印を付ける
    Array.prototype.forEach.call(nav.querySelectorAll("a.nav-link"), function (a) {
      if (a.pathname === location.pathname || (a.pathname.replace(/index\.html$/, "") === location.pathname.replace(/index\.html$/, ""))) {
        a.setAttribute("aria-current", "page");
      }
    });

    var btn = el("button", { type: "button", class: "tools-btn menu-btn", "aria-expanded": "false", "aria-controls": "site-menu" });
    var icon = el("span", { class: "menu-icon", "aria-hidden": "true" });
    icon.appendChild(el("span"));
    icon.appendChild(el("span"));
    icon.appendChild(el("span"));
    // ラベルは「メニュー」と「閉じる」を同じ場所に重ねておき、見せるほうを CSS で切り替える
    // （文字数が違ってもボタンの幅が変わらないので、隣の「記事一覧」などが動かない）
    var btnLabel = el("span", { class: "menu-btn-label" });
    btnLabel.appendChild(el("span", { class: "menu-btn-text is-closed" }, "メニュー"));
    btnLabel.appendChild(el("span", { class: "menu-btn-text is-opened" }, "閉じる"));
    btn.setAttribute("aria-label", "メニューを開く");
    btn.appendChild(icon);
    btn.appendChild(btnLabel);

    var panel = el("div", { class: "tools-panel menu-panel", id: "site-menu", role: "dialog", "aria-label": "メニュー", tabindex: "-1", hidden: "" });
    var scrim = el("div", { class: "menu-scrim", hidden: "" });

    function section(title) {
      var s = el("section", { class: "menu-section" });
      s.appendChild(el("h2", { class: "menu-title" }, title));
      panel.appendChild(s);
      return s;
    }

    function open(state) {
      panel.hidden = !state;
      scrim.hidden = !state;
      btn.setAttribute("aria-expanded", state ? "true" : "false");
      btn.setAttribute("aria-label", state ? "メニューを閉じる" : "メニューを開く");
      btn.classList.toggle("is-open", state);
      // 開いている間は、画面の下の「続きから読む」の案内と「↑」ボタンをメニューの上に重ねない
      document.documentElement.classList.toggle("menu-open", state);
      if (state) {
        fillCategories();
        countLists(); // 開いている間に増減した分を、件数に映す
      }
    }

    // 1. この記事の目次（記事ページだけ）
    var toc = document.querySelector("main article .toc ol");
    if (toc) {
      var tocSec = section("この記事の目次");
      var tocList = el("ol", { class: "menu-list menu-toc" });
      Array.prototype.forEach.call(toc.querySelectorAll("a[href^='#']"), function (a) {
        var li = el("li");
        var link = el("a", { href: a.getAttribute("href") }, a.textContent);
        link.addEventListener("click", function () {
          open(false);
        });
        li.appendChild(link);
        tocList.appendChild(li);
      });
      tocSec.appendChild(tocList);
    }

    // 記事ページ: ヘッダーの「目次」ボタン（横の目次が出ない幅で使う）。
    // 押すとメニューを先頭（この記事の目次）から開き、いま読んでいる章に移る準備をする
    var tocBtn = null;
    if (toc) {
      tocBtn = el("button", { type: "button", class: "tools-btn toc-btn", "aria-controls": "site-menu", "aria-label": "この記事の目次を開く" }, "目次");
      tocBtn.addEventListener("click", function () {
        if (!panel.hidden) {
          open(false);
          return;
        }
        open(true);
        panel.scrollTop = 0;
        var cur = tocList.querySelector("a.is-current") || tocList.querySelector("a");
        if (cur) cur.focus({ preventScroll: true });
        else panel.focus();
      });
      nav.classList.add("has-toc-btn");
    }

    // 2. 記事を探す（トップページの検索へ。トップではその場で絞り込む）
    var findSec = section("記事を探す");
    var form = el("form", { class: "search-form menu-search", action: base + "index.html", method: "get", role: "search" });
    var q = el("input", { type: "search", name: "q", class: "search-input", placeholder: "キーワード", "aria-label": "キーワードで記事を探す", autocomplete: "off" });
    form.appendChild(q);
    form.appendChild(el("button", { type: "submit" }, "探す"));
    form.addEventListener("submit", function (e) {
      if (!indexApi) return;
      e.preventDefault();
      open(false);
      indexApi.search(q.value);
    });
    findSec.appendChild(form);
    // おまかせ: いまのページ以外から1本選んで開く
    var lucky = el("button", { type: "button", class: "random-btn menu-random" }, "どれか1本開く");
    lucky.addEventListener("click", function () {
      loadIndex()
        .then(function (index) {
          var here = location.pathname.split("/").pop().replace(/\.html$/, "");
          var links = [];
          index.groups.forEach(function (g) {
            g.lis.forEach(function (li) {
              var a = li.querySelector("a.article-card");
              if (a && slugOf(li) !== here) links.push(a.getAttribute("href"));
            });
          });
          if (links.length) location.href = base + links[Math.floor(Math.random() * links.length)];
        })
        .catch(function () {
          location.href = base + "index.html";
        });
    });
    findSec.appendChild(lucky);
    // お気に入り・保存した記事（あとで読む）: トップの一覧を、その記事だけにして開く（2つを1行にまとめる）
    var listLinks = el("div", { class: "menu-lists" });
    var favLink = el("a", { class: "menu-saved", href: base + "index.html?list=fav" });
    favLink.addEventListener("click", function (e) {
      if (!indexApi) return;
      e.preventDefault();
      open(false);
      indexApi.fav();
    });
    listLinks.appendChild(favLink);
    var savedLink = el("a", { class: "menu-saved", href: base + "index.html?list=saved" });
    savedLink.addEventListener("click", function (e) {
      if (!indexApi) return;
      e.preventDefault();
      open(false);
      indexApi.saved();
    });
    listLinks.appendChild(savedLink);
    findSec.appendChild(listLinks);
    function countLists() {
      favLink.textContent = "★お気に入り（" + favList().length + "）";
      savedLink.textContent = "保存した記事（" + savedList().length + "）";
    }
    countLists();

    // 3. カテゴリ（開いたときに一度だけ作る）
    var catSec = section("カテゴリから探す");
    var catList = el("ul", { class: "menu-list menu-cats" });
    catSec.appendChild(catList);
    var catsFilled = false;
    function fillCategories() {
      if (catsFilled) return;
      catsFilled = true;
      loadIndex()
        .then(function (index) {
          index.groups.forEach(function (g) {
            var li = el("li");
            var a = el("a", { href: base + "index.html?cat=" + encodeURIComponent(g.name) });
            if (g.icon) a.appendChild(el("span", { class: "menu-cat-icon", "data-icon": g.icon, "aria-hidden": "true" }));
            a.appendChild(el("span", { class: "menu-cat-name" }, g.name));
            a.appendChild(el("span", { class: "chip-count" }, String(g.lis.length)));
            a.addEventListener("click", function (e) {
              if (!indexApi) return;
              e.preventDefault();
              open(false);
              indexApi.category(g.name);
            });
            li.appendChild(a);
            catList.appendChild(li);
          });
        })
        .catch(function () {
          var li = el("li");
          li.appendChild(el("a", { href: base + "index.html" }, "記事一覧で探す"));
          catList.appendChild(li);
        });
    }

    // 4. ページ（フッターのリンクと同じもの）
    var pageSec = section("ページ");
    var pageList = el("ul", { class: "menu-list menu-pages" });
    Array.prototype.forEach.call(document.querySelectorAll(".site-footer .footer-nav a"), function (a) {
      var li = el("li");
      li.appendChild(a.cloneNode(true));
      pageList.appendChild(li);
    });
    pageSec.appendChild(pageList);

    // 5. 表示設定
    function group(title, name, options, current, onChange) {
      var fs = el("fieldset", { class: "tools-group" });
      fs.appendChild(el("legend", {}, title));
      options.forEach(function (opt) {
        var label = el("label", { class: "tools-option" });
        var input = el("input", { type: "radio", name: name, value: opt[0] });
        if (opt[0] === current) input.checked = true;
        input.addEventListener("change", function () {
          onChange(opt[0]);
        });
        label.appendChild(input);
        label.appendChild(document.createTextNode(opt[1]));
        fs.appendChild(label);
      });
      return fs;
    }

    var viewSec = section("表示設定");
    viewSec.id = "display-settings";
    viewSec.appendChild(group("文字の大きさ", "rn-font", [["", "標準"], ["large", "大きめ"]], load(KEY_FONT) || "", function (v) {
      applyFont(v);
      save(KEY_FONT, v);
    }));
    viewSec.appendChild(group("配色", "rn-theme", [["", "自動（端末の設定）"], ["light", "ライト"], ["dark", "ダーク"]], load(KEY_THEME) || "", function (v) {
      applyTheme(v);
      save(KEY_THEME, v);
    }));
    viewSec.appendChild(el("p", { class: "tools-note" }, "設定はこの端末のブラウザにだけ保存されます。"));

    // 6. この端末の記録（あとで読む・お気に入り・読んだ記事）: 記録をやめる・消す。GitHub と揃える（設定した人だけ）
    var recSec = section("この端末の記録");
    recSec.appendChild(group("読んだ記事の記録", "rn-history", [["", "残す"], ["off", "残さない"]], historyOn() ? "" : "off", function (v) {
      save(KEY_HISTORY, v);
      // 残さないにしたら、いまある記録も消す（GitHub と揃えるのも止まる）
      if (v === "off") save(KEY_READ, "");
      runHooks(syncStatusHooks);
      if (v === "") syncNow(false);
    }));
    var clearBtn = el("button", { type: "button", class: "random-btn clear-btn" }, "保存した記事・お気に入り・記録を消す");
    clearBtn.addEventListener("click", function () {
      var syncing = syncActive();
      var ask = syncing
        ? "「あとで読む」で保存した記事、お気に入り、読んだ記事の記録を消します。GitHub と揃えているので、GitHub とほかの端末の、お気に入りと読んだ記事の記録も消えます。よろしいですか？"
        : "「あとで読む」で保存した記事、お気に入り、読んだ記事の記録を、この端末から消します。よろしいですか？";
      if (!window.confirm(ask)) return;
      save(KEY_SAVED, "");
      save(KEY_FAV, "");
      save(KEY_READ, "");
      save(KEY_SEEN, "");
      if (!syncing) {
        location.reload();
        return;
      }
      // 消した時刻を GitHub に残す（ほかの端末は、次に揃えたときに、それより前の記録を捨てる）。
      // 送れなくても時刻はこの端末に残るので、次に開いたときに送る
      setSyncState({ clearAt: Date.now() });
      clearBtn.disabled = true;
      Promise.race([
        syncNow(false),
        new Promise(function (r) {
          setTimeout(r, 5000);
        })
      ]).then(function () {
        location.reload();
      });
    });
    recSec.appendChild(clearBtn);
    var recNote = el("p", { class: "tools-note" });
    recSec.appendChild(recNote);

    // GitHub と揃える: 設定した端末と、「#sync-setup」を付けて開いたときだけ出す
    var syncWrap = el("div", { class: "sync-box", id: "sync-setup" });
    var syncShown = location.hash === SYNC_HASH;
    var syncEditing = false; // 鍵を入れ替える欄を開いているか
    function syncForm(cfg, status) {
      var form = el("form", { class: "sync-form" });
      var host = location.hostname;
      var guess = /\.github\.io$/.test(host) ? host.split(".")[0] + "/reading-log" : "";
      form.appendChild(el("label", { class: "sync-label", for: "sync-repo" }, "リポジトリ（持ち主/名前）"));
      var repoIn = el("input", { type: "text", id: "sync-repo", class: "search-input", autocomplete: "off", autocapitalize: "off", spellcheck: "false" });
      repoIn.value = cfg ? cfg.repo : guess;
      form.appendChild(repoIn);
      form.appendChild(el("label", { class: "sync-label", for: "sync-token" }, "鍵（github_pat_ で始まるもの）"));
      var tokenIn = el("input", { type: "password", id: "sync-token", class: "search-input", autocomplete: "off", autocapitalize: "off", spellcheck: "false" });
      form.appendChild(tokenIn);
      var go = el("button", { type: "submit", class: "random-btn" }, cfg ? "新しい鍵で揃える" : "保存して揃える");
      form.appendChild(go);
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        go.disabled = true;
        status.textContent = "確かめています…";
        var token = tokenIn.value;
        tokenIn.value = ""; // 入れた鍵を画面に残さない
        setupSync(repoIn.value, token, function (err) {
          go.disabled = false;
          if (err) {
            status.textContent = err;
            status.classList.add("is-error");
            return;
          }
          syncEditing = false;
          renderSync();
        });
      });
      return form;
    }
    function renderSync() {
      var cfg = syncConfig();
      recNote.textContent = cfg
        ? "「あとで読む」は、この端末のブラウザにだけ保存されます。お気に入りと読んだ記事の記録は、この端末と、下の GitHub のリポジトリに保存されます。"
        : "「あとで読む」、お気に入り、読んだ記事の記録は、この端末のブラウザにだけ保存されます（外には送られません）。";
      syncWrap.textContent = "";
      syncWrap.hidden = !cfg && !syncShown;
      if (syncWrap.hidden) return;
      syncWrap.appendChild(el("p", { class: "sync-title" }, "ほかの端末と揃える（GitHub）"));
      var status = el("p", { class: "sync-status", role: "status", "aria-live": "polite" });
      syncWrap.appendChild(status);
      if (!cfg) {
        syncWrap.appendChild(
          el("p", { class: "tools-note" }, "自分の GitHub の非公開リポジトリに、読んだ記事の記録（記事名・読み進んだ割合・最後にいた章・時刻）とお気に入りを置いて、ほかの端末でも「読みかけ」「読了」「お気に入り」の印を出します。")
        );
        syncWrap.appendChild(syncForm(null, status));
      } else {
        status.textContent = syncStatusText();
        status.classList.toggle("is-error", syncNeedsAction());
        var row = el("div", { class: "sync-actions" });
        var now = el("button", { type: "button", class: "random-btn" }, "いま揃える");
        now.addEventListener("click", function () {
          now.disabled = true;
          status.textContent = "揃えています…";
          syncNow(false).then(function () {
            renderSync();
          });
        });
        // 鍵の期限切れなどでは、鍵を入れる欄を最初から出す（そのときは開け閉めのボタンを出さない）
        var mustRekey = syncState().err === "auth";
        var rekey = el("button", { type: "button", class: "random-btn", "aria-expanded": syncEditing ? "true" : "false" }, syncEditing ? "入れ替えをやめる" : "鍵を入れ替える");
        rekey.addEventListener("click", function () {
          syncEditing = !syncEditing;
          renderSync();
        });
        var stop = el("button", { type: "button", class: "random-btn" }, "揃えるのをやめる");
        stop.addEventListener("click", function () {
          if (!window.confirm("この端末で GitHub と揃えるのをやめ、鍵をこの端末から消します。この端末と GitHub の記録は残ります。よろしいですか？")) return;
          save(KEY_SYNC, "");
          save(KEY_SYNC_STATE, "");
          syncRemote = null;
          syncShown = true;
          renderSync();
          runHooks(syncStatusHooks);
        });
        row.appendChild(now);
        if (!mustRekey) row.appendChild(rekey);
        row.appendChild(stop);
        syncWrap.appendChild(row);
        if (syncEditing || mustRekey) syncWrap.appendChild(syncForm(cfg, status));
      }
      var note = el("p", { class: "tools-note" });
      note.appendChild(
        document.createTextNode("鍵は、そのリポジトリだけを選び、Contents の読み書きだけを許した Fine-grained personal access token にしてください。鍵はこの端末のブラウザにだけ保存し、GitHub（api.github.com）にだけ送ります。")
      );
      note.appendChild(el("a", { href: "https://github.com/settings/personal-access-tokens/new", target: "_blank", rel: "noopener" }, "鍵を作る（GitHub）"));
      syncWrap.appendChild(note);
    }
    renderSync();
    syncStatusHooks.push(function () {
      // 鍵を入れている途中は、欄を作り直さない
      if (!syncWrap.contains(document.activeElement) || document.activeElement.tagName !== "INPUT") renderSync();
    });
    recSec.appendChild(syncWrap);
    // トップの「揃えられていません」と「#sync-setup」から開く（メニューの中だけを、この欄まで送る）
    openSyncSetup = function () {
      syncShown = true;
      renderSync();
      open(true);
      panel.scrollTop = Math.max(0, syncWrap.getBoundingClientRect().top - panel.getBoundingClientRect().top + panel.scrollTop - 8);
    };

    btn.addEventListener("click", function () {
      open(panel.hidden);
      if (!panel.hidden) panel.focus();
    });
    scrim.addEventListener("click", function () {
      open(false);
    });
    document.addEventListener("click", function (e) {
      // 押したボタンが、押した直後に作り直されて画面から外れたとき（GitHub と揃える欄など）は、外を押したとみなさない
      if (!e.target.isConnected) return;
      if (!panel.hidden && !panel.contains(e.target) && !btn.contains(e.target) && !(tocBtn && tocBtn.contains(e.target))) open(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !panel.hidden) {
        open(false);
        btn.focus();
      }
    });

    if (tocBtn) nav.appendChild(tocBtn);
    nav.appendChild(btn);
    header.appendChild(panel);
    document.body.appendChild(scrim);
    // 「#sync-setup」を付けて開いたら、メニューの「ほかの端末と揃える（GitHub）」を開く
    if (location.hash === SYNC_HASH) openSyncSetup();
  }

  // ---------- 記事ページ ----------
  // 記事の最後に、関連する記事を出す（内容の近い4件）。
  // ふだんは tools/make_data.py が記事ごとに作る小さなファイル（assets/related/記事名.html）だけを読む。
  // それを読めないときは index.html を読み、同じカテゴリのほかの記事（なければ新着の記事）を出す
  function setupMoreArticles(article) {
    var self = location.pathname.split("/").pop().replace(/\.html$/, "");
    if (!/^[a-z0-9-]+$/.test(self)) return;
    loadRelatedCards(self)
      .then(function (data) {
        return data || moreFromIndex(self);
      })
      .then(function (data) {
        if (data) showMoreArticles(article, data);
      })
      .catch(function () {
        /* 読めないときは何も出さない（フッターの「記事一覧」から戻れる） */
      });
  }

  // assets/related/記事名.html を読む。読めないとき・2件に満たないときは null
  function loadRelatedCards(self) {
    if (!window.fetch || !window.DOMParser || !/^https?:$/.test(location.protocol)) return Promise.resolve(null);
    return fetch(siteBase() + "assets/related/" + self + ".html")
      .then(function (res) {
        return res.ok ? res.text() : null;
      })
      .then(function (html) {
        if (!html) return null;
        var doc = new DOMParser().parseFromString(html, "text/html");
        var list = doc.querySelector("ul.article-list[data-cat]");
        if (!list) return null;
        var lis = Array.prototype.filter.call(list.children, function (c) {
          return c.tagName === "LI" && slugOf(c) !== self;
        });
        if (lis.length < 2) return null;
        var cat = list.getAttribute("data-cat");
        return {
          title: "関連する記事",
          more: el("a", { class: "more-link", href: "../index.html?cat=" + encodeURIComponent(cat) }, "「" + cat + "」の記事一覧（" + list.getAttribute("data-cat-count") + "件）"),
          lis: lis,
          doc: doc,
          catOf: function (li) {
            return li.getAttribute("data-cat");
          }
        };
      })
      .catch(function () {
        return null;
      });
  }

  // index.html から、同じカテゴリのほかの記事（なければサイト全体の新着）を選ぶ
  function moreFromIndex(self) {
    return loadIndex().then(function (index) {
      var groups = index.groups;
      var isSelf = function (li) {
        return slugOf(li) === self;
      };
      var mine = null;
      var catOf = {};
      groups.forEach(function (g) {
        g.lis.forEach(function (li) {
          catOf[slugOf(li)] = g.name;
        });
        if (g.lis.some(isSelf)) mine = g;
      });
      var others = mine
        ? mine.lis.filter(function (li) {
            return !isSelf(li);
          })
        : [];
      var title;
      var more;
      if (mine && others.length) {
        title = "「" + mine.name + "」のほかの記事";
        more = el("a", { class: "more-link", href: "../index.html?cat=" + encodeURIComponent(mine.name) }, "すべて見る（" + mine.lis.length + "件）");
      } else {
        var all = [];
        groups.forEach(function (g) {
          all = all.concat(g.lis);
        });
        others = newestFirst(all).filter(function (li) {
          return !isSelf(li);
        });
        title = "新着の記事";
        more = el("a", { class: "more-link", href: "../index.html" }, "記事一覧へ");
      }
      if (!others.length) return null;
      return {
        title: title,
        more: more,
        lis: others,
        doc: index.doc,
        catOf: function (li) {
          return catOf[slugOf(li)];
        }
      };
    });
  }

  // 選んだカード（index.html か assets/related/ の中の <li>）を、記事の後ろに並べる
  function showMoreArticles(article, data) {
    var section = el("section", { class: "more-articles", "aria-label": data.title });
    var head = el("div", { class: "section-head" });
    head.appendChild(el("h2", {}, data.title));
    head.appendChild(data.more);
    var list = el("ul", { class: "article-list" });
    var credits = [];
    data.lis.slice(0, 4).forEach(function (li) {
      // 読み込んだ文書の中で複製し、リンクと画像の場所を直してから、このページに移す
      // （直す前の場所の画像を読みに行かないように）
      var src = li.cloneNode(true);
      src.removeAttribute("data-cat");
      var a = src.querySelector("a.article-card");
      // トップから見た「articles/xxx.html」を、記事ページから見た「xxx.html」に直す
      var name = a.getAttribute("href").split("/").pop();
      var slug = name.replace(/\.html$/, "");
      a.setAttribute("href", name);
      Array.prototype.forEach.call(src.querySelectorAll(".article-card-thumb img[src]"), function (img) {
        img.setAttribute("src", img.getAttribute("src").replace(/^articles\//, ""));
        // サムネイルの写真の出典（index.html の末尾の「写真の出典」と同じ行）を添える
        var credit = data.doc.getElementById("credit-" + slug);
        if (credit) credits.push(credit);
      });
      var copy = document.importNode(src, true);
      splitTitles(copy);
      Array.prototype.forEach.call(copy.querySelectorAll(".article-card-date time[datetime]"), addAgo);
      // ほかのカテゴリの記事も混ざるので、カテゴリ名を添える
      addCatLabel(copy, data.catOf(li));
      // この端末の記録からの印（保存済み・読みかけ・読了）
      addFlags(copy, slug, savedList(), readMap(), false);
      list.appendChild(copy);
    });
    section.appendChild(head);
    section.appendChild(list);
    if (credits.length) {
      var box = el("details", { class: "sources-box more-credits" });
      box.appendChild(el("summary", {}, "これらの記事の写真の出典（" + credits.length + "件）"));
      var ol = el("ol", { class: "sources" });
      credits.forEach(function (c) {
        var item = document.importNode(c, true);
        item.removeAttribute("id");
        Array.prototype.forEach.call(item.querySelectorAll("a[href^='articles/']"), function (x) {
          x.setAttribute("href", x.getAttribute("href").replace(/^articles\//, ""));
        });
        ol.appendChild(item);
      });
      box.appendChild(ol);
      section.appendChild(box);
    }
    article.insertAdjacentElement("afterend", section);
    // GitHub から読んだ記事の記録が届いたら、印を描き直す
    syncReadHooks.push(function () {
      Array.prototype.forEach.call(list.children, function (li) {
        addFlags(li, slugOf(li), savedList(), readMap(), false);
      });
    });
  }

  function setupArticle(article) {
    var meta = article.querySelector(".article-meta");
    var slug = location.pathname.split("/").pop().replace(/\.html$/, "");

    // 調査日・更新日からの経過
    if (meta) Array.prototype.forEach.call(meta.querySelectorAll("time[datetime]"), addAgo);

    // 期限のある記事: 期限を過ぎていたら、冒頭の知らせを出す
    // （tools/update_pages.py を期限のあとに実行すると、HTML でも出したままになる）
    Array.prototype.forEach.call(article.querySelectorAll(".ended-note[data-ends]"), function (p) {
      if (isEnded(p.getAttribute("data-ends"))) p.hidden = false;
    });

    // 読了の目安（出典・目次・免責などを除いた本文の文字数から。1分あたり500字で計算）
    if (meta) {
      var clone = article.cloneNode(true);
      Array.prototype.forEach.call(clone.querySelectorAll(".sources-box, .toc, .series-nav, .disclaimer, .breadcrumb, .article-meta, script"), function (n) {
        n.remove();
      });
      var chars = (clone.textContent || "").replace(/\s+/g, "").length;
      var minutes = Math.max(1, Math.round(chars / 500));
      var li = el("li", { class: "meta-read" }, "読了の目安: 約" + minutes + "分（くわしくを含む）");
      meta.appendChild(li);
    }

    // 共有・リンクのコピー
    if (meta) {
      var share = el("button", { type: "button", class: "share-btn" }, navigator.share ? "この記事を共有" : "リンクをコピー");
      var status = el("span", { class: "share-status", role: "status", "aria-live": "polite" });
      var sayTimer = null;
      var say = function (text) {
        status.textContent = text;
        clearTimeout(sayTimer);
        sayTimer = setTimeout(function () {
          status.textContent = "";
        }, 4000);
      };
      share.addEventListener("click", function () {
        var url = location.href.split("#")[0];
        var title = document.title;
        if (navigator.share) {
          navigator.share({ title: title, url: url }).catch(function () {});
          return;
        }
        var done = function () {
          say("コピーしました");
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url).then(done, function () {
            status.textContent = url;
          });
        } else {
          status.textContent = url;
        }
      });
      // あとで読む（この端末に保存する。トップの「保存した記事」で一覧できる）
      var keep = el("button", { type: "button", class: "share-btn save-btn", "aria-pressed": "false" });
      var showKeep = function () {
        var on = savedList().indexOf(slug) !== -1;
        keep.setAttribute("aria-pressed", on ? "true" : "false");
        keep.textContent = on ? "保存済み" : "あとで読む";
        keep.title = on ? "押すと、保存を取り消します" : "この端末に保存します";
      };
      keep.addEventListener("click", function () {
        var on = savedList().indexOf(slug) === -1;
        setSaved(slug, on);
        showKeep();
        if ((savedList().indexOf(slug) !== -1) !== on) say("この端末では保存できませんでした（ブラウザの設定で、サイトのデータの保存が止められています）");
        else say(on ? "保存しました。トップの「保存した記事」から開けます" : "保存を取り消しました");
      });
      showKeep();

      // お気に入り（トップの「お気に入り」で一覧できる。GitHub と揃えている端末では、ほかの端末にも出る）
      var fav = el("button", { type: "button", class: "share-btn fav-btn", "aria-pressed": "false" });
      var showFav = function () {
        var on = favList().indexOf(slug) !== -1;
        fav.setAttribute("aria-pressed", on ? "true" : "false");
        fav.textContent = on ? "★ お気に入り" : "☆ お気に入り";
        fav.title = on ? "押すと、お気に入りから外します" : "お気に入りに入れます";
      };
      fav.addEventListener("click", function () {
        var on = favList().indexOf(slug) === -1;
        setFav(slug, on);
        showFav();
        if ((favList().indexOf(slug) !== -1) !== on) say("この端末では保存できませんでした（ブラウザの設定で、サイトのデータの保存が止められています）");
        else say(on ? "お気に入りに入れました。トップの「お気に入り」から開けます" : "お気に入りから外しました");
      });
      showFav();
      // ほかの端末で入れた・外したお気に入りが届いたら、ボタンも直す
      syncReadHooks.push(showFav);

      var wrap = el("div", { class: "share-row" });
      wrap.appendChild(share);
      wrap.appendChild(fav);
      wrap.appendChild(keep);
      wrap.appendChild(status);
      meta.insertAdjacentElement("afterend", wrap);
    }

    // 同じカテゴリの記事（読了の目安を数えた後に足す）
    setupMoreArticles(article);

    // 横の目次（広い画面だけ。本文の目次が画面の外に出たら現れる）と、いま読んでいる章の印
    // 本文とメニューに同じ目次があるので、読み上げとキーボードの移動先からは外す（マウスで使う近道）
    var tocBox = article.querySelector(".toc");
    var spy = [];
    var spyCurrent = -1;
    var sideToc = null;
    if (tocBox) {
      sideToc = el("nav", { class: "side-toc", "aria-hidden": "true" });
      sideToc.appendChild(el("p", { class: "side-toc-title" }, "目次"));
      var sideList = el("ol");
      Array.prototype.forEach.call(tocBox.querySelectorAll("ol a[href^='#']"), function (a) {
        var id = a.getAttribute("href").slice(1);
        var target = id ? document.getElementById(id) : null;
        if (!target) return;
        var link = el("a", { href: "#" + id, tabindex: "-1" }, a.textContent);
        var item = el("li");
        item.appendChild(link);
        sideList.appendChild(item);
        var links = [link];
        Array.prototype.forEach.call(document.querySelectorAll(".menu-toc a"), function (m) {
          if (m.getAttribute("href") === "#" + id) links.push(m);
        });
        spy.push({ id: id, label: a.textContent, target: target, links: links });
      });
      sideToc.appendChild(sideList);
      document.body.appendChild(sideToc);
    }

    // 読んだ記事の記録（この端末だけ）。読み進んだ割合と、いまいる章を残す
    var before = readMap()[slug]; // 書き換える前の記録（「続きから読む」に使う）
    var recorded = -1;
    var recordedAt = 0;
    function readPercent() {
      var r = article.getBoundingClientRect();
      if (r.height <= 0) return 0;
      return Math.max(0, Math.min(100, Math.round(((window.innerHeight - r.top) / r.height) * 100)));
    }
    // こまめに書きすぎないよう、3ポイント以上進み、前の記録から2秒たったときだけ書く（force のときは必ず書く）
    function keepRecord(force) {
      var p = readPercent();
      var now = Date.now();
      if (!force && (Math.abs(p - recorded) < 3 || now - recordedAt < 2000)) return;
      recorded = p;
      recordedAt = now;
      recordRead(slug, p, spyCurrent >= 0 ? spy[spyCurrent].id : "");
    }

    // 読み進み具合のバー
    var bar = el("div", { class: "read-progress", "aria-hidden": "true" });
    document.body.appendChild(bar);

    // トップへ戻る
    var toTop = el("button", { type: "button", class: "to-top", "aria-label": "ページの先頭へ戻る", hidden: "" }, "↑");
    toTop.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
      var h1 = document.querySelector("h1");
      if (h1) {
        h1.setAttribute("tabindex", "-1");
        h1.focus({ preventScroll: true });
      }
    });
    document.body.appendChild(toTop);

    var ticking = false;
    var lastY = window.scrollY;
    var goingDown = false;
    function update() {
      ticking = false;
      var y = window.scrollY;
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var ratio = max > 0 ? Math.min(1, y / max) : 0;
      bar.style.transform = "scaleX(" + ratio + ")";
      // 「↑」は、上へ戻し始めたときとページの最後で出す（下へ読み進めている間は、表やグラフの右端に重ねない）
      if (Math.abs(y - lastY) > 4) {
        goingDown = y > lastY;
        lastY = y;
      }
      toTop.hidden = y < 800 || (goingDown && y < max - 80);
      if (sideToc) {
        // いま読んでいる章 = 見出しが画面の上（固定ヘッダーのすぐ下）を過ぎた、いちばん後ろの章
        var current = -1;
        for (var i = 0; i < spy.length; i++) {
          if (spy[i].target.getBoundingClientRect().top <= 96) current = i;
        }
        if (current !== spyCurrent) {
          spy.forEach(function (s, n) {
            s.links.forEach(function (l) {
              l.classList.toggle("is-current", n === current);
            });
          });
          spyCurrent = current;
        }
        sideToc.classList.toggle("is-visible", tocBox.getBoundingClientRect().bottom < 56);
      }
      keepRecord(false);
    }
    window.addEventListener("scroll", function () {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    }, { passive: true });
    window.addEventListener("resize", update);
    update();
    keepRecord(true);
    // ページを離れるとき・隠れるときにも記録する（スマホではタブを切り替えたまま閉じることが多い）
    window.addEventListener("pagehide", function () {
      keepRecord(true);
    });
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "hidden") keepRecord(true);
    });

    // 章を指す URL に検索語の強調（:~:text=）を付けて開いたとき、語が記事の中に見つからないと、
    // 章へ移らずページの先頭のままになるブラウザがある。そのときは、少し待ってから自分で章へ移す
    if (location.hash.length > 1) {
      setTimeout(function () {
        var to = document.getElementById(location.hash.slice(1));
        if (to && window.scrollY < 50 && to.getBoundingClientRect().top > window.innerHeight) to.scrollIntoView({ block: "start" });
      }, 800);
    }

    // 続きから読む: 前に途中まで読んだ記事を開いたら、最後にいた章へ移るボタンを出す
    // （章を指して開いたとき、最後まで読んだ記事、ブラウザが元の位置に戻したときは出さない）。
    // GitHub と揃えていて、ほかの端末で途中まで読んだ記録があとから届いたときも出す
    var resumeOffered = false;
    function offerResume(rec) {
      if (resumeOffered || !rec || !historyOn() || location.hash || readState(rec) !== "part" || (rec[3] || 0) < READ_PART || !rec[2]) return;
      var resumeAt = null;
      spy.forEach(function (x) {
        if (x.id === rec[2]) resumeAt = x;
      });
      if (resumeAt) {
        resumeOffered = true;
        setTimeout(function () {
          if (window.scrollY > 400) return;
          var toast = el("div", { class: "resume-toast", role: "status" });
          toast.appendChild(el("span", { class: "resume-text" }, "前回は「" + resumeAt.label + "」まで読みました"));
          var go = el("button", { type: "button", class: "share-btn resume-go" }, "続きから読む");
          var close = el("button", { type: "button", class: "resume-close", "aria-label": "閉じる" }, "×");
          var hide = function () {
            toast.remove();
          };
          go.addEventListener("click", function () {
            hide();
            resumeAt.target.scrollIntoView({ block: "start", behavior: reduceMotion ? "auto" : "smooth" });
          });
          close.addEventListener("click", hide);
          toast.appendChild(go);
          toast.appendChild(close);
          document.body.appendChild(toast);
          setTimeout(hide, 20000);
        }, 600);
      }
    }
    offerResume(before);
    syncReadHooks.push(function () {
      offerResume(readMap()[slug]);
    });

    // 見出しへのリンクをコピー（章を指して共有できるように。アドレス欄もその章の URL にする）
    var headingStatus = el("span", { class: "sr-only", role: "status", "aria-live": "polite" });
    document.body.appendChild(headingStatus);
    Array.prototype.forEach.call(article.querySelectorAll("h2[id]"), function (h) {
      var name = h.textContent.trim();
      var b = el("button", { type: "button", class: "heading-link", "aria-label": "「" + name + "」へのリンクをコピー", title: "この見出しへのリンクをコピー" }, "#");
      b.addEventListener("click", function () {
        var url = location.href.split("#")[0] + "#" + h.id;
        if (window.history && history.replaceState && /^https?:$/.test(location.protocol)) history.replaceState(null, "", "#" + h.id);
        copyText(url, function (ok) {
          b.setAttribute("data-done", ok ? "コピーしました" : "アドレス欄の URL をコピーしてください");
          headingStatus.textContent = ok ? "「" + name + "」へのリンクをコピーしました" : "アドレス欄の URL が、この見出しへのリンクになりました";
          setTimeout(function () {
            b.removeAttribute("data-done");
            headingStatus.textContent = "";
          }, 2500);
        });
      });
      h.appendChild(b);
    });

    // 横に長い表: はみ出しているときだけ「横にスクロールできます」と添える（一度動かしたら消す）
    Array.prototype.forEach.call(article.querySelectorAll(".table-wrap"), function (w) {
      var hint = null;
      var used = false;
      var check = function () {
        var over = !used && w.scrollWidth > w.clientWidth + 4;
        if (over && !hint) {
          hint = el("p", { class: "table-hint", "aria-hidden": "true" }, "表は横にスクロールできます →");
          w.insertAdjacentElement("beforebegin", hint);
        }
        if (hint) hint.hidden = !over;
      };
      w.addEventListener("scroll", function () {
        if (!used && w.scrollLeft > 8) {
          used = true;
          check();
        }
      }, { passive: true });
      // 折りたたみの中の表は、開いたときに幅が決まるので、大きさが変わるたびに確かめる
      if (window.ResizeObserver) new ResizeObserver(check).observe(w);
      else window.addEventListener("resize", check);
      check();
    });

    // 誤りを知らせるリンク（フッターのお問い合わせと同じ GitHub の Issue に、記事名と URL を入れて開く）
    var disclaimer = article.querySelector(".disclaimer");
    var issues = document.querySelector('.site-footer a[href*="github.com"][href$="/issues"]');
    var h1 = article.querySelector("h1");
    if (disclaimer && issues && h1) {
      var issueUrl = issues.getAttribute("href") + "/new?title=" + encodeURIComponent("［記事の指摘］" + h1.textContent.trim()) +
        "&body=" + encodeURIComponent("記事: " + location.href.split("#")[0].split("?")[0] + "\n\n気づいた点（どの部分が、どう違うか。根拠になるページがあれば、その URL も）:\n");
      var report = el("p", { class: "report-line" });
      report.appendChild(document.createTextNode("誤りや古くなった内容に気づいたら、"));
      report.appendChild(el("a", { href: issueUrl, target: "_blank", rel: "noopener" }, "GitHub で知らせる"));
      report.appendChild(document.createTextNode("ことができます（投稿は公開されます）。"));
      disclaimer.appendChild(report);
    }

    // 指示文の箱（.note.prompt）に「コピー」ボタンを付ける
    Array.prototype.forEach.call(article.querySelectorAll(".note.prompt"), function (note) {
      var title = note.querySelector(".box-title");
      var paras = Array.prototype.filter.call(note.querySelectorAll("p, li"), function (x) {
        return x !== title;
      });
      if (!title || !paras.length) return;
      var btn = el("button", { type: "button", class: "copy-btn" }, "コピー");
      btn.setAttribute("aria-label", title.textContent.trim() + "をコピー");
      var said = el("span", { class: "sr-only", role: "status" });
      var timer = null;
      btn.addEventListener("click", function () {
        // <br> は改行に、出典の番号は除いて、見たままの文にする
        var text = paras.map(function (x) {
          var c = x.cloneNode(true);
          Array.prototype.forEach.call(c.querySelectorAll("a.ref"), function (n) {
            n.remove();
          });
          Array.prototype.forEach.call(c.querySelectorAll("br"), function (n) {
            n.parentNode.replaceChild(document.createTextNode("\u0001"), n);
          });
          return c.textContent.replace(/\s+/g, " ").replace(/ ?\u0001 ?/g, "\n").trim();
        }).join("\n");
        copyText(text, function (ok) {
          var label = ok ? "コピーしました" : "長押しでコピー";
          if (!ok) {
            // コピーできないブラウザでは、文を選んだ状態にする
            var range = document.createRange();
            range.setStartBefore(paras[0]);
            range.setEndAfter(paras[paras.length - 1]);
            var sel = window.getSelection();
            sel.removeAllRanges();
            sel.addRange(range);
          }
          btn.textContent = label;
          said.textContent = label;
          clearTimeout(timer);
          timer = setTimeout(function () {
            btn.textContent = "コピー";
            said.textContent = "";
          }, 2500);
        });
      });
      title.insertAdjacentElement("afterend", btn);
      btn.insertAdjacentElement("afterend", said);
      note.classList.add("has-copy");
    });

    // 印刷時は折りたたみをすべて開く（印刷後に元へ戻す）
    var closed = [];
    window.addEventListener("beforeprint", function () {
      closed = Array.prototype.filter.call(document.querySelectorAll("details"), function (d) {
        return !d.open;
      });
      closed.forEach(function (d) {
        d.open = true;
      });
    });
    window.addEventListener("afterprint", function () {
      closed.forEach(function (d) {
        d.open = false;
      });
      closed = [];
    });
  }

  // ---------- トップページ ----------
  function normalize(s) {
    return (s || "")
      .replace(/[Ａ-Ｚａ-ｚ０-９]/g, function (c) {
        return String.fromCharCode(c.charCodeAt(0) - 0xfee0);
      })
      .toLowerCase()
      .replace(/\s+/g, "");
  }

  // 検索語を空白（全角を含む）で区切る。すべての語を含む記事だけを出す
  function searchTerms(value) {
    return (value || "")
      .split(/[\s　]+/)
      .map(normalize)
      .filter(function (t) {
        return t;
      });
  }

  // 言い換え（同じ段の言葉は、どれで探しても当たるようにする。ぴったりの記事が少ないときだけ使う）
  var SYNONYMS = [
    ["勉強", "勉強法", "学習", "学習法", "学び", "学ぶ", "覚え", "復習"],
    ["料金", "値段", "価格", "費用", "月額", "相場", "金額", "有料"],
    ["期限", "締め切り", "締切", "までに"],
    ["買い方", "選び方", "買う", "買い替え", "選ぶ"],
    ["使い方", "始め方", "活用", "使う", "操作"],
    ["作り方", "作る", "自作"],
    ["出張", "滞在"],
    ["パソコン", "pc"],
    ["スマホ", "スマートフォン"],
    ["車", "クルマ", "自動車"],
    ["旅行", "観光", "行き先"],
    ["節約", "お得", "安く", "コスパ"],
    ["値上がり", "値上げ", "高騰", "上がった"],
    ["投資", "nisa", "株式", "ideco"],
    ["病院", "医療", "医療費"],
    ["退職", "定年"],
    ["補助金", "補助", "給付", "助成"],
    ["引っ越し", "引越", "引越し", "転居"],
    ["健診", "健康診断"],
    ["英会話", "会話"],
    ["翻訳", "和訳", "英訳"],
    ["法律", "法令"],
    ["chatgpt", "生成ai"],
    ["動画", "映像"],
    ["家", "住宅", "住まい"]
  ];
  var ENDINGS = [
    [/(いつまで|締切日|締め切り日)$/, "期限"],
    [/(いくら|おいくら)$/, "料金"],
    [/(とは|とは何|って何|は何|ですか|ますか|を教えて|教えて|のやり方|やり方|の方法|方法|について|したい|おすすめ|オススメ|[?？。!！])$/, ""]
  ];

  // 「英語の勉強」→「英語」「勉強」、「ふるさと納税 いつまで」→「ふるさと納税」「期限」のように分ける
  function looseTerms(terms) {
    var out = [];
    terms.forEach(function (raw) {
      var t = raw;
      var extra = "";
      for (var i = 0; i < 3; i++) {
        var before = t;
        ENDINGS.forEach(function (e) {
          if (!e[0].test(t)) return;
          t = t.replace(e[0], "");
          if (e[1]) extra = e[1];
        });
        if (t === before) break;
      }
      if (t !== raw) t = t.replace(/(から|まで|の|を|に|は|が|で|と)$/, "");
      // 漢字・カタカナ・英数字にはさまれた助詞で切る（前後どちらかがひらがなのときは切らない）
      for (var k = 0; k < 2; k++) {
        t = t.replace(/([^ぁ-ん\s])(について|から|まで|には|では|への|での|の|を|に|は|が|で|と|や|も|へ)([^ぁ-ん\s])/g, "$1 $3");
      }
      t.split(" ").concat(extra ? [extra] : []).forEach(function (x) {
        if (x && out.indexOf(x) === -1) out.push(x);
      });
    });
    return out.length ? out : terms;
  }

  // その言葉と、言い換え。先頭がその言葉そのもの
  function wordsFor(t) {
    var out = [t];
    SYNONYMS.forEach(function (g) {
      if (g.indexOf(t) === -1) return;
      g.forEach(function (w) {
        if (out.indexOf(w) === -1) out.push(w);
      });
    });
    return out;
  }

  // つながった言葉（中国出張）を2つに分ける候補。カタカナ語と英数字の語の途中では切らない
  function splitsOf(t) {
    var out = [];
    for (var i = 2; i <= t.length - 2; i++) {
      var pair = t.charAt(i - 1) + t.charAt(i);
      if (/^[ァ-ヶー]{2}$/.test(pair) || /^[a-z0-9]{2}$/.test(pair) || /^[ぁ-ん]/.test(t.charAt(i))) continue;
      out.push([t.slice(0, i), t.slice(i)]);
    }
    return out;
  }

  // 記事のどこにあるかで点を付ける（題名の前半がいちばん高い）。なければ 0
  function wordScore(it, w) {
    var card = it.main.indexOf(w) !== -1 ? 12 : it.sub.indexOf(w) !== -1 ? 8 : it.text.indexOf(w) !== -1 ? 5 : 0;
    var n = 0; // その言葉がある章の数
    var top = 0;
    if (it.deep) {
      it.deep.secs.forEach(function (s) {
        if (s.text.indexOf(w) === -1) return;
        n++;
        var inHead = s.heads.some(function (h) {
          return h.text.indexOf(w) !== -1;
        });
        top = Math.max(top, s.titleText.indexOf(w) !== -1 ? 4 : inHead ? 3 : 1.5);
      });
      if (!n && it.deep.text.indexOf(w) !== -1) top = 2; // 要点まとめだけにある
    }
    top = Math.max(top, card);
    return top ? top + Math.min(n, 5) * 0.3 : 0;
  }

  // 言い換えと、分けた言葉まで含めた点と、当たった言葉
  function looseScore(it, t) {
    var best = { score: 0, words: [] };
    function tryWord(x) {
      var top = { score: 0, words: [] };
      wordsFor(x).forEach(function (w, i) {
        var v = wordScore(it, w) * (i ? 0.6 : 1);
        if (v > top.score) top = { score: v, words: [w] };
      });
      return top;
    }
    best = tryWord(t);
    if (best.score) return best;
    splitsOf(t).forEach(function (p) {
      var a = tryWord(p[0]);
      var b = a.score ? tryWord(p[1]) : a;
      if (!a.score || !b.score) return;
      var v = Math.min(a.score, b.score) + Math.max(a.score, b.score) * 0.3;
      if (v > best.score) best = { score: v, words: a.words.concat(b.words) };
    });
    return best;
  }

  var ENOUGH = 5; // 1語で探して、ぴったりの記事がこの数以上あれば、言い換えは探さない
  var NEAR_MAX = 6; // ぴったりの記事がないときに出す、近い記事の数

  // 検索の本体。返すもの: 記事ごとの点（by[slug]）と当たった言葉（words[slug]）、探し方（mode）
  //   "all"  … 打った言葉がすべてある記事
  //   "loose"… 助詞で分けた言葉・言い換えが、すべてある記事も足した
  //   "near" … すべてある記事がないので、言葉の一部がある記事を近い順に
  function searchItems(items, terms) {
    var res = { mode: "all", by: {}, words: {}, count: 0 };
    if (!terms.length) return res;
    items.forEach(function (it) {
      var sum = 0;
      var ok = terms.every(function (t) {
        var v = wordScore(it, t);
        sum += v;
        return v > 0;
      });
      if (!ok) return;
      res.by[it.slug] = sum / terms.length;
      res.words[it.slug] = terms;
      res.count++;
    });
    if (terms.length < 2 && res.count >= ENOUGH) return res;
    var parts = looseTerms(terms);
    var rows = items.map(function (it) {
      return { it: it, hits: parts.map(function (t) { return looseScore(it, t); }) };
    });
    var added = 0;
    rows.forEach(function (row) {
      if (!row.hits.every(function (h) { return h.score > 0; })) return;
      var known = res.by.hasOwnProperty(row.it.slug);
      add(row, 0);
      if (!known) added++;
    });
    if (added) res.mode = "loose";
    if (res.count || parts.length < 2) return res;
    // 近い記事: めずらしい言葉に当たった記事ほど上に
    var weight = parts.map(function (t, i) {
      var df = rows.filter(function (row) { return row.hits[i].score > 0; }).length;
      return df ? Math.log(1 + items.length / df) : 0;
    });
    rows.map(function (row) {
      var v = row.hits.reduce(function (m, h, i) { return m + h.score * weight[i]; }, 0);
      return { row: row, v: v };
    }).filter(function (x) { return x.v > 0; })
      .sort(function (a, b) { return b.v - a.v; })
      .slice(0, NEAR_MAX)
      .forEach(function (x) { add(x.row, x.v); });
    if (res.count) res.mode = "near";
    return res;

    function add(row, v) {
      var words = [];
      var sum = 0;
      row.hits.forEach(function (h) {
        sum += h.score;
        words = words.concat(h.words);
      });
      v = v || sum / row.hits.length;
      if (!res.by.hasOwnProperty(row.it.slug)) {
        res.count++;
        res.words[row.it.slug] = words;
      }
      res.by[row.it.slug] = Math.max(v, res.by[row.it.slug] || 0);
    }
  }

  var PER_CATEGORY = 4; // カテゴリごとに最初に見せる件数（これより2件以上多いときだけ、残りをたたむ）
  var FLAT_PAGE = 24; // 「新しい順」で最初に見せる件数（「さらに表示」でこの数ずつ増やす）
  // まとめる前のカテゴリ名（共有・ブックマークされた ?cat= のURLを、いまのカテゴリで開くため）
  var OLD_CATEGORY = {
    "お金・投資": "お金・税金",
    "税金・お金の手続き": "お金・税金",
    "資格試験": "資格・語学・学び直し",
    "英語学習": "資格・語学・学び直し",
    "クルマ": "住まい・車・買い物",
    "BIM・建設ソフト": "プラント・工場設備",
    "おでかけ・見学": "おでかけ・旅行",
    "旅行・きっぷ": "おでかけ・旅行",
    // 2026年11月の整理
    "年代別にやっておくこと": "年代・人生の節目",
    "仕事の基礎知識": "仕事・キャリア",
    "学び直し・キャリア": "仕事・キャリア",
    "プラント": "プラント・工場設備",
    // 2026年12月の整理（名前を変えたカテゴリ）
    "資格・語学": "資格・語学・学び直し",
    "仕事・学習の道具": "パソコン・ネット・AI"
  };

  function setupIndex(box) {
    Array.prototype.forEach.call(document.querySelectorAll(".article-card-date time[datetime]"), addAgo);
    splitTitles(document);

    var input = box.querySelector("#article-search");
    var chipsWrap = box.querySelector(".category-chips");
    var count = box.querySelector(".article-count");
    var empty = document.querySelector(".search-empty");

    var groups = readGroups(document).map(function (g) {
      g.items = g.lis.map(function (li) {
        var titleEl = li.querySelector(".article-card-title");
        var subEl = titleEl ? titleEl.querySelector(".article-card-sub") : null;
        var whole = normalize(titleEl ? titleEl.textContent : "");
        var sub = normalize(subEl ? subEl.textContent : "");
        return {
          li: li,
          group: g,
          slug: slugOf(li),
          main: sub ? whole.slice(0, whole.length - sub.length) : whole, // 題名の前半
          sub: sub, // 題名の後半
          seq: parseInt(li.getAttribute("data-seq"), 10) || 0,
          isNew: false, // 前回の訪問より後に追加された記事か
          text: normalize(li.textContent + " " + g.heading.textContent),
          deep: null, // 記事の中の見出し・要点（検索用データを読んだあとに入る）
          hits: null, // 一致した章へのリンク（検索中だけ、カードの下に出す）
          hitsKey: ""
        };
      });
      g.expanded = false;
      g.moreBtn = null;
      // カテゴリの見出しに件数を添える
      g.heading.appendChild(el("span", { class: "group-count" }, g.items.length + "件"));
      // 件数が多いカテゴリには「残りN件を表示」ボタンを足す
      if (g.items.length > PER_CATEGORY + 1) {
        var wrap = el("p", { class: "more-row" });
        var btn = el("button", { type: "button", class: "more-btn" }, "「" + g.name + "」の残り" + (g.items.length - PER_CATEGORY) + "件を表示");
        btn.addEventListener("click", function () {
          g.expanded = true;
          render();
          var next = g.items[PER_CATEGORY].li.querySelector("a");
          if (next) next.focus();
        });
        wrap.appendChild(btn);
        g.list.insertAdjacentElement("afterend", wrap);
        g.moreBtn = wrap;
      }
      return g;
    });

    // メニュー（カテゴリの件数・おまかせ）にも、ここで読んだ内容を渡す
    // （並び順を変えるとカードが別の一覧へ移るので、あとから画面を読み直すと件数が 0 になる）
    indexPromise = Promise.resolve({ groups: groups, doc: document });

    // すべての記事（一覧に書いてある順）と、新しい順・古い順に並べたもの
    var allItems = [];
    groups.forEach(function (g) {
      allItems = allItems.concat(g.items);
    });
    var allLis = allItems.map(function (it) {
      return it.li;
    });
    var byNewest = newestFirst(allLis).map(function (li) {
      return allItems[allLis.indexOf(li)];
    });
    var byOldest = byNewest.slice().reverse();
    var total = allItems.length;

    // この端末の記録: 保存した記事・お気に入り・読んだ記事・前回の訪問より後に追加された記事
    var saved = savedList();
    var favs = favList();
    var readRec = readMap();
    var maxSeq = allItems.reduce(function (m, it) {
      return Math.max(m, it.seq);
    }, 0);
    // [前回までに見た通し番号, いま見ている通し番号, 区切りを進めた時刻]。
    // 前の訪問から時間があいていたら区切りを進めるので、同じ訪問のあいだは「新着」の印が残る
    var seen = loadJson(KEY_SEEN, null);
    if (!Array.isArray(seen) || seen.length !== 3) seen = [maxSeq, maxSeq, Date.now()];
    else if (Date.now() - seen[2] > SEEN_HOURS * 3600000) seen = [seen[1], maxSeq, Date.now()];
    else seen[1] = maxSeq;
    save(KEY_SEEN, JSON.stringify(seen));
    var newCount = 0;
    allItems.forEach(function (it) {
      it.isNew = seen[0] > 0 && it.seq > seen[0];
      if (it.isNew) newCount++;
    });

    // 「カテゴリ別の記事一覧」の見出し（並び順が「新しい順」のときは書き換える）
    var major = document.getElementById("categories");
    var majorTitle = major ? major.querySelector("h2") : null;
    var majorTitleText = majorTitle ? majorTitle.textContent : "";
    var catNote = document.querySelector(".categories-note");

    // URL（?q=…&cat=…&sort=new または old）から状態を読む
    function readUrl() {
      var p;
      try {
        p = new URLSearchParams(location.search);
      } catch (e) {
        return { q: "", cat: "", view: "" };
      }
      var cat = p.get("cat") || "";
      if (OLD_CATEGORY.hasOwnProperty(cat)) cat = OLD_CATEGORY[cat];
      var known = groups.some(function (g) {
        return g.name === cat;
      });
      var sort = p.get("sort");
      var list = p.get("list");
      return { q: p.get("q") || "", cat: known ? cat : "", view: major && (sort === "new" || sort === "old") ? sort : "", list: list === "saved" || list === "fav" ? list : "" };
    }

    function writeUrl(q, cat, sort, list) {
      if (!window.history || !history.replaceState || !/^https?:$/.test(location.protocol)) return;
      var p = [];
      if (q) p.push("q=" + encodeURIComponent(q));
      if (cat) p.push("cat=" + encodeURIComponent(cat));
      if (sort) p.push("sort=" + encodeURIComponent(sort));
      if (list) p.push("list=" + list);
      var url = location.pathname + (p.length ? "?" + p.join("&") : "") + location.hash;
      if (url !== location.pathname + location.search + location.hash) history.replaceState(null, "", url);
    }

    var state = readUrl();
    var active = state.cat;
    var view = state.view; // "" = カテゴリ別、"new" = 新しい順、"old" = 古い順
    var flatLimit = FLAT_PAGE;
    var listMode = state.list || ""; // 「お気に入り」（"fav"）・「保存した記事」（"saved"）だけを出しているか
    var chipList = []; // カテゴリのボタン（件数を書き換えるため）
    input.value = state.q;

    // カテゴリの見出しがない並び（新しい順・古い順）で見せるカテゴリ名
    allItems.forEach(function (it) {
      addCatLabel(it.li, it.group.name);
    });
    // この端末の記録からの印（GitHub と揃えていて、ほかの端末の記録が届いたときも描き直す）
    function paintFlags() {
      readRec = readMap();
      favs = favList();
      allItems.forEach(function (it) {
        addFlags(it.li, it.slug, saved, readRec, it.isNew, favs);
      });
    }
    paintFlags();

    // 並び順の切り替え（カテゴリ別／新しい順／古い順）と、新しい順・古い順のときに使う一覧
    var switchWrap = el("div", { class: "view-switch", role: "group", "aria-label": "並び順" });
    switchWrap.appendChild(el("span", { class: "view-switch-label", "aria-hidden": "true" }, "並び順"));
    [["", "カテゴリ別"], ["new", "新しい順"], ["old", "古い順"]].forEach(function (v) {
      var b = el("button", { type: "button", class: "view-btn", "data-view": v[0], "aria-pressed": v[0] === view ? "true" : "false" }, v[1]);
      b.addEventListener("click", function () {
        setView(v[0]);
      });
      switchWrap.appendChild(b);
    });
    var flatList = el("ul", { class: "article-list flat-list", hidden: "" });
    var flatMore = el("p", { class: "more-row", hidden: "" });
    var flatMoreBtn = el("button", { type: "button", class: "more-btn" });
    flatMoreBtn.addEventListener("click", function () {
      var first = flatOrder()[flatLimit];
      flatLimit += FLAT_PAGE;
      render();
      var next = first ? first.li.querySelector("a") : null;
      if (next) next.focus();
    });
    flatMore.appendChild(flatMoreBtn);
    if (major) {
      major.insertAdjacentElement("afterend", switchWrap);
      switchWrap.insertAdjacentElement("afterend", flatList);
      flatList.insertAdjacentElement("afterend", flatMore);
    }

    var firstViewBtn = switchWrap.querySelector(".view-btn");

    // 新しい順・古い順のときの並び（カテゴリ別のときは使わない）
    function flatOrder() {
      return view === "old" ? byOldest : byNewest;
    }

    // 記事カードを、並び順に合った場所へ移す（新しい順・古い順・検索中: ひとつの一覧へ。カテゴリ別: 元のカテゴリへ、元の順で）
    var relevance = false; // 検索結果を、関連の高い順で出しているか
    var order = allItems; // ひとつの一覧で出すときの並び
    var placed = "groups"; // いま並んでいる形（同じなら動かさない）
    function placeItems(searching) {
      relevance = !!major && !view && searching;
      if (view || relevance) {
        order = relevance ? byRelevance() : flatOrder();
        var key = order.map(function (it) {
          return it.seq;
        }).join(",");
        if (placed === key) return;
        placed = key;
        order.forEach(function (it) {
          flatList.appendChild(it.li);
        });
      } else {
        if (placed === "groups") return;
        placed = "groups";
        allItems.forEach(function (it) {
          it.group.list.appendChild(it.li);
        });
      }
    }

    // 検索用データ（記事の中の見出し・要点）。検索欄を使うときに一度だけ読む。
    // 読めないときは、これまでどおりカードの題名・説明だけで探す
    var deepState = ""; // "" → "loading" → "ready"（読めなければ "failed"）
    function loadDeep() {
      if (deepState || !window.fetch || !/^https?:$/.test(location.protocol)) return;
      deepState = "loading";
      fetch("assets/search-index.json")
        .then(function (res) {
          return res.ok ? res.json() : Promise.reject(new Error("検索用データを読めない"));
        })
        .then(function (data) {
          allItems.forEach(function (it) {
            var d = data[it.slug];
            if (!d) return;
            var secs = (d.s || []).map(function (s) {
              var heads = s[2] || [];
              return {
                id: s[0],
                title: s[1],
                titleText: normalize(s[1]),
                heads: heads.map(function (h) {
                  return { label: h, text: normalize(h) };
                }),
                text: normalize(s[1] + " " + heads.join(" ") + " " + (s[3] || ""))
              };
            });
            var texts = secs.map(function (s) {
              return s.text;
            });
            it.deep = { secs: secs, text: normalize(d.p || "") + " " + texts.join(" ") };
          });
          deepState = "ready";
          render();
        })
        .catch(function () {
          deepState = "failed";
        });
    }

    // いまの検索語で探した結果（render のたびに作り直す）
    var found = searchItems([], []);

    function runSearch(terms) {
      found = searchItems(allItems.filter(inList), terms);
      return found;
    }

    // お気に入り・保存した記事だけを見ているときの絞り込み
    function inList(it) {
      if (listMode === "saved") return saved.indexOf(it.slug) !== -1;
      if (listMode === "fav") return favs.indexOf(it.slug) !== -1;
      return true;
    }

    // カテゴリの絞り込みと、検索の結果に合うか
    function matches(it, terms) {
      if (active && it.group.name !== active) return false;
      return matchesAnyCategory(it, terms);
    }

    // カテゴリを問わずに当たるか（カテゴリのボタンの件数に使う）
    function matchesAnyCategory(it, terms) {
      if (!inList(it)) return false;
      return !terms.length || found.by.hasOwnProperty(it.slug);
    }

    // 並び順を選んでいないときの検索結果は、関連の高い順（同じ点なら新しい順）に1つの一覧で出す
    function byRelevance() {
      return byNewest.slice().sort(function (a, b) {
        return (found.by[b.slug] || 0) - (found.by[a.slug] || 0) || byNewest.indexOf(a) - byNewest.indexOf(b);
      });
    }

    // 検索語を、移動先の記事の中で目立たせる指定（URL の「:~:text=」。対応しているブラウザだけ）。
    // 記事の中にその語が見つからないときは、章の先頭へ移るだけになる
    function textDirective(terms) {
      if (!document.fragmentDirective) return "";
      return ":~:" + terms
        .map(function (t) {
          return "text=" + encodeURIComponent(t).replace(/-/g, "%2D");
        })
        .join("&");
    }

    // 検索語に一致した章へのリンクを、カードの下に3件まで出す（移動先は章の先頭）
    function updateHits(it, terms) {
      var found = [];
      terms = terms.filter(function (t, i) {
        return terms.indexOf(t) === i;
      });
      if (terms.length && it.deep) {
        it.deep.secs.forEach(function (s, order) {
          var n = terms.filter(function (t) {
            return s.text.indexOf(t) !== -1;
          }).length;
          if (n) found.push({ s: s, n: n, order: order });
        });
        // いちばん多くの語に一致した章だけを、記事の中の順に3件まで出す
        // （2語で探したとき、片方の語しかない章を並べないように）
        var best = found.reduce(function (m, f) {
          return Math.max(m, f.n);
        }, 0);
        found = found
          .filter(function (f) {
            return f.n === best;
          })
          .slice(0, 3);
      }
      var ids = found.map(function (f) {
        return f.s.id;
      });
      var key = found.length ? terms.join(" ") + "|" + ids.join(",") : "";
      if (it.hitsKey === key) return;
      it.hitsKey = key;
      if (it.hits) {
        it.hits.remove();
        it.hits = null;
      }
      it.li.classList.toggle("has-hits", found.length > 0);
      if (!found.length) return;
      var p = el("p", { class: "card-hits" });
      p.appendChild(el("span", { class: "card-hits-label" }, "記事の中"));
      found.forEach(function (f) {
        // 章の見出しに語がなく、小見出しにあるときは、小見出しを出す
        var label = f.s.title;
        var inTitle = terms.some(function (t) {
          return f.s.titleText.indexOf(t) !== -1;
        });
        if (!inTitle) {
          f.s.heads.some(function (h) {
            var hit = terms.some(function (t) {
              return h.text.indexOf(t) !== -1;
            });
            if (hit) label = h.label;
            return hit;
          });
        }
        p.appendChild(el("a", { href: "articles/" + it.slug + ".html#" + f.s.id + textDirective(terms) }, label));
      });
      it.li.appendChild(p);
      it.hits = p;
    }

    function render() {
      var terms = searchTerms(input.value);
      var filtering = terms.length > 0 || !!active || !!listMode;
      runSearch(terms);
      placeItems(terms.length > 0);
      var flat = view === "new" || view === "old" || relevance;
      var shown = 0;
      var groupsShown = 0;
      flatList.hidden = !flat;
      if (flat) {
        order.forEach(function (it) {
          var hit = matches(it, terms);
          // 絞り込んでいないときは、最初の24件だけ出す（「さらに表示」で増やす）
          it.li.hidden = !hit || (!filtering && shown >= flatLimit);
          updateHits(it, hit && terms.length ? found.words[it.slug] || terms : []);
          if (hit) shown++;
        });
        groups.forEach(function (g) {
          g.parts.forEach(function (p) {
            p.hidden = true;
          });
          if (g.moreBtn) g.moreBtn.hidden = true;
        });
        var rest = filtering ? 0 : total - flatLimit;
        flatMore.hidden = rest <= 0;
        if (rest > 0) flatMoreBtn.textContent = "さらに表示（残り" + rest + "件）";
      } else {
        flatMore.hidden = true;
        groups.forEach(function (g) {
          var visible = 0;
          g.items.forEach(function (it, i) {
            var hit = matches(it, terms);
            // 絞り込んでいないときは、多いカテゴリの5件目以降をたたむ
            var folded = !filtering && !g.expanded && !!g.moreBtn && i >= PER_CATEGORY;
            it.li.hidden = !hit || folded;
            updateHits(it, []);
            if (hit) visible++;
          });
          g.parts.forEach(function (p) {
            p.hidden = visible === 0;
          });
          if (g.moreBtn) g.moreBtn.hidden = filtering || g.expanded || visible === 0;
          shown += visible;
          if (visible) groupsShown++;
        });
      }
      if (majorTitle) majorTitle.textContent = relevance ? "検索結果（関連の高い順）" : flat ? (view === "old" ? "記事一覧（古い順）" : "記事一覧（新しい順）") : majorTitleText;
      // 見出しの横の件数は、絞り込み中は「いま並んでいる数」にする
      if (catNote) {
        if (!filtering) catNote.textContent = flat ? "全" + total + "件" : groups.length + "カテゴリ・全" + total + "件";
        else catNote.textContent = flat ? shown + "件を表示" : groupsShown + "カテゴリ・" + shown + "件を表示";
      }
      // 検索語があるとき（またはお気に入り・保存した記事だけのとき）は、カテゴリのボタンの件数を「当たった件数」にし、0件のボタンは薄くする
      var countHits = terms.length > 0 || !!listMode;
      var perGroup = {};
      var hitTotal = 0;
      if (countHits) {
        allItems.forEach(function (it) {
          if (!matchesAnyCategory(it, terms)) return;
          perGroup[it.group.name] = (perGroup[it.group.name] || 0) + 1;
          hitTotal++;
        });
      }
      chipList.forEach(function (c) {
        var n = !countHits ? c.total : c.value ? perGroup[c.value] || 0 : hitTotal;
        c.count.textContent = String(n);
        c.btn.classList.toggle("is-empty", countHits && n === 0);
      });
      if (firstViewBtn) firstViewBtn.textContent = terms.length ? "関連の高い順" : "カテゴリ別";
      var how = !terms.length || !shown ? "" : found.mode === "near" ? "ぴったり合う記事がないので、近い記事を" : found.mode === "loose" ? "言い換えも含めて" : "";
      var deepNote = terms.length && deepState === "ready" ? "。記事の中の見出し・要点も検索" : "";
      if (listMode && !terms.length && !active) count.textContent = (listMode === "fav" ? "お気に入り " : "保存した記事 ") + shown + "件（全" + total + "件）";
      else count.textContent = filtering ? how + shown + "件見つかりました（全" + total + "件" + deepNote + "）" : "全" + total + "件の記事";
      if (empty) {
        var listEmpty = "";
        if (listMode === "fav" && !favs.length) listEmpty = "お気に入りはまだありません。記事の題名の下にある「☆ お気に入り」を押すと、ここに並びます。";
        if (listMode === "saved" && !saved.length) listEmpty = "保存した記事はまだありません。記事の題名の下にある「あとで読む」を押すと、ここに並びます。";
        empty.textContent = listEmpty || emptyText;
        empty.hidden = shown !== 0;
      }
      // お気に入り・保存した記事のボタン（1件もなく、絞り込んでもいないときは出さない）
      favBtn.hidden = !favs.length && listMode !== "fav";
      favBtn.setAttribute("aria-pressed", listMode === "fav" ? "true" : "false");
      favCount.textContent = String(favs.length);
      savedBtn.hidden = !saved.length && listMode !== "saved";
      savedBtn.setAttribute("aria-pressed", listMode === "saved" ? "true" : "false");
      // 前回の訪問より後に追加された記事の案内（絞り込み中と、新しい順のときは出さない）
      newNote.hidden = !newCount || filtering || view === "new";
      writeUrl(input.value.trim(), active, view, listMode);
    }

    function setView(value) {
      if (!major) return;
      view = value;
      flatLimit = FLAT_PAGE;
      placed = "";
      Array.prototype.forEach.call(switchWrap.querySelectorAll(".view-btn"), function (b) {
        b.setAttribute("aria-pressed", b.getAttribute("data-view") === value ? "true" : "false");
      });
      render();
    }

    function setCategory(value) {
      active = value;
      Array.prototype.forEach.call(chipsWrap.querySelectorAll(".chip"), function (c) {
        c.setAttribute("aria-pressed", c.getAttribute("data-value") === value ? "true" : "false");
      });
      render();
    }

    // 一覧の先頭が画面の下のほうにあるとき（スマホなど）は、一覧の見出しまで画面を送る
    function revealList() {
      var target = major || document.querySelector(".article-list");
      if (!target) return;
      if (target.getBoundingClientRect().top < window.innerHeight * 0.55) return;
      target.scrollIntoView({ block: "start", behavior: reduceMotion ? "auto" : "smooth" });
    }

    function chip(label, value, n) {
      var b = el("button", { type: "button", class: "chip", "data-value": value, "aria-pressed": value === active ? "true" : "false" }, label);
      var c = el("span", { class: "chip-count" }, String(n));
      b.appendChild(c);
      b.addEventListener("click", function () {
        setCategory(value);
        revealList();
      });
      chipsWrap.appendChild(b);
      return { btn: b, count: c, value: value, total: n };
    }

    chipList.push(chip("すべて", "", total));
    groups.forEach(function (g) {
      chipList.push(chip(g.name, g.name, g.items.length));
    });

    // 件数の行: 左に件数と「前回から N件追加」、右に「保存した記事」「どれか1本開く」
    var emptyText = empty ? empty.textContent : "";
    var foot = el("div", { class: "search-foot" });
    count.parentNode.insertBefore(foot, count);
    var footMain = el("div", { class: "search-foot-main" });
    footMain.appendChild(count);
    var newNote = el("button", { type: "button", class: "new-note", hidden: "" }, "前回から" + newCount + "件追加（新しい順で見る）");
    newNote.addEventListener("click", function () {
      setView("new");
      if (major) major.scrollIntoView({ block: "start", behavior: reduceMotion ? "auto" : "smooth" });
    });
    footMain.appendChild(newNote);
    foot.appendChild(footMain);
    var actions = el("div", { class: "search-actions" });
    foot.appendChild(actions);
    var favBtn = el("button", { type: "button", class: "random-btn saved-btn", "aria-pressed": "false", hidden: "" }, "★お気に入り");
    var favCount = el("span", { class: "chip-count" }, String(favs.length));
    favBtn.appendChild(favCount);
    favBtn.addEventListener("click", function () {
      listMode = listMode === "fav" ? "" : "fav";
      render();
    });
    actions.appendChild(favBtn);
    var savedBtn = el("button", { type: "button", class: "random-btn saved-btn", "aria-pressed": "false", hidden: "" }, "保存した記事");
    savedBtn.appendChild(el("span", { class: "chip-count" }, String(saved.length)));
    savedBtn.addEventListener("click", function () {
      listMode = listMode === "saved" ? "" : "saved";
      render();
    });
    actions.appendChild(savedBtn);
    var randomBtn = el("button", { type: "button", class: "random-btn" }, "どれか1本開く");
    randomBtn.addEventListener("click", function () {
      var terms = searchTerms(input.value);
      runSearch(terms);
      var pool = allItems.filter(function (it) {
        return matches(it, terms);
      });
      if (!pool.length) pool = allItems;
      var a = pool.length ? pool[Math.floor(Math.random() * pool.length)].li.querySelector("a.article-card") : null;
      if (a) location.href = a.href;
    });
    actions.appendChild(randomBtn);

    // 読みかけの記事（いちばん最近のもの）への近道。最後にいた章へ移る
    var resumeLine = null;
    function showResumeLine() {
      if (resumeLine) resumeLine.remove();
      resumeLine = null;
      var resume = null;
      allItems.forEach(function (it) {
        var rec = readRec[it.slug];
        if (readState(rec) !== "part" || (rec[3] || 0) < READ_PART) return;
        if (!resume || (rec[0] || 0) > (resume.rec[0] || 0)) resume = { it: it, rec: rec };
      });
      if (!resume) return;
      var titleEl = resume.it.li.querySelector(".article-card-title");
      var titleCopy = titleEl ? titleEl.cloneNode(true) : null;
      if (!titleCopy) return;
      Array.prototype.forEach.call(titleCopy.querySelectorAll(".article-card-sub"), function (n) {
        n.remove();
      });
      resumeLine = el("p", { class: "resume-line" });
      resumeLine.appendChild(el("span", { class: "card-flag is-part" }, "読みかけ"));
      resumeLine.appendChild(el("a", { href: "articles/" + resume.it.slug + ".html" + (resume.rec[2] ? "#" + resume.rec[2] : "") }, titleCopy.textContent.trim()));
      resumeLine.appendChild(el("span", { class: "resume-note" }, "（" + resume.rec[3] + "%まで）"));
      // 「揃えられていません」の案内より前に置く
      box.insertBefore(resumeLine, syncAlert && syncAlert.parentNode === box ? syncAlert : null);
    }

    // GitHub と揃えている人で、鍵の期限切れなど、手で直す必要があるとき
    var syncAlert = null;
    function showSyncAlert() {
      if (syncAlert) syncAlert.remove();
      syncAlert = null;
      if (!syncNeedsAction()) return;
      syncAlert = el("p", { class: "sync-alert" });
      syncAlert.appendChild(document.createTextNode("ほかの端末と揃えられていません。"));
      var fix = el("button", { type: "button", class: "random-btn" }, "メニューで確かめる");
      fix.addEventListener("click", function (e) {
        // メニューの外を押したら閉じる処理に、この押下が届かないようにする
        e.stopPropagation();
        if (openSyncSetup) openSyncSetup();
      });
      syncAlert.appendChild(fix);
      box.appendChild(syncAlert);
    }
    showResumeLine();
    showSyncAlert();
    syncReadHooks.push(function () {
      var before = favs.join(",");
      paintFlags();
      showResumeLine();
      // ほかの端末でお気に入りが増減したら、ボタンの件数と「お気に入り」の一覧も直す
      if (favs.join(",") !== before) render();
    });
    syncStatusHooks.push(showSyncAlert);

    input.addEventListener("input", render);
    // Enter（スマホのキーボードの「検索」）で、キーボードを閉じて結果の先頭まで画面を送る
    input.addEventListener("keydown", function (e) {
      if (e.key !== "Enter" || e.isComposing) return;
      e.preventDefault();
      if (!input.value.trim()) return;
      input.blur();
      revealList();
    });
    // 検索用データは、検索欄に入ったとき（または打ち始めたとき）に読む
    input.addEventListener("focus", loadDeep);
    input.addEventListener("input", loadDeep);

    // 「/」キーで検索欄へ（入力中は除く）
    document.addEventListener("keydown", function (e) {
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return;
      var t = e.target;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      e.preventDefault();
      input.focus();
    });

    box.hidden = false;
    render();
    // 検索語つきで開いたとき（メニューや 404 の検索から）は、すぐに記事の中まで探す
    if (state.q) loadDeep();

    // メニューから、その場で検索・絞り込みをするための窓口
    function showResults() {
      box.scrollIntoView({ block: "start", behavior: reduceMotion ? "auto" : "smooth" });
    }
    indexApi = {
      search: function (text) {
        listMode = "";
        input.value = text || "";
        if (input.value) loadDeep();
        setCategory("");
        showResults();
      },
      category: function (name) {
        input.value = "";
        listMode = "";
        setCategory(name);
        showResults();
      },
      saved: function () {
        input.value = "";
        listMode = "saved";
        setCategory("");
        showResults();
      },
      fav: function () {
        input.value = "";
        listMode = "fav";
        setCategory("");
        showResults();
      }
    };

    // カテゴリを指定して開いたとき（記事のパンくずなどから）は、一覧の先頭が見える位置へ
    if (active && !location.hash) {
      box.scrollIntoView({ block: "start" });
    }
  }

  ready(function () {
    setupMenu();
    var article = document.querySelector("main article");
    if (article) setupArticle(article);
    var box = document.querySelector(".article-search-box");
    if (box) setupIndex(box);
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
