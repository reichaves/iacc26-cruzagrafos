/* Follow the ID · companion site behaviour: theme, language memory, share/copy,
   checklist (saved on the device), toolkit filters. No dependencies; works from file://. */
(function () {
  "use strict";
  var doc = document.documentElement;
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  var T = window.SITE_UI || {};

  // theme
  var themeBtns = document.querySelectorAll("[data-theme-toggle]");
  function isDark() { return doc.dataset.theme ? doc.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches; }
  function syncTheme() { themeBtns.forEach(function (b) { b.setAttribute("aria-pressed", String(isDark())); }); }
  themeBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      doc.dataset.theme = isDark() ? "light" : "dark";
      store("iacc26-theme", doc.dataset.theme);
      syncTheme();
    });
  });
  syncTheme();

  // keep the current section visible in the horizontally scrolling nav
  var cur = document.querySelector('.nav a[aria-current="page"]');
  if (cur) { var ul = cur.closest("ul"); ul.scrollLeft = cur.offsetLeft - (ul.clientWidth - cur.offsetWidth) / 2; }

  // remember the language the reader picked
  document.querySelectorAll("[data-lang]").forEach(function (a) {
    a.addEventListener("click", function () { store("iacc26-lang", a.dataset.lang); });
  });
  if (doc.lang) store("iacc26-lang", doc.dataset.lang || "");

  // copy / share
  function copy(text, el) {
    function done() { var o = el.textContent; el.textContent = T.copied || "Copied"; setTimeout(function () { el.textContent = o; }, 1600); }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done, function () { prompt("", text); });
    else { prompt("", text); }
  }
  document.querySelectorAll("[data-copy-link]").forEach(function (b) {
    b.addEventListener("click", function () { copy(b.dataset.copyLink || location.href, b); });
  });
  document.querySelectorAll("[data-share]").forEach(function (b) {
    if (!navigator.share) { b.hidden = true; return; }
    b.hidden = false;
    b.addEventListener("click", function () { navigator.share({ title: document.title, url: b.dataset.share || location.href }).catch(function () {}); });
  });

  // checklist
  var list = document.querySelector("[data-checklist]");
  if (list) {
    var KEY = "iacc26-check";
    var saved = {};
    try { saved = JSON.parse(store(KEY) || "{}") || {}; } catch (e) { saved = {}; }
    var out = document.querySelector("[data-check-out]");
    function update() {
      var c = { yes: 0, partly: 0, no: 0 }, n = 0;
      list.querySelectorAll("input:checked").forEach(function (i) { c[i.value]++; n++; });
      var total = list.querySelectorAll("fieldset").length;
      out.textContent = (T.answered || "Answered") + ": " + n + "/" + total + " · " + T.yes + " " + c.yes + " · " + T.partly + " " + c.partly + " · " + T.no + " " + c.no;
      var meter = document.querySelectorAll("[data-m]");
      meter.forEach(function (m) { m.style.width = (total ? c[m.dataset.m] / total * 100 : 0) + "%"; });
      var verdict = document.querySelector("[data-verdict]");
      if (verdict) {
        var score = (c.yes + c.partly * 0.5) / total;
        verdict.textContent = n < total ? (n ? T.vNone : T.vNone) : (score >= 0.75 ? T.vHigh : score >= 0.4 ? T.vMid : T.vLow);
        if (n > 0 && n < total) verdict.textContent = T.vNone + " (" + n + "/" + total + ")";
      }
      out.dataset.summary = T.shareCheck + " " + T.yes + " " + c.yes + ", " + T.partly + " " + c.partly + ", " + T.no + " " + c.no + " (" + n + "/" + total + "). " + (T.siteUrl || "");
    }
    list.querySelectorAll("input").forEach(function (i) {
      if (saved[i.name] === i.value) i.checked = true;
      i.addEventListener("change", function () { saved[i.name] = i.value; store(KEY, JSON.stringify(saved)); update(); });
    });
    var reset = document.querySelector("[data-check-reset]");
    if (reset) reset.addEventListener("click", function () { saved = {}; store(KEY, "{}"); list.querySelectorAll("input").forEach(function (i) { i.checked = false; }); update(); });
    var cp = document.querySelector("[data-check-copy]");
    if (cp) cp.addEventListener("click", function () { copy(out.dataset.summary, cp); });
    update();
  }

  // toolkit filter + search
  var tools = document.querySelector("[data-tools]");
  if (tools) {
    var chips = document.querySelectorAll("[data-group]");
    var q = document.querySelector("[data-tool-search]");
    var empty = document.querySelector("[data-tools-empty]");
    var group = "";
    function norm(s) { return (s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); }
    function apply() {
      var term = norm(q ? q.value.trim() : ""), shown = 0;
      tools.querySelectorAll(".tool").forEach(function (li) {
        var ok = (!group || li.dataset.g === group) && (!term || norm(li.textContent).indexOf(term) >= 0);
        li.hidden = !ok; if (ok) shown++;
      });
      if (empty) empty.hidden = shown > 0;
    }
    chips.forEach(function (c) {
      c.addEventListener("click", function () {
        group = c.dataset.group;
        chips.forEach(function (x) { x.setAttribute("aria-pressed", String(x === c)); });
        apply();
      });
    });
    if (q) q.addEventListener("input", apply);
  }
  // desktop "The story" submenu closes on outside click and Escape
  var sub = document.querySelector(".nav details");
  if (sub) {
    document.addEventListener("click", function (e) { if (sub.open && !sub.contains(e.target)) sub.open = false; });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && sub.open) { sub.open = false; sub.querySelector("summary").focus(); } });
  }

  // mobile drawer (native <dialog>)
  var drawer = document.querySelector("[data-drawer]");
  var openBtn = document.querySelector("[data-menu-open]");
  if (drawer && openBtn && drawer.showModal) {
    openBtn.addEventListener("click", function () { drawer.showModal(); });
    drawer.querySelector("[data-menu-close]").addEventListener("click", function () { drawer.close(); });
    drawer.addEventListener("click", function (e) { if (e.target === drawer) drawer.close(); });
  }

  // image zoom on the case page
  var zoom = document.querySelector("[data-zoom]");
  if (zoom && zoom.showModal) {
    var zimg = zoom.querySelector("img");
    document.querySelectorAll("[data-zoom-src]").forEach(function (b) {
      b.addEventListener("click", function () {
        zimg.src = b.dataset.zoomSrc; zimg.alt = (b.querySelector("img") || {}).alt || "";
        zoom.showModal();
      });
    });
    zoom.querySelector("[data-zoom-close]").addEventListener("click", function () { zoom.close(); });
    zoom.addEventListener("click", function (e) { if (e.target === zoom || e.target === zimg) zoom.close(); });
  }

  // case page: highlight the chain link of the last step whose top has passed the middle of the screen
  var steps = document.querySelectorAll(".step[data-step]");
  var links = document.querySelectorAll(".chain a[data-step]");
  if (steps.length && links.length) {
    var ticking = false;
    function mark() {
      ticking = false;
      var cur = steps[0].dataset.step, line = Math.max(window.innerHeight * 0.45, 260);
      steps.forEach(function (st) { if (st.getBoundingClientRect().top <= line) cur = st.dataset.step; });
      links.forEach(function (a) {
        var on = a.dataset.step === cur;
        if (on && !a.classList.contains("active")) {          // keep it visible in the scrolling chain on phones
          var ul = a.closest("ul"); if (ul.scrollWidth > ul.clientWidth) ul.scrollLeft = a.parentNode.offsetLeft - 12;
        }
        a.classList.toggle("active", on);
      });
    }
    function schedule() { if (!ticking) { ticking = true; setTimeout(mark, 60); } }
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    document.addEventListener("load", schedule, true);       // lazy images change the layout under the reader
    mark();
  }
})();
