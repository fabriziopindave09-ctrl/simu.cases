/* Simulador de cajas CS2 · lógica
   Estado único S, guardado en localStorage. Las ilustraciones se generan como SVG y se cachean. */
(function(){
'use strict';
var $=function(s){return document.querySelector(s)};
var STORE='cs2sim-v2',PAGE=48;
var ACS={amber:'#f2a93b',cyan:'#2cc8e8',green:'#3ddc84',violet:'#a78bfa',red:'#ff5d5d',pink:'#ff7ac6'};

/* ---------- estado */
var DEF=function(){return{bal:500,debt:0,loans:[],creditBonus:0,bankLog:[],uid:1,agent:'agent-mercenario.png',agents:['agent-mercenario.png'],inv:[],progress:{level:0,xp:0,medals:0,totalXp:0},
  hist:{tips:0,spent:0,won:0,opened:0,best:null,counts:{1:0,2:0,3:0,4:0,5:0},st:0,bjStreak:0,bjBestStreak:0,bjWins:0},
  set:{lang:'es',mode:'dark',ac:'amber',fast:false,snd:true,vox:true,qty:1,sort:'val',tag:'all',cid:'clasica'}}};
var S=DEF();
try{var j=JSON.parse(localStorage.getItem(STORE)||'null');
  if(j&&typeof j.bal==='number'&&Array.isArray(j.inv)){var D=DEF();S=Object.assign(D,j);S.hist=Object.assign(DEF().hist,j.hist);S.set=Object.assign(DEF().set,j.set);S.progress=Object.assign(DEF().progress,j.progress)}}catch(e){}
var st;function save(){clearTimeout(st);st=setTimeout(function(){try{localStorage.setItem(STORE,JSON.stringify(S))}catch(e){}},200)}
var busy=false,shown=PAGE,lastDrop=[],resetArm=false,tt;
var r2=function(n){return Math.round(n*100)/100};

/* ---------- utilidades */
var T=function(k){return I18N[S.set.lang][k]||I18N.es[k]||k};
var money=function(n){return '$'+n.toLocaleString(S.set.lang==='en'?'en-US':'es-AR',{minimumFractionDigits:2,maximumFractionDigits:2})};
var pick=function(a){return a[Math.floor(Math.random()*a.length)]};
var rname=function(r){return S.set.lang==='en'?RAR[r].en:RAR[r].n};
var cname=function(c){return S.set.lang==='en'?c.en:c.name};
var cdesc=function(c){return S.set.lang==='en'?c.den:c.desc};
function hash(s){var h=2166136261;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function rng(a){return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function toast(m){var t=$('#toast');t.textContent=m;t.classList.add('show');clearTimeout(tt);tt=setTimeout(function(){t.classList.remove('show')},2200)}
function wear(f){for(var i=0;i<WEARS.length;i++)if(f<WEARS[i].b)return i;return WEARS.length-1}
var wname=function(i){return S.set.lang==='en'?WEARS[i].en:WEARS[i].n};

/* ---------- preparar el catálogo */
var CATSET={};Object.keys(CATS).forEach(function(k){CATS[k].split(';').forEach(function(w){CATSET[w]=k})});
CASES.forEach(function(c){
  c.pools={};[1,2,3,4].forEach(function(r){c.pools[r]=c.p[r]||[]});
  c.od=c.od||[1,2,3,4,5].map(function(r){return (r<5?c.pools[r].length:c.r.length)?RAR[r].p:0});
});
function countSkins(){return Object.keys(IT).length}

/* ---------- ilustraciones (SVG en data URI, con caché) */
var PATHS={
  rifle:'M4 56 L24 40 L96 40 L104 34 L128 34 L132 38 L156 38 L156 45 L134 45 L128 50 L104 50 L98 54 L88 54 L84 78 L66 78 L64 58 L42 58 L34 74 L16 74 Z',
  sniper:'M6 56 L26 42 L88 42 L94 34 L98 28 L128 28 L128 36 L156 36 L156 41 L128 41 L120 46 L96 46 L92 56 L84 56 L80 78 L64 78 L62 58 L42 58 L34 74 L18 74 Z',
  pistol:'M42 34 L130 34 L130 52 L94 52 L92 60 L84 80 L62 80 L67 52 L42 52 Z',
  smg:'M18 44 L40 40 L108 40 L112 34 L138 34 L138 46 L112 46 L108 52 L92 52 L88 80 L72 80 L70 58 L44 58 L38 72 L20 72 Z',
  heavy:'M4 52 L22 38 L100 38 L106 32 L130 32 L134 38 L156 38 L156 48 L134 48 L128 54 L102 54 L96 60 L86 60 L82 80 L66 80 L64 62 L42 62 L34 76 L14 76 Z',
  knife:'M8 82 L20 68 L36 76 L24 90 Z M24 70 L100 30 Q130 12 152 32 Q120 40 102 50 L44 74 Z',
  glove:'M44 84 L38 52 L44 30 L54 28 L58 46 L62 22 L72 20 L76 44 L82 16 L92 16 L94 44 L102 24 L112 26 L106 56 L120 46 L130 52 L112 76 L102 88 Z'
};
function catOf(w){return w.charAt(0)==='★'?(/Gloves|Wraps/.test(w)?'glove':'knife'):(CATSET[w]||'rifle')}
var AC=new Map();
function svgArt(it){
  var k=it.w+'|'+it.s;if(AC.has(k))return AC.get(k);
  var h=hash(k),r=rng(h),hue=Math.floor(r()*360),h2=(hue+40+Math.floor(r()*90))%360,hex=RAR[it.r].hex;
  var d=PATHS[catOf(it.w)],pat='',m=Math.floor(r()*3),i;
  if(m===0)for(i=0;i<9;i++)pat+='<rect x="'+(-20+i*22)+'" y="0" width="9" height="120" fill="hsla('+h2+',80%,70%,.38)" transform="rotate(25 80 50)"/>';
  else if(m===1)for(i=0;i<26;i++)pat+='<circle cx="'+(r()*160).toFixed(1)+'" cy="'+(r()*100).toFixed(1)+'" r="'+(2+r()*6).toFixed(1)+'" fill="hsla('+h2+',80%,72%,.42)"/>';
  else for(i=0;i<6;i++)pat+='<path d="M-10 '+(10+i*18)+' Q40 '+(r()*40+i*12).toFixed(1)+' 90 '+(20+i*14)+' T170 '+(10+i*16)+'" stroke="hsla('+h2+',85%,70%,.5)" stroke-width="5" fill="none"/>';
  var svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 100"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl('+hue+',65%,46%)"/><stop offset="1" stop-color="hsl('+h2+',60%,30%)"/></linearGradient><clipPath id="c"><path d="'+d+'"/></clipPath></defs><circle cx="80" cy="52" r="46" fill="'+hex+'" opacity=".14"/><path d="'+d+'" fill="url(#g)"/><g clip-path="url(#c)">'+pat+'</g><path d="'+d+'" fill="none" stroke="#000" stroke-opacity=".5" stroke-width="1.5"/></svg>';
  var u='data:image/svg+xml,'+encodeURIComponent(svg);AC.set(k,u);return u;
}

/* Skins sin foto en el catálogo: ilustraciones PNG propias (img/skins). Se pueden reemplazar por fotos libres con el mismo nombre de archivo. */
var LOCALART={
 '★ Karambit|Gamma Doppler (Emerald)':'karambit-gamma-doppler-emerald','★ Butterfly Knife|Doppler (Sapphire)':'butterfly-doppler-sapphire',
 '★ M9 Bayonet|Doppler (Ruby)':'m9-doppler-ruby','★ Talon Knife|Doppler (Black Pearl)':'talon-doppler-black-pearl',
 '★ Sport Gloves|Vice':'sport-gloves-vice','★ Specialist Gloves|Crimson Kimono':'specialist-gloves-crimson-kimono',
 'AWP|Dragon Lore':'awp-dragon-lore','AK-47|Wild Lotus':'ak-47-wild-lotus','M4A4|Howl':'m4a4-howl','AWP|Gungnir':'awp-gungnir',
 'Desert Eagle|Jörmungandr (Emerald)':'desert-eagle-jormungandr-emerald','AK-47|Gold Arabesque':'ak-47-gold-arabesque'};
function hasLocalArt(it){return !it.asset&&!!LOCALART[it.w+'|'+it.s]}
function creditHTML(it){return hasLocalArt(it)?'<i class="credit">Img: ilustración propia · skin © Valve</i>':''}
function art(it){if(it.asset)return it.asset;var lk=LOCALART[it.w+'|'+it.s];if(lk)return 'img/skins/'+lk+'.png';var e=IT[it.w+'|'+it.s];return e&&e[0]?IMGB+e[0]+'/256fx256f':'img/skin-placeholder.png'}
function im(it,w,h){return '<img src="'+art(it)+'" alt="" decoding="async" data-w="'+esc(it.w)+'" data-s="'+esc(it.s)+'" data-r="'+it.r+'"'+(w?' width="'+w+'" height="'+h+'"':'')+'>'}
document.addEventListener('error',function(e){var i=e.target;if(i.tagName==='IMG'&&i.dataset.r&&!i.dataset.fb){i.dataset.fb=1;i.src='img/skin-placeholder.png'}},true);

/* ---------- sonido (WebAudio, sin archivos) */
var AU;
function au(){try{if(!AU)AU=new(window.AudioContext||window.webkitAudioContext)();if(AU.state==='suspended')AU.resume()}catch(e){}return AU}
function tn(f,t,d,ty,g,f2){if(!S.set.snd)return;var a=au();if(!a)return;var o=a.createOscillator(),v=a.createGain(),s=a.currentTime+t;o.type=ty||'sine';o.frequency.setValueAtTime(f,s);if(f2)o.frequency.exponentialRampToValueAtTime(f2,s+d);v.gain.setValueAtTime(.0001,s);v.gain.exponentialRampToValueAtTime(g,s+.012);v.gain.exponentialRampToValueAtTime(.0001,s+d);o.connect(v);v.connect(a.destination);o.start(s);o.stop(s+d+.03)}
function nz(t,d,g){if(!S.set.snd)return;var a=au();if(!a)return;var n=Math.floor(a.sampleRate*d),b=a.createBuffer(1,n,a.sampleRate),x=b.getChannelData(0),i;for(i=0;i<n;i++)x[i]=(Math.random()*2-1)*(1-i/n);var o=a.createBufferSource(),v=a.createGain();o.buffer=b;v.gain.value=g;o.connect(v);v.connect(a.destination);o.start(a.currentTime+t)}
var SND={
  tick:function(p){tn(650+p*450,0,.035,'square',.05)},
  open:function(){tn(180,0,.3,'sawtooth',.07,60);tn(400,0,.2,'triangle',.06,1100)},
  coin:function(){tn(1319,0,.07,'square',.06);tn(1976,.07,.3,'square',.06)},
  coins:function(n){for(var i=0;i<Math.min(n,7);i++){tn(1319+i*70,i*.06,.07,'square',.05);tn(1976+i*90,i*.06+.06,.2,'square',.05)}},
  reveal:function(r){var N=[523,659,784,1047,1319,1568,2093],i;for(i=0;i<r+2;i++)tn(N[i],i*.09,.3,'triangle',.14);
    if(r>=3){nz(0,.45,.12);tn(110,0,.6,'sine',.28,40)}
    if(r>=4)for(i=0;i<9;i++)tn(2093+i*230,.5+i*.05,.28,'sine',.07);
    if(r===5)[523,659,784,1047].forEach(function(f){tn(f,.75,1,'sawtooth',.05);tn(f*2,.75,1,'triangle',.05)})},
  lose:function(){tn(300,0,.4,'sawtooth',.09,90);tn(180,.25,.55,'sawtooth',.09,50)}
};
SND.card=function(d){d=d||0;nz(d,.07,.2);tn(1500,d,.03,'square',.03)};
function tickReel(dur){var el=$('#strip'),w=$('#reel').clientWidth/2,last=-1,t0=performance.now();
  (function f(){if(performance.now()-t0>dur*1000)return;var m=getComputedStyle(el).transform,x=m&&m!=='none'?new DOMMatrix(m).m41:0,i=Math.floor((w-x-8)/148);if(i!==last){if(last>=0)SND.tick(Math.random());last=i}requestAnimationFrame(f)})()}
function fx(r){SND.reveal(r);if(r<3)return;var c=RAR[r].hex,b=document.body,f=document.createElement('div');
  f.className='flash';f.style.background='radial-gradient(circle,'+c+'99,transparent 70%)';b.appendChild(f);setTimeout(function(){f.remove()},900);
  if(r>=4){for(var i=0;i<(r===5?70:36);i++){var p=document.createElement('i');p.className='cf';p.style.cssText='--x:'+((Math.random()-.5)*120)+'vw;--y:'+(-20-Math.random()*50)+'vh;--c:'+(Math.random()<.5?c:'#fff')+';left:50%;top:60%;animation-delay:'+(Math.random()*.15)+'s';b.appendChild(p);setTimeout(function(q){q.remove()},1700,p)}
    var st=$('.stage');st.classList.add('shake');setTimeout(function(){st.classList.remove('shake')},500)}}

/* ---------- generar un premio */
function rollRar(c){
  var sum=0,i;for(i=0;i<5;i++)sum+=c.od[i];
  var x=Math.random()*sum,a=0;
  for(i=0;i<5;i++){a+=c.od[i];if(x<a&&c.od[i]>0)return i+1}
  return 1;
}
function wpick(list,price){ /* los más baratos salen más seguido */
  var t=0,w=list.map(function(o){var v=1/price(o);t+=v;return v}),x=Math.random()*t,a=0;
  for(var i=0;i<list.length;i++){a+=w[i];if(x<a)return list[i]}return list[list.length-1];
}
function build(k,r,o){
  o=o||{};var e=IT[k],p=k.split('|'),fl=o.fl!=null?o.fl:Math.random(),i=o.wi!=null?o.wi:wear(fl),stt=o.st!=null?o.st:Math.random()<.1;
  var price=o.exact?e[1]:Math.max(.03,e[1]*WEARS[i].m*(stt?1.8:1)*(.9+Math.random()*.2));
  return{id:S.uid++,w:p[0],s:p[1],r:r,wi:i,fl:fl,st:stt,price:r2(price),t:Date.now()};
}
function makeItem(c,forceRar){
  if(c.special)return c.roll();
  var r=forceRar||rollRar(c),pool;
  for(;;){pool=r===5?c.r:c.pools[r];if(pool.length||r<=1)break;r--}
  var k=r===5?wpick(pool,function(k){return IT[k][1]}):pick(pool);
  return build(k,r);
}
function filler(c){return makeItem(c)}

/* ---------- vistas */
function card(it,extra){
  return '<div class="it" style="--rc:'+RAR[it.r].hex+'">'+im(it,140,84)+'<b>'+(it.st?'<span class="st">StatTrak™</span> ':'')+esc(it.w)+'</b><span>'+esc(it.s)+(it.wi!=null&&extra!==0&&!it.asset?' · '+wname(it.wi):'')+'</span>'+(extra||'')+creditHTML(it)+'</div>';
}
function curCase(){return CASES.filter(function(c){return c.id===S.set.cid})[0]||CASES[0]}
function renderI18n(){
  document.documentElement.lang=S.set.lang;
  document.querySelectorAll('[data-i]').forEach(function(e){e.textContent=T(e.dataset.i)});
  document.querySelectorAll('[data-ph]').forEach(function(e){e.placeholder=T(e.dataset.ph);e.setAttribute('aria-label',T(e.dataset.ph))});
  $('#bLang').textContent=S.set.lang==='es'?'EN':'ES';
  $('#bReset').textContent=resetArm?T('reset2'):T('reset');
  $('#nSk').textContent=countSkins().toLocaleString(S.set.lang==='en'?'en-US':'es-AR')+'+';
}
function renderSw(){
  $('#sw').innerHTML=Object.keys(ACS).map(function(k){return '<button style="--c:'+ACS[k]+'" data-ac="'+k+'" aria-label="'+k+'" aria-pressed="'+(S.set.ac===k)+'"></button>'}).join('');
}
function renderChips(){
  $('#chips').innerHTML=['all','esp','new','mid','old','kn','gl'].map(function(k){return '<button data-tag="'+k+'" aria-pressed="'+(S.set.tag===k)+'">'+T({new:'tag_new',mid:'tag_mid',old:'tag_old'}[k]||k)+'</button>'}).join('');
}
function renderCases(){
  var list=CASES.filter(function(c){return S.set.tag==='all'||c.tag===S.set.tag});
  $('#cases').innerHTML=list.map(function(c){
    
    return '<div class="case'+(c.id===S.set.cid?' on':'')+'"><div class="ci"><img src="'+(c.local?c.local:IMGB+c.img+'/256fx256f')+'" alt="" decoding="async" loading="lazy" data-w="'+esc(c.name)+'" data-s="" data-r="3"></div><button class="pick" data-id="'+c.id+'" aria-pressed="'+(c.id===S.set.cid)+'"><b>'+esc(cname(c))+'</b><span class="d">'+esc(cdesc(c))+'</span><span class="pr">'+money(c.price)+' '+T('per')+'</span></button><button class="vw" data-view="'+c.id+'">'+T('view')+'</button></div>';
  }).join('');
}
function renderOdds(){
  var c=curCase();
  $('#odds').innerHTML=[1,2,3,4,5].filter(function(r){return c.od[r-1]>0}).map(function(r){return '<span><i style="--c:'+RAR[r].hex+'"></i>'+rname(r)+' '+c.od[r-1]+'%</span>'}).join('');
}
function renderQty(){
  $('#qty').innerHTML=[1,5,10,25].map(function(n){return '<button data-qty="'+n+'" aria-pressed="'+(S.set.qty===n)+'">×'+n+'</button>'}).join('');
  $('#fast').checked=!!S.set.fast;
}
function renderBal(){
  $('#bal').textContent=money(S.bal);renderBank();
  var c=curCase(),tot=r2(c.price*S.set.qty),b=$('#bOpen');
  b.disabled=busy||S.bal<tot;
  renderTip();
  b.textContent=S.bal<tot?T('nofunds'):(S.set.qty>1?T('openn')+' ×'+S.set.qty:T('open'))+' · '+money(tot);
  var ca=$('#caseAll');if(ca){ca.disabled=busy||S.bal<c.price;ca.textContent='ALL IN · '+Math.min(1000,Math.floor(S.bal/c.price))+' CAJAS';}
}
function renderStats(){
  var h=S.hist,net=r2(h.won-h.spent),val=r2(S.inv.reduce(function(a,b){return a+b.price},0));
  var b=h.best?h.best.w+' | '+h.best.s:'—';
  var rows=[[T('s_open'),h.opened],[T('s_spent'),money(h.spent)],[T('s_sold'),money(h.won)],
    [T('s_net'),'<span class="'+(net>=0?'good':'bad')+'">'+(net>=0?'+':'−')+money(Math.abs(net))+'</span>'],
    [T('s_val'),money(val)],[T('s_st'),h.st],[T('s_best'),esc(b),1]];
  $('#stats').innerHTML=rows.map(function(x){return '<div class="stat"><div class="lbl">'+x[0]+'</div><div class="v'+(x[2]?' s':'')+'">'+x[1]+'</div></div>'}).join('');
  var mx=Math.max.apply(null,[1,2,3,4,5].map(function(r){return h.counts[r]}).concat([1]));
  $('#bars').innerHTML='<div class="lbl">'+T('s_rar')+'</div>'+[1,2,3,4,5].map(function(r){return '<div class="bar2"><span>'+rname(r)+'</span><span class="t"><i style="--c:'+RAR[r].hex+';width:'+(h.counts[r]/mx*100)+'%"></i></span><em>'+h.counts[r]+'</em></div>'}).join('');
}
function renderInv(){
  renderUp();renderBjSel();
  var q=$('#q').value.trim().toLowerCase(),list=S.inv.filter(function(it){return !q||(it.w+' '+it.s).toLowerCase().indexOf(q)>-1});
  var so=S.set.sort;
  list.sort(function(a,b){return so==='rar'?(b.r-a.r||b.price-a.price):so==='new'?b.t-a.t:b.price-a.price});
  $('#bSellAll').hidden=!S.inv.length;
  if(!list.length){$('#inv').innerHTML='<div class="empty">'+(S.inv.length?'—':T('emptyinv'))+'</div>';$('#bMore').hidden=true;return}
  $('#inv').innerHTML=list.slice(0,shown).map(function(it){
    return card(it,'<div class="px">'+money(it.price)+'</div><div class="acts"><button class="btn" data-sell="'+it.id+'">'+T('sell')+'</button><button class="btn" data-insp="'+it.id+'" aria-label="'+T('insp_t')+'">'+T('insp')+'</button></div>');
  }).join('');
  $('#bMore').hidden=list.length<=shown;
}
var XP_PER_CASE=40,MAX_LEVEL=15;
function xpNeeded(level){return 500+level*250}
function addXP(amount,source){
  amount=Math.max(0,Math.floor(amount||0));if(!amount)return;
  var pr=S.progress||(S.progress={level:0,xp:0,medals:0,totalXp:0});
  pr.xp+=amount;pr.totalXp+=amount;
  while(pr.level<MAX_LEVEL&&pr.xp>=xpNeeded(pr.level)){pr.xp-=xpNeeded(pr.level);pr.level++;toast('¡Subiste al nivel '+pr.level+'! +'+amount+' XP');}
  if(pr.level>=MAX_LEVEL){pr.level=0;pr.xp=0;pr.medals=(pr.medals||0)+1;applyProfit(3000);toast('¡MEDALLA CONSEGUIDA! +$3.000 · +$3.000 de crédito');}
  save();renderProgress();renderBal();
}
function renderProgress(){
  var p=S.progress||(S.progress={level:0,xp:0,medals:0,totalXp:0}),need=xpNeeded(p.level),pct=p.level>=MAX_LEVEL?100:Math.min(100,p.xp/need*100);
  var medal=p.medals?'<span class="medal" title="Medallas de prestigio">🏅 ×'+p.medals+'</span>':'';
  var level=p.level===0&&p.medals?'0 · PRESTIGIO '+p.medals:p.level;
  var el=$('#progression');if(el)el.innerHTML='<div class="pr-head"><b>⭐ NIVEL '+level+'</b>'+medal+'</div><div class="pr-track"><i style="width:'+pct+'%"></i></div><div class="pr-foot"><span>'+p.xp.toLocaleString('es-AR')+' / '+need.toLocaleString('es-AR')+' XP</span><span>Máximo 15 · '+XP_PER_CASE+' XP/caja</span></div>';
}
function renderAll(){renderI18n();renderProgress();renderSnd();renderSw();renderChips();renderCases();renderOdds();renderQty();renderBal();renderStats();renderInv();renderMaterials();renderBank();$('#sort').value=S.set.sort}

/* ---------- ruleta y apertura */
function resetStrip(){
  var c=curCase(),s=$('#strip');s.style.transition='none';s.style.transform='translateX(0)';
  s.innerHTML=Array.from({length:14},function(){return card(filler(c),0)}).join('');
}
function record(it){
  if(it.agent){if(!Array.isArray(S.agents))S.agents=['agent-mercenario.png'];if(S.agents.indexOf(it.agent)<0)S.agents.push(it.agent)}
  S.inv.push(it);S.hist.opened++;S.hist.counts[it.r]++;if(it.st)S.hist.st++;
  if(!S.hist.best||it.price>S.hist.best.price)S.hist.best={w:it.w,s:it.s,price:it.price};
}
function showOne(it){
  var rs=$('#result');rs.className='result one show';rs.style.setProperty('--rc',RAR[it.r].hex);
  rs.innerHTML=im(it)+'<div><h3>'+(it.st?'<span class="st">StatTrak™</span> ':'')+esc(it.w)+(it.asset?'':' | '+esc(it.s))+'</h3><p>'+(it.asset?rname(it.r)+' · '+esc(it.s)+' · '+money(it.price):rname(it.r)+' · '+wname(it.wi)+' · '+T('float')+' '+it.fl.toFixed(4)+' · '+money(it.price))+'</p><button class="btn" data-sell="'+it.id+'">'+T('sell')+' '+money(it.price)+'</button> <button class="btn" data-insp="'+it.id+'">'+T('insp_t')+' 3D</button></div>';
}
function showMany(list){
  lastDrop=list.map(function(x){return x.id});
  var tot=r2(list.reduce(function(a,b){return a+b.price},0)),rs=$('#result');
  rs.className='result show';rs.style.removeProperty('--rc');
  rs.innerHTML='<div class="rhead"><b>'+T('total')+': '+money(tot)+'</b><button class="btn" data-sellopen="1">'+T('sellopen')+'</button></div><div class="grid">'+list.slice().sort(function(a,b){return b.price-a.price}).map(function(it){return card(it)}).join('')+'</div>';
}
function openCase(){
  if(busy)return;
  var c=curCase(),n=S.set.qty,tot=r2(c.price*n);
  if(S.bal<tot)return;
  busy=true;S.bal=r2(S.bal-tot);S.hist.spent=r2(S.hist.spent+tot);
  $('#result').className='result';renderBal();
  var drops=[];for(var i=0;i<n;i++)drops.push(makeItem(c));
  var s=$('#strip');
  if(n>1||S.set.fast){
    resetStrip();finish(drops,n>1);return;
  }
  var win=drops[0],N=56,W=46,items=[];
  for(var k=0;k<N;k++)items.push(k===W?win:filler(c));
  s.style.transition='none';s.style.transform='translateX(0)';
  s.innerHTML=items.map(function(it){return card(it,0)}).join('');
  var jit=(Math.random()-.5)*110,target=W*148+8+70-$('#reel').clientWidth/2+jit;
  void s.offsetWidth;
  var dur=matchMedia('(prefers-reduced-motion:reduce)').matches?.01:6;
  s.style.transition='transform '+dur+'s cubic-bezier(.12,.6,.1,1)';
  s.style.transform='translateX('+(-target)+'px)';
  SND.open();tickReel(dur);setTimeout(function(){finish(drops,false)},dur*1000+150);
}
function caseAllIn(){
  if(busy)return;var c=curCase(),n=Math.min(1000,Math.floor(S.bal/c.price));
  if(n<1){toast(T('nofunds'));return}S.set.qty=n;renderQty();renderBal();openCase();
}
function finish(drops,many){
  drops.forEach(record);busy=false;save();addXP(drops.length*XP_PER_CASE,'case');
  many?showMany(drops):showOne(drops[0]);
  renderBal();renderStats();renderInv();renderMaterials();
  fx(Math.max.apply(null,drops.map(function(d){return d.r})));
}
/* ---------- banco: préstamos, deuda y crédito que crece al pagar */
var BANK_FAST_MS=15*60*1000,BANK_MIN_HOLD_MS=60*1000,BANK_BONUS_MIN=1000;
var BANK_INT_MS=25*60*1000,BANK_INT_MIN=3,BANK_INT_MAX=10,BANK_CATCHUP=12;
function creditLimit(){return 10000+((S.progress&&S.progress.medals)||0)*3000+(S.creditBonus||0)}
function ensureBank(){
  if(!Array.isArray(S.loans))S.loans=[];if(!Array.isArray(S.bankLog))S.bankLog=[];if(typeof S.creditBonus!=='number')S.creditBonus=0;
  var sum=S.loans.reduce(function(a,l){return a+l.left},0);
  if((S.debt||0)>sum+.005)S.loans.push({amt:r2(S.debt-sum),left:r2(S.debt-sum),t:Date.now(),kind:'loan',nx:Date.now()+BANK_INT_MS});
  S.debt=r2(S.loans.reduce(function(a,l){return a+l.left},0));
}
/* cada 25 min cada préstamo suma entre 3% y 10% (sorteado) sobre lo que queda por pagar */
function accrueInterest(){
  var now=Date.now(),grown=0,ticks=0,last=0;
  S.loans.forEach(function(l){
    if(!l.nx){l.nx=now+BANK_INT_MS;return}
    var n=0;
    while(l.nx<=now&&n<BANK_CATCHUP){
      var p=Math.round((BANK_INT_MIN+Math.random()*(BANK_INT_MAX-BANK_INT_MIN))*10)/10,add=r2(l.left*p/100);
      l.left=r2(l.left+add);grown=r2(grown+add);l.nx+=BANK_INT_MS;n++;last=p;
    }
    if(l.nx<=now)l.nx=now+BANK_INT_MS; /* tras mucho tiempo sin abrir la página se cobran como máximo BANK_CATCHUP períodos */
    ticks+=n;
  });
  if(grown>0){
    S.debt=r2(S.loans.reduce(function(a,l){return a+l.left},0));
    var m=ticks===1?'Interés '+last+' %: +'+money(grown)+' de deuda':'Intereses ('+ticks+' períodos): +'+money(grown)+' de deuda';
    bankLog(m);toast(m);save();
  }
  return grown;
}
function bankAvail(){return r2(Math.max(0,creditLimit()-(S.debt||0)))}
function bankLog(m){S.bankLog.unshift(m);S.bankLog=S.bankLog.slice(0,5)}
function fmtAge(ms){var m=Math.floor(ms/60000);return m<1?'<1 min':m<60?m+' min':Math.floor(m/60)+' h '+(m%60)+' min'}
function borrow(amount,kind){
  accrueInterest();amount=Math.min(r2(amount),bankAvail());if(amount<=0)return 0;
  S.loans.push({amt:amount,left:amount,t:Date.now(),kind:kind||'loan',nx:Date.now()+BANK_INT_MS});
  S.debt=r2((S.debt||0)+amount);S.bal=r2(S.bal+amount);return amount;
}
/* paga a los préstamos más viejos primero; al saldar uno, da más límite según cuánto tardaste */
function payLoans(amount){
  accrueInterest();
  amount=r2(Math.min(Math.max(0,amount||0),S.debt||0));var left=amount,done=[];
  for(var i=0;i<S.loans.length&&left>0;i++){
    var l=S.loans[i],p=Math.min(l.left,left);l.left=r2(l.left-p);left=r2(left-p);
    if(l.left<=.004){l.left=0;done.push(l)}
  }
  S.loans=S.loans.filter(function(l){return l.left>0});
  S.debt=r2(S.loans.reduce(function(a,l){return a+l.left},0));
  done.forEach(function(l){
    var held=Date.now()-l.t,msg;
    if(l.amt<BANK_BONUS_MIN)msg='Pagaste un préstamo de '+money(l.amt)+' (los menores a '+money(BANK_BONUS_MIN)+' no dan más crédito)';
    else if(held<BANK_MIN_HOLD_MS)msg='Pagaste '+money(l.amt)+' demasiado rápido: el banco no te sube el límite';
    else{var inc=held<=BANK_FAST_MS?5000:3000;S.creditBonus+=inc;msg='Préstamo de '+money(l.amt)+' pagado en '+fmtAge(held)+' → +'+money(inc)+' de límite'}
    bankLog(msg);toast(msg);
  });
  return amount;
}
function applyProfit(amount){
  amount=r2(Math.max(0,amount||0));accrueInterest();
  var paid=payLoans(Math.min(S.debt||0,amount));
  S.bal=r2(S.bal+amount-paid);
  S.hist.won=r2(S.hist.won+amount);
  return{paid:paid,net:r2(amount-paid)};
}
function renderBank(){
  var d=$('#bankDebt'),l=$('#bankLimit'),b=$('#bLoan'),p=$('#bPayDebt');
  if(!d)return;ensureBank();accrueInterest();
  var av=bankAvail();
  d.textContent=money(S.debt||0);
  l.textContent='Límite: '+money(creditLimit())+' · Disponible: '+money(av);
  b.disabled=av<=0;p.disabled=!(S.debt>0&&S.bal>0);
  b.textContent='Solicitar '+money(Math.min(10000,av));
  document.querySelectorAll('[data-add]').forEach(function(x){x.disabled=av<=0});
  var now=Date.now(),h='<small>Interés: entre 3 % y 10 % cada 25 min sobre lo que debés.</small>';
  S.loans.forEach(function(ln){
    var age=now-ln.t,tag=ln.amt<BANK_BONUS_MIN?'sin bono':age<BANK_MIN_HOLD_MS?'bono desde 1 min':age<=BANK_FAST_MS?'bono +$5.000 (si pagás en '+fmtAge(BANK_FAST_MS-age)+')':'bono +$3.000';
    h+='<div class="loan"><span>'+money(ln.left)+' <small>de '+money(ln.amt)+'</small></span><small>'+fmtAge(age)+' · interés en '+fmtAge(Math.max(0,(ln.nx||now)-now))+' · '+tag+'</small></div>';
  });
  if(!S.loans.length)h+='<small>Sin deudas. Pagá un préstamo de $1.000 o más para subir tu límite: +$5.000 si lo saldás en 15 min, +$3.000 si tardás más.</small>';
  h+=S.bankLog.map(function(m){return '<small class="blog">'+esc(m)+'</small>'}).join('');
  $('#bankLoans').innerHTML=h;
}
function requestCredit(){
  var amount=borrow(Math.min(10000,bankAvail()),'loan');
  if(amount<=0){toast('Límite de crédito alcanzado');return}
  save();renderBal();renderBank();toast('Crédito acreditado: '+money(amount));
}
function payDebt(){
  accrueInterest();
  var amount=Math.min(S.debt||0,S.bal);
  if(amount<=0)return;
  S.bal=r2(S.bal-amount);payLoans(amount);save();renderBal();renderBank();toast('Pagaste '+money(amount)+' de deuda');
}
/* recargas rápidas (+100/+500/+1000) y "fijar saldo": ahora son deuda con el banco */
function topUp(amount){
  var got=borrow(amount,'topup');
  if(got<=0){toast('Sin crédito disponible en el banco');return 0}
  if(got<amount)toast('Solo había '+money(got)+' de crédito disponible');
  save();renderBal();addXP(Math.max(10,Math.floor(got/10)),'recharge');return got;
}
function sell(id){
  var i=S.inv.findIndex(function(x){return x.id===id});if(i<0)return;
  var it=S.inv.splice(i,1)[0];SND.coin();applyProfit(it.price);
  save();renderBal();renderStats();renderInv();toast(T('sold')+' '+money(it.price));
  var b=$('#result').querySelector('[data-sell="'+id+'"]');if(b)b.replaceWith(Object.assign(document.createElement('span'),{className:'good',textContent:T('sold')+' '+money(it.price)}));
}
function sellMany(ids){
  var tot=0,set={};ids.forEach(function(i){set[i]=1});
  S.inv=S.inv.filter(function(it){if(set[it.id]){tot+=it.price;return false}return true});
  SND.coins(ids.length);tot=r2(tot);applyProfit(tot);save();renderBal();renderStats();renderInv();
  toast(T('sold')+' '+money(tot));return tot;
}

/* ---------- upgrader: chance = valor puesto / valor del premio × 95 % (5 % de ventaja de la casa), tope 90 % */
var upSel={},upTgt=null,upBusy=false,upRot=0;
function toggleUp(id){if(upBusy)return;if(upSel[id])delete upSel[id];else upSel[id]=1;renderUp()}
function renderSnd(){var b=$('#bSnd');b.textContent=S.set.snd?'🔊':'🔇';b.setAttribute('aria-pressed',!!S.set.snd);b.title=T('snd')}
function upVal(){return r2(S.inv.reduce(function(a,b){return upSel[b.id]?a+b.price:a},0))}
function upCh(v,t){return Math.min(90,v/t*95)}
function renderUp(){
  if(upBusy)return;
  var ids={};S.inv.forEach(function(i){ids[i.id]=1});Object.keys(upSel).forEach(function(k){if(!ids[k])delete upSel[k]});
  var v=upVal(),q=$('#upQ').value.trim().toLowerCase(),i;
  if(upTgt&&(!IT[upTgt]||IT[upTgt][1]<v*1.1||IT[upTgt][1]>v*100))upTgt=null;
  $('#upIn').innerHTML=S.inv.length?S.inv.slice().sort(function(a,b){return b.price-a.price}).slice(0,60).map(function(it){return '<button class="it" style="--rc:'+RAR[it.r].hex+'" data-upsel="'+it.id+'" aria-pressed="'+(!!upSel[it.id])+'">'+im(it,140,84)+'<b>'+esc(it.w)+'</b><span>'+esc(it.s)+'</span><span class="px">'+money(it.price)+'</span></button>'}).join(''):'<div class="empty">'+T('up_empty')+'</div>';
  var tg=[];
  if(v>0){Object.keys(IT).forEach(function(k){var p=IT[k][1];if(p>=v*1.1&&p<=v*100&&(!q||k.toLowerCase().indexOf(q)>-1))tg.push(k)});
    tg.sort(function(a,b){return IT[a][1]-IT[b][1]});
    if(tg.length>40&&!q){var st=tg.length/40,o=[];for(i=0;i<40;i++)o.push(tg[Math.floor(i*st)]);tg=o}else tg=tg.slice(0,40)}
  $('#upOut').innerHTML=v>0?tg.map(function(k){var e=IT[k],p=k.split('|');return '<button class="it" style="--rc:'+RAR[e[2]].hex+'" data-uptgt="'+esc(k)+'" aria-pressed="'+(upTgt===k)+'">'+im({w:p[0],s:p[1],r:e[2]},140,84)+'<b>'+esc(p[0])+'</b><span>'+esc(p[1])+'</span><span class="px">'+money(e[1])+' · ×'+(e[1]/v).toFixed(1)+' · '+upCh(v,e[1]).toFixed(1)+'%</span></button>'}).join(''):'<div class="empty">'+T('up_none')+'</div>';
  var ch=upTgt?upCh(v,IT[upTgt][1]):0;
  $('#arc').setAttribute('stroke-dasharray',ch+' '+(100-ch));$('#wc').textContent=upTgt?ch.toFixed(2)+'%':'—';
  $('#upInfo').innerHTML='<span>'+T('up_val')+': <b>'+money(v)+'</b></span><span>'+T('up_tgt')+': <b>'+(upTgt?money(IT[upTgt][1]):'—')+'</b></span><span>'+T('up_mult')+': <b>'+(upTgt&&v?'×'+(IT[upTgt][1]/v).toFixed(2):'—')+'</b></span>';
  $('#bUp').disabled=!upTgt;$('#bUp').textContent=T('up_go');var ua=$('#upAll');if(ua)ua.disabled=upBusy||busy||!S.inv.length;
}
function upAllIn(){if(upBusy||busy||!S.inv.length)return;upSel={};S.inv.forEach(function(it){upSel[it.id]=1});upTgt=null;renderUp();toast('Inventario completo seleccionado');}
function doUpgrade(){
  if(upBusy||busy||!upTgt)return;
  var v=upVal(),k=upTgt,e=IT[k],ch=upCh(v,e[1]);if(v<=0||e[1]<v*1.1)return;
  var roll=Math.random()*100,win=roll<ch,ne=$('#needle');
  S.inv=S.inv.filter(function(i){return !upSel[i.id]});upSel={};save();renderInv();
  upBusy=busy=true;$('#upRes').innerHTML='';$('#bUp').disabled=true;
  var dur=matchMedia('(prefers-reduced-motion:reduce)').matches?.01:5;
  ne.style.transition='none';ne.style.transform='rotate('+upRot%360+'deg)';void ne.offsetWidth;
  upRot=(Math.floor(upRot/360)+6)*360+roll*3.6;
  ne.style.transition='transform '+dur+'s cubic-bezier(.12,.6,.1,1)';ne.style.transform='rotate('+upRot+'deg)';
  SND.open();
  for(var i=0;i<30;i++)(function(i){setTimeout(function(){SND.tick(i/30)},dur*1000*(1-Math.pow(1-i/30,.5)))})(i);
  setTimeout(function(){
    upBusy=busy=false;var p=k.split('|'),h='';
    if(win){var it=build(k,e[2],{wi:2,fl:.15+Math.random()*.22,st:false,exact:1});S.inv.push(it);
      if(!S.hist.best||it.price>S.hist.best.price)S.hist.best={w:it.w,s:it.s,price:it.price};
      h='<div class="result one show" style="--rc:'+RAR[it.r].hex+'">'+im(it)+'<div><h3>'+T('up_win')+'</h3><p>'+esc(it.w)+' | '+esc(it.s)+' · '+money(it.price)+'</p></div></div>';fx(it.r)}
    else{h='<div class="result show bad" style="--rc:var(--bad)"><b>'+T('up_lose')+' · '+money(v)+'</b></div>';SND.lose()}
    $('#upRes').innerHTML=h;upTgt=null;save();renderStats();renderInv();renderBal();
  },dur*1000+200);
}

/* ---------- inspección 3D: capas apiladas con espesor, brillo que sigue la luz, sombra en el piso,
   zoom (rueda, pellizco o botones), vistas rápidas y teclado */
var inspAuto=true;
function inspect(id){
  var it=S.inv.filter(function(x){return x.id===id})[0];if(!it)return;
  var N=14,GAP=2,L='',i,wd=WEARS.map(function(w){return '<i style=\"flex:'+(w.b-w.a)+'\"></i>'}).join(''),rm=matchMedia('(prefers-reduced-motion:reduce)').matches;
  for(i=0;i<N;i++){
    var z=((i-(N-1)/2)*GAP).toFixed(1),br=i===N-1?1:i===0?.55:.14+(i/N)*.2;
    L+=im(it).replace('<img ','<img class=\"ly\" style=\"transform:translateZ('+z+'px);filter:brightness('+br.toFixed(2)+')\" ');
  }
  L+=im(it).replace('<img ','<img class=\"ly shine\" style=\"transform:translateZ('+(((N-1)/2)*GAP+.6)+'px)\" ');
  var sp='';if(it.r>=4)for(i=0;i<14;i++)sp+='<i class=\"sp\" style=\"left:'+(8+Math.random()*84).toFixed(0)+'%;top:'+(8+Math.random()*74).toFixed(0)+'%;animation-delay:'+(Math.random()*2.4).toFixed(2)+'s;--s:'+(.5+Math.random()*.9).toFixed(2)+'\"></i>';
  var d=$('#dlg');
  d.innerHTML='<button class=\"btn x\" data-close=\"1\">'+T('close')+'</button><h3>'+(it.st?'<span class=\"st\">StatTrak™</span> ':'')+esc(it.w)+' | '+esc(it.s)+'</h3><p style=\"color:var(--mu)\">'+rname(it.r)+' · '+wname(it.wi)+' · '+money(it.price)+'</p>'+
   '<div class=\"insp'+(it.r>=3?' rare':'')+'\" id=\"insp\" tabindex=\"0\" role=\"img\" aria-label=\"'+esc(it.w+' | '+it.s)+' · '+esc(T('insp_h'))+'\" style=\"--rc:'+RAR[it.r].hex+'\"><div class=\"aura\"></div>'+sp+'<div class=\"shd\" id=\"shd\"></div><div class=\"scene\" id=\"scene\"><div class=\"obj\" id=\"obj\">'+L+'</div></div></div>'+
   '<div class=\"itools\"><button class=\"btn\" data-iv=\"f\">'+T('insp_front')+'</button><button class=\"btn\" data-iv=\"s\">'+T('insp_side')+'</button><button class=\"btn\" data-iv=\"b\">'+T('insp_back')+'</button><button class=\"btn\" data-iv=\"zo\" aria-label=\"'+T('insp_zo')+'\">−</button><button class=\"btn\" data-iv=\"zi\" aria-label=\"'+T('insp_zi')+'\">+</button><button class=\"btn\" data-iv=\"r\">'+T('insp_reset')+'</button></div>'+
   '<p class=\"hint\">'+T('insp_h')+'</p><div class=\"fbar\">'+wd+'<b style=\"left:'+(it.fl*100)+'%\"></b></div><div class=\"rhead\"><span class=\"lbl\">'+T('insp_f')+' '+it.fl.toFixed(4)+'</span><label class=\"chk\"><input type=\"checkbox\" id=\"inspA\"'+(inspAuto?' checked':'')+'><span>'+T('insp_auto')+'</span></label></div>';
  if(d.showModal)d.showModal();else d.setAttribute('open','');
  var st=$('#insp'),ob=$('#obj'),sn=$('#scene'),sh=$('#shd'),shn=ob.querySelector('.shine'),A=$('#inspA');
  var ry=-25,rx=8,vy=rm?0:.6,vx=0,dr=0,px=0,py=0,sc=.8,scT=1,go=null,P={},pd=0,ps=1,t0=performance.now();
  var clamp=function(v,a,b){return Math.max(a,Math.min(b,v))};
  A.onchange=function(e){inspAuto=e.target.checked};
  function view(r,x,z){go={ry:r,rx:x};if(z)scT=z;vy=0;vx=0}
  d.querySelectorAll('[data-iv]').forEach(function(b){b.onclick=function(){
    var k=b.dataset.iv;
    if(k==='zi')scT=clamp(scT*1.25,.6,2.6);
    else if(k==='zo')scT=clamp(scT/1.25,.6,2.6);
    else if(k==='r'){view(-25,8,1)}
    else{inspAuto=false;A.checked=false;view(k==='f'?0:k==='s'?90:180,k==='f'?0:8)}
  }});
  function dist(){var k=Object.keys(P);return k.length<2?0:Math.hypot(P[k[0]].x-P[k[1]].x,P[k[0]].y-P[k[1]].y)}
  st.onpointerdown=function(e){P[e.pointerId]={x:e.clientX,y:e.clientY};st.setPointerCapture(e.pointerId);go=null;
    if(Object.keys(P).length===2){dr=0;pd=dist();ps=scT}else{dr=1;px=e.clientX;py=e.clientY}};
  st.onpointermove=function(e){
    if(!P[e.pointerId])return;P[e.pointerId]={x:e.clientX,y:e.clientY};
    if(Object.keys(P).length>=2){if(pd>0)scT=clamp(ps*dist()/pd,.6,2.6);return}
    if(!dr)return;vy=(e.clientX-px)*.45;vx=-(e.clientY-py)*.3;ry+=vy;rx=clamp(rx+vx,-70,70);px=e.clientX;py=e.clientY};
  st.onpointerup=st.onpointercancel=function(e){delete P[e.pointerId];dr=0;var k=Object.keys(P);if(k.length===1){dr=1;px=P[k[0]].x;py=P[k[0]].y}};
  st.addEventListener('wheel',function(e){e.preventDefault();scT=clamp(scT*(e.deltaY<0?1.1:.91),.6,2.6)},{passive:false});
  st.ondblclick=function(){if(scT>1.2)view(-25,8,1);else scT=1.8};
  st.onkeydown=function(e){var k=e.key,h=1;
    if(k==='ArrowLeft'){ry-=14;vy=0}else if(k==='ArrowRight'){ry+=14;vy=0}
    else if(k==='ArrowUp')rx=clamp(rx+9,-70,70);else if(k==='ArrowDown')rx=clamp(rx-9,-70,70);
    else if(k==='+'||k==='=')scT=clamp(scT*1.15,.6,2.6);else if(k==='-')scT=clamp(scT/1.15,.6,2.6);
    else if(k==='0')view(-25,8,1);else h=0;
    if(h)e.preventDefault()};
  (function f(now){
    if(!d.open||!ob.isConnected)return;
    var tm=(now||performance.now())-t0;
    if(go){var dy=((go.ry-ry+540)%360)-180;ry+=dy*.14;rx+=(go.rx-rx)*.14;if(Math.abs(dy)<.4&&Math.abs(go.rx-rx)<.4){ry+=dy;rx=go.rx;go=null}}
    else if(!dr){var tg=inspAuto&&!rm?.5:0;ry+=vy;vy+=(tg-vy)*.04;rx+=(8-rx)*.03+vx*.3;vx*=.9}
    sc+=(scT-sc)*.16;
    var fl=rm?0:Math.sin(tm/650)*4,c=Math.abs(Math.cos(ry*Math.PI/180));
    ob.style.transform='rotateX('+rx+'deg) rotateY('+ry+'deg)';
    sn.style.transform='translateY('+fl.toFixed(2)+'px) scale('+sc.toFixed(3)+')';
    sh.style.transform='translateY('+(sc>1?(sc-1)*70:0).toFixed(1)+'px) scale('+((.4+.6*c)*sc*(1-fl*.012)).toFixed(3)+',1)';
    sh.style.opacity=(.35+.4*c).toFixed(2);
    var a=ry*Math.PI/180;
    shn.style.setProperty('--p',(50+Math.sin(a)*75+rx*1.3).toFixed(1)+'%');
    st.style.setProperty('--lx',(50+Math.sin(a)*24).toFixed(1)+'%');st.style.setProperty('--ly',(40-rx*.4).toFixed(1)+'%');
    requestAnimationFrame(f)})();
}

/* ---------- blackjack: apuesta de skins; ganar paga en skins del mismo valor */
var bj={on:false,deck:[],p:[],d:[],stake:[],val:0,lock:false},bjSel={};
var BJR=['ace','2','3','4','5','6','7','8','9','10','jack','queen','king'],BJS=['clubs','diamonds','hearts','spades'];
function bjPts(h){var t=0,a=0;h.forEach(function(c){if(c.r==='ace'){a++;t+=11}else if(BJR.indexOf(c.r)>=9)t+=10;else t+=+c.r});while(t>21&&a){t-=10;a--}return t}
var bjLast={d:'',p:''};
function bjCard(c,hide,nw,flip){return '<img class="pc'+(nw?' nw':'')+(flip?' fl':'')+'" data-k="'+(hide?'back':c.r+'_of_'+c.s)+'" src="img/cards/'+(hide?'back':c.r+'_of_'+c.s)+'.png" alt="'+(hide?'':c.r+' '+c.s)+'" width="78" height="113"'+(nw&&c.dly?' style="animation-delay:'+c.dly+'s"':'')+'>'}
function bjDraw(h,seq){var c=bj.deck.pop();c.dly=(seq||0)*.2;h.push(c);SND.card(c.dly)}
function bump(el,v){if(bjLast[el.id]===v)return;bjLast[el.id]=v;el.classList.remove('bump');void el.offsetWidth;el.classList.add('bump')}
var VOICE=null;
function pickVoice(){if(!window.speechSynthesis)return;var l=S.set.lang==='en'?'en':'es',vs=speechSynthesis.getVoices().filter(function(v){return v.lang.toLowerCase().indexOf(l)===0});
  VOICE=vs.filter(function(v){return /google/i.test(v.name)})[0]||vs.filter(function(v){return /es-(AR|MX|US|419)|en-US/i.test(v.lang)})[0]||vs[0]||null}
if(window.speechSynthesis)speechSynthesis.onvoiceschanged=pickVoice;
var spkId=0,spkOn=false,tyOn=false,tyT,moodT,rmo=matchMedia('(prefers-reduced-motion:reduce)').matches;
function talk(){var v=$('#dv');if(!v)return;if(spkOn||tyOn)v.setAttribute('data-talk','1');else v.removeAttribute('data-talk')}
function speak(t){if(!S.set.vox||!window.speechSynthesis)return;try{pickVoice();speechSynthesis.cancel();var u=new SpeechSynthesisUtterance(t),id=++spkId;
  if(VOICE){u.voice=VOICE;u.lang=VOICE.lang}else u.lang=S.set.lang==='en'?'en-US':'es-AR';u.rate=isStoned()?.8:1.02;u.pitch=isStoned()?.75:.9;
  u.onstart=function(){if(id===spkId){spkOn=true;talk()}};u.onend=u.onerror=function(){if(id===spkId){spkOn=false;talk()}};
  speechSynthesis.speak(u)}catch(e){}}
/* estados de ánimo del crupier: cada frase dispara un gesto distinto */
var MOOD={pale:'faint',recover:'shrug',redok:'sway',tip:'happy',tipb:'happy',joint:'happy',stoned:'sway',calm:'shrug',go:'deal',hit:'deal',draw:'deal',stand:'think',win:'sulk',dbust:'shock',lose:'smug',bust:'smug',push:'shrug',bj:'shock',allin:'allin'};
function mood(m){var v=$('#dv');if(!v||rmo)return;clearTimeout(moodT);v.setAttribute('data-mood','idle');void v.offsetWidth;v.setAttribute('data-mood',m);
  moodT=setTimeout(function(){v.setAttribute('data-mood','idle')},m==='deal'?800:m==='faint'?6200:1500)}
function blinkLoop(){var v=$('#dv');if(v&&!rmo){v.classList.add('blink');setTimeout(function(){v.classList.remove('blink')},200)}setTimeout(blinkLoop,2200+Math.random()*3400)}
/* propina y porro: la plata sale del saldo; el porro pone al crupier "de la nube" un rato */
var JOINT=2,stT,stC,jtT,jts=0,jLim=5,faint=false,fT;
function isStoned(){var v=$('#dv');return !!v&&v.hasAttribute('data-stoned')}
function renderTip(){document.querySelectorAll('[data-tip]').forEach(function(x){x.disabled=S.bal<(x.dataset.tip==='porro'?JOINT:+x.dataset.tip)});
  var t=$('#tipT');if(t)t.textContent=S.hist.tips>0?T('tip_total')+': '+money(S.hist.tips):''}
function stone(){var v=$('#dv');if(!isStoned()){jts=0;jLim=4+Math.floor(Math.random()*3)}jts++;if(!isStoned())v.setAttribute('data-stoned','1');v.classList.add('jt');
  clearTimeout(jtT);jtT=setTimeout(function(){v.classList.remove('jt')},9000);
  clearTimeout(stT);stT=setTimeout(unstone,75000);
  clearInterval(stC);stC=setInterval(function(){if(!tyOn&&!spkOn&&!bj.lock&&!faint&&document.visibilityState==='visible')bjSay('stoned')},17000)}
function unstone(){var v=$('#dv');v.removeAttribute('data-stoned');v.classList.remove('jt','pale');jts=0;faint=false;clearTimeout(fT);clearInterval(stC);bjSay('calm')}
/* muchos porros (entre 4 y 6 por tanda): ojos rojísimos y 70 % de que le dé la pálida */
function overdo(){var v=$('#dv');v.setAttribute('data-stoned','2');if(Math.random()<.7)pale();else bjSay('redok')}
function pale(){var v=$('#dv');faint=true;jts=0;jLim=4+Math.floor(Math.random()*3);v.classList.add('pale');bjSay('pale');
  clearTimeout(fT);fT=setTimeout(function(){faint=false;v.classList.remove('pale');bjSay('recover')},6500)}
function tipDealer(k){
  var jt=k==='porro',a=jt?JOINT:+k;if(!(a>0))return;
  if(S.bal<a){toast(T('nofunds'));return}
  S.bal=r2(S.bal-a);S.hist.tips=r2((S.hist.tips||0)+a);save();renderBal();SND.coins(jt?2:a>=20?6:3);
  if(jt){stone();if(jts>=jLim)overdo();else bjSay('joint')}else bjSay(a>=20?'tipb':'tip');
}
function renderVox(){var b=$('#bVox');b.textContent=S.set.vox?'🗣️':'🤐';b.setAttribute('aria-pressed',!!S.set.vox);b.title=b.ariaLabel=T('vox')}
function bjSay(k,q){if(isStoned()&&/^(go|hit|stand|draw)$/.test(k)&&Math.random()<.3)k='stoned';var a=(BJL[S.set.lang]||BJL.es)[k]||BJL.es[k],t=pick(a),el=$('#bjSay');clearInterval(tyT);
  el.classList.remove('pop');void el.offsetWidth;
  if(q||rmo){tyOn=false;talk();el.textContent=t;if(!q)speak(t);return}
  el.innerHTML='<span class="sr">'+esc(t)+'</span><span aria-hidden="true" class="ty"></span>';el.classList.add('pop');
  var ty=el.lastChild,i=0;tyOn=true;talk();mood(MOOD[k]||'deal');speak(t);
  tyT=setInterval(function(){i++;ty.textContent=t.slice(0,i);if(i>=t.length){clearInterval(tyT);tyOn=false;talk()}},isStoned()?48:26)}
function bjSelVal(){return r2(S.inv.reduce(function(a,b){return bjSel[b.id]?a+b.price:a},0))}
function renderBjSel(){
  var ids={};S.inv.forEach(function(i){ids[i.id]=1});Object.keys(bjSel).forEach(function(k){if(!ids[k])delete bjSel[k]});
  $('#bjIn').innerHTML=S.inv.length?S.inv.slice().sort(function(a,b){return b.price-a.price}).slice(0,60).map(function(it){return '<button class="it" style="--rc:'+RAR[it.r].hex+'" data-bjsel="'+it.id+'" aria-pressed="'+(!!bjSel[it.id])+'"'+(bj.on?' disabled':'')+'>'+im(it,140,84)+'<b>'+esc(it.w)+'</b><span>'+esc(it.s)+'</span><span class="px">'+money(it.price)+'</span></button>'}).join(''):'<div class="empty">'+T('bj_empty')+'</div>';
  var nSel=Object.keys(bjSel).length;
  if(!bj.on)$('#bjStake').textContent=T('bj_stake')+': '+money(bjSelVal())+(nSel?' · '+nSel+' '+T('bj_items'):'');
  $('#bjDeal').disabled=bj.on||bj.lock||!bjSelVal();
  var ba=$('#bjAll');ba.disabled=bj.on||bj.lock||!S.inv.length;ba.classList.toggle('armed',allArm&&!ba.disabled);
  ba.textContent=allArm?T('bj_all2'):T('bj_all');$('#bjClr').disabled=bj.on||!nSel;
}
var allArm=false,allT;
function bjAllIn(){
  if(bj.on||bj.lock||busy||upBusy||!S.inv.length)return;
  if(!allArm){
    S.inv.forEach(function(i){bjSel[i.id]=1});allArm=true;
    clearTimeout(allT);allT=setTimeout(function(){allArm=false;renderBjSel()},4500);
    renderBjSel();bjSay('allin');return;
  }
  allArm=false;clearTimeout(allT);bjDeal();
}
function bjClear(){if(bj.on)return;bjSel={};allArm=false;clearTimeout(allT);renderBjSel()}
/* actualiza la mano sin re-dibujar: las cartas viejas quedan quietas, las nuevas vuelan y la oculta se voltea */
function syncHand(el,hand,hideIdx){
  var cur=el.children,i;
  if(cur.length>hand.length){el.innerHTML='';cur=el.children}
  for(i=0;i<cur.length;i++){
    var k=hideIdx===i?'back':hand[i].r+'_of_'+hand[i].s;
    if(cur[i].dataset.k!==k){cur[i].dataset.k=k;cur[i].src='img/cards/'+k+'.png';cur[i].alt=k==='back'?'':hand[i].r+' '+hand[i].s;cur[i].classList.remove('nw','fl');void cur[i].offsetWidth;cur[i].classList.add('fl')}
  }
  for(i=cur.length;i<hand.length;i++)el.insertAdjacentHTML('beforeend',bjCard(hand[i],hideIdx===i,true,false));
}
function renderBj(){
  syncHand($('#bjD'),bj.d,bj.on&&bj.d.length>1?1:-1);
  syncHand($('#bjP'),bj.p,-1);
  $('#bjDS').textContent=bj.d.length?(bj.on?bjPts(bj.d.slice(0,1)):bjPts(bj.d)):'';
  $('#bjPS').textContent=bj.p.length?bjPts(bj.p):'';
  bump($('#bjDS'),'d'+$('#bjDS').textContent);bump($('#bjPS'),'p'+$('#bjPS').textContent);
  $('#bjHit').disabled=$('#bjStand').disabled=!bj.on||bj.lock;
  $('#bjDeal').hidden=bj.on;$('#bjHit').hidden=$('#bjStand').hidden=!bj.on;
  if(bj.on)$('#bjStake').textContent=T('bj_stake')+': '+money(bj.val);
}
function bjDeal(){
  var v=bjSelVal();if(bj.on||busy||upBusy||!v)return;
  bj.stake=S.inv.filter(function(i){return bjSel[i.id]});S.inv=S.inv.filter(function(i){return !bjSel[i.id]});
  S.bjStake=bj.stake.slice();bjSel={};bj.val=v;save();
  var d=[];BJS.forEach(function(s){BJR.forEach(function(r){d.push({r:r,s:s})})});
  for(var i=d.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=d[i];d[i]=d[j];d[j]=t}
  bj.deck=d;bj.p=[];bj.d=[];bj.on=true;bj.lock=false;$('#bjRes').innerHTML='';
  $('#bjD').innerHTML=$('#bjP').innerHTML='';allArm=false;clearTimeout(allT);$('#bjt').classList.remove('fxw','fxl','fxp');
  bjDraw(bj.p,0);bjDraw(bj.d,1);bjDraw(bj.p,2);bjDraw(bj.d,3);
  bjSay('go');renderBj();renderInv();
  if(bjPts(bj.p)===21)setTimeout(function(){bjEnd(bjPts(bj.d)===21?'push':'bj')},700);
}
function bjHit(){if(!bj.on||bj.lock)return;bjDraw(bj.p);renderBj();var p=bjPts(bj.p);if(p>21)bjEnd('bust');else if(p===21)bjStand();else bjSay('hit')}
function bjStand(){
  if(!bj.on||bj.lock)return;bj.lock=true;bj.on=false;renderBj();bj.on=true;bjSay('stand');
  (function step(){
    if(bjPts(bj.d)<17){bjSay('draw');bjDraw(bj.d,1);bj.on=false;renderBj();bj.on=true;setTimeout(step,650)}
    else{var p=bjPts(bj.p),q=bjPts(bj.d);bjEnd(q>21?'dbust':p>q?'win':p<q?'lose':'push')}
  })();
}
function bjReward(v){
  var items=[],left=v,keys=Object.keys(IT);
  for(var n=0;n<6&&left>=.05;n++){
    var c=keys.filter(function(k){return IT[k][1]<=left&&IT[k][1]>=left*.35});if(!c.length)c=keys.filter(function(k){return IT[k][1]<=left});if(!c.length)break;
    var k=pick(c);left=r2(left-IT[k][1]);items.push(build(k,IT[k][2],{wi:2,fl:.15+Math.random()*.22,st:false,exact:1}));
  }
  return{items:items,left:left};
}
function renderBjStreak(){
  var hs=S.hist||(S.hist={}),now=hs.bjStreak||0,best=hs.bjBestStreak||0;
  var n=$('#bjStreakNow'),b=$('#bjStreakBest'),wrap=$('#bjStreak');
  if(n)n.textContent=now;if(b)b.textContent=best;
  if(wrap)wrap.classList.toggle('hot',now>=3);
}
function dealerQuirk(outcome){
  var v=$('#dv');if(!v)return;
  var quirks=['shuffle-show','lean','sass','celebrate'];
  v.classList.remove('shuffle-show','lean','sass','celebrate');
  var q=quirks[Math.floor(Math.random()*quirks.length)];
  if(outcome==='lose')q='sass';else if(outcome==='win'||outcome==='dbust'||outcome==='bj')q='celebrate';
  v.classList.add(q);setTimeout(function(){v.classList.remove(q)},1900);
}
function bjEnd(o){
  bj.on=false;bj.lock=false;
  var win=o==='win'||o==='dbust'||o==='bj',h='',msg={bj:'bj_bj',win:'bj_win',dbust:'bj_dbust',lose:'bj_lose',bust:'bj_bust',push:'bj_push'}[o];
  if(o==='push'||win)bj.stake.forEach(function(i){S.inv.push(i)});
  if(win){
    S.hist.bjStreak=(S.hist.bjStreak||0)+1;
    S.hist.bjWins=(S.hist.bjWins||0)+1;
    S.hist.bjBestStreak=Math.max(S.hist.bjBestStreak||0,S.hist.bjStreak);
    addXP(o==='bj'?180:120,'blackjack');
    dealerQuirk(o);
    var rw=bjReward(r2(bj.val*(o==='bj'?1.5:1)));rw.items.forEach(function(i){S.inv.push(i);if(!S.hist.best||i.price>S.hist.best.price)S.hist.best={w:i.w,s:i.s,price:i.price}});
    if(rw.left>0)applyProfit(rw.left);
    h='<div class="rhead"><b>'+T(msg)+' · '+T('bj_prize')+': '+money(r2(bj.val*(o==='bj'?1.5:1)))+(rw.left>0?' ('+money(rw.left)+' '+T('bj_left')+')':'')+'</b></div><div class="grid">'+rw.items.map(function(it){return card(it)}).join('')+'</div>';
    fx(Math.max(o==='bj'?3:0,rw.items.reduce(function(a,b){return Math.max(a,b.r)},0)));bjSay(o==='bj'?'bj':o==='dbust'?'dbust':'win');if(Math.random()<.38)setTimeout(function(){bjSay('taunt')},850);
  }else{
    if(o!=='push')S.hist.bjStreak=0;
    dealerQuirk(o);
    h='<div class="rhead"><b class="'+(o==='push'?'':'bad')+'">'+T(msg)+(o==='push'?'':' · '+money(bj.val))+'</b></div>';
    if(o==='push')SND.coin();else SND.lose();bjSay(o==='push'?'push':o==='bust'?'bust':'lose');if(o!=='push'&&Math.random()<.55)setTimeout(function(){bjSay('taunt')},850);
  }
  S.bjStake=null;bj.stake=[];bj.val=0;save();
  var tb=$('#bjt');tb.classList.remove('fxw','fxl','fxp');void tb.offsetWidth;tb.classList.add(win?'fxw':o==='push'?'fxp':'fxl');
  $('#bjRes').innerHTML=h;renderBj();renderBjStreak();renderBal();renderStats();renderInv();
}

/* ---------- contenido de la caja */
function viewCase(id){
  var c=CASES.filter(function(x){return x.id===id})[0];if(!c)return;
  if(c.special){
    var hs='<button class="btn x" data-close="1">'+T('close')+'</button><h3>'+esc(cname(c))+' · '+money(c.price)+'</h3><p class="d" style="color:var(--mu)">'+esc(cdesc(c))+'</p>';
    [1,2,3,4,5].forEach(function(r){
      var es=c.entries.filter(function(e){return e.r===r});if(!es.length)return;
      hs+='<div class="rr"><h4><i style="--c:'+RAR[r].hex+'"></i>'+rname(r)+' · '+c.od[r-1]+'%</h4><ul>'+es.map(function(e){return '<li>'+esc(e.label)+' · '+money(e.price)+' · '+(Math.round(e.pct*100)/100)+'%</li>'}).join('')+'</ul></div>';
    });
    var dg=$('#dlg');dg.innerHTML=hs;if(dg.showModal)dg.showModal();else dg.setAttribute('open','');return;
  }
  var h='<button class="btn x" data-close="1">'+T('close')+'</button><h3>'+esc(cname(c))+' · '+money(c.price)+'</h3><p class="d" style="color:var(--mu)">'+esc(cdesc(c))+'</p>';
  [1,2,3,4,5].forEach(function(r){
    if(!(c.od[r-1]>0))return;
    h+='<div class="rr"><h4><i style="--c:'+RAR[r].hex+'"></i>'+rname(r)+' · '+c.od[r-1]+'%</h4>';
    if(r<5)h+='<ul>'+c.pools[r].map(function(x){return '<li>'+esc(x.replace('|',' | '))+'</li>'}).join('')+'</ul>';
    else{
      var parts=[],ms={};
      c.r.forEach(function(k){var w=k.split('|')[0];ms[w]=(ms[w]||0)+1});
      Object.keys(ms).forEach(function(w){parts.push('<li>'+esc(w)+' · '+ms[w]+' '+T('finishes')+'</li>')});
      h+='<ul>'+parts.join('')+'</ul>';
    }
    h+='</div>';
  });
  var d=$('#dlg');d.innerHTML=h;
  if(d.showModal)d.showModal();else d.setAttribute('open','');
}

/* ---------- caja exclusiva de materias primas */
var MATERIALS=[
 {id:'gold',name:'Oro · 1 g',price:121.75,rar:5,img:'gold.png',chance:6},
 {id:'diamond',name:'Diamante · 1 ct',price:900,rar:5,img:'diamond.png',chance:1},
 {id:'ruby',name:'Rubí · 1 ct',price:700,rar:5,img:'ruby.png',chance:1.5},
 {id:'emerald',name:'Esmeralda · 1 ct',price:450,rar:5,img:'emerald.png',chance:2},
 {id:'sapphire',name:'Zafiro · 1 ct',price:350,rar:4,img:'sapphire.png',chance:2.5},
 {id:'platinum',name:'Platino · 10 g',price:320,rar:4,img:'platinum.png',chance:4},
 {id:'silver',name:'Plata · 100 g',price:148,rar:4,img:'silver.png',chance:12},
 {id:'oil',name:'Petróleo · 50 L',price:25.5,rar:3,img:'oil.png',chance:8},
 {id:'amethyst',name:'Amatista · 100 g',price:60,rar:3,img:'amethyst.png',chance:7},
 {id:'copper',name:'Cobre · 1 kg',price:12.4,rar:2,img:'copper.png',chance:15},
 {id:'titanium',name:'Titanio · 1 kg',price:18,rar:2,img:'titanium.png',chance:8},
 {id:'bronze',name:'Bronce · 1 kg',price:8,rar:1,img:'bronze.png',chance:10},
 {id:'iron',name:'Hierro · 10 kg',price:6,rar:1,img:'iron.png',chance:12},
 {id:'coal',name:'Carbón · 25 kg',price:4,rar:1,img:'coal.png',chance:10}
];
var MAT_TOTAL=MATERIALS.reduce(function(a,m){return a+m.chance},0);
function materialArt(it){return it.asset||null}
function renderMaterials(){
 var box=$('#materialPrices');if(!box)return;
 box.innerHTML='<p class="lbl" style="grid-column:1/-1">Valores simulados de referencia en USD; oro/plata/cobre/petróleo aproximados al 08-12-2026; Diamante, bronce, gemas, platino, titanio, hierro, carbón y amatista son valores de juego.</p>'+MATERIALS.map(function(m){return '<div class="material-price"><img src="img/materials/'+m.img+'" alt=""><span>'+m.name+'<b>'+money(m.price)+'</b></span></div>'}).join('');
 var ag=$('#agentGrid');if(ag){
  if(!Array.isArray(S.agents))S.agents=['agent-mercenario.png'];
  ag.innerHTML=AGENTS.map(function(a){var own=S.agents.indexOf(a.f)>=0;return '<button class="agent-card'+(own?'':' locked')+'" data-agent="'+a.f+'" aria-pressed="'+(S.agent===a.f)+'"'+(own?'':' disabled')+'><img src="img/agents/'+a.f+'" alt=""><b>'+(own?a.n:'🔒 '+a.n)+'</b></button>'}).join('');
 }
}
var EXCLUSIVE_SKINS=['AWP|Medusa','AUG|Akihabara Accept','AWP|The Prince','M4A1-S|Knight','Negev|Mjölnir'];
var AGENTS=[
 {f:'agent-mercenario.png',n:'Mercenario',r:1,price:8,w:30},
 {f:'agent-urban.png',n:'Urbano',r:1,price:10,w:30},
 {f:'agent-ghost.png',n:'Fantasma',r:2,price:35,w:24},
 {f:'agent-viper.png',n:'Viper',r:3,price:120,w:10},
 {f:'agent-elite.png',n:'Élite',r:4,price:420,w:5},
 {f:'agent-royal.png',n:'Royal',r:5,price:1500,w:1}
];
/* Cajas especiales: entran a la misma lista y usan la misma ruleta que las demás.
   Cada entrada: peso, rareza, etiqueta, precio y función que arma el ítem. */
function mkSpecial(o){
  var tot=o.entries.reduce(function(a,e){return a+e.w},0),od=[0,0,0,0,0];
  o.entries.forEach(function(e){e.pct=e.w/tot*100;od[e.r-1]+=e.pct});
  od=od.map(function(v){return Math.round(v*100)/100});
  var c={id:o.id,name:o.name,en:o.en||o.name,desc:o.desc,den:o.den||o.desc,price:o.price,tag:'esp',local:o.local,special:true,od:od,entries:o.entries,r:[],pools:{}};
  c.roll=function(){var x=Math.random()*tot,acc=0,e=o.entries[o.entries.length-1];for(var i=0;i<o.entries.length;i++){acc+=o.entries[i].w;if(x<acc){e=o.entries[i];break}}return e.make()};
  return c;
}
function matEntry(m){return{w:m.chance*.98,r:m.rar,label:m.name,price:m.price,make:function(){return{id:S.uid++,w:m.name,s:'Exclusivos',r:m.rar,wi:0,fl:0,st:false,price:m.price,t:Date.now(),asset:'img/materials/'+m.img,material:m.id}}}}
function skinEntry(k){var e=IT[k];return{w:2/EXCLUSIVE_SKINS.length,r:4,label:k.replace('|',' | '),price:e[1],make:function(){return build(k,4)}}}
function agentEntry(a){return{w:a.w,r:a.r,label:'Agente '+a.n,price:a.price,make:function(){return{id:S.uid++,w:a.n,s:'Agentes',r:a.r,wi:0,fl:0,st:false,price:a.price,t:Date.now(),asset:'img/agents/'+a.f,agent:a.f}}}}
CASES.unshift(
 mkSpecial({id:'agentes',name:'Caja de Agentes',en:'Agents Case',price:75,local:'img/cases/agentes.png',
   desc:'6 agentes: del Mercenario común al Royal dorado. Cada agente que sale se desbloquea para elegirlo abajo.',den:'6 agents, from the common Mercenary to the golden Royal. Every agent you drop unlocks below.',
   entries:AGENTS.map(agentEntry)}),
 mkSpecial({id:'exclusivos',name:'Caja Exclusivos',en:'Exclusive Case',price:25,local:'img/cases/exclusivos.png',
   desc:'Materias primas y gemas: carbón, hierro, metales, petróleo, rubíes y diamantes. 2% de chance de skin encubierta.',den:'Raw materials and gems, plus a 2% chance of a Covert skin.',
   entries:MATERIALS.map(matEntry).concat(EXCLUSIVE_SKINS.map(skinEntry))})
);
function selectCase(id){
  if(busy)return;S.set.cid=id;S.set.tag='all';save();renderChips();renderCases();renderOdds();renderBal();resetStrip();$('#result').className='result';
  var r=$('#reel');if(r&&r.scrollIntoView)r.scrollIntoView({behavior:'smooth',block:'center'});
}

/* ---------- eventos */
document.addEventListener('click',function(e){
  var t=e.target.closest('button');
  if(e.target.id==='dlg'){$('#dlg').close();return}
  if(!t)return;
  var d=t.dataset;
  if(d.agent){S.agent=d.agent;save();renderMaterials()}
  else if(t.id==='bLoan')requestCredit()
  else if(t.id==='bPayDebt')payDebt()
  else if(t.id==='bExclusive')selectCase('exclusivos')
  else if(t.id==='bAgentCase')selectCase('agentes')
  else if(d.id&&!busy){S.set.cid=d.id;save();renderCases();renderOdds();renderBal();resetStrip();$('#result').className='result'}
  else if(d.view)viewCase(d.view);
  else if(d.close)$('#dlg').close();
  else if(t.id==='bOpen')openCase();
  else if(t.id==='caseAll')caseAllIn();
  else if(t.id==='upAll')upAllIn();
  else if(d.sell)sell(+d.sell);
  else if(d.sellopen){sellMany(lastDrop);$('#result').className='result'}
  else if(d.qty){S.set.qty=+d.qty;save();renderQty();renderBal()}
  else if(d.tag){S.set.tag=d.tag;save();renderChips();renderCases()}
  else if(d.add){topUp(+d.add)}
  else if(t.id==='bSet'){var v=parseFloat($('#setamt').value);if(isFinite(v)&&v>=0){if(v>S.bal)topUp(v-S.bal);else{S.bal=r2(v);save();renderBal()}}}
  else if(t.id==='bSellAll'){sellMany(S.inv.map(function(x){return x.id}))}
  else if(t.id==='bMore'){shown+=PAGE;renderInv()}
  else if(d.ac){S.set.ac=d.ac;document.documentElement.dataset.ac=d.ac;save();renderSw()}
  else if(d.bjsel){if(!bj.on){allArm=false;if(bjSel[d.bjsel])delete bjSel[d.bjsel];else bjSel[d.bjsel]=1;renderBjSel()}}
  else if(d.tip)tipDealer(d.tip)
  else if(t.id==='bjAll')bjAllIn()
  else if(t.id==='bjClr')bjClear()
  else if(t.id==='bVox'){S.set.vox=!S.set.vox;save();renderVox();if(S.set.vox)speak(pick(BJL[S.set.lang].go));else if(window.speechSynthesis)speechSynthesis.cancel()}
  else if(t.id==='bjDeal')bjDeal()
  else if(t.id==='bjHit')bjHit()
  else if(t.id==='bjStand')bjStand()
  else if(d.insp)inspect(+d.insp)
  else if(d.upsel)toggleUp(+d.upsel)
  else if(d.uptgt){upTgt=d.uptgt;renderUp()}
  else if(t.id==='bUp')doUpgrade()
  else if(t.id==='bSnd'){S.set.snd=!S.set.snd;save();renderSnd();SND.coin()}
  else if(t.id==='bMode'){S.set.mode=S.set.mode==='dark'?'light':'dark';document.documentElement.dataset.mode=S.set.mode;save()}
  else if(t.id==='bLang'){S.set.lang=S.set.lang==='es'?'en':'es';save();renderAll();renderVox();bjSay('go',1)}
  else if(t.id==='bReset'){
    if(!resetArm){resetArm=true;$('#bReset').textContent=T('reset2');setTimeout(function(){resetArm=false;$('#bReset').textContent=T('reset')},4000)}
    else{var set=S.set;S=DEF();S.set=set;resetArm=false;save();shown=PAGE;$('#result').className='result';resetStrip();renderAll()}
  }
});
$('#setamt').addEventListener('keydown',function(e){if(e.key==='Enter')$('#bSet').click()});
$('#fast').addEventListener('change',function(e){S.set.fast=e.target.checked;save()});
$('#sort').addEventListener('change',function(e){S.set.sort=e.target.value;save();renderInv()});
$('#q').addEventListener('input',function(){shown=PAGE;renderInv()});
$('#upQ').addEventListener('input',renderUp);

if(S.bjStake&&S.bjStake.length){S.bjStake.forEach(function(i){S.inv.push(i)});S.bjStake=null;save()}
renderAll();resetStrip();bjSay('go',1);renderVox();setTimeout(blinkLoop,2500);
/* ---------- créditos de imágenes de skins sin foto + reloj del banco */
function renderCredits(){
  var box=$('#imgCredits');if(!box)return;
  box.innerHTML=Object.keys(LOCALART).map(function(k){var n=k.replace('|',' | ');
    return '<li><img src="img/skins/'+LOCALART[k]+'.png" alt="" width="64" height="36" loading="lazy"><span>'+esc(n)+'</span><a href="https://steamcommunity.com/market/search?q='+encodeURIComponent(k.replace('|',' '))+'" target="_blank" rel="noopener">Ver skin original</a></li>'}).join('');
}
ensureBank();renderCredits();renderBank();
setInterval(function(){if(document.visibilityState==='visible')renderBank()},15000);
})();

try{renderBjStreak()}catch(e){}
