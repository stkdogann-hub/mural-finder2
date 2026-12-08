/* LIVING STUDIO — ana motor
   Bölümler: 1 yardımcılar · 2 veri · 3 ekran · 4 paneller · 5 sürükle-bırak · 6 koridor ağı
             7 motor ve karakterler · 8 davranışlar · 9 komedi yönetmeni · 10 olay sistemi · 11 modlar
   Kural: Bu ekran mevcut defter verisini yalnızca OKUR. Komedi efektleri gerçek veriye dokunmaz.
*/
(function(){
"use strict";

/* ───────── 1. yardımcılar ───────── */
const $ = (s,r=document)=>r.querySelector(s);
const h = (tag,cls,html)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e};
const esc = s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const rnd = (a,b)=>a+Math.random()*(b-a);
const pick = a=>a[Math.floor(Math.random()*a.length)];
const DAY = 864e5;
const today0 = ()=>{const d=new Date();d.setHours(0,0,0,0);return d};
const addDays = n=>new Date(today0().getTime()+n*DAY);
const daysUntil = d=>d?Math.round((new Date(d).setHours(0,0,0,0)-today0())/DAY):null;
const fmtDay = d=>new Intl.DateTimeFormat("tr-TR",{day:"numeric",month:"short"}).format(d);
const money = n=>"$"+Number(n||0).toLocaleString("tr-TR");
const hash = s=>{let x=0;for(const c of String(s))x=(x*31+c.charCodeAt(0))|0;return Math.abs(x)};
const relDay = n=>n===null?"sürekli açık":n===0?"bugün":n===1?"yarın":n===-1?"dün":n>0?`${n} gün`:`${-n} gün önce`;

const LS="livingStudio.v2";
const cfg = Object.assign({src:"defter",sort:"elle",order:{},night:"oto",priv:false,freq:1,log:[],caught:0},(()=>{try{return JSON.parse(localStorage.getItem(LS))||{}}catch(e){return{}}})());
const saveCfg = ()=>{try{localStorage.setItem(LS,JSON.stringify(cfg))}catch(e){}};

/* ───────── 2. veri ───────── */
const DEMO = window.STUDIO_DEMO;
const FIRSAT = Array.isArray(window.MURAL_DATA)?window.MURAL_DATA:[];
const DURUM = {
  aktif:   {ad:"Aktif",            ic:"▶"},
  acil:    {ad:"Acil",             ic:"⚠"},
  tamam:   {ad:"Tamamlandı",       ic:"✓"},
  tasarim: {ad:"Tasarım/Araştırma",ic:"✎"},
  bekliyor:{ad:"Onay/Ödeme bekliyor",ic:"◷"},
  askida:  {ad:"Askıda",           ic:"❚❚"}
};
const DEFTER_DURUM = {yeni:"Yeni",incele:"İnceliyorum",basvur:"Başvuracağım",tamam:"Başvuruldu",gec:"Geçtim"};
let userState = {}, userCustom = [];      // defterdeki durumlar ve senin eklediklerin (salt okunur)
const sync = {mode:"yok", at:null, ok:true};

function readLocal(){
  try{const s=JSON.parse(localStorage.getItem("muralFinder.v1")||"null");if(s&&s.state){userState=s.state;userCustom=Array.isArray(s.custom)?s.custom:[];sync.mode="bu tarayıcı";sync.at=new Date()}}catch(e){}
}
async function readCloud(){
  let k="";try{k=localStorage.getItem("muralDefterim.anahtar")||""}catch(e){}
  if(!k||location.protocol==="file:")return;
  try{
    const r=await fetch("/api/sync",{headers:{"x-mural-anahtar":k},cache:"no-store"});  // yalnızca GET
    if(!r.ok)throw 0;
    const j=await r.json();
    if(j&&j.data&&j.data.state){userState=j.data.state;userCustom=Array.isArray(j.data.custom)?j.data.custom:[];sync.mode="bulut";sync.at=new Date();sync.ok=true}
  }catch(e){sync.ok=false}
}
// DEMO projeleri
function demoCards(){
  return DEMO.projeler.map(p=>{const d=addDays(p.tarih.gun);return{
    id:p.id, demo:true, ad:p.ad, yer:p.yer, durum:p.durum, ilerleme:p.ilerleme,
    tarihAd:p.tarih.ad, tarih:d, gun:p.tarih.gun, acil:p.acil||null, sonraki:p.acil||p.gorevler[0]||null, raw:p}});
}
// Gerçek: defterdeki fırsatlar + kullanıcının durumu
function defterCards(){
  const st=id=>(userState[id]&&userState[id].status)||"yeni";
  const ALL=userCustom.map(o=>Object.assign({},o,{custom:true})).concat(FIRSAT);
  const live=ALL.filter(o=>{const n=daysUntil(o.deadline);return st(o.id)!=="gec"&&(n===null||n>=0||st(o.id)==="tamam")});
  const tracked=live.filter(o=>o.custom||["incele","basvur","tamam"].includes(st(o.id)));
  const rest=live.filter(o=>!tracked.includes(o)&&o.fl==="evet").sort((a,b)=>(daysUntil(a.deadline)??999)-(daysUntil(b.deadline)??999));
  return tracked.concat(rest).slice(0,10).map(o=>{
    const s=st(o.id), n=daysUntil(o.deadline);
    let durum = s==="tamam"?"tamam":s==="incele"?"tasarim":(n!==null&&n<=7)?"acil":"aktif";
    return{id:o.id, demo:false, ad:o.title, yer:[o.city,o.state].filter(Boolean).join(", "), durum,
      ilerleme:{yeni:0,incele:30,basvur:60,tamam:100}[s]??0, durumMetni:DEFTER_DURUM[s],
      tarihAd:o.soon||"Son başvuru", tarih:o.deadline?new Date(o.deadline):null, gun:n,
      acil:(n!==null&&n<=3&&s!=="tamam")?"Son başvuru çok yakın":null, sonraki:o.budgetText||null, raw:o, kendi:!!o.custom};
  });
}
const W8 = {acil:0,bekliyor:1,aktif:2,tasarim:3,tamam:5,askida:6};
function autoScore(c){const mine=c.kendi||(c.durumMetni&&c.durumMetni!=="Yeni");return (mine?-200:0)+W8[c.durum]*40+Math.min(c.gun??60,60)-(c.acil?30:0)}
let cards=[];
function buildCards(){
  const list = cfg.src==="defter"?defterCards():demoCards();
  if(cfg.sort==="oto") list.sort((a,b)=>autoScore(a)-autoScore(b));
  else{
    const ord=cfg.order[cfg.src]||[];
    list.sort((a,b)=>{const ia=ord.indexOf(a.id),ib=ord.indexOf(b.id);
      if(ia<0&&ib<0)return autoScore(a)-autoScore(b);if(ia<0)return 1;if(ib<0)return -1;return ia-ib});
  }
  cards=list.slice(0,10);
}

/* ───────── 3. ekran ───────── */
const trailL=$("#trail"), board=$("#board"), stage=$("#stage"), charsL=$("#chars"), fxL=$("#fx"), tray=$("#tray");
// el çizimi durum ikonları: tik kutusu, ilerleme halkası, boş kutu, duraklat
function statusIcon(c){
  const INK='stroke="#231d18" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"';
  if(c.durum==="tamam"||c.ilerleme>=100)return `<svg viewBox="0 0 40 40"><path d="M7,9 L31,8 L32,32 L8,33 Z" ${INK}/><path d="M11,20 L18,28 L36,4" fill="none" stroke="#2e9a3e" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  if(c.durum==="askida")return `<svg viewBox="0 0 40 40"><path d="M14,9 v22 M26,9 v22" ${INK}/></svg>`;
  if(!c.ilerleme)return `<svg viewBox="0 0 40 40"><path d="M8,8 L32,9 L31,32 L9,31 Z" ${INK}/></svg>`;
  const r=13,L=2*Math.PI*r,p=c.ilerleme/100;
  return `<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="${r}" stroke="rgba(35,29,24,.18)" stroke-width="4" fill="none"/><circle cx="20" cy="20" r="${r}" stroke="var(--a)" stroke-width="4" fill="none" stroke-linecap="round" stroke-dasharray="${(L*p).toFixed(1)} ${L.toFixed(1)}" transform="rotate(-90 20 20)"/></svg>`;
}
// post-it'te kısa ad: "—", "(", ":" sonrası atılır, en fazla 3 kelime
function kisaAd(t){let x=String(t||"").split(/\s[—–-]\s|\(|:/)[0].trim();const w=x.split(/\s+/);return w.length>3?w.slice(0,3).join(" "):x}
// kartta büyük fiyat: en yüksek bütçe; yoksa bütçe metninin ilk tutarı
function fiyat(c){
  const r=c.raw||{};
  if(c.demo)return r.butce?money(r.butce):"";
  if(+r.budgetMax>0)return "$"+Math.round(r.budgetMax).toLocaleString("tr-TR");
  const m=String(r.budgetText||"").match(/\$\s?[\d.,]+\s?(bin|milyon|k|K|M)?/);
  return m?m[0].replace(/\s+/g,""):"";
}
function tamAd(s){return String(s||"").split(" — ")[0].replace(/\s*\([^)]*\)\s*/g," ").replace(/\s+/g," ").trim()}
function renderBoard(){
  buildCards();
  board.innerHTML="";
  cards.forEach((c,i)=>{
    const el=h("article","card");el.dataset.id=c.id;
    el.style.setProperty("--c",`var(--pi-${c.durum})`);el.style.setProperty("--a",`var(--ac-${c.durum})`);
    el.style.setProperty("--rot",((hash(c.id)%31)/10-1.5).toFixed(2)+"deg");
    if(window.R3D)el.style.setProperty("--pimg",`url("${R3D.notePath(c.id,c.durum)}")`);
    const D=DURUM[c.durum];
    el.innerHTML=`<i class="pin"></i><i class="patchp"></i>
      <h3 title="${esc(c.ad)} · ${esc(c.yer)}" data-tam="${esc(tamAd(c.ad))}"><span class="n">${i+1}.</span> <span class="ad">${esc(window.R3D&&R3D.fix?tamAd(c.ad):kisaAd(c.ad))}</span></h3>
      <div class="loc">📍 ${esc(c.yer)}</div>
      <div class="stat" title="${esc(c.durumMetni||D.ad)}">${statusIcon(c)}</div>
      ${fiyat(c)?`<div class="price money" title="${esc(c.demo?money(c.raw.butce):c.raw.budgetText||"")}">${esc(fiyat(c))}</div>`:""}
      <div class="when">${esc(c.tarihAd)}${c.tarih?` · <b>${relDay(c.gun)}</b>`:""}</div>
      ${c.acil?`<span class="urg" title="${esc(c.acil)}">!</span>`:""}
      <span class="tag">${c.demo?"DEMO":c.kendi?"BENİM":""}</span>`;
    el.setAttribute("aria-label",`${i+1}. ${c.ad}, ${D.ad}`);
    attachDrag(el,c);
    board.appendChild(el);
  });
  if(window.R3D&&R3D.afterBoard)R3D.afterBoard(board);
  $("#bSrc").textContent="Kartlar: "+(cfg.src==="defter"?"Defterim (gerçek)":"DEMO örnekler");
  $("#bSort").textContent="Sıra: "+(cfg.sort==="oto"?"Otomatik":"Elle");
  requestAnimationFrame(()=>layout());
}

function renderTop(){
  const n=new Date();
  $("#tClock").textContent=n.toLocaleTimeString("tr-TR",{hour:"2-digit",minute:"2-digit"});
  $("#tDate").textContent=new Intl.DateTimeFormat("tr-TR",{day:"numeric",month:"long",year:"numeric"}).format(n);
  $("#tDay").textContent=new Intl.DateTimeFormat("tr-TR",{weekday:"long"}).format(n);
}
function renderStatus(){
  if(weather){$("#tWeather").textContent=`${weather.ic} ${weather.t}°`;$("#tWeatherS").textContent=`${weather.yer} · ${weather.ad}`}
  else{$("#tWeather").textContent="—";$("#tWeatherS").textContent="hava durumu yükleniyor"}
  const tr=Object.values(userState).filter(v=>["incele","basvur","tamam"].includes(v.status)).length+userCustom.length;
  const ap=Object.values(userState).filter(v=>v.status==="tamam").length;
  $("#tDone").textContent=`${tr} · ${ap}`;
  const night=isNight();
  const st=boss&&boss.offstage?(night?"Gece vardiyası":"Müdür toplantıda"):night?"Gece vardiyası":"Stüdyo çalışıyor";
  $("#tStatus").innerHTML=`<span class="dot"${!sync.ok?' style="background:var(--bad)"':""}></span>${st}`;
  $("#tStatusS").textContent=(navigator.onLine===false?"çevrimdışı · ":"")+(sync.at?`veri ${sync.at.toLocaleTimeString("tr-TR",{hour:"2-digit",minute:"2-digit"})} (${sync.mode})`:"6 çalışan");
}

function renderTray(){
  const st=id=>(userState[id]&&userState[id].status)||"yeni";
  const ALL=userCustom.map(o=>Object.assign({},o,{custom:true})).concat(FIRSAT);
  const dn=o=>daysUntil(o.deadline);
  const open=o=>{const n=dn(o);return st(o.id)!=="gec"&&(n===null||n>=0)};
  const byDl=(a,b)=>(dn(a)??999)-(dn(b)??999);
  const mine=ALL.filter(o=>(o.custom||["incele","basvur","tamam"].includes(st(o.id)))&&(open(o)||st(o.id)==="tamam")).sort(byDl);
  const icon=(k)=>k==="ok"?'<span class="ic ok">✓</span>':k==="wait"?'<span class="ic wait">◷</span>':'<span class="ic bad">!</span>';
  const li=(ic,t,em,id)=>`<li${id?` data-opp="${esc(id)}" style="cursor:pointer"`:""}>${ic}<span>${esc(t)}</span>${em!=null&&em!==""?`<em>${esc(em)}</em>`:""}</li>`;
  const empty=t=>`<li><span style="color:var(--muted);white-space:normal">${esc(t)}</span></li>`;
  // 1 işler: defterdeki durumlarından
  const jobs=mine.map(o=>{const s=st(o.id),n=dn(o);
    if(s==="tamam")return[2,li(icon("ok"),"Başvuruldu: "+o.title,null,o.id)];
    const v=s==="basvur"?"Başvuruyu gönder: ":s==="incele"?"İncele: ":"Takip et: ";
    return[n!==null&&n<=3?0:1,li(icon(n!==null&&n<=3?"bad":"wait"),v+o.title,n===null?"açık":relDay(n),o.id)]}).sort((a,b)=>a[0]-b[0]).slice(0,4).map(x=>x[1]).join("");
  // 2 yaklaşan son tarihler: takip ettiklerin + Florida'dan başvurulabilenler
  const soon=ALL.filter(o=>open(o)&&o.deadline&&(o.fl==="evet"||o.custom||st(o.id)!=="yeni")).sort(byDl).slice(0,4)
    .map(o=>li(icon(dn(o)<=7?"bad":"wait"),o.title,relDay(dn(o)),o.id)).join("");
  // 3 bütçeler: takip ettiklerin
  const bud=mine.filter(o=>o.budgetText).slice(0,3).map(o=>li('<span class="ic">$</span>',o.title,o.budgetText.replace(/\s*·.*$/,""),o.id)).join("");
  const sum=mine.reduce((t,o)=>t+(+o.budgetMax||0),0);
  // 4 yeni fırsatlar
  const opp=newOpps().slice(0,4).map(o=>li(o.evt?'<span class="ic ok">★</span>':'<span class="ic ok">+</span>',o.title,o.deadline?relDay(daysUntil(o.deadline)):"açık",o.id)).join("");
  // 5 tarama ve olaylar
  const wk=FIRSAT.filter(o=>o.added&&daysUntil(o.added)>=-7).length;
  const log=cfg.log.slice(-2).reverse().map(e=>li(icon(e.sonuc==="ok"?"ok":e.sonuc==="wait"?"wait":"bad"),e.ne,new Date(e.t).toLocaleTimeString("tr-TR",{hour:"2-digit",minute:"2-digit"}))).join("");
  const scan=li(icon("ok"),`Haftalık tarama: ${wk} yeni çağrı`,window.MURAL_UPDATED?fmtDay(new Date(window.MURAL_UPDATED)):"")
    +li(icon(sync.mode==="yok"?"wait":sync.ok?"ok":"bad"),sync.mode==="yok"?"Defter kaydı bu cihazda yok":"Defter eşitlendi ("+sync.mode+")",sync.at?sync.at.toLocaleTimeString("tr-TR",{hour:"2-digit",minute:"2-digit"}):"")
    +li(icon("wait"),"Takvim, Gmail, Drive: sırada","");
  tray.innerHTML=`
  <div class="panel" data-p="gorev"><h4>Bugünkü işler</h4><ul>${jobs||empty("Defterde bir çağrıyı 'İnceliyorum' yapınca burada görünür")}</ul></div>
  <div class="panel" data-p="toplanti"><h4>Yaklaşan son tarihler</h4><ul>${soon||empty("Yakın tarih yok")}</ul></div>
  <div class="panel" data-p="odeme"><h4>Takibimdeki bütçeler</h4><ul>${bud||empty("Takip ettiğin çağrı yok")}${sum?`<li><span><b>Toplam en fazla</b></span><em class="money">${money(sum)}</em></li>`:""}</ul></div>
  <div class="panel" data-p="firsat"><h4>Yeni bulunan fırsatlar</h4><ul>${opp||empty("Bu hafta yeni fırsat yok")}</ul></div>
  <div class="panel" data-p="ai"><h4>Tarama ve olaylar</h4><ul>${log}${scan}</ul></div>`;
  tray.querySelectorAll("[data-opp]").forEach(e=>e.onclick=()=>{const id=e.dataset.opp;const o=ALL.find(x=>x.id===id)||extraOpps.find(x=>x.id===id);if(o)openOpp(o)});
}
let extraOpps=[]; // olaylarla gelen (opportunity.found)
function newOpps(){
  const live=FIRSAT.filter(o=>{const n=daysUntil(o.deadline);return n===null||n>=0});
  return extraOpps.concat(live.filter(o=>o.added).sort((a,b)=>b.added.localeCompare(a.added)));
}

/* hava durumu: Open-Meteo (anahtar gerekmez). Konum izni verilirse orası, yoksa Florida. */
let weather=null;
const WMO=c=>c===0?["☀️","açık"]:c<=2?["🌤️","az bulutlu"]:c===3?["☁️","kapalı"]:c<=48?["🌫️","sisli"]:c<=67?["🌧️","yağmurlu"]:c<=77?["🌨️","karlı"]:c<=82?["🌦️","sağanak"]:["⛈️","fırtına"];
async function loadWeather(){
  const pos=cfg.pos||{lat:28.54,lon:-81.38,yer:"Florida"};
  try{
    const r=await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${pos.lat}&longitude=${pos.lon}&current=temperature_2m,weather_code&timezone=auto`);
    const j=await r.json();const [ic,ad]=WMO(j.current.weather_code);
    weather={t:Math.round(j.current.temperature_2m),ic,ad,yer:pos.yer};renderStatus();
  }catch(e){}
}
function askLocation(){
  if(cfg.pos||!navigator.geolocation)return;
  navigator.geolocation.getCurrentPosition(p=>{cfg.pos={lat:+p.coords.latitude.toFixed(2),lon:+p.coords.longitude.toFixed(2),yer:"Burası"};saveCfg();loadWeather()},()=>{},{timeout:8000});
}

