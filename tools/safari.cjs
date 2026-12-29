const {webkit}=require(process.env.PLAYWRIGHT||'playwright');const os=require('os');const fs=require('fs');
const d=os.homedir()+'/Library/Caches/ms-playwright/webkit-2370/pw_run.sh';
(async()=>{const b=await webkit.launch({executablePath:fs.existsSync(d)?d:undefined});const p=await b.newPage({viewport:{width:402,height:760},hasTouch:true});let e=0;p.on('pageerror',x=>{e++;console.log('ERR',x.message)});
const r=await p.goto(''+(process.argv[2]||'')+'');console.log('http',r.status());await p.waitForFunction('window.GOLF',{timeout:20000});await p.waitForTimeout(800);
await p.evaluate('GOLF.select("rear",true)');await p.waitForTimeout(1800);const box=await p.locator('#c').boundingBox();await p.evaluate('GOLF.select(null)');await p.mouse.click(box.x+box.width/2,box.y+box.height/2);console.log('tapped part:',await p.evaluate('GOLF.S.sel'),'errors',e);
await p.screenshot({path:os.homedir()+'/Projects/golf-tdi-3d/shots/safari.png'});await b.close()})().catch(e=>{console.log('FAIL',e.message.slice(0,400));process.exit(1)});
