const {chromium}=require('playwright');
const O='#1d1433',F='#9b6cf5',FD='#7d4ddb',L='#f1e8ff',st=`stroke="${O}" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"`;
function eyes(m){
 const e=(x,r,p,dx=0,dy=0)=>`<circle cx="${x}" cy="205" r="${r}" fill="#fff" ${st}/><circle cx="${x+dx}" cy="${205+dy}" r="${p}" fill="${O}"/><circle cx="${x+dx+p*.35}" cy="${205+dy-p*.4}" r="${p*.35}" fill="#fff"/>`;
 const two=(...a)=>e(140,...a)+e(260,...a);
 if(m=='feliz')return `<path d="M105 212q35-46 70 0M225 212q35-46 70 0" fill="none" ${st} stroke-width="13"/>`;
 if(m=='panico')return two(46,11);
 if(m=='susp')return two(40,20,12,6)+`<path d="M94 203a46 46 0 0 1 92 0zM214 203a46 46 0 0 1 92 0z" fill="${F}"/><path d="M96 203h88M216 203h88" ${st}/>`;
 if(m=='choro')return two(42,28,0,2)+`<path d="M112 244q-16 40 4 52 22-10 10-48zM288 244q16 40-4 52-22-10-10-48z" fill="#6fd3ff" ${st} stroke-width="5"/>`;
 if(m=='raiva')return two(38,17)+`<path d="M92 158l92 34v-44H92zM308 158l-92 34v-44h92z" fill="${F}"/><path d="M96 162l84 32M304 162l-84 32" ${st} stroke-width="14"/>`;
 return two(42,27,3,0);}
function mouth(m){
 if(m=='panico')return `<ellipse cx="200" cy="287" rx="24" ry="27" fill="#7a1538" ${st}/><path d="M184 300q16-16 32 0-6 12-16 12t-16-12" fill="#ff7d9d"/>`;
 if(m=='choro')return `<path d="M176 290q24-26 48 0" fill="none" ${st}/>`;
 if(m=='raiva')return `<path d="M168 278h64l-8 24h-48z" fill="#fff" ${st}/><path d="M190 279v22M210 279v22" ${st} stroke-width="5"/>`;
 if(m=='susp')return `<path d="M178 284q20-8 42 4" fill="none" ${st}/>`;
 return `<path d="M172 262q14 14 28 0 14 14 28 0q-2 44-28 44t-28-44" fill="#7a1538" ${st}/><path d="M184 290q16-12 32 0-6 15-16 15t-16-15" fill="#ff7d9d"/>`;}
const body={base:F,terror:'#c22336',cozinha:'#fff',corrida:'#e8322e',espaco:'#e9eef8',detetive:'#b98a55'};
const hat={base:'',
 fone:`<path d="M62 200C40 52 360 52 338 200" fill="none" stroke="${O}" stroke-width="34"/><path d="M62 200C40 52 360 52 338 200" fill="none" stroke="#27e0c4" stroke-width="17"/><rect x="32" y="176" width="52" height="92" rx="24" fill="#27e0c4" ${st}/><rect x="316" y="176" width="52" height="92" rx="24" fill="#27e0c4" ${st}/>`,
 terror:`<path d="M132 112V52q68-24 136 0v60q-68-22-136 0z" fill="#c22336" ${st}/><path d="M132 112V88q68-22 136 0v24q-68-22-136 0z" fill="#ffd042" ${st}/>`,
 cozinha:`<path d="M136 112V78c-52-8-34-74 14-60 14-34 86-34 100 0 48-14 66 52 14 60v34q-64-20-128 0z" fill="#fff" ${st}/>`,
 corrida:`<path d="M58 190C50 20 350 20 342 190q-22-62-60-70-82-20-164 0-38 8-60 70z" fill="#e8322e" ${st}/><path d="M182 62h36v52h-36z" fill="#fff"/>`,
 espaco:'',
 detetive:`<path d="M124 108q4-84 42-76 34 14 68 0 38-8 42 76z" fill="#b98a55" ${st}/><path d="M124 104q76-26 152 0v-24q-76-24-152 0z" fill="${O}"/><path d="M72 122q128-52 256 0-128 26-256 0z" fill="#b98a55" ${st}/>`};