/* ───────── 4. paneller ───────── */
function closePops(){document.querySelectorAll(".pop").forEach(p=>p.remove())}
function popAt(x,y,html){
  closePops();
  const p=h("div","pop",html+'<button class="x" aria-label="Kapat">×</button>');
  stage.appendChild(p);
  const W=stage.clientWidth,H=stage.clientHeight,pw=p.offsetWidth,ph=p.offsetHeight;
  let left=x+20, top=y-ph-10;
  if(left+pw>W-8)left=x-pw-20; if(left<8)left=8; if(top<8)top=Math.min(y+20,H-ph-8); if(top<0)top=0;
  p.style.left=left+"px";p.style.top=top+"px";
  p.querySelector(".x").onclick=closePops;
  return p;
}
document.addEventListener("pointerdown",e=>{if(!e.target.closest(".pop,.ch,.tb"))closePops()});
function sheet(html){
  const s=h("div","sheet",`<div class="in">${html}<button class="x" aria-label="Kapat">×</button></div>`);
  s.onclick=e=>{if(e.target===s||e.target.closest(".x"))s.remove()};
  document.body.appendChild(s);return s;
}
function openCard(c){
  const D=DURUM[c.durum], r=c.raw, i=cards.indexOf(c);
  let body;
  if(c.demo){
    body=`<dl class="kv"><dt>Durum</dt><dd>${D.ic} ${D.ad}</dd><dt>Konum</dt><dd>${esc(c.yer)}</dd><dt>Müşteri</dt><dd>${esc(r.musteri)}</dd>
      <dt>${esc(c.tarihAd)}</dt><dd>${fmtDay(c.tarih)} (${relDay(c.gun)})</dd><dt>İlerleme</dt><dd>%${c.ilerleme}</dd>
      <dt>Bütçe</dt><dd class="money">${money(r.butce)} · ödenen ${money(r.odenen)}</dd></dl>
      ${c.acil?`<p><span class="ic bad">!</span> ${esc(c.acil)}</p>`:""}
      ${r.gorevler.length?`<h4>Görevler</h4><ul>${r.gorevler.map(g=>`<li>${esc(g)}</li>`).join("")}</ul>`:""}
      <p class="note">Bu bir <b>DEMO</b> projedir. Gerçek proje kayıtları Faz 5'te bağlanacak.</p>`;
  }else{
    body=`<dl class="kv"><dt>Defterdeki durum</dt><dd>${esc(c.durumMetni)}</dd><dt>Kurum</dt><dd>${esc(r.org)}</dd><dt>Konum</dt><dd>${esc(c.yer)}</dd>
      <dt>Son başvuru</dt><dd>${c.tarih?fmtDay(c.tarih)+" ("+relDay(c.gun)+")":"sürekli açık"}</dd><dt>Bütçe</dt><dd class="money">${esc(r.budgetText||"—")}</dd>
      <dt>Florida'dan</dt><dd>${{evet:"başvurulabilir",hayir:"başvurulamaz",dogrula:"doğrula"}[r.fl]||"—"}</dd></dl>
      <p>${esc(r.desc||"")}</p>${r.url?`<a class="btn" href="${esc(r.url)}" target="_blank" rel="noopener">Başvuru sayfası ↗</a> `:""}<a class="btn" href="../" style="background:#fff;color:var(--ink);box-shadow:inset 0 0 0 1px var(--line)">Defterde düzenle</a>`;
  }
  const s=sheet(`<span class="badge" style="--a:var(--ac-${c.durum});background:var(--pi-${c.durum})">${i+1}. öncelik · ${D.ic} ${esc(c.durumMetni||D.ad)}</span><h2>${esc(c.ad)}</h2>${body}
    <p style="margin-top:1.4em;color:var(--muted);font-size:.9em">Öncelik sırası: <button class="tb" data-mv="-1">▲ Yukarı</button> <button class="tb" data-mv="1">▼ Aşağı</button></p>`);
  s.querySelectorAll("[data-mv]").forEach(b=>b.onclick=()=>{moveCard(c.id,i+Number(b.dataset.mv));s.remove()});
}
function openOpp(o){
  sheet(`<span class="badge" style="background:#d7f1dd;--a:#1f6b3d">${o.evt?"Olayla geldi":"Yeni fırsat · Defter"}</span><h2>${esc(o.title)}</h2>
   <dl class="kv"><dt>Kurum</dt><dd>${esc(o.org||"—")}</dd><dt>Konum</dt><dd>${esc([o.city,o.state].filter(Boolean).join(", "))}</dd>
   <dt>Son başvuru</dt><dd>${o.deadline?fmtDay(new Date(o.deadline))+" ("+relDay(daysUntil(o.deadline))+")":"sürekli açık"}</dd><dt>Bütçe</dt><dd class="money">${esc(o.budgetText||"—")}</dd></dl>
   <p>${esc(o.desc||"")}</p>${o.url?`<a class="btn" href="${esc(o.url)}" target="_blank" rel="noopener">Başvuru sayfası ↗</a>`:""}`);
}
function toast(t){document.querySelectorAll(".toast").forEach(x=>x.remove());const e=h("div","toast",esc(t));document.body.appendChild(e);setTimeout(()=>e.remove(),2600)}

