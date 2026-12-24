/*
  記事ページ用スクリプト（ライブラリなし。assets/site.js のあとに読み込む）
  1. 出典の吹き出し
     - 本文の [n]（a.ref）にマウスを乗せる・キーボードでフォーカスする・タップすると、
       記事末尾の出典（#src-n）の内容を小さな吹き出しで表示する。
     - 出典一覧（details#sources）は普段は閉じておき、#sources / #src-n へ移動したときに開く。
     - JS が動かない環境でも、[n] を押せば末尾の出典へ移動できる。
  2. 折りたたみ
     - 「すべて開く／閉じる」ボタン（button.expand-all）で、項目カードの「くわしく」（details.item-more）を一括開閉する。
     - URL の # が折りたたみの中の要素を指すときは、その折りたたみを開いて表示する。
     - 印刷するときは、すべて開く。
  3. 記事の頭: 調査日からの経過、読了の目安、共有・お気に入り・あとで読むのボタン、
     期限のある記事（p.ended-note）の「終了」の知らせ
  4. 読んでいる間: 読み進み具合のバー、トップへ戻るボタン、広い画面での横の目次、いま読んでいる章の印、
     この端末の記録（読み進んだ割合と章）、読みかけの記事を開いたときの「続きから読む」
  5. 本文の道具: 指示文の箱（.note.prompt）のコピーボタン、見出しへのリンクのコピー、
     横に長い表の「横にスクロールできます」、誤りを知らせるリンク（GitHub の Issue）
  6. 記事の最後の「関連する記事」（assets/related/記事名.html の4件だけを読む。
     読めないときは index.html を読み、同じカテゴリの記事。サムネイルの写真の出典も添える）
*/
(function () {
  "use strict";

  // ==================== 出典の吹き出し ====================

  var pop = null;
  var current = null;
  var hideTimer = null;
  var lastPointerType = "mouse";

  function refFrom(node) {
    return node && node.closest ? node.closest("a.ref") : null;
  }

  function sourceFor(ref) {
    var href = ref.getAttribute("href") || "";
    return href.charAt(0) === "#" ? document.getElementById(href.slice(1)) : null;
  }

  function openSources() {
    var box = document.getElementById("sources");
    if (box && box.tagName === "DETAILS") box.open = true;
  }

  function hide() {
    clearTimeout(hideTimer);
    if (pop) {
      pop.remove();
      pop = null;
    }
    if (current) {
      current.removeAttribute("aria-describedby");
      current = null;
    }
  }

  function scheduleHide() {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(hide, 250);
  }

  function position(ref) {
    var r = ref.getBoundingClientRect();
    var vw = document.documentElement.clientWidth;
    var w = pop.offsetWidth;
    var h = pop.offsetHeight;
    var left = Math.max(16, Math.min(r.left + r.width / 2 - w / 2, vw - w - 16));
    var top = r.bottom + 6;
    if (top + h > window.innerHeight && r.top - h - 6 > 0) top = r.top - h - 6;
    pop.style.left = left + window.scrollX + "px";
    pop.style.top = top + window.scrollY + "px";
  }

  function show(ref) {
    var li = sourceFor(ref);
    if (!li) return;
    if (current === ref) {
      clearTimeout(hideTimer);
      return;
    }
    hide();
    pop = document.createElement("div");
    pop.className = "ref-pop";
    pop.id = "ref-pop";
    pop.setAttribute("role", "tooltip");
    var num = document.createElement("span");
    num.className = "ref-pop-num";
    num.textContent = ref.textContent;
    pop.appendChild(num);
    Array.prototype.forEach.call(li.childNodes, function (n) {
      pop.appendChild(n.cloneNode(true));
    });
    pop.addEventListener("mouseenter", function () {
      clearTimeout(hideTimer);
    });
    pop.addEventListener("mouseleave", scheduleHide);
    document.body.appendChild(pop);
    current = ref;
    ref.setAttribute("aria-describedby", "ref-pop");
    position(ref);
  }

  document.addEventListener("pointerdown", function (e) {
    lastPointerType = e.pointerType || "mouse";
    if (pop && !pop.contains(e.target) && !refFrom(e.target)) hide();
  });

  document.addEventListener("pointerover", function (e) {
    var ref = refFrom(e.target);
    if (ref && e.pointerType === "mouse") show(ref);
  });

  document.addEventListener("pointerout", function (e) {
    var ref = refFrom(e.target);
    if (ref && ref === current && e.pointerType === "mouse") scheduleHide();
  });

  // フォーカスで開くのはキーボード操作のときだけ（タップ時はクリック側で開閉する）
  document.addEventListener("focusin", function (e) {
    var ref = refFrom(e.target);
    if (ref && lastPointerType === "keyboard") show(ref);
  });

  document.addEventListener("focusout", function (e) {
    if (refFrom(e.target) && !(pop && pop.contains(e.relatedTarget))) scheduleHide();
  });

  document.addEventListener("click", function (e) {
    var ref = refFrom(e.target);
    if (!ref) return;
    var type = e.pointerType || lastPointerType;
    if (e.detail !== 0 && (type === "touch" || type === "pen")) {
      // タップでは移動せずに吹き出しを開く（もう一度タップで閉じる）
      e.preventDefault();
      if (current === ref) hide();
      else show(ref);
      return;
    }
    // マウス・キーボードでは従来どおり出典一覧へ移動する
    hide();
    openSources();
  });

  document.addEventListener("keydown", function (e) {
    lastPointerType = "keyboard";
    if (e.key === "Escape") hide();
  });

  window.addEventListener("resize", hide);

  // ==================== 折りたたみ ====================

  // # の移動先が折りたたみの中なら開く
  function revealHash() {
    var id = decodeURIComponent(location.hash.slice(1));
    if (!id) return;
    var target = document.getElementById(id);
    var wasHidden = false;
    for (var d = target; d; d = d.parentElement) {
      if (d.tagName === "DETAILS" && !d.open) {
        d.open = true;
        wasHidden = true;
      }
    }
    if (wasHidden) target.scrollIntoView({ block: "center" });
  }

  window.addEventListener("hashchange", revealHash);
  revealHash();

  // 「すべて開く／閉じる」
  Array.prototype.forEach.call(document.querySelectorAll("button.expand-all"), function (btn) {
    var items = document.querySelectorAll("details.item-more");
    if (!items.length) return;
    btn.hidden = false;

    function sync() {
      var allOpen = Array.prototype.every.call(items, function (d) {
        return d.open;
      });
      btn.textContent = allOpen ? "くわしくをすべて閉じる" : "くわしくをすべて開く";
      btn.setAttribute("aria-pressed", allOpen ? "true" : "false");
      return allOpen;
    }

    btn.addEventListener("click", function () {
      var open = !sync();
      Array.prototype.forEach.call(items, function (d) {
        d.open = open;
      });
      sync();
    });
    Array.prototype.forEach.call(items, function (d) {
      d.addEventListener("toggle", sync);
    });
    sync();
  });

  // ==================== ここから下は、assets/site.js の共通の道具を使う ====================

  var RN = window.RN;
  if (!RN) return;
  var el = RN.el;
  var all = RN.all;

  // 押すと入る・もう一度押すと外れるボタン（お気に入り・あとで読む）。
  // o: { cls, list: いまの一覧を返す関数, set: 入れる・外す関数, label, title, said }（label・title・said は [外れているとき, 入っているとき]）
  function toggleButton(slug, o, say) {
    var btn = el("button", { type: "button", class: "share-btn " + o.cls });
    function isOn() {
      return o.list().indexOf(slug) !== -1;
    }
    function show() {
      var on = isOn() ? 1 : 0;
      btn.setAttribute("aria-pressed", on ? "true" : "false");
      btn.textContent = o.label[on];
      btn.title = o.title[on];
    }
    btn.addEventListener("click", function () {
      var on = !isOn();
      o.set(slug, on);
      show();
      say(isOn() === on ? o.said[on ? 1 : 0] : "この端末では保存できませんでした（ブラウザの設定で、サイトのデータの保存が止められています）");
    });
    show();
    return { btn: btn, show: show };
  }

  // ==================== 記事の頭 ====================

  // 期限のある記事: 期限を過ぎていたら、冒頭の知らせを出す
  // （tools/update_pages.py を期限のあとに実行すると、HTML でも出したままになる）
  function showEndedNote(article) {
    all(article, ".ended-note[data-ends]").forEach(function (p) {
      if (RN.isEnded(p.getAttribute("data-ends"))) p.hidden = false;
    });
  }

  // 読了の目安（出典・目次・免責などを除いた本文の文字数から。1分あたり500字で計算）
  function addReadingTime(article, meta) {
    var clone = article.cloneNode(true);
    all(clone, ".sources-box, .toc, .series-nav, .disclaimer, .breadcrumb, .article-meta, script").forEach(function (n) {
      n.remove();
    });
    var chars = (clone.textContent || "").replace(/\s+/g, "").length;
    var minutes = Math.max(1, Math.round(chars / 500));
    meta.appendChild(el("li", { class: "meta-read" }, "読了の目安: 約" + minutes + "分（くわしくを含む）"));
  }

  // 共有・お気に入り・あとで読むのボタン
  function addShareRow(meta, slug) {
    var status = el("span", { class: "share-status", role: "status", "aria-live": "polite" });
    var timer = null;
    function say(text) {
      status.textContent = text;
      clearTimeout(timer);
      timer = setTimeout(function () {
        status.textContent = "";
      }, 4000);
    }

    var share = el("button", { type: "button", class: "share-btn" }, navigator.share ? "この記事を共有" : "リンクをコピー");
    share.addEventListener("click", function () {
      var url = location.href.split("#")[0];
      if (navigator.share) {
        navigator.share({ title: document.title, url: url }).catch(function () {});
        return;
      }
      RN.copyText(url, function (ok) {
        if (ok) say("コピーしました");
        else status.textContent = url;
      });
    });

    // お気に入り（トップの「お気に入り」で一覧できる。GitHub と揃えている端末では、ほかの端末にも出る）
    var fav = toggleButton(slug, {
      cls: "fav-btn",
      list: RN.favList,
      set: RN.setFav,
      label: ["☆ お気に入り", "★ お気に入り"],
      title: ["お気に入りに入れます", "押すと、お気に入りから外します"],
      said: ["お気に入りから外しました", "お気に入りに入れました。トップの「お気に入り」から開けます"]
    }, say);
    // ほかの端末で入れた・外したお気に入りが届いたら、ボタンも直す
    RN.onRecords(fav.show);

    // あとで読む（この端末に保存する。トップの「保存した記事」で一覧できる）
    var keep = toggleButton(slug, {
      cls: "save-btn",
      list: RN.savedList,
      set: RN.setSaved,
      label: ["あとで読む", "保存済み"],
      title: ["この端末に保存します", "押すと、保存を取り消します"],
      said: ["保存を取り消しました", "保存しました。トップの「保存した記事」から開けます"]
    }, say);

    var row = el("div", { class: "share-row" });
    [share, fav.btn, keep.btn, status].forEach(function (n) {
      row.appendChild(n);
    });
    meta.insertAdjacentElement("afterend", row);
  }

  // ==================== 読んでいる間 ====================

  // 横の目次（広い画面だけ。本文の目次が画面の外に出たら現れる）と、いま読んでいる章の印。
  // 本文とメニューに同じ目次があるので、読み上げとキーボードの移動先からは外す（マウスで使う近道）
  function setupChapters(article) {
    var toc = article.querySelector(".toc");
    if (!toc) return { list: [], current: null, update: function () {} };
    var menuLinks = all(document, ".menu-toc a");
    var side = el("nav", { class: "side-toc", "aria-hidden": "true" });
    side.appendChild(el("p", { class: "side-toc-title" }, "目次"));
    var ol = el("ol");
    side.appendChild(ol);
    var list = [];
    all(toc, "ol a[href^='#']").forEach(function (a) {
      var id = a.getAttribute("href").slice(1);
      var target = id ? document.getElementById(id) : null;
      if (!target) return;
      var link = el("a", { href: "#" + id, tabindex: "-1" }, a.textContent);
      var li = el("li");
      li.appendChild(link);
      ol.appendChild(li);
      var links = menuLinks.filter(function (m) {
        return m.getAttribute("href") === "#" + id;
      });
      list.push({ id: id, label: a.textContent, target: target, links: [link].concat(links) });
    });
    document.body.appendChild(side);

    var chapters = {
      list: list, // 章: { id, label, target, links }
      current: null, // いま読んでいる章
      update: function () {
        // いま読んでいる章 = 見出しが画面の上（固定ヘッダーのすぐ下）を過ぎた、いちばん後ろの章
        var now = null;
        list.forEach(function (c) {
          if (c.target.getBoundingClientRect().top <= 96) now = c;
        });
        if (now !== chapters.current) {
          list.forEach(function (c) {
            c.links.forEach(function (l) {
              l.classList.toggle("is-current", c === now);
            });
          });
          chapters.current = now;
        }
        side.classList.toggle("is-visible", toc.getBoundingClientRect().bottom < 56);
      }
    };
    return chapters;
  }

  // 読んだ記事の記録（この端末だけ）。読み進んだ割合と、いまいる章を残す。
  // こまめに書きすぎないよう、3ポイント以上進み、前の記録から2秒たったときだけ書く（force のときは必ず書く）
  function makeRecorder(article, slug, chapters) {
    var recorded = -1;
    var recordedAt = 0;
    return function (force) {
      var r = article.getBoundingClientRect();
      var percent = r.height > 0 ? Math.max(0, Math.min(100, Math.round(((window.innerHeight - r.top) / r.height) * 100))) : 0;
      var now = Date.now();
      if (!force && (Math.abs(percent - recorded) < 3 || now - recordedAt < 2000)) return;
      recorded = percent;
      recordedAt = now;
      RN.recordRead(slug, percent, chapters.current ? chapters.current.id : "");
    };
  }

  // トップへ戻るボタン
  function addToTop() {
    var btn = el("button", { type: "button", class: "to-top", "aria-label": "ページの先頭へ戻る", hidden: "" }, "↑");
    btn.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: RN.scrollBehavior });
      var h1 = document.querySelector("h1");
      if (h1) {
        h1.setAttribute("tabindex", "-1");
        h1.focus({ preventScroll: true });
      }
    });
    document.body.appendChild(btn);
    return btn;
  }

  // 読み進み具合のバー・「↑」・章の印・記録を、スクロールに合わせて直す
  function followScroll(chapters, record) {
    var bar = el("div", { class: "read-progress", "aria-hidden": "true" });
    document.body.appendChild(bar);
    var toTop = addToTop();
    var ticking = false;
    var lastY = window.scrollY;
    var goingDown = false;
    function update() {
      ticking = false;
      var y = window.scrollY;
      var max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = "scaleX(" + (max > 0 ? Math.min(1, y / max) : 0) + ")";
      // 「↑」は、上へ戻し始めたときとページの最後で出す（下へ読み進めている間は、表やグラフの右端に重ねない）
      if (Math.abs(y - lastY) > 4) {
        goingDown = y > lastY;
        lastY = y;
      }
      toTop.hidden = y < 800 || (goingDown && y < max - 80);
      chapters.update();
      record(false);
    }
    window.addEventListener("scroll", function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    }, { passive: true });
    window.addEventListener("resize", update);
    update();
    record(true);
    // ページを離れるとき・隠れるときにも記録する（スマホではタブを切り替えたまま閉じることが多い）
    window.addEventListener("pagehide", function () {
      record(true);
    });
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "hidden") record(true);
    });
  }

  // 章を指す URL に検索語の強調（:~:text=）を付けて開いたとき、語が記事の中に見つからないと、
  // 章へ移らずページの先頭のままになるブラウザがある。そのときは、少し待ってから自分で章へ移す
  function ensureHashPosition() {
    if (location.hash.length <= 1) return;
    setTimeout(function () {
      var to = document.getElementById(location.hash.slice(1));
      if (to && window.scrollY < 50 && to.getBoundingClientRect().top > window.innerHeight) to.scrollIntoView({ block: "start" });
    }, 800);
  }

  // 続きから読む: 前に途中まで読んだ記事を開いたら、最後にいた章へ移るボタンを出す
  // （章を指して開いたとき、最後まで読んだ記事、ブラウザが元の位置に戻したときは出さない）。
  // GitHub と揃えていて、ほかの端末で途中まで読んだ記録があとから届いたときも出す
  var resumeOffered = false;
  function offerResume(rec, chapters) {
    if (resumeOffered || !RN.historyOn() || location.hash || !RN.canResume(rec) || !rec[2]) return;
    var chapter = chapters.list.filter(function (c) {
      return c.id === rec[2];
    })[0];
    if (!chapter) return;
    resumeOffered = true;
    setTimeout(function () {
      if (window.scrollY <= 400) showResumeToast(chapter);
    }, 600);
  }

  function showResumeToast(chapter) {
    var toast = el("div", { class: "resume-toast", role: "status" });
    var go = el("button", { type: "button", class: "share-btn resume-go" }, "続きから読む");
    var close = el("button", { type: "button", class: "resume-close", "aria-label": "閉じる" }, "×");
    function hideToast() {
      toast.remove();
    }
    go.addEventListener("click", function () {
      hideToast();
      RN.scrollToTop(chapter.target);
    });
    close.addEventListener("click", hideToast);
    toast.appendChild(el("span", { class: "resume-text" }, "前回は「" + chapter.label + "」まで読みました"));
    toast.appendChild(go);
    toast.appendChild(close);
    document.body.appendChild(toast);
    setTimeout(hideToast, 20000);
  }

  // ==================== 本文の道具 ====================

  // 見出しへのリンクをコピー（章を指して共有できるように。アドレス欄もその章の URL にする）
  function addHeadingLinks(article) {
    var status = el("span", { class: "sr-only", role: "status", "aria-live": "polite" });
    document.body.appendChild(status);
    all(article, "h2[id]").forEach(function (h) {
      var name = h.textContent.trim();
      var btn = el("button", { type: "button", class: "heading-link", "aria-label": "「" + name + "」へのリンクをコピー", title: "この見出しへのリンクをコピー" }, "#");
      btn.addEventListener("click", function () {
        var url = location.href.split("#")[0] + "#" + h.id;
        RN.replaceUrl("#" + h.id);
        RN.copyText(url, function (ok) {
          btn.setAttribute("data-done", ok ? "コピーしました" : "アドレス欄の URL をコピーしてください");
          status.textContent = ok ? "「" + name + "」へのリンクをコピーしました" : "アドレス欄の URL が、この見出しへのリンクになりました";
          setTimeout(function () {
            btn.removeAttribute("data-done");
            status.textContent = "";
          }, 2500);
        });
      });
      h.appendChild(btn);
    });
  }

  // 横に長い表: はみ出しているときだけ「横にスクロールできます」と添える（一度動かしたら消す）
  function hintWideTables(article) {
    all(article, ".table-wrap").forEach(function (wrap) {
      var hint = null;
      var used = false;
      function check() {
        var over = !used && wrap.scrollWidth > wrap.clientWidth + 4;
        if (over && !hint) {
          hint = el("p", { class: "table-hint", "aria-hidden": "true" }, "表は横にスクロールできます →");
          wrap.insertAdjacentElement("beforebegin", hint);
        }
        if (hint) hint.hidden = !over;
      }
      wrap.addEventListener("scroll", function () {
        if (used || wrap.scrollLeft <= 8) return;
        used = true;
        check();
      }, { passive: true });
      // 折りたたみの中の表は、開いたときに幅が決まるので、大きさが変わるたびに確かめる
      if (window.ResizeObserver) new ResizeObserver(check).observe(wrap);
      else window.addEventListener("resize", check);
      check();
    });
  }

  // 誤りを知らせるリンク（フッターのお問い合わせと同じ GitHub の Issue に、記事名と URL を入れて開く）
  function addReportLink(article) {
    var disclaimer = article.querySelector(".disclaimer");
    var issues = document.querySelector('.site-footer a[href*="github.com"][href$="/issues"]');
    var h1 = article.querySelector("h1");
    if (!disclaimer || !issues || !h1) return;
    var url = issues.getAttribute("href") + "/new?title=" + encodeURIComponent("［記事の指摘］" + h1.textContent.trim()) +
      "&body=" + encodeURIComponent("記事: " + location.href.split("#")[0].split("?")[0] + "\n\n気づいた点（どの部分が、どう違うか。根拠になるページがあれば、その URL も）:\n");
    var p = el("p", { class: "report-line" }, "誤りや古くなった内容に気づいたら、");
    p.appendChild(el("a", { href: url, target: "_blank", rel: "noopener" }, "GitHub で知らせる"));
    p.appendChild(document.createTextNode("ことができます（投稿は公開されます）。"));
    disclaimer.appendChild(p);
  }

  // 指示文の段落を、コピー用の文にする（<br> は改行に、出典の番号は除いて、見たままの文に）
  function promptText(p) {
    var c = p.cloneNode(true);
    all(c, "a.ref").forEach(function (n) {
      n.remove();
    });
    all(c, "br").forEach(function (n) {
      n.parentNode.replaceChild(document.createTextNode("\u0001"), n);
    });
    return c.textContent.replace(/\s+/g, " ").replace(/ ?\u0001 ?/g, "\n").trim();
  }

  // 指示文の箱（.note.prompt）に「コピー」ボタンを付ける
  function addCopyButtons(article) {
    all(article, ".note.prompt").forEach(function (note) {
      var title = note.querySelector(".box-title");
      var paras = all(note, "p, li").filter(function (x) {
        return x !== title;
      });
      if (!title || !paras.length) return;
      var btn = el("button", { type: "button", class: "copy-btn", "aria-label": title.textContent.trim() + "をコピー" }, "コピー");
      var status = el("span", { class: "sr-only", role: "status" });
      var timer = null;
      btn.addEventListener("click", function () {
        RN.copyText(paras.map(promptText).join("\n"), function (ok) {
          if (!ok) {
            // コピーできないブラウザでは、文を選んだ状態にする
            var range = document.createRange();
            range.setStartBefore(paras[0]);
            range.setEndAfter(paras[paras.length - 1]);
            var sel = window.getSelection();
            sel.removeAllRanges();
            sel.addRange(range);
          }
          btn.textContent = status.textContent = ok ? "コピーしました" : "長押しでコピー";
          clearTimeout(timer);
          timer = setTimeout(function () {
            btn.textContent = "コピー";
            status.textContent = "";
          }, 2500);
        });
      });
      title.insertAdjacentElement("afterend", btn);
      btn.insertAdjacentElement("afterend", status);
      note.classList.add("has-copy");
    });
  }

  // 印刷するときは折りたたみをすべて開く（印刷後に元へ戻す）
  function openForPrint() {
    var closed = [];
    window.addEventListener("beforeprint", function () {
      closed = all(document, "details:not([open])");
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

  // ==================== 関連する記事 ====================

  // 記事の最後に、内容の近い4件を出す。
  // ふだんは tools/make_data.py が記事ごとに作る小さなファイル（assets/related/記事名.html）だけを読む。
  // それを読めないときは index.html を読み、同じカテゴリのほかの記事（なければ新着の記事）を出す
  function setupRelated(article, slug) {
    if (!/^[a-z0-9-]+$/.test(slug)) return;
    loadRelated(slug)
      .catch(function () {
        return relatedFromIndex(slug);
      })
      .then(function (data) {
        if (data) showRelated(article, data);
      })
      .catch(function () {
        /* 読めないときは何も出さない（フッターの「記事一覧」から戻れる） */
      });
  }

  // assets/related/記事名.html を読む（2件に満たないときは、読めなかったのと同じ扱い）
  function loadRelated(slug) {
    return RN.fetchPage("assets/related/" + slug + ".html").then(function (doc) {
      var list = doc.querySelector("ul.article-list[data-cat]");
      var lis = list ? RN.listItems(list) : [];
      if (lis.length < 2) throw new Error("関連する記事がない");
      var cat = list.getAttribute("data-cat");
      return {
        title: "関連する記事",
        more: moreLink("?cat=" + encodeURIComponent(cat), "「" + cat + "」の記事一覧（" + list.getAttribute("data-cat-count") + "件）"),
        lis: lis,
        doc: doc,
        catOf: function (li) {
          return li.getAttribute("data-cat");
        }
      };
    });
  }

  // index.html から、同じカテゴリのほかの記事（なければサイト全体の新着）を選ぶ
  function relatedFromIndex(slug) {
    return RN.loadIndex().then(function (index) {
      var mine = null;
      var lis = [];
      var catOf = {};
      index.groups.forEach(function (g) {
        g.lis.forEach(function (li) {
          catOf[RN.slugOf(li)] = g.name;
          if (RN.slugOf(li) === slug) mine = g;
        });
        lis = lis.concat(g.lis);
      });
      function others(list) {
        return list.filter(function (li) {
          return RN.slugOf(li) !== slug;
        });
      }
      var same = mine ? others(mine.lis) : [];
      var data = same.length
        ? {
            title: "「" + mine.name + "」のほかの記事",
            more: moreLink("?cat=" + encodeURIComponent(mine.name), "すべて見る（" + mine.lis.length + "件）"),
            lis: same
          }
        : { title: "新着の記事", more: moreLink("", "記事一覧へ"), lis: others(RN.newestFirst(lis)) };
      if (!data.lis.length) return null;
      data.doc = index.doc;
      data.catOf = function (li) {
        return catOf[RN.slugOf(li)];
      };
      return data;
    });
  }

  function moreLink(query, text) {
    return el("a", { class: "more-link", href: "../index.html" + query }, text);
  }

  // 選んだカード（index.html か assets/related/ の中の <li>）を、記事の後ろに並べる
  function showRelated(article, data) {
    var section = el("section", { class: "more-articles", "aria-label": data.title });
    var head = el("div", { class: "section-head" });
    head.appendChild(el("h2", {}, data.title));
    head.appendChild(data.more);
    var list = el("ul", { class: "article-list" });
    var credits = [];
    data.lis.slice(0, 4).forEach(function (li) {
      list.appendChild(relatedCard(li, data.catOf(li)));
      // サムネイルの写真の出典（index.html の末尾の「写真の出典」と同じ行）を添える
      var credit = li.querySelector(".article-card-thumb img[src]") ? data.doc.getElementById("credit-" + RN.slugOf(li)) : null;
      if (credit) credits.push(credit);
    });
    section.appendChild(head);
    section.appendChild(list);
    if (credits.length) section.appendChild(creditsBox(credits));
    article.insertAdjacentElement("afterend", section);
    // GitHub から読んだ記事の記録が届いたら、印を描き直す
    RN.onRecords(function () {
      RN.listItems(list).forEach(paintFlags);
    });
  }

  // この端末の記録からの印（保存済み・読みかけ・読了・お気に入り）
  function paintFlags(li) {
    RN.addFlags(li, RN.slugOf(li), RN.savedList(), RN.readMap(), false);
  }

  function relatedCard(li, cat) {
    // 読み込んだ文書の中で複製し、リンクと画像の場所を直してから、このページに移す
    // （直す前の場所の画像を読みに行かないように）
    var src = li.cloneNode(true);
    src.removeAttribute("data-cat");
    // トップから見た「articles/xxx.html」を、記事ページから見た「xxx.html」に直す
    src.querySelector("a.article-card").setAttribute("href", RN.slugOf(li) + ".html");
    all(src, ".article-card-thumb img[src]").forEach(function (img) {
      img.setAttribute("src", img.getAttribute("src").replace(/^articles\//, ""));
    });
    var card = document.importNode(src, true);
    RN.splitTitles(card);
    all(card, ".article-card-date time[datetime]").forEach(RN.addAgo);
    RN.addCatLabel(card, cat); // ほかのカテゴリの記事も混ざるので、カテゴリ名を添える
    paintFlags(card);
    return card;
  }

  function creditsBox(credits) {
    var box = el("details", { class: "sources-box more-credits" });
    box.appendChild(el("summary", {}, "これらの記事の写真の出典（" + credits.length + "件）"));
    var ol = el("ol", { class: "sources" });
    credits.forEach(function (c) {
      var li = document.importNode(c, true);
      li.removeAttribute("id");
      all(li, "a[href^='articles/']").forEach(function (a) {
        a.setAttribute("href", a.getAttribute("href").replace(/^articles\//, ""));
      });
      ol.appendChild(li);
    });
    box.appendChild(ol);
    return box;
  }

  // ==================== 記事ページの準備 ====================

  RN.onPage(function () {
    var article = document.querySelector("main article");
    if (!article) return;
    var slug = RN.pageName();
    var before = RN.readMap()[slug]; // 書き換える前の記録（「続きから読む」に使う）

    showEndedNote(article);
    var meta = article.querySelector(".article-meta");
    if (meta) {
      all(meta, "time[datetime]").forEach(RN.addAgo);
      addReadingTime(article, meta);
      addShareRow(meta, slug);
    }
    setupRelated(article, slug);

    var chapters = setupChapters(article);
    followScroll(chapters, makeRecorder(article, slug, chapters));
    ensureHashPosition();
    offerResume(before, chapters);
    RN.onRecords(function () {
      offerResume(RN.readMap()[slug], chapters);
    });

    addHeadingLinks(article);
    hintWideTables(article);
    addReportLink(article);
    addCopyButtons(article);
    openForPrint();
  });
})();
