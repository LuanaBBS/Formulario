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

const shut={ok:'<path d="M172 266q14 16 28 0 14 16 28 0" fill="none" '+st+'/>',susp:null,medo:'<ellipse cx="200" cy="284" rx="13" ry="12" fill="#7a1538" '+st+'/>'};
const _m=mouth,_e=eyes;let T=0,B=0;
mouth=m=>m=='panico'?(T?_m(m):shut.medo):m=='susp'?(T?_m('ok'):_m(m)):(T?_m('ok'):shut.ok);
eyes=m=>B&&m!='feliz'&&m!='panico'?`<path d="M104 210h72M224 210h72" ${st}/>`:_e(m);

const bg=`<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="720"><defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="#5a1580"/><stop offset=".5" stop-color="#2b1260"/><stop offset="1" stop-color="#2436c9"/></linearGradient><radialGradient id="p"><stop offset="0" stop-color="#ff3da8" stop-opacity=".75"/><stop offset="1" stop-color="#ff3da8" stop-opacity="0"/></radialGradient><radialGradient id="q"><stop offset="0" stop-color="#27e0ff" stop-opacity=".6"/><stop offset="1" stop-color="#27e0ff" stop-opacity="0"/></radialGradient></defs>
<rect width="1080" height="720" fill="url(#g)"/><circle cx="150" cy="330" r="380" fill="url(#p)"/><circle cx="960" cy="300" r="380" fill="url(#q)"/>
<g stroke="#160b33" stroke-width="8"><rect x="40" y="300" width="210" height="16" fill="#3b1f6e"/><rect x="40" y="470" width="210" height="16" fill="#3b1f6e"/><rect x="60" y="225" width="34" height="75" fill="#ffd042"/><rect x="94" y="240" width="30" height="60" fill="#27e0c4"/><rect x="124" y="215" width="36" height="85" fill="#ff3d81"/><circle cx="205" cy="272" r="26" fill="#9b6cf5"/><rect x="70" y="400" width="130" height="70" rx="22" fill="#e9eef8"/><circle cx="104" cy="435" r="11" fill="#ff3d81"/><circle cx="166" cy="435" r="11" fill="#27e0c4"/></g>
<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M880 250l92 56-92 56z" stroke="#fff06a" stroke-width="26" opacity=".25"/><path d="M880 250l92 56-92 56z" stroke="#fff06a" stroke-width="11"/><circle cx="908" cy="306" r="104" stroke="#ff5fb8" stroke-width="26" opacity=".25"/><circle cx="908" cy="306" r="104" stroke="#ff5fb8" stroke-width="10"/></g>
<path d="M330 720V330q0-110 110-110h200q110 0 110 110v390z" fill="#1a1033" stroke="#0d0720" stroke-width="10"/><path d="M362 720V340q0-86 86-86M718 720V340q0-86-86-86" fill="none" stroke="#ff3d81" stroke-width="12"/></svg>`;
const mic=`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300"><path d="M300 270L150 190" stroke="#0d0720" stroke-width="26"/><rect x="70" y="60" width="96" height="150" rx="46" fill="#2a2440" stroke="#0d0720" stroke-width="10"/><path d="M78 118h80M78 148h80" stroke="#ff3d81" stroke-width="9"/></svg>`;
(async()=>{const b=await chromium.launch();const go=async(h,w,H,f)=>{const p=await b.newPage({viewport:{width:w,height:H}});await p.setContent(`<body style="margin:0;background:transparent">${h}`);await p.screenshot({path:f,omitBackground:true});await p.close()};
await go(bg,1080,720,'miau/bg.png');await go(mic,300,300,'miau/mic.png');
for(const [k,m] of [['ok','ok'],['feliz','feliz'],['susp','susp'],['medo','panico']])for(T=0;T<2;T++)for(B=0;B<2;B++)await go(`<svg xmlns="http://www.w3.org/2000/svg" width="560" height="686" viewBox="0 10 400 490">${cat(m,'fone')}</svg>`,560,686,`miau/f_${k}${T}${B}.png`);
await b.close()})();