// Müdür raporu — yalnızca gerçek/DEMO verilerden; yapılmamış iş tamamlandı gösterilmez
function bossReport(){
  const L=[], wk=FIRSAT.filter(o=>o.added&&daysUntil(o.added)>=-7).length+extraOpps.length;
  L.push(wk?["ok",`${wk} yeni mural fırsatı bulundu (son 7 gün)`]:["wait","Bu hafta yeni fırsat bulunmadı"]);
  const S=Object.values(userState);
  const ap=S.filter(v=>v.status==="tamam").length; if(ap)L.push(["ok",`${ap} başvuru gönderildi`]);
  const inc=S.filter(v=>v.status==="incele").length, bv=S.filter(v=>v.status==="basvur").length;
  if(bv)L.push(["wait",`${bv} başvuru hazırlanıyor`]); if(inc)L.push(["wait",`${inc} çağrı inceleniyor`]);
  const urgent=cards.filter(c=>c.durum!=="tamam"&&c.gun!=null&&c.gun>=0&&c.gun<=7);
  if(urgent.length)L.push(["bad",`${urgent.length} kartın son tarihi 7 gün içinde`]);
  if(!ap&&!bv&&!inc&&!userCustom.length)L.push(["wait","Defterde henüz takip ettiğin çağrı yok"]);
  const next=cards.find(c=>c.durum!=="tamam"&&c.durum!=="askida");
  const quips=["Efendim, işler yolunda. Ressam hariç herkes çalışıyor.","Son tarihleri takip ediyorum, merak etmeyin.","Kahvem soğumadan rapor hazır."];
  if(cfg.caught)quips.push(`Yaramazı bugün ${cfg.caught}. kez yakaladım.`);
  if(wk>=2)quips.push(`${wk} yeni fırsat bulduk. Kahve molasını hak ettik.`);
  const icon={ok:'<span class="ic ok">✓</span>',wait:'<span class="ic wait">◷</span>',bad:'<span class="ic bad">!</span>'};
  return `<h5>Günlük Rapor</h5><p>Efendim, bugün stüdyoda durum şöyle:</p>
   <ul>${L.slice(0,5).map(l=>`<li>${icon[l[0]]}<span>${esc(l[1])}</span></li>`).join("")}</ul>
   ${next?`<p style="margin:.7em 0 0"><b>Sıradaki öncelik:</b> ${esc(next.ad)}${next.gun!=null?" — "+esc(next.tarihAd.toLowerCase())+" "+relDay(next.gun):""}.</p>`:""}
   <div class="quip">“${esc(pick(quips))}”</div>`;
}

/* ───────── 5. sürükle-bırak ile öncelik ───────── */
function moveCard(id,to){
  const ids=cards.map(c=>c.id), from=ids.indexOf(id);
  if(from<0||to<0||to>=ids.length)return;
  ids.splice(to,0,ids.splice(from,1)[0]);
  cfg.order[cfg.src]=ids; cfg.sort="elle"; saveCfg(); renderBoard();
  toast(`Öncelik güncellendi: ${to+1}. sıra`);
}
function attachDrag(el,c){
  let sx,sy,drag=false,id=null,target=null;
  el.addEventListener("pointerdown",e=>{if(e.button!==0)return;sx=e.clientX;sy=e.clientY;drag=false;id=e.pointerId;el.setPointerCapture(id)});
  el.addEventListener("pointermove",e=>{
    if(e.pointerId!==id)return;
    const K=(window.R3D&&R3D.k)||1, dx=(e.clientX-sx)/K, dy=(e.clientY-sy)/K;
    if(!drag&&Math.hypot(dx,dy)>8){drag=true;el.classList.add("drag")}
    if(!drag)return;
    el.style.transform=`translate(${dx}px,${dy}px) rotate(2deg) scale(1.04)`;
    el.style.pointerEvents="none";
    const under=document.elementFromPoint(e.clientX,e.clientY);
    el.style.pointerEvents="";
    const t=under&&under.closest(".card");
    if(target&&target!==t)target.classList.remove("target");
    target=t&&t!==el?t:null; if(target)target.classList.add("target");
  });
  const end=e=>{
    if(e.pointerId!==id)return;id=null;
    if(drag){el.classList.remove("drag");el.style.transform="";
      if(target){target.classList.remove("target");moveCard(c.id,cards.findIndex(x=>x.id===target.dataset.id))}
      target=null;
    }else if(e.type==="pointerup")openCard(c);
  };
  el.addEventListener("pointerup",end);el.addEventListener("pointercancel",end);
}

