/* Plataforma DG Concursos — camada extra (22/12/2026).
   Questões reais (dados-questoes.js), Revisão, série Aulas, capas ilustradas,
   continuar de onde parou, documentos do dia da prova e capítulos nos players.
   Não apaga nem substitui áudios/apostilas atuais. Filtros seguem só em Podcasts/Apostilas. */
"use strict";
(function(){
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const store={get(k){try{return localStorage.getItem(k)}catch(e){return null}},
 set(k,v){try{localStorage.setItem(k,v)}catch(e){}},
 remove(k){try{localStorage.removeItem(k)}catch(e){}}};
/* Ordem lógica única da navegação (23/12/2026): estudar, treinar e
   acompanhar. Vale para barra inferior do celular, lateral do index
   e navegação das playlists; os hashes continuam os mesmos
   (#audios é Podcasts, com #podcasts como alias). */
const NAV_ORDEM=["inicio","audios","aulas","leis","apostilas",
 "questoes","revisao","concursos"];
const NAV_GRUPOS=[["Estudar",["inicio","audios","aulas","leis","apostilas"]],
 ["Treinar",["questoes","revisao"]],["Acompanhar",["concursos"]]];
function navItemId(el){
 if(!el)return "";
 if(el.dataset&&el.dataset.tab)return el.dataset.tab;
 const href=el.getAttribute?el.getAttribute("href")||"":"";
 return href.includes("#")?href.split("#").pop():"";
}
function ordenarNav(nav){
 if(!nav)return;
 NAV_ORDEM.forEach(id=>{
  const el=[...nav.children].find(x=>navItemId(x)===id);
  if(el)nav.appendChild(el);
 });
}
/* Áudio único (23/12/2026): Podcasts, Aulas, Leis, mini global e popup
   dos slides nunca tocam juntos. dgPlay é a única porta de play: pausa
   os outros elementos, invalida play pendente anterior (promessa que
   resolve tarde não ressuscita áudio pausado/trocado) e o listener de
   captura barra qualquer play que escape (ex.: script da playlist). */
let dgAudioGen=0,dgAudioAtual=null,dgAudioPendente=false;
function dgPausarOutros(exceto){
 $$("audio").forEach(o=>{if(o!==exceto&&!o.paused)o.pause()});
}
function dgPlay(au){
 if(!au)return;
 const gen=++dgAudioGen;dgAudioAtual=au;dgAudioPendente=true;
 dgPausarOutros(au);
 let p;try{p=au.play()}catch(e){dgAudioPendente=false;return}
 if(p&&p.then)p.then(()=>{
  if(gen===dgAudioGen)dgAudioPendente=false;
  else if(dgAudioAtual!==au)au.pause();
 }).catch(()=>{if(gen===dgAudioGen)dgAudioPendente=false});
 else dgAudioPendente=false;
 return p;
}
window.__dgPlay=dgPlay;window.__dgPause=dgPause;
function dgPause(au){
 if(!au)return;
 const eraAtual=dgAudioAtual===au;
 if(eraAtual){dgAudioGen++;dgAudioAtual=null;dgAudioPendente=false}
 /* pause() também cancela play pendente do elemento atual */
 if(!au.paused||eraAtual)au.pause();
}
document.addEventListener("play",e=>{
 const au=e.target;
 if(!au||au.tagName!=="AUDIO")return;
 if(dgAudioAtual&&dgAudioAtual!==au&&(!dgAudioAtual.paused||dgAudioPendente)){
  au.pause();return; /* play atrasado de faixa já trocada/pausada */
 }
 dgAudioAtual=au;dgAudioPendente=false;dgPausarOutros(au);
},true);
/* Barra fina flutuante (todos os players): thumb + título/subtítulo + play,
   progresso fino clicável na base e controles extras só no painel expansível.
   Posição padrão: fixa na viewport (acompanha a rolagem) e, no celular/
   tablet, sempre acima da navegação inferior. */
function miniNavAltura(){
 if((window.innerWidth||0)>979)return 0;
 const nav=document.querySelector(".bottomnav");
 const h=nav&&nav.getBoundingClientRect?nav.getBoundingClientRect().height:0;
 return h>20&&h<160?h:61;
}
function miniBottomMinimo(box,chave){
 /* Sobre o PDF quem manda é o rodapé do visualizador, não a nav
    (que fica coberta pela gaveta): quadradinho acima do rodapé,
    miniatura do podcast no canto inferior como já era. */
 if(chave==="pdf-mini"||(box&&box.classList&&
    box.classList.contains("dg-pdf-mini")))return 56;
 if(chave==="podcast"&&document.body.classList.contains("dg-pdf-open"))
  return 8;
 const nav=miniNavAltura();
 return nav?nav+8:8;
}
function setSlimExpanded(box,btn,open){
 if(!box||!btn)return;
 box.classList.toggle("dg-expanded",!!open);
 btn.setAttribute("aria-expanded",open?"true":"false");
 btn.setAttribute("aria-label",open?"Recolher controles":"Expandir controles");
 const panel=box.querySelector(".dg-slim-panel");
 if(panel)panel.setAttribute("aria-hidden",open?"false":"true");
 if(open){const inner=box.querySelector(".dg-slim-panel-in");
  if(inner)inner.scrollTop=0;
  /* Expandido tem que caber na viewport e acima da navegação,
     tenha ele nascido na base ou sido arrastado para outro canto.
     Confere já e de novo ao fim da transição do painel. */
  requestAnimationFrame(()=>clampExpandedMini(box));
  setTimeout(()=>{if(box.classList.contains("dg-expanded"))
   clampExpandedMini(box)},380);}
 else if(box.dataset.dgBottomRestore!==undefined){
  box.style.bottom=box.dataset.dgBottomRestore?
   box.dataset.dgBottomRestore+"px":"";
  delete box.dataset.dgBottomRestore;}
}
function clampExpandedMini(box){
 if(!box||!box.classList.contains("dg-expanded")||
    !box.getBoundingClientRect)return;
 const vw=window.innerWidth||0,vh=window.innerHeight||0;
 if(!vw||!vh)return;
 const r=box.getBoundingClientRect();
 if(!r.width||!r.height)return;
 const minBottom=miniBottomMinimo(box,box.dataset.dgDraggable);
 const maxBottom=Math.max(minBottom,vh-r.height-4);
 const atual=parseFloat(box.style.bottom);
 const bottomAtual=Number.isFinite(atual)?atual:vh-r.bottom;
 const novo=Math.min(maxBottom,Math.max(minBottom,bottomAtual));
 if(Math.abs(novo-bottomAtual)>0.5){
  if(box.dataset.dgBottomRestore===undefined)
   box.dataset.dgBottomRestore=Number.isFinite(atual)?String(atual):"";
  box.style.bottom=novo+"px";}
 /* Largura/esquerda de posição arrastada também cabem na tela atual
    (ex.: arrastou no tablet, expandiu no celular estreito). */
 if(box.classList.contains("dg-pos-custom")){
  const w=Math.min(r.width,vw-8);
  if(w<r.width)box.style.width=w+"px";
  const left=Math.min(Math.max(4,r.left),Math.max(4,vw-w-4));
  if(Math.abs(left-r.left)>0.5)box.style.left=left+"px";
  box.style.right="auto";}
}
/* Mini-players minimizados móveis (23/12/2026, pedido do Douglas):
   arrastar pelo título/thumb com dedo ou mouse para qualquer posição
   da tela, lembrando onde ficou (localStorage, em proporção da tela
   para sobreviver a girar/redimensionar). Toque curto continua
   expandindo; play e barra de evolução não arrastam, funcionam como
   antes. Expandido não arrasta (controles do painel livres). */
const MINI_DRAG_EXCLUI=["dg-slim-play","dg-pdf-mini-play","dg-seekbar",
 "dg-slim-progress","dg-pdf-mini-bar","dg-slim-panel"];
function miniDragExcluido(box,alvo){
 let n=alvo;
 while(n&&n!==box){
  if(n.classList&&MINI_DRAG_EXCLUI.some(c=>n.classList.contains(c)))return true;
  const tag=(n.tagName||"").toUpperCase();
  if((tag==="BUTTON"&&!(n.classList&&n.classList.contains("dg-slim-main")))||
     tag==="A"||tag==="INPUT"||tag==="SELECT"||tag==="TEXTAREA")return true;
  n=n.parentNode||n.parent;
 }
 return false;
}
function makeMiniDraggable(box,chave){
 if(!box||box.dataset.dgDraggable)return;
 box.dataset.dgDraggable=chave;
 box.classList.add("dg-draggable");
 /* Podcast tem duas formas: barra larga normal e miniatura sobre a
    apostila aberta. Cada uma lembra a própria posição. */
 const chaveAtual=()=>chave+(chave==="podcast"&&
   document.body.classList.contains("dg-pdf-open")?"-pdf":"");
 const vw=()=>window.innerWidth||0, vh=()=>window.innerHeight||0;
 const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
 const bottomMinimo=()=>miniBottomMinimo(box,chave);
 let ultimaAplicada="";
 function limparCustom(){
  ultimaAplicada="";
  box.classList.remove("dg-pos-custom");
  box.style.width=box.style.left=box.style.right=
   box.style.top=box.style.bottom=box.style.transform="";
  delete box.dataset.dgBottomRestore;
 }
 /* Posição salva só vale se for íntegra e intencional. Formato antigo
    (sem marca de intenção) longe da base é descartado: era assim que
    o mini nascia no meio da tela no celular, cobrindo o conteúdo,
    sem o Douglas ter deixado ele lá. Arrastar de novo salva no
    formato novo, com intenção, tamanho e orientação da tela. */
 function validar(salvoBruto){
  if(!salvoBruto||typeof salvoBruto!=="object")return null;
  const x=+salvoBruto.x,y=+salvoBruto.y;
  if(!Number.isFinite(x)||!Number.isFinite(y)||
     x<-0.001||x>1.001||y<-0.001||y>1.001)return null;
  const w=+salvoBruto.w;
  return {...salvoBruto,x:clamp(x,0,1),y:clamp(y,0,1),
   w:Number.isFinite(w)&&w>0?w:0};
 }
 const carregar=()=>{
  const bruto=store.get("dg:mini-pos:"+chaveAtual());
  if(!bruto)return null;
  let parsed=null;try{parsed=JSON.parse(bruto)}catch(e){}
  const valido=validar(parsed);
  if(!valido)store.remove("dg:mini-pos:"+chaveAtual());
  return valido;};
 let salvo=carregar();
 function descartarSalvo(){
  salvo=null;store.remove("dg:mini-pos:"+chaveAtual());limparCustom();
 }
 function aplicar(){
  /* Nunca no meio do arrasto: um aplicar() enfileirado (observer/rAF)
     rodando durante o gesto apagava transform/posição do dedo. */
  if(box.classList.contains("dg-arrastando"))return;
  if(!salvo){ultimaAplicada="";
   if(box.classList.contains("dg-pos-custom"))limparCustom();
   return;}
  if(box.classList.contains("dg-expanded")||
     box.classList.contains("dg-arrastando"))return;
  if(!vw()||!vh()||!box.getBoundingClientRect)return;
  const r=box.getBoundingClientRect();
  if(!r.width||!r.height)return; /* escondido: reaplica ao aparecer */
  const tetoW=box.classList.contains("dg-slim")?480:vw()-8;
  const w=clamp(salvo.w||r.width,Math.min(120,vw()-8),
   Math.max(40,Math.min(tetoW,vw()-8)));
  const minBottom=bottomMinimo();
  const maxBottom=Math.max(minBottom,vh()-r.height-4);
  let left,bottom;
  if(salvo.v>=2&&salvo.intencional&&
     Number.isFinite(+salvo.left)&&Number.isFinite(+salvo.bottom)){
   /* Intenção registrada: distância da esquerda/baixo preservada e
      clampada na viewport atual (girar, redimensionar, trocar de
      aparelho de tela menor: nunca fora, nunca sobre a navegação). */
   left=clamp(+salvo.left,4,Math.max(4,vw()-w-4));
   bottom=clamp(+salvo.bottom,minBottom,maxBottom);
  }else{
   left=4+salvo.x*Math.max(0,vw()-w-8);
   bottom=minBottom+salvo.y*Math.max(0,maxBottom-minBottom);
   /* Sem intenção comprovada e longe da base: volta para a base
      (acima da navegação) e apaga o salvo para não renascer no meio. */
   if(bottom>minBottom+28){descartarSalvo();return;}
  }
  const chavePos=Math.round(w)+"|"+Math.round(left)+"|"+Math.round(bottom);
  if(chavePos===ultimaAplicada&&box.classList.contains("dg-pos-custom"))return;
  ultimaAplicada=chavePos;
  box.style.width=w+"px";box.style.left=left+"px";
  box.style.right="auto";box.style.top="auto";box.style.bottom=bottom+"px";
  if(box.style.transform)box.style.transform="";
  box.classList.add("dg-pos-custom");
 }
 aplicar();
 requestAnimationFrame(aplicar);
 /* Reaplica quando o player aparece (hidden/classe), quando o PDF
    abre/fecha (a miniatura do podcast muda de forma) e em qualquer
    mudança de viewport/orientação. Fixo na viewport: rolar a página
    não muda a posição do mini. */
 let pdfAberto=document.body.classList.contains("dg-pdf-open");
 let estavaVisivel=!box.hidden,estavaExpandido=box.classList.contains("dg-expanded");
 const obs=new MutationObserver(()=>{
  const aberto=document.body.classList.contains("dg-pdf-open");
  if(aberto!==pdfAberto){pdfAberto=aberto;salvo=carregar();
   if(!salvo)limparCustom();
   requestAnimationFrame(aplicar);return;}
  /* Classe qualquer (tocando, is-playing...) não reaplica posição:
     aplicar() lia getBoundingClientRect e reescrevia estilo a cada
     mutação, forçando layout. Só aparecer/recolher importa. */
  const visivel=!box.hidden,expandido=box.classList.contains("dg-expanded");
  if(visivel===estavaVisivel&&expandido===estavaExpandido)return;
  estavaVisivel=visivel;estavaExpandido=expandido;
  if(visivel&&!expandido)requestAnimationFrame(aplicar);
 });
 obs.observe(box,{attributes:true,attributeFilter:["hidden","class"]});
 obs.observe(document.body,{attributes:true,attributeFilter:["class"]});
 /* visualViewport/resize disparam sem parar no celular quando a barra
    de endereço aparece/some na rolagem (só altura muda). Mini fixo em
    bottom não precisa reaplicar: só largura, orientação ou tela
    cheia mudam a referência. Coalescido num rAF por mini. */
 let ultimaVW=vw(),viewportRaf=0;
 const aoMudarViewport=(forcar)=>{
  if(!forcar&&Math.abs(vw()-ultimaVW)<2)return;
  ultimaVW=vw();
  if(viewportRaf)return;
  viewportRaf=requestAnimationFrame(()=>{viewportRaf=0;
   if(box.classList.contains("dg-expanded"))clampExpandedMini(box);
   else aplicar();});};
 window.addEventListener("resize",()=>aoMudarViewport(false));
 window.addEventListener("orientationchange",
  ()=>requestAnimationFrame(()=>aoMudarViewport(true)));
 try{if(window.visualViewport)
  window.visualViewport.addEventListener("resize",
   ()=>aoMudarViewport(false));}catch(e){}
 document.addEventListener("fullscreenchange",
  ()=>requestAnimationFrame(()=>aoMudarViewport(true)));
 const posicionar=(left,top,w,h)=>{
  box.style.width=w+"px";box.style.left=left+"px";
  box.style.right="auto";box.style.top="auto";
  box.style.bottom=(vh()-top-h)+"px";};
 let start=null;
 box.addEventListener("pointerdown",e=>{
  if(box.classList.contains("dg-expanded")||box.hidden)return;
  if(e.button!==undefined&&e.button>0)return;
  if(e.isPrimary===false)return;
  if(miniDragExcluido(box,e.target))return;
  /* Nos players finos, a alça é a linha do título; no quadradinho
     sobre os slides, o corpo inteiro (play/barra já excluídos). */
  let alca=box;
  if(box.classList.contains("dg-slim")){
   let n=e.target,naLinha=false;
   while(n&&n!==box){
    if(n.classList&&n.classList.contains("dg-slim-main"))alca=n;
    if(n.classList&&n.classList.contains("dg-slim-row")){naLinha=true;break}
    n=n.parentNode||n.parent;}
   if(!naLinha)return;
  }
  if(!box.getBoundingClientRect||!vw())return;
  aplicar(); /* parte de posição sã, nunca de salvo velho no meio */
  const r=box.getBoundingClientRect();
  if(!r.width||!r.height)return;
  start={id:e.pointerId,alca,x:e.clientX,y:e.clientY,left:r.left,top:r.top,
   w:r.width,h:r.height,arrastando:false,
   tinhaCustom:box.classList.contains("dg-pos-custom"),
   finalLeft:r.left,finalTop:r.top};
  /* Captura já no toque, na própria alça: o dedo pode sair de cima do
     player no meio do arrasto sem perder o movimento, e o clique do
     toque curto continua caindo na alça (expande como antes). */
  try{alca.setPointerCapture(e.pointerId)}catch(err){}
 });
 /* Move/solta no document: mesmo se a captura falhar ou o dedo sair
    do player, o arrasto continua seguindo o dedo até soltar. */
 let dragRaf=0,dragPendente=null;
 document.addEventListener("pointermove",e=>{
  if(!start||e.pointerId!==start.id||e.isPrimary===false)return;
  /* Último ponto do lote: sem isso o player anda um passo atrás. */
  let ev=e;
  try{const lote=e.getCoalescedEvents&&e.getCoalescedEvents();
   if(lote&&lote.length)ev=lote[lote.length-1]}catch(err){}
  const dx=ev.clientX-start.x,dy=ev.clientY-start.y;
  if(!start.arrastando){
   if(Math.hypot(dx,dy)<7)return; /* toque curto: expande, não move */
   start.arrastando=true;
   /* Encolhe o suficiente para caber mover de lado também: barra
      larga de ponta a ponta só andaria na vertical. */
   if(box.classList.contains("dg-slim"))
    start.w=Math.min(start.w,480,Math.round(vw()*0.88));
   posicionar(start.left,start.top,start.w,start.h);
   box.classList.add("dg-arrastando","dg-pos-custom");
  }
  start.finalLeft=clamp(start.left+dx,4,Math.max(4,vw()-start.w-4));
  /* Nem arrastando ele cobre a navegação inferior no celular. */
  start.finalTop=clamp(start.top+dy,4,
   Math.max(4,vh()-start.h-bottomMinimo()));
  /* Só transform, e um por frame: pointermove chega a 60-120Hz e
     escrever a cada evento repintava o player (com blur) sem ganho.
     A posição definitiva entra ao soltar. */
  dragPendente="translate3d("+(start.finalLeft-start.left)+"px,"+
   (start.finalTop-start.top)+"px,0)";
  const agora=Date.now();
  if(agora-(start.ultimaPintura||0)>=16){
   start.ultimaPintura=agora;box.style.transform=dragPendente;}
  else if(!dragRaf)dragRaf=requestAnimationFrame(()=>{
   dragRaf=0;
   if(start&&start.arrastando&&dragPendente){
    start.ultimaPintura=Date.now();box.style.transform=dragPendente;}});
  e.preventDefault();
 });
 const soltar=(e,cancelou)=>{
  if(!start||e.pointerId!==start.id)return;
  const st=start;start=null;dragPendente=null;
  if(dragRaf&&typeof cancelAnimationFrame==="function")
   cancelAnimationFrame(dragRaf);
  dragRaf=0;
  try{if(st.alca&&st.alca.releasePointerCapture)
   st.alca.releasePointerCapture(e.pointerId)}catch(err){}
  box.classList.remove("dg-arrastando");
  box.style.transform="";
  if(!st.arrastando)return;
  if(cancelou){ /* gesto interrompido: volta para onde estava */
   if(st.tinhaCustom)posicionar(st.left,st.top,st.w,st.h);
   else limparCustom();
   return;}
  posicionar(st.finalLeft,st.finalTop,st.w,st.h);
  box.classList.add("dg-pos-custom");
  /* O clique que vem depois do arrasto não pode expandir/recolher */
  box.dataset.dgSuppressClick=String(Date.now()+400);
  if(vw()&&vh()){
   const bottom=Math.round(vh()-(st.finalTop+st.h));
   const minBottom=bottomMinimo();
   const maxBottom=Math.max(minBottom,vh()-st.h-4);
   salvo={v:2,intencional:true,w:Math.round(st.w),
    left:Math.round(st.finalLeft),bottom,
    x:clamp((st.finalLeft-4)/Math.max(1,vw()-st.w-8),0,1),
    y:clamp((bottom-minBottom)/Math.max(1,maxBottom-minBottom),0,1),
    vw:vw(),vh:vh(),
    orientacao:vw()>=vh()?"paisagem":"retrato",ts:Date.now()};
   store.set("dg:mini-pos:"+chaveAtual(),JSON.stringify(salvo));
  }
 };
 document.addEventListener("pointerup",e=>soltar(e,false));
 document.addEventListener("pointercancel",e=>soltar(e,true));
}
function wireSlim(box,btn){
 if(!box||!btn)return;
 btn.addEventListener("click",()=>{
  if(Date.now()<+(box.dataset.dgSuppressClick||0))return;
  setSlimExpanded(box,btn,!box.classList.contains("dg-expanded"));});
 /* Clicar/tocar fora do painel expandido minimiza sem pausar.
    pointerdown (antes do clique) para o toque num card/nav já
    recolher o painel e a ação do alvo seguir normal. */
 document.addEventListener("pointerdown",e=>{
  if(!box.classList.contains("dg-expanded"))return;
  let n=e.target;
  while(n){if(n===box)return;n=n.parentNode||n.parent}
  setSlimExpanded(box,btn,false);
 });
 document.addEventListener("keydown",e=>{
  if(e.key==="Escape"&&box.classList.contains("dg-expanded"))
   setSlimExpanded(box,btn,false);
 });
}
/* dg-seek-inicio */
/* Barra de evolução grande (painel expandido dos 3 players): tocar num
   ponto vai para aquele ponto, arrastar acompanha com prévia do tempo e
   soltar busca. Área de toque alta, bolinha na posição, tempos nas pontas. */
const fmtTempoGeral=s=>{s=Math.max(0,Math.floor(s||0));const h=Math.floor(s/3600),
 m=Math.floor(s%3600/60),x=String(s%60).padStart(2,"0");
 return h?h+":"+String(m).padStart(2,"0")+":"+x:m+":"+x};
const clamp01=v=>Math.min(1,Math.max(0,v));
function seekRatioFromEvent(el,e){
 const r=el.getBoundingClientRect?el.getBoundingClientRect():null;
 if(!r||!r.width)return null;
 const x=(e.clientX!==undefined?e.clientX:r.left+r.width/2);
 return clamp01((x-r.left)/r.width);
}
function seekBarHTML(id,label){
 return `<div class="dg-seekwrap"><span class="dg-seek-time dg-seek-cur" id="${id}Cur">0:00</span>
  <div class="dg-seekbar" id="${id}" role="slider" tabindex="0" aria-label="${label}"
   aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" aria-valuetext="0:00 de 0:00">
   <span class="dg-seek-track"><i class="dg-seek-fill"></i></span>
   <span class="dg-seek-knob" aria-hidden="true"></span></div>
  <span class="dg-seek-time dg-seek-tot" id="${id}Tot">0:00</span></div>`;
}
function wireSeekBar(el,opts){
 if(!el)return null;
 const fill=el.querySelector(".dg-seek-fill"),knob=el.querySelector(".dg-seek-knob");
 let dragging=false,ratio=0,lastPaintKey="";
 const paint=(r,pos,dur)=>{
  ratio=clamp01(r);
  /* Tocando, só repinta quando o segundo muda: timeupdate dispara
     várias vezes por segundo e cada escrita força layout no celular. */
  const key=Math.floor(pos||0)+"|"+Math.floor(dur||0)+"|"+(dragging?Math.round(ratio*1000):"");
  if(key===lastPaintKey)return;lastPaintKey=key;
  if(fill)fill.style.width=(ratio*100)+"%";
  if(knob)knob.style.left=(ratio*100)+"%";
  el.setAttribute("aria-valuenow",String(Math.round(ratio*100)));
  el.setAttribute("aria-valuetext",fmtTempoGeral(pos)+" de "+fmtTempoGeral(dur));
  if(opts.curEl)opts.curEl.textContent=fmtTempoGeral(pos);
  if(opts.totEl)opts.totEl.textContent=fmtTempoGeral(dur);
 };
 const preview=e=>{
  const r=seekRatioFromEvent(el,e);if(r===null)return;
  const dur=opts.getDur()||0;
  paint(r,r*dur,dur);
 };
 el.addEventListener("pointerdown",e=>{
  if(e.button!==undefined&&e.button>0)return;
  dragging=true;el.classList.add("dg-seek-drag");
  try{el.setPointerCapture(e.pointerId)}catch(err){}
  preview(e);e.preventDefault();
 });
 el.addEventListener("pointermove",e=>{if(dragging){preview(e);e.preventDefault()}});
 const finish=(e,buscar)=>{
  if(!dragging)return;
  dragging=false;el.classList.remove("dg-seek-drag");
  if(buscar){preview(e);opts.onSeek(ratio)}
  else if(opts.onCancel)opts.onCancel();
 };
 el.addEventListener("pointerup",e=>finish(e,true));
 el.addEventListener("pointercancel",e=>finish(e,false));
 el.addEventListener("keydown",e=>{
  if(e.key==="ArrowRight"){e.preventDefault();opts.onDelta(15)}
  else if(e.key==="ArrowLeft"){e.preventDefault();opts.onDelta(-15)}
  else if(e.key==="PageUp"){e.preventDefault();opts.onDelta(60)}
  else if(e.key==="PageDown"){e.preventDefault();opts.onDelta(-60)}
  else if(e.key==="Home"){e.preventDefault();opts.onSeek(0)}
  else if(e.key==="End"){e.preventDefault();opts.onSeek(1)}
 });
 return {
  isDragging:()=>dragging,
  /* Reafirma o tempo da prévia (o script da página pode sobrescrever) */
  previewText:()=>{const dur=opts.getDur()||0;paint(ratio,ratio*dur,dur)},
  sync:(pos,dur)=>{if(!dragging)paint(dur?pos/dur:0,pos||0,dur||0)}
 };
}
/* Busca por proporção mesmo antes dos metadados: guarda e aplica ao carregar */
function seekAudioRatio(audio,r,aoAplicar){
 if(!audio)return;
 const aplicar=()=>{if(audio.duration)audio.currentTime=clamp01(r)*audio.duration;
  if(aoAplicar)aoAplicar()};
 if(audio.duration)aplicar();
 else audio.addEventListener("loadedmetadata",aplicar,{once:true});
}
const ICO_PREV='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5h2.5v14H6zM19 5v14L9.5 12z"/></svg>';
const ICO_NEXT='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15.5 5H18v14h-2.5zM5 5v14l9.5-7z"/></svg>';
/* dg-seek-fim */
function wireSlimProgress(el,onRatio,onDelta,onPreview){
 if(!el)return;
 let dragging=false;
 el.addEventListener("pointerdown",e=>{
  if(e.button!==undefined&&e.button>0)return;
  dragging=true;
  try{el.setPointerCapture(e.pointerId)}catch(err){}
  const r=seekRatioFromEvent(el,e);
  if(r!==null&&onPreview)onPreview(r);
  e.preventDefault();
 });
 el.addEventListener("pointermove",e=>{
  if(!dragging)return;
  const r=seekRatioFromEvent(el,e);
  if(r!==null&&onPreview)onPreview(r);
  e.preventDefault();
 });
 el.addEventListener("pointerup",e=>{
  if(!dragging)return;dragging=false;
  const r=seekRatioFromEvent(el,e);
  if(r!==null)onRatio(r);
 });
 el.addEventListener("pointercancel",()=>{dragging=false});
 el.addEventListener("keydown",e=>{
  if(e.key==="ArrowRight"){e.preventDefault();onDelta(15)}
  else if(e.key==="ArrowLeft"){e.preventDefault();onDelta(-15)}
  else if(e.key==="Home"){e.preventDefault();onRatio(0)}
  else if(e.key==="End"){e.preventDefault();onRatio(1)}
 });
}
function syncSlimProgress(el,fill,pos,dur){
 const pct=dur?Math.min(100,Math.max(0,pos/dur*100)):0;
 const key=Math.round(pct*2); /* só escreve a cada 0,5% de avanço */
 if(fill&&fill._dgPct!==key){fill._dgPct=key;fill.style.width=pct+"%"}
 if(el&&el._dgPct!==key){el._dgPct=key;el.setAttribute("aria-valuenow",String(Math.round(pct)))}
}
const SLIM_CORES={"sp-aguas":"linear-gradient(145deg,#0f766e,#052e2b)",
 "camara":"linear-gradient(145deg,#6d28d9,#312e81)","ipa-sp":"linear-gradient(145deg,#15803d,#052e16)",
 "jandira":"linear-gradient(145deg,#65a30d,#365314)","cetesb":"linear-gradient(145deg,#0369a1,#082f49)",
 "tj-sp":"linear-gradient(145deg,#b45309,#451a03)"};
const ART={"Câmara dos Deputados":"§","SP Águas":"≋","IPA-SP":"❦","Jandira":"♣","CETESB":"⚙","TJ-SP":"⚖",
 "Receita Federal":"%","Extrema/MG":"△","ANPD":"◈"};
const CAPA_SLUG={"Câmara dos Deputados":"camara","SP Águas":"sp-aguas","IPA-SP":"ipa-sp",
 "Jandira":"jandira","CETESB":"cetesb","TJ-SP":"tj-sp","Receita Federal":"receita",
 "Extrema/MG":"extrema","ANPD":"anpd"};
function decorateCovers(){
 /* Só capas ainda sem decoração: evita varrer o DOM inteiro a cada
    mutação (o player atualiza texto várias vezes por segundo). */
 $$(".card .cover,.hero .cover").forEach(c=>{
  if(c.dataset.art)return;
  const t=((c.querySelector("b,strong")||{}).textContent||"").trim();
  c.dataset.art=ART[t]||"DG";
  if(CAPA_SLUG[t])c.classList.add("dg-capa-"+CAPA_SLUG[t]);
 });
}
/* Símbolo DG: broto sobre curvas de nível, desenhado aqui (sem arte de terceiros).
   Entra ao lado do nome na barra do topo e na lateral, inclusive no celular,
   onde a logo larga fica escondida. */
const DG_MARK=`<span class="dg-mark" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none">
 <path d="M12 20v-7" stroke="#8bc34a" stroke-width="2" stroke-linecap="round"/>
 <path d="M12 13c0-3 2.2-5 5.5-5 0 3.4-2 5.4-5.5 5z" fill="#8bc34a"/>
 <path d="M12 11c0-2.6-1.9-4.3-4.7-4.3 0 2.9 1.7 4.6 4.7 4.3z" fill="#2e7d46"/>
 <path d="M3 20.5c3-1.6 6-1.6 9 0s6 1.6 9 0" stroke="#b07a45" stroke-width="1.7" stroke-linecap="round"/>
 </svg></span>`;
function addBrandMark(){
 $$(".topbar .brand,.side .brand").forEach(b=>{
  if(b.previousElementSibling&&b.previousElementSibling.classList.contains("dg-mark"))return;
  b.insertAdjacentHTML("beforebegin",DG_MARK);
 });
 const main=$(".main,.wrap");
 if(main&&!$(".dg-skip")){
  main.id=main.id||"conteudo";
  document.body.insertAdjacentHTML("afterbegin",
   `<a class="dg-skip" href="#${main.id}">Pular para o conteúdo</a>`);
 }
}
addBrandMark();
if(!$(".topbar .brand")&&$(".player")&&$(".topbar")&&!$(".topbar .dg-mark"))
 $(".topbar").insertAdjacentHTML("afterbegin",DG_MARK);
const qInput=$("#q");
if(qInput&&window.innerWidth&&window.innerWidth<640)qInput.placeholder="Buscar concurso…";
/* Observer leve: só agenda decoração quando entra nó com capa nova.
   Antes qualquer mutação (timeupdate do player, contador) disparava
   varredura completa do documento e a plataforma travava no celular. */
let decorateQueued=false;
function queueDecorate(){
 if(decorateQueued)return;decorateQueued=true;
 requestAnimationFrame(()=>{decorateQueued=false;decorateCovers()});
}
new MutationObserver(muts=>{
 for(const m of muts)for(const n of m.addedNodes){
  if(n.nodeType!==1)continue;
  if((n.classList&&n.classList.contains("cover"))||
     (n.querySelector&&n.querySelector(".cover"))){queueDecorate();return}
 }
}).observe(document.body,{childList:true,subtree:true});
decorateCovers();

/* Cabeçalhos com identidade própria (23/12/2026): cada aba ganha um
   painel translúcido com construção gráfica desenhada em SVG aqui mesmo
   (sem imagem externa, sem peso de download). A arte mora à direita,
   desvanece para a esquerda e fica atrás do texto, dos filtros e da
   busca, que seguem nos mesmos elementos e com os mesmos listeners.
   Nas playlists, o hero entra no mesmo sistema com ondas de podcast e
   acento da cor do órgão, sem mexer na capa, no logo nem nos botões. */
const HEAD_ART={
 inicio:`<g fill="none" stroke="currentColor" stroke-width="2">
  <path d="M318 238c54-76 118-112 226-128" stroke-dasharray="3 10" stroke-linecap="round"/>
  <ellipse cx="448" cy="86" rx="150" ry="82"/><ellipse cx="448" cy="86" rx="116" ry="61"/>
  <ellipse cx="448" cy="86" rx="82" ry="42"/><ellipse cx="448" cy="86" rx="49" ry="24"/>
  <path d="M448 238v-64M448 190c0-24 17-39 43-39 0 27-16 42-43 39zM448 176c0-21-15-34-38-34 0 23 14 36 38 34z"/>
  <path d="M392 238c24-13 48-13 72 0s48 13 72 0" stroke-linecap="round"/></g>
  <g fill="currentColor"><circle cx="318" cy="238" r="5"/><circle cx="394" cy="184" r="4"/>
  <circle cx="448" cy="86" r="5"/></g>`,
 audios:`<g fill="none" stroke="currentColor" stroke-width="2">
  <circle cx="452" cy="132" r="104"/><circle cx="452" cy="132" r="76"/>
  <path d="M438 88l58 44-58 44z" stroke-linejoin="round"/></g>
  <g fill="currentColor" opacity=".82">
  <rect x="292" y="112" width="9" height="42" rx="4.5"/><rect x="316" y="88" width="9" height="90" rx="4.5"/>
  <rect x="340" y="122" width="9" height="22" rx="4.5"/><rect x="364" y="70" width="9" height="126" rx="4.5"/>
  <rect x="388" y="102" width="9" height="62" rx="4.5"/></g>`,
 aulas:`<g fill="none" stroke="currentColor" stroke-width="2">
  <rect x="306" y="42" width="226" height="146" rx="18"/>
  <path d="M306 76h226M334 116h74M334 140h52M366 188v28M330 238h146M354 216h98"/>
  <path d="M442 104l48 30-48 30z" stroke-linejoin="round"/>
  <circle cx="334" cy="59" r="4" fill="currentColor"/><circle cx="354" cy="59" r="4" fill="currentColor"/>
  <path d="M286 238h34M486 238h34" stroke-linecap="round"/></g>`,
 leis:`<g fill="none" stroke="currentColor" stroke-width="2">
  <path d="M318 92l104-54 104 54zM330 92h184M330 224h184M318 244h208"/>
  <path d="M352 112v92M396 112v92M440 112v92M484 112v92"/>
  <path d="M338 112h28M382 112h28M426 112h28M470 112h28M338 204h28M382 204h28M426 204h28M470 204h28"/>
  <circle cx="422" cy="72" r="13"/><path d="M422 64v16M414 72h16"/></g>`,
 apostilas:`<g fill="none" stroke="currentColor" stroke-width="2">
  <rect x="344" y="52" width="154" height="190" rx="14" transform="rotate(7 421 147)"/>
  <rect x="316" y="42" width="154" height="190" rx="14" transform="rotate(-4 393 137)"/>
  <path d="M350 92h88M350 120h88M350 148h64M350 188h88"/>
  <path d="M452 42v58l-16-13-16 13V42"/></g>
  <circle cx="350" cy="188" r="5" fill="currentColor"/>`,
 questoes:`<g fill="none" stroke="currentColor" stroke-width="2">
  <circle cx="448" cy="126" r="96"/><circle cx="448" cy="126" r="66"/><circle cx="448" cy="126" r="36"/>
  <path d="M424 104a25 25 0 1 1 35 22c-8 4-11 8-11 17" stroke-linecap="round"/>
  <circle cx="448" cy="164" r="5" fill="currentColor"/>
  <path d="M300 82h54M300 132h54M300 182h54"/>
  <circle cx="282" cy="82" r="13"/><circle cx="282" cy="132" r="13"/><circle cx="282" cy="182" r="13"/>
  <path d="M276 132l5 5 9-11" stroke-linecap="round" stroke-linejoin="round"/></g>`,
 revisao:`<g fill="none" stroke="currentColor" stroke-width="2">
  <rect x="352" y="58" width="154" height="112" rx="16" transform="rotate(8 429 114)"/>
  <rect x="318" y="82" width="154" height="112" rx="16" transform="rotate(-5 395 138)"/>
  <path d="M352 122h86M352 148h58M352 174h72"/>
  <path d="M330 228a92 92 0 0 0 150-28M486 176v30h-30" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M474 104l8 8 15-17" stroke-linecap="round" stroke-linejoin="round"/></g>`,
 concursos:`<g fill="none" stroke="currentColor" stroke-width="2">
  <rect x="322" y="48" width="204" height="178" rx="18"/><path d="M322 92h204M370 32v32M478 32v32"/>
  <path d="M354 122h140M354 154h140M354 186h92"/>
  <circle cx="354" cy="122" r="5" fill="currentColor"/><circle cx="424" cy="154" r="17"/>
  <path d="M424 154V92l42 14-42 14" stroke-linejoin="round"/>
  <path d="M286 238c42-18 84-18 126 0s84 18 126 0" stroke-linecap="round"/></g>`
};
const headArtHTML=id=>`<span class="dg-head-art" aria-hidden="true"><svg viewBox="0 0 560 280" focusable="false">${HEAD_ART[id]||HEAD_ART.inicio}</svg></span>`;
function decoratePageHeaders(){
 const hero=$(".hero");
 if(hero&&$("#list")){
  if(!hero.querySelector(".dg-head-art")){
   const slug=(location.pathname.split("/").pop()||"").replace(".html","");
   hero.classList.add("dg-page-head","dg-head-audios","dg-head-playlist");
   if(slug)hero.classList.add("dg-head-playlist-"+slug);
   hero.insertAdjacentHTML("afterbegin",headArtHTML("audios"));
  }
  return;
 }
 $$(".section[data-s]").forEach(sec=>{
  const id=sec.dataset.s;
  if(!HEAD_ART[id]||sec.querySelector(".dg-page-head"))return;
  const kids=[...sec.children];
  const start=kids.findIndex(el=>el.classList&&el.classList.contains("eyebrow"));
  if(start<0)return;
  let end=start+1;
  while(end<kids.length&&["H1"].includes(kids[end].tagName))end++;
  if(end<kids.length&&kids[end].classList&&kids[end].classList.contains("lead"))end++;
  if(end<kids.length&&kids[end].classList&&
    ["chips","dg-aulas-tools","dg-tools"].some(c=>kids[end].classList.contains(c)))end++;
  const head=document.createElement("header");
  head.className="dg-page-head dg-head-"+id;
  sec.insertBefore(head,kids[start]);
  head.innerHTML=headArtHTML(id);
  kids.slice(start,end).forEach(el=>head.appendChild(el));
 });
}
decoratePageHeaders();

/* ---------- Players limpos: barra, anterior/próxima, velocidade, capítulos, marcar, fechar ---------- */
const audio=$("#audio");
if(audio&&$("#list")){
 /* Estado play/pause limpo e acessível: círculo verde inteiro nos dois
    estados, aria-label/aria-pressed certos e sem foco quadrado residual
    depois do toque (clique com mouse/dedo tira o foco; teclado mantém). */
 const playBtns=[$("#play"),$("#heroPlay")].filter(Boolean);
 const syncPlayState=()=>{
  const playing=!audio.paused&&!audio.ended;
  playBtns.forEach(b=>{
   b.classList.toggle("is-playing",playing);
   b.classList.toggle("is-paused",!playing);
   b.setAttribute("aria-pressed",playing?"true":"false");
   b.setAttribute("aria-label",playing?"Pausar episódio":"Ouvir episódio");
   b.title=playing?"Pausar":"Ouvir";
  });
  document.body.classList.toggle("dg-playing",playing);
 };
 ["play","pause","ended","emptied"].forEach(ev=>audio.addEventListener(ev,syncPlayState));
 playBtns.forEach(b=>b.addEventListener("click",e=>{if(e.detail>0)b.blur()}));
 syncPlayState();
 const playerEl=$("#podcastPlayer"),expandBtn=$("#playerExpand");
 wireSlim(playerEl,expandBtn);
 makeMiniDraggable(playerEl,"podcast");
 const progEl=$("#playerProgress"),progFill=$("#playerProgressFill");
 const syncProg=()=>syncSlimProgress(progEl,progFill,audio.currentTime||0,audio.duration||0);
 ["timeupdate","loadedmetadata","play","pause","ended"].forEach(ev=>audio.addEventListener(ev,syncProg));
 wireSlimProgress(progEl,
  r=>{seekAudioRatio(audio,r,syncProg)},
  d=>{audio.currentTime=Math.min(audio.duration||0,Math.max(0,audio.currentTime+d));syncProg()},
  r=>syncSlimProgress(progEl,progFill,r*100,100));
 syncProg();
 /* Miniatura do podcast sobre a apostila aberta: mantém título,
    subtítulo e play como estão e só acrescenta a barra de evolução
    clicável/arrastável com tempo atual/total rolando (antes só havia
    a barrinha fina de 3px na base, sem tempo). O CSS só mostra esta
    linha com o PDF aberto e o player recolhido; expandido, vale a
    barra grande do painel. */
 if(playerEl&&!$("#playerMiniSeek")){
  const miniSeek=document.createElement("div");
  miniSeek.className="dg-pdf-mini-seek";miniSeek.id="playerMiniSeek";
  miniSeek.innerHTML=`<span class="dg-pdf-mini-seek-time" id="playerMiniCur">0:00</span>
   <div class="dg-seekbar dg-pdf-mini-seekbar" id="playerMiniBar" role="slider" tabindex="0"
    aria-label="Posição do episódio" aria-valuemin="0" aria-valuemax="100"
    aria-valuenow="0" aria-valuetext="0:00 de 0:00">
    <span class="dg-seek-track"><i class="dg-seek-fill"></i></span>
    <span class="dg-seek-knob" aria-hidden="true"></span></div>
   <span class="dg-pdf-mini-seek-time" id="playerMiniTot">0:00</span>`;
  const slimRow=playerEl.querySelector(".dg-slim-row");
  if(slimRow&&slimRow.after)slimRow.after(miniSeek);
  else playerEl.appendChild(miniSeek);
  const miniSeekBar=wireSeekBar($("#playerMiniBar"),{
   curEl:$("#playerMiniCur"),totEl:$("#playerMiniTot"),
   getDur:()=>audio.duration||0,
   onSeek:r=>seekAudioRatio(audio,r,syncProg),
   onDelta:d=>{audio.currentTime=Math.min(audio.duration||0,Math.max(0,audio.currentTime+d));syncProg()},
   onCancel:()=>miniSeekBar.sync(audio.currentTime||0,audio.duration||0)});
  const syncMiniSeek=()=>{
   if(miniSeekBar.isDragging())miniSeekBar.previewText();
   else miniSeekBar.sync(audio.currentTime||0,audio.duration||0)};
  ["timeupdate","loadedmetadata","play","pause","ended","seeked"]
   .forEach(ev=>audio.addEventListener(ev,syncMiniSeek));
  syncMiniSeek();
 }
 /* Barra de evolução grande no painel: substitui o range fininho,
    mantendo os tempos #cur/#tot que o script da página já atualiza */
 const rangeEl=$("#seek"),seekWrapEl=rangeEl?rangeEl.closest(".dg-slim-seek"):null;
 if(rangeEl&&seekWrapEl){
  seekWrapEl.classList.add("dg-seekwrap");
  const bar=document.createElement("div");
  bar.className="dg-seekbar";bar.id="seekBar";
  bar.setAttribute("role","slider");bar.setAttribute("tabindex","0");
  bar.setAttribute("aria-label","Posição do episódio");
  bar.setAttribute("aria-valuemin","0");bar.setAttribute("aria-valuemax","100");
  bar.setAttribute("aria-valuenow","0");
  bar.innerHTML='<span class="dg-seek-track"><i class="dg-seek-fill"></i></span>'+
   '<span class="dg-seek-knob" aria-hidden="true"></span>';
  if(rangeEl.replaceWith)rangeEl.replaceWith(bar);
  else if(rangeEl.parentNode)rangeEl.parentNode.replaceChild(bar,rangeEl);
  const curEl=$("#cur"),totEl=$("#tot");
  if(curEl)curEl.classList.add("dg-seek-time","dg-seek-cur");
  if(totEl)totEl.classList.add("dg-seek-time","dg-seek-tot");
  const podcastSeek=wireSeekBar(bar,{curEl,totEl,
   getDur:()=>audio.duration||0,
   onSeek:r=>seekAudioRatio(audio,r,syncProg),
   onDelta:d=>{audio.currentTime=Math.min(audio.duration||0,Math.max(0,audio.currentTime+d));syncProg()},
   onCancel:()=>podcastSeek.sync(audio.currentTime||0,audio.duration||0)});
  const syncSeekBar=()=>{
   if(podcastSeek.isDragging())podcastSeek.previewText();
   else podcastSeek.sync(audio.currentTime||0,audio.duration||0)};
  ["timeupdate","loadedmetadata","play","pause","ended","seeked"]
   .forEach(ev=>audio.addEventListener(ev,syncSeekBar));
  syncSeekBar();
 }
 const closeBtn=$("#playerClose");
 if(closeBtn)closeBtn.onclick=()=>{
  dgPause(audio); /* fechar não deixa episódio rolando escondido */
  setSlimExpanded(playerEl,expandBtn,false);
  playerEl.hidden=true;document.body.classList.add("dg-player-hidden");};
 const showPlayer=()=>{if(playerEl.hidden){playerEl.hidden=false;
  document.body.classList.remove("dg-player-hidden")}};
 document.addEventListener("click",e=>{
  const t=e.target;
  if(t.id==="heroPlay"||(t.closest&&t.closest(".ep")))showPlayer();});
 const pnav=$("#bottomNav");
 if(pnav){
  if(!pnav.querySelector('[href="index.html#questoes"]')){
   const PI={questoes:'<path d="M9 9a3 3 0 1 1 4.6 2.3c-.9.5-1.6 1-1.6 2.2"/><circle cx="12" cy="17.5" r=".6" fill="currentColor"/><circle cx="12" cy="12" r="9"/>',
    revisao:'<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19a2 2 0 0 1 2-2h13M9 7h6M9 11h4"/>',
    aulas:'<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M10 9l5 2.5-5 2.5zM8 21h8"/>',
    leis:'<path d="M12 4v16M7 20h10M12 6H5m7 0h7"/><path d="M5 6l-2.5 6a3.5 3.5 0 0 0 5 0zM19 6l-2.5 6a3.5 3.5 0 0 0 5 0z"/>'};
   const extra=[["aulas","Aulas"],["leis","Leis"],["questoes","Questões"],["revisao","Revisão"]]
    .map(t=>`<a href="index.html#${t[0]}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${PI[t[0]]}</svg><span>${t[1]}</span></a>`).join("");
   pnav.insertAdjacentHTML("beforeend",extra);
  }
  ordenarNav(pnav);
  const on=pnav.querySelector("a.on");if(on)on.setAttribute("aria-current","page");
 }
 /* Navegação sempre presente na playlist: no PC/tablet largo a mesma
    barra lateral do Início (antes sumia e só restava "Todas as
    playlists"); no celular/tablet estreito vale a barra inferior de
    8 itens, que o CSS mantém fixa abaixo de 980px. */
 document.body.classList.add("dg-playlist-page");
 if(!$(".side")){
  const NI={inicio:'<path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z"/>',
   audios:'<path d="M4 15v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="4" height="7" rx="2"/><rect x="17" y="14" width="4" height="7" rx="2"/><path d="M19 21a4 4 0 0 1-4 0"/>',
   aulas:'<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M10 9l5 2.5-5 2.5zM8 21h8"/>',
   leis:'<path d="M12 4v16M7 20h10M12 6H5m7 0h7"/><path d="M5 6l-2.5 6a3.5 3.5 0 0 0 5 0zM19 6l-2.5 6a3.5 3.5 0 0 0 5 0z"/>',
   apostilas:'<path d="M5 4a2 2 0 0 1 2-2h13v18H7a2 2 0 0 0-2 2z"/><path d="M5 18a2 2 0 0 1 2-2h13"/>',
   questoes:'<path d="M9 9a3 3 0 1 1 4.6 2.3c-.9.5-1.6 1-1.6 2.2"/><circle cx="12" cy="17.5" r=".6" fill="currentColor"/><circle cx="12" cy="12" r="9"/>',
   revisao:'<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19a2 2 0 0 1 2-2h13M9 7h6M9 11h4"/>',
   concursos:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>'};
  const NL={inicio:"Início",audios:"Podcasts",aulas:"Aulas",leis:"Leis",
   apostilas:"Apostilas",questoes:"Questões",revisao:"Revisão",concursos:"Concursos"};
  const item=id=>`<a href="index.html#${id}"${id==="audios"?' class="on" aria-current="page"':""}><svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${NI[id]}</svg><span>${NL[id]}</span></a>`;
  const side=document.createElement("aside");
  side.className="side dg-playlist-side";
  side.innerHTML=`<div class="side-brand">${DG_MARK}<div class="brand">DG Concursos<small>Plataforma de estudos</small></div></div>
   <nav aria-label="Navegação principal">
    ${NAV_GRUPOS.map(([nome,ids])=>`<p class="side-sec">${nome}</p>${ids.map(item).join("")}`).join("")}
   </nav>
   <p class="foot">Progresso salvo neste navegador.</p>`;
  document.body.insertBefore(side,document.body.firstChild);
 }
 const slug=(document.title||"").toLowerCase().includes("sp águas")?"sp-aguas":
   location.pathname.split("/").pop().replace(".html","");
 const head=$(".section-head");
 if(head){
  const box=document.createElement("div");box.className="dg-capitulos";
  box.innerHTML=`<h2>Capítulos</h2><div id="dgCaps"></div>`;
  const markBtn=document.createElement("button");
  markBtn.type="button";markBtn.className="btn soft dg-mark-btn";markBtn.id="dgMark";
  markBtn.textContent="✓ Marcar ouvido";
  const playerSub=$("#playerSub");
  if(playerSub)playerSub.insertBefore(markBtn,$("#playerClose"));
  /* Apostila direto do player maximizado, sem pausar o episódio:
     reaproveita o botão da página (mesmo PDF e título). */
  if(playerSub&&!$("#playerApostila")){
   const apoBtn=document.createElement("button");
   apoBtn.type="button";apoBtn.className="btn soft dg-pdf-btn";apoBtn.id="playerApostila";
   apoBtn.textContent="▤ Apostila";
   apoBtn.setAttribute("aria-label","Abrir apostila sem pausar o episódio");
   apoBtn.onclick=()=>{const b=$("#apostilaBtn");if(b)b.click()};
   playerSub.insertBefore(apoBtn,$("#playerClose"));
  }
  const extras=$("#playerExtras");
  if(extras)extras.appendChild(box);else head.before(box);
  let capsAtivoTotal=-1;
  const renderCaps=()=>{
   const rows=$$("#list .ep");
   $("#dgCaps").innerHTML=rows.map((r,i)=>{
    const t=(r.querySelector("h3")||{}).textContent||("Bloco "+(i+1));
    const d=(r.querySelector(".dur")||{}).textContent||"";
    return `<button type="button" class="dg-cap ${r.classList.contains("active")?"atual":""}" data-cap="${i}">
     <span class="n">${i+1}</span><span style="flex:1">${esc(t.replace(/comece aqui|✓ concluído/g,"").trim())}</span>
     <span>${esc(d)}</span></button>`}).join("");
   $$("#dgCaps [data-cap]").forEach(b=>b.onclick=()=>{
    const r=$$("#list .ep")[+b.dataset.cap];
    if(r){r.click();setSlimExpanded(playerEl,expandBtn,false);
     window.scrollTo({top:0,behavior:"smooth"})}});
  };
  let capsQueued=false,capsAtivo=-2;
  new MutationObserver(()=>{
   const rows=$$("#list .ep");
   const ativo=rows.findIndex(r=>r.classList.contains("active"));
   if(ativo===capsAtivo&&rows.length===capsAtivoTotal)return;
   capsAtivo=ativo;capsAtivoTotal=rows.length;
   if(capsQueued)return;capsQueued=true;
   requestAnimationFrame(()=>{capsQueued=false;renderCaps()});
  }).observe($("#list"),{childList:true,subtree:true,attributes:true,attributeFilter:["class"]});
  renderCaps();
  $("#dgMark").onclick=()=>{setSlimExpanded(playerEl,expandBtn,true);
   let p={eps:{},last:null};
   try{p=JSON.parse(store.get("cs:progress:"+slug)||JSON.stringify(p))}catch(e){}
   const active=$("#list .ep.active")||$("#list .ep");
   const title=active?(active.querySelector("h3")||{}).textContent:"";
   const m=/Bloco\s+(\d+)/.exec(title||"");const block=m?+m[1]:1;
   const cur=p.eps[block]||{pos:0,dur:audio.duration||0,done:false};
   cur.done=!cur.done;if(cur.done)cur.pos=cur.dur||audio.duration||cur.pos;
   p.eps[block]=cur;store.set("cs:progress:"+slug,JSON.stringify(p));
   $("#dgMark").textContent=cur.done?"✓ Ouvido":"✓ Marcar ouvido";
   const st=$("#status");if(st)st.textContent=cur.done?"Episódio marcado como ouvido. Recarregue para ver o progresso atualizado na lista.":"Marca de ouvido retirada.";
  };
 }
 return; /* páginas de player param aqui */
}

/* ---------- Página inicial / abas ---------- */
if(!$(".main"))return;
const ICON={questoes:'<path d="M9 9a3 3 0 1 1 4.6 2.3c-.9.5-1.6 1-1.6 2.2"/><circle cx="12" cy="17.5" r=".6" fill="currentColor"/><circle cx="12" cy="12" r="9"/>',
 revisao:'<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19a2 2 0 0 1 2-2h13M9 7h6M9 11h4"/>',
 aulas:'<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M10 9l5 2.5-5 2.5zM8 21h8"/>',
 leis:'<path d="M12 4v16M7 20h10M12 6H5m7 0h7"/><path d="M5 6l-2.5 6a3.5 3.5 0 0 0 5 0zM19 6l-2.5 6a3.5 3.5 0 0 0 5 0z"/>'};
const icon=n=>`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;
const main=$(".main"),footer=main.querySelector("footer");
function addSection(id,html){
 const s=document.createElement("section");s.className="section";s.dataset.s=id;s.innerHTML=html;
 main.insertBefore(s,footer);return s;
}
/* Série Aulas longas: dados em dados-aulas.js (window.DG_AULAS_DADOS),
   binários em aulas/<concurso>/. Player próprio da aba, progresso e ouvido
   em localStorage (dg:aulas-progress), PDF no visualizador de ladinho
   pelo data-pdf que o index já trata. Filtros próprios da aba, sem tocar
   nos filtros de Podcasts/Apostilas. */
const AULAS_DADOS=window.DG_AULAS_DADOS||{grupos:[],totalAulas:0};
const AULAS_FLAT=AULAS_DADOS.grupos.flatMap(g=>g.aulas.map(a=>({...a,concurso:g.nome,slug:g.slug})));
const aulasSec=addSection("aulas",`
 <p class="eyebrow">Aula longa de professor · série separada dos podcasts</p>
 <h1>Aulas</h1>
 <p class="lead">${AULAS_DADOS.totalAulas} aulas longas com PDF.</p>
 <div class="dg-aulas-tools">
  <input type="search" id="aulasBusca" class="dg-aulas-busca" placeholder="Buscar aula por tema…"
   aria-label="Buscar aula por tema">
  <div class="dg-aulas-chips" role="group" aria-label="Filtrar aulas por concurso">
   <button type="button" class="chip on" data-aulas-filtro="" aria-pressed="true">Todos</button>
   ${AULAS_DADOS.grupos.map(g=>`<button type="button" class="chip" data-aulas-filtro="${esc(g.slug)}"
     aria-pressed="false">${esc(g.nome)} · ${g.aulas.length}</button>`).join("")}
  </div>
 </div>
 <div class="dg-score" id="aulasScore"></div>
 <div id="aulasLista"></div>
 <p class="dg-aulas-vazio" id="aulasVazio" hidden>Nenhuma aula com esse tema neste filtro. Limpe a busca para ver a série inteira.</p>
 <div class="dg-aulas-player dg-slim" id="aulasPlayer" hidden role="region" aria-label="Player da aula">
  <div class="dg-slim-row">
   <button type="button" class="dg-slim-main" id="aulasExpand" aria-expanded="false"
    aria-controls="aulasPanel" aria-label="Expandir controles da aula">
    <span class="dg-slim-thumb" id="aulasThumb" aria-hidden="true"></span>
    <span class="dg-slim-txt"><b id="aulasPlayerTitulo"></b>
     <span class="dg-slim-sub"><span id="aulasPlayerRotulo">Tocando agora</span> · <span id="aulasPlayerTempo"></span></span></span>
    <span class="dg-slim-chev" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 6.5l7.5 9h-15z"/></svg></span>
   </button>
   <button type="button" class="dg-slim-play" id="aulasPlay" aria-pressed="false" aria-label="Ouvir aula"></button>
  </div>
  <div class="dg-slim-panel" id="aulasPanel" aria-hidden="true"><div class="dg-slim-panel-in">
   <audio id="aulasAudio" preload="metadata"></audio>
   ${seekBarHTML("aulasSeek","Posição da aula")}
   <div class="dg-aulas-controls">
    <div class="dg-player-main">
     <button type="button" class="btn soft dg-nav-btn" id="aulasPrev" aria-label="Aula anterior" title="Aula anterior">${ICO_PREV}</button>
     <button type="button" class="btn soft dg-speed-btn" id="aulasSpeed" aria-label="Velocidade da aula">1×</button>
     <button type="button" class="btn soft dg-nav-btn" id="aulasNext" aria-label="Próxima aula" title="Próxima aula">${ICO_NEXT}</button>
    </div>
    <div class="dg-player-sub">
     <button type="button" class="btn soft dg-mark-btn" id="aulasMark">✓ Marcar ouvido</button>
     <button type="button" class="btn soft dg-pdf-btn" id="aulasSlides"
      aria-label="Abrir slides sem pausar a aula">▤ Slides</button>
     <button type="button" class="btn soft dg-close-btn" id="aulasClose" aria-label="Fechar player">✕ Fechar</button>
    </div>
   </div>
   <div class="dg-aulas-caps" id="aulasCaps"></div>
  </div></div>
  <div class="dg-slim-progress" id="aulasProgress" role="slider" tabindex="0"
   aria-label="Progresso da aula" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i id="aulasProgressFill"></i></div>
 </div>`);
let aulasProg={};
try{aulasProg=JSON.parse(store.get("dg:aulas-progress")||"{}")}catch(e){}
const aulasSave=()=>store.set("dg:aulas-progress",JSON.stringify(aulasProg));
let aulasFiltro="",aulasBusca="",aulasAtual=null,aulasSeekBar=null;
let aulasResumePendente=null; /* {id,pos}: seek de retomada aguardando metadados */
const fmtTempo=s=>{s=Math.max(0,Math.floor(s||0));return Math.floor(s/60)+":"+String(s%60).padStart(2,"0")};
const AULA_META={"sp-aguas":{data:"31/01",prova:"2027-01-31",cor:"#f47230",org:"SP Águas · Agência de Águas do Estado de São Paulo",glifo:"≋",icone:'<path d="M12 3c3.2 4.2 6 7.4 6 10.6A6 6 0 0 1 6 13.6C6 10.4 8.8 7.2 12 3z"/>'},
"camara":{data:"17/01",prova:"2027-01-17",cor:"#257de0",org:"Câmara dos Deputados",glifo:"§",icone:'<path d="M4 21h16M6 21V10M10 21V10M14 21V10M18 21V10M3 10l9-6 9 6z"/>'},
"ipa-sp":{data:"14/02",prova:"2027-02-14",cor:"#00b894",org:"IPA-SP · Instituto de Pesquisas Ambientais",glifo:"❦",icone:'<path d="M5 19C5 10 12 4 20 4c0 8-5 15-14 15"/><path d="M5 19c3-6 7-9 11-11"/>'},
"jandira":{data:"21/02",prova:"2027-02-21",cor:"#ee7fac",org:"Prefeitura de Jandira",glifo:"♣",icone:'<path d="M12 3l5 7h-3l4 6H6l4-6H7z"/><path d="M12 16v5"/>'},
"cetesb":{data:"07/03",prova:"2027-03-07",cor:"#f2a600",org:"CETESB · Companhia Ambiental do Estado de São Paulo",glifo:"⚙",icone:'<path d="M4 21V10l6 4v-4l6 4V6h4v15z"/><path d="M4 21h16"/>'},
"tj-sp":{data:"14/03",prova:"2027-03-14",cor:"#6a4ce2",org:"TJ-SP · Tribunal de Justiça de São Paulo",glifo:"⚖",icone:'<path d="M12 4v16M7 20h10M12 6H5m7 0h7"/><path d="M5 6l-2.5 6a3.5 3.5 0 0 0 5 0zM19 6l-2.5 6a3.5 3.5 0 0 0 5 0z"/>'}};

/* Mais aulas do tema: links externos oficiais (Univesp, USP, Unicamp,
   Embrapa, órgãos) por aula, dados em dados-aulas.js (linksExternos).
   Bloco discreto recolhido no fim do card; abre em nova aba. */
function aulasLinksHTML(a){
 const links=(a.linksExternos||[]).filter(l=>l&&l.url&&/^https?:\/\//.test(l.url));
 if(!links.length)return "";
 return `<details class="dg-aula-mais"><summary><span class="dg-aula-mais-rotulo">Mais aulas do tema</span> <span class="dg-aula-mais-count">${links.length}</span></summary>
  <ul>${links.map(l=>`<li><a href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">
   <span class="dg-aula-mais-fonte">${esc(l.fonte||"")}${l.tipo?" · "+esc(l.tipo):""}</span>
   <span class="dg-aula-mais-titulo">${esc(l.titulo||l.url)}</span>
   <span class="dg-aula-mais-seta" aria-hidden="true">↗</span></a></li>`).join("")}</ul></details>`;
}
function aulasRender(){
 const lista=$("#aulasLista");if(!lista)return;
 const q=aulasBusca.trim().toLowerCase();
 let visiveis=0;
 lista.innerHTML=AULAS_DADOS.grupos
  .filter(g=>!aulasFiltro||g.slug===aulasFiltro)
  .map(g=>{
   const rows=g.aulas.filter(a=>!q||(a.titulo+" "+a.tema).toLowerCase().includes(q));
   visiveis+=rows.length;
   if(!rows.length)return "";
   const ouvidas=g.aulas.filter(a=>aulasProg[a.id]&&aulasProg[a.id].done).length;
   const gm=AULA_META[g.slug]||{data:"",glifo:"DG",icone:""};
   return `<div class="dg-aulas-grupo"><img class="grupo-logo" src="assets/logos/${esc(g.slug)}.png" alt="Logo ${esc(g.nome)}" loading="lazy" decoding="async"><h2>${esc(g.nome)}</h2>
     <span class="pill count">${g.aulas.length} aulas</span>
     <span class="pill">${ouvidas} ouvida${ouvidas===1?"":"s"}</span>
     ${gm.data?`<span class="pill">Prova ${gm.data}</span>`:""}</div>
    <div class="dg-aulas-grid">${rows.map(a=>{
     const p=aulasProg[a.id]||{};
     const pct=p.done?100:(p.dur&&p.pos?Math.min(100,Math.round(p.pos/p.dur*100)):0);
     return `<article class="dg-aula-item dg-aula-tile ${aulasAtual&&aulasAtual.id===a.id?"atual":""} ${p.done?"ouvida":""}" data-aula="${esc(a.id)}" tabindex="0" aria-label="Ouvir ${esc(g.nome)} aula ${a.numero}: ${esc(a.titulo)}">
      <div class="dg-aula-cover dg-capa-${esc(g.slug)}" style="background:${SLIM_CORES[g.slug]||""}" data-art="${esc(gm.glifo)}">
       <span class="org-logo dg-aula-logo"><img src="assets/logos/${esc(g.slug)}.png" alt="Logo ${esc(g.nome)}" loading="lazy" decoding="async"></span>
       <span class="dg-aula-cover-txt"><small>Aula ${String(a.numero).padStart(2,"0")}</small><b>${esc(g.nome)}</b></span>
       ${p.done?'<span class="dg-aula-check" aria-label="Ouvida">✓</span>':""}
      </div>
      <div class="dg-aula-corpo">
       <div class="org">${esc(g.nome)} · Aula ${String(a.numero).padStart(2,"0")}</div>
       <h3>${esc(a.titulo)}</h3>
       ${a.tema?`<p>${esc(a.tema)}</p>`:""}
       <div class="meta dg-aula-pills">
        <span class="pill ready">${esc(a.duracao)}</span>
        ${gm.data?`<span class="pill count">Prova ${gm.data}</span>`:""}
        <span class="pill">${p.done?"✓ ouvido":pct?pct+"% ouvido":"Nova"}</span>
       </div>
       <span class="dg-aula-barra" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Progresso da aula"><i style="width:${pct}%"></i></span>
       <div class="dg-aula-acoes">
        <button type="button" class="btn dg-aula-ouvir" data-aulas-play="${esc(a.id)}">▶ ${pct&&!p.done?"Continuar":"Ouvir"}</button>
        <button type="button" class="btn soft" data-pdf="${esc(a.acompanhamento)}" data-pdf-aula="${esc(a.id)}"
         data-pdf-title="Acompanhamento · ${esc(g.nome)} · Aula ${a.numero}">Slides</button>
        <button type="button" class="btn soft" data-pdf="${esc(a.roteiro)}" data-pdf-track="${esc(a.id)}"
         data-pdf-title="Roteiro · ${esc(g.nome)} · Aula ${a.numero}${a.roteiroUnico?" (roteiro único da série)":""}">Roteiro</button>
        <button type="button" class="btn soft" data-aulas-mark="${esc(a.id)}"
         aria-pressed="${p.done?"true":"false"}" title="${p.done?"Ouvido — toque para desmarcar":"Marcar ouvido"}">${p.done?"✓ Ouvido":"✓ Marcar"}</button>
       </div>
       ${aulasLinksHTML(a)}
      </div></article>`}).join("")}</div>`}).join("");
 $("#aulasVazio").hidden=visiveis>0;
 const ouvidas=AULAS_FLAT.filter(a=>aulasProg[a.id]&&aulasProg[a.id].done).length;
 const emAndamento=AULAS_FLAT.filter(a=>{const p=aulasProg[a.id];return p&&!p.done&&p.pos>30}).length;
 $("#aulasScore").innerHTML=`
  <div class="stat"><b>${AULAS_DADOS.totalAulas}</b><span>aulas</span></div>
  <div class="stat"><b>${ouvidas}</b><span>ouvidas</span></div>
  <div class="stat"><b>${emAndamento}</b><span>em andamento</span></div>
  <div class="stat"><b>${Math.floor((AULAS_DADOS.duracaoTotalSeg||0)/3600)}h${String(Math.floor(((AULAS_DADOS.duracaoTotalSeg||0)%3600)/60)).padStart(2,"0")}</b><span>de aula</span></div>`;
}
/* Atualização direcionada de um card + placar, sem reconstruir os 57
   cards (e recarregar 57 logos) a cada play, pausa ou marcação. */
function aulasScoreAtualizar(){
 const ouvidas=AULAS_FLAT.filter(a=>aulasProg[a.id]&&aulasProg[a.id].done).length;
 const emAndamento=AULAS_FLAT.filter(a=>{const p=aulasProg[a.id];return p&&!p.done&&p.pos>30}).length;
 const stats=$$("#aulasScore .stat b");
 if(stats[1])stats[1].textContent=ouvidas;
 if(stats[2])stats[2].textContent=emAndamento;
}
function aulasAtualizarCard(id){
 const card=document.querySelector(`.dg-aula-item[data-aula="${id}"]`);
 const a=AULAS_FLAT.find(x=>x.id===id);
 if(card&&a){
  const p=aulasProg[id]||{};
  const pct=p.done?100:(p.dur&&p.pos?Math.min(100,Math.round(p.pos/p.dur*100)):0);
  card.classList.toggle("ouvida",!!p.done);
  card.classList.toggle("atual",!!(aulasAtual&&aulasAtual.id===id));
  const barra=card.querySelector(".dg-aula-barra");
  if(barra){barra.setAttribute("aria-valuenow",pct);
   const fill=barra.querySelector("i");if(fill)fill.style.width=pct+"%"}
  const pills=card.querySelectorAll(".dg-aula-pills .pill");
  const status=pills[pills.length-1];
  if(status)status.textContent=p.done?"✓ ouvido":pct?pct+"% ouvido":"Nova";
  const ouvir=card.querySelector("[data-aulas-play]");
  if(ouvir)ouvir.textContent="▶ "+(pct&&!p.done?"Continuar":"Ouvir");
  const marcar=card.querySelector("[data-aulas-mark]");
  if(marcar){marcar.textContent=p.done?"✓ Ouvido":"✓ Marcar";
   marcar.setAttribute("aria-pressed",p.done?"true":"false")}
  const cover=card.querySelector(".dg-aula-cover");
  if(cover){let check=cover.querySelector(".dg-aula-check");
   if(p.done&&!check){check=document.createElement("span");
    check.className="dg-aula-check";check.setAttribute("aria-label","Ouvida");
    check.textContent="✓";cover.appendChild(check)}
   else if(!p.done&&check)check.remove()}
 }
 aulasScoreAtualizar();
 renderHomeAulas();
}
function aulasMarcarAtual(){
 $$(".dg-aula-item.atual").forEach(c=>c.classList.remove("atual"));
 if(aulasAtual){const card=document.querySelector(
  `.dg-aula-item[data-aula="${aulasAtual.id}"]`);
  if(card)card.classList.add("atual")}
}
/* Suas aulas no Início: um card por concurso, no mesmo padrão visual e
   de tamanho dos cards de playlist (.grid + .card). Clicar em qualquer
   área abre a aba Aulas filtrada naquele concurso e toca de onde parou
   (aula em andamento mais recente, senão a primeira não ouvida). */
function homeAulaContinuar(g){
 let best=null;
 g.aulas.forEach(a=>{const p=aulasProg[a.id];
  if(p&&!p.done&&p.pos>30&&(!best||(p.at||0)>best.at))best={a,at:p.at||0}});
 if(best)return best.a;
 return g.aulas.find(a=>!(aulasProg[a.id]&&aulasProg[a.id].done))||g.aulas[0];
}
function renderHomeAulas(){
 const el=$("#homeAulas");if(!el)return;
 const q=(($("#q")||{}).value||"").trim().toLowerCase();
 const grupos=AULAS_DADOS.grupos.slice().sort((a,b)=>{
  const pa=(AULA_META[a.slug]||{}).prova||"9999",pb=(AULA_META[b.slug]||{}).prova||"9999";
  return pa<pb?-1:pa>pb?1:0});
 const visiveis=grupos.filter(g=>{
  if(!q)return true;
  const gm=AULA_META[g.slug]||{};
  const hay=(g.nome+" "+(gm.org||"")+" "+g.slug).toLowerCase();
  return q.split(/\s+/).every(w=>hay.includes(w))});
 el.innerHTML=visiveis.length?visiveis.map(g=>{
  const gm=AULA_META[g.slug]||{};
  const totalSeg=g.aulas.reduce((s,a)=>s+(a.duracaoSeg||0),0);
  let ouvidoSeg=0,ouvidas=0;
  g.aulas.forEach(a=>{const p=aulasProg[a.id]||{};
   if(p.done){ouvidas++;ouvidoSeg+=a.duracaoSeg||0}
   else ouvidoSeg+=Math.min(p.pos||0,a.duracaoSeg||0)});
  const pct=totalSeg?Math.min(100,Math.round(ouvidoSeg/totalSeg*100)):0;
  const todas=ouvidas===g.aulas.length;
  const alvo=homeAulaContinuar(g);
  const durTxt=Math.floor(totalSeg/3600)+"h"+String(Math.round(totalSeg%3600/60)).padStart(2,"0")+"min";
  let provaPill="";
  if(gm.prova){const p=gm.prova.split("-");
   const dias=Math.round((new Date(+p[0],+p[1]-1,+p[2])-
    new Date(new Date().getFullYear(),new Date().getMonth(),new Date().getDate()))/86400000);
   const lab=dias>1?dias+" dias":dias===1?"amanhã":dias===0?"hoje":"já foi";
   provaPill=`<span class="pill count">Prova ${p[2]}/${p[1]}/${p[0]} · ${lab}</span>`}
  return `<article class="card" data-home-aulas="${esc(g.slug)}" tabindex="0" role="button"
    aria-label="Abrir aulas de ${esc(g.nome)} e ${pct&&!todas?"continuar":"ouvir"}">
   <div class="cover" style="background:${SLIM_CORES[g.slug]||""}">
    <span class="org-logo"><img src="assets/logos/${esc(g.slug)}.png" alt="Logo ${esc(g.nome)}" loading="lazy" decoding="async"></span><div></div>
    <div><small>Aulas</small><b>${esc(g.nome)}</b></div>
   </div>
   <div class="org"><span class="dot" style="background:${gm.cor||"#8bc34a"}"></span>${esc(gm.org||g.nome)}</div>
   <h3>${esc(g.nome)}</h3>
   <p class="cargo">${todas?"Todas ouvidas":pct?"Continue":"Comece"}: Aula ${String(alvo.numero).padStart(2,"0")} — ${esc(alvo.titulo)}</p>
   <div class="meta">
    <span class="pill ready">Pronto</span>
    ${provaPill}
    <span class="pill">${g.aulas.length} aulas · ${durTxt}</span>
   </div>
   ${pct>0?`<div class="progress" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Progresso das aulas"><i style="width:${pct}%"></i></div>
   <div class="progress-lab"><span>${ouvidas} de ${g.aulas.length} aulas ouvidas</span><span>${pct}%</span></div>`
   :`<div class="progress card-prog-vazio" aria-hidden="true"><i style="width:0"></i></div>
   <div class="progress-lab card-prog-vazio" aria-hidden="true"><span>0 de ${g.aulas.length} aulas ouvidas</span><span>0%</span></div>`}
   <div class="spacer"></div>
   <button type="button" class="btn" data-home-aulas-btn="${esc(g.slug)}">▶ ${todas?"Ouvir de novo":pct?"Continuar aulas":"Ouvir aulas"}</button>
  </article>`}).join("")
  :`<div class="empty-msg">Nenhuma aula por aqui com essa busca.<br>Limpe a busca para ver suas aulas.</div>`;
}
function abrirHomeAulas(slug){
 const g=AULAS_DADOS.grupos.find(x=>x.slug===slug);if(!g)return;
 aulasFiltro=slug;
 $$("[data-aulas-filtro]").forEach(x=>{const on=x.dataset.aulasFiltro===slug;
  x.classList.toggle("on",on);x.setAttribute("aria-pressed",on?"true":"false")});
 aulasRender();
 showTab("aulas");
 const alvo=homeAulaContinuar(g);
 if(alvo)aulasPlay(alvo.id);
}
document.addEventListener("click",e=>{
 const card=e.target.closest&&e.target.closest("[data-home-aulas]");
 if(card){abrirHomeAulas(card.dataset.homeAulas);return}
 const t=e.target.closest&&e.target.closest('[data-tab="inicio"]');
 if(t)renderHomeAulas();
});
document.addEventListener("keydown",e=>{
 if(e.key!=="Enter"&&e.key!==" ")return;
 const card=e.target&&e.target.closest?e.target.closest("[data-home-aulas]"):null;
 if(card&&e.target===card){e.preventDefault();abrirHomeAulas(card.dataset.homeAulas)}
});
let homeAulasBuscaT=null;
const homeQ=$("#q");
if(homeQ)homeQ.addEventListener("input",()=>{
 clearTimeout(homeAulasBuscaT);
 homeAulasBuscaT=setTimeout(renderHomeAulas,160)});
renderHomeAulas();
const aulasAudio=$("#aulasAudio");
const aulasCloseBtn=$("#aulasClose");
wireSlim($("#aulasPlayer"),$("#aulasExpand"));
makeMiniDraggable($("#aulasPlayer"),"aulas");
if(aulasCloseBtn)aulasCloseBtn.addEventListener("click",()=>{aulasSavePos();dgPause(aulasAudio);
 setSlimExpanded($("#aulasPlayer"),$("#aulasExpand"),false);
 $("#aulasPlayer").hidden=true;document.body.classList.remove("dg-aulas-tocando");if(aulasAtual)aulasAtualizarCard(aulasAtual.id);
 if(typeof miniRender==="function")miniRender()});
function aulasSyncPlay(){
 const playing=aulasAudio&&!aulasAudio.paused&&!aulasAudio.ended;
 const b=$("#aulasPlay");
 if(b){b.innerHTML=playing
   ?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>'
   :'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
  b.classList.toggle("is-playing",!!playing);
  b.setAttribute("aria-pressed",playing?"true":"false");
  b.setAttribute("aria-label",playing?"Pausar aula":"Ouvir aula")}
}
function aulasSavePos(){
 if(!aulasAtual||!aulasAudio)return;
 if(aulasAudio.dataset.trackId&&aulasAudio.dataset.trackId!==aulasAtual.id)return;
 const p=aulasProg[aulasAtual.id]||{};
 /* Retomada pendente: play/timeupdate disparam com currentTime~0 antes de
    o loadedmetadata aplicar o seek. Gravar esse ~0 apagava a posição
    salva (mesmo objeto) e a aula voltava do começo. Mantém a pendente. */
 if(aulasResumePendente&&aulasResumePendente.id===aulasAtual.id&&
    aulasAudio.currentTime<aulasResumePendente.pos-2){
  p.pos=aulasResumePendente.pos;
  p.dur=p.dur||aulasAtual.duracaoSeg||0;p.at=Date.now();
  aulasProg[aulasAtual.id]=p;aulasSave();return;}
 p.pos=aulasAudio.currentTime;p.dur=aulasAudio.duration||aulasAtual.duracaoSeg||p.dur||0;
 p.at=Date.now();
 if(p.dur&&p.pos>=p.dur-5)p.done=true;
 aulasProg[aulasAtual.id]=p;aulasSave();
}
function aulasSyncSlidesBtn(){
 const b=$("#aulasSlides");if(!b||!aulasAtual)return;
 b.dataset.pdf=aulasAtual.acompanhamento;
 b.dataset.pdfAula=aulasAtual.id;
 b.dataset.pdfTitle=`Acompanhamento · ${aulasAtual.concurso} · Aula ${aulasAtual.numero}`;
}
function aulasPlay(id,autoplay=true,alternar=false){
 const a=AULAS_FLAT.find(x=>x.id===id);if(!a||!aulasAudio)return;
 if(aulasAtual&&aulasAtual.id===id&&aulasAudio.src){
  /* Mesmo áudio já carregado: nunca reseta. Continuar/Ouvir só toca;
     só o botão do player alterna play/pause. */
  $("#aulasPlayer").hidden=false;aulasSyncSlidesBtn();pdfMiniSerie="aulas";
  miniTrack=a;
  const leisAu=$("#leisAudio");if(leisAu)dgPause(leisAu);
  const leisPlayerEl=$("#leisPlayer");if(leisPlayerEl)leisPlayerEl.hidden=true;
  /* Mesmo áudio no mini: adota a posição dele e pausa o elemento do
     mini, senão os dois tocavam a mesma aula e pausar um não parava. */
  if(miniAudio&&miniAudio.src&&miniAudio.dataset.trackId===id){
   if(miniAudio.currentTime>0&&(!miniAudio.paused||aulasAudio.currentTime<1))
    aulasAudio.currentTime=miniAudio.currentTime;
   dgPause(miniAudio);
  }else if(miniAudio)dgPause(miniAudio);
  if(!autoplay){miniRender();return}
  if(!aulasAudio.paused){if(alternar)dgPause(aulasAudio);miniRender();return}
  const p=aulasProg[id]||{};
  if(!aulasResumePendente&&aulasAudio.currentTime<1&&p.pos>10&&!p.done&&
     aulasAudio.readyState>=1&&p.pos<(aulasAudio.duration||0)-10)
   aulasAudio.currentTime=p.pos;
  dgPlay(aulasAudio);miniRender();return;
 }
 aulasSavePos();
 const leisAu=$("#leisAudio");if(leisAu)dgPause(leisAu);
 const leisPlayerEl2=$("#leisPlayer");if(leisPlayerEl2)leisPlayerEl2.hidden=true;
 pdfMiniSerie="aulas";
 /* Mini com esta ou outra aula: salva a posição dele e pausa antes de
    trocar, senão o pause do mini gravava o currentTime~0 daqui por cima. */
 if(miniAudio&&miniAudio.src)miniSave(miniAudio);
 dgPause(miniAudio);
 miniTrack=a;
 aulasAtual=a;
 const p=aulasProg[a.id]||{};
 const posSalva=(!p.done&&p.pos>0)?p.pos:0;
 aulasResumePendente=posSalva?{id:a.id,pos:posSalva}:null;
 aulasAudio.dataset.trackId=a.id;
 aulasAudio.src=a.mp3;
 const aplicarRetomada=()=>{
  if(!aulasResumePendente||aulasResumePendente.id!==a.id)return;
  const pos=aulasResumePendente.pos;aulasResumePendente=null;
  if(pos<(aulasAudio.duration||0)-10)aulasAudio.currentTime=pos;
  aulasSavePos();};
 if(aulasAudio.readyState>=1)aplicarRetomada();
 else aulasAudio.addEventListener("loadedmetadata",aplicarRetomada,{once:true});
 $("#aulasPlayer").hidden=false;
 setSlimExpanded($("#aulasPlayer"),$("#aulasExpand"),false);
 document.body.classList.add("dg-aulas-tocando");
 const athumb=$("#aulasThumb");
 athumb.style.background=SLIM_CORES[a.slug]||SLIM_CORES["sp-aguas"];
 athumb.innerHTML=`<img src="assets/logos/${a.slug}.png" alt="" decoding="async">`;athumb.classList.add("org-thumb");
 syncSlimProgress($("#aulasProgress"),$("#aulasProgressFill"),p.pos||0,p.dur||a.duracaoSeg||0);
 if(aulasSeekBar)aulasSeekBar.sync(p.pos||0,p.dur||a.duracaoSeg||0);
 const aulasTit=$("#aulasPlayerTitulo");
 aulasTit.textContent=`${a.concurso} · Aula ${String(a.numero).padStart(2,"0")} — ${a.titulo}`;
 aulasTit.title=aulasTit.textContent;
 $("#aulasPlayerRotulo").textContent=p.pos&&!p.done?"Continuando de onde parou":"Tocando agora";
 $("#aulasMark").textContent=p.done?"✓ Ouvido":"✓ Marcar ouvido";
 aulasSyncSlidesBtn();
 const caps=(a.capitulos||[]).filter(c=>c.titulo);
 $("#aulasCaps").innerHTML=caps.length?`<h3>Capítulos da aula</h3>`+caps.map(c=>{
  const m=/(\d+):(\d{2})/.exec(c.tempo||"");
  const seg=m?+m[1]*60+ +m[2]:null;
  return `<button type="button" class="dg-cap" ${seg===null?"disabled":""} data-aulas-cap="${seg??""}">
   <span style="flex:1">${esc(c.titulo)}</span><span>${esc(c.tempo||"")}</span></button>`}).join(""):"";
 $$("#aulasCaps [data-aulas-cap]").forEach(b=>b.onclick=()=>{
  if(b.dataset.aulasCap!==""){aulasResumePendente=null;miniTrack=a;pdfMiniSerie="aulas";
   const leisAu=$("#leisAudio");if(leisAu)dgPause(leisAu);
   aulasAudio.currentTime=+b.dataset.aulasCap;dgPlay(aulasAudio)}});
 if(autoplay)dgPlay(aulasAudio);
 syncAulaNav();
 aulasMarcarAtual();
}
/* Anterior/próxima dentro do mesmo concurso, na ordem da série */
function aulaVizinha(atual,delta){
 if(!atual)return null;
 const g=AULAS_DADOS.grupos.find(x=>x.slug===atual.slug);
 if(!g)return null;
 const i=g.aulas.findIndex(a=>a.id===atual.id);
 const alvo=g.aulas[i+delta];
 return alvo?{...alvo,concurso:g.nome,slug:g.slug}:null;
}
function syncAulaNav(){
 const base=aulasAtual||(miniTrack&&miniTrack.serie!=="leis"?miniTrack:null);
 const temPrev=!!aulaVizinha(base,-1),temNext=!!aulaVizinha(base,1);
 [["#aulasPrev",temPrev],["#aulasNext",temNext]].forEach(([sel,tem])=>{
   const b=$(sel);if(b)b.disabled=!tem});
 const miniLei=miniTrack&&miniTrack.serie==="leis";
 const mPrev=miniLei?!!leiVizinhaDe(miniTrack,-1):temPrev;
 const mNext=miniLei?!!leiVizinhaDe(miniTrack,1):temNext;
 [["#dgMiniPrev",mPrev],["#dgMiniNext",mNext]].forEach(([sel,tem])=>{
   const b=$(sel);if(b)b.disabled=!tem});
}
function aulasGo(delta){
 const alvo=aulaVizinha(aulasAtual||(miniTrack&&miniTrack.serie!=="leis"?miniTrack:null),delta);
 if(alvo){aulasPlay(alvo.id);return true}
 return false;
}
if(aulasAudio){
 aulasSec.addEventListener("click",e=>{
  const play=e.target.closest("[data-aulas-play]");
  if(play){aulasPlay(play.dataset.aulasPlay);return}
  const mark=e.target.closest("[data-aulas-mark]");
  if(mark){const id=mark.dataset.aulasMark;const p=aulasProg[id]||{};
   p.done=!p.done;if(p.done&&aulasAtual&&aulasAtual.id===id)p.pos=aulasAudio.duration||p.pos||0;
   aulasProg[id]=p;aulasSave();
   if(aulasAtual&&aulasAtual.id===id)$("#aulasMark").textContent=p.done?"✓ Ouvido":"✓ Marcar ouvido";
   aulasAtualizarCard(id);return}
  /* Card inteiro clicável: abre o player e toca. Botões internos
     (Slides/Roteiro/Marcar/Ouvir) já foram tratados ou são <button>,
     então não disparam o card. */
  if(e.target.closest("button,a,input,select,summary,details,[data-pdf]"))return;
  const card=e.target.closest(".dg-aula-item[data-aula]");
  if(card){
   const id=card.dataset.aula;
   if(aulasAtual&&aulasAtual.id===id&&aulasAudio.src){
    $("#aulasPlayer").hidden=false;
    setSlimExpanded($("#aulasPlayer"),$("#aulasExpand"),true);
    aulasPlay(id);
   }else aulasPlay(id);
  }
 });
 aulasSec.addEventListener("keydown",e=>{
  if(e.key!=="Enter"&&e.key!==" ")return;
  const card=e.target.closest&&e.target.closest(".dg-aula-item[data-aula]");
  if(card&&e.target===card){e.preventDefault();aulasPlay(card.dataset.aula)}
 });
 $$("[data-aulas-filtro]").forEach(b=>b.onclick=()=>{
  aulasFiltro=b.dataset.aulasFiltro;
  $$("[data-aulas-filtro]").forEach(x=>{const on=x===b;x.classList.toggle("on",on);
   x.setAttribute("aria-pressed",on?"true":"false")});
  aulasRender()});
 let aulasBuscaT=null;
 $("#aulasBusca").addEventListener("input",e=>{
  clearTimeout(aulasBuscaT);
  aulasBuscaT=setTimeout(()=>{aulasBusca=e.target.value;aulasRender()},160)});
 $("#aulasPlay").onclick=e=>{if(aulasAtual)aulasPlay(aulasAtual.id,true,true);if(e.detail>0)e.currentTarget.blur()};
 $("#aulasPrev").onclick=()=>aulasGo(-1);
 $("#aulasNext").onclick=()=>aulasGo(1);
 const speeds=[1,1.25,1.5,1.75,2,0.75];let speedIdx=0;
 $("#aulasSpeed").onclick=e=>{speedIdx=(speedIdx+1)%speeds.length;
  aulasAudio.playbackRate=speeds[speedIdx];
  e.currentTarget.textContent=String(speeds[speedIdx]).replace(".",",")+"×"};
 $("#aulasMark").onclick=()=>{if(!aulasAtual)return;
  const p=aulasProg[aulasAtual.id]||{};p.done=!p.done;
  if(p.done)p.pos=aulasAudio.duration||p.pos||0;
  aulasProg[aulasAtual.id]=p;aulasSave();
  $("#aulasMark").textContent=p.done?"✓ Ouvido":"✓ Marcar ouvido";aulasAtualizarCard(aulasAtual.id)};
 aulasSeekBar=wireSeekBar($("#aulasSeek"),{
  curEl:$("#aulasSeekCur"),totEl:$("#aulasSeekTot"),
  getDur:()=>aulasAudio.duration||(aulasAtual||{}).duracaoSeg||0,
  onSeek:r=>{aulasResumePendente=null;seekAudioRatio(aulasAudio,r,()=>{aulasSavePos();
   $("#aulasPlayerTempo").textContent=fmtTempo(aulasAudio.currentTime)+" de "+
    fmtTempo(aulasAudio.duration||(aulasAtual||{}).duracaoSeg)})},
  onDelta:d=>{aulasResumePendente=null;aulasAudio.currentTime=Math.min(aulasAudio.duration||0,Math.max(0,aulasAudio.currentTime+d))},
  onCancel:()=>aulasSeekBar.sync(aulasAudio.currentTime,aulasAudio.duration||(aulasAtual||{}).duracaoSeg||0)});
 wireSlimProgress($("#aulasProgress"),
  r=>{aulasResumePendente=null;seekAudioRatio(aulasAudio,r,aulasSavePos)},
  d=>{aulasResumePendente=null;aulasAudio.currentTime=Math.min(aulasAudio.duration||0,Math.max(0,aulasAudio.currentTime+d))},
  r=>syncSlimProgress($("#aulasProgress"),$("#aulasProgressFill"),r*100,100));
 let lastSave=0;
 aulasAudio.addEventListener("timeupdate",()=>{
  if(aulasSeekBar&&!aulasSeekBar.isDragging())
   aulasSeekBar.sync(aulasAudio.currentTime,aulasAudio.duration||(aulasAtual||{}).duracaoSeg||0);
  if(!aulasSeekBar||!aulasSeekBar.isDragging()){
   const tempoTxt=fmtTempo(aulasAudio.currentTime)+" de "+fmtTempo(aulasAudio.duration|| (aulasAtual||{}).duracaoSeg);
   const tempoEl=$("#aulasPlayerTempo");
   if(tempoEl.textContent!==tempoTxt)tempoEl.textContent=tempoTxt;}
  syncSlimProgress($("#aulasProgress"),$("#aulasProgressFill"),aulasAudio.currentTime,aulasAudio.duration||(aulasAtual||{}).duracaoSeg||0);
  if(Date.now()-lastSave>5000){lastSave=Date.now();aulasSavePos()}});
 ["play","pause","ended"].forEach(ev=>aulasAudio.addEventListener(ev,()=>{
  aulasSyncPlay();aulasSavePos();if(ev!=="play"&&aulasAtual)aulasAtualizarCard(aulasAtual.id);
  /* Fila da série: terminou, entra a próxima aula do concurso */
  if(ev==="ended")aulasGo(1)}));
 aulasSyncPlay();
 aulasRender();
}

/* ---------- Mini-player global flutuante (home e todas as abas) ----------
   Estilo streaming: fica acima da navegação inferior, translúcido com blur,
   capa/thumb, título, play/pause de verdade e progresso fino na base.
   Mostra a última aula ouvida ou, sem histórico, o piloto da SP Águas.
   Sincroniza com o player da aba Aulas sem duplicar áudio: um pausa o outro
   e, se for a mesma aula, o mini comanda o próprio aulasAudio. */
const MINI_CORES=SLIM_CORES;
let miniTrack=null,miniDismissed=false,miniCapsTrackId=null,miniSpeedIdx=0,miniSeekBar=null;
let miniResumePendente=null; /* {id,pos}: seek de retomada aguardando metadados */
const MINI_SPEEDS=[1,1.25,1.5,1.75,2,0.75];
try{miniDismissed=sessionStorage.getItem("dg:mini-dismissed")==="1"}catch(e){}
const miniEl=document.createElement("div");
miniEl.className="dg-mini dg-slim";miniEl.id="dgMini";miniEl.setAttribute("role","region");
miniEl.setAttribute("aria-label","Mini-player da aula");
miniEl.innerHTML=`
 <div class="dg-slim-row">
  <button type="button" class="dg-mini-main dg-slim-main" id="dgMiniMain" aria-expanded="false"
   aria-controls="dgMiniPanel" aria-label="Expandir controles da aula">
   <span class="dg-mini-thumb dg-slim-thumb" id="dgMiniThumb" aria-hidden="true"></span>
   <span class="dg-mini-txt dg-slim-txt"><b id="dgMiniTitulo"></b><span id="dgMiniSub"></span></span>
   <span class="dg-slim-chev" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 6.5l7.5 9h-15z"/></svg></span>
  </button>
  <button type="button" class="dg-mini-play dg-slim-play" id="dgMiniPlay" aria-pressed="false" aria-label="Ouvir aula">
   <svg viewBox="0 0 24 24" aria-hidden="true"><path class="dg-mini-ico-play" d="M8 5v14l11-7z"/>
   <path class="dg-mini-ico-pause" d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>
  </button>
 </div>
 <div class="dg-slim-panel" id="dgMiniPanel" aria-hidden="true"><div class="dg-slim-panel-in">
  ${seekBarHTML("dgMiniSeek","Posição da aula")}
  <div class="dg-mini-controls">
   <div class="dg-player-main">
    <button type="button" class="btn soft dg-nav-btn" id="dgMiniPrev" aria-label="Aula anterior" title="Aula anterior">${ICO_PREV}</button>
    <button type="button" class="btn soft dg-speed-btn" id="dgMiniSpeed" aria-label="Velocidade da aula">1×</button>
    <button type="button" class="btn soft dg-nav-btn" id="dgMiniNext" aria-label="Próxima aula" title="Próxima aula">${ICO_NEXT}</button>
   </div>
   <div class="dg-player-sub">
    <button type="button" class="btn soft dg-mark-btn" id="dgMiniMark">✓ Marcar ouvido</button>
    <button type="button" class="btn soft dg-pdf-btn" id="dgMiniSlides"
     aria-label="Abrir slides sem pausar a aula">▤ Slides</button>
    <button type="button" class="btn soft dg-close-btn" id="dgMiniX" aria-label="Esconder mini-player">✕ Fechar</button>
   </div>
  </div>
  <div class="dg-mini-caps" id="dgMiniCaps"></div>
 </div></div>
 <div class="dg-mini-bar dg-slim-progress" id="dgMiniProgress" role="slider" tabindex="0"
  aria-label="Progresso da aula" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i id="dgMiniBar"></i></div>
 <audio id="dgMiniAudio" preload="metadata"></audio>`;
document.body.appendChild(miniEl);
/* Mini quadradinho sobre os slides/PDF aberto: canto inferior direito,
   bem pequeno para não cobrir a leitura. Play/pause verde, barra de
   evolução e tempo atual/total, atualizando enquanto toca. O mini
   grande some enquanto o PDF está aberto (CSS body.dg-pdf-open).
   Nasce no body, mas o pdf-viewer.js move ele para dentro do
   visualizador ao abrir: fora dele, some em tela cheia. */
const pdfMiniEl=document.createElement("div");
pdfMiniEl.className="dg-pdf-mini";pdfMiniEl.id="dgPdfMini";
pdfMiniEl.setAttribute("role","region");
pdfMiniEl.setAttribute("aria-label","Player reduzido sobre os slides");
pdfMiniEl.innerHTML=`
 <button type="button" class="dg-pdf-mini-play" id="dgPdfMiniPlay"
  aria-pressed="false" aria-label="Ouvir aula">
  <svg viewBox="0 0 24 24" aria-hidden="true"><path class="dg-mini-ico-play" d="M8 5v14l11-7z"/>
  <path class="dg-mini-ico-pause" d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>
 </button>
 <span class="dg-pdf-mini-tempo" id="dgPdfMiniTempo">0:00 / 0:00</span>
 <div class="dg-pdf-mini-bar" id="dgPdfMiniProgress" role="slider" tabindex="0"
  aria-label="Posição da aula" aria-valuemin="0" aria-valuemax="100"
  aria-valuenow="0"><i id="dgPdfMiniBar"></i></div>`;
document.body.appendChild(pdfMiniEl);
/* Qual série o mini sobre os slides comanda: sem isto ele ficava preso
   na última Aula longa (ex.: 62:30) mesmo com slides/áudio de Leis
   (ex.: 41:49) abertos. Troca ao dar play ou abrir slides de cada série. */
let pdfMiniSerie="aulas",pdfMiniLeisId=null;
function pdfMiniSync(pos,dur,playing){
 const tempo=$("#dgPdfMiniTempo");
 const txt=fmtTempo(pos||0)+" / "+fmtTempo(dur||0);
 if(tempo&&tempo.textContent!==txt)tempo.textContent=txt;
 syncSlimProgress($("#dgPdfMiniProgress"),$("#dgPdfMiniBar"),pos||0,dur||0);
 const b=$("#dgPdfMiniPlay");
 if(b&&b._dgPlaying!==!!playing){b._dgPlaying=!!playing;
  b.classList.toggle("is-playing",!!playing);
  b.setAttribute("aria-pressed",playing?"true":"false");
  b.setAttribute("aria-label",playing?"Pausar aula":"Ouvir aula")}
}
const miniAudio=$("#dgMiniAudio");
function miniPick(){
 if(aulasAtual)return aulasAtual;
 let best=null,bestAt=-1;
 AULAS_FLAT.forEach(a=>{const p=aulasProg[a.id];
  if(p&&(p.pos>0||p.done)&&(p.at||0)>bestAt){best=a;bestAt=p.at||0}});
 if(best&&!(aulasProg[best.id]||{}).done)return best;
 try{const saved=JSON.parse(store.get("dg:mini-player")||"null");
  const a=saved&&AULAS_FLAT.find(x=>x.id===saved.id);if(a)return a}catch(e){}
 return AULAS_FLAT.find(a=>a.id==="sp-aguas-01")||AULAS_FLAT[0]||null;
}
function miniAudioAtivo(){
 /* Mini universal: comanda o elemento da série que está na tela dele
    (Aulas, Leis ou o próprio elemento do mini), nunca um áudio velho. */
 if(miniTrack&&miniTrack.serie==="leis"){
  const leisAu=$("#leisAudio");if(leisAu)return leisAu;
 }
 return (aulasAtual&&miniTrack&&aulasAtual.id===miniTrack.id&&aulasAudio&&aulasAudio.src)
  ?aulasAudio:miniAudio;
}
function miniProgAtual(){
 return miniTrack&&miniTrack.serie==="leis"
  ?(leisProg[miniTrack.id]||{}):(aulasProg[(miniTrack||{}).id]||{});
}
function miniRender(){
 /* O mini sempre representa o elemento que está tocando agora */
 const leisAuSync=$("#leisAudio");
 if(leisAuSync&&!leisAuSync.paused&&!leisAuSync.ended&&leisAtual)miniTrack=leisAtual;
 else if(aulasAudio&&!aulasAudio.paused&&!aulasAudio.ended&&aulasAtual)miniTrack=aulasAtual;
 if(!miniTrack)miniTrack=miniPick();
 if(!miniTrack){miniEl.hidden=true;return}
 const a=miniTrack,ehLei=a.serie==="leis",p=miniProgAtual();
 const au=miniAudioAtivo();
 const auDaFaixa=au&&au.src&&(!au.dataset.trackId||au.dataset.trackId===a.id);
 const pos=auDaFaixa?au.currentTime:(p.pos||0);
 const dur=(auDaFaixa&&au.duration)||p.dur||a.duracaoSeg||0;
 const playing=au&&!au.paused&&!au.ended;
 /* Thumb e título só mudam quando troca a aula: recriar a <img> a cada
    timeupdate forçava decode da logo várias vezes por segundo. */
 const thumb=$("#dgMiniThumb");
 if(thumb.dataset.trackId!==a.id){thumb.dataset.trackId=a.id;thumb.dataset.slug=a.slug;
  thumb.style.background=MINI_CORES[a.slug]||MINI_CORES["sp-aguas"];
  thumb.innerHTML=`<img src="assets/logos/${a.slug}.png" alt="" decoding="async">`;
  thumb.classList.add("org-thumb");
  $("#dgMiniTitulo").textContent=a.titulo;}
 const subTxt=`${a.concurso} · ${ehLei?"Leis":"Aula"} ${String(a.numero).padStart(2,"0")}`+
  (pos>5&&dur?` · ${fmtTempo(pos)} de ${fmtTempo(dur)}`:` · ${a.duracao}`);
 const subEl=$("#dgMiniSub");
 if(subEl.textContent!==subTxt)subEl.textContent=subTxt;
 syncSlimProgress($("#dgMiniProgress"),$("#dgMiniBar"),pos,dur);
 if(ehLei){pdfMiniSerie="leis";pdfMiniLeisId=a.id;pdfMiniSync(pos,dur,playing)}
 else if(pdfMiniSerie!=="leis")pdfMiniSync(pos,dur,playing);
 if(miniSeekBar&&!miniSeekBar.isDragging())miniSeekBar.sync(pos,dur);
 syncAulaNav();
 const sl=$("#dgMiniSlides");
 if(sl&&sl.dataset.pdfAula!==a.id){sl.dataset.pdf=a.acompanhamento;
  sl.dataset.pdfAula=a.id;
  sl.dataset.pdfTitle=ehLei?`Slides · Leis em Aula · ${a.concurso} · Aula ${a.numero}`
   :`Acompanhamento · ${a.concurso} · Aula ${a.numero}`}
 const mk=$("#dgMiniMark");
 const mkTxt=p.done?"✓ Ouvido":"✓ Marcar ouvido";
 if(mk&&mk.textContent!==mkTxt)mk.textContent=mkTxt;
 if(miniCapsTrackId!==a.id){miniCapsTrackId=a.id;miniRenderCaps(a)}
 const b=$("#dgMiniPlay");
 if(b._dgPlaying!==!!playing){b._dgPlaying=!!playing;
  b.classList.toggle("is-playing",!!playing);
  b.setAttribute("aria-pressed",playing?"true":"false");
  b.setAttribute("aria-label",playing?"Pausar aula":"Ouvir aula");}
 if(miniEl._dgTocando!==!!playing){miniEl._dgTocando=!!playing;
  miniEl.classList.toggle("tocando",!!playing);}
 /* Some só quando o player grande da mesma série está aberto na aba
    dele. Fora da aba, o mini é o controle do áudio que está rolando
    (antes ele sumia com lei tocando e o áudio ficava órfão). */
 const aulasAberta=!!document.querySelector('.section[data-s="aulas"].on');
 const playerAberto=!$("#aulasPlayer").hidden;
 const leisAberta=!!document.querySelector('.section[data-s="leis"].on');
 const leisPlayerEl=$("#leisPlayer");
 const leisPlayerAberto=!!(leisPlayerEl&&!leisPlayerEl.hidden);
 const miniOculto=miniDismissed||(!ehLei&&aulasAberta&&playerAberto)||
  (ehLei&&leisAberta&&leisPlayerAberto);
 if(miniEl.hidden!==miniOculto)miniEl.hidden=miniOculto;
 if(document.body._dgMiniOn!==!miniOculto){document.body._dgMiniOn=!miniOculto;
  document.body.classList.toggle("dg-mini-on",!miniOculto);}
}
function miniSave(origem){
 if(!miniTrack)return;
 if(miniTrack.serie==="leis"){leisSavePos();return}
 const au=origem||miniAudioAtivo();
 if(!au||!au.src)return;
 /* Só grava do elemento que realmente guarda esta faixa: o pause do
    mini ao abrir a mesma aula no player grande gravava o ~0 dele. */
 if(au.dataset.trackId&&au.dataset.trackId!==miniTrack.id)return;
 if(au===aulasAudio&&(!aulasAtual||aulasAtual.id!==miniTrack.id))return;
 const pendente=(au===miniAudio&&miniResumePendente&&miniResumePendente.id===miniTrack.id)?miniResumePendente:
  (au===aulasAudio&&aulasResumePendente&&aulasResumePendente.id===miniTrack.id)?aulasResumePendente:null;
 const pos=(pendente&&au.currentTime<pendente.pos-2)?pendente.pos:(au.currentTime||0);
 const dur=au.duration||miniTrack.duracaoSeg||0;
 const p=aulasProg[miniTrack.id]||{};
 p.pos=pos;p.dur=dur;p.at=Date.now();
 if(dur&&pos>=dur-5)p.done=true;
 aulasProg[miniTrack.id]=p;aulasSave();
 store.set("dg:mini-player",JSON.stringify({id:miniTrack.id,pos,at:Date.now()}));
}
function miniRenderCaps(a){
 const box=$("#dgMiniCaps");if(!box)return;
 const caps=(a.capitulos||[]).filter(c=>c.titulo);
 box.innerHTML=caps.length?`<h3>Capítulos da aula</h3>`+caps.map(c=>{
  const m=/(\d+):(\d{2})/.exec(c.tempo||"");
  const seg=m?+m[1]*60+ +m[2]:null;
  return `<button type="button" class="dg-cap" ${seg===null?"disabled":""} data-mini-cap="${seg??""}">
   <span style="flex:1">${esc(c.titulo)}</span><span>${esc(c.tempo||"")}</span></button>`}).join(""):"";
 $$("#dgMiniCaps [data-mini-cap]").forEach(b=>b.onclick=()=>{
  if(b.dataset.miniCap!=="")miniSeekTo(+b.dataset.miniCap,true)});
 /* miniSeekTo resolve a série (leis/aulas) pelo miniTrack atual */
}
function miniEnsureAudio(){
 if(!miniTrack)miniTrack=miniPick();if(!miniTrack)return null;
 const a=miniTrack;
 if(a.serie==="leis"){
  const leisAu=$("#leisAudio");if(!leisAu)return null;
  if(!leisAtual||leisAtual.id!==a.id||!leisAu.src)leisPlay(a.id,false);
  return leisAu;
 }
 if(aulasAtual&&aulasAtual.id===a.id&&aulasAudio.src){
  const p=aulasProg[a.id]||{};
  if(!aulasResumePendente&&aulasAudio.paused&&aulasAudio.currentTime<1&&p.pos>10&&!p.done&&
     aulasAudio.readyState>=1&&p.pos<(aulasAudio.duration||0)-10)
   aulasAudio.currentTime=p.pos;
  return aulasAudio;}
 if(aulasAudio&&!aulasAudio.paused){aulasSavePos();dgPause(aulasAudio)}
 const leisAuMini=$("#leisAudio");if(leisAuMini)dgPause(leisAuMini);
 if(miniAudio.dataset.trackId===a.id&&miniAudio.src){
  /* Mesmo áudio já carregado no mini: não reseta o src nem a posição. */
  const p=aulasProg[a.id]||{};
  if(!miniResumePendente&&miniAudio.paused&&miniAudio.currentTime<1&&p.pos>10&&!p.done&&
     miniAudio.readyState>=1&&p.pos<(miniAudio.duration||0)-10)
   miniAudio.currentTime=p.pos;
  miniAudio.playbackRate=MINI_SPEEDS[miniSpeedIdx];
  return miniAudio;}
 /* Troca de faixa no mini: salva a posição da faixa anterior antes. */
 if(miniAudio.dataset.trackId&&miniAudio.dataset.trackId!==a.id&&!miniResumePendente){
  const anterior=AULAS_FLAT.find(x=>x.id===miniAudio.dataset.trackId);
  if(anterior){const pa=aulasProg[anterior.id]||{};
   pa.pos=miniAudio.currentTime;
   pa.dur=miniAudio.duration||anterior.duracaoSeg||pa.dur||0;pa.at=Date.now();
   aulasProg[anterior.id]=pa;aulasSave()}}
 const p=aulasProg[a.id]||{};
 const posSalva=(!p.done&&p.pos>0)?p.pos:0;
 miniResumePendente=posSalva?{id:a.id,pos:posSalva}:null;
 miniAudio.dataset.trackId=a.id;
 miniAudio.src=a.mp3;
 const aplicarRetomada=()=>{
  if(!miniResumePendente||miniResumePendente.id!==a.id)return;
  const pos=miniResumePendente.pos;miniResumePendente=null;
  if(pos<(miniAudio.duration||0)-10)miniAudio.currentTime=pos;
  miniSave(miniAudio);miniRender();};
 if(miniAudio.readyState>=1)aplicarRetomada();
 else miniAudio.addEventListener("loadedmetadata",aplicarRetomada,{once:true});
 miniAudio.playbackRate=MINI_SPEEDS[miniSpeedIdx];
 return miniAudio;
}
function miniSeekTo(seg,tocar){
 const au=miniEnsureAudio();if(!au)return;
 if(au===miniAudio)miniResumePendente=null;
 if(au===aulasAudio)aulasResumePendente=null;
 if(miniTrack&&miniTrack.serie==="leis")leisResumePendente=null;
 const aplicar=()=>{au.currentTime=Math.min(au.duration||seg,Math.max(0,seg));
  delete au.dataset.seekPendente;miniSave(au);miniRender();
  if(tocar)dgPlay(au);};
 if(au.duration)aplicar();
 else{au.dataset.seekPendente="1";
  au.addEventListener("loadedmetadata",aplicar,{once:true});}
}
function miniSeekBy(delta){
 const au=miniAudioAtivo();
 const base=(au&&au.src&&(!au.dataset.trackId||au.dataset.trackId===(miniTrack||{}).id))
  ?au.currentTime:(miniProgAtual().pos||0);
 miniSeekTo(Math.max(0,base+delta),false);
}
function miniSeekRatio(r){
 const dur=miniAudioAtivo().duration||(miniTrack||{}).duracaoSeg||0;
 if(dur)miniSeekTo(r*dur,false);
}
function miniToggle(){
 if(!miniTrack)miniTrack=miniPick();if(!miniTrack)return;
 if(miniTrack.serie==="leis"){
  pdfMiniSerie="leis";pdfMiniLeisId=miniTrack.id;
  const leisAu=$("#leisAudio");
  if(leisAtual&&leisAtual.id===miniTrack.id&&leisAu&&leisAu.src)
   leisPlay(miniTrack.id,true,true);
  else leisPlay(miniTrack.id);
  miniRender();return;
 }
 pdfMiniSerie="aulas";
 const au=miniEnsureAudio();if(!au)return;
 if(au.paused)dgPlay(au);else dgPause(au);
 miniRender();
}
$("#dgMiniPlay").addEventListener("click",e=>{
 miniToggle();if(e.detail>0)e.currentTarget.blur();
});
$("#dgPdfMiniPlay").addEventListener("click",e=>{
 pdfMiniToggle();if(e.detail>0)e.currentTarget.blur();
});
/* Barra do mini sobre os slides também busca: tocar vai ao ponto,
   arrastar mostra a prévia no tempo e soltar busca, igual às outras. */
wireSlimProgress($("#dgPdfMiniProgress"),
 r=>pdfMiniSeekRatio(r),
 d=>pdfMiniSeekBy(d),
 r=>{const dur=pdfMiniDuracao();
  syncSlimProgress($("#dgPdfMiniProgress"),$("#dgPdfMiniBar"),r*100,100);
  const tempo=$("#dgPdfMiniTempo");
  if(tempo)tempo.textContent=fmtTempo(r*dur)+" / "+fmtTempo(dur)});
wireSlim(miniEl,$("#dgMiniMain"));
makeMiniDraggable(miniEl,"mini");
makeMiniDraggable(pdfMiniEl,"pdf-mini");
wireSlimProgress($("#dgMiniProgress"),miniSeekRatio,miniSeekBy,
 r=>syncSlimProgress($("#dgMiniProgress"),$("#dgMiniBar"),r*100,100));
miniSeekBar=wireSeekBar($("#dgMiniSeek"),{
 curEl:$("#dgMiniSeekCur"),totEl:$("#dgMiniSeekTot"),
 getDur:()=>miniAudioAtivo().duration||(miniTrack||{}).duracaoSeg||0,
 onSeek:r=>miniSeekRatio(r),
 onDelta:d=>miniSeekBy(d),
 onCancel:()=>miniRender()});
function miniGo(delta){
 if(!miniTrack)miniTrack=miniPick();if(!miniTrack)return false;
 if(miniTrack.serie==="leis"){
  const alvo=leiVizinhaDe(miniTrack,delta);if(!alvo)return false;
  leisSavePos();miniTrack=alvo;miniCapsTrackId=null;leisPlay(alvo.id);
  miniRender();return true;
 }
 /* Se a aula está no player grande, troca lá para não duplicar áudio */
 if(aulasAtual&&aulasAtual.id===miniTrack.id&&aulasAudio.src)return aulasGo(delta);
 const alvo=aulaVizinha(miniTrack,delta);
 if(!alvo)return false;
 miniSave();miniTrack=alvo;miniCapsTrackId=null;
 const au=miniEnsureAudio();if(au)dgPlay(au);
 miniRender();aulasMarcarAtual();
 return true;
}
$("#dgMiniPrev").addEventListener("click",()=>miniGo(-1));
$("#dgMiniNext").addEventListener("click",()=>miniGo(1));
$("#dgMiniSpeed").addEventListener("click",e=>{
 miniSpeedIdx=(miniSpeedIdx+1)%MINI_SPEEDS.length;
 const v=MINI_SPEEDS[miniSpeedIdx];
 miniAudioAtivo().playbackRate=v;miniAudio.playbackRate=v;
 e.currentTarget.textContent=String(v).replace(".",",")+"×";});
$("#dgMiniMark").addEventListener("click",()=>{
 if(!miniTrack)miniTrack=miniPick();if(!miniTrack)return;
 if(miniTrack.serie==="leis"){
  const p=leisProg[miniTrack.id]||{};p.done=!p.done;
  if(p.done)p.pos=miniAudioAtivo().duration||miniTrack.duracaoSeg||p.pos||0;
  leisProg[miniTrack.id]=p;leisSave();
  if(leisAtual&&leisAtual.id===miniTrack.id)
   $("#leisMark").textContent=p.done?"✓ Ouvido":"✓ Marcar ouvido";
  miniRender();leisRender();return;
 }
 const p=aulasProg[miniTrack.id]||{};p.done=!p.done;
 if(p.done)p.pos=miniAudioAtivo().duration||miniTrack.duracaoSeg||p.pos||0;
 aulasProg[miniTrack.id]=p;aulasSave();miniRender();aulasAtualizarCard(miniTrack.id);});
$("#dgMiniX").addEventListener("click",()=>{
 miniSave();dgPause(miniAudioAtivo()); /* fechar pausa, sem órfão */
 setSlimExpanded(miniEl,$("#dgMiniMain"),false);
 miniDismissed=true;
 try{sessionStorage.setItem("dg:mini-dismissed","1")}catch(e){}
 miniRender();
});
let miniLastSave=0,miniLastRender=0;
["play","pause","ended","timeupdate","loadedmetadata"].forEach(ev=>
 miniAudio.addEventListener(ev,()=>{
  /* timeupdate: render no máximo ~2x/s (barra/contador), salvar a cada 5s */
  if(ev==="timeupdate"){
   if(Date.now()-miniLastRender<450)return;
   miniLastRender=Date.now();
   if(Date.now()-miniLastSave>=5000){miniLastSave=Date.now();miniSave(miniAudio)}
   miniRender();return}
  miniLastSave=Date.now();miniSave(miniAudio);miniRender();
  if((ev==="ended"||ev==="pause")&&miniTrack&&miniTrack.serie!=="leis")aulasAtualizarCard(miniTrack.id);
  if(ev==="ended")miniGo(1);
 }));
if(aulasAudio){
 aulasAudio.addEventListener("play",()=>{
  if(aulasAudio.paused)return; /* play atrasado barrado pelo árbitro */
  if(aulasAtual)miniTrack=aulasAtual;
  miniRender();
 });
 ["pause","ended","timeupdate"].forEach(ev=>
  aulasAudio.addEventListener(ev,()=>{
   if(ev==="timeupdate"&&Date.now()-miniLastRender<450)return;
   miniLastRender=Date.now();
   if(aulasAtual)miniTrack=aulasAtual;miniRender()}));
}
document.addEventListener("click",e=>{
 if(e.target.closest&&e.target.closest("[data-tab],[data-go]"))setTimeout(miniRender,0);
});
const salvarPosicoes=()=>{aulasSavePos();miniSave(miniAudio);
 if(miniTrack&&aulasAtual&&aulasAtual.id===miniTrack.id)miniSave(aulasAudio);
 try{leisSavePos()}catch(e){}};
window.addEventListener("pagehide",salvarPosicoes);
document.addEventListener("visibilitychange",()=>{
 if(document.visibilityState==="hidden")salvarPosicoes()});
const miniObs=new MutationObserver(miniRender);
miniObs.observe(aulasSec,{attributes:true,attributeFilter:["class"]});
miniObs.observe($("#aulasPlayer"),{attributes:true,attributeFilter:["hidden"]});
miniRender();
try{
 const aulaParam=new URLSearchParams(location.search).get("aula");
 const aulaLink=aulaParam&&AULAS_FLAT.find(a=>a.id===aulaParam);
 if(aulaLink){
  showTab("aulas");
  miniTrack=aulaLink;
  aulasPlay(aulaLink.id,false);
  setSlimExpanded($("#aulasPlayer"),$("#aulasExpand"),true);
  miniRender();
 }
}catch(e){}



/* ---------- Série Leis em Aula (nova, separada de Aulas/Podcasts) ----------
   Lei por lei/grupo, decoreba técnica, lei seca, pegadinhas e questões
   reais integrais nos PDFs. Dados em dados-leis.js; binários leis/<slug>/.
   Progresso próprio (dg:leis-progress), sem tocar no das Aulas. */
const LEIS_DADOS=window.DG_LEIS_DADOS||{grupos:[],totalAulas:0,duracaoTotalSeg:0};
const LEIS_FLAT=LEIS_DADOS.grupos.flatMap(g=>g.aulas.map(a=>({...a,concurso:g.nome,slug:g.slug,serie:"leis"})));
const leisSec=addSection("leis",`
 <p class="eyebrow">Leis em Aula · série nova, lei por lei</p>
 <h1>Leis</h1>
 <p class="lead">${LEIS_DADOS.totalAulas} aulas de legislação com decoreba técnica, lei seca e questões reais.</p>
 <div class="dg-aulas-tools">
  <input type="search" id="leisBusca" class="dg-aulas-busca" placeholder="Buscar lei ou tema…"
   aria-label="Buscar lei ou tema">
  <div class="dg-aulas-chips" role="group" aria-label="Filtrar Leis em Aula por concurso">
   <button type="button" class="chip on" data-leis-filtro="" aria-pressed="true">Todos</button>
   ${LEIS_DADOS.grupos.map(g=>`<button type="button" class="chip" data-leis-filtro="${esc(g.slug)}"
     aria-pressed="false">${esc(g.nome)} · ${g.aulas.length}</button>`).join("")}
  </div>
 </div>
 <div class="dg-score" id="leisScore"></div>
 <div id="leisLista"></div>
 <p class="dg-aulas-vazio" id="leisVazio" hidden>Nenhuma aula de lei com esse tema neste filtro.</p>
 <div class="dg-aulas-player dg-slim" id="leisPlayer" hidden role="region" aria-label="Player de Leis em Aula">
  <div class="dg-slim-row">
   <button type="button" class="dg-slim-main" id="leisExpand" aria-expanded="false"
    aria-controls="leisPanel" aria-label="Expandir controles da aula de lei">
    <span class="dg-slim-thumb" id="leisThumb" aria-hidden="true"></span>
    <span class="dg-slim-txt"><b id="leisPlayerTitulo"></b>
     <span class="dg-slim-sub"><span id="leisPlayerRotulo">Tocando agora</span> · <span id="leisPlayerTempo"></span></span></span>
    <span class="dg-slim-chev" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 6.5l7.5 9h-15z"/></svg></span>
   </button>
   <button type="button" class="dg-slim-play" id="leisPlay" aria-pressed="false" aria-label="Ouvir aula de lei"></button>
  </div>
  <div class="dg-slim-panel" id="leisPanel" aria-hidden="true"><div class="dg-slim-panel-in">
   <audio id="leisAudio" preload="metadata"></audio>
   ${seekBarHTML("leisSeek","Posição da aula de lei")}
   <div class="dg-aulas-controls">
    <div class="dg-player-main">
     <button type="button" class="btn soft dg-nav-btn" id="leisPrev" aria-label="Aula de lei anterior">${ICO_PREV}</button>
     <button type="button" class="btn soft dg-speed-btn" id="leisSpeed" aria-label="Velocidade da aula de lei">1×</button>
     <button type="button" class="btn soft dg-nav-btn" id="leisNext" aria-label="Próxima aula de lei">${ICO_NEXT}</button>
    </div>
    <div class="dg-player-sub">
     <button type="button" class="btn soft dg-mark-btn" id="leisMark">✓ Marcar ouvido</button>
     <button type="button" class="btn soft dg-pdf-btn" id="leisSlides"
      aria-label="Abrir slides sem pausar a aula de lei">▤ Slides</button>
     <button type="button" class="btn soft dg-close-btn" id="leisClose" aria-label="Fechar player">✕ Fechar</button>
    </div>
   </div>
   <div class="dg-aulas-caps" id="leisCaps"></div>
  </div></div>
  <div class="dg-slim-progress" id="leisProgress" role="slider" tabindex="0"
   aria-label="Progresso da aula de lei" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i id="leisProgressFill"></i></div>
 </div>`);
let leisProg={};
try{leisProg=JSON.parse(store.get("dg:leis-progress")||"{}")}catch(e){}
const leisSave=()=>store.set("dg:leis-progress",JSON.stringify(leisProg));
let leisFiltro="",leisBusca="",leisAtual=null,leisSeekBar=null,leisResumePendente=null;
const leisAudio=$("#leisAudio");
function leisRender(){
 const lista=$("#leisLista");if(!lista)return;
 const q=leisBusca.trim().toLowerCase();let visiveis=0;
 lista.innerHTML=LEIS_DADOS.grupos.filter(g=>!leisFiltro||g.slug===leisFiltro).map(g=>{
  const rows=g.aulas.filter(a=>!q||(a.titulo+" "+a.tema+" "+(a.leis||[]).join(" ")).toLowerCase().includes(q));
  visiveis+=rows.length;if(!rows.length)return "";
  const ouvidas=g.aulas.filter(a=>leisProg[a.id]&&leisProg[a.id].done).length;
  const gm=AULA_META[g.slug]||{data:"",glifo:"§"};
  return `<div class="dg-aulas-grupo"><img class="grupo-logo" src="assets/logos/${esc(g.slug)}.png" alt="Logo ${esc(g.nome)}" loading="lazy" decoding="async"><h2>${esc(g.nome)}</h2>
    <span class="pill count">${g.aulas.length} aulas de leis</span><span class="pill">${ouvidas} ouvida${ouvidas===1?"":"s"}</span>
    ${gm.data?`<span class="pill">Prova ${gm.data}</span>`:""}</div>
   <div class="dg-aulas-grid">${rows.map(a=>{
    const p=leisProg[a.id]||{};
    const pct=p.done?100:(p.dur&&p.pos?Math.min(100,Math.round(p.pos/p.dur*100)):0);
    return `<article class="dg-aula-item dg-aula-tile ${leisAtual&&leisAtual.id===a.id?"atual":""} ${p.done?"ouvida":""}" data-lei="${esc(a.id)}" tabindex="0" aria-label="Ouvir Leis em Aula ${esc(g.nome)} aula ${a.numero}: ${esc(a.titulo)}">
     <div class="dg-aula-cover dg-capa-${esc(g.slug)}" style="background:${SLIM_CORES[g.slug]||""}" data-art="§">
      <span class="org-logo dg-aula-logo"><img src="assets/logos/${esc(g.slug)}.png" alt="Logo ${esc(g.nome)}" loading="lazy" decoding="async"></span>
      <span class="dg-aula-cover-txt"><small>Leis · Aula ${String(a.numero).padStart(2,"0")}</small><b>${esc(g.nome)}</b></span>
      ${p.done?'<span class="dg-aula-check" aria-label="Ouvida">✓</span>':""}
     </div>
     <div class="dg-aula-corpo">
      <div class="org">${esc(g.nome)} · Leis em Aula ${String(a.numero).padStart(2,"0")}</div>
      <h3>${esc(a.titulo)}</h3>${a.tema?`<p>${esc(a.tema)}</p>`:""}
      <div class="meta dg-aula-pills"><span class="pill ready">${esc(a.duracao)}</span>
       ${gm.data?`<span class="pill count">Prova ${gm.data}</span>`:""}
       <span class="pill">${p.done?"✓ ouvido":pct?pct+"% ouvido":"Nova"}</span></div>
      <span class="dg-aula-barra" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Progresso da aula de lei"><i style="width:${pct}%"></i></span>
      <div class="dg-aula-acoes">
       <button type="button" class="btn dg-aula-ouvir" data-leis-play="${esc(a.id)}">▶ ${pct&&!p.done?"Continuar":"Ouvir"}</button>
       <button type="button" class="btn soft" data-pdf="${esc(a.acompanhamento)}" data-pdf-aula="${esc(a.id)}"
        data-pdf-title="Slides · Leis em Aula · ${esc(g.nome)} · Aula ${a.numero}">Slides</button>
       <button type="button" class="btn soft" data-pdf="${esc(a.roteiro)}" data-pdf-track="${esc(a.id)}"
        data-pdf-title="Roteiro · Leis em Aula · ${esc(g.nome)} · Aula ${a.numero}">Roteiro</button>
       <button type="button" class="btn soft" data-leis-mark="${esc(a.id)}"
        aria-pressed="${p.done?"true":"false"}">${p.done?"✓ Ouvido":"✓ Marcar"}</button>
      </div>${aulasLinksHTML(a)}
     </div></article>`}).join("")}</div>`}).join("");
 $("#leisVazio").hidden=visiveis>0;
 const ouvidas=LEIS_FLAT.filter(a=>leisProg[a.id]&&leisProg[a.id].done).length;
 const emAndamento=LEIS_FLAT.filter(a=>{const p=leisProg[a.id];return p&&!p.done&&p.pos>30}).length;
 $("#leisScore").innerHTML=`
  <div class="stat"><b>${LEIS_DADOS.totalAulas}</b><span>aulas de leis</span></div>
  <div class="stat"><b>${ouvidas}</b><span>ouvidas</span></div>
  <div class="stat"><b>${emAndamento}</b><span>em andamento</span></div>
  <div class="stat"><b>${Math.floor((LEIS_DADOS.duracaoTotalSeg||0)/3600)}h${String(Math.floor(((LEIS_DADOS.duracaoTotalSeg||0)%3600)/60)).padStart(2,"0")}</b><span>de lei em aula</span></div>`;
}
function leisSavePos(){
 if(!leisAtual||!leisAudio)return;
 if(leisAudio.dataset.trackId&&leisAudio.dataset.trackId!==leisAtual.id)return;
 const p=leisProg[leisAtual.id]||{};
 if(leisResumePendente&&leisResumePendente.id===leisAtual.id&&leisAudio.currentTime<leisResumePendente.pos-2){
  p.pos=leisResumePendente.pos;p.dur=p.dur||leisAtual.duracaoSeg||0;p.at=Date.now();
  leisProg[leisAtual.id]=p;leisSave();return}
 p.pos=leisAudio.currentTime;p.dur=leisAudio.duration||leisAtual.duracaoSeg||p.dur||0;p.at=Date.now();
 if(p.dur&&p.pos>=p.dur-5)p.done=true;
 leisProg[leisAtual.id]=p;leisSave();
}
function leisSyncPlay(){
 const playing=leisAudio&&!leisAudio.paused&&!leisAudio.ended,b=$("#leisPlay");
 if(b){b.innerHTML=playing
  ?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>'
  :'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
  b.classList.toggle("is-playing",!!playing);b.setAttribute("aria-pressed",playing?"true":"false");
  b.setAttribute("aria-label",playing?"Pausar aula de lei":"Ouvir aula de lei")}
}
function leisSyncSlidesBtn(){
 const b=$("#leisSlides");if(!b||!leisAtual)return;
 b.dataset.pdf=leisAtual.acompanhamento;b.dataset.pdfAula=leisAtual.id;
 b.dataset.pdfTitle=`Slides · Leis em Aula · ${leisAtual.concurso} · Aula ${leisAtual.numero}`;
}
/* Mini sobre os slides comandando Leis: tempo/duração/play/seek são da
   aula de lei aberta (41:49 na SP Águas 01), nunca da Aula longa antiga. */
function pdfMiniLeiAlvo(){
 return leisAtual||LEIS_FLAT.find(x=>x.id===pdfMiniLeisId)||null;
}
function pdfMiniDuracao(){
 if(pdfMiniSerie==="leis"){
  const a=pdfMiniLeiAlvo();
  return (leisAtual&&a&&leisAtual.id===a.id&&leisAudio.duration)||
   (a&&a.duracaoSeg)||0;
 }
 return miniAudioAtivo().duration||(miniTrack||{}).duracaoSeg||0;
}
function pdfMiniSyncLeis(){
 if(pdfMiniSerie!=="leis")return;
 const a=pdfMiniLeiAlvo();if(!a)return;
 let pos=0,dur=a.duracaoSeg||0,playing=false;
 if(leisAtual&&leisAtual.id===a.id&&leisAudio.src){
  pos=leisAudio.currentTime||0;dur=leisAudio.duration||dur;
  playing=!leisAudio.paused&&!leisAudio.ended;
  if(leisResumePendente&&leisResumePendente.id===a.id&&pos<leisResumePendente.pos-2)
   pos=leisResumePendente.pos;
 }else{const pr=leisProg[a.id]||{};pos=pr.done?0:(pr.pos||0);dur=pr.dur||dur}
 pdfMiniSync(pos,dur,playing);
}
function pdfMiniToggle(){
 if(pdfMiniSerie!=="leis"){miniToggle();return}
 const a=pdfMiniLeiAlvo();if(!a)return;
 if(leisAtual&&leisAtual.id===a.id&&leisAudio.src)leisPlay(a.id,true,true);
 else leisPlay(a.id);
 pdfMiniSyncLeis();
}
function pdfMiniSeekRatio(r){
 if(pdfMiniSerie!=="leis"){miniSeekRatio(r);return}
 const a=pdfMiniLeiAlvo();if(!a)return;
 const dur=pdfMiniDuracao();if(!dur)return;
 if(!leisAtual||leisAtual.id!==a.id||!leisAudio.src){
  leisPlay(a.id,false);
  leisResumePendente={id:a.id,pos:r*dur};
 }else{
  leisResumePendente=null;
  seekAudioRatio(leisAudio,r,leisSavePos);
 }
 pdfMiniSync(r*dur,dur,!!(leisAudio&&!leisAudio.paused&&!leisAudio.ended));
}
function pdfMiniSeekBy(delta){
 if(pdfMiniSerie!=="leis"){miniSeekBy(delta);return}
 const a=pdfMiniLeiAlvo();if(!a)return;
 const dur=pdfMiniDuracao();if(!dur)return;
 let pos=0;
 if(leisAtual&&leisAtual.id===a.id&&leisAudio.src)pos=leisAudio.currentTime||0;
 else{const pr=leisProg[a.id]||{};pos=pr.done?0:(pr.pos||0)}
 pdfMiniSeekRatio(Math.min(1,Math.max(0,(pos+delta)/dur)));
}
function leiVizinhaDe(atual,delta){
 if(!atual)return null;
 const g=LEIS_DADOS.grupos.find(x=>x.slug===atual.slug);if(!g)return null;
 const i=g.aulas.findIndex(a=>a.id===atual.id),alvo=g.aulas[i+delta];
 return alvo?{...alvo,concurso:g.nome,slug:g.slug,serie:"leis"}:null;
}
function leiVizinha(delta){return leiVizinhaDe(leisAtual,delta)}
function leisPlay(id,autoplay=true,alternar=false){
 const a=LEIS_FLAT.find(x=>x.id===id);if(!a||!leisAudio)return;
 if(leisAtual&&leisAtual.id===id&&leisAudio.src){
  $("#leisPlayer").hidden=false;leisSyncSlidesBtn();
  pdfMiniSerie="leis";pdfMiniLeisId=id;miniTrack=a;
  /* Retomar lei já carregada também pausa Aula/mini que estejam rolando */
  if(aulasAudio){aulasSavePos();dgPause(aulasAudio)}
  if(miniAudio&&miniAudio.src)miniSave(miniAudio);
  dgPause(miniAudio);
  const aulasPlayerEl=$("#aulasPlayer");if(aulasPlayerEl)aulasPlayerEl.hidden=true;
  pdfMiniSyncLeis();miniRender();
  if(!autoplay)return;
  if(!leisAudio.paused){if(alternar)dgPause(leisAudio);miniRender();return}
  const p=leisProg[id]||{};
  if(!leisResumePendente&&leisAudio.currentTime<1&&p.pos>10&&!p.done&&leisAudio.readyState>=1&&p.pos<(leisAudio.duration||0)-10)
   leisAudio.currentTime=p.pos;
  dgPlay(leisAudio);miniRender();return;
 }
 leisSavePos();
 if(aulasAudio){aulasSavePos();dgPause(aulasAudio)}
 if(miniAudio&&miniAudio.src)miniSave(miniAudio);
 dgPause(miniAudio);
 const aulasPlayerEl2=$("#aulasPlayer");if(aulasPlayerEl2)aulasPlayerEl2.hidden=true;
 leisAtual=a;pdfMiniSerie="leis";pdfMiniLeisId=a.id;miniTrack=a;
 const p=leisProg[a.id]||{},posSalva=(!p.done&&p.pos>0)?p.pos:0;
 leisResumePendente=posSalva?{id:a.id,pos:posSalva}:null;
 leisAudio.dataset.trackId=a.id;leisAudio.src=a.mp3;
 const aplicar=()=>{if(!leisResumePendente||leisResumePendente.id!==a.id)return;
  const pos=leisResumePendente.pos;leisResumePendente=null;
  if(pos<(leisAudio.duration||0)-10)leisAudio.currentTime=pos;leisSavePos();pdfMiniSyncLeis()};
 if(leisAudio.readyState>=1)aplicar();
 else leisAudio.addEventListener("loadedmetadata",aplicar,{once:true});
 $("#leisPlayer").hidden=false;
 setSlimExpanded($("#leisPlayer"),$("#leisExpand"),false);
 const thumb=$("#leisThumb");
 thumb.style.background=SLIM_CORES[a.slug]||SLIM_CORES["sp-aguas"];
 thumb.innerHTML=`<img src="assets/logos/${a.slug}.png" alt="" decoding="async">`;thumb.classList.add("org-thumb");
 syncSlimProgress($("#leisProgress"),$("#leisProgressFill"),p.pos||0,p.dur||a.duracaoSeg||0);
 if(leisSeekBar)leisSeekBar.sync(p.pos||0,p.dur||a.duracaoSeg||0);
 const leisTit=$("#leisPlayerTitulo");
 leisTit.textContent=`${a.concurso} · Leis ${String(a.numero).padStart(2,"0")} — ${a.titulo}`;
 leisTit.title=leisTit.textContent;
 $("#leisPlayerRotulo").textContent=p.pos&&!p.done?"Continuando de onde parou":"Tocando agora";
 $("#leisMark").textContent=p.done?"✓ Ouvido":"✓ Marcar ouvido";
 leisSyncSlidesBtn();
 const caps=(a.capitulos||[]).filter(c=>c.titulo);
 $("#leisCaps").innerHTML=caps.length?`<h3>Capítulos da aula</h3>`+caps.map(c=>{
  const m=/(\d+):(\d{2})/.exec(c.tempo||""),seg=m?+m[1]*60+ +m[2]:null;
  return `<button type="button" class="dg-cap" ${seg===null?"disabled":""} data-leis-cap="${seg??""}">
   <span style="flex:1">${esc(c.titulo)}</span><span>${esc(c.tempo||"")}</span></button>`}).join(""):"";
 $$("#leisCaps [data-leis-cap]").forEach(b=>b.onclick=()=>{
  if(b.dataset.leisCap!==""){leisResumePendente=null;miniTrack=a;pdfMiniSerie="leis";pdfMiniLeisId=a.id;
   leisAudio.currentTime=+b.dataset.leisCap;dgPlay(leisAudio)}});
 $("#leisPrev").disabled=!leiVizinha(-1);$("#leisNext").disabled=!leiVizinha(1);
 leisRender();pdfMiniSyncLeis();miniRender();
 if(autoplay)dgPlay(leisAudio);
}
if(leisAudio){
 wireSlim($("#leisPlayer"),$("#leisExpand"));
 makeMiniDraggable($("#leisPlayer"),"leis");
 $("#leisClose").addEventListener("click",()=>{leisSavePos();dgPause(leisAudio);
  setSlimExpanded($("#leisPlayer"),$("#leisExpand"),false);$("#leisPlayer").hidden=true;leisRender();miniRender()});
 leisSec.addEventListener("click",e=>{
  const play=e.target.closest("[data-leis-play]");
  if(play){leisPlay(play.dataset.leisPlay);return}
  const mark=e.target.closest("[data-leis-mark]");
  if(mark){const id=mark.dataset.leisMark,p=leisProg[id]||{};p.done=!p.done;
   if(p.done&&leisAtual&&leisAtual.id===id)p.pos=leisAudio.duration||p.pos||0;
   leisProg[id]=p;leisSave();
   if(leisAtual&&leisAtual.id===id)$("#leisMark").textContent=p.done?"✓ Ouvido":"✓ Marcar ouvido";
   leisRender();return}
  if(e.target.closest("button,a,input,select,summary,details,[data-pdf]"))return;
  const card=e.target.closest(".dg-aula-item[data-lei]");
  if(card){
   if(leisAtual&&leisAtual.id===card.dataset.lei&&leisAudio.src){
    $("#leisPlayer").hidden=false;
    setSlimExpanded($("#leisPlayer"),$("#leisExpand"),true);
    leisPlay(card.dataset.lei);
   }else leisPlay(card.dataset.lei);
  }
 });
 leisSec.addEventListener("keydown",e=>{
  if(e.key!=="Enter"&&e.key!==" ")return;
  const card=e.target.closest&&e.target.closest(".dg-aula-item[data-lei]");
  if(card&&e.target===card){e.preventDefault();leisPlay(card.dataset.lei)}
 });
 $$("[data-leis-filtro]").forEach(b=>b.onclick=()=>{
  leisFiltro=b.dataset.leisFiltro;
  $$("[data-leis-filtro]").forEach(x=>{const on=x===b;x.classList.toggle("on",on);
   x.setAttribute("aria-pressed",on?"true":"false")});leisRender()});
 let leisBuscaT=null;
 $("#leisBusca").addEventListener("input",e=>{clearTimeout(leisBuscaT);
  leisBuscaT=setTimeout(()=>{leisBusca=e.target.value;leisRender()},160)});
 $("#leisPlay").onclick=e=>{if(leisAtual)leisPlay(leisAtual.id,true,true);if(e.detail>0)e.currentTarget.blur()};
 $("#leisPrev").onclick=()=>{const a=leiVizinha(-1);if(a)leisPlay(a.id)};
 $("#leisNext").onclick=()=>{const a=leiVizinha(1);if(a)leisPlay(a.id)};
 const leisSpeeds=[1,1.25,1.5,1.75,2,0.75];let leisSpeedIdx=0;
 $("#leisSpeed").onclick=e=>{leisSpeedIdx=(leisSpeedIdx+1)%leisSpeeds.length;
  leisAudio.playbackRate=leisSpeeds[leisSpeedIdx];
  e.currentTarget.textContent=String(leisSpeeds[leisSpeedIdx]).replace(".",",")+"×"};
 $("#leisMark").onclick=()=>{if(!leisAtual)return;
  const p=leisProg[leisAtual.id]||{};p.done=!p.done;
  if(p.done)p.pos=leisAudio.duration||p.pos||0;
  leisProg[leisAtual.id]=p;leisSave();
  $("#leisMark").textContent=p.done?"✓ Ouvido":"✓ Marcar ouvido";leisRender()};
 leisSeekBar=wireSeekBar($("#leisSeek"),{
  curEl:$("#leisSeekCur"),totEl:$("#leisSeekTot"),
  getDur:()=>leisAudio.duration||(leisAtual||{}).duracaoSeg||0,
  onSeek:r=>{leisResumePendente=null;seekAudioRatio(leisAudio,r,leisSavePos)},
  onDelta:d=>{leisResumePendente=null;leisAudio.currentTime=Math.min(leisAudio.duration||0,Math.max(0,leisAudio.currentTime+d))},
  onCancel:()=>leisSeekBar.sync(leisAudio.currentTime,leisAudio.duration||(leisAtual||{}).duracaoSeg||0)});
 wireSlimProgress($("#leisProgress"),
  r=>{leisResumePendente=null;seekAudioRatio(leisAudio,r,leisSavePos)},
  d=>{leisResumePendente=null;leisAudio.currentTime=Math.min(leisAudio.duration||0,Math.max(0,leisAudio.currentTime+d))},
  r=>syncSlimProgress($("#leisProgress"),$("#leisProgressFill"),r*100,100));
 let leisLastSave=0;
 leisAudio.addEventListener("timeupdate",()=>{
  if(leisSeekBar&&!leisSeekBar.isDragging())
   leisSeekBar.sync(leisAudio.currentTime,leisAudio.duration||(leisAtual||{}).duracaoSeg||0);
  if(!leisSeekBar||!leisSeekBar.isDragging())
   $("#leisPlayerTempo").textContent=fmtTempo(leisAudio.currentTime)+" de "+fmtTempo(leisAudio.duration||(leisAtual||{}).duracaoSeg);
  syncSlimProgress($("#leisProgress"),$("#leisProgressFill"),leisAudio.currentTime,leisAudio.duration||(leisAtual||{}).duracaoSeg||0);
  pdfMiniSyncLeis();
  if(miniTrack&&miniTrack.serie==="leis"&&Date.now()-miniLastRender>=450){
   miniLastRender=Date.now();miniRender()}
  if(Date.now()-leisLastSave>5000){leisLastSave=Date.now();leisSavePos()}});
 ["play","pause","ended","loadedmetadata"].forEach(ev=>leisAudio.addEventListener(ev,()=>{
  if(ev==="play"&&!leisAudio.paused&&leisAtual)miniTrack=leisAtual;
  leisSyncPlay();leisSavePos();pdfMiniSyncLeis();miniRender();
  if(ev==="ended"){const a=leiVizinha(1);if(a)leisPlay(a.id);else leisRender()}
  else if(ev==="pause")leisRender()}));
 leisSyncPlay();leisRender();
 if(location.hash==="#leis")showTab("leis");
 /* Sem nada tocando, o mini mostra o mais recente entre Aulas e Leis */
 if(!aulasAtual&&!leisAtual){
  let melhorLei=null,melhorAt=-1;
  LEIS_FLAT.forEach(a=>{const pr=leisProg[a.id];
   if(pr&&(pr.pos>0||pr.done)&&(pr.at||0)>melhorAt){melhorLei=a;melhorAt=pr.at||0}});
  let melhorAulaAt=-1;
  AULAS_FLAT.forEach(a=>{const pr=aulasProg[a.id];
   if(pr&&(pr.pos>0||pr.done)&&(pr.at||0)>melhorAulaAt)melhorAulaAt=pr.at||0});
  if(melhorLei&&!(leisProg[melhorLei.id]||{}).done&&melhorAt>melhorAulaAt)
   miniTrack=melhorLei;
  miniRender();
 }
}


/* Slides acompanhando o áudio: o botão Slides abre o visualizador com
   contexto da aula; lá dentro, "▶ Seguir áudio" toca/retoma a aula e a
   página avança pelo tempo impresso em cada slide (slidesSeg, extraído
   do PDF); capítulos/estimativa só sem tempos de slide. Rolar na mão
   desliga e o botão vira "Retomar seguir". O popup mini continua. */
function slidesFollowCtx(a){
 const caps=(a.capitulos||[]).map(c=>{
  const m=/(\d+):(\d{2})/.exec(c.tempo||"");
  return m?{titulo:c.titulo,seg:+m[1]*60+ +m[2]}:null;
 }).filter(Boolean);
 return {
  play(){
   if(a.serie==="leis"){
    if(leisAtual&&leisAtual.id===a.id&&leisAudio&&leisAudio.src){if(leisAudio.paused)leisPlay(a.id)}
    else leisPlay(a.id);
   }else if(aulasAtual&&aulasAtual.id===a.id&&aulasAudio&&aulasAudio.src){
    if(aulasAudio.paused)aulasPlay(a.id);
   }else if(miniTrack&&miniTrack.id===a.id){
    if(miniAudioAtivo().paused)miniToggle();
   }else aulasPlay(a.id);
  },
  getState(){
   let pos=0,dur=a.duracaoSeg||0,playing=false;
   if(a.serie==="leis"){
    if(leisAtual&&leisAtual.id===a.id&&leisAudio&&leisAudio.src){
     pos=leisAudio.currentTime||0;dur=leisAudio.duration||dur;
     playing=!leisAudio.paused&&!leisAudio.ended;
     if(leisResumePendente&&leisResumePendente.id===a.id&&pos<leisResumePendente.pos-2)pos=leisResumePendente.pos;
    }else{const pr=leisProg[a.id]||{};pos=pr.done?0:(pr.pos||0);dur=pr.dur||dur}
   }else if(aulasAtual&&aulasAtual.id===a.id&&aulasAudio&&aulasAudio.src){
    pos=aulasAudio.currentTime||0;
    dur=aulasAudio.duration||dur;
    playing=!aulasAudio.paused&&!aulasAudio.ended;
    if(aulasResumePendente&&aulasResumePendente.id===a.id&&pos<aulasResumePendente.pos-2)
     pos=aulasResumePendente.pos;
   }else if(miniTrack&&miniTrack.id===a.id){
    const au=miniAudioAtivo();
    pos=(au&&au.src)?(au.currentTime||0):((aulasProg[a.id]||{}).pos||0);
    dur=(au&&au.duration)||dur;
    playing=!!(au&&!au.paused&&!au.ended);
    if(miniResumePendente&&miniResumePendente.id===a.id&&pos<miniResumePendente.pos-2)
     pos=miniResumePendente.pos;
   }else{
    const pr=aulasProg[a.id]||{};
    pos=pr.done?0:(pr.pos||0);dur=pr.dur||dur;
   }
   return {pos,dur,playing,capitulos:caps,slides:a.slidesSeg||[]};
  }
 };
}
/* Popup sobre PDF/slides/apostila comanda o áudio que está rolando;
   sem nada rolando, comanda a faixa do material aberto. Nunca mostra
   uma faixa pausada enquanto outra toca escondida atrás do PDF. */
function pdfMiniApontar(alvo){
 const tocando=au=>!!(au&&!au.paused&&!au.ended);
 if(tocando(leisAudio)&&leisAtual){
  pdfMiniSerie="leis";pdfMiniLeisId=leisAtual.id;miniTrack=leisAtual;pdfMiniSyncLeis();
 }else if(tocando(aulasAudio)&&aulasAtual){
  pdfMiniSerie="aulas";miniTrack=aulasAtual;miniRender();
 }else if(tocando(miniAudio)){
  pdfMiniSerie="aulas";miniRender();
 }else if(alvo){
  miniTrack=alvo;
  if(alvo.serie==="leis"){pdfMiniSerie="leis";pdfMiniLeisId=alvo.id;pdfMiniSyncLeis()}
  else{pdfMiniSerie="aulas";miniRender()}
 }else if(miniTrack&&miniTrack.serie==="leis"){
  pdfMiniSerie="leis";pdfMiniLeisId=miniTrack.id;pdfMiniSyncLeis();
 }else{pdfMiniSerie="aulas";miniRender()}
}
document.addEventListener("click",e=>{
 const b=e.target.closest&&e.target.closest("[data-pdf-aula]");
 if(!b)return;
 const a=AULAS_FLAT.find(x=>x.id===b.dataset.pdfAula)||LEIS_FLAT.find(x=>x.id===b.dataset.pdfAula);
 if(!a||!window.DGPdf)return;
 e.preventDefault();e.stopPropagation();
 pdfMiniApontar(a);
 DGPdf.open(b.dataset.pdf,b.dataset.pdfTitle,{follow:slidesFollowCtx(a)});
},true);
document.addEventListener("click",e=>{
 const b=e.target.closest&&e.target.closest("[data-pdf]");
 if(!b||b.dataset.pdfAula)return;
 const alvo=b.dataset.pdfTrack
  ?(AULAS_FLAT.find(x=>x.id===b.dataset.pdfTrack)||
    LEIS_FLAT.find(x=>x.id===b.dataset.pdfTrack)):null;
 pdfMiniApontar(alvo);
},true);

/* Questões reais */
const QS=window.DG_QUESTOES||[];
addSection("questoes",`
 <p class="eyebrow">Questões reais das apostilas DG</p>
 <h1>Questões</h1>
 <p class="lead">${QS.length} questões reais.</p>
 <div class="dg-tools">
  <select class="dg-select" id="qConcurso" aria-label="Filtrar por concurso">
   <option value="">Todos os concursos</option>
   ${[...new Set(QS.map(q=>q.concurso))].map(c=>`<option>${esc(c)}</option>`).join("")}
  </select>
  <button type="button" class="chip" id="qShuffle">Embaralhar</button>
  <button type="button" class="chip" id="qReset">Zerar placar</button>
 </div>
 <div class="dg-score" id="qScore"></div>
 <div class="dg-qbar" role="progressbar" aria-label="Questões respondidas neste filtro"
  aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" id="qBarWrap"><i id="qBar" style="width:0%"></i></div>
 <div id="qBox"></div>`);
let qList=QS.slice(),qIdx=0,qAnswered={};
try{qAnswered=JSON.parse(store.get("dg:questoes")||"{}")}catch(e){}
function qSave(){store.set("dg:questoes",JSON.stringify(qAnswered))}
function qRender(){
 const box=$("#qBox");if(!box)return;
 const done=Object.keys(qAnswered).length,certas=Object.values(qAnswered).filter(Boolean).length;
 $("#qScore").innerHTML=`
  <div class="stat"><b>${done}</b><span>respondidas</span></div>
  <div class="stat"><b>${certas}</b><span>acertos</span></div>
  <div class="stat"><b>${done?Math.round(certas/done*100):0}%</b><span>de aproveitamento</span></div>
  <div class="stat"><b>${qList.length}</b><span>questões neste filtro</span></div>`;
 const respondidasFiltro=qList.filter(x=>qAnswered[x.slug+"|"+x.fonte+"|"+x.stem.slice(0,60)]!==undefined).length;
 const pctFiltro=qList.length?Math.round(respondidasFiltro/qList.length*100):0;
 const bar=$("#qBar"),barWrap=$("#qBarWrap");
 if(bar)bar.style.width=pctFiltro+"%";
 if(barWrap)barWrap.setAttribute("aria-valuenow",pctFiltro);
 if(!qList.length){box.innerHTML=`<div class="empty-msg">Nenhuma questão neste filtro.<br>Escolha outro concurso para continuar treinando.</div>`;return}
 if(qIdx>=qList.length)qIdx=0;
 const q=qList[qIdx],key=q.slug+"|"+q.fonte+"|"+q.stem.slice(0,60);
 const opts=q.alts&&q.alts.length?q.alts.map((a,i)=>[String.fromCharCode(65+i),a])
   :(q.ans==="Certo"||q.ans==="Errado"?[["Certo","Certo"],["Errado","Errado"]]:[]);
 box.innerHTML=`<article class="dg-q">
  <div class="fonte">${esc(q.concurso)} · Questão real · ${esc(q.fonte)}</div>
  <p class="stem">${esc(q.stem)}</p>
  <div id="qAlts">${opts.map(o=>`<button type="button" class="dg-alt" data-ans="${esc(o[0])}">
    <span class="letra">${esc(o[0]==="Certo"?"C":o[0]==="Errado"?"E":o[0])}</span><span>${esc(o[1])}</span></button>`).join("")}</div>
  <div id="qFeed" aria-live="polite"></div>
  <div class="dg-extra-actions">
   <button type="button" class="btn soft" id="qPrev">← Anterior</button>
   <span class="pill" style="align-self:center">Questão ${qIdx+1} de ${qList.length}</span>
   <button type="button" class="btn" id="qNext">Próxima →</button>
  </div></article>`;
 $$("#qAlts .dg-alt").forEach(b=>b.onclick=()=>{
  const acertou=b.dataset.ans===q.ans;
  qAnswered[key]=acertou;qSave();
  $$("#qAlts .dg-alt").forEach(x=>{x.disabled=true;
   if(x.dataset.ans===q.ans)x.classList.add("certa");
   else if(x===b)x.classList.add("errada")});
  $("#qFeed").innerHTML=`<div class="dg-feedback"><b>${acertou?"Você acertou.":"Você errou."} Gabarito: ${esc(q.ans)}.</b><br>
   ${esc(q.comment||"Comentário completo no gabarito do capítulo, na apostila.")}</div>`;
  const done2=Object.keys(qAnswered).length,certas2=Object.values(qAnswered).filter(Boolean).length;
  $("#qScore").children[0].querySelector("b").textContent=done2;
  $("#qScore").children[1].querySelector("b").textContent=certas2;
  $("#qScore").children[2].querySelector("b").textContent=(done2?Math.round(certas2/done2*100):0)+"%";
 });
 $("#qPrev").onclick=()=>{qIdx=(qIdx-1+qList.length)%qList.length;qRender()};
 $("#qNext").onclick=()=>{qIdx=(qIdx+1)%qList.length;qRender()};
}
const qSel=$("#qConcurso");
if(qSel){
 qSel.onchange=()=>{qList=qSel.value?QS.filter(q=>q.concurso===qSel.value):QS.slice();qIdx=0;qRender()};
 $("#qShuffle").onclick=()=>{qList=qList.slice().sort(()=>Math.random()-.5);qIdx=0;qRender()};
 $("#qReset").onclick=()=>{qAnswered={};qSave();qRender()};
 qRender();
}

/* Revisão interativa (23/12/2026): sessão espaçada e modos de arrastar,
   parear, ordenar, completar, selecionar e memória, derivados dos dados
   que a plataforma já carrega (629 questões reais, 57 aulas, 38 aulas de
   leis e a lei seca abaixo). Nada é inventado como questão de prova:
   questão real vem rotulada com a fonte; o resto é treino derivado. */
const CARDS=[
["SP Águas","Quais são os mínimos da prova objetiva e da discursiva?","8 de 20 nas gerais, 20 de 50 nas específicas e 10 pontos em cada discursiva. A discursiva é corrigida só até o 236º da ênfase."],
["SP Águas · Lei seca","Lei nº 9.433/1997, art. 1º: como a água é tratada?","Bem de domínio público, recurso natural limitado e dotado de valor econômico. Em escassez, o uso prioritário é o consumo humano e a dessedentação de animais."],
["SP Águas · Lei seca","Lei nº 9.433/1997: qual é a unidade territorial de planejamento?","A bacia hidrográfica. É ela que organiza comitês, planos de bacia, outorga e cobrança."],
["SP Águas","Retificação de 17/12/2026: o que mudou?","Inscrições até 21/12/2026 às 18h e pagamento até 22/12/2026. O conteúdo mudou só na ênfase Direito e Regulação Econômica; Gestão Ambiental e Recursos Hídricos ficou igual e a prova segue em 31/01/2027."],
["Câmara","Como funciona a pontuação da objetiva Cebraspe?","180 itens certo ou errado: uma errada anula uma certa e item em branco vale zero. Mínimos de 18 nos básicos, 27 nos específicos e 54 no total."],
["Câmara","Como é a discursiva e qual o mínimo?","2 questões de até 20 linhas valendo 15 pontos cada e peça técnica de até 50 linhas valendo 30. Mínimo de 30 pontos, com correção só até o 62º de cada lista."],
["IPA-SP","Quais os mínimos da objetiva e da dissertativa?","195 pontos na objetiva, de 390, e 155 na dissertativa, de 310. Títulos valem até 300 e são classificatórios."],
["IPA-SP","Qual a ressalva do cargo de Pesquisador?","40 horas com dedicação exclusiva, o que pode conflitar com a DG Engenharia. São 5 vagas no Jardim Botânico e 5 no Horto Florestal."],
["Jandira","Qual o formato da prova?","50 questões em 3 horas, todas com o mesmo valor, sem discursiva. Mínimo de 50 pontos, ou seja, 25 acertos."],
["CETESB","O que a retificação trocou no conteúdo?","Saem as NBR 7229/93 e 13969/97 e entra a NBR 17076/2024. A prova foi remarcada para 07/03/2027, à tarde."],
["CETESB","Como a nota é montada?","Básicos com peso 1, específicos com peso 2 e redação de 20 a 30 linhas valendo metade da nota final. Mínimos de 5 nas objetivas e 5 na redação."],
["TJ-SP","Quais os mínimos do Escrevente?","50% em Português, 50% em Direito, nota 5 no total e 24 pontos na redação. Caneta permitida: preta ou azul-escura."],
["TJ-SP · Lei seca","Onde ficam os artigos que caem em Direito?","No edital, artigo por artigo: Penal, Processo Penal, Processo Civil, Constitucional, Administrativo e normas do TJ-SP. A apostila separa a lei seca em caixa própria por capítulo."],
["Revisão geral","Quais matérias rendem em várias provas ao mesmo tempo?","Português e Informática aparecem nas seis. Administração Pública e Direito Administrativo aparecem em cinco. Raciocínio e Matemática, em quatro."],
["Não inscritos","Qual o conflito de 18/04/2027?","ANPD e Extrema/MG têm prova no mesmo dia. Se entrar nos dois, terá que escolher um. ANPD inscreve de 28/12/2026 a 25/01/2027; Extrema, de 10/02 a 11/03/2027."],
["Não inscritos","Receita Federal: qual cargo é mais realista?","Analista-Tributário, com 116 vagas e R$ 12.735,99. Auditor paga R$ 22.921,71, mas são 30 vagas e conteúdo específico mais pesado. Inscrições até 04/02/2027 às 16h."]
];
const REV_CONCURSOS=[
 ["sp-aguas","SP Águas"],["camara","Câmara"],["ipa-sp","IPA-SP"],
 ["jandira","Jandira"],["cetesb","CETESB"],["tj-sp","TJ-SP"]];
const REV_NOME=Object.fromEntries(REV_CONCURSOS);
const REV_MODOS=[
 ["hoje","↻","Sessão de hoje","Mistura espaçada: o que venceu, o que errou e o que ainda não viu."],
 ["flash","▦","Flashcards","Vire o cartão e arraste para o lado: sabia ou não sabia."],
 ["parear","⇄","Parear","Arraste ou toque para ligar lei, aula e tema certos."],
 ["ordenar","↕","Ordenar","Ponha capítulos e aulas na ordem em que a matéria anda."],
 ["lacuna","◐","Lacunas","Complete o termo que a banca troca na lei seca."],
 ["vf","✓","Verdadeiro ou falso","Literalidade de lei e itens reais de certo ou errado."],
 ["selecionar","☑","Selecionar","Marque tudo que entra na aula, sem marcar o que não entra."],
 ["memoria","▣","Memória","Vire as cartas e ache os pares com o menor número de erros."],
 ["questao","⚡","Questão-relâmpago","Questão real integral, com fonte e gabarito depois de responder."]];
addSection("revisao",`
 <p class="eyebrow">Revisão espaçada · arrastar, parear, ordenar e lembrar</p>
 <h1>Revisão</h1>
 <p class="lead">Sessões curtas com o material real da plataforma. Errou, volta logo; acertou, o intervalo cresce.</p>
 <div class="dg-tools">
  <select class="dg-select" id="rFiltro" aria-label="Filtrar revisão por concurso">
   <option value="">Todos os concursos</option>
   ${REV_CONCURSOS.map(c=>`<option value="${c[0]}">${esc(c[1])}</option>`).join("")}
   <option value="geral">Revisão geral</option>
   <option value="nao">Não inscritos</option>
  </select>
  <select class="dg-select" id="rTamanho" aria-label="Tamanho da sessão">
   <option value="6">Sessão curta · 6</option>
   <option value="12" selected>Sessão normal · 12</option>
   <option value="20">Sessão longa · 20</option>
  </select>
  <button type="button" class="chip" id="rReset">Zerar progresso</button>
 </div>
 <div class="dg-rev-dash" id="rDash" aria-live="polite"></div>
 <div class="dg-rev-modos" id="rModos" role="group" aria-label="Modos de revisão"></div>
 <div class="dg-rev-stage" id="rStage"></div>
 <h2>Lei seca e pontos que caem</h2>
 <div id="rLei"></div>`);

const LEI_SECA={
"SP Águas":[
["Águas · Lei nº 9.433/1997","<b>Art. 1º</b> — água é bem de domínio público, recurso limitado e com valor econômico; prioridade em escassez para consumo humano e dessedentação. <b>Instrumentos</b> — planos de recursos hídricos, enquadramento, outorga, cobrança pelo uso e sistema de informações. <b>Unidade de planejamento</b> — a bacia hidrográfica."],
["São Paulo · Leis nº 7.663/1991 e 12.183/2005","A política estadual organiza a gestão por bacias e o sistema paulista de recursos hídricos. A Lei nº 12.183/2005 trata da <b>cobrança pela utilização dos recursos hídricos</b> de domínio do Estado, ligada a comitês, planos de bacia e aplicação dos recursos."],
["Qualidade · CONAMA 357/2005 e 430/2011","A Resolução 357 classifica corpos de água e fixa padrões de qualidade conforme a classe e os usos. A 430 trata das <b>condições e padrões de lançamento de efluentes</b>. Banca gosta de trocar classe, uso e padrão."],
["Meio ambiente · CF, art. 225","Todos têm direito ao meio ambiente ecologicamente equilibrado. Condutas lesivas sujeitam infratores, pessoas físicas ou jurídicas, a sanções penais e administrativas, independentemente da obrigação de reparar o dano."]],
"Câmara":[
["Processo legislativo · CF, arts. 59 a 69","Espécies do art. 59: emendas à Constituição, leis complementares, leis ordinárias, leis delegadas, medidas provisórias, decretos legislativos e resoluções. <b>MP</b> exige relevância e urgência e tem vedações materiais no art. 62, §1º, como direito processual penal e civil."],
["Comissões e Plenário · Regimento Interno","Revise competência das comissões, relatoria, votação, urgência, ordem do dia e papel da Mesa. Pegadinha clássica: acrescentar exigência que o Regimento não impõe, como condicionar voto de desempate do presidente da comissão a ele ser relator."],
["Administração · CF, art. 37 e Lei nº 9.784/1999","Princípios expressos: legalidade, impessoalidade, moralidade, publicidade e eficiência. No processo administrativo federal, decore direitos do administrado, deveres, competência, impedimento, suspeição, prazos e anulação/revogação."],
["Controle e direitos · CF, arts. 5º e 70 a 75","Art. 5º concentra direitos e garantias fundamentais. Fiscalização contábil, financeira, orçamentária, operacional e patrimonial é exercida pelo Congresso com auxílio do TCU, nos termos dos arts. 70 a 75."]],
"IPA-SP":[
["Vegetação nativa · Lei nº 12.651/2012","APP protege faixas marginais, encostas, topos de morro e outras áreas sensíveis. Reserva Legal é área no imóvel rural com função de assegurar uso econômico sustentável, conservação e reabilitação de processos ecológicos. Não confunda os dois institutos."],
["Mata Atlântica · Lei nº 11.428/2006","Regula proteção, uso e supressão da vegetação nativa do Bioma Mata Atlântica, com regras por estágio de regeneração. Em restauração, estágio sucessional e espécies indicadoras mudam a leitura da área."],
["Unidades de conservação · Lei nº 9.985/2000","SNUC separa <b>proteção integral</b>, de uso indireto dos recursos, e <b>uso sustentável</b>, que compatibiliza conservação com uso de parcela dos recursos. Decore categorias e objetivo de cada grupo."],
["Política ambiental · Lei nº 6.938/1981","PNMA traz princípios, objetivos, instrumentos e o SISNAMA. Licenciamento, avaliação de impactos, padrões de qualidade e zoneamento ambiental são instrumentos centrais."]],
"Jandira":[
["Vegetação e APP · Lei nº 12.651/2012","Para Engenheiro Florestal municipal, domine APP, Reserva Legal, supressão de vegetação, recomposição e CAR. A largura da APP marginal varia conforme a largura do curso d'água."],
["Licenciamento · Lei nº 6.938/1981 e CONAMA 237/1997","Licença prévia aprova localização e concepção, licença de instalação autoriza implantar e licença de operação autoriza funcionar. A competência acompanha impacto, localização e porte do empreendimento."],
["Crimes e sanções · Lei nº 9.605/1998","Responsabilidade penal da pessoa jurídica convive com sanções administrativas e reparação civil. Em flora, atenção a corte, supressão, transporte e comercialização sem autorização."],
["Meio ambiente urbano · CF, art. 225","Município atua na proteção ambiental e no ordenamento do solo. Arborização, áreas verdes, drenagem e ocupação de APP pedem leitura conjunta de plano diretor, lei de uso do solo e normas ambientais."]],
"CETESB":[
["Licenciamento · Lei nº 6.938/1981 e CONAMA 237/1997","LP, LI e LO têm objetos diferentes: viabilidade e localização, instalação e operação. Estudo ambiental exigido acompanha potencial de degradação; EIA/RIMA é para empreendimento de significativo impacto."],
["Resíduos sólidos · Lei nº 12.305/2010","Ordem de prioridade: não geração, redução, reutilização, reciclagem, tratamento e disposição final ambientalmente adequada dos rejeitos. Logística reversa e responsabilidade compartilhada pelo ciclo de vida são pontos fortes."],
["Saneamento · NBR 17076/2024","A retificação trocou as antigas NBR 7229/93 e 13969/97 pela <b>NBR 17076/2024</b>, de sistemas de tratamento de esgoto de menor porte. Não responda pela norma antiga."],
["Flora, APP e Reserva Legal · Lei nº 12.651/2012","APP e Reserva Legal têm funções e regimes diferentes. CAR é registro eletrônico das informações ambientais do imóvel rural e não substitui autorização quando ela é exigida."],
["Infrações · Lei nº 9.605/1998","Sanção penal, administrativa e reparação do dano são esferas distintas. Na fiscalização, fato, enquadramento, nexo e prova precisam estar amarrados no auto."]],
"TJ-SP":[
["Direitos fundamentais · CF, art. 5º","Igualdade, legalidade, devido processo, contraditório, ampla defesa, juiz natural e duração razoável do processo aparecem em literalidade. Troca de palavra muda a alternativa."],
["Processo Civil · Lei nº 13.105/2015","Revise atos processuais, prazos em dias úteis, citações, intimações, tutela provisória, sentença e recursos conforme os artigos do edital. Escrevente cobra rotina cartorária e prazo."],
["Penal e Processo Penal","Crime, pena, prescrição, inquérito, ação penal, prisão, liberdade provisória e nulidades entram nos artigos listados no edital. Leia o texto literal antes de decorar resumo."],
["Administração e TJ-SP · CF, art. 37","Legalidade, impessoalidade, moralidade, publicidade e eficiência regem a atuação do servidor. Some normas internas do TJ-SP e estatuto aplicável conforme o edital."]],
"Revisão geral":[
["Administração pública · CF, art. 37","Legalidade, impessoalidade, moralidade, publicidade e eficiência. É o ponto que mais se repete entre as provas, junto de atos administrativos, poderes e responsabilidade do Estado."],
["Meio ambiente · CF, art. 225","Direito ao meio ambiente ecologicamente equilibrado, dever do poder público e da coletividade, sanções e reparação. Base para SP Águas, IPA-SP, Jandira e CETESB."],
["Português e Informática","Aparecem nas seis provas. Interpretação, concordância, regência, crase, segurança da informação, pacote de escritório e internet rendem em todo o calendário."]],
"Não inscritos":[
["ANPD · Lei nº 13.709/2018 (LGPD)","Dados pessoais, dados sensíveis, bases legais, direitos do titular, controlador, operador, encarregado e sanções. A ANPD é a autoridade nacional de proteção de dados."],
["Receita Federal · CF e CTN","Sistema tributário nacional, princípios, imunidades, competência tributária, obrigação, crédito, lançamento, prescrição e decadência formam a base de Direito Tributário."],
["Extrema/MG · Lei nº 12.651/2012","Engenheiro Florestal municipal: APP, Reserva Legal, CAR, supressão e recomposição de vegetação nativa. Prova em 18/04/2027, mesmo dia da ANPD."]]
};
const LEIS_PDF={"SP Águas":"apostila-leis-sp-aguas.pdf","Câmara":"apostila-leis-camara.pdf",
 "IPA-SP":"apostila-leis-ipa-sp.pdf","Jandira":"apostila-leis-jandira.pdf",
 "CETESB":"apostila-leis-cetesb.pdf","TJ-SP":"apostila-leis-tj-sp.pdf"};
const REV_LEI_NOME={"sp-aguas":"SP Águas","camara":"Câmara","ipa-sp":"IPA-SP",
 "jandira":"Jandira","cetesb":"CETESB","tj-sp":"TJ-SP","geral":"Revisão geral","nao":"Não inscritos"};
function rLeiRender(v){
 const el=$("#rLei");if(!el)return;
 const nome=REV_LEI_NOME[v]||"";
 if(!nome){el.innerHTML=`<p class="lead">Escolha um concurso no filtro acima para ver a lei seca dele.</p>`;return}
 const itens=LEI_SECA[nome]||[];
 const pdf=LEIS_PDF[nome];
 el.innerHTML=(pdf?`<div class="dg-extra-actions" style="margin:0 0 12px"><button type="button" class="btn" data-pdf="${pdf}" data-pdf-title="Apostila de leis · ${esc(nome)}">Apostila de leis · ${esc(nome)}</button></div>`:"")
  +(itens.length?itens.map(([t,p])=>`<details class="dg-lei"><summary>${esc(t)}</summary><p>${p}</p></details>`).join("")
  :`<p class="lead">Sem lei seca cadastrada para este tema.</p>`);
}

/* ---------- estado e revisão espaçada ---------- */
const REV_DIAS=[0,1,3,7,14,30,60];
let revState={items:{},xp:0,total:0,certas:0,sessoes:0,melhorSeq:0};
try{const s=JSON.parse(store.get("dg:revisao-v2")||"null");
 if(s&&s.items)revState=Object.assign(revState,s)}catch(e){}
try{const old=JSON.parse(store.get("dg:revisao")||"{}");
 Object.keys(old).forEach(k=>{const id="card:"+k;
  if(!revState.items[id])revState.items[id]={box:old[k]?2:0,due:Date.now(),seen:1,ok:old[k]?1:0,err:old[k]?0:1}})}catch(e){}
function revSave(){store.set("dg:revisao-v2",JSON.stringify(revState));
 store.set("dg:revisao",JSON.stringify(Object.fromEntries(
  Object.entries(revState.items).filter(([k])=>k.startsWith("card:"))
   .map(([k,v])=>[k.slice(5),v.box>0]))))}
let revSessao=null,revCache={};
const revFiltro=()=>($("#rFiltro")||{}).value||"";
const revEmbaralhar=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){
 const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const revCorta=(s,n)=>{s=String(s||"").replace(/\s+/g," ").trim();
 return s.length>n?s.slice(0,n-1).trim()+"…":s};
const revSemHtml=s=>String(s||"").replace(/<[^>]+>/g,"").replace(/\s+/g," ").trim();
function revPeso(id){const it=revState.items[id],now=Date.now();
 if(!it)return 1+Math.random()*.8;
 if(it.due<=now)return (it.err>it.ok?-.4:0)+Math.random()*.8;
 return 2+Math.random()*.8}
function revPegar(itens,n,idFn,usados){
 const vistos=new Set(usados||[]);
 return itens.filter(x=>!vistos.has(idFn(x)))
  .map(x=>[revPeso(idFn(x)),x]).sort((a,b)=>a[0]-b[0])
  .slice(0,n).map(x=>x[1])}
function revRegistrar(id,ok){
 if(!id)return;
 const it=revState.items[id]||{box:0,due:0,seen:0,ok:0,err:0};
 it.seen++;if(ok){it.ok++;it.box=Math.min(REV_DIAS.length-1,it.box+1)}
 else{it.err++;it.box=0}
 it.due=Date.now()+(ok?REV_DIAS[it.box]*864e5:0);
 it.last=Date.now();revState.items[id]=it;
 revState.total++;if(ok)revState.certas++;
 if(revSessao){revSessao.total++;if(ok){revSessao.certas++;revSessao.seq++;
   revSessao.melhor=Math.max(revSessao.melhor,revSessao.seq);
   revState.xp+=10+Math.min(10,revSessao.seq*2)}
  else revSessao.seq=0}
 revState.melhorSeq=Math.max(revState.melhorSeq,revSessao?revSessao.melhor:0);
 revSave();
}

/* ---------- fontes derivadas (índices leves, sem duplicar dados) ---------- */
const revQs=f=>QS.filter(q=>!f||q.slug===f);
const revAulas=f=>AULAS_FLAT.filter(a=>!f||a.slug===f);
const revLeisAulas=f=>LEIS_FLAT.filter(a=>!f||a.slug===f);
function revPares(f){
 const chave="pares:"+f;if(revCache[chave])return revCache[chave];
 const pares=[],vistos=new Set();
 const add=(id,left,right,fonte)=>{left=revCorta(left,120);right=revCorta(right,150);
  const k=left+"|"+right;if(!left||!right||left===right||vistos.has(k))return;
  vistos.add(k);pares.push({id,left,right,fonte})};
 revLeisAulas(f).forEach(a=>{
  (a.leis||[]).forEach((lei,i)=>add("par:lei:"+a.id+":"+i,lei,
   a.titulo+" — "+a.tema,"Leis em Aula · "+a.concurso));
  add("par:leisaula:"+a.id,a.titulo,a.tema,"Leis em Aula · "+a.concurso)});
 revAulas(f).forEach(a=>{
  add("par:aula:"+a.id,a.titulo,a.tema,"Aulas · "+a.concurso);
  (a.capitulos||[]).forEach((c,i)=>{if(i>0)add("par:cap:"+a.id+":"+i,c.titulo,
   a.titulo+" · "+a.concurso,"Capítulo de aula")})});
 Object.entries(LEI_SECA).forEach(([nome,itens])=>{
  const slug=Object.keys(REV_LEI_NOME).find(k=>REV_LEI_NOME[k]===nome);
  if(f&&slug!==f)return;
  itens.forEach(([t,p],i)=>add("par:seca:"+slug+":"+i,t,
   revSemHtml(p).split(". ")[0],"Lei seca · "+nome))});
 if(!f||f==="geral"||f==="nao")CARDS.forEach((c,i)=>{
  if(f&&!c[0].startsWith(REV_LEI_NOME[f]))return;
  add("par:card:"+i,c[1],revCorta(c[2],150),"Cartão DG · "+c[0])});
 return revCache[chave]=pares;
}
function revLacunas(f){
 const chave="lac:"+f;if(revCache[chave])return revCache[chave];
 const todas=[],termos=new Set();
 Object.entries(LEI_SECA).forEach(([nome,itens])=>{
  const slug=Object.keys(REV_LEI_NOME).find(k=>REV_LEI_NOME[k]===nome);
  itens.forEach(([t,p],i)=>{
   const plain=revSemHtml(p);
   const cands=[];
   [...p.matchAll(/<b>(.*?)<\/b>/g)].forEach(m=>cands.push(revSemHtml(m[1])));
   [...plain.matchAll(/\b(?:art\.?\s*\d+[ºo]?|Lei(?: Complementar)? nº [\d.]+\/\d{4}|CONAMA \d+\/\d{4}|NBR \d+\/\d{4}|\d+(?:[.,]\d+)?%|\d+ dias|\d+ horas|\d+ pontos|\d+ questões)\b/gi)]
    .forEach(m=>cands.push(m[0]));
   [...new Set(cands)].filter(x=>x.length>=3&&x.length<=70&&plain.includes(x))
    .forEach(termo=>{termos.add(termo);
     todas.push({id:"lac:"+slug+":"+i+":"+termo,slug,titulo:t,termo,
      frase:plain.replace(termo,"_____")})});
  })});
 const lista=[...termos];
 todas.forEach(x=>{x.opcoes=revEmbaralhar([x.termo,
  ...revEmbaralhar(lista.filter(t=>t!==x.termo)).slice(0,3)])});
 return revCache[chave]=f?todas.filter(x=>x.slug===f):todas;
}
function revFlashDesc(f){
 const chave="flash:"+f;if(revCache[chave])return revCache[chave];
 const d=[];
 CARDS.forEach((c,i)=>{const nome=c[0].split(" ·")[0];
  const slug=Object.keys(REV_LEI_NOME).find(k=>REV_LEI_NOME[k]===nome);
  if(!f||slug===f)d.push({id:"card:"+c[1],kind:"card",ref:i})});
 revQs(f).forEach((q,i)=>d.push({id:"q:"+q.slug+":"+q.fonte+":"+q.stem.slice(0,50),
  kind:"questao",ref:q}));
 revLeisAulas(f).forEach(a=>{(a.leis||[]).forEach((lei,i)=>
  d.push({id:"flash:lei:"+a.id+":"+i,kind:"lei",ref:a,extra:lei}));
  d.push({id:"flash:leisaula:"+a.id,kind:"leisaula",ref:a})});
 revAulas(f).forEach(a=>{d.push({id:"flash:aula:"+a.id,kind:"aula",ref:a});
  (a.capitulos||[]).forEach((c,i)=>{if(i>0)
   d.push({id:"flash:cap:"+a.id+":"+i,kind:"cap",ref:a,extra:i})})});
 Object.entries(LEI_SECA).forEach(([nome,itens])=>{
  const slug=Object.keys(REV_LEI_NOME).find(k=>REV_LEI_NOME[k]===nome);
  if(f&&slug!==f)return;
  itens.forEach((it,i)=>d.push({id:"flash:seca:"+slug+":"+i,kind:"seca",
   ref:it,extra:nome}))});
 return revCache[chave]=d;
}
function revFlashMaterial(desc){
 if(desc.kind==="card"){const c=CARDS[desc.ref];
  return{rotulo:c[0],frente:c[1],verso:c[2],fonte:"Cartão DG de revisão"}}
 if(desc.kind==="questao"){const q=desc.ref;
  const alts=q.alts&&q.alts.length?q.alts.map((a,i)=>
   String.fromCharCode(65+i)+") "+a).join("\n"):"Certo ou errado?";
  const certa=q.alts&&q.alts.length?q.alts[q.ans.charCodeAt(0)-65]:"";
  return{rotulo:"Questão real · "+q.concurso,frente:q.stem+"\n\n"+alts,
   verso:"Gabarito: "+q.ans+(certa?" — "+certa:"")+"\n\n"+(q.comment||""),
   fonte:"Fonte: "+q.fonte}}
 if(desc.kind==="lei"){const a=desc.ref;
  return{rotulo:"Leis em Aula · "+a.concurso,
   frente:desc.extra+"\n\nEm qual aula ela entra e qual é o tema?",
   verso:a.titulo+"\n\n"+a.tema,fonte:"Treino derivado da série Leis em Aula"}}
 if(desc.kind==="leisaula"){const a=desc.ref;
  return{rotulo:"Leis em Aula · "+a.concurso,
   frente:a.titulo+"\n\nQuais leis e temas essa aula amarra?",
   verso:a.tema+((a.leis||[]).length?"\n\n"+a.leis.join("\n"):""),
   fonte:"Treino derivado da série Leis em Aula"}}
 if(desc.kind==="aula"){const a=desc.ref;
  return{rotulo:"Aulas · "+a.concurso,frente:a.titulo+"\n\nQual é o mapa dessa aula?",
   verso:a.tema+((a.capitulos||[]).length?"\n\nCapítulos: "+
    a.capitulos.slice(1,7).map(c=>c.titulo).join(" · "):""),
   fonte:"Treino derivado da série Aulas"}}
 if(desc.kind==="cap"){const a=desc.ref,c=a.capitulos[desc.extra],
   prox=a.capitulos[desc.extra+1];
  return{rotulo:"Capítulo · "+a.concurso,
   frente:"“"+c.titulo+"”\n\nDe qual aula é esse capítulo e o que vem depois?",
   verso:a.titulo+" — "+a.tema+(prox?"\n\nDepois: "+prox.titulo:"\n\nÉ o fechamento da aula."),
   fonte:"Treino derivado dos capítulos da aula"}}
 const it=desc.ref;
 return{rotulo:"Lei seca · "+desc.extra,frente:it[0]+"\n\nO que não pode trocar aqui?",
  verso:revSemHtml(it[1]),fonte:"Lei seca da plataforma · treino derivado"};
}
function revFontesOrdenar(f){
 const chave="ord:"+f;if(revCache[chave])return revCache[chave];
 const fontes=[];
 [...revAulas(f),...revLeisAulas(f)].forEach(a=>{
  const caps=(a.capitulos||[]).slice(1);
  if(caps.length>=5)fontes.push({id:"ord:cap:"+a.id,
   titulo:"Capítulos de “"+a.titulo+"”",fonte:a.concurso,
   itens:caps.map(c=>c.titulo)})});
 REV_CONCURSOS.forEach(([slug,nome])=>{if(f&&f!==slug)return;
  const aulas=revAulas(slug),leis=revLeisAulas(slug);
  if(aulas.length>=5)fontes.push({id:"ord:aulas:"+slug,
   titulo:"Ordem das aulas de "+nome,fonte:"Série Aulas",
   itens:aulas.map(a=>a.titulo)});
  if(leis.length>=5)fontes.push({id:"ord:leis:"+slug,
   titulo:"Ordem das aulas de leis de "+nome,fonte:"Leis em Aula",
   itens:leis.map(a=>a.titulo)})});
 return revCache[chave]=fontes;
}
function revFontesSelecionar(f){
 const chave="sel:"+f;if(revCache[chave])return revCache[chave];
 const fontes=[];
 revLeisAulas(f).forEach(a=>{if((a.leis||[]).length>=3)
  fontes.push({id:"sel:leis:"+a.id,aula:a,certos:a.leis.slice(),
   titulo:"Quais leis entram em “"+a.titulo+"”?",
   pool:revLeisAulas(a.slug).flatMap(x=>x.leis||[])})});
 revAulas(f).forEach(a=>{const caps=(a.capitulos||[]).slice(1).map(c=>c.titulo);
  if(caps.length>=4)fontes.push({id:"sel:cap:"+a.id,aula:a,certos:caps,
   titulo:"Quais capítulos são de “"+a.titulo+"”?",
   pool:revAulas(a.slug).flatMap(x=>(x.capitulos||[]).slice(1).map(c=>c.titulo))})});
 return revCache[chave]=fontes;
}
function revContagens(f){
 const pares=revPares(f),qs=revQs(f);
 return{hoje:revFlashDesc(f).length+pares.length+qs.length,
  flash:revFlashDesc(f).length,parear:pares.length,
  ordenar:revFontesOrdenar(f).length,lacuna:revLacunas(f).length,
  vf:pares.length+qs.filter(q=>q.ans==="Certo"||q.ans==="Errado").length,
  selecionar:revFontesSelecionar(f).length,memoria:pares.length,questao:qs.length};
}

/* ---------- painel, modos e sessão ---------- */
function revDash(){
 const el=$("#rDash");if(!el)return;
 const now=Date.now(),itens=Object.values(revState.items);
 const vencidos=itens.filter(i=>i.due<=now).length;
 const dominados=itens.filter(i=>i.box>=4).length;
 const acc=revState.total?Math.round(revState.certas/revState.total*100):0;
 el.innerHTML=`
  <div class="dg-rev-stat destaque"><b>${vencidos}</b><span>para revisar agora</span></div>
  <div class="dg-rev-stat"><b>${revState.xp}</b><span>XP acumulado</span></div>
  <div class="dg-rev-stat"><b>${acc}%</b><span>em ${revState.total} respostas</span></div>
  <div class="dg-rev-stat"><b>${dominados}</b><span>itens dominados</span></div>
  <div class="dg-rev-stat"><b>${revState.melhorSeq}</b><span>melhor sequência</span></div>`;
}
function revModosRender(){
 const el=$("#rModos");if(!el)return;
 const cont=revContagens(revFiltro());
 el.innerHTML=REV_MODOS.map(([id,ico,titulo,desc])=>`
  <button type="button" class="dg-rev-modo ${revSessao&&revSessao.modo===id?"on":""}"
   data-rev-mode="${id}" ${cont[id]?"":"disabled"} aria-pressed="${revSessao&&revSessao.modo===id}">
   <span class="dg-rev-ico" aria-hidden="true">${ico}</span>
   <b>${titulo}</b><span>${desc}</span>
   <em>${cont[id].toLocaleString("pt-BR")} itens neste filtro</em></button>`).join("");
 $$("#rModos [data-rev-mode]").forEach(b=>b.onclick=()=>revIniciar(b.dataset.revMode));
}
function revStageInicial(){
 const f=revFiltro(),nome=f?REV_LEI_NOME[f]:"todos os concursos";
 const vencidos=Object.values(revState.items).filter(i=>i.due<=Date.now()).length;
 $("#rStage").innerHTML=`<div class="dg-rev-hero">
  <div><span class="dg-rev-kicker">Pronto para ${esc(nome)}</span>
  <h2>${vencidos?vencidos+" itens chamando revisão":"Comece pela sessão de hoje"}</h2>
  <p>Arraste o flashcard, ligue os pares, ordene os capítulos e complete a lei seca.
  No celular é toque e arrasto; no computador, mouse e teclado funcionam do mesmo jeito.</p></div>
  <button type="button" class="btn dg-rev-start" id="rStartHoje">Começar sessão de hoje</button></div>`;
 $("#rStartHoje").onclick=()=>revIniciar("hoje");
}
function revCabecalho(titulo,sub){
 const s=revSessao,pct=s&&s.passos?Math.round(s.idx/s.passos*100):0;
 const tempo=s?Math.max(0,Math.round((Date.now()-s.inicio)/1000)):0;
 return `<div class="dg-rev-session-head">
  <div><span class="dg-rev-kicker">${esc(REV_MODOS.find(m=>m[0]===s.modo)[2])} · passo ${Math.min(s.idx+1,s.passos)} de ${s.passos}</span>
  <h2>${esc(titulo)}</h2>${sub?`<p>${esc(sub)}</p>`:""}</div>
  <div class="dg-rev-placar"><b>${s.certas}/${s.total}</b><span>acertos · sequência ${s.seq} · ${Math.floor(tempo/60)}:${String(tempo%60).padStart(2,"0")}</span></div></div>
  <div class="dg-rev-progress" role="progressbar" aria-label="Progresso da sessão"
   aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div>`;
}
function revFeedback(ok,html){
 const s=revSessao,ultimo=s.idx>=s.passos-1;
 const box=document.createElement("div");
 box.className="dg-rev-feedback "+(ok?"ok":"erro");
 box.setAttribute("aria-live","polite");
 box.innerHTML=`<b>${ok?"Boa.":"Essa volta logo."}</b><div>${html}</div>
  <button type="button" class="btn" id="rNext">${ultimo?"Ver resultado":"Próximo →"}</button>`;
 $("#rStage").appendChild(box);
 revDash();
 const next=$("#rNext");next.onclick=()=>{s.idx++;
  if(s.idx>=s.passos)revFim();else revPasso()};
 if(next.focus)next.focus();
}
function revFim(){
 const s=revSessao;revState.sessoes++;revSave();
 const acc=s.total?Math.round(s.certas/s.total*100):0;
 $("#rStage").innerHTML=`<div class="dg-rev-fim">
  <span class="dg-rev-kicker">Sessão fechada</span>
  <h2>${s.certas} de ${s.total} · ${acc}%</h2>
  <p>Melhor sequência: ${s.melhor}. O que errou volta em minutos; o que acertou ganhou intervalo maior.</p>
  <div class="dg-extra-actions">
   <button type="button" class="btn" id="rAgain">Outra sessão igual</button>
   <button type="button" class="btn soft" id="rModesBack">Escolher outro modo</button></div></div>`;
 revSessao=null;revDash();revModosRender();
 $("#rAgain").onclick=()=>revIniciar(s.modo);
 $("#rModesBack").onclick=()=>{revStageInicial();
  const m=$("#rModos");if(m&&m.scrollIntoView)m.scrollIntoView({behavior:"smooth"})};
}
function revIniciar(modo){
 const tamanho=+($("#rTamanho")||{}).value||12;
 const quadros=["parear","memoria","ordenar","selecionar"].includes(modo);
 revSessao={modo,passos:quadros?Math.min(tamanho,6):tamanho,idx:0,
  total:0,certas:0,seq:0,melhor:0,inicio:Date.now(),usados:[]};
 revModosRender();revPasso();
 const st=$("#rStage");if(st&&st.scrollIntoView)st.scrollIntoView({behavior:"smooth",block:"start"});
}
function revPasso(){
 const s=revSessao;if(!s)return;
 let modo=s.modo;
 if(modo==="hoje"){
  const ciclo=["flash","lacuna","vf","questao","parear","flash","ordenar",
   "selecionar","memoria","lacuna","vf","flash"];
  modo=ciclo[s.idx%ciclo.length];
  if(!revContagens(revFiltro())[modo])modo="flash";
 }
 ({flash:revPassoFlash,parear:()=>revPassoParear(s.modo==="hoje"?4:6),
   ordenar:revPassoOrdenar,lacuna:revPassoLacuna,vf:revPassoVF,
   selecionar:revPassoSelecionar,memoria:()=>revPassoMemoria(s.modo==="hoje"?4:6),
   questao:revPassoQuestao}[modo]||revPassoFlash)();
}

/* ---------- flashcards com arrasto ---------- */
function revPassoFlash(){
 const f=revFiltro(),s=revSessao;
 const desc=revPegar(revFlashDesc(f),1,d=>d.id,s.usados)[0];
 if(!desc){$("#rStage").innerHTML=revCabecalho("Sem cartões neste filtro","Troque o concurso para continuar.");return}
 s.usados.push(desc.id);
 const c=revFlashMaterial(desc);let virado=false,respondido=false;
 $("#rStage").innerHTML=revCabecalho("Lembre antes de virar",
  "Toque para virar. Depois arraste para a direita se sabia, para a esquerda se não sabia.")+`
  <div class="dg-flash dg-rev-flash" id="rFlash" role="button" tabindex="0"
   aria-pressed="false" aria-label="Cartão de revisão, toque para ver a resposta">
   <span class="dg-rev-swipe nao" aria-hidden="true">Não sabia</span>
   <span class="dg-rev-swipe sim" aria-hidden="true">Sabia ✓</span>
   <div class="dg-flash-in">
    <div class="dg-face"><span class="rotulo">${esc(c.rotulo)}</span>
     <p class="texto ${c.frente.length>260?"pequeno":""}">${esc(c.frente)}</p>
     <span class="dica">Toque ou aperte Enter para ver a resposta</span></div>
    <div class="dg-face verso"><span class="rotulo">Resposta</span>
     <p class="texto pequeno">${esc(c.verso)}</p>
     <span class="dica">${esc(c.fonte)}</span></div>
   </div></div>
  <div class="dg-extra-actions dg-rev-flash-actions">
   <button type="button" class="btn soft" id="rNao">← Não sabia</button>
   <button type="button" class="btn soft" id="rFlip">Virar cartão</button>
   <button type="button" class="btn" id="rSim">Sabia ✓ →</button></div>`;
 const flash=$("#rFlash");
 const virar=()=>{virado=!virado;flash.classList.toggle("virado",virado);
  flash.setAttribute("aria-pressed",String(virado));
  flash.setAttribute("aria-label",virado?"Resposta do cartão, toque para voltar à pergunta":
   "Cartão de revisão, toque para ver a resposta")};
 const responder=ok=>{if(respondido)return;respondido=true;
  flash.style.transform="";revRegistrar(desc.id,ok);
  $$("#rStage .dg-rev-flash-actions button").forEach(b=>b.disabled=true);
  revFeedback(ok,ok?"Intervalo aumentado para este item.":
   "Sem problema: ele volta ainda hoje para fixar.")};
 $("#rFlip").onclick=virar;$("#rSim").onclick=()=>responder(true);
 $("#rNao").onclick=()=>responder(false);
 flash.onkeydown=e=>{
  if(e.key==="Enter"||e.key===" "){e.preventDefault();virar()}
  else if(e.key==="ArrowRight")responder(true);
  else if(e.key==="ArrowLeft")responder(false)};
 let startX=null,dx=0,arrastou=false;
 flash.addEventListener("pointerdown",e=>{startX=e.clientX||0;dx=0;arrastou=false;
  if(flash.setPointerCapture&&e.pointerId!==undefined)
   try{flash.setPointerCapture(e.pointerId)}catch(err){}});
 flash.addEventListener("pointermove",e=>{if(startX===null)return;
  dx=(e.clientX||0)-startX;if(Math.abs(dx)>8)arrastou=true;
  flash.style.transform="translateX("+dx+"px) rotate("+(dx/28)+"deg)";
  flash.classList.toggle("arrasta-sim",dx>45);
  flash.classList.toggle("arrasta-nao",dx<-45)});
 const soltar=()=>{if(startX===null)return;startX=null;
  flash.classList.remove("arrasta-sim","arrasta-nao");
  if(dx>70)responder(true);else if(dx<-70)responder(false);
  else{flash.style.transform="";if(!arrastou)virar()}dx=0};
 flash.addEventListener("pointerup",soltar);
 flash.addEventListener("pointercancel",soltar);
}

/* ---------- parear e memória ---------- */
function revParesRodada(n){
 const pares=revPares(revFiltro()),s=revSessao,escolhidos=[];
 const usadosL=new Set(),usadosR=new Set();
 revPegar(pares,pares.length,p=>p.id,s.usados).forEach(p=>{
  if(escolhidos.length>=n||usadosL.has(p.left)||usadosR.has(p.right))return;
  usadosL.add(p.left);usadosR.add(p.right);escolhidos.push(p)});
 escolhidos.forEach(p=>s.usados.push(p.id));
 return escolhidos;
}
function revPassoParear(n){
 const pares=revParesRodada(n);
 if(pares.length<2){revPassoFlash();return}
 let sel=null,restam=pares.length,erros=0;
 $("#rStage").innerHTML=revCabecalho("Ligue os pares certos",
  "Arraste um item da esquerda até o par dele, ou toque nos dois.")+`
  <div class="dg-rev-parear">
   <div class="dg-rev-col" aria-label="Itens para parear">
    ${revEmbaralhar(pares).map(p=>`<button type="button" draggable="true"
      class="dg-rev-chip esquerda" data-pair="${esc(p.id)}">${esc(p.left)}</button>`).join("")}</div>
   <div class="dg-rev-col" aria-label="Pares">
    ${revEmbaralhar(pares).map(p=>`<button type="button"
      class="dg-rev-chip direita" data-pair="${esc(p.id)}">${esc(p.right)}</button>`).join("")}</div>
  </div><p class="dg-rev-status" id="rParearStatus" aria-live="polite">${restam} pares faltando</p>`;
 const tentar=(esq,dir)=>{
  if(!esq||!dir||esq.disabled||dir.disabled)return;
  const ok=esq.dataset.pair===dir.dataset.pair;
  revRegistrar(esq.dataset.pair,ok);
  if(ok){esq.disabled=dir.disabled=true;
   esq.classList.add("certa");dir.classList.add("certa");restam--;
   $("#rParearStatus").textContent=restam?restam+" pares faltando":"Todos ligados.";
   if(!restam)revFeedback(erros===0,
    erros?erros+" tentativa(s) errada(s) no caminho; os pares certos ganharam intervalo.":
     "Pareamento limpo, sem erro.")}
  else{erros++;esq.classList.add("errada");dir.classList.add("errada");
   $("#rParearStatus").textContent="Esse par não fecha. Tente outro.";
   setTimeout(()=>{esq.classList.remove("errada");dir.classList.remove("errada")},650)}
  if(sel)sel.classList.remove("sel");sel=null};
 $$("#rStage .esquerda").forEach(b=>{
  b.onclick=()=>{if(sel)sel.classList.remove("sel");sel=b;b.classList.add("sel")};
  b.addEventListener("dragstart",e=>{sel=b;
   if(e.dataTransfer)e.dataTransfer.setData("text/plain",b.dataset.pair)})});
 $$("#rStage .direita").forEach(b=>{
  b.onclick=()=>tentar(sel,b);
  b.addEventListener("dragover",e=>{e.preventDefault();b.classList.add("sobre")});
  b.addEventListener("dragleave",()=>b.classList.remove("sobre"));
  b.addEventListener("drop",e=>{e.preventDefault();b.classList.remove("sobre");tentar(sel,b)})});
}
function revPassoMemoria(n){
 const pares=revParesRodada(n);
 if(pares.length<2){revPassoFlash();return}
 const cartas=revEmbaralhar(pares.flatMap(p=>[
  {pair:p.id,texto:p.left,tipo:"Termo"},{pair:p.id,texto:p.right,tipo:"Par"}]));
 let aberta=null,restam=pares.length,erros=0,travado=false;
 $("#rStage").innerHTML=revCabecalho("Ache os pares",
  "Vire duas cartas por vez. Termo de um lado, par dele do outro.")+`
  <div class="dg-rev-memoria">${cartas.map((c,i)=>`
   <button type="button" class="dg-rev-carta" data-pair="${esc(c.pair)}" data-i="${i}"
    aria-pressed="false" aria-label="Carta ${i+1} virada para baixo">
    <span class="dg-rev-carta-in"><span class="dg-rev-carta-frente">DG</span>
    <span class="dg-rev-carta-verso"><em>${esc(c.tipo)}</em>${esc(c.texto)}</span></span>
   </button>`).join("")}</div>
  <p class="dg-rev-status" id="rMemStatus" aria-live="polite">${restam} pares escondidos</p>`;
 $$("#rStage .dg-rev-carta").forEach(b=>b.onclick=()=>{
  if(travado||b.disabled||b.classList.contains("aberta"))return;
  b.classList.add("aberta");b.setAttribute("aria-pressed","true");
  if(!aberta){aberta=b;return}
  const ok=aberta.dataset.pair===b.dataset.pair;
  revRegistrar(b.dataset.pair,ok);
  if(ok){aberta.disabled=b.disabled=true;
   aberta.classList.add("certa");b.classList.add("certa");aberta=null;restam--;
   $("#rMemStatus").textContent=restam?restam+" pares escondidos":"Memória fechada.";
   if(!restam)revFeedback(erros===0,erros?erros+" par(es) errado(s) antes de fechar.":
    "Todos os pares de primeira.")}
  else{erros++;travado=true;const a=aberta;aberta=null;
   a.classList.add("errada");b.classList.add("errada");
   $("#rMemStatus").textContent="Não é esse par. Guarde onde eles estão.";
   setTimeout(()=>{a.classList.remove("aberta","errada");
    b.classList.remove("aberta","errada");
    a.setAttribute("aria-pressed","false");b.setAttribute("aria-pressed","false");
    travado=false},800)}});
}

/* ---------- ordenar ---------- */
function revPassoOrdenar(){
 const fontes=revFontesOrdenar(revFiltro()),s=revSessao;
 const fonte=revPegar(fontes,1,x=>x.id,s.usados)[0];
 if(!fonte){revPassoFlash();return}
 s.usados.push(fonte.id);
 const inicio=Math.floor(Math.random()*Math.max(1,fonte.itens.length-4));
 const certos=fonte.itens.slice(inicio,inicio+5);
 let ordem=revEmbaralhar(certos.map((t,i)=>({t,ordem:i})));
 if(ordem.every((x,i)=>x.ordem===i))ordem.reverse();
 let respondido=false;
 const desenhar=()=>{
  $("#rOrdem").innerHTML=ordem.map((x,i)=>`
   <li class="dg-rev-ordem-item" draggable="true" data-i="${i}" data-ordem="${x.ordem}">
    <span class="dg-rev-grip" aria-hidden="true">⠿</span><span>${esc(x.t)}</span>
    <span class="dg-rev-ordem-btns">
     <button type="button" data-move="-1" data-i="${i}" ${i===0?"disabled":""}
      aria-label="Subir ${esc(x.t)}">↑</button>
     <button type="button" data-move="1" data-i="${i}" ${i===ordem.length-1?"disabled":""}
      aria-label="Descer ${esc(x.t)}">↓</button></span></li>`).join("");
  $$("#rOrdem [data-move]").forEach(b=>b.onclick=()=>{
   const i=+b.dataset.i,j=i+ +b.dataset.move;
   [ordem[i],ordem[j]]=[ordem[j],ordem[i]];desenhar()});
  let de=null;
  $$("#rOrdem .dg-rev-ordem-item").forEach(li=>{
   li.addEventListener("dragstart",()=>{de=+li.dataset.i});
   li.addEventListener("dragover",e=>e.preventDefault());
   li.addEventListener("drop",e=>{e.preventDefault();const para=+li.dataset.i;
    if(de===null||de===para)return;const [x]=ordem.splice(de,1);
    ordem.splice(para,0,x);de=null;desenhar()})});
 };
 $("#rStage").innerHTML=revCabecalho(fonte.titulo,
  "Arraste os itens ou use as setas. Fonte: "+fonte.fonte)+`
  <ol class="dg-rev-ordem" id="rOrdem"></ol>
  <div class="dg-extra-actions"><button type="button" class="btn" id="rOrdemCheck">Conferir ordem</button></div>`;
 desenhar();
 $("#rOrdemCheck").onclick=()=>{if(respondido)return;respondido=true;
  const acertos=ordem.filter((x,i)=>x.ordem===i).length,ok=acertos===ordem.length;
  revRegistrar(fonte.id,ok);
  $$("#rOrdem .dg-rev-ordem-item").forEach((li,i)=>
   li.classList.add(ordem[i].ordem===i?"certa":"errada"));
  $("#rOrdemCheck").disabled=true;
  revFeedback(ok,(ok?"Ordem exata.":acertos+" de "+ordem.length+" no lugar certo.")+
   "<br><b>Ordem certa:</b> "+certos.map(esc).join(" → "))};
}

/* ---------- lacunas, verdadeiro/falso, selecionar e questão real ---------- */
function revOpcoesHTML(opcoes){
 return `<div class="dg-rev-opcoes">${opcoes.map((o,i)=>`
  <button type="button" class="dg-alt dg-rev-opcao" data-i="${i}" data-ok="${o.ok?1:0}">
   <span class="letra">${String.fromCharCode(65+i)}</span><span>${esc(o.texto)}</span></button>`).join("")}</div>`;
}
function revLigarOpcoes(feedback){
 let respondido=false;
 $$("#rStage .dg-rev-opcao").forEach(b=>b.onclick=()=>{
  if(respondido)return;respondido=true;
  const ok=b.dataset.ok==="1";
  $$("#rStage .dg-rev-opcao").forEach(x=>{x.disabled=true;
   if(x.dataset.ok==="1")x.classList.add("certa");
   else if(x===b)x.classList.add("errada")});
  feedback(ok)});
}
function revPassoLacuna(){
 const lac=revPegar(revLacunas(revFiltro()),1,x=>x.id,revSessao.usados)[0];
 if(!lac){revPassoFlash();return}
 revSessao.usados.push(lac.id);
 $("#rStage").innerHTML=revCabecalho("Complete a lei seca",
  "Treino derivado da lei seca da plataforma · "+lac.titulo)+`
  <article class="dg-q dg-rev-card"><p class="stem">${esc(lac.frase)}</p>
  ${revOpcoesHTML(lac.opcoes.map(t=>({texto:t,ok:t===lac.termo})))}</article>`;
 revLigarOpcoes(ok=>{revRegistrar(lac.id,ok);
  revFeedback(ok,"O termo é <b>"+esc(lac.termo)+"</b>.")});
}
function revPassoVF(){
 const f=revFiltro(),s=revSessao;
 const reais=revQs(f).filter(q=>q.ans==="Certo"||q.ans==="Errado");
 if(reais.length&&Math.random()<.45){
  const q=revPegar(reais,1,x=>"vf:q:"+x.fonte+x.stem.slice(0,40),s.usados)[0];
  const id="vf:q:"+q.fonte+q.stem.slice(0,40);s.usados.push(id);
  $("#rStage").innerHTML=revCabecalho("Certo ou errado?",
   "Questão real · "+q.concurso+" · "+q.fonte)+`
   <article class="dg-q dg-rev-card"><p class="stem">${esc(q.stem)}</p>
   ${revOpcoesHTML([{texto:"Certo",ok:q.ans==="Certo"},
    {texto:"Errado",ok:q.ans==="Errado"}])}</article>`;
  revLigarOpcoes(ok=>{revRegistrar(id,ok);
   revFeedback(ok,"Gabarito: <b>"+esc(q.ans)+"</b>. "+esc(q.comment||""))});
  return;
 }
 const pares=revPares(f);
 const p=revPegar(pares,1,x=>x.id,s.usados)[0];
 if(!p){revPassoFlash();return}
 s.usados.push(p.id);
 const outro=revEmbaralhar(pares.filter(x=>x.right!==p.right))[0];
 const verdadeiro=!outro||Math.random()<.5;
 const afirmacao="“"+p.left+"” está ligado a “"+(verdadeiro?p.right:outro.right)+"”.";
 $("#rStage").innerHTML=revCabecalho("Verdadeiro ou falso?",
  "Treino derivado · "+p.fonte)+`
  <article class="dg-q dg-rev-card"><p class="stem">${esc(afirmacao)}</p>
  ${revOpcoesHTML([{texto:"Verdadeiro",ok:verdadeiro},
   {texto:"Falso",ok:!verdadeiro}])}</article>`;
 revLigarOpcoes(ok=>{revRegistrar(p.id,ok);
  revFeedback(ok,"O par certo é <b>"+esc(p.left)+"</b> → "+esc(p.right)+".")});
}
function revPassoSelecionar(){
 const fontes=revFontesSelecionar(revFiltro()),s=revSessao;
 const fonte=revPegar(fontes,1,x=>x.id,s.usados)[0];
 if(!fonte){revPassoFlash();return}
 s.usados.push(fonte.id);
 const certos=revEmbaralhar([...new Set(fonte.certos)]).slice(0,3);
 const errados=revEmbaralhar([...new Set(fonte.pool)]
  .filter(x=>!fonte.certos.includes(x))).slice(0,3);
 const opcoes=revEmbaralhar([...certos.map(t=>({texto:t,ok:true})),
  ...errados.map(t=>({texto:t,ok:false}))]);
 let respondido=false;
 $("#rStage").innerHTML=revCabecalho(fonte.titulo,
  "Selecione todas as certas e confira. Treino derivado de "+fonte.aula.concurso)+`
  <div class="dg-rev-opcoes">${opcoes.map((o,i)=>`
   <button type="button" class="dg-alt dg-rev-opcao dg-rev-multi" data-i="${i}"
    data-ok="${o.ok?1:0}" aria-pressed="false">
    <span class="letra">☐</span><span>${esc(o.texto)}</span></button>`).join("")}</div>
  <div class="dg-extra-actions"><button type="button" class="btn" id="rSelCheck">Conferir seleção</button></div>`;
 $$("#rStage .dg-rev-multi").forEach(b=>b.onclick=()=>{
  const on=b.classList.toggle("sel");b.setAttribute("aria-pressed",String(on));
  b.querySelector(".letra").textContent=on?"☑":"☐"});
 $("#rSelCheck").onclick=()=>{if(respondido)return;respondido=true;
  let acertos=0;
  $$("#rStage .dg-rev-multi").forEach(b=>{b.disabled=true;
   const certo=b.dataset.ok==="1",marcado=b.classList.contains("sel");
   if(certo===marcado)acertos++;
   b.classList.add(certo?"certa":marcado?"errada":"")});
  const ok=acertos===opcoes.length;revRegistrar(fonte.id,ok);
  $("#rSelCheck").disabled=true;
  revFeedback(ok,acertos+" de "+opcoes.length+" decisões certas. As verdes entram na aula.")};
}
function revPassoQuestao(){
 const qs=revQs(revFiltro()),s=revSessao;
 const q=revPegar(qs,1,x=>"q:"+x.slug+":"+x.fonte+":"+x.stem.slice(0,50),s.usados)[0];
 if(!q){revPassoFlash();return}
 const id="q:"+q.slug+":"+q.fonte+":"+q.stem.slice(0,50);s.usados.push(id);
 const opcoes=q.alts&&q.alts.length?q.alts.map((a,i)=>({texto:a,
   ok:String.fromCharCode(65+i)===q.ans}))
  :[{texto:"Certo",ok:q.ans==="Certo"},{texto:"Errado",ok:q.ans==="Errado"}];
 $("#rStage").innerHTML=revCabecalho("Questão real, sem resumo",
  q.concurso+" · "+q.fonte)+`
  <article class="dg-q dg-rev-card"><p class="stem">${esc(q.stem)}</p>
  ${revOpcoesHTML(opcoes)}</article>`;
 revLigarOpcoes(ok=>{revRegistrar(id,ok);
  revFeedback(ok,"Gabarito: <b>"+esc(q.ans)+"</b>. "+esc(q.comment||""))});
}

/* ---------- ligação da aba ---------- */
if($("#rFiltro")){
 $("#rFiltro").onchange=e=>{revSessao=null;revDash();revModosRender();
  revStageInicial();rLeiRender(e.target.value)};
 $("#rReset").onclick=()=>{
  revState={items:{},xp:0,total:0,certas:0,sessoes:0,melhorSeq:0};
  revSessao=null;revSave();revDash();revModosRender();revStageInicial()};
 revDash();revModosRender();revStageInicial();rLeiRender(revFiltro());
}

/* Navegação completa na ordem lógica única: Início, Podcasts, Aulas,
   Leis, Apostilas, Questões, Revisão e Concursos. A lateral agrupa
   em Estudar/Treinar/Acompanhar sem mudar essa sequência. */
const EXTRA_TABS=[["aulas","Aulas"],["leis","Leis"],
 ["questoes","Questões"],["revisao","Revisão"]];
function rebuildNav(){
 $$("#bottomNav,#sideNav").forEach(nav=>{
  EXTRA_TABS.forEach(([id,label])=>{
   if(nav.querySelector(`[data-tab="${id}"]`))return;
   const b=document.createElement("button");b.dataset.tab=id;
   b.innerHTML=icon(id)+`<span>${label}</span>`;
   nav.appendChild(b);
  });
  if(nav.id==="sideNav"){
   nav.querySelectorAll(".side-sec").forEach(h=>h.remove());
   NAV_GRUPOS.forEach(([nome,ids])=>{
    const h=document.createElement("p");h.className="side-sec";h.textContent=nome;nav.appendChild(h);
    ids.forEach(id=>{const b=nav.querySelector(`[data-tab="${id}"]`);if(b)nav.appendChild(b)});
   });
  }else ordenarNav(nav);
 });
}
rebuildNav();
function showTab(id){
 $$(".section").forEach(s=>s.classList.toggle("on",s.dataset.s===id));
 $$("[data-tab]").forEach(b=>{const on=b.dataset.tab===id;b.classList.toggle("on",on);
  if(on)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current")});
 history.replaceState(null,"","#"+id);
 window.scrollTo({top:0,behavior:"smooth"});
}
document.addEventListener("click",e=>{
 const t=e.target.closest("[data-tab]");
 if(t&&EXTRA_TABS.some(x=>x[0]===t.dataset.tab)){showTab(t.dataset.tab)}
});
const startHash=location.hash.slice(1);
if(EXTRA_TABS.some(x=>x[0]===startHash))showTab(startHash);
window.addEventListener("hashchange",()=>{
 const h=location.hash.slice(1)==="podcasts"?"audios":location.hash.slice(1);
 const validas=NAV_ORDEM;
 if(validas.includes(h)){showTab(h);miniRender()}
});

/* Continuar de onde parou: último áudio + página da apostila + próximo tema */
const EP_TITLES={
 "camara":["Língua Portuguesa","Inglês, TI e Dados","Direito Administrativo","Constitucional e Regimento","Linguística","Fala, Transcrição e IA","Processo Legislativo e Ciência Política","Discursiva e Estratégia"],
 "sp-aguas":["Política e Governança Ambiental","Águas, Ecossistemas e Bacias","Geoprocessamento e Sensoriamento Remoto","Qualidade, Poluição e Infrações","Hidrologia e Mudanças Climáticas","Discursivas e Revisão Final"],
 "ipa-sp":["Vegetação de São Paulo e Degradação","Legislação Ambiental da Restauração","Teorias Ecológicas e Serviços Ecossistêmicos","Conceitos, Metas e Indicadores","Técnicas e Escolha de Espécies","Gerais e Dissertativa"],
 "jandira":["Português","Matemática","Informática","Ecologia, Solos e Geotecnologias","Plantios, Arborização e Recuperação","Legislação e Licenciamento em SP"],
 "cetesb":["Básicos","Licenciamento, AIA e Legislação","Biodiversidade, Vegetação, APP, RL e CAR","Resíduos, Água, Efluentes e NBR 17076","Emissões, Clima, Risco e Solos","Planejamento, SIG e Geoprocessamento","Redação e Revisão Final"],
 "tj-sp":["Português","Direito Penal e Processual Penal","Direito Processual Civil","Constitucional, Administrativo e Legislação TJ-SP","Atualidades e Matemática","Informática","Raciocínio Lógico e Redação"]};
const BOOKS={"camara":"apostila-camara.pdf","sp-aguas":"apostila.pdf","ipa-sp":"apostila-ipa-sp.pdf",
 "jandira":"apostila-jandira.pdf","cetesb":"apostila-cetesb.pdf","tj-sp":"apostila-tj-sp.pdf"};
function enrichContinue(){
 const box=$("#continueBox .continue");if(!box||box.querySelector(".dg-continue-extra"))return;
 let best=null;
 Object.keys(EP_TITLES).forEach(slug=>{
  try{const p=JSON.parse(store.get("cs:progress:"+slug)||"null");
   if(p&&p.last&&(!best||(p.last.at||0)>(best.at||0)))best={slug,...p.last,eps:p.eps||{}}}catch(e){}
 });
 const lines=[];
 if(best){
  const nome=best.title||("Bloco "+best.block);
  lines.push(`<span>Último: <b>${esc(nome)}</b>${best.pos?` · ${Math.floor(best.pos/60)} min`:""}</span>`);
  const titles=EP_TITLES[best.slug]||[];
  const nextIdx=titles.findIndex((t,i)=>!(best.eps[i+1]&&best.eps[i+1].done));
  if(nextIdx>=0)lines.push(`<span>Próximo: <b>Bloco ${nextIdx+1} — ${esc(titles[nextIdx])}</b></span>`);
  const page=store.get("dg-pdf-page:"+(BOOKS[best.slug]||""));
  if(page&&+page>1)lines.push(`<span>Apostila: <b>página ${esc(page)}</b></span>`);
 }else{
  lines.push(`<span>Seu progresso aparece aqui.</span>`);
 }
 const div=document.createElement("div");div.className="dg-continue-extra";
 div.innerHTML=lines.join("");box.appendChild(div);
}
/* Observers do body inteiro: coalescidos num rAF. Sem isto, cada
   texto de tempo/contador mutando disparava varredura síncrona. */
let bodyScanQueued=false;
function queueBodyScan(){
 if(bodyScanQueued)return;bodyScanQueued=true;
 requestAnimationFrame(()=>{bodyScanQueued=false;
  enrichContinue();addDocs();});}
new MutationObserver(queueBodyScan).observe(document.body,{childList:true,subtree:true});
enrichContinue();

/* Painel: documento e dia da prova em cada card de concurso */
const DOCS={
 "Câmara dos Deputados":"Documento oficial com foto e caneta esferográfica de tinta preta. Endereço e horário exatos na consulta do Cebraspe prevista para 22/12/2026. Chegue cedo: são dois turnos no mesmo dia.",
 "SP Águas":"Identidade original com foto, física ou digital em aplicativo oficial (RG, CNH, CREA, passaporte brasileiro ou carteira de trabalho). Não vale cópia, print, PDF, CPF ou título sem foto. Leve documento físico de reserva e caneta azul ou preta transparente. Endereço previsto para 25/01/2027.",
 "IPA-SP":"Documento oficial com foto e caneta azul ou preta. Endereço na convocação da Vunesp. Objetiva e dissertativa no mesmo período, até 5 horas.",
 "Jandira":"Documento oficial com foto e caneta azul ou preta. Endereço na convocação; prova em Jandira/SP ou cidade vizinha.",
 "CETESB":"Documento oficial com foto e caneta azul ou preta. Endereço previsto para 05/02/2027. Prova remarcada para 07/03/2027, à tarde, com redação.",
 "TJ-SP":"Documento oficial com foto e caneta preta ou azul-escura. Prova em Campinas/SP, endereço na convocação da Vunesp.",
 "Receita Federal":"Ainda não inscrito. Se entrar: inscrições até 04/02/2027 às 16h na FGV, prova em capital, São Paulo/SP para você.",
 "Extrema/MG":"Ainda não inscrito. Inscrições de 10/02/2027 às 16h a 11/03/2027 às 16h. Prova em Extrema/MG, de manhã, no mesmo dia da ANPD.",
 "ANPD":"Ainda não inscrito. Inscrições de 28/12/2026 a 25/01/2027 no Cebraspe. Prova em capital, São Paulo/SP para você, no mesmo dia de Extrema/MG."};
function addDocs(){
 $$(".exam").forEach(card=>{
  if(card.querySelector(".dg-doc"))return;
  const nome=(card.querySelector("h3")||{}).textContent||"";
  const txt=DOCS[nome.trim()];if(!txt)return;
  const div=document.createElement("details");div.className="dg-doc";
  div.innerHTML=`<summary>Documento e dia da prova</summary><p>${esc(txt)}</p>`;
  const actions=card.querySelector(".actions");
  if(actions)actions.before(div);else card.appendChild(div);
 });
}
addDocs();
/* Segunda passada: as abas dinâmicas (Aulas, Leis, Questões e Revisão)
   só existem depois da primeira decoração, lá no topo do arquivo. */
decoratePageHeaders();
})();
