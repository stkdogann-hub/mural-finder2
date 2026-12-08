/* Living Studio — Blender 3D varlıklarıyla çizim katmanı (v3, PixiJS).
   Karakter mantığı (yol bulma, olaylar, sahneler) studio.js'te kalır; bu dosya:
   - sabit 16:9 sahneyi kurar (1920x1080 tasarım pikseli, ekrana ölçeklenir) ve kartları
     Blender arka planıyla AYNI yerleşim planına (3d/yerlesim.js) göre yerleştirir,
   - proje başlıklarını kesmeden sığdırır (en fazla 3 satır, dinamik yazı boyu),
   - Blender'da render edilmiş sprite'ları oynatır: 8 yön, yumuşak dönüş, bakış yönü
     (yürürken gidiş yönüne, çalışırken karta, konuşurken karşısındakine; tıklanınca kameraya),
     karakterlerin birbirinin içinden geçmemesi için yumuşak itme.
   Pixi ya da görseller yüklenemezse eski SVG çizimle devam eder. ?3d=0 ile kapatılır. */
(function(){
  const ROOT="3d/";
  const ROLES=["mudur","ressam","arastirmaci","yaramaz","teknik","tembel"];
  const NOTE_COL={aktif:"sari",acil:"pembe",tamam:"yesil",tasarim:"mavi",bekliyor:"turuncu",askida:"krem"};
  const VARS=["raptiyeli","bantli","duz","kivrik","buruskun","raptiyeli","duz","bantli"];
  const DIR8=["d","gd","g","gb","b","kb","k","kd"]; // ekran açısı 0=doğu, +45° adımlar (y aşağı)
  const url=new URLSearchParams(location.search);
  if(url.get("3d")==="0")return;
  const L=window.LS_YERLESIM;
  const R3D={ready:false,k:1,noteFor,notePath};
  window.R3D=R3D;

  function noteFor(id,durum){let h=0;for(const ch of String(id))h=(h*31+ch.charCodeAt(0))>>>0;
    return{renk:NOTE_COL[durum]||"sari",tur:VARS[h%VARS.length]}}
  function notePath(id,durum){const n=noteFor(id,durum);return`${ROOT}notlar/${n.renk}_${n.tur}.webp`}

  /* ---------- sabit 16:9 sahne ---------- */
  const U=L?L.px_per_cm:12;
  const wide=()=>window.innerWidth>=1000&&window.innerHeight>=560;
  if(L&&wide()){
    R3D.fix={chw:Math.round(L.kartlar.kenar*U*0.2),gap:L.koridor_yari_cm*U,doorLane:L.kapi_koridoru};
    document.documentElement.classList.add("r3d-fix-html");
    const apply=()=>{document.body.classList.add("r3d-fix");
      R3D.k=Math.min(window.innerWidth/1920,window.innerHeight/1080);
      document.body.style.setProperty("--k",R3D.k)};
    if(document.body)apply();else document.addEventListener("DOMContentLoaded",apply);
    window.addEventListener("resize",()=>{R3D.k=Math.min(window.innerWidth/1920,window.innerHeight/1080);document.body.style.setProperty("--k",R3D.k);if(R3D.onResize)R3D.onResize()});
  }

  // studio.js kartları her çizdiğinde: yerleşim planındaki yerlerine koy, başlıkları sığdır
  R3D.afterBoard=function(board){
    if(!R3D.fix)return;
    const K=L.kartlar,top0=L.sahne_alani.y[0];
    [...board.children].forEach((el,i)=>{
      const col=i%K.x.length,row=Math.floor(i/K.x.length);
      if(row>=K.y.length){el.style.display="none";return}
      el.style.left=(K.x[col]*U)+"px";el.style.top=((K.y[row]-top0)*U)+"px";
      fitCard(el);
    });
  };
  function fitCard(el){
    const h3=el.querySelector("h3");if(!h3)return;
    const lh=1.02;let fs=29;
    h3.style.fontSize=fs+"px";
    // en fazla 3 satır; kart içeriği taşmasın
    const fits=()=>{const lines=h3.scrollHeight/(fs*lh);return lines<=3.05&&el.scrollHeight<=el.clientHeight+1&&h3.scrollWidth<=h3.clientWidth+1};
    let guard=0;while(!fits()&&fs>15&&guard++<40){fs-=1;h3.style.fontSize=fs+"px"}
  }

  /* ---------- yükleme ---------- */
  function loadScript(src){return new Promise((res,rej)=>{const s=document.createElement("script");s.src=src;s.onload=res;s.onerror=rej;document.head.appendChild(s)})}
  function loadImg(src){return new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=src})}

  async function start(){
    const manifest=await (await fetch(ROOT+"manifest.json",{cache:"no-cache"})).json();
    const bgOk=manifest.arka_plan?await loadImg(ROOT+manifest.arka_plan).then(()=>true,()=>false):false;
    if(bgOk){document.body.classList.add("r3d-bg");document.documentElement.style.setProperty("--masa",`url("${ROOT+manifest.arka_plan}")`);
      document.body.style.setProperty("--masa",`url("${ROOT+manifest.arka_plan}")`);
      const bs=document.body.style;
      if(manifest.arka_plan_bos)bs.setProperty("--masa-bos",`url("${ROOT+manifest.arka_plan_bos}")`);
      if(manifest.arka_plan_gece_bos)bs.setProperty("--masa-bos-gece",`url("${ROOT+manifest.arka_plan_gece_bos}")`);
      if(manifest.arka_plan_gece){loadImg(ROOT+manifest.arka_plan_gece).then(()=>document.body.style.setProperty("--masa-gece",`url("${ROOT+manifest.arka_plan_gece}")`),()=>{})}}
    if(!window.PIXI)await loadScript("vendor/pixi.min.js");
    const PIXI=window.PIXI;
    const host=document.getElementById("chars"),stage=document.getElementById("stage");
    const M=240; // karakterler sahne kenarından taşabilsin
    const res=()=>Math.min(3,(window.devicePixelRatio||1)*(R3D.fix?Math.max(.5,R3D.k):1));
    const app=new PIXI.Application();
    await app.init({backgroundAlpha:0,width:stage.clientWidth+2*M,height:stage.clientHeight+2*M,antialias:true,autoDensity:true,resolution:res(),powerPreference:"low-power"});
    app.canvas.className="pixi";app.canvas.style.left=app.canvas.style.top=(-M)+"px";host.prepend(app.canvas);
    const fit=()=>{app.renderer.resolution=res();app.renderer.resize(stage.clientWidth+2*M,stage.clientHeight+2*M)};
    R3D.onResize=fit;window.addEventListener("resize",fit);
    const world=new PIXI.Container();world.sortableChildren=true;world.position.set(M,M);app.stage.addChild(world);

    const atlases={};
    await Promise.all(ROLES.map(async r=>{try{
      const a=await (await fetch(`${ROOT}sprites/${r}.json`)).json();
      const sheets=await Promise.all(a.meta.sheets.map(s=>PIXI.Assets.load(ROOT+"sprites/"+s)));
      const tex={};
      for(const[name,f]of Object.entries(a.frames)){const fr=f.frame;
        tex[name]=new PIXI.Texture({source:sheets[f.sheet].source,frame:new PIXI.Rectangle(fr.x,fr.y,fr.w,fr.h)})}
      const anims={};for(const[k,list]of Object.entries(a.animations))anims[k]=list.map(n=>tex[n]);
      atlases[r]={meta:a.meta,anims,loop:a.dongu,fps:a.fps};
    }catch(e){console.warn("sprite yok:",r,e)}}));
    if(!Object.keys(atlases).length)throw new Error("hiç sprite yüklenemedi");

    const sprites=new Map();R3D._sprites=sprites;
    function spriteFor(c){
      let s=sprites.get(c);if(s)return s;
      const A=atlases[c.id];if(!A)return null;
      s=new PIXI.AnimatedSprite(A.anims.bekle_g);s.anchor.set(A.meta.ayak[0]/A.meta.hucre[0],A.meta.ayak[1]/A.meta.hucre[1]);
      s.animationSpeed=A.fps/60;s.play();
      Object.assign(s,{_key:"",_A:A,_px:c.x,_py:c.y,_head:Math.PI/2,_want:Math.PI/2,_ox:0,_oy:0});
      world.addChild(s);sprites.set(c,s);c.el.classList.add("r3d-on");return s}

    const has=(s,k)=>!!s._A.anims[k];
    function dir8(a){return DIR8[((Math.round(a/(Math.PI/4))%8)+8)%8]}
    function dir4(a){return["d","g","b","k"][((Math.round(a/(Math.PI/2))%4)+4)%4]}
    function angTo(ax,ay,bx,by){return Math.atan2(by-ay,bx-ax)}
    function nearestCard(c){let best=null,bd=1e9;
      for(const g of (G().cards||[])){const dx=Math.max(g.x-c.x,0,c.x-(g.x+g.w)),dy=Math.max(g.y-c.y,0,c.y-(g.y+g.h));const d=Math.hypot(dx,dy);
        if(d<bd){bd=d;best=g}}return bd<(G().chw||40)*2.2?best:null}
    function nearestChar(c,chars){let best=null,bd=1e9;for(const o of chars){if(o===c||o.offstage)continue;const d=Math.hypot(o.x-c.x,o.y-c.y);if(d<bd){bd=d;best=o}}return bd<(G().chw||40)*4?best:null}
    let Gref=null;const G=()=>Gref||{};

    // durumdan animasyon + bakış hedefi
    function choose(c,s,chars,moving,now){
      const cl=c.el.classList,st=c.state,p=c.props||"";
      if(c.camUntil&&now<c.camUntil)return["kamera",null]; // tıklama: her durumda yukarı (izleyene) bakar
      if(cl.contains("lie")||st==="Sleeping")return["uyu",null];
      if(moving)return[cl.contains("run")?"kos":/note/.test(p)?"tasi":"yuru","move"];
      if(st==="Celebrating")return[cl.contains("jump")?"zipla":"kutla",null];
      if(cl.contains("shake"))return["panik",null];
      if(st==="Reacting")return["hizala","card"];
      if(st==="Interacting")return["konus","char"];
      if(st==="Working"){
        if(/ext/.test(p))return["sondur","card"];
        if(/brush|palette/.test(p))return["eskiz","card"];
        if(/laptop/.test(p))return["otur","card"];
        if(/mug|cup/.test(p))return["kahve","card"];
        return["incele","card"]}
      if(cl.contains("jump"))return["zipla",null];
      if(/mug|cup/.test(p))return["kahve",null];
      return["bekle",null];
    }

    let lastT=performance.now();
    R3D.frame=function(chars,Gnow){
      Gref=Gnow;
      const now=performance.now(),dt=Math.min(100,now-lastT)/1000;lastT=now;
      const sc=R3D.fix?(U/24):(Gnow.chw/(10*12));   // sprite 24 px/cm, sahne 12 px/cm
      const night=document.body.classList.contains("night");
      // 1) karakterler birbirinin içinden geçmesin: görüntüde yumuşak itme
      const live=chars.filter(c=>!c.offstage);
      const R=(Gnow.chw||40)*0.85;
      for(const c of live){const s=spriteFor(c);if(!s)continue;s._tx=0;s._ty=0}
      for(let i=0;i<live.length;i++)for(let j=i+1;j<live.length;j++){
        const a=live[i],b=live[j],sa=sprites.get(a),sb=sprites.get(b);if(!sa||!sb)continue;
        const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||0.01;
        if(d<R){const push=(R-d)/2,nx=dx/d,ny=dy/d;sa._tx-=nx*push;sa._ty-=ny*push;sb._tx+=nx*push;sb._ty+=ny*push}}
      for(const c of chars){const s=spriteFor(c);if(!s)continue;
        const dx=c.x-s._px,dy=c.y-s._py,moved=Math.hypot(dx,dy);
        const moving=c.path&&c.path.length>0&&moved>0.05;
        s._px=c.x;s._py=c.y;
        const[base,look]=choose(c,s,chars,moving,now);
        // 2) bakış yönü
        if(look==="move"&&moved>0.05)s._want=Math.atan2(dy,dx);
        else if(look==="card"){const g=nearestCard(c);if(g)s._want=angTo(c.x,c.y,Math.min(Math.max(c.x,g.x+g.w*.2),g.x+g.w*.8),Math.min(Math.max(c.y,g.y+g.h*.2),g.y+g.h*.8))}
        else if(look==="char"){const o=nearestChar(c,chars);if(o)s._want=angTo(c.x,c.y,o.x,o.y)}
        // 3) yumuşak dönüş (en kısa yönden, saniyede ~5 rad)
        let da=s._want-s._head;da=Math.atan2(Math.sin(da),Math.cos(da));
        const maxT=5.2*dt;s._head+=Math.abs(da)<maxT?da:Math.sign(da)*maxT;
        let d=has(s,base+"_g")&&!has(s,base+"_gd")?(has(s,base+"_d")?dir4(s._head):"g"):dir8(s._head);
        let key=base+"_"+d;if(!has(s,key))key=has(s,base+"_g")?base+"_g":"bekle_"+dir8(s._head);
        if(key!==s._key){
          const sameBase=s._key&&s._key.split("_")[0]===base,fi=s.currentFrame;
          s.textures=s._A.anims[key];s.loop=s._A.loop[key]!==false;
          if(sameBase&&s.loop)s.gotoAndPlay(fi%s.textures.length);else s.gotoAndPlay(0);s._key=key}
        // 4) itme ofsetini yumuşat
        s._ox+=((s._tx||0)-s._ox)*Math.min(1,dt*6);s._oy+=((s._ty||0)-s._oy)*Math.min(1,dt*6);
        s.position.set(c.x+s._ox,c.y+s._oy);s.zIndex=c.y;s.scale.set(sc);
        s.alpha+=((c.offstage?0:1)-s.alpha)*Math.min(1,dt*5);
        s.tint=night?0xd9d2c8:0xffffff;
        const spd=moving&&c.v?Math.max(.6,Math.min(1.4,c.v/((Gnow.chw||40)*1.45))):1;
        s.animationSpeed=(s._A.fps/60)*(base==="kos"?1.3:1)*(night&&!moving?.8:1)*(moving?spd:1);
      }
    };
    document.body.classList.add("r3d");
    R3D.ready=true;
    window.dispatchEvent(new Event("r3d-hazir"));
  }
  const go=()=>start().catch(e=>{console.warn("3B katman açılamadı, 2B çizimle devam:",e);document.body.classList.remove("r3d");R3D.frame=null});
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",go);else go();
})();