/* ───────── 6. koridor ağı (waypoint + Dijkstra) ───────── */
let G={nodes:[],adj:[],cards:[],V:[],H:[],W:0,H0:0,chw:50,doors:[]};
function layout(){
  const W=stage.clientWidth, H0=stage.clientHeight, bx=board.offsetLeft, by=board.offsetTop;
  const rects=[...board.children].map(el=>({el,id:el.dataset.id,x:bx+el.offsetLeft,y:by+el.offsetTop,w:el.offsetWidth,h:el.offsetHeight}));
  if(!rects.length)return;
  const FX=window.R3D&&R3D.fix; // sabit 16:9 sahne: koridorlar ve kapılar yerlesim.json'dan
  const chw=FX?FX.chw:Math.max(26,Math.min(rects[0].h*0.5,rects[0].w*0.48));
  stage.style.setProperty("--chw",chw+"px");
  const uniq=(arr)=>[...new Set(arr.map(v=>Math.round(v)))].sort((a,b)=>a-b);
  const lefts=uniq(rects.map(r=>r.x)), tops=uniq(rects.map(r=>r.y));
  const colR=l=>Math.max(...rects.filter(r=>Math.round(r.x)===l).map(r=>r.x+r.w));
  const rowB=t=>Math.max(...rects.filter(r=>Math.round(r.y)===t).map(r=>r.y+r.h));
  const V=[FX?lefts[0]-FX.gap:lefts[0]/2], Hh=[FX?tops[0]/2:Math.max(tops[0]/2,chw*0.55)];
  for(let i=0;i<lefts.length-1;i++)V.push((colR(lefts[i])+lefts[i+1])/2);
  V.push(FX?colR(lefts.at(-1))+FX.gap:(colR(lefts.at(-1))+W)/2);
  for(let i=0;i<tops.length-1;i++)Hh.push((rowB(tops[i])+tops[i+1])/2);
  Hh.push(Math.min((rowB(tops.at(-1))+H0)/2,H0-chw*0.15));
  const nodes=[], key=new Map();
  const add=(x,y,tag)=>{const k=Math.round(x)+","+Math.round(y);if(key.has(k))return key.get(k);nodes.push({x,y,tag});key.set(k,nodes.length-1);return nodes.length-1};
  V.forEach(x=>Hh.forEach(y=>add(x,y,"x")));
  const near=(arr,v,dir)=>dir<0?arr.filter(a=>a<v).at(-1):arr.find(a=>a>v);
  const cardsG=rects.map(r=>{
    const cx=r.x+r.w/2, cy=r.y+r.h/2, yT=near(Hh,r.y,-1)??Hh[0], yB=near(Hh,r.y+r.h,1)??Hh.at(-1), xL=near(V,r.x,-1)??V[0], xR=near(V,r.x+r.w,1)??V.at(-1);
    return{...r,cx,cy,spots:{top:add(cx,yT),bottom:add(cx,yB),left:add(xL,cy),right:add(xR,cy),
      topR:add(r.x+r.w*.8,yT),botL:add(r.x+r.w*.25,yB)},corner:{x:r.x+r.w-6,y:r.y+8}};
  });
  const doors=[];Hh.forEach((y,k)=>{if(FX&&k!==FX.doorLane)return;doors.push(add(-chw*1.2,y,"door"));doors.push(add(W+chw*1.2,y,"door"))});
  const adj=nodes.map(()=>[]);
  const link=(a,b)=>{const d=Math.hypot(nodes[a].x-nodes[b].x,nodes[a].y-nodes[b].y);adj[a].push([b,d]);adj[b].push([a,d])};
  const onH=y=>Hh.some(v=>Math.abs(v-y)<1), onV=x=>V.some(v=>Math.abs(v-x)<1);
  Hh.forEach(y=>{const ids=nodes.map((n,i)=>i).filter(i=>Math.abs(nodes[i].y-y)<1).sort((a,b)=>nodes[a].x-nodes[b].x);for(let i=1;i<ids.length;i++)link(ids[i-1],ids[i])});
  V.forEach(x=>{const ids=nodes.map((n,i)=>i).filter(i=>Math.abs(nodes[i].x-x)<1).sort((a,b)=>nodes[a].y-nodes[b].y);for(let i=1;i<ids.length;i++)link(ids[i-1],ids[i])});
  G={nodes,adj,cards:cardsG,V,H:Hh,W,H0,chw,doors};
  chars.forEach(c=>c.relayout());
}
function nearestNode(x,y,filter){let b=-1,bd=1e9;G.nodes.forEach((n,i)=>{if(n.tag==="door"||(filter&&!filter(i)))return;const d=(n.x-x)**2+(n.y-y)**2;if(d<bd){bd=d;b=i}});return b}
function route(from,startIdx,goal){
  // from: {x,y}; startIdx: [düğümler] — başlangıç kenarının uçları
  const N=G.nodes.length, dist=new Float64Array(N).fill(Infinity), prev=new Int32Array(N).fill(-1), done=new Uint8Array(N);
  startIdx.forEach(i=>{if(i>=0)dist[i]=Math.hypot(G.nodes[i].x-from.x,G.nodes[i].y-from.y)});
  for(;;){let u=-1,best=Infinity;for(let i=0;i<N;i++)if(!done[i]&&dist[i]<best){best=dist[i];u=i}
    if(u<0||u===goal)break;done[u]=1;
    for(const[v,w]of G.adj[u]){if(G.nodes[v].tag==="door"&&v!==goal)continue;if(dist[u]+w<dist[v]){dist[v]=dist[u]+w;prev[v]=u}}}
  if(dist[goal]===Infinity)return[G.nodes[goal]];
  const path=[];for(let v=goal;v>=0;v=prev[v])path.unshift(v);
  return path;
}

/* ───────── 7. motor ve karakterler ───────── */
const CANCEL={cancel:true};
let T=0, last=0, running=true, fps=0, fpsAcc=0, fpsN=0;
const timers=[];
function rawWait(ms){return new Promise(r=>timers.push({at:T+ms,fn:r}))}
const K=window.STUDIO_KARAKTERLER;
const chars=[];
let boss;

class Char{
  constructor(id,home){
    Object.assign(this,{id,home,def:K[id],x:0,y:0,path:[],edge:[-1,-1],tok:0,pend:null,queue:[],state:"Idle",props:"",offstage:false,speedK:1,lastB:""});
    const el=this.el=h("div","ch idle");el.innerHTML=this.def.svg;el.dataset.face="n";el.title=`${this.def.ad} — ${this.def.en}`;
    el.addEventListener("click",e=>{e.stopPropagation();onCharClick(this)});
    charsL.appendChild(el);this.fxEls=new Set();
  }
  get homeIdx(){return this.home()}
  relayout(){
    const hn=G.nodes[this.home()];
    if(!this.placed){this.placed=true;this.x=hn.x;this.y=hn.y}
    this.interrupt();
    const k=this.offstage?this.doorNode():nearestNode(this.x,this.y);
    const m=G.nodes[k];this.x=m.x;this.y=m.y;this.lastNode=k;this.edge=[k,k];this.draw();
  }
  doorNode(){return G.doors[0]}
  draw(){this.el.style.transform=`translate3d(${this.x.toFixed(1)}px,${this.y.toFixed(1)}px,0) rotateX(calc(-1 * var(--tilt)))`;this.el.style.zIndex=Math.round(this.y);this.el.style.opacity=this.offstage?0:1}
  setState(s){this.state=s;this.el.dataset.state=s;const cl=this.el.classList;
    cl.toggle("walk",s==="Walking"||s==="Returning");cl.toggle("idle",s==="Idle");cl.toggle("work",s==="Working");cl.toggle("sleep",s==="Sleeping");cl.toggle("jump",s==="Celebrating")}
  face(f){this.el.dataset.face=f}
  prop(p){this.props=p||"";this.el.dataset.prop=this.props}
  flip(d){if(Math.abs(d)>.5)this.el.style.setProperty("--fl",d<0?-1:1)}
  pending(p){this.pend=p}
  interrupt(){this.tok++;this.path=[];if(this.pend){const p=this.pend;this.pend=null;p.cancel()}}
  _await(setup){const tok=this.tok;return new Promise((res,rej)=>{let live=true;
      this.pend={cancel:()=>{if(live){live=false;rej(CANCEL)}}};
      setup(()=>{if(live&&tok===this.tok){live=false;this.pend=null;res()}})})}
  wait(ms){return this._await(done=>timers.push({at:T+ms,fn:done}))}
  goNode(goal,opts={}){
    const start=this.edge.filter(i=>i>=0);
    const p=route({x:this.x,y:this.y},start.length?start:[nearestNode(this.x,this.y)],goal);
    return this.goPts(p.map(i=>typeof i==="number"?{...G.nodes[i],i}:i),opts);
  }
  goPts(pts,{run=false,state="Walking"}={}){
    this.setState(state);this.el.classList.toggle("run",run);this.speedK=run?2.1:1;
    return this._await(done=>{this.path=pts.slice();this.arrive=()=>{this.el.classList.remove("run");done()}}).finally(()=>{this.el.classList.remove("run")});
  }
  step(dt){
    if(!this.path.length)return;
    if(this.camUntil&&performance.now()<this.camUntil){this.v=0;return} // tıklanınca durup yukarı bakar
    const sp=G.chw*1.45*this.speedK*(isNight()?.7:1);
    // yumuşak kalkış ve duruş: hız hedefe yavaşça yaklaşır, son noktaya yaklaşırken azalır
    this.v=(this.v||0)+(sp-(this.v||0))*Math.min(1,dt/260);
    const fin=this.path[this.path.length-1], rem=Math.hypot(fin.x-this.x,fin.y-this.y);
    const v=Math.max(sp*.18,Math.min(this.v,rem*3.0+sp*.15));
    let left=v*dt/1000;
    while(left>0&&this.path.length){
      const t=this.path[0],dx=t.x-this.x,dy=t.y-this.y,d=Math.hypot(dx,dy);
      if(t.i!=null)this.edge=[this.lastNode??t.i,t.i];
      if(d<=left){this.x=t.x;this.y=t.y;left-=d;if(t.i!=null){this.lastNode=t.i;this.edge=[t.i,t.i]}this.path.shift()}
      else{this.x+=dx/d*left;this.y+=dy/d*left;this.flip(dx);left=0}
    }
    this.trailAcc=(this.trailAcc||0)+sp*dt/1000;
    if(this.trailAcc>G.chw*.32&&!this.offstage&&this.x>0&&this.x<G.W){this.trailAcc=0;this.side=-(this.side||1);
      const f=document.createElement("i");f.className="step";f.style.left=(this.x+this.side*G.chw*.07)+"px";f.style.top=(this.y-G.chw*.02)+"px";
      trailL.appendChild(f);setTimeout(()=>f.remove(),4600)}
    this.draw();
    if(!this.path.length){this.v=0;if(this.arrive){const a=this.arrive;this.arrive=null;this.setState("Idle");a()}}
  }
  say(txt,ms=2200,cls=""){const b=h("div","bub "+cls,txt);fxL.appendChild(b);const upd=()=>{ // V3: balon yazıların üstüne binmesin — kartlarla çakışmayan ilk konumu seç
      const w=b.offsetWidth||60,hh=b.offsetHeight||24,c=G.chw,x=this.x,y=this.y;
      const opts=[[x-w/2,y-c*1.2-hh],[x-w/2,y+c*.75],[x+c*.7,y-hh/2-c*.3],[x-c*.7-w,y-hh/2-c*.3]];
      const hit=([l,t])=>G.cards.some(r=>l<r.x+r.w&&l+w>r.x&&t<r.y+r.h&&t+hh>r.y);
      const [l,t]=opts.find(o=>!hit(o))||opts[0];
      b.style.transform="none";b.style.left=l+"px";b.style.top=t+"px"};upd();
    this.fxEls.add(b);const iv=setInterval(upd,120);setTimeout(()=>{clearInterval(iv);b.remove();this.fxEls.delete(b)},ms);}
  zzz(on){if(this._z){this._z.forEach(z=>z.remove());this._z=null}
    if(on){const c=G.chw,free=(l,t)=>!G.cards.some(r=>l<r.x+r.w&&l+c*.9>r.x&&t-c*1.1<r.y+r.h&&t+c*.3>r.y); // V3: z'ler yazıya binmesin
      const zp=[[this.x+c*.45,this.y-c*.55],[this.x-c*1.1,this.y-c*.55],[this.x+c*.45,this.y+c*.6],[this.x-c*1.1,this.y+c*.6]].find(([l,t])=>free(l,t))||[this.x+c*.45,this.y-c*.55];
      this._z=[0,800,1600].map(d=>{const z=h("div","zzz","z");z.style.left=zp[0]+"px";z.style.top=zp[1]+"px";z.style.animationDelay=d+"ms";fxL.appendChild(z);return z})}}
  command(job){return new Promise(res=>{this.queue=[async c=>{try{await job(c)}finally{res()}}];this.interrupt()})}
  reset(){this.zzz(false);this.el.classList.remove("lie","shake","work","jump");this.face("n");this.prop(this.def.defaultProp||"");this.setState("Idle")}
  async loop(){
    for(;;){
      const job=this.queue.shift();
      try{ if(job)await job(this); else if(isNight()&&this.id!=="mudur")await NIGHT(this); else await BEHAVIOR[this.id](this) }
      catch(e){ if(e!==CANCEL)console.error(this.id,e) }
      this.reset();
      await rawWait(job?50:rnd(300,1200));
    }
  }
}
K.mudur.defaultProp="mug";K.tembel.defaultProp="";K.teknik.defaultProp="box";K.ressam.defaultProp="brush";K.arastirmaci.defaultProp="lens";K.yaramaz.defaultProp="";

