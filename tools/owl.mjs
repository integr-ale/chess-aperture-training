// Draws the owl playing chess: the still symbol, the app icons and the moving launch screen.
import fs from 'fs';import {chromium} from 'playwright-core';
const S=process.env.SITE||'/home/claude/site/';
const quad=(u,v)=>{const y=98+30*v,l=31-19*v,r=109+19*v;return[(l+(r-l)*u).toFixed(1),y.toFixed(1)]};
let sq='';for(let j=0;j<3;j++)for(let i=0;i<6;i++)if((i+j)%2){const v=[0,.28,.6,1];const p=[quad(i/6,v[j]),quad((i+1)/6,v[j]),quad((i+1)/6,v[j+1]),quad(i/6,v[j+1])];sq+=`M${p.map(a=>a.join(' ')).join('L')}Z`}
const pawn=(x,y,c,s=1)=>`<g transform="translate(${x} ${y}) scale(${s})" fill="${c?'#1b2a33':'#fff'}" stroke="${c?'#dfe9ee':'#1b2a33'}" stroke-width="1.3" stroke-linejoin="round"><path d="M-5.500 0H5.500L2.600-9H-2.600Z"/><circle cy="-11.500" r="4"/></g>`;
const king=(x,y,s=1)=>`<g transform="translate(${x} ${y}) scale(${s})" fill="#1b2a33" stroke="#dfe9ee" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round"><path d="M0-24v7M-3-21.500h6"/><path d="M-6.500 0H6.500L4-8Q9-14 4-16.500Q1-17.500 0-15Q-1-17.500-4-16.500Q-9-14-4-8Z"/></g>`;
const knight=`<g fill="#fff" stroke="#1b2a33" stroke-width="1.5" stroke-linejoin="round"><path d="M-8 0H8.500C9-9 8-19 0-22L-1.500-25.500L-4.500-22C-8-19-10-15-11.500-11L-8-7.500L-2.500-10C-3-6-7-5-8 0Z"/><circle cx="-3.800" cy="-16.500" r=".9" fill="#1b2a33" stroke="none"/></g>`;
const owl=`<g transform="translate(20 0)"><path d="M12 14Q26 16 34 22Q50 17 66 22Q74 16 88 14Q86 28 89 44Q95 104 50 106Q5 104 11 44Q14 28 12 14Z" fill="#c98f52"/>
<path d="M11 50Q-1 78 18 96Q30 80 24 56Z" fill="#8f5c2e"/><path d="M50 62Q76 64 72 86Q66 102 50 102Q34 102 28 86Q24 64 50 62Z" fill="#f4dcb4"/>
<path d="M39 78q4 5 8 0M53 78q4 5 8 0M46 88q4 5 8 0" fill="none" stroke="#c98f52" stroke-width="3" stroke-linecap="round"/>
<circle cx="31" cy="45" r="21" fill="#f4dcb4"/><circle cx="69" cy="45" r="21" fill="#f4dcb4"/><circle cx="31" cy="45" r="15" fill="#fff"/><circle cx="69" cy="45" r="15" fill="#fff"/>
<g class="ey"><circle cx="33" cy="49" r="8.500" fill="#15110c"/><circle cx="67" cy="49" r="8.500" fill="#15110c"/><circle cx="36" cy="46" r="2.600" fill="#fff"/><circle cx="70" cy="46" r="2.600" fill="#fff"/></g>
<g class="ld" fill="#c98f52"><path d="M16 45a15 15 0 0 1 30 0v2a15 15 0 0 1-30 0Z"/><path d="M54 45a15 15 0 0 1 30 0v2a15 15 0 0 1-30 0Z"/></g>
<path d="M43 55h14L50 67Z" fill="#f08c2e"/>
<g fill="none" stroke="#15110c" stroke-width="3.400"><circle cx="31" cy="45" r="18.500"/><circle cx="69" cy="45" r="18.500"/><path d="M49 42q1-1 2 0M12.500 42L8 39M87.500 42L92 39" stroke-linecap="round"/></g>
<path class="gl" d="M20 38q4-7 11-7M58 38q4-7 11-7" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="2" stroke-linecap="round"/></g>`;
const board=`<path d="M31 98H109L128 128H12Z" fill="#b7c6cf"/><path d="${sq}" fill="#52707f"/><path d="M12 128H128V134H12Z" fill="#38505d"/>`;
const arm=`<g class="kn"><g transform="translate(84 119)">${knight}</g></g><g class="wg"><path d="M108 50Q121 66 111 84Q103 99 88 103Q82 104 83 99Q91 88 93 74Q96 58 108 50Z" fill="#8f5c2e"/><path d="M107 62Q108 78 97 91" fill="none" stroke="#c98f52" stroke-width="2" stroke-linecap="round" opacity=".7"/></g>`;
const art=`${owl}${board}${king(45,110,.8)}${pawn(68,107,1,.8)}${pawn(33,124,0)}${pawn(110,124,0)}${arm}`;
const still=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="6 6 128 132"><style>.ld{display:none}</style>${art}</svg>`;
fs.writeFileSync(S+'assets/owl.svg',still);
const small=c=>`<svg class="ol" viewBox="0 0 32 36"><path d="M6 4.500C8.400 7.400 11.600 8.300 16 8.300S23.600 7.400 26 4.500C27.700 9 28.300 13.300 28.300 18.500C28.300 27.600 23.500 32 16 32S3.700 27.600 3.700 18.500C3.700 13.300 4.300 9 6 4.500Z"/><path d="M12.200 32.200V35.200M19.800 32.200V35.200M11.200 25.200L12.800 26.700L14.400 25.200M17.600 25.200L19.200 26.700L20.800 25.200M14.400 28L16 29.500L17.600 28"/><circle cx="10.900" cy="15.800" r="4.700"/><circle cx="21.100" cy="15.800" r="4.700"/><circle class="op" cx="11.400" cy="15.800" r="2"/><circle class="op" cx="20.600" cy="15.800" r="2"/><path class="op" d="M14.500 18.900H17.500L16 22Z"/></svg>`;
const splash=`<!--splash--><div id="splash" role="img" aria-label="An owl with glasses plays chess. Created by integrale"><svg class="scene" viewBox="0 0 140 140">${art}</svg><b>Chess Aperture Training</b><span><svg class="in" viewBox="0 0 40 80"><path pathLength="1" d="M33 12C31 4 22 4 20 16L18 62C17 76 8 77 6 68"/></svg>created by integrale<i class="od"><i></i><i></i><i></i></i>${small()}</span></div><!--/splash-->`;
let h=fs.readFileSync(S+'index.html','utf8').replace(/<!--splash-->[\s\S]*<!--\/splash-->\n/,'').replace('<body>\n','<body>\n'+splash+'\n');fs.writeFileSync(S+'index.html',h);
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
for(const s of [180,192,512]){const p=await b.newPage({viewport:{width:s,height:s}});await p.setContent(`<body style="margin:0;background:#000;display:grid;place-items:center;height:100vh"><div style="width:80%;line-height:0">${still}</div>`);await p.screenshot({path:`${S}assets/owl-${s}.png`})}await b.close();
