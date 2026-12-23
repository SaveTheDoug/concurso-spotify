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
    /* transform:none (não translateX(0)) com a gaveta aberta: qualquer
       transform no visualizador vira a referência do mini fixo dentro
       dele, e a posição em coordenadas da tela somava com o deslocamento
       da gaveta — o mini saía da tela ao arrastar/reabrir. Sem transform,
       o mini volta a ser fixo na tela, dentro do root p/ a tela cheia. */
    ".dgpdf.open{transform:none;visibility:visible}",
    ".dgpdf-head{display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid rgba(167,243,208,.16);flex-wrap:wrap}",
    ".dgpdf-head strong{font-size:15px;margin-right:auto;white-space:normal;overflow:visible;overflow-wrap:anywhere;line-height:1.25;min-width:120px;flex:1 1 220px}",
    ".dgpdf-head a,.dgpdf-head button{border:1px solid rgba(167,243,208,.16);background:rgba(255,255,255,.06);color:#4ade80;",
    " border-radius:999px;padding:8px 12px;font-weight:800;font-size:13px;white-space:nowrap;min-height:40px;cursor:pointer;",
    " font-family:inherit;text-decoration:none;display:inline-flex;align-items:center;justify-content:center}",
    ".dgpdf-head button:disabled{opacity:.4;cursor:default}",
    ".dgpdf-follow{color:#052e16!important;background:#22c55e!important;border-color:#22c55e!important}",
    ".dgpdf-follow[aria-pressed='true']{background:rgba(34,197,94,.18)!important;color:#4ade80!important}",
    ".dgpdf-follow[hidden]{display:none!important}",
    ".dgpdf-zoom{display:flex;align-items:center;gap:4px}",
    ".dgpdf-zoom button{min-width:40px;padding:8px 6px;font-size:16px}",
    ".dgpdf-zoom span{font-size:12.5px;color:#a9d6cb;min-width:44px;text-align:center;font-variant-numeric:tabular-nums}",
    ".dgpdf-bar{height:3px;background:rgba(255,255,255,.08);flex:none}",
    ".dgpdf-bar i{display:block;height:100%;width:0;background:#22c55e;transition:width .25s ease}",
    ".dgpdf-body{flex:1;display:flex;min-height:0;position:relative}",
    ".dgpdf-scroll{flex:1;min-width:0;overflow:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;",
    " background:#0a2e2c;padding:14px 12px 40px;scrollbar-width:none}",
    ".dgpdf-scroll::-webkit-scrollbar{width:0;height:12px}",
    ".dgpdf-scroll::-webkit-scrollbar-thumb{background:rgba(74,222,128,.45);border-radius:999px}",
    /* Barra de rolagem própria, larga e arrastável com dedo ou mouse.
       Fica numa faixa reservada à direita (fora da área das páginas),
       então não cobre o conteúdo. A nativa do Android é fina demais
       para navegar numa apostila de 100+ páginas. */
    ".dgpdf-rail{flex:none;width:34px;position:relative;background:#07211f;",
    " border-left:1px solid rgba(167,243,208,.14);touch-action:none;cursor:pointer;",
    " -webkit-tap-highlight-color:transparent;outline:none}",
    ".dgpdf-rail:focus-visible{box-shadow:inset 0 0 0 2px #4ade80}",
    ".dgpdf-rail-track{position:absolute;top:8px;bottom:8px;left:50%;width:6px;margin-left:-3px;",
    " border-radius:999px;background:rgba(255,255,255,.12)}",
    ".dgpdf-rail-thumb{position:absolute;left:50%;width:20px;margin-left:-10px;border-radius:999px;",
    " background:linear-gradient(180deg,#4ade80,#22c55e);box-shadow:0 2px 10px rgba(0,0,0,.45);",
    " display:flex;align-items:center;justify-content:center;min-height:56px}",
    ".dgpdf-rail-thumb::before{content:'';width:8px;height:22px;border-radius:2px;",
    " background:repeating-linear-gradient(180deg,rgba(5,46,22,.55) 0 2px,transparent 2px 6px)}",
    ".dgpdf-rail.dragging .dgpdf-rail-thumb,.dgpdf-rail:hover .dgpdf-rail-thumb{background:linear-gradient(180deg,#86efac,#4ade80)}",
    ".dgpdf-rail.off{opacity:.35;pointer-events:none}",
    ".dgpdf-rail-bubble{position:absolute;right:42px;transform:translateY(-50%);z-index:1001;",
    " background:rgba(4,20,20,.92);color:#d1fae5;border:1px solid rgba(167,243,208,.3);",
    " font-size:13px;font-weight:800;border-radius:999px;padding:6px 12px;white-space:nowrap;",
    " pointer-events:none;opacity:0;transition:opacity .15s ease;font-variant-numeric:tabular-nums}",
    ".dgpdf-rail-bubble.show{opacity:1}",
    "@media (max-width:520px){.dgpdf-rail{width:38px}.dgpdf-rail-thumb{width:22px;margin-left:-11px}",
    " .dgpdf-rail-bubble{right:46px}}",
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

  var root = null, backEl = null, scrollEl = null, railEl = null, thumbEl = null,
      bubbleEl = null, titleEl = null, barEl = null,
      pageEl = null, zoomEl = null, openTabEl = null, footOpenEl = null;
  var libPromise = null;
  var doc = null, docUrl = "", pages = [], observer = null;
  var zoom = 1, baseRatio = 1.4142, currentPage = 1, loadToken = 0;
  /* Acompanhamento automático dos slides: contexto vindo de quem abriu
     (plataforma-extra.js) com getState()/play() da aula. Ligado pelo
     botão "Seguir áudio" no topo; rolar na mão desliga e o botão vira
     "Retomar seguir". */
  var followBtn = null, hintEl = null;
  var followCtx = null, followOn = false, followTimer = null;
  var followManualOff = false;
  var programmaticUntil = 0, programmaticTop = -1;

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

    followBtn = el("button", "dgpdf-follow", "▶ Seguir áudio");
    followBtn.type = "button"; followBtn.hidden = true;
    followBtn.setAttribute("aria-pressed", "false");
    followBtn.setAttribute("aria-label", "Seguir o áudio: os slides avançam sozinhos conforme a aula");
    followBtn.title = "Os slides avançam sozinhos conforme o tempo da aula";
    followBtn.onclick = function () { setFollow(!followOn, false); };
    openTabEl = el("a", null, "Abrir em nova aba");
    openTabEl.target = "_blank"; openTabEl.rel = "noopener";
    var close = el("button", null, "✕"); close.type = "button";
    close.setAttribute("aria-label", "Fechar apostila");
    close.onclick = hide;
    head.appendChild(titleEl); head.appendChild(followBtn); head.appendChild(zoomBox);
    head.appendChild(openTabEl); head.appendChild(close);

    var bar = el("div", "dgpdf-bar"); barEl = el("i"); bar.appendChild(barEl);
    scrollEl = el("div", "dgpdf-scroll");
    var bodyEl = el("div", "dgpdf-body");
    railEl = el("div", "dgpdf-rail off");
    railEl.setAttribute("role", "slider");
    railEl.setAttribute("tabindex", "0");
    railEl.setAttribute("aria-label", "Barra de rolagem da apostila: arraste para navegar pelas páginas");
    railEl.setAttribute("aria-valuemin", "1");
    railEl.setAttribute("aria-valuemax", "1");
    railEl.setAttribute("aria-valuenow", "1");
    railEl.title = "Arraste para navegar pelas páginas";
    railEl.appendChild(el("div", "dgpdf-rail-track"));
    thumbEl = el("div", "dgpdf-rail-thumb");
    railEl.appendChild(thumbEl);
    bubbleEl = el("div", "dgpdf-rail-bubble", "");
    bodyEl.appendChild(scrollEl); bodyEl.appendChild(railEl);
    bodyEl.appendChild(bubbleEl);
    wireRail();

    var foot = el("div", "dgpdf-foot");
    pageEl = el("span", "dgpdf-pg", "");
    hintEl = el("span", null, "Role para ler · toque duas vezes para ampliar");
    var hint = hintEl;
    footOpenEl = el("a", null, "Abrir em nova aba");
    footOpenEl.target = "_blank"; footOpenEl.rel = "noopener";
    foot.appendChild(pageEl); foot.appendChild(hint); foot.appendChild(footOpenEl);

    root.appendChild(head); root.appendChild(bar);
    root.appendChild(bodyEl); root.appendChild(foot);
    document.body.appendChild(root);

    var ticking = false;
    scrollEl.addEventListener("scroll", function () {
      /* Rolagem que não foi o acompanhamento: desliga o seguir. */
      if (followOn && Date.now() > programmaticUntil &&
          Math.abs(scrollEl.scrollTop - programmaticTop) > 6) {
        setFollow(false, true);
      }
      if (ticking) return; ticking = true;
      requestAnimationFrame(function () { ticking = false; trackPage(); syncRail(); });
    }, { passive: true });
    ["wheel", "touchmove"].forEach(function (ev) {
      scrollEl.addEventListener(ev, function () {
        if (followOn) setFollow(false, true);
      }, { passive: true });
    });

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



  /* ---- Barra de rolagem larga à direita ---- */
  function railGeom() {
    var railH = railEl ? railEl.clientHeight : 0;
    var viewH = scrollEl ? scrollEl.clientHeight : 0;
    var totalH = scrollEl ? scrollEl.scrollHeight : 0;
    var maxTop = Math.max(0, totalH - viewH);
    var trackH = Math.max(0, railH - 16); /* respiro de 8px em cima/baixo */
    var thumbH = maxTop > 0 && totalH > 0
      ? Math.max(56, Math.min(trackH, trackH * viewH / totalH))
      : trackH;
    return { railH: railH, trackH: trackH, thumbH: thumbH, maxTop: maxTop };
  }

  function syncRail() {
    if (!railEl || !thumbEl || !scrollEl) return;
    var g = railGeom();
    if (!g.railH || g.maxTop <= 0 || !pages.length) {
      railEl.classList.add("off");
      thumbEl.style.height = Math.max(56, g.trackH) + "px";
      thumbEl.style.top = "8px";
      return;
    }
    railEl.classList.remove("off");
    var frac = Math.min(1, Math.max(0, scrollEl.scrollTop / g.maxTop));
    var top = 8 + frac * Math.max(0, g.trackH - g.thumbH);
    thumbEl.style.height = g.thumbH + "px";
    thumbEl.style.top = top + "px";
    railEl.setAttribute("aria-valuemax", String(pages.length));
    railEl.setAttribute("aria-valuenow", String(currentPage));
    railEl.setAttribute("aria-valuetext",
      "Página " + currentPage + " de " + pages.length);
    if (bubbleEl) {
      bubbleEl.textContent = "Página " + currentPage + " de " + pages.length;
      bubbleEl.style.top = (top + g.thumbH / 2) + "px";
    }
  }

  function railScrollTo(clientY, grabOffset) {
    var g = railGeom();
    if (g.maxTop <= 0 || !railEl.getBoundingClientRect) return;
    var rect = railEl.getBoundingClientRect();
    var travel = Math.max(1, g.trackH - g.thumbH);
    var thumbTop = clientY - rect.top - grabOffset;
    var frac = Math.min(1, Math.max(0, (thumbTop - 8) / travel));
    scrollEl.scrollTop = frac * g.maxTop;
    trackPage();
    syncRail();
  }

  function wireRail() {
    var dragging = false, grabOffset = 0, bubbleT = null;
    function showBubble() {
      if (!bubbleEl) return;
      bubbleEl.classList.add("show");
      clearTimeout(bubbleT);
    }
    function hideBubbleSoon() {
      clearTimeout(bubbleT);
      bubbleT = setTimeout(function () {
        if (bubbleEl && !dragging) bubbleEl.classList.remove("show");
      }, 700);
    }
    railEl.addEventListener("pointerdown", function (e) {
      var g = railGeom();
      if (g.maxTop <= 0) return;
      e.preventDefault();
      if (followOn) setFollow(false, true); /* arrastar é rolar na mão */
      var rect = railEl.getBoundingClientRect();
      var thumbTop = parseFloat(thumbEl.style.top || "8") || 8;
      var y = e.clientY - rect.top;
      /* Pegou no polegar: mantém onde pegou. Pegou na trilha: o
         polegar pula centrado no dedo e já segue arrastando. */
      grabOffset = (y >= thumbTop && y <= thumbTop + g.thumbH)
        ? y - thumbTop : g.thumbH / 2;
      dragging = true;
      railEl.classList.add("dragging");
      showBubble();
      if (railEl.setPointerCapture) {
        try { railEl.setPointerCapture(e.pointerId); } catch (err) {}
      }
      railScrollTo(e.clientY, grabOffset);
    });
    railEl.addEventListener("pointermove", function (e) {
      if (!dragging) return;
      e.preventDefault();
      railScrollTo(e.clientY, grabOffset);
    });
    function endDrag() {
      if (!dragging) return;
      dragging = false;
      railEl.classList.remove("dragging");
      hideBubbleSoon();
    }
    railEl.addEventListener("pointerup", endDrag);
    railEl.addEventListener("pointercancel", endDrag);
    railEl.addEventListener("keydown", function (e) {
      if (!pages.length) return;
      var alvo = null;
      if (e.key === "ArrowDown" || e.key === "PageDown") alvo = currentPage + 1;
      else if (e.key === "ArrowUp" || e.key === "PageUp") alvo = currentPage - 1;
      else if (e.key === "Home") alvo = 1;
      else if (e.key === "End") alvo = pages.length;
      if (alvo == null) return;
      e.preventDefault();
      if (followOn) setFollow(false, true);
      alvo = Math.min(pages.length, Math.max(1, alvo));
      var w = pages[alvo - 1] && pages[alvo - 1].wrap;
      if (w) {
        programmaticTop = Math.max(0, w.offsetTop - 14);
        programmaticUntil = Date.now() + 900;
        scrollEl.scrollTop = programmaticTop;
        trackPage(); syncRail(); showBubble(); hideBubbleSoon();
      }
    });
  }

  function fmtClock(sec) {
    sec = Math.max(0, Math.floor(sec || 0));
    return Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0");
  }

  /* Página-alvo para um tempo da aula. Com slidesSeg (tempo impresso
     no marcador de cada página do PDF), vale a página cujo tempo já
     chegou e cuja próxima ainda não chegou — varredura em ordem, sem
     proporcionalidade (era ela que mandava 47:59 do piloto para a
     página de ≈40:10). Sem tempos de slide, capítulos ancoram; sem
     capítulos, estimativa proporcional (rotulada no rodapé). */
  function followPageFor(pos, dur, caps, numPages, slides) {
    if (!numPages || numPages < 1) return 1;
    pos = Math.max(0, pos || 0);
    var seg = (slides || []).filter(function (t) {
      return isFinite(t) && t >= 0;
    });
    if (seg.length >= 3) {
      var limite = Math.min(numPages, slides.length);
      var pagina = 1;
      while (pagina < limite && isFinite(slides[pagina]) &&
             slides[pagina] <= pos) pagina++;
      return pagina;
    }
    if (!dur || dur <= 0) return 1;
    pos = Math.min(pos, dur);
    var list = (caps || []).filter(function (c) {
      return c && isFinite(c.seg) && c.seg >= 0;
    }).sort(function (a, b) { return a.seg - b.seg; });
    if (list.length >= 2) {
      var idx = 0;
      for (var i = 0; i < list.length; i++) {
        if (list[i].seg <= pos) idx = i; else break;
      }
      var start = list[idx].seg;
      var end = idx + 1 < list.length ? list[idx + 1].seg : dur;
      if (end <= start) end = start + 1;
      var fracCap = Math.min(1, Math.max(0, (pos - start) / (end - start)));
      var pageStart = 1 + (numPages - 1) * (start / dur);
      var pageEnd = 1 + (numPages - 1) * (Math.min(end, dur) / dur);
      var page = Math.round(pageStart + (pageEnd - pageStart) * fracCap);
      return Math.min(numPages, Math.max(1, page));
    }
    return Math.min(numPages, Math.max(1,
      1 + Math.floor((pos / dur) * numPages)));
  }

  function followState() {
    if (!followCtx || !followCtx.getState) return null;
    try { return followCtx.getState() || null; } catch (e) { return null; }
  }

  function followTick() {
    if (!followOn || !root || !root.classList.contains("open")) return;
    var st = followState();
    if (!st) return;
    var caps = st.capitulos || [];
    var slides = st.slides || [];
    var temSlides = slides.filter(function (t) {
      return isFinite(t) && t >= 0;
    }).length >= 3;
    var temCaps = caps.filter(function (c) {
      return c && isFinite(c.seg);
    }).length >= 2;
    if (hintEl) {
      hintEl.textContent = temSlides
        ? "Seguindo o áudio pelos tempos dos slides · role para pausar o acompanhamento"
        : temCaps
        ? "Seguindo o áudio pelos capítulos da aula · role para pausar o acompanhamento"
        : "Seguindo o áudio (estimativa proporcional) · role para pausar o acompanhamento";
    }
    if (!pages.length) return;
    var target = followPageFor(st.pos, st.dur, caps, pages.length, slides);
    if (target === currentPage) return;
    var w = pages[target - 1] && pages[target - 1].wrap;
    if (!w) return;
    var top = Math.max(0, w.offsetTop - 14);
    programmaticTop = top;
    programmaticUntil = Date.now() + 900;
    scrollEl.scrollTop = top;
    trackPage();
  }

  function setFollow(on, manual) {
    followOn = !!on && !!followCtx;
    if (followOn) {
      followManualOff = false;
      if (followCtx.play) { try { followCtx.play(); } catch (e) {} }
      if (!followTimer) followTimer = setInterval(followTick, 500);
      followTick();
    } else {
      if (manual) followManualOff = true;
      if (followTimer) { clearInterval(followTimer); followTimer = null; }
      if (hintEl) {
        hintEl.textContent = followCtx
          ? (followManualOff
              ? "Acompanhamento pausado · toque em Retomar seguir para voltar"
              : "Role para ler · ▶ Seguir áudio avança os slides com a aula")
          : "Role para ler · toque duas vezes para ampliar";
      }
    }
    if (followBtn) {
      followBtn.hidden = !followCtx;
      followBtn.setAttribute("aria-pressed", followOn ? "true" : "false");
      followBtn.textContent = followOn
        ? "● Seguindo áudio"
        : (followManualOff ? "▶ Retomar seguir" : "▶ Seguir áudio");
    }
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
    syncRail();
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
    if (w) {
      programmaticTop = w.offsetTop + a.frac * w.offsetHeight;
      programmaticUntil = Date.now() + 900;
      scrollEl.scrollTop = programmaticTop;
    }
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
    syncRail();
  }

  function showMessage(title, body, url, retry) {
    scrollEl.innerHTML = "";
    if (railEl) railEl.classList.add("off");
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
      programmaticTop = saved > 1 && w ? w.offsetTop - 14 : 0;
      programmaticUntil = Date.now() + 900;
      scrollEl.scrollTop = programmaticTop;
      trackPage();
      if (followOn) followTick();
    });
  }

  function open(url, title, opts) {
    build();
    dockMini();
    /* Contexto de acompanhamento (só slides de aula): sem ele o botão
       Seguir áudio some (apostila/roteiro). Trocar de documento desliga. */
    var novoCtx = opts && opts.follow ? opts.follow : null;
    if (novoCtx !== followCtx) {
      followCtx = novoCtx;
      followManualOff = false;
      setFollow(false, false);
    } else if (followBtn) {
      followBtn.hidden = !followCtx;
    }
    titleEl.textContent = title || "Apostila";
    titleEl.title = titleEl.textContent;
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
    setFollow(false, false);
    followManualOff = false;
    if (followBtn) followBtn.textContent = "▶ Seguir áudio";
    root.classList.remove("open");
    if (backEl) backEl.classList.remove("open");
    document.body.classList.remove("dg-pdf-open");
    root.setAttribute("aria-hidden", "true");
    if (document.fullscreenElement) document.exitFullscreen();
  }

  window.DGPdf = { open: open, close: hide, _rail: { sync: syncRail, geom: railGeom },
    _follow: { pageFor: followPageFor, tick: followTick,
      set: setFollow,
      state: function () { return { on: followOn,
        manualOff: followManualOff, hasCtx: !!followCtx,
        btnHidden: followBtn ? !!followBtn.hidden : null,
        btnText: followBtn ? followBtn.textContent : null,
        hint: hintEl ? hintEl.textContent : null,
        currentPage: currentPage, numPages: pages.length }; } } };
})();