function frame(now){
  if(!running){last=0;return}
  const dt=last?Math.min(now-last,100):16;last=now;T+=dt;
  fpsAcc+=dt;fpsN++;if(fpsAcc>1000){fps=Math.round(fpsN*1000/fpsAcc);fpsAcc=0;fpsN=0}
  for(let i=timers.length-1;i>=0;i--)if(timers[i].at<=T){const t=timers.splice(i,1)[0];t.fn()}
  for(const c of chars)c.step(dt);
  if(window.R3D&&R3D.frame)R3D.frame(chars,G);
  requestAnimationFrame(frame);
}
document.addEventListener("visibilitychange",()=>{running=!document.hidden;if(running){last=0;requestAnimationFrame(frame)}});

/* ───────── 8. davranışlar ───────── */
const C={}; // id → Char
const cardSpot=(ci,side)=>G.cards[ci].spots[side];
const randCard=(f)=>{const l=G.cards.map((c,i)=>i).filter(i=>!f||f(i));return pick(l.length?l:[0])};
const sideOf=()=>pick(["top","bottom","left","right"]);
const isActive=i=>cards[i]&&!["tamam","askida"].includes(cards[i].durum);
function choose(c,list){ // ağırlıklı, aynı davranışı üst üste seçmez
  const l=list.filter(b=>b[0]!==c.lastB);const tot=l.reduce((s,b)=>s+b[1],0);let r=Math.random()*tot;
  for(const b of l){r-=b[1];if(r<=0){c.lastB=b[0];return b[2]}}return l[0][2];
}
async function goHome(c){c.setState("Returning");await c.goNode(c.homeIdx,{state:"Returning"})}
async function sketchAt(c,x,y,dur=4200,kind="random"){
  const s=h("div","sketch");s.style.left=x+"px";s.style.top=y+"px";
  s.innerHTML=`<svg viewBox="0 0 52 40" width="100%" height="100%">${SKETCH[kind==="random"?pick(Object.keys(SKETCH).filter(k=>k!=="karikatur")):kind]}</svg>`;
  fxL.appendChild(s);c.fxEls.add(s);
  s.querySelectorAll("path").forEach(p=>{const L=p.getTotalLength?p.getTotalLength():100;p.style.strokeDasharray=L;p.style.strokeDashoffset=L});
  s.style.setProperty("--t",dur+"ms");requestAnimationFrame(()=>s.classList.add("go"));
  return s;
}
const SKETCH={
  dalga:'<path d="M4,28 q6,-10 12,0 t12,0 t12,0 t10,0"/><path d="M6,12 q8,-6 16,0"/><circle cx="40" cy="10" r="5"/>',
  cicek:'<path d="M26,36 v-14"/><circle cx="26" cy="16" r="5"/><path d="M26,11 q4,-8 8,0 M21,16 q-8,-4 0,-8 M31,16 q8,4 0,8 M26,21 q-4,8 -8,0"/><path d="M26,30 q-8,-2 -10,-8"/>',
  ev:'<path d="M8,34 h36 M12,34 v-14 l14,-12 l14,12 v14 M22,34 v-8 h8 v8"/><path d="M40,8 q4,0 6,4"/>',
  yuz:'<circle cx="26" cy="20" r="13"/><circle cx="21" cy="17" r="1.2"/><circle cx="31" cy="17" r="1.2"/><path d="M20,25 q6,5 12,0"/>',
  karikatur:'<path d="M14,36 c-4,-14 2,-26 12,-26 c10,0 16,12 12,26 z"/><ellipse cx="26" cy="19" rx="7" ry="5"/><circle cx="23" cy="19" r="1"/><circle cx="29" cy="19" r="1"/><path d="M24,23 h4"/>'
};

