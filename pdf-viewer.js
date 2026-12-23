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
    /* Cabeçalho fino (23/12/2026): no celular eram 3 fileiras de botão
       grande comendo um quarto da tela em tela cheia. Agora são duas
       linhas finas: título truncado + fechar, e a fileira de controles
       com ícones pequenos. No desktop, uma linha só. */
    ".dgpdf-head{display:flex;align-items:center;gap:6px;padding:7px 10px;border-bottom:1px solid rgba(167,243,208,.16);flex:none}",
    ".dgpdf-head strong{font-size:14px;margin-right:auto;white-space:nowrap;overflow:hidden;",
    " text-overflow:ellipsis;line-height:1.25;min-width:0;flex:1 1 auto}",
    ".dgpdf-tools{display:flex;align-items:center;gap:5px;flex:none}",
    ".dgpdf-head a,.dgpdf-head button{border:1px solid rgba(167,243,208,.16);background:rgba(255,255,255,.06);color:#4ade80;",
    " border-radius:999px;padding:0 10px;font-weight:800;font-size:12.5px;white-space:nowrap;min-height:34px;height:34px;cursor:pointer;",
    " font-family:inherit;text-decoration:none;display:inline-flex;align-items:center;justify-content:center;flex:none}",
    ".dgpdf-head .dgpdf-ico{min-width:34px;padding:0 6px;font-size:15px}",
    ".dgpdf-head button:disabled{opacity:.4;cursor:default}",
    ".dgpdf-follow{color:#052e16!important;background:#22c55e!important;border-color:#22c55e!important}",
    ".dgpdf-follow[aria-pressed='true']{background:rgba(34,197,94,.18)!important;color:#4ade80!important}",
    ".dgpdf-follow[hidden]{display:none!important}",
    ".dgpdf-zoom{display:flex;align-items:center;gap:3px}",
    ".dgpdf-zoom button{min-width:32px;padding:0 4px;font-size:15px}",
    ".dgpdf-zoom span{font-size:12px;color:#a9d6cb;min-width:38px;text-align:center;font-variant-numeric:tabular-nums}",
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
    "@media (max-width:640px){.dgpdf{width:100vw}.dgpdf-head{flex-wrap:wrap;padding:6px 8px 5px;row-gap:4px}",
    " .dgpdf-head strong{font-size:13px;flex:1 1 calc(100% - 42px)}",
    " .dgpdf-tools{order:3;flex:1 1 100%;justify-content:flex-start}",
    " .dgpdf-head a,.dgpdf-head button{min-height:32px;height:32px;padding:0 8px;font-size:12px}",
    " .dgpdf-head .dgpdf-ico{min-width:32px;font-size:14px}",
    " .dgpdf-zoom button{min-width:30px}.dgpdf-zoom span{min-width:34px;font-size:11.5px}",
    " .dgpdf-scroll{padding:8px 6px 30px}.dgpdf-page{margin-bottom:10px}",
    " .dgpdf-foot{padding:5px 10px;font-size:12px}.dgpdf-foot .dgpdf-hint{display:none}",
    " .dgpdf-rail{width:32px}.dgpdf-rail-thumb{width:20px;margin-left:-10px}",
    " .dgpdf-rail-bubble{right:40px}}",
    ".dgpdf:fullscreen{width:100%;height:100dvh}",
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
    ".dgpdf-foot{color:#a9d6cb;font-size:13px;padding:7px 14px;border-top:1px solid rgba(167,243,208,.16);flex:none;",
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
  /* Caches anti-travamento (23/12/2026): geometria das páginas e da
     barra só é relida quando o layout muda; escritas de estilo/texto
     só acontecem quando o valor muda. Antes, cada frame de rolagem
     relia scrollHeight/offsetTop de tudo e reescrevia polegar, aria
     e balão — layout forçado a 60fps no celular. */
  var pageTops = null, railCache = null, lastLayoutKey = "";
  var lastRailKey = "", lastPageLabel = "";
  /* Acompanhamento automático dos slides: contexto vindo de quem abriu
     (plataforma-extra.js) com getState()/play() da aula. Ligado pelo
     botão "Seguir áudio" no topo; rolar na mão desliga e o botão vira
     "Retomar seguir". */
  var followBtn = null, hintEl = null;
  var followCtx = null, followOn = false, followTimer = null;
  var followManualOff = false, lastHint = "";
  function setHint(t) {
    if (hintEl && t !== lastHint) { lastHint = t; hintEl.textContent = t; }
  }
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
    var zFit = el("button", null, "Ajustar"); zFit.type = "button"; zFit.title = "Ajustar à largura";
    zFit.setAttribute("aria-label", "Ajustar à largura");
    zOut.onclick = function () { setZoom(zoom / 1.25); };
    zIn.onclick = function () { setZoom(zoom * 1.25); };
    zFit.onclick = function () { setZoom(1); };
    var zFull = el("button", "dgpdf-ico", "⛶"); zFull.type = "button";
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

    followBtn = el("button", "dgpdf-follow", "▶ Seguir");
    followBtn.type = "button"; followBtn.hidden = true;
    followBtn.setAttribute("aria-pressed", "false");
    followBtn.setAttribute("aria-label", "Seguir o áudio: os slides avançam sozinhos conforme a aula");
    followBtn.title = "Os slides avançam sozinhos conforme o tempo da aula";
    followBtn.onclick = function () { setFollow(!followOn, false); };
    openTabEl = el("a", "dgpdf-ico", "↗");
    openTabEl.target = "_blank"; openTabEl.rel = "noopener";
    openTabEl.setAttribute("aria-label", "Abrir em nova aba");
    openTabEl.title = "Abrir em nova aba";
    var close = el("button", "dgpdf-ico", "✕"); close.type = "button";
    close.setAttribute("aria-label", "Fechar apostila");
    close.title = "Fechar";
    close.onclick = hide;
    var tools = el("div", "dgpdf-tools");
    tools.appendChild(followBtn); tools.appendChild(zoomBox);
    tools.appendChild(openTabEl);
    head.appendChild(titleEl); head.appendChild(tools);
    head.appendChild(close);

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
    hintEl = el("span", "dgpdf-hint", "Role para ler · toque duas vezes para ampliar");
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
    var resizeT = null, lastResizeW = window.innerWidth || 0;
    window.addEventListener("resize", function () {
      if (!root.classList.contains("open") || !doc) return;
      /* Só altura mudou = barra de endereço do navegador aparecendo/
         sumindo na rolagem: relayout de todas as páginas aqui era
         uma das causas do travamento. Largura/orientação sim. */
      var w = window.innerWidth || 0;
      if (Math.abs(w - lastResizeW) < 2 && !document.fullscreenElement) return;
      lastResizeW = w;
      clearTimeout(resizeT);
      resizeT = setTimeout(function () { layout(true); }, 250);
    });
    document.addEventListener("fullscreenchange", function () {
      lastResizeW = window.innerWidth || 0;
      pageTops = null; railCache = null; lastRailKey = "";
      if (root.classList.contains("open") && doc) {
        clearTimeout(resizeT);
        resizeT = setTimeout(function () { layout(true); }, 60);
      }
    });
  }



  /* ---- Barra de rolagem larga à direita ---- */
  function railGeom(force) {
    if (railCache && !force) return railCache;
    var railH = railEl ? railEl.clientHeight : 0;
    var viewH = scrollEl ? scrollEl.clientHeight : 0;
    var totalH = scrollEl ? scrollEl.scrollHeight : 0;
    var maxTop = Math.max(0, totalH - viewH);
    var trackH = Math.max(0, railH - 16); /* respiro de 8px em cima/baixo */
    var thumbH = maxTop > 0 && totalH > 0
      ? Math.max(56, Math.min(trackH, trackH * viewH / totalH))
      : trackH;
    railCache = { railH: railH, trackH: trackH, thumbH: thumbH, maxTop: maxTop };
    return railCache;
  }

  function syncRail(force) {
    if (!railEl || !thumbEl || !scrollEl) return;
    var g = railGeom(force);
    var off = !g.railH || g.maxTop <= 0 || !pages.length;
    var frac = off ? 0 :
      Math.min(1, Math.max(0, scrollEl.scrollTop / g.maxTop));
    var top = off ? 8 : 8 + frac * Math.max(0, g.trackH - g.thumbH);
    var thumbH = off ? Math.max(56, g.trackH) : g.thumbH;
    if (force) lastRailKey = "";
    var key = (off ? "off" : "on") + "|" + Math.round(top) + "|" +
      Math.round(thumbH) + "|" + currentPage + "|" + pages.length;
    if (key === lastRailKey) return;
    lastRailKey = key;
    railEl.classList.toggle("off", off);
    thumbEl.style.height = thumbH + "px";
    thumbEl.style.top = top + "px";
    if (!off) {
      railEl.setAttribute("aria-valuemax", String(pages.length));
      railEl.setAttribute("aria-valuenow", String(currentPage));
      railEl.setAttribute("aria-valuetext",
        "Página " + currentPage + " de " + pages.length);
      if (bubbleEl) {
        var bt = "Página " + currentPage + " de " + pages.length;
        if (bubbleEl.textContent !== bt) bubbleEl.textContent = bt;
        bubbleEl.style.top = (top + thumbH / 2) + "px";
      }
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
    var railRaf = 0, railPendingY = null;
    function railMove(y) {
      railPendingY = y;
      if (railRaf) return;
      railRaf = requestAnimationFrame(function () {
        railRaf = 0;
        if (dragging && railPendingY != null)
          railScrollTo(railPendingY, grabOffset);
      });
    }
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
      var g = railGeom(true);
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
      railMove(e.clientY); /* um scroll por frame, não por evento */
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
        programmaticTop = Math.max(0, tops()[alvo - 1] - 14);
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
      setHint(temSlides
        ? "Seguindo o áudio pelos tempos dos slides · role para pausar o acompanhamento"
        : temCaps
        ? "Seguindo o áudio pelos capítulos da aula · role para pausar o acompanhamento"
        : "Seguindo o áudio (estimativa proporcional) · role para pausar o acompanhamento");
    }
    if (!pages.length) return;
    var target = followPageFor(st.pos, st.dur, caps, pages.length, slides);
    if (target === currentPage) return;
    var w = pages[target - 1] && pages[target - 1].wrap;
    if (!w) return;
    var top = Math.max(0, tops()[target - 1] - 14);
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
        setHint(followCtx
          ? (followManualOff
              ? "Acompanhamento pausado · toque em Retomar para voltar"
              : "Role para ler · ▶ Seguir avança os slides com a aula")
          : "Role para ler · toque duas vezes para ampliar");
      }
    }
    if (followBtn) {
      followBtn.hidden = !followCtx;
      followBtn.setAttribute("aria-pressed", followOn ? "true" : "false");
      var ftxt = followOn ? "● Seguindo"
        : (followManualOff ? "▶ Retomar" : "▶ Seguir");
      if (followBtn.textContent !== ftxt) followBtn.textContent = ftxt;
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

  function tops() {
    if (pageTops && pageTops.length === pages.length) return pageTops;
    var ts = pages.map(function (p) { return p.wrap.offsetTop; });
    /* Só cacheia geometria válida; sem layout ainda, relê na próxima. */
    if (ts.every(function (t) { return isFinite(t); })) pageTops = ts;
    return ts;
  }
  function layout(keepAnchor) {
    if (!pages.length) return;
    var w = pageWidth();
    var key = Math.round(w) + "|" + zoom + "|" + pages.length;
    var anchor = keepAnchor ? anchorInfo() : null;
    if (key !== lastLayoutKey) {
      lastLayoutKey = key;
      pages.forEach(function (p) {
        p.wrap.style.width = w + "px";
        p.wrap.style.height = Math.round(w * (p.ratio || baseRatio)) + "px";
        if (p.renderedZoom !== zoom) p.dirty = true;
      });
      pageTops = null; railCache = null; lastRailKey = "";
    }
    var zt = Math.round(zoom * 100) + "%";
    if (zoomEl.textContent !== zt) zoomEl.textContent = zt;
    if (anchor) restoreAnchor(anchor);
    refreshVisible();
    syncRail();
  }

  function anchorInfo() {
    var top = scrollEl.scrollTop, ts = tops();
    for (var i = 0; i < pages.length; i++) {
      var h = pages[i].wrap.offsetHeight;
      if (ts[i] + h > top) {
        return { page: i, frac: (top - ts[i]) / Math.max(1, h) };
      }
    }
    return { page: 0, frac: 0 };
  }
  function restoreAnchor(a) {
    var w = pages[a.page] && pages[a.page].wrap;
    if (w) {
      programmaticTop = tops()[a.page] + a.frac * w.offsetHeight;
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
    var margem = (window.innerWidth || 999) <= 640 ? 400 : 650;
    var top = scrollEl.scrollTop - margem;
    var bottom = scrollEl.scrollTop + scrollEl.clientHeight + margem;
    var ts = tops();
    pages.forEach(function (p, i) {
      if (p.dirty && ts[i] + p.wrap.offsetHeight > top &&
          ts[i] < bottom) renderPage(p);
    });
  }

  function cancelRender(p) {
    if (p.task && p.task.cancel) { try { p.task.cancel(); } catch (e) {} }
    p.task = null; p.rendering = false; p.seq = (p.seq || 0) + 1;
  }
  function renderPage(p) {
    if (!doc || p.rendering || !p.dirty) return;
    p.rendering = true;
    var myZoom = zoom, seq = (p.seq = (p.seq || 0) + 1), myDoc = doc;
    doc.getPage(p.n).then(function (page) {
      if (seq !== p.seq || doc !== myDoc) { p.rendering = false; return null; }
      var vp1 = page.getViewport({ scale: 1 });
      if (p.ratio !== vp1.height / vp1.width) {
        p.ratio = vp1.height / vp1.width; pageTops = null; railCache = null;
      }
      var cssW = pageWidth();
      var novaH = Math.round(cssW * p.ratio) + "px";
      if (p.wrap.style.height !== novaH) p.wrap.style.height = novaH;
      var dpr = Math.min(window.devicePixelRatio || 1,
        (window.innerWidth || 999) <= 640 ? 1.5 : 1.6);
      var scale = (cssW / vp1.width) * dpr;
      /* Teto de pixels por canvas: zoom alto em apostila retrato
         gerava canvas de vários megapixels por página e o celular
         engasgava ao rolar. Acima do teto, reduz a resolução. */
      var px = vp1.width * scale * vp1.height * scale;
      if (px > 2200000) scale *= Math.sqrt(2200000 / px);
      var vp = page.getViewport({ scale: scale });
      var canvas = p.canvas;
      canvas.width = Math.floor(vp.width);
      canvas.height = Math.floor(vp.height);
      var task = page.render({ canvasContext: canvas.getContext("2d"), viewport: vp });
      p.task = task;
      return task.promise.then(function () {
        if (seq !== p.seq) return;
        p.renderedZoom = myZoom; p.failedZoom = 0;
        if (zoom === myZoom) p.dirty = false;
      });
    }).catch(function () {
        if (seq === p.seq) p.failedZoom = myZoom;
      })
      .then(function () {
        if (seq !== p.seq) return;
        p.rendering = false; p.task = null;
        if (p.dirty && p.failedZoom !== zoom &&
            root && root.classList.contains("open")) refreshVisible();
      });
  }

  function trackPage() {
    if (!pages.length) return;
    var mid = scrollEl.scrollTop + scrollEl.clientHeight * 0.35;
    var ts = tops(), lo = 0, hi = ts.length - 1, cur = 1;
    while (lo <= hi) {
      var m = (lo + hi) >> 1;
      if (ts[m] <= mid) { cur = m + 1; lo = m + 1; } else hi = m - 1;
    }
    if (cur !== currentPage) {
      currentPage = cur;
      try { localStorage.setItem("dg-pdf-page:" + docUrl, String(cur)); } catch (e) {}
    }
    var label = "Página " + cur + " de " + pages.length;
    if (label !== lastPageLabel) { lastPageLabel = label; pageEl.textContent = label; }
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
    pages.forEach(cancelRender);
    if (observer) observer.disconnect();
    if (doc && doc.destroy) { try { doc.destroy(); } catch (e) {} }
    doc = null; pages = []; pageTops = null; railCache = null;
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
      if (!pdf) return;
      if (token !== loadToken) {
        if (pdf.destroy) { try { pdf.destroy(); } catch (e) {} }
        return;
      }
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
    pages.forEach(cancelRender);
    scrollEl.innerHTML = "";
    pages = []; pageTops = null; railCache = null;
    lastLayoutKey = ""; lastRailKey = ""; lastPageLabel = "";
    if (observer) observer.disconnect();
    observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var p = pages[+en.target.dataset.n - 1];
        if (!p) return;
        if (en.isIntersecting) {
          renderPage(p);
        } else {
          /* Página longe: cancela render em andamento (rolagem rápida/
             arrasto da barra enfileirava renders de páginas já passadas)
             e libera o canvas da memória. */
          if (p.rendering) cancelRender(p);
          if (p.renderedZoom) {
            p.canvas.width = 0; p.canvas.height = 0;
            p.renderedZoom = 0; p.dirty = true;
          }
        }
      });
    }, { root: scrollEl,
         rootMargin: ((window.innerWidth || 999) <= 640 ? 400 : 650) + "px 0px" });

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
      programmaticTop = saved > 1 && w ? tops()[saved - 1] - 14 : 0;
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
    /* Fechou: nenhum render continua atrás, canvas liberado.
       Reabrir o mesmo PDF redesenha só o que está perto da tela. */
    pages.forEach(function (p) {
      cancelRender(p);
      if (p.renderedZoom) {
        p.canvas.width = 0; p.canvas.height = 0;
        p.renderedZoom = 0; p.dirty = true;
      }
    });
    followManualOff = false;
    if (followBtn) followBtn.textContent = "▶ Seguir";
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
