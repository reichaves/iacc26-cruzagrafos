/* Presentation mode: the 9 slides of the deck as images, with clickable links, presenter
   notes (N), full-screen QR (Q), full screen (F), arrows/space, swipe and #n deep links.
   Data comes from present-<lang>.js (window.PRESENT), so it runs from file:// with no network. */
(function () {
  "use strict";
  var P = window.PRESENT, T = P.ui;
  var stage = document.getElementById("stage"), img = document.getElementById("slide-img");
  var layer = document.getElementById("links"), notes = document.getElementById("notes");
  var count = document.getElementById("count"), qr = document.getElementById("qr");
  var i = 0;

  function clamp(n) { return Math.max(0, Math.min(P.slides.length - 1, n)); }
  function show(n, push) {
    i = clamp(n);
    var s = P.slides[i];
    img.src = s.src; img.alt = s.alt;
    layer.innerHTML = "";
    (s.links || []).forEach(function (l) {
      var a = document.createElement("a");
      a.href = l.href; a.target = "_blank"; a.rel = "noopener"; a.className = "hot";
      a.style.left = l.x + "%"; a.style.top = l.y + "%"; a.style.width = l.w + "%"; a.style.height = l.h + "%";
      a.setAttribute("aria-label", l.label);
      layer.appendChild(a);
    });
    notes.querySelector(".notes-body").innerHTML = s.notes || "<p>" + T.noNotes + "</p>";
    count.textContent = (i + 1) + " / " + P.slides.length;
    if (push !== false) history.replaceState(null, "", "#" + (i + 1));
    var nx = P.slides[i + 1];
    if (nx) { var pre = new Image(); pre.src = nx.src; }
  }
  function toggle(el) {
    el.hidden = !el.hidden;
    if (el === notes) document.body.classList.toggle("notes-open", !el.hidden);
  }
  function full() {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (stage.parentNode.requestFullscreen) stage.parentNode.requestFullscreen();
  }

  document.addEventListener("keydown", function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    var k = e.key;
    if (k === "ArrowRight" || k === "PageDown" || k === " ") { show(i + 1); e.preventDefault(); }
    else if (k === "ArrowLeft" || k === "PageUp") { show(i - 1); e.preventDefault(); }
    else if (k === "Home") show(0);
    else if (k === "End") show(P.slides.length - 1);
    else if ((k === "n" || k === "N") && !document.getElementById("btn-notes").hidden) toggle(notes);
    else if (k === "q" || k === "Q") toggle(qr);
    else if (k === "f" || k === "F") full();
    else if (k === "Escape") { qr.hidden = true; }
  });
  document.getElementById("prev").onclick = function () { show(i - 1); };
  document.getElementById("next").onclick = function () { show(i + 1); };
  document.getElementById("btn-notes").onclick = function () { toggle(notes); };
  document.getElementById("btn-qr").onclick = function () { toggle(qr); };
  document.getElementById("btn-full").onclick = full;
  qr.onclick = function () { qr.hidden = true; };

  var x0 = null;
  stage.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; }, { passive: true });
  stage.addEventListener("touchend", function (e) {
    if (x0 === null) return;
    var dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 40) show(i + (dx < 0 ? 1 : -1));
  });
  window.addEventListener("hashchange", function () { show(parseInt(location.hash.slice(1), 10) - 1 || 0, false); });

  show((parseInt(location.hash.slice(1), 10) || 1) - 1, false);
})();