const BEHAVIOR={
  mudur:async c=>{
    if(isNight()){if(!c.offstage){await c.goNode(G.doors[0]);c.offstage=true;renderStatus()}return c.wait(60000)}
    if(c.offstage){c.offstage=false;renderStatus()}
    await choose(c,[
      ["kahve",3,async()=>{await goHome(c);c.prop("mug");c.face("h");await c.wait(rnd(6000,11000))}],
      ["devriye",4,async()=>{c.prop("mug clip");for(let k=0;k<pick([2,3]);k++){const i=randCard(isActive);await c.goNode(cardSpot(i,sideOf()));c.setState("Working");
        const late=cards[i]&&(cards[i].durum==="acil"||cards[i].acil);c.say(late?"⏰":"✓",1800,late?"alert":"");await c.wait(late?4200:2200)}await goHome(c)}],
      ["gecikene",2,async()=>{const i=cards.findIndex(x=>x.durum==="acil"||x.acil);if(i<0)return c.wait(3000);c.prop("clip");await c.goNode(cardSpot(i,"bottom"));c.face("w");c.say("Bu iş gecikmesin!",2600);await c.wait(4500)}]
    ])();
  },
  ressam:async c=>{
    await choose(c,[
      ["eskiz",4,async()=>{const i=randCard();const s=cardSpot(i,sideOf());await c.goNode(s);c.setState("Working");c.prop("brush");const n=G.nodes[s];
        const sk=await sketchAt(c,n.x+G.chw*.9,n.y-G.chw*.3,5000);await c.wait(5600);c.say("🎨",1500);await c.wait(1600);sk.remove();c.fxEls.delete(sk)}],
      ["palet",2,async()=>{c.prop("palette");c.setState("Working");c.say("🤔",1600);await c.wait(rnd(3500,6000))}],
      ["karikatur",2,async()=>{const t=pick(chars.filter(x=>x!==c&&!x.offstage));const s=nearestNode(t.x+G.chw*2,t.y,i=>i!==t.edge[1]);await c.goNode(s);c.flip(t.x-c.x);c.setState("Working");
        const n=G.nodes[s];const sk=await sketchAt(c,n.x,n.y-G.chw*1.5,3500,"karikatur");await c.wait(3800);c.face("h");c.say("😏",1500);await c.wait(1500);sk.remove();c.fxEls.delete(sk)}],
      ["gez",2,async()=>{await c.goNode(randNode())}]
    ])();
  },
  arastirmaci:async c=>{
    await choose(c,[
      ["arastir",5,async()=>{c.prop("lens");for(let k=0;k<3;k++){await c.goNode(cardSpot(randCard(),sideOf()));c.setState("Working");c.say(pick(["🔍","🧐","…"]),1400);await c.wait(rnd(1800,3200))}}],
      ["harita",2,async()=>{c.prop("lens");await c.goNode(randNode());c.setState("Working");await c.wait(rnd(3000,5000))}],
      ["sohbet",2,async()=>{await chat(c)}]
    ])();
  },
  yaramaz:async c=>{
    await choose(c,[
      ["kayma",3,async()=>{const i=randCard();const g=G.cards[i];await c.goNode(g.spots.top);c.face("h");c.say("Wiii!",1200);
        await c.goPts([{x:g.cx,y:g.y+g.h*.3},{...G.nodes[g.spots.bottom],i:g.spots.bottom}],{run:true});}],
      ["ucak",3,async()=>{await c.goNode(randNode());c.prop("plane");c.face("h");await c.wait(900);c.prop("");plane(c);await c.wait(2600)}],
      ["korkut",2,async()=>{const t=pick(chars.filter(x=>x!==c&&x!==boss&&!x.offstage));await c.goNode(nearestNode(t.x,t.y,i=>!t.edge.includes(i)));c.say("Böö!",1300,"alert");
        t.el.classList.add("shake");t.face("w");t.say("!",1200,"alert");await c.wait(1500);t.el.classList.remove("shake");t.face("n");c.face("h");await c.goNode(randNode(),{run:true})}],
      ["sok",2,async()=>{const i=randCard();await c.goNode(G.cards[i].spots.topR);c.setState("Working");c.face("h");const el=G.cards[i].el;el.style.transform="rotate(4deg) translate(3px,-3px)";
        await c.wait(2400).finally(()=>{el.style.transform=""});c.say("😇",1200)}],
      ["dolas",2,async()=>{await c.goNode(randNode())}]
    ])();
  },
  teknik:async c=>{
    await choose(c,[
      ["tamir",3,async()=>{c.prop("tape");await c.goNode(cardSpot(randCard(),sideOf()));c.setState("Working");c.say("🔧",1500);await c.wait(rnd(2500,4000));c.prop("box")}],
      ["tasi",2,async()=>{c.prop("box");await c.goNode(randNode());await c.goNode(randNode())}],
      ["bekle",2,async()=>{await goHome(c);c.prop("box");await c.wait(rnd(4000,8000))}]
    ])();
  },
  tembel:async c=>{
    if(isNight())return sleepAt(c,c.homeIdx,60000);
    await choose(c,[
      ["uyku",5,async()=>{const i=randCard();await sleepAt(c,cardSpot(i,pick(["bottom","left","right"])),rnd(14000,26000))}],
      ["kahve",2,async()=>{await goHome(c);c.prop("cup");c.face("h");await c.wait(rnd(5000,9000))}],
      ["rol",2,async()=>{await c.goNode(randNode());c.prop("laptop");c.setState("Working");c.say("💻",1500);await c.wait(rnd(4000,7000))}]
    ])();
  }
};
/* gece: biri nöbet tutar (yavaşça dolaşıp kartlara bakar), diğerleri yerlerinde uyur */
const NIGHT_GUARD="teknik";
async function NIGHT(c){
  if(c.id===NIGHT_GUARD){c.prop("lens");await c.goNode(cardSpot(randCard(),sideOf()));c.setState("Working");await c.wait(rnd(4000,7000));return}
  return sleepAt(c,c.homeIdx,60000);
}
function randNode(){const l=G.nodes.map((n,i)=>i).filter(i=>G.nodes[i].tag!=="door");return pick(l)}
async function sleepAt(c,node,ms){
  await c.goNode(node);c.prop("pillow");c.el.classList.add("lie");c.face("s");c.setState("Sleeping");c.zzz(true);
  try{await c.wait(ms)}finally{c.zzz(false);c.el.classList.remove("lie")}
}
async function chat(c){
  const t=pick(chars.filter(x=>x!==c&&x!==boss&&!x.offstage&&!x.queue.length));
  const n=nearestNode(t.x+G.chw*1.4,t.y,i=>!t.edge.includes(i));
  await c.goNode(n);c.flip(t.x-c.x);c.setState("Interacting");c.say(pick(["…","😄","☕?","Bak!"]),1600);await c.wait(1700);c.say("😂",1200);await c.wait(1300);
}
function plane(c){
  const p=h("div","plane","✈️");p.style.left=c.x+"px";p.style.top=(c.y-G.chw*.8)+"px";fxL.appendChild(p);
  const dx=rnd(-1,1)*G.W*.4, dy=rnd(-.4,.4)*G.H0;
  requestAnimationFrame(()=>requestAnimationFrame(()=>{p.style.transform=`translate(${dx}px,${dy}px) rotate(${dx>0?20:-200}deg)`}));
  setTimeout(()=>{p.style.opacity=0;setTimeout(()=>p.remove(),500)},2300);
}
function confetti(x,y,n=18){
  const cols=["#f6c445","#f08aa0","#7fc98f","#7fb3e6","#f4a259"];
  for(let i=0;i<n;i++){const q=h("div","conf");q.style.left=x+"px";q.style.top=y+"px";q.style.background=pick(cols);
    q.style.setProperty("--dx",rnd(-80,80)+"px");q.style.setProperty("--dy",rnd(-90,20)+"px");q.style.setProperty("--r",rnd(-400,400)+"deg");
    fxL.appendChild(q);setTimeout(()=>q.remove(),1700)}
}

/* karakter tıklama */
function onCharClick(c){
  c.camUntil=performance.now()+2600;
  const x=c.x,y=c.y-G.chw;
  if(c.id==="mudur")return popAt(x,y,bossReport());
  if(c.id==="ressam"){const d=cards.filter(k=>k.durum==="tasarim");
    return popAt(x,y,`<h5>Tasarım görevleri</h5><ul>${d.map(k=>`<li><span class="ic">✎</span><span><b>${esc(k.ad)}</b>${k.demo&&k.raw.gorevler[0]?" — "+esc(k.raw.gorevler[0]):""}</span></li>`).join("")||"<li>Tasarım aşamasında kart yok.</li>"}</ul>${d.some(k=>k.demo)?'<p style="margin-top:.6em"><span class="demo">DEMO</span></p>':""}`)}
  if(c.id==="arastirmaci"){const o=newOpps().slice(0,5);
    return popAt(x,y,`<h5>Yeni fırsatlar <span class="real">DEFTER</span></h5><ul>${o.map(f=>`<li><span class="ic ok">+</span><span>${esc(f.title)} <small style="color:var(--muted)">${esc(f.state||"")} · ${f.deadline?relDay(daysUntil(f.deadline)):"açık"}</small></span></li>`).join("")}</ul><p style="margin-top:.6em;font-size:.85em">Veri tarihi: ${esc(window.MURAL_UPDATED||"—")}</p>`)}
  if(c.id==="teknik")return popAt(x,y,`<h5>Sistem durumu</h5><ul>
    <li><span class="ic ok">✓</span><span>Fırsat verisi: ${FIRSAT.length} kayıt, güncelleme ${esc(window.MURAL_UPDATED||"—")}</span></li>
    <li><span class="ic ${sync.mode==="yok"?"wait":sync.ok?"ok":"bad"}">${sync.mode==="yok"?"◷":sync.ok?"✓":"!"}</span><span>Defter durumları: ${sync.mode==="yok"?"bu tarayıcıda kayıt yok":esc(sync.mode)+(sync.at?" · "+sync.at.toLocaleTimeString("tr-TR",{hour:"2-digit",minute:"2-digit"}):"")}</span></li>
    <li><span class="ic wait">◷</span><span>Google Takvim, Gmail, Drive: henüz bağlı değil (Faz 5)</span></li>
    <li><span class="ic ok">✓</span><span>Olay sistemi açık · ${cfg.log.length} olay kaydı</span></li>
    <li><span class="ic ok">✓</span><span>Animasyon: ${fps||"—"} FPS</span></li></ul>`);
  if(c.id==="yaramaz"){c.command(async c=>{c.face("h");c.say("Ben bir şey yapmadım! 😇",1800);await c.wait(1000);await BEHAVIOR.yaramaz(c)});return}
  if(c.id==="tembel"){c.command(async c=>{c.el.classList.remove("lie");c.zzz(false);c.face("w");c.setState("Reacting");c.el.classList.add("jump");c.say("!",900,"alert");await c.wait(900);c.el.classList.remove("jump");c.say("Uyanığım, çalışıyorum!",2000);c.prop("laptop");c.face("n");c.setState("Working");await c.wait(5000)});return}
}

