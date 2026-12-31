import {iris} from '/home/claude/site/iris.js';import {chromium} from 'playwright-core';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
for(const s of [192,512]){const p=await b.newPage({viewport:{width:s,height:s}});await p.setContent(`<body style="margin:0;background:#000;display:grid;place-items:center;height:100vh"><div style="width:84%">${iris(.5)}</div>`);await p.screenshot({path:`/home/claude/site/assets/icon-${s}.png`})}await b.close()
