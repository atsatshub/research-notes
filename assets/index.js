/*
  トップページ用スクリプト（ライブラリなし。assets/site.js のあとに読み込む）
  1. 記事の検索: 空白か助詞で区切った言葉を、すべて含む記事を出す。言い換え（SYNONYMS）でも当て、関連の高い順に並べる。
     ぴったりの記事がないときは、近い記事を出す。
     カードの題名・説明に加えて、記事の中の見出し・要点まで探す
     （assets/search-index.json を、検索欄を使うときに読む。一致した章へのリンクをカードの下に出す）
  2. カテゴリの絞り込み、並び順（カテゴリ別・新しい順・古い順）、カテゴリごとの「残りを表示」
  3. この端末の記録（assets/site.js が残すもの）: カードの印、「お気に入り」「保存した記事」の一覧、
     読みかけの記事への近道、前回の訪問より後に追加された記事の案内
  4. 「どれか1本開く」

  検索語・カテゴリ・並び順・一覧は URL（?q=…&cat=…&sort=new または old&list=fav または saved）に残すので、
  共有や「戻る」で同じ状態に戻れる。
*/
(function () {
  "use strict";

  var RN = window.RN; // assets/site.js の共通の道具
  if (!RN) return;
  var el = RN.el;
  var all = RN.all;

  // ==================== 検索 ====================

  function normalize(s) {
    return (s || "")
      .replace(/[Ａ-Ｚａ-ｚ０-９]/g, function (c) {
        return String.fromCharCode(c.charCodeAt(0) - 0xfee0);
      })
      .toLowerCase()
      .replace(/\s+/g, "");
  }

  function unique(list) {
    return list.filter(function (x, i) {
      return list.indexOf(x) === i;
    });
  }

  // 検索語を空白（全角を含む）で区切る。すべての語を含む記事だけを出す
  function searchTerms(value) {
    return (value || "")
      .split(/[\s　]+/)
      .map(normalize)
      .filter(Boolean);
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
      out = out.concat(t.split(" "), extra);
    });
    out = unique(out.filter(Boolean));
    return out.length ? out : terms;
  }

  // その言葉と、言い換え。先頭がその言葉そのもの
  function wordsFor(t) {
    return SYNONYMS.reduce(
      function (out, group) {
        return group.indexOf(t) === -1 ? out : unique(out.concat(group));
      },
      [t]
    );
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

  // その言葉か、言い換えの中で、いちばん高い点と当たった言葉
  function bestWord(it, t) {
    var best = { score: 0, words: [] };
    wordsFor(t).forEach(function (w, i) {
      var v = wordScore(it, w) * (i ? 0.6 : 1);
      if (v > best.score) best = { score: v, words: [w] };
    });
    return best;
  }

  // 言い換えと、分けた言葉まで含めた点と、当たった言葉
  function looseScore(it, t) {
    var best = bestWord(it, t);
    if (best.score) return best;
    splitsOf(t).forEach(function (p) {
      var a = bestWord(it, p[0]);
      if (!a.score) return;
      var b = bestWord(it, p[1]);
      if (!b.score) return;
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

    // 1. 打った言葉がすべてある記事
    items.forEach(function (it) {
      var sum = 0;
      var ok = terms.every(function (t) {
        var v = wordScore(it, t);
        sum += v;
        return v > 0;
      });
      if (ok) add(it, sum / terms.length, terms);
    });
    if (terms.length < 2 && res.count >= ENOUGH) return res;

    // 2. 分けた言葉・言い換えが、すべてある記事
    var parts = looseTerms(terms);
    var rows = items.map(function (it) {
      var hits = parts.map(function (t) {
        return looseScore(it, t);
      });
      var words = hits.reduce(function (list, h) {
        return list.concat(h.words);
      }, []);
      return { it: it, hits: hits, words: words };
    });
    var exact = res.count;
    rows.forEach(function (row) {
      var sum = 0;
      var ok = row.hits.every(function (h) {
        sum += h.score;
        return h.score > 0;
      });
      if (ok) add(row.it, sum / row.hits.length, row.words);
    });
    if (res.count > exact) res.mode = "loose";
    if (res.count || parts.length < 2) return res;

    // 3. 近い記事: めずらしい言葉に当たった記事ほど上に
    var weight = parts.map(function (t, i) {
      var df = rows.filter(function (row) {
        return row.hits[i].score > 0;
      }).length;
      return df ? Math.log(1 + items.length / df) : 0;
    });
    rows.forEach(function (row) {
      row.near = row.hits.reduce(function (m, h, i) {
        return m + h.score * weight[i];
      }, 0);
    });
    rows
      .filter(function (row) {
        return row.near > 0;
      })
      .sort(function (a, b) {
        return b.near - a.near;
      })
      .slice(0, NEAR_MAX)
      .forEach(function (row) {
        add(row.it, row.near, row.words);
      });
    if (res.count) res.mode = "near";
    return res;

    // 結果に足す（もう入っている記事は、点が高いほうを残し、当たった言葉は変えない）
    function add(it, score, words) {
      if (!res.by.hasOwnProperty(it.slug)) {
        res.count++;
        res.words[it.slug] = words;
      }
      res.by[it.slug] = Math.max(score, res.by[it.slug] || 0);
    }
  }

  // ==================== 一覧の状態 ====================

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

  // 記事
  var groups; // カテゴリごとの { name, heading, list, parts, items, expanded, moreRow }
  var items; // すべての記事（一覧に書いてある順）
  var byNewest; // すべての記事（新しい順）
  var byOldest;
  var newCount; // 前回の訪問より後に追加された記事の数

  // いま選んでいるもの
  var category = ""; // 絞り込んでいるカテゴリ（"" = すべて）
  var view = ""; // 並び順（"" = カテゴリ別、"new" = 新しい順、"old" = 古い順）
  var listMode = ""; // 「お気に入り」（"fav"）・「保存した記事」（"saved"）だけを出しているか
  var flatLimit = FLAT_PAGE; // 新しい順・古い順で、いま見せている件数
  var found = searchItems([], []); // いまの検索語で探した結果

  // この端末の記録
  var saved; // 保存した記事
  var favs; // お気に入り
  var readRec; // 読んだ記事

  // 画面の部品
  var box; // 検索の枠
  var input; // 検索欄
  var countText; // 「全N件の記事」
  var empty; // 「見つかりませんでした」
  var emptyText;
  var major; // 「カテゴリ別の記事一覧」の見出し
  var majorTitle;
  var majorTitleText;
  var majorNote; // 見出しの横の件数
  var chips = []; // カテゴリのボタン
  var viewButtons = [];
  var flatList; // 新しい順・古い順・検索結果に使う一覧
  var flatMore; // 「さらに表示」
  var favBtn;
  var savedBtn;
  var newNote; // 「前回からN件追加」

  function setPressed(btn, on) {
    btn.setAttribute("aria-pressed", on ? "true" : "false");
  }

  // ---------- 記事カードの読み取り ----------
  function readItem(li, group) {
    var titleEl = li.querySelector(".article-card-title");
    var subEl = titleEl ? titleEl.querySelector(".article-card-sub") : null;
    var whole = normalize(titleEl ? titleEl.textContent : "");
    var sub = normalize(subEl ? subEl.textContent : "");
    return {
      li: li,
      group: group,
      slug: RN.slugOf(li),
      main: sub ? whole.slice(0, whole.length - sub.length) : whole, // 題名の前半
      sub: sub, // 題名の後半
      seq: parseInt(li.getAttribute("data-seq"), 10) || 0,
      isNew: false, // 前回の訪問より後に追加された記事か
      text: normalize(li.textContent + " " + group.heading.textContent),
      deep: null, // 記事の中の見出し・要点（検索用データを読んだあとに入る）
      hits: null, // 一致した章へのリンク（検索中だけ、カードの下に出す）
      hitsKey: ""
    };
  }

  function readItems() {
    groups = RN.readGroups(document);
    items = [];
    groups.forEach(function (g) {
      g.items = g.lis.map(function (li) {
        return readItem(li, g);
      });
      items = items.concat(g.items);
    });
    // メニュー（カテゴリの件数・おまかせ）にも、ここで読んだ内容を渡す
    // （並び順を変えるとカードが別の一覧へ移るので、あとから画面を読み直すと件数が 0 になる）
    RN.setIndex(groups);

    var lis = items.map(function (it) {
      return it.li;
    });
    byNewest = RN.newestFirst(lis).map(function (li) {
      return items[lis.indexOf(li)];
    });
    byOldest = byNewest.slice().reverse();
  }

  // 前回の訪問より後に追加された記事に印を付ける
  function markNew() {
    var newest = items.reduce(function (m, it) {
      return Math.max(m, it.seq);
    }, 0);
    var border = RN.lastSeen(newest);
    items.forEach(function (it) {
      it.isNew = border > 0 && it.seq > border;
    });
    newCount = items.filter(function (it) {
      return it.isNew;
    }).length;
  }

  // カードの印（この端末の記録から。GitHub と揃えていて、ほかの端末の記録が届いたときも描き直す）
  function paintFlags() {
    readRec = RN.readMap();
    favs = RN.favList();
    items.forEach(function (it) {
      RN.addFlags(it.li, it.slug, saved, readRec, it.isNew, favs);
    });
  }

  // ---------- URL ----------
  function readUrl() {
    var p;
    try {
      p = new URLSearchParams(location.search);
    } catch (e) {
      return;
    }
    var cat = p.get("cat") || "";
    if (OLD_CATEGORY.hasOwnProperty(cat)) cat = OLD_CATEGORY[cat];
    var known = groups.some(function (g) {
      return g.name === cat;
    });
    var sort = p.get("sort");
    var list = p.get("list");
    input.value = p.get("q") || "";
    category = known ? cat : "";
    view = major && (sort === "new" || sort === "old") ? sort : "";
    listMode = list === "saved" || list === "fav" ? list : "";
  }

  function writeUrl() {
    var p = [
      ["q", input.value.trim()],
      ["cat", category],
      ["sort", view],
      ["list", listMode]
    ]
      .filter(function (x) {
        return x[1];
      })
      .map(function (x) {
        return x[0] + "=" + encodeURIComponent(x[1]);
      });
    var url = location.pathname + (p.length ? "?" + p.join("&") : "") + location.hash;
    if (url !== location.pathname + location.search + location.hash) RN.replaceUrl(url);
  }

  // ---------- 検索用データ ----------
  // 記事の中の見出し・要点。検索欄を使うときに一度だけ読む。
  // 読めないときは、カードの題名・説明だけで探す
  var deepState = ""; // "" → "loading" → "ready"（読めなければ "failed"）
  function loadDeep() {
    if (deepState) return;
    deepState = "loading";
    RN.fetchSite("assets/search-index.json", "json")
      .then(function (data) {
        items.forEach(function (it) {
          if (data[it.slug]) it.deep = readDeep(data[it.slug]);
        });
        deepState = "ready";
        render();
      })
      .catch(function () {
        deepState = "failed";
      });
  }

  // 検索用データの1記事分（{ p: 要点まとめ, s: [[章の id, 見出し, [小見出し], 表の見出しなど], …] }）
  function readDeep(d) {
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
    return { secs: secs, text: normalize(d.p || "") + " " + texts.join(" ") };
  }

  // ==================== 一覧の描き直し ====================

  // お気に入り・保存した記事だけを見ているときの絞り込み
  function inList(it) {
    if (listMode === "saved") return saved.indexOf(it.slug) !== -1;
    if (listMode === "fav") return favs.indexOf(it.slug) !== -1;
    return true;
  }

  // カテゴリを問わずに当たるか（カテゴリのボタンの件数に使う）
  function matchesAnyCategory(it, terms) {
    return inList(it) && (!terms.length || found.by.hasOwnProperty(it.slug));
  }

  // カテゴリの絞り込みと、検索の結果に合うか
  function matches(it, terms) {
    return (!category || it.group.name === category) && matchesAnyCategory(it, terms);
  }

  // 並び順を選んでいないときの検索結果は、関連の高い順（同じ点なら新しい順）に1つの一覧で出す
  function byRelevance() {
    return byNewest.slice().sort(function (a, b) {
      return (found.by[b.slug] || 0) - (found.by[a.slug] || 0) || byNewest.indexOf(a) - byNewest.indexOf(b);
    });
  }

  // 記事カードを、並び順に合った場所へ移す。
  // order があればひとつの一覧へその順で、なければ元のカテゴリへ元の順で
  var placed = "groups"; // いま並んでいる形（同じなら動かさない）
  function placeItems(order) {
    var key = order
      ? order
          .map(function (it) {
            return it.seq;
          })
          .join(",")
      : "groups";
    if (placed === key) return;
    placed = key;
    (order || items).forEach(function (it) {
      (order ? flatList : it.group.list).appendChild(it.li);
    });
  }

  function render() {
    var terms = searchTerms(input.value);
    var searching = terms.length > 0;
    var filtering = searching || !!category || !!listMode;
    found = searchItems(items.filter(inList), terms);

    var relevance = !!major && !view && searching;
    var order = relevance ? byRelevance() : view === "old" ? byOldest : view ? byNewest : null;
    placeItems(order);
    flatList.hidden = !order;
    var shown = order ? showFlat(order, terms, filtering) : showGroups(terms, filtering);

    var title = relevance ? "検索結果（関連の高い順）" : view === "old" ? "記事一覧（古い順）" : view ? "記事一覧（新しい順）" : majorTitleText;
    if (majorTitle) majorTitle.textContent = title;
    showCounts(terms, shown, filtering, !!order);
    showChipCounts(terms);
    if (viewButtons.length) viewButtons[0].textContent = searching ? "関連の高い順" : "カテゴリ別";
    showEmpty(shown.items === 0);

    // お気に入り・保存した記事のボタン（1件もなく、絞り込んでもいないときは出さない）
    favBtn.hidden = !favs.length && listMode !== "fav";
    setPressed(favBtn, listMode === "fav");
    favBtn.querySelector(".chip-count").textContent = String(favs.length);
    savedBtn.hidden = !saved.length && listMode !== "saved";
    setPressed(savedBtn, listMode === "saved");
    // 前回の訪問より後に追加された記事の案内（絞り込み中と、新しい順のときは出さない）
    newNote.hidden = !newCount || filtering || view === "new";
    writeUrl();
  }

  // ひとつの一覧で出す（新しい順・古い順・検索結果）
  function showFlat(order, terms, filtering) {
    var n = 0;
    order.forEach(function (it) {
      var hit = matches(it, terms);
      // 絞り込んでいないときは、最初の24件だけ出す（「さらに表示」で増やす）
      it.li.hidden = !hit || (!filtering && n >= flatLimit);
      showHits(it, hit && terms.length ? found.words[it.slug] || terms : []);
      if (hit) n++;
    });
    groups.forEach(function (g) {
      hideGroup(g, true);
      if (g.moreRow) g.moreRow.hidden = true;
    });
    var rest = filtering ? 0 : items.length - flatLimit;
    flatMore.hidden = rest <= 0;
    if (rest > 0) flatMore.firstChild.textContent = "さらに表示（残り" + rest + "件）";
    return { items: n, groups: 0 };
  }

  // カテゴリごとに出す
  function showGroups(terms, filtering) {
    var shown = { items: 0, groups: 0 };
    flatMore.hidden = true;
    groups.forEach(function (g) {
      var n = 0;
      g.items.forEach(function (it, i) {
        var hit = matches(it, terms);
        // 絞り込んでいないときは、多いカテゴリの5件目以降をたたむ
        var folded = !filtering && !g.expanded && !!g.moreRow && i >= PER_CATEGORY;
        it.li.hidden = !hit || folded;
        showHits(it, []);
        if (hit) n++;
      });
      hideGroup(g, n === 0);
      if (g.moreRow) g.moreRow.hidden = filtering || g.expanded || n === 0;
      shown.items += n;
      if (n) shown.groups++;
    });
    return shown;
  }

  function hideGroup(g, hidden) {
    g.parts.forEach(function (p) {
      p.hidden = hidden;
    });
  }

  // 件数の文（見出しの横と、検索欄の下）
  function showCounts(terms, shown, filtering, flat) {
    var total = items.length;
    if (majorNote) {
      // 絞り込み中は「いま並んでいる数」にする
      var inGroups = flat ? "" : (filtering ? shown.groups : groups.length) + "カテゴリ・";
      majorNote.textContent = inGroups + (filtering ? shown.items + "件を表示" : "全" + total + "件");
    }
    if (!filtering) {
      countText.textContent = "全" + total + "件の記事";
    } else if (listMode && !terms.length && !category) {
      countText.textContent = (listMode === "fav" ? "お気に入り " : "保存した記事 ") + shown.items + "件（全" + total + "件）";
    } else {
      var how = "";
      if (terms.length && shown.items) {
        if (found.mode === "near") how = "ぴったり合う記事がないので、近い記事を";
        if (found.mode === "loose") how = "言い換えも含めて";
      }
      var where = terms.length && deepState === "ready" ? "。記事の中の見出し・要点も検索" : "";
      countText.textContent = how + shown.items + "件見つかりました（全" + total + "件" + where + "）";
    }
  }

  // 検索語があるとき（またはお気に入り・保存した記事だけのとき）は、カテゴリのボタンの件数を「当たった件数」にし、
  // 0件のボタンは薄くする
  function showChipCounts(terms) {
    var countHits = terms.length > 0 || !!listMode;
    var hits = countHits
      ? items.filter(function (it) {
          return matchesAnyCategory(it, terms);
        })
      : items;
    chips.forEach(function (c) {
      var n = hits.filter(function (it) {
        return !c.name || it.group.name === c.name;
      }).length;
      c.count.textContent = String(n);
      c.btn.classList.toggle("is-empty", countHits && n === 0);
    });
  }

  function showEmpty(on) {
    if (!empty) return;
    var text = emptyText;
    if (listMode === "fav" && !favs.length) text = "お気に入りはまだありません。記事の題名の下にある「☆ お気に入り」を押すと、ここに並びます。";
    if (listMode === "saved" && !saved.length) text = "保存した記事はまだありません。記事の題名の下にある「あとで読む」を押すと、ここに並びます。";
    empty.textContent = text;
    empty.hidden = !on;
  }

  // ---------- 一致した章へのリンク ----------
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

  function hasAny(text, terms) {
    return terms.some(function (t) {
      return text.indexOf(t) !== -1;
    });
  }

  // いちばん多くの語に一致した章を、記事の中の順に3つまで選ぶ
  // （2語で探したとき、片方の語しかない章を並べないように）
  function hitSections(it, terms) {
    if (!terms.length || !it.deep) return [];
    var counts = it.deep.secs.map(function (s) {
      return terms.filter(function (t) {
        return s.text.indexOf(t) !== -1;
      }).length;
    });
    var best = Math.max.apply(null, counts.concat(1));
    return it.deep.secs
      .filter(function (s, i) {
        return counts[i] === best;
      })
      .slice(0, 3);
  }

  // リンクの文字。章の見出しに語がなく、小見出しにあるときは、小見出しを出す
  function hitLabel(sec, terms) {
    if (hasAny(sec.titleText, terms)) return sec.title;
    var head = sec.heads.filter(function (h) {
      return hasAny(h.text, terms);
    })[0];
    return head ? head.label : sec.title;
  }

  // 検索語に一致した章へのリンクを、カードの下に出す（移動先は章の先頭）
  function showHits(it, words) {
    var terms = unique(words);
    var secs = hitSections(it, terms);
    var ids = secs.map(function (s) {
      return s.id;
    });
    var key = secs.length ? terms.join(" ") + "|" + ids.join(",") : "";
    if (it.hitsKey === key) return;
    it.hitsKey = key;
    if (it.hits) it.hits.remove();
    it.hits = null;
    it.li.classList.toggle("has-hits", secs.length > 0);
    if (!secs.length) return;
    it.hits = el("p", { class: "card-hits" });
    it.hits.appendChild(el("span", { class: "card-hits-label" }, "記事の中"));
    secs.forEach(function (s) {
      it.hits.appendChild(el("a", { href: "articles/" + it.slug + ".html#" + s.id + textDirective(terms) }, hitLabel(s, terms)));
    });
    it.li.appendChild(it.hits);
  }

  // ==================== 操作 ====================

  function setView(value) {
    if (!major) return;
    view = value;
    flatLimit = FLAT_PAGE;
    placed = "";
    viewButtons.forEach(function (b) {
      setPressed(b, b.getAttribute("data-view") === value);
    });
    render();
  }

  function setCategory(name) {
    category = name;
    chips.forEach(function (c) {
      setPressed(c.btn, c.name === name);
    });
    render();
  }

  function toggleList(mode) {
    listMode = listMode === mode ? "" : mode;
    render();
  }

  // 一覧の先頭が画面の下のほうにあるとき（スマホなど）は、一覧の見出しまで画面を送る
  function revealList() {
    var target = major || document.querySelector(".article-list");
    if (target && target.getBoundingClientRect().top >= window.innerHeight * 0.55) RN.scrollToTop(target);
  }

  function focusCard(it) {
    var link = it ? it.li.querySelector("a") : null;
    if (link) link.focus();
  }

  // いま並んでいる記事（なければ全部）から1本選んで開く
  function openRandom() {
    var terms = searchTerms(input.value);
    var pool = items.filter(function (it) {
      return matches(it, terms);
    });
    if (!pool.length) pool = items;
    var a = pool.length ? pool[Math.floor(Math.random() * pool.length)].li.querySelector("a.article-card") : null;
    if (a) location.href = a.href;
  }

  // ==================== 画面の部品を足す ====================

  // カテゴリの見出しの件数と、件数が多いカテゴリの「残りN件を表示」
  function addGroupParts(g) {
    g.expanded = false;
    g.moreRow = null;
    g.heading.appendChild(el("span", { class: "group-count" }, g.items.length + "件"));
    if (g.items.length <= PER_CATEGORY + 1) return;
    g.moreRow = el("p", { class: "more-row" });
    var btn = el("button", { type: "button", class: "more-btn" }, "「" + g.name + "」の残り" + (g.items.length - PER_CATEGORY) + "件を表示");
    btn.addEventListener("click", function () {
      g.expanded = true;
      render();
      focusCard(g.items[PER_CATEGORY]);
    });
    g.moreRow.appendChild(btn);
    g.list.insertAdjacentElement("afterend", g.moreRow);
  }

  // 並び順の切り替え（カテゴリ別／新しい順／古い順）と、新しい順・古い順・検索結果に使う一覧
  function addViewSwitch() {
    var wrap = el("div", { class: "view-switch", role: "group", "aria-label": "並び順" });
    wrap.appendChild(el("span", { class: "view-switch-label", "aria-hidden": "true" }, "並び順"));
    viewButtons = [["", "カテゴリ別"], ["new", "新しい順"], ["old", "古い順"]].map(function (v) {
      var b = el("button", { type: "button", class: "view-btn", "data-view": v[0], "aria-pressed": v[0] === view ? "true" : "false" }, v[1]);
      b.addEventListener("click", function () {
        setView(v[0]);
      });
      wrap.appendChild(b);
      return b;
    });
    flatList = el("ul", { class: "article-list flat-list", hidden: "" });
    flatMore = el("p", { class: "more-row", hidden: "" });
    var btn = el("button", { type: "button", class: "more-btn" });
    btn.addEventListener("click", function () {
      var first = (view === "old" ? byOldest : byNewest)[flatLimit];
      flatLimit += FLAT_PAGE;
      render();
      focusCard(first);
    });
    flatMore.appendChild(btn);
    if (!major) return;
    major.insertAdjacentElement("afterend", wrap);
    wrap.insertAdjacentElement("afterend", flatList);
    flatList.insertAdjacentElement("afterend", flatMore);
  }

  // カテゴリのボタン
  function addChips(wrap) {
    var names = [""].concat(
      groups.map(function (g) {
        return g.name;
      })
    );
    chips = names.map(function (name) {
      var btn = el("button", { type: "button", class: "chip", "data-value": name, "aria-pressed": name === category ? "true" : "false" }, name || "すべて");
      var count = el("span", { class: "chip-count" });
      btn.appendChild(count);
      btn.addEventListener("click", function () {
        setCategory(name);
        revealList();
      });
      wrap.appendChild(btn);
      return { btn: btn, count: count, name: name };
    });
  }

  function listButton(label, n, mode) {
    var btn = el("button", { type: "button", class: "random-btn saved-btn", "aria-pressed": "false", hidden: "" }, label);
    btn.appendChild(el("span", { class: "chip-count" }, String(n)));
    btn.addEventListener("click", function () {
      toggleList(mode);
    });
    return btn;
  }

  // 件数の行: 左に件数と「前回から N件追加」、右に「お気に入り」「保存した記事」「どれか1本開く」
  function addFoot() {
    var foot = el("div", { class: "search-foot" });
    countText.parentNode.insertBefore(foot, countText);
    var left = el("div", { class: "search-foot-main" });
    left.appendChild(countText);
    newNote = el("button", { type: "button", class: "new-note", hidden: "" }, "前回から" + newCount + "件追加（新しい順で見る）");
    newNote.addEventListener("click", function () {
      setView("new");
      if (major) RN.scrollToTop(major);
    });
    left.appendChild(newNote);
    foot.appendChild(left);

    var right = el("div", { class: "search-actions" });
    favBtn = listButton("★お気に入り", favs.length, "fav");
    savedBtn = listButton("保存した記事", saved.length, "saved");
    var random = el("button", { type: "button", class: "random-btn" }, "どれか1本開く");
    random.addEventListener("click", openRandom);
    right.appendChild(favBtn);
    right.appendChild(savedBtn);
    right.appendChild(random);
    foot.appendChild(right);
  }

  // 読みかけの記事（いちばん最近のもの）への近道。最後にいた章へ移る
  var resumeLine = null;
  function showResumeLine() {
    if (resumeLine) resumeLine.remove();
    resumeLine = null;
    var last = null;
    items.forEach(function (it) {
      var rec = readRec[it.slug];
      if (RN.canResume(rec) && (!last || (rec[0] || 0) > (last.rec[0] || 0))) last = { it: it, rec: rec };
    });
    var titleEl = last ? last.it.li.querySelector(".article-card-title") : null;
    if (!titleEl) return;
    var title = titleEl.cloneNode(true);
    all(title, ".article-card-sub").forEach(function (n) {
      n.remove();
    });
    resumeLine = el("p", { class: "resume-line" });
    resumeLine.appendChild(el("span", { class: "card-flag is-part" }, "読みかけ"));
    resumeLine.appendChild(el("a", { href: "articles/" + last.it.slug + ".html" + (last.rec[2] ? "#" + last.rec[2] : "") }, title.textContent.trim()));
    resumeLine.appendChild(el("span", { class: "resume-note" }, "（" + last.rec[3] + "%まで）"));
    // 「揃えられていません」の案内より前に置く
    box.insertBefore(resumeLine, syncAlert);
  }

  // GitHub と揃えている人で、鍵の期限切れなど、手で直す必要があるとき
  var syncAlert = null;
  function showSyncAlert() {
    if (syncAlert) syncAlert.remove();
    syncAlert = null;
    if (!RN.syncNeedsAction()) return;
    syncAlert = el("p", { class: "sync-alert" }, "ほかの端末と揃えられていません。");
    var fix = el("button", { type: "button", class: "random-btn" }, "メニューで確かめる");
    fix.addEventListener("click", function (e) {
      // メニューの外を押したら閉じる処理に、この押下が届かないようにする
      e.stopPropagation();
      if (RN.openSyncSetup) RN.openSyncSetup();
    });
    syncAlert.appendChild(fix);
    box.appendChild(syncAlert);
  }

  function listenInput() {
    input.addEventListener("input", render);
    // 検索用データは、検索欄に入ったとき（または打ち始めたとき）に読む
    input.addEventListener("focus", loadDeep);
    input.addEventListener("input", loadDeep);
    // Enter（スマホのキーボードの「検索」）で、キーボードを閉じて結果の先頭まで画面を送る
    input.addEventListener("keydown", function (e) {
      if (e.key !== "Enter" || e.isComposing) return;
      e.preventDefault();
      if (!input.value.trim()) return;
      input.blur();
      revealList();
    });
    // 「/」キーで検索欄へ（入力中は除く）
    document.addEventListener("keydown", function (e) {
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return;
      var t = e.target;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      e.preventDefault();
      input.focus();
    });
  }

  RN.onPage(function () {
    box = document.querySelector(".article-search-box");
    if (!box) return;
    all(document, ".article-card-date time[datetime]").forEach(RN.addAgo);
    RN.splitTitles(document);

    input = box.querySelector("#article-search");
    countText = box.querySelector(".article-count");
    empty = document.querySelector(".search-empty");
    emptyText = empty ? empty.textContent : "";
    major = document.getElementById("categories");
    majorTitle = major ? major.querySelector("h2") : null;
    majorTitleText = majorTitle ? majorTitle.textContent : "";
    majorNote = document.querySelector(".categories-note");
    saved = RN.savedList();

    readItems();
    markNew();
    readUrl();
    // カテゴリの見出しがない並び（新しい順・古い順）で見せるカテゴリ名
    items.forEach(function (it) {
      RN.addCatLabel(it.li, it.group.name);
    });
    paintFlags();

    groups.forEach(addGroupParts);
    addViewSwitch();
    addChips(box.querySelector(".category-chips"));
    addFoot();
    showResumeLine();
    showSyncAlert();
    RN.onRecords(function () {
      var before = favs.join(",");
      paintFlags();
      showResumeLine();
      // ほかの端末でお気に入りが増減したら、ボタンの件数と「お気に入り」の一覧も直す
      if (favs.join(",") !== before) render();
    });
    RN.onSyncStatus(showSyncAlert);
    listenInput();

    box.hidden = false;
    render();
    // 検索語つきで開いたとき（メニューや 404 の検索から）は、すぐに記事の中まで探す
    if (input.value) loadDeep();

    // メニューから、その場で検索・絞り込みをするための窓口
    RN.showList = function (want) {
      input.value = want.q || "";
      listMode = want.list || "";
      if (input.value) loadDeep();
      setCategory(want.cat || "");
      RN.scrollToTop(box);
    };

    // カテゴリを指定して開いたとき（記事のパンくずなどから）は、一覧の先頭が見える位置へ
    if (category && !location.hash) box.scrollIntoView({ block: "start" });
  });
})();