/* ───────── 9. komedi yönetmeni ───────── */
let scene=null;
async function runScene(name,fn){if(scene)return false;scene=name;try{await fn()}catch(e){if(e!==CANCEL)console.error(e)}finally{scene=null;renderStatus()}return true}
const SCENES={
  // Senaryo A — Post-it yangını (yalnızca efekt; kart verisine dokunulmaz)
  yangin:()=>runScene("yangin",async()=>{
    const Y=C.yaramaz,F=C.teknik,B=boss;const i=randCard(i=>!cards[i]||cards[i].durum!=="tamam");const g=G.cards[i];
    await Y.command(async c=>{await c.goNode(g.spots.topR);c.prop("match");c.face("h");c.say("😈",1200);await c.wait(1300)});
    const fl=h("div","flame",'<svg viewBox="0 0 30 40" width="100%" height="100%"><path d="M15,39 C4,38 2,27 8,19 C9,25 12,26 12,26 C10,16 15,8 19,2 C19,12 28,17 26,29 C25,35 21,39 15,39 Z" fill="#ff9a3c" stroke="#d9532b" stroke-width="1.5"/><path d="M15,38 C10,37 9,31 12,27 C13,30 15,30 15,30 C15,25 17,22 19,19 C20,25 23,28 21,33 C20,36 18,38 15,38 Z" fill="#ffd35c"/></svg>');
    fl.style.left=g.corner.x+"px";fl.style.top=(g.corner.y+G.chw*.6)+"px";fxL.appendChild(fl);
    Y.command(async c=>{c.prop("");c.face("h");c.say("Hihi!",1000);await c.goNode(farNode(g.cx,g.cy),{run:true});await c.wait(4000)});
    await rawWait(700);
    await F.command(async c=>{c.face("w");c.say("!",700,"alert");c.prop("ext");await c.goNode(g.spots.topR,{run:true});c.setState("Working");
      for(let k=0;k<5;k++){const p=h("div","puff");p.style.left=(g.corner.x+rnd(-10,10))+"px";p.style.top=(g.corner.y+rnd(-6,14))+"px";fxL.appendChild(p);setTimeout(()=>p.remove(),1000);await c.wait(320)}
      fl.remove();c.prop("tape");await c.wait(900);g.el.classList.add("patch");setTimeout(()=>g.el.classList.remove("patch"),180000);c.face("h");c.say("✓",1200);await c.wait(1200)}).finally(()=>fl.remove());
    cfg.caught++;saveCfg();
    await B.command(async c=>{c.prop("mug clip");await c.goNode(g.spots.top);c.say("🧐",1400);await c.wait(1500);c.say("👍",1200);await c.wait(1200)});
  }),
  // Senaryo B — Müdür denetimi
  denetim:()=>runScene("denetim",async()=>{
    const B=boss, others=chars.filter(c=>c!==B);
    const out=G.doors[0], back=G.doors[G.doors.length-1];
    await B.command(async c=>{c.say("Toplantıya gidiyorum ☕",1600);await c.goNode(out);c.offstage=true;renderStatus();await c.wait(400)});
    B.command(async c=>{await c.wait(1e9)}); // dışarıda bekler
    const slack={tembel:c=>sleepAt(c,cardSpot(randCard(),"bottom"),60000),yaramaz:async c=>{for(;;){await c.goNode(randNode(),{run:true});c.prop("plane");await c.wait(600);c.prop("");plane(c);await c.wait(1500)}},
      ressam:async c=>{await BEHAVIOR.ressam(c)},arastirmaci:chat,teknik:chat};
    others.forEach(c=>c.command(async c=>{await slack[c.id](c);await c.wait(1e9)}));
    await rawWait(rnd(14000,22000));
    // müdür karşı kenardan döner
    const first=randCard(isActive);
    const done=B.command(async c=>{c.offstage=false;renderStatus();const d=G.nodes[back];c.x=d.x;c.y=d.y;c.edge=[back,back];c.draw();c.prop("mug clip");
      await c.goNode(cardSpot(first,"top"));
      for(let k=0;k<2;k++){c.setState("Working");c.say(k?"✓":"🧐",1500);await c.wait(1800);await c.goNode(cardSpot(randCard(isActive),sideOf()))}
      c.say("Güzel, devam!",1600);await c.wait(1600);await goHome(c)});
    await rawWait(1600);
    others.forEach((c,k)=>setTimeout(()=>c.command(async c=>{c.el.classList.remove("lie");c.zzz(false);c.face("w");c.say("!",900,"alert");c.setState("Reacting");await c.wait(700);
      await c.goNode(cardSpot(randCard(),sideOf()),{run:true});c.face(c.id==="yaramaz"?"h":"n");c.setState("Working");
      c.prop({ressam:"brush",arastirmaci:"lens",teknik:"tape",tembel:"laptop",yaramaz:""}[c.id]);if(c.id==="yaramaz")c.say("😇",2000);await c.wait(9000)}),k*250));
    await done;
  }),
  // Senaryo D — Ressamın eskizi
  eskiz:(kind)=>runScene("eskiz",async()=>{
    const A=C.ressam;const n=pick(G.nodes.map((x,i)=>i).filter(i=>G.nodes[i].tag==="x"));const N=G.nodes[n];
    let sk;
    await A.command(async c=>{await c.goNode(n);c.setState("Working");c.prop("brush");sk=await sketchAt(c,N.x+G.chw*1.1,N.y-G.chw*.5,4500,kind||"random");await c.wait(4800)});
    const V=pick(chars.filter(x=>x!==A&&x!==boss&&!x.offstage));
    await V.command(async c=>{await c.goNode(nearestNode(N.x+G.chw*2.2,N.y,i=>i!==n));c.flip(N.x-c.x);c.setState("Interacting");c.say("👀",1400);await c.wait(1500);c.face("h");c.say("Harika!",1400);await c.wait(1400)});
    await A.command(async c=>{c.face("h");c.setState("Celebrating");c.say("🎨✨",1600);await c.wait(1800)});
    if(sk)setTimeout(()=>sk.remove(),2500);
  }),
  kovala:()=>runScene("kovala",async()=>{
    const Y=C.yaramaz,F=C.teknik;
    Y.command(async c=>{c.face("h");c.say("Yakala beni!",1200);for(let k=0;k<3;k++)await c.goNode(randNode(),{run:true})});
    await rawWait(800);
    await F.command(async c=>{c.face("w");for(let k=0;k<3;k++){await c.goNode(nearestNode(Y.x,Y.y),{run:true})}c.say("Pöf…",1500);await c.wait(1500)});
  }),
  kahve:()=>runScene("kahve",async()=>{
    const t=pick(chars.filter(x=>x!==boss&&!x.offstage));
    await t.command(async c=>{c.prop("cup");await c.goNode(randNode());c.el.classList.add("shake");c.face("w");await c.wait(500);c.el.classList.remove("shake");c.prop("");
      const s=h("div","spill");const r=G.chw*.9;Object.assign(s.style,{left:c.x+G.chw*.5+"px",top:c.y-G.chw*.1+"px",width:r+"px",height:r*.7+"px",background:"#8a5a35"});fxL.appendChild(s);setTimeout(()=>s.remove(),12000);
      c.say("Hay aksi!",1500);await c.wait(1600)});
    await C.teknik.command(async c=>{await c.goNode(nearestNode(t.x,t.y));c.setState("Working");c.say("🧽",1500);await c.wait(1800)});
  })
};
function farNode(x,y){let b=0,bd=-1;G.nodes.forEach((n,i)=>{if(n.tag==="door")return;const d=(n.x-x)**2+(n.y-y)**2;if(d>bd){bd=d;b=i}});return b}

function director(){
  const base=rnd(45000,120000)/Math.max(.2,cfg.freq)*(isNight()?2.5:1);
  timers.push({at:T+base,fn:()=>{
    if(!scene&&!isNight()&&cfg.freq>0){const r=Math.random();
      (r<.28?SCENES.denetim:r<.5?SCENES.yangin:r<.7?SCENES.eskiz:r<.85?SCENES.kovala:SCENES.kahve)();}
    director();
  }});
}

/* ───────── 10. olay sistemi ───────── */
const bus=new EventTarget();
const TYPES=["task.started","task.completed","task.failed","opportunity.found","project.updated","payment.confirmed","calendar.updated","email.received","deadline.approaching","sketch.completed"];
function logEv(ne,sonuc){cfg.log.push({ne,sonuc,t:Date.now()});cfg.log=cfg.log.slice(-40);saveCfg();renderTray()}
function flashPanel(p){const el=tray.querySelector(`[data-p="${p}"]`);if(el){el.classList.remove("flash");void el.offsetWidth;el.classList.add("flash")}}
function cardIdx(id){const i=cards.findIndex(c=>c.id===id);return i>=0?i:randCard(isActive)}
const REACT={
  "opportunity.found":async d=>{ // Senaryo C
    const o={id:"evt-"+Date.now(),title:d.title||"Yeni mural çağrısı",city:d.city||"",state:d.state||"",deadline:d.deadline||null,org:d.org||"",desc:d.desc||"",url:d.url||"",budgetText:d.budget||"",evt:true};
    const S=C.arastirmaci;
    await S.command(async c=>{c.face("h");c.setState("Celebrating");c.say("Buldum!",1300,"alert");await c.wait(1300);c.setState("Idle");c.prop("note lens");
      const panel=tray.querySelector('[data-p="firsat"]');const sr=stage.getBoundingClientRect(),pr=panel.getBoundingClientRect();
      await c.goNode(nearestNode(pr.left-sr.left+pr.width/2,G.H0),{run:true});c.prop("lens");
      const m=h("div","mini");m.style.left=c.x+"px";m.style.top=(c.y-G.chw)+"px";m.style.transition="all .8s ease-in";fxL.appendChild(m);
      requestAnimationFrame(()=>requestAnimationFrame(()=>{m.style.top=(G.H0+40)+"px";m.style.opacity=".2"}));setTimeout(()=>m.remove(),900);
      await c.wait(850);extraOpps.unshift(o);logEv(`Yeni fırsat bulundu: ${o.title}`,"ok");flashPanel("firsat");await c.wait(600)});
    await boss.command(async c=>{if(c.offstage)return;await c.goNode(nearestNode(S.x+G.chw*1.5,S.y));c.say("👍",1200);await c.wait(1200)});
    confetti(S.x,S.y-G.chw,14);S.say("🎉",1400);
  },
  "payment.confirmed":async d=>{ // Senaryo E
    if(d.verified!==false){logEv(`Ödeme doğrulandı: ${d.title||"ödeme"}`,"ok");flashPanel("ai")}
    chars.filter(c=>!c.offstage).forEach((c,k)=>setTimeout(()=>{c.command(async c=>{c.face("h");c.setState("Celebrating");confetti(c.x,c.y-G.chw*.8,10);await c.wait(2200)})},k*180));
    setTimeout(()=>boss.command(async c=>{c.prop("mug");c.face("h");c.say("☕ Oh be!",1800);await c.wait(2400)}),2500);
  },
  "task.completed":async d=>{const i=cardIdx(d.projectId);logEv(d.title||"Görev tamamlandı","ok");
    await boss.command(async c=>{if(c.offstage)return;c.prop("mug clip");await c.goNode(cardSpot(i,"top"));c.say("✓",1500,"");await c.wait(1600)})},
  "task.started":async d=>{const i=cardIdx(d.projectId);logEv(d.title||"Görev başladı","wait");
    await C.arastirmaci.command(async c=>{await c.goNode(cardSpot(i,"left"));c.setState("Working");c.say("⏳",1500);await c.wait(3000)})},
  "task.failed":async d=>{const i=cardIdx(d.projectId);logEv(d.title||"Görev başarısız","hata");
    await C.teknik.command(async c=>{c.face("w");c.say("!",800,"alert");await c.goNode(cardSpot(i,"right"),{run:true});c.setState("Working");c.prop("tape");c.say("🔧",1800);await c.wait(3200)})},
  "project.updated":async d=>{const i=cardIdx(d.projectId);logEv(d.title||"Proje güncellendi","ok");
    await C.teknik.command(async c=>{await c.goNode(cardSpot(i,"bottom"));c.setState("Working");c.say("📌",1400);await c.wait(2000)})},
  "calendar.updated":async d=>{logEv(d.title||"Takvim güncellendi","ok");flashPanel("toplanti");boss.say("📅",1600)},
  "email.received":async d=>{logEv(d.title||"Önemli e-posta geldi","wait");flashPanel("ai");C.arastirmaci.say("📩",1600)},
  "deadline.approaching":async d=>{const i=cardIdx(d.projectId);logEv(d.title||"Teslim tarihi yaklaşıyor","hata");
    await boss.command(async c=>{if(c.offstage)return;await c.goNode(cardSpot(i,"bottom"));c.face("w");c.say("⏰",1800,"alert");await c.wait(4000)})},
  "sketch.completed":async d=>{logEv(d.title||"Eskiz tamamlandı","ok");SCENES.eskiz()}
};
window.StudioEvents={
  types:TYPES,
  emit(type,data={}){if(!TYPES.includes(type))return console.warn("Bilinmeyen olay:",type);bus.dispatchEvent(new CustomEvent("ev",{detail:{type,data}}))},
  on(fn){bus.addEventListener("ev",e=>fn(e.detail))}
};
bus.addEventListener("ev",e=>{const{type,data}=e.detail;const f=REACT[type];if(f)f(data||{}).catch(x=>{if(x!==CANCEL)console.error(x)})});
try{const bc=new BroadcastChannel("living-studio");bc.onmessage=m=>{if(m.data&&m.data.type)window.StudioEvents.emit(m.data.type,m.data.data)}}catch(e){}

