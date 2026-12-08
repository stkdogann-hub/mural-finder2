/* LIVING STUDIO — 6 özgün karakter (SVG)
   Kullanıcının referans görselindeki dil: büyük beyaz yuvarlak kafa, kalın siyah kontur,
   yana bakan sade yüz (iki nokta göz + küçük ağız), renkli şapka/kapüşon, küçük gövde,
   sırt çantası, çubuk kol ve bacaklar, heyecanlanınca sarı hareket çizgileri.
   (0,0) = ayakların bastığı nokta. Yüz sağa bakar; sola yürürken SVG aynalanır.
*/
(function(){
const INK='#1e1914';
const S=`stroke="${INK}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"`;
const S2=`stroke="${INK}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"`;
const shadow='<ellipse class="shadow" cx="4" cy="1" rx="15" ry="4.2"/>';
// bacaklar: ince çizgi + küçük siyah ayak
const legs=(shoe=INK)=>`<g class="legs">
  <g class="foot fl"><path d="M-3.5,-9 L-4.5,-2.5" fill="none" ${S}/><ellipse cx="-5" cy="-1.6" rx="3.4" ry="2" fill="${shoe}" ${S2}/></g>
  <g class="foot fr"><path d="M3.5,-9 L4.5,-2.5" fill="none" ${S}/><ellipse cx="5.6" cy="-1.6" rx="3.4" ry="2" fill="${shoe}" ${S2}/></g></g>`;
// gövde: küçük yuvarlatılmış dikdörtgen
const torso=(c,w=8.5,top=-23,bot=-8)=>`<path class="torso" d="M${-w},${bot} L${-w},${top+4} Q${-w},${top} ${-w+4},${top} L${w-4},${top} Q${w},${top} ${w},${top+4} L${w},${bot} Z" fill="${c}" ${S}/>
  <path d="M${-w},${bot} L${-w},${top+4} Q${-w},${top} ${-w+4},${top} L${w-4},${top} Q${w},${top} ${w},${top+4} L${w},${bot} Z" fill="url(#ls3d)" stroke="none"/>`;
// kollar: çubuk + küçük el
const arms=(y=-19)=>`<g class="arm al"><path d="M-8,${y} L-14,${y+7}" fill="none" ${S}/><circle cx="-14.5" cy="${y+7.5}" r="2.1" fill="#fff" ${S2}/></g>
  <g class="arm ar"><path d="M8,${y} L14,${y+7}" fill="none" ${S}/><circle cx="14.5" cy="${y+7.5}" r="2.1" fill="#fff" ${S2}/></g>`;
// büyük beyaz kafa
const HY=-38, HR=15;
const head=(fill='#fbf8f2')=>`<circle class="face" cx="0" cy="${HY}" r="${HR}" fill="${fill}" ${S}/><circle cx="0" cy="${HY}" r="${HR}" fill="url(#ls3d)" stroke="none"/>`;
// beyzbol şapkası: kubbe + sağa uzanan siper
const cap=(c,brim)=>`<path d="M-14.6,${HY-3} A15,15 0 0 1 13.8,${HY-6} L23,${HY-5} Q22,${HY-1.5} 14.5,${HY-2} L-14.6,${HY-3} Z" fill="${c}" ${S}/>
  <path d="M13.8,${HY-6} L14.5,${HY-2}" stroke="${INK}" stroke-width="1.6"/>${brim?`<path d="M14.5,${HY-2} L23,${HY-5}" stroke="${brim}" stroke-width="2"/>`:""}`;
// yüz: yana dönük, iki nokta göz + küçük ağız
function eyes(y=HY+1){return `
 <g class="fx n"><circle cx="4" cy="${y}" r="1.7" fill="${INK}"/><circle cx="10" cy="${y}" r="1.7" fill="${INK}"/></g>
 <g class="fx s" fill="none" stroke="${INK}" stroke-width="1.7" stroke-linecap="round"><path d="M2.4,${y} q1.6,1.4 3.2,0"/><path d="M8.4,${y} q1.6,1.4 3.2,0"/></g>
 <g class="fx w"><circle cx="4" cy="${y}" r="2.6" fill="#fff" stroke="${INK}" stroke-width="1.4"/><circle cx="10" cy="${y}" r="2.6" fill="#fff" stroke="${INK}" stroke-width="1.4"/><circle cx="4.4" cy="${y}" r="1.1" fill="${INK}"/><circle cx="10.4" cy="${y}" r="1.1" fill="${INK}"/></g>
 <g class="fx h" fill="none" stroke="${INK}" stroke-width="1.7" stroke-linecap="round"><path d="M2.4,${y+.8} q1.6,-2.4 3.2,0"/><path d="M8.4,${y+.8} q1.6,-2.4 3.2,0"/></g>`}
function mouth(y=HY+7,n){return `
 <g class="mx n">${n||`<path d="M5,${y} q2,1.4 4,0" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>`}</g>
 <g class="mx s"><path d="M5.5,${y} h3" stroke="${INK}" stroke-width="1.5" stroke-linecap="round"/></g>
 <g class="mx w"><ellipse cx="7" cy="${y+.4}" rx="1.6" ry="2" fill="${INK}"/></g>
 <g class="mx h"><path d="M4,${y-.6} q3,4 6,0 z" fill="#b5432f" stroke="${INK}" stroke-width="1.2"/></g>`}
// sarı hareket çizgileri (heyecan, koşu)
const marks=`<g class="marks" fill="none" stroke-linecap="round">
  <g stroke="${INK}" stroke-width="4.2"><path d="M-20,-58 l-3,-4"/><path d="M-24,-46 l-5,-1"/><path d="M19,-58 l3,-4"/><path d="M24,-47 l5,-1"/></g>
  <g stroke="#f7d21e" stroke-width="2.2"><path d="M-20,-58 l-3,-4"/><path d="M-24,-46 l-5,-1"/><path d="M19,-58 l3,-4"/><path d="M24,-47 l5,-1"/></g></g>`;
const pack=c=>`<rect x="-14.5" y="-22" width="7" height="12" rx="3" fill="${c}" ${S2}/>`;
const wrap=inner=>`<svg class="ch-svg" viewBox="-34 -66 68 74" aria-hidden="true">${shadow}${inner}</svg>`;
const K={};

// MÜDÜR — kel beyaz kafa, ince gözlük, beyaz gömlek, kırmızı kravat, kahve kupası / dizüstü
K.mudur={ad:"Müdür",en:"The Boss",svg:wrap(`${legs()}<g class="bodyg">
  ${torso('#ffffff',10,-23,-8)}
  <path d="M-1.6,-22 h3.2 l-.6,1.6 l1.3,7 l-2.1,2.2 l-2.1,-2.2 l1.3,-7 z" fill="#d42e26" stroke="${INK}" stroke-width="1"/>
  ${arms()}${head()}
  <g fill="none" stroke="${INK}" stroke-width="1.5"><circle cx="4" cy="${HY+1}" r="3.3"/><circle cx="10.6" cy="${HY+1}" r="3.3"/><path d="M7.3,${HY+1} h0.1 M.7,${HY+1} l-5,-1.4"/></g>
  ${eyes()}${mouth()}${marks}
  <g class="prop p-mug"><rect x="13" y="-17" width="7.5" height="8" rx="1.6" fill="#fff" ${S2}/><path d="M20.5,-15 q3.2,2 0,4.4" fill="none" ${S2}/>
    <g class="steam"><path d="M15,-21 q-1.4,-3 0,-6 M18.2,-21 q1.4,-3 0,-6" stroke="rgba(80,70,60,.6)" stroke-width="1.3" fill="none" stroke-linecap="round"/></g></g>
  <g class="prop p-clip"><path d="M-24,-16 L-10,-18 L-9,-9 L-23,-7 Z" fill="#3a3d44" ${S2}/><path d="M-22,-15 L-11,-16.6 L-10.4,-11 L-21.4,-9.6 Z" fill="#7d8b9c"/></g>
 </g>`)};

// RESSAM — mor şapka, beyaz gömlek üstünde boya lekeleri, mor çanta, fırça
K.ressam={ad:"Ressam",en:"The Artist",svg:wrap(`${legs()}<g class="bodyg">
  ${pack('#8b5cc4')}${torso('#fbf8f2',8.5)}
  <circle cx="-3" cy="-16" r="1.6" fill="#e2574c"/><circle cx="2.5" cy="-13" r="1.4" fill="#3f7fd0"/><circle cx="1" cy="-19" r="1.2" fill="#f2c14e"/>
  ${arms()}${head()}${cap('#8b5cc4')}
  ${eyes()}${mouth()}${marks}
  <g class="prop p-brush"><path d="M14,-11 l8,-11" ${S2}/><path d="M22,-22 l2.6,-3.6" stroke="#e2574c" stroke-width="4" stroke-linecap="round"/></g>
  <g class="prop p-palette"><path d="M-27,-12 q0,-7 8,-7 q6,0 6,4 q-3,0 -2,3 q2,4 -4,4 q-8,1 -8,-4 z" fill="#e8cf9e" ${S2}/><circle cx="-23" cy="-13" r="1.3" fill="#e2574c"/><circle cx="-20" cy="-16" r="1.3" fill="#4aa06a"/><circle cx="-17" cy="-13.5" r="1.3" fill="#3f7fd0"/></g>
 </g>`)};

// ARAŞTIRMACI — yeşil şapka, kalın siyah gözlük, yeşil gövde, tablet + büyüteç
K.arastirmaci={ad:"Araştırmacı",en:"The Scout",svg:wrap(`${legs()}<g class="bodyg">
  ${pack('#9a6a3c')}${torso('#5fb34e',8.5)}
  ${arms()}${head()}${cap('#5fb34e')}
  <g fill="#fff" stroke="${INK}" stroke-width="2.2"><rect x="0" y="${HY-2}" width="7" height="5.6" rx="1.6"/><rect x="8.4" y="${HY-2}" width="7" height="5.6" rx="1.6"/></g><path d="M7,${HY} h1.4 M0,${HY} l-6,-1" stroke="${INK}" stroke-width="2"/>
  ${eyes(HY+.8)}${mouth(HY+8)}${marks}
  <g class="prop p-lens"><path d="M14,-11 l5,-6" ${S2}/><circle cx="22" cy="-20" r="4.6" fill="rgba(200,230,255,.75)" ${S2}/><path class="glint" d="M20.2,-21.8 q1.4,-1.4 3,-.8" stroke="#fff" stroke-width="1.2" fill="none"/></g>
  <g class="prop p-note"><g transform="translate(0,-62) rotate(-6)"><rect x="-7" y="-7" width="14" height="14" rx="1" fill="#fbe27a" ${S2}/><path d="M-4,-2 h8 M-4,1.5 h6" stroke="${INK}" stroke-width="1"/></g></g>
 </g>`)};

// YARAMAZ — turuncu kapüşon (kafanın üst yarısı turuncu), turuncu gövde, kahverengi çanta, muzip
K.yaramaz={ad:"Yaramaz",en:"The Troublemaker",svg:wrap(`${legs()}<g class="bodyg">
  ${pack('#8a5a33')}${torso('#f28a22',8.5)}
  <path d="M-2,-21 v5 M2,-21 v5" stroke="#fff3d6" stroke-width="1.4" stroke-linecap="round"/>
  ${arms()}${head()}
  <path d="M-15,${HY+2} A15,15 0 0 1 15,${HY-1} Q8,${HY-3} 2,${HY-3} Q-6,${HY-2} -15,${HY+2} Z" fill="#f28a22" ${S}/>
  <path d="M2,${HY-.5} l4,1.6 M13,${HY-1.5} l-3.6,1.6" stroke="${INK}" stroke-width="1.7" stroke-linecap="round"/>
  ${eyes(HY+2.5)}
  ${mouth(HY+8.5,`<path d="M4,${HY+8} q3,3 6.4,-1" fill="none" stroke="${INK}" stroke-width="1.7" stroke-linecap="round"/>`)}${marks}
  <g class="prop p-plane"><path d="M14,-22 l13,-4 l-9,7 z" fill="#fff" ${S2}/></g>
  <g class="prop p-match"><path d="M14,-11 l6,-8" stroke="#d9b37c" stroke-width="2.2" stroke-linecap="round"/><circle cx="20.5" cy="-19.5" r="2.1" fill="#c2402f"/></g>
 </g>`)};

// TEKNİK ELEMAN — mavi şapka, beyaz gömlek + mavi tulum, alet çantası
K.teknik={ad:"Teknik Eleman",en:"The Fixer",svg:wrap(`${legs()}<g class="bodyg">
  ${pack('#2f6fc0')}${torso('#fbf8f2',8.5)}
  <path d="M-8.5,-15 h17 v7 h-17 z" fill="#2f6fc0" stroke="${INK}" stroke-width="1.8"/><path d="M-5,-15 l1,-7 M5,-15 l-1,-7" stroke="#2f6fc0" stroke-width="2.6"/>
  ${arms()}${head()}${cap('#2f6fc0')}
  ${eyes()}${mouth()}${marks}
  <g class="prop p-box"><rect x="12" y="-12" width="12" height="8" rx="1.4" fill="#d8443a" ${S2}/><path d="M15.5,-12 v-2.5 h5 v2.5" fill="none" ${S2}/></g>
  <g class="prop p-ext"><rect x="13" y="-23" width="7" height="14" rx="3" fill="#d8352a" ${S2}/><path d="M16.5,-23 v-3 h5 l3,-2" fill="none" ${S2}/></g>
  <g class="prop p-tape"><circle cx="-19" cy="-12" r="4.6" fill="#f3efe4" ${S2}/><circle cx="-19" cy="-12" r="1.8" fill="#fff" stroke="${INK}" stroke-width="1"/></g>
 </g>`)};

// TEMBEL — lila bere, bol lila tişört, pembe terlik, yastık
K.tembel={ad:"Tembel",en:"The Sleeper",svg:wrap(`${legs('#f5a3b7')}<g class="bodyg">
  ${torso('#b9a6e2',10.5,-23,-7)}
  ${arms(-18)}${head()}
  <path d="M-14.6,${HY-3} A15,15 0 0 1 14.6,${HY-3} Q0,${HY-7} -14.6,${HY-3} Z" fill="#9c86d4" ${S}/><circle cx="0" cy="${HY-16}" r="2.6" fill="#9c86d4" ${S2}/>
  <g class="fx n"><path d="M2.4,${HY+1} h3.6 M8.4,${HY+1} h3.6" stroke="${INK}" stroke-width="1.9" stroke-linecap="round"/></g>
  ${eyes().replace('<g class="fx n">','<g class="fx n-x" style="display:none">')}
  ${mouth()}${marks}
  <g class="prop p-pillow"><rect x="-28" y="-19" width="14" height="9" rx="4" fill="#fff" ${S2}/></g>
  <g class="prop p-laptop"><path d="M-10,-15 L10,-15 L11,-5 L-11,-5 Z" fill="#3a3d44" ${S2}/><path d="M-8,-13.5 L8,-13.5 L8.6,-7 L-8.6,-7 Z" fill="#7d8b9c"/></g>
  <g class="prop p-cup"><rect x="13" y="-16" width="7" height="8" rx="1.5" fill="#fff" ${S2}/></g>
 </g>`)};

if(!document.getElementById('ls3d-defs')){const d=document.createElement('div');d.id='ls3d-defs';d.style.cssText='position:absolute;width:0;height:0;overflow:hidden';
d.innerHTML='<svg width="0" height="0"><defs><radialGradient id="ls3d" cx="32%" cy="26%" r="85%"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".4" stop-color="#fff" stop-opacity="0"/><stop offset=".8" stop-color="#5a3a1a" stop-opacity=".10"/><stop offset="1" stop-color="#5a3a1a" stop-opacity=".22"/></radialGradient></defs></svg>';
(document.body||document.documentElement).appendChild(d)}
window.STUDIO_KARAKTERLER=K;
})();