function cat(m='ok',o='base'){
 const pn=m=='panico',ear=pn?`<path d="M88 150L22 118l112-34zM312 150l66-32-112-34z" fill="${F}" ${st}/>`:
 `<path d="M72 160L66 34l98 60zM328 160l6-126-98 60z" fill="${F}" ${st}/><path d="M92 112l-3-38 32 21zM308 112l3-38-32 21z" fill="#ffa0c0"/>`;
 return `<path d="M270 430h36q92-10 70-92-8-22-26-8 6 50-54 52h-26" fill="${F}" ${st}/>
 <path d="M104 460q-12-150 96-150t96 150z" fill="${body[o]||F}" ${st}/>
 ${o=='base'||o=='fone'?`<path d="M148 460q-6-96 52-96t52 96z" fill="${L}"/>`:''}
 ${o=='terror'?`<circle cx="200" cy="425" r="8" fill="#ffd042"/>`:''}${o=='espaco'?`<rect x="164" y="402" width="72" height="40" rx="8" fill="#4a7dff" ${st} stroke-width="6"/>`:''}
 <ellipse cx="146" cy="452" rx="34" ry="21" fill="${F}" ${st}/><ellipse cx="254" cy="452" rx="34" ry="21" fill="${F}" ${st}/>
 ${ear}<ellipse cx="200" cy="215" rx="150" ry="122" fill="${F}" ${st}/>
 <path d="M200 97v32M172 101l5 24M228 101l-5 24" stroke="${FD}" stroke-width="12" stroke-linecap="round"/>
 <ellipse cx="200" cy="277" rx="62" ry="45" fill="${L}"/>
 <circle cx="92" cy="258" r="19" fill="#ff8fb8" opacity=".6"/><circle cx="308" cy="258" r="19" fill="#ff8fb8" opacity=".6"/>
 ${eyes(m)}${mouth(m)}<path d="M186 243h28l-14 16z" fill="#ff7d9d" ${st} stroke-width="6"/>
 <path d="M126 330q74 30 148 0" fill="none" stroke="${O}" stroke-width="30" stroke-linecap="round"/><path d="M126 330q74 30 148 0" fill="none" stroke="#ff3d81" stroke-width="15" stroke-linecap="round"/>
 <circle cx="200" cy="368" r="28" fill="#ffd042" ${st}/><path d="M192 354l22 14-22 14z" fill="${O}"/>
 ${hat[o]||''}${o=='espaco'?`<ellipse cx="200" cy="196" rx="186" ry="172" fill="#9fd8ff" opacity=".2"/><ellipse cx="200" cy="196" rx="186" ry="172" fill="none" stroke="#fff" stroke-width="14"/><path d="M58 130q28-62 84-84" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" opacity=".8"/>`:''}`;}
const wrap=(x,y,s,c)=>`<g transform="translate(${x} ${y}) scale(${s})">${c}</g>`;
const T=(x,y,s,t,f='#fff')=>`<text x="${x}" y="${y}" font-family="Inter" font-weight="900" font-size="${s}" text-anchor="middle" fill="${f}">${t}</text>`;
const perfil=`<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080"><defs><radialGradient id="g"><stop offset="0" stop-color="#ffe26b"/><stop offset="1" stop-color="#ffb52e"/></radialGradient></defs><rect width="1080" height="1080" fill="url(#g)"/>${wrap(110,130,2.15,cat('ok','fone'))}</svg>`;
const ex=[['ok','Animado'],['feliz','Feliz'],['panico','Pânico'],['susp','Desconfiado'],['choro','Drama'],['raiva','Raiva']];
const ro=[['ok','fone','Padrão'],['panico','terror','Terror'],['feliz','cozinha','Cozinha'],['raiva','corrida','Corrida'],['ok','espaco','Espaço'],['susp','detetive','Mistério']];
let s=`<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1420"><rect width="1600" height="1420" fill="#2a1c4d"/>${T(800,105,76,'MIAU PLAY','#ffd042')}${T(800,185,34,'Expressões')}${T(800,810,34,'Roupas para cada tipo de jogo')}`;
ex.forEach(([m,n],i)=>{const x=40+i*256;s+=`<rect x="${x}" y="215" width="240" height="500" rx="28" fill="#3b2968"/>`+wrap(x+8,320,.56,cat(m))+T(x+120,675,28,n)});
ro.forEach(([m,o,n],i)=>{const x=40+i*256;s+=`<rect x="${x}" y="840" width="240" height="500" rx="28" fill="#3b2968"/>`+wrap(x+8,945,.56,cat(m,o))+T(x+120,1300,28,n)});
s+='</svg>';
(async()=>{const b=await chromium.launch();const go=async(svg,w,h,f)=>{const p=await b.newPage({viewport:{width:w,height:h}});await p.setContent(`<body style="margin:0;background:transparent">${svg}`);await p.screenshot({path:'miau/'+f,omitBackground:true})};
await Promise.all([go(perfil,1080,1080,'miau_play_perfil.png'),go(s,1600,1420,'miau_play_personagem.png')]);await b.close()})();