/* simülatör (DEMO) */
function openSim(){
  const old=$(".sim");if(old){old.remove();$("#bSim").classList.remove("on");return}
  $("#bSim").classList.add("on");
  const s=h("div","sim",`<h5>Olaylar <span class="demo">DEMO</span></h5><p>Gerçek bağlantılar gelene kadar olayları buradan deneyebilirsin. Hiçbir gerçek kayıt değişmez.</p>
   <div class="grid">${[["opportunity.found","Yeni fırsat"],["payment.confirmed","Ödeme geldi"],["task.completed","Görev bitti"],["task.failed","Görev hata"],["deadline.approaching","Tarih yaklaşıyor"],["sketch.completed","Eskiz bitti"]].map(([t,l])=>`<button class="tb" data-ev="${t}">${l}</button>`).join("")}</div>
   <label>Sahneler</label><div class="grid">${[["yangin","Post-it yangını"],["denetim","Müdür denetimi"],["eskiz","Ressamın eskizi"],["kovala","Kovalamaca"],["kahve","Kahve döküldü"]].map(([k,l])=>`<button class="tb" data-sc="${k}">${l}</button>`).join("")}</div>
   <label>Komik olay sıklığı: <span id="fqv"></span></label><input type="range" min="0" max="3" step="1" id="fq">`);
  document.body.appendChild(s);
  const FQ=[0,.5,1,2],FL=["kapalı","az","normal (45–120 sn)","sık"];
  const fq=$("#fq",s),fv=$("#fqv",s);fq.value=Math.max(0,FQ.indexOf(cfg.freq));fv.textContent=FL[fq.value];
  fq.oninput=()=>{cfg.freq=FQ[fq.value];fv.textContent=FL[fq.value];saveCfg()};
  s.querySelectorAll("[data-ev]").forEach(b=>b.onclick=()=>{const t=b.dataset.ev,i=randCard(isActive);
    window.StudioEvents.emit(t,t==="opportunity.found"?{title:"DEMO: "+pick(["Daytona Beach Belediye Duvarı","Ocala Park Muralı","Orlando Tünel Sanatı"]),state:"FL",deadline:addDays(21).toISOString().slice(0,10)}:{projectId:cards[i]&&cards[i].id,title:"DEMO: "+b.textContent+(cards[i]?" — "+cards[i].ad:"")})});
  s.querySelectorAll("[data-sc]").forEach(b=>b.onclick=()=>{if(scene)return toast("Önce mevcut sahne bitsin");SCENES[b.dataset.sc]()});
}

/* ───────── 11. modlar ───────── */
function isNight(){if(cfg.night==="gece")return true;if(cfg.night==="gunduz")return false;const hr=new Date().getHours();return hr>=20||hr<7}
function applyNight(){document.body.classList.toggle("night",isNight());$("#bNight").textContent="Gece: "+({oto:"oto",gece:"açık",gunduz:"kapalı"}[cfg.night])}
function applyPriv(){document.body.classList.toggle("privacy",cfg.priv);$("#bPriv").classList.toggle("on",cfg.priv)}
let ambient=false;
function setAmbient(on,fs){
  ambient=on;document.body.classList.toggle("ambient",on);$("#bAmb").classList.toggle("on",on);
  if(on&&fs&&document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>{});
  if(!on&&document.fullscreenElement)document.exitFullscreen().catch(()=>{});
  setTimeout(layout,350);
}
let lastInput=Date.now(), ambGuard=0;
["pointermove","pointerdown","keydown","touchstart"].forEach(ev=>addEventListener(ev,()=>{lastInput=Date.now();if(ambient&&Date.now()>ambGuard)setAmbient(false)},{passive:true}));
setInterval(()=>{if(!ambient&&Date.now()-lastInput>10*60e3){ambGuard=Date.now()+1500;setAmbient(true,false)}},30e3);

$("#bSrc").onclick=()=>{cfg.src=cfg.src==="demo"?"defter":"demo";saveCfg();renderBoard();toast(cfg.src==="defter"?"Kartlar artık defterindeki gerçek fırsatlardan":"Kartlar DEMO projelerden")};
$("#bSort").onclick=()=>{cfg.sort=cfg.sort==="oto"?"elle":"oto";saveCfg();renderBoard()};
$("#bRep").onclick=()=>{if(!boss.offstage)popAt(boss.x,boss.y-G.chw,bossReport());else{const r=stage.clientWidth/2;popAt(r,120,bossReport())}};
$("#bSim").onclick=openSim;
$("#bMenu").onclick=e=>{e.stopPropagation();$("#menuW").classList.toggle("open")};
document.addEventListener("click",e=>{if(!e.target.closest("#menuW"))$("#menuW").classList.remove("open")});
$("#bPriv").onclick=()=>{cfg.priv=!cfg.priv;saveCfg();applyPriv()};
$("#bNight").onclick=()=>{cfg.night={oto:"gece",gece:"gunduz",gunduz:"oto"}[cfg.night];saveCfg();applyNight();renderStatus()};
$("#bAmb").onclick=()=>{ambGuard=Date.now()+1500;setAmbient(!ambient,true)};

let rz;addEventListener("resize",()=>{clearTimeout(rz);rz=setTimeout(layout,150)});
addEventListener("storage",e=>{if(e.key==="muralFinder.v1"){readLocal();if(cfg.src==="defter")renderBoard();renderTray();renderStatus()}});
addEventListener("online",renderStatus);addEventListener("offline",renderStatus);

window.__studio={get scene(){return scene},chars:()=>chars.map(c=>c.id+":"+c.state+(c.offstage?"(dışarıda)":"")+" q"+c.queue.length),SCENES};
/* başlat */
readLocal();applyNight();applyPriv();renderTop();renderTray();renderBoard();renderStatus();
loadWeather();askLocation();setInterval(loadWeather,30*60e3);
if(new URLSearchParams(location.search).has("ambiyans")){ambGuard=Date.now()+4000;setTimeout(()=>setAmbient(true,false),500)}
setInterval(()=>{renderTop()},1000);
setInterval(()=>{applyNight();renderStatus()},60e3);
setInterval(async()=>{readLocal();await readCloud();if(cfg.src==="defter")renderBoard();renderTray();renderStatus()},5*60e3);
readCloud().then(()=>{if(sync.mode==="bulut"){if(cfg.src==="defter")renderBoard();renderTray()}renderStatus()});

requestAnimationFrame(()=>{
  layout();
  const at=(vi,hi)=>()=>{const x=G.V[Math.min(vi,G.V.length-1)],y=G.H[Math.min(hi,G.H.length-1)];return nearestNode(x,y)};
  const homes={mudur:at(0,0),ressam:at(9,0),arastirmaci:at(3,2),yaramaz:at(2,1),teknik:at(9,2),tembel:at(0,2)};
  Object.keys(homes).forEach(id=>{const c=new Char(id,homes[id]);C[id]=c;chars.push(c)});
  boss=C.mudur;
  chars.forEach(c=>{c.reset();c.relayout()});
  chars.forEach((c,k)=>setTimeout(()=>c.loop(),k*400));
  director();renderStatus();
  requestAnimationFrame(frame);
});
})();
