/* ============================================================
   Plataforma DG Concursos — visualizador de apostila embutido
   ------------------------------------------------------------
   Por que existe: o Chrome no Android/tablet NÃO renderiza PDF
   dentro de <iframe> (mostra só um botão "Abrir"). Aqui o PDF é
   desenhado página a página em <canvas> com o PDF.js, então a
   apostila abre de ladinho, ao lado do player, sem parar o áudio.

   Uso:  DGPdf.open("apostila-ipa-sp.pdf", "Apostila · IPA-SP")
   A biblioteca só é baixada no primeiro clique. Se algo falhar
   (sem internet, CDN fora do ar), cai para "abrir em nova aba".
   ============================================================ */
(function () {
  "use strict";

  var CDN = "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174";
  var CDN_FALLBACK = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174";

  var CSS = [
    ".dgpdf-back{position:fixed;inset:0;z-index:79;background:rgba(2,10,8,.5);",
    " opacity:0;visibility:hidden;transition:opacity .25s ease}",
    ".dgpdf-back.open{opacity:1;visibility:visible}",
    ".dgpdf{position:fixed;inset:0 0 0 auto;z-index:80;width:min(840px,94vw);background:#062023;",
    " border-left:1px solid rgba(167,243,208,.16);box-shadow:-24px 0 60px rgba(0,0,0,.55);",
    " display:flex;flex-direction:column;transform:translateX(105%);transition:transform .3s ease;visibility:hidden;",
    " font-family:Inter,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;color:#f2fdf9}",
    ".dgpdf.open{transform:translateX(0);visibility:visible}",
    ".dgpdf-head{display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid rgba(167,243,208,.16);flex-wrap:wrap}",
    ".dgpdf-head strong{font-size:15px;margin-right:auto;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:120px;flex:1}",
    ".dgpdf-head a,.dgpdf-head button{border:1px solid rgba(167,243,208,.16);background:rgba(255,255,255,.06);color:#4ade80;",
    " border-radius:999px;padding:8px 12px;font-weight:800;font-size:13px;white-space:nowrap;min-height:40px;cursor:pointer;",
    " font-family:inherit;text-decoration:none;display:inline-flex;align-items:center;justify-content:center}",
    ".dgpdf-head button:disabled{opacity:.4;cursor:default}",
    ".dgpdf-zoom{display:flex;align-items:center;gap:4px}",
    ".dgpdf-zoom button{min-width:40px;padding:8px 6px;font-size:16px}",
    ".dgpdf-zoom span{font-size:12.5px;color:#a9d6cb;min-width:44px;text-align:center;font-variant-numeric:tabular-nums}",
    ".dgpdf-bar{height:3px;background:rgba(255,255,255,.08);flex:none}",
    ".dgpdf-bar i{display:block;height:100%;width:0;background:#22c55e;transition:width .25s ease}",
    ".dgpdf-scroll{flex:1;overflow:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;",
    " background:#0a2e2c;padding:14px 12px 40px;scrollbar-width:thin}",
    ".dgpdf-page{margin:0 auto 14px;background:#fff;border-radius:4px;overflow:hidden;",
    " box-shadow:0 10px 30px rgba(0,0,0,.45);position:relative}",
    ".dgpdf-page canvas{display:block;width:100%;height:100%}",
    ".dgpdf-page .dgpdf-num{position:absolute;right:8px;bottom:8px;background:rgba(4,20,20,.72);color:#d1fae5;",
    " font-size:11.5px;font-weight:700;border-radius:999px;padding:3px 9px;pointer-events:none}",
    ".dgpdf-msg{max-width:440px;margin:12vh auto 0;text-align:center;color:#a9d6cb;line-height:1.6;padding:0 16px}",
    ".dgpdf-msg b{color:#f2fdf9;display:block;font-size:17px;margin-bottom:6px}",
    ".dgpdf-msg a,.dgpdf-msg button{display:inline-flex;margin:14px 6px 0;border:0;border-radius:999px;padding:11px 18px;",
    " background:#22c55e;color:#052e16;font-weight:850;font-size:14px;cursor:pointer;font-family:inherit;text-decoration:none}",
    ".dgpdf-msg button{background:rgba(255,255,255,.1);color:#f2fdf9}",
    ".dgpdf-foot{color:#a9d6cb;font-size:13px;padding:9px 14px;border-top:1px solid rgba(167,243,208,.16);",
    " display:flex;gap:10px;align-items:center;flex-wrap:wrap}",
    ".dgpdf-foot .dgpdf-pg{font-variant-numeric:tabular-nums;font-weight:750;color:#f2fdf9}",
    ".dgpdf-foot a{color:#4ade80;font-weight:800;text-decoration:none;margin-left:auto}",
    "@media (prefers-reduced-motion:reduce){.dgpdf,.dgpdf-back{transition:none}}"
  ].join("\n");

  var root = null, backEl = null, scrollEl = null, titleEl = null, barEl = null,
      pageEl = null, zoomEl = null, openTabEl = null, footOpenEl = null;
  var libPromise = null;
  var doc = null, docUrl = "", pages = [], observer = null;
  var zoom = 1, baseRatio = 1.4142, currentPage = 1, loadToken = 0;

  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }

  /* Mini quadradinho do player (criado pelo plataforma-extra.js no body)
     precisa morar DENTRO do visualizador: em tela cheia o navegador só
     desenha a subárvore do elemento fullscreen, então um popup fora dele
     some atrás dos slides, por maior que seja o z-index. Dentro do root
     ele aparece com e sem tela cheia. Ao fechar, fica guardado aqui
     dentro (root oculto) e reaparece na próxima abertura. */
  function dockMini() {
    if (!root) return;
    var mini = document.getElementById("dgPdfMini");
    if (mini && mini.parentNode !== root) root.appendChild(mini);
  }

  function build() {
    if (root) return;
    var style = el("style"); style.textContent = CSS;
    document.head.appendChild(style);

    /* Fundo fora dos slides: tocar/clicar nele fecha (sem precisar do X) */
    backEl = el("div", "dgpdf-back");
    backEl.setAttribute("aria-hidden", "true");
    backEl.addEventListener("click", hide);
    document.body.appendChild(backEl);

    root = el("aside", "dgpdf");
    root.setAttribute("aria-label", "Apostila em PDF");
    root.setAttribute("aria-hidden", "true");

    var head = el("div", "dgpdf-head");
    titleEl = el("strong", null, "Apostila");
    var zoomBox = el("div", "dgpdf-zoom");
    var zOut = el("button", null, "−"); zOut.type = "button";
    zOut.setAttribute("aria-label", "Diminuir zoom");
    zoomEl = el("span", null, "100%");
    var zIn = el("button", null, "+"); zIn.type = "button";
    zIn.setAttribute("aria-label", "Aumentar zoom");
    var zFit = el("button", null, "Ajustar"); zFit.type = "button";
    zFit.setAttribute("aria-label", "Ajustar à largura");
    zOut.onclick = function () { setZoom(zoom / 1.25); };
    zIn.onclick = function () { setZoom(zoom * 1.25); };
    zFit.onclick = function () { setZoom(1); };
    var zFull = el("button", null, "⛶"); zFull.type = "button";
    zFull.setAttribute("aria-label", "Tela cheia");
    zFull.title = "Tela cheia";
    zFull.onclick = function () {
      dockMini(); /* garante o popup dentro antes de entrar em tela cheia */
      if (document.fullscreenElement) document.exitFullscreen();
      else if (root.requestFullscreen) root.requestFullscreen();
    };
    zoomBox.appendChild(zOut); zoomBox.appendChild(zoomEl);
    zoomBox.appendChild(zIn); zoomBox.appendChild(zFit);
    zoomBox.appendChild(zFull);

    openTabEl = el("a", null, "Abrir em nova aba");
    openTabEl.target = "_blank"; openTabEl.rel = "noopener";
    var close = el("button", null, "✕"); close.type = "button";
    close.setAttribute("aria-label", "Fechar apostila");
    close.onclick = hide;
    head.appendChild(titleEl); head.appendChild(zoomBox);
    head.appendChild(openTabEl); head.appendChild(close);

    var bar = el("div", "dgpdf-bar"); barEl = el("i"); bar.appendChild(barEl);
    scrollEl = el("div", "dgpdf-scroll");

    var foot = el("div", "dgpdf-foot");
    pageEl = el("span", "dgpdf-pg", "");
    var hint = el("span", null, "Role para ler · toque duas vezes para ampliar");
    footOpenEl = el("a", null, "Abrir em nova aba");
    footOpenEl.target = "_blank"; footOpenEl.rel = "noopener";
    foot.appendChild(pageEl); foot.appendChild(hint); foot.appendChild(footOpenEl);

    root.appendChild(head); root.appendChild(bar);
    root.appendChild(scrollEl); root.appendChild(foot);
    document.body.appendChild(root);

    var ticking = false;
    scrollEl.addEventListener("scroll", function () {
      if (ticking) return; ticking = true;
      requestAnimationFrame(function () { ticking = false; trackPage(); });
    }, { passive: true });

    var lastTap = 0;
    scrollEl.addEventListener("dblclick", function () {
      setZoom(zoom > 1.05 ? 1 : 1.8);
    });
    scrollEl.addEventListener("touchend", function (e) {
      if (e.changedTouches.length !== 1) return;
      var now = Date.now();
      if (now - lastTap < 320) setZoom(zoom > 1.05 ? 1 : 1.8);
      lastTap = now;
    }, { passive: true });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && root.classList.contains("open")) hide();
    });
    var resizeT = null;
    window.addEventListener("resize", function () {
      if (!root.classList.contains("open") || !doc) return;
      clearTimeout(resizeT);
      resizeT = setTimeout(function () { layout(true); }, 250);
    });
  }

  function loadLib() {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    if (libPromise) return libPromise;
    libPromise = new Promise(function (resolve, reject) {
      function attempt(src, worker, next) {
        var s = document.createElement("script");
        s.src = src; s.async = true;
        s.onload = function () {
          if (window.pdfjsLib) {
            window.pdfjsLib.GlobalWorkerOptions.workerSrc = worker;
            resolve(window.pdfjsLib);
          } else next();
        };
        s.onerror = next;
        document.head.appendChild(s);
      }
      attempt(CDN + "/build/pdf.min.js", CDN + "/build/pdf.worker.min.js", function () {
        attempt(CDN_FALLBACK + "/pdf.min.js", CDN_FALLBACK + "/pdf.worker.min.js", function () {
          libPromise = null;
          reject(new Error("pdf.js não carregou"));
        });
      });
    });
    return libPromise;
  }

  function pageWidth() {
    return Math.max(260, (scrollEl.clientWidth - 24) * zoom);
  }

  function layout(keepAnchor) {
    if (!pages.length) return;
    var anchor = keepAnchor ? anchorInfo() : null;
    var w = pageWidth();
    pages.forEach(function (p) {
      p.wrap.style.width = w + "px";
      p.wrap.style.height = Math.round(w * (p.ratio || baseRatio)) + "px";
      if (p.renderedZoom !== zoom) p.dirty = true;
    });
    zoomEl.textContent = Math.round(zoom * 100) + "%";
    if (anchor) restoreAnchor(anchor);
    refreshVisible();
  }

  function anchorInfo() {
    var top = scrollEl.scrollTop;
    for (var i = 0; i < pages.length; i++) {
      var w = pages[i].wrap;
      if (w.offsetTop + w.offsetHeight > top) {
        return { page: i, frac: (top - w.offsetTop) / Math.max(1, w.offsetHeight) };
      }
    }
    return { page: 0, frac: 0 };
  }
  function restoreAnchor(a) {
    var w = pages[a.page] && pages[a.page].wrap;
    if (w) scrollEl.scrollTop = w.offsetTop + a.frac * w.offsetHeight;
  }

  function setZoom(z) {
    zoom = Math.min(3, Math.max(0.5, z));
    layout(true);
  }

  function refreshVisible() {
    /* Redesenha na hora o que está perto da tela (ex.: depois do zoom,
       quando o IntersectionObserver não dispara de novo). */
    var top = scrollEl.scrollTop - 650;
    var bottom = scrollEl.scrollTop + scrollEl.clientHeight + 650;
    pages.forEach(function (p) {
      if (p.dirty && p.wrap.offsetTop + p.wrap.offsetHeight > top &&
          p.wrap.offsetTop < bottom) renderPage(p);
    });
  }

  function renderPage(p) {
    if (!doc || p.rendering || !p.dirty) return;
    p.rendering = true;
    var myZoom = zoom;
    doc.getPage(p.n).then(function (page) {
      var vp1 = page.getViewport({ scale: 1 });
      p.ratio = vp1.height / vp1.width;
      var cssW = pageWidth();
      p.wrap.style.height = Math.round(cssW * p.ratio) + "px";
      var dpr = Math.min(window.devicePixelRatio || 1, 1.6);
      var scale = (cssW / vp1.width) * dpr;
      var vp = page.getViewport({ scale: scale });
      var canvas = p.canvas;
      canvas.width = Math.floor(vp.width);
      canvas.height = Math.floor(vp.height);
      var task = page.render({ canvasContext: canvas.getContext("2d"), viewport: vp });
      p.task = task;
      return task.promise.then(function () {
        p.renderedZoom = myZoom; p.failedZoom = 0;
        if (zoom === myZoom) p.dirty = false;
      });
    }).catch(function () {
        p.failedZoom = myZoom; /* erro pontual: tenta de novo ao rolar */
      })
      .then(function () {
        p.rendering = false;
        if (p.dirty && p.failedZoom !== zoom) refreshVisible();
      });
  }

  function trackPage() {
    if (!pages.length) return;
    var mid = scrollEl.scrollTop + scrollEl.clientHeight * 0.35;
    var cur = 1;
    for (var i = 0; i < pages.length; i++) {
      if (pages[i].wrap.offsetTop <= mid) cur = i + 1; else break;
    }
    if (cur !== currentPage) {
      currentPage = cur;
      try { localStorage.setItem("dg-pdf-page:" + docUrl, String(cur)); } catch (e) {}
    }
    pageEl.textContent = "Página " + cur + " de " + pages.length;
  }

  function showMessage(title, body, url, retry) {
    scrollEl.innerHTML = "";
    var box = el("div", "dgpdf-msg");
    box.appendChild(el("b", null, title));
    box.appendChild(el("span", null, body));
    box.appendChild(el("br"));
    var a = el("a", null, "Abrir apostila em nova aba");
    a.href = url; a.target = "_blank"; a.rel = "noopener";
    box.appendChild(a);
    if (retry) {
      var b = el("button", null, "Tentar de novo"); b.type = "button";
      b.onclick = function () { load(url, true); };
      box.appendChild(b);
    }
    scrollEl.appendChild(box);
  }

  function load(url, force) {
    var token = ++loadToken;
    barEl.style.width = "8%";
    showMessage("Carregando a apostila…",
      "Baixando o PDF para ler aqui do lado, sem parar o áudio.", url, false);
    loadLib().then(function (pdfjs) {
      if (token !== loadToken) return;
      var task = pdfjs.getDocument({
        url: url,
        cMapUrl: CDN + "/cmaps/", cMapPacked: true,
        standardFontDataUrl: CDN + "/standard_fonts/"
      });
      task.onProgress = function (pr) {
        if (token !== loadToken || !pr.total) return;
        barEl.style.width = Math.min(96, 8 + (pr.loaded / pr.total) * 88) + "%";
      };
      return task.promise;
    }).then(function (pdf) {
      if (!pdf || token !== loadToken) return;
      doc = pdf; docUrl = url;
      return pdf.getPage(1).then(function (first) {
        if (token !== loadToken) return;
        var vp = first.getViewport({ scale: 1 });
        baseRatio = vp.height / vp.width;
        buildPages(pdf.numPages);
        barEl.style.width = "100%";
        setTimeout(function () { barEl.style.width = "0"; }, 600);
      });
    }).catch(function () {
      if (token !== loadToken) return;
      barEl.style.width = "0";
      showMessage("Não consegui abrir aqui dentro",
        "Pode ser a internet ou o PDF ainda subindo. A apostila continua disponível em nova aba.",
        url, true);
    });
  }

  function buildPages(num) {
    scrollEl.innerHTML = "";
    pages = [];
    if (observer) observer.disconnect();
    observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var p = pages[+en.target.dataset.n - 1];
        if (!p) return;
        if (en.isIntersecting) {
          renderPage(p);
        } else if (p.renderedZoom && !p.rendering) {
          /* Página longe da tela: libera o canvas da memória (apostila
             longa no tablet) e redesenha quando voltar para perto. */
          p.canvas.width = 0; p.canvas.height = 0;
          p.renderedZoom = 0; p.dirty = true;
        }
      });
    }, { root: scrollEl, rootMargin: "650px 0px" });

    for (var i = 1; i <= num; i++) {
      var wrap = el("div", "dgpdf-page");
      wrap.dataset.n = i;
      var canvas = el("canvas");
      canvas.setAttribute("aria-label", "Página " + i);
      var numEl = el("span", "dgpdf-num", i + " / " + num);
      wrap.appendChild(canvas); wrap.appendChild(numEl);
      scrollEl.appendChild(wrap);
      var p = { n: i, wrap: wrap, canvas: canvas, ratio: baseRatio,
                dirty: true, rendering: false, renderedZoom: 0 };
      pages.push(p);
      observer.observe(wrap);
    }
    layout(false);

    var saved = 1;
    try { saved = parseInt(localStorage.getItem("dg-pdf-page:" + docUrl) || "1", 10) || 1; }
    catch (e) {}
    saved = Math.min(Math.max(1, saved), num);
    currentPage = saved;
    requestAnimationFrame(function () {
      var w = pages[saved - 1] && pages[saved - 1].wrap;
      scrollEl.scrollTop = saved > 1 && w ? w.offsetTop - 14 : 0;
      trackPage();
    });
  }

  function open(url, title) {
    build();
    dockMini();
    titleEl.textContent = title || "Apostila";
    openTabEl.href = url;
    footOpenEl.href = url;
    root.classList.add("open");
    if (backEl) backEl.classList.add("open");
    document.body.classList.add("dg-pdf-open");
    root.setAttribute("aria-hidden", "false");
    if (doc && docUrl === url && pages.length) {
      layout(true); /* já estava aberta: só mostra de novo, na mesma página */
      return;
    }
    zoom = 1; zoomEl.textContent = "100%";
    pageEl.textContent = "";
    load(url, false);
  }

  function hide() {
    if (!root) return;
    root.classList.remove("open");
    if (backEl) backEl.classList.remove("open");
    document.body.classList.remove("dg-pdf-open");
    root.setAttribute("aria-hidden", "true");
    if (document.fullscreenElement) document.exitFullscreen();
  }

  window.DGPdf = { open: open, close: hide };
})();
