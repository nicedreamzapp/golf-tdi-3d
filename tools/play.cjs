// Plays every job from start to finish and checks that it moves, advances, pauses and stops at the end.
const {chromium}=require(process.env.PLAYWRIGHT||'playwright');const r=__dirname+'/../';
(async()=>{const b=await chromium.launch({args:['--use-angle=metal','--ignore-gpu-blocklist']});let bad=0;const fail=(...a)=>{bad++;console.log('FAIL',...a)};
 const p=await b.newPage({viewport:{width:402,height:874}});p.on('pageerror',e=>fail(e.message));await p.goto('file://'+r+'golf-tdi.html');await p.waitForFunction('window.GOLF');
 await p.click('.job[data-j=radiator]');await p.click('#watch');const pos=()=>p.evaluate(()=>GOLF.ALL.map(o=>o.off.x+o.off.y*3+o.off.z*7).reduce((a,c)=>a+c,0)+GOLF.clock()[0]);
 const a=await pos();await p.waitForTimeout(700);const c=await pos();if(a===c)fail('nothing moves');await p.click('#play');const d=await pos();await p.waitForTimeout(600);if(await pos()!==d)fail('pause does not hold');if(await p.textContent('#play')!=='Play')fail('label');
 await p.click('#play');await p.waitForTimeout(300);if(await pos()===d)fail('does not carry on');await p.click('#speed');if(await p.textContent('#speed')!=='Speed 2x')fail('speed');await p.waitForFunction('GOLF.S.step>=1',{timeout:9000}).catch(()=>fail('does not advance'));
 await p.fill('#seek','20');if(await p.evaluate('GOLF.S.step')!==19)fail('seek');
 // The saved place: only real work through the steps moves it, never watching or sliding.
 const L=await p.evaluate('GOLF.JOBS.strut.st.length'),at=()=>p.evaluate('GOLF.S.at.strut'),want=async(v,n)=>{const g=await at();if(g!==v)fail(n,'place is',g,'should be',v)};
 const from=async btn=>{await p.evaluate(()=>{GOLF.S.at.strut=20;GOLF.open('strut')});await p.click(btn)};
 const run=n=>p.evaluate(n=>{let g=0;while(GOLF.S.play&&GOLF.S.step<n&&g++<9000)GOLF.tick(.05)},n),toEnd=()=>p.evaluate(()=>{let g=0;while(GOLF.S.play&&g++<9000)GOLF.tick(.05)});
 await from('#watch');await run(2);await want(20,'watching');await p.click('#play');await p.click('#next');await want(20,'watch, pause, Next');await p.click('#prev');await p.click('#prev');await p.click('#prev');await want(20,'watch, pause, Back');
 await from('#watch');await toEnd();await want(20,'watch to the end');await p.click('#next');if(await p.evaluate('GOLF.S.view')!=='jobs')fail('Finish after watching');await want(20,'watch to the end, Finish');
 await from('#start');await p.fill('#seek','1');await want(20,'slide to the start');await p.fill('#seek',String(L));await p.click('#next');await want(20,'slide to the end, Finish');
 await from('#start');await p.click('#next');await want(21,'Next');await p.click('#prev');await want(20,'Back');await p.click('#play');await run(24);await want(24,'carry on, then Play');
 await from('#start');for(let i=20;i<L;i++)await p.click('#next');await want(undefined,'finished by hand');
 await p.evaluate(()=>{GOLF.S.at.strut=20;GOLF.open('strut')});await p.click('#restart');await want(undefined,'start over');
 await p.click('#play');const box=await p.locator('#c').boundingBox();await p.evaluate(()=>GOLF.jump());await p.mouse.click(box.x+box.width/2,box.y+box.height/2);if(await p.isVisible('#tag')&&await p.evaluate('GOLF.S.play'))fail('tapping a part does not pause');
 await p.evaluate(()=>{GOLF.start(GOLF.JOBS.strut.st.length-1);let g=0;while(GOLF.clock()[0]<=GOLF.clock()[1]&&g++<999)GOLF.tick(.05)});if(await p.textContent('#play')!=='Play again')fail('last step label');
 await p.evaluate(()=>{GOLF.open('strut')});await p.click('#watch');if(await p.getAttribute('#info','aria-live')!=='off'||!/^Step 1:/.test(await p.textContent('#say')))fail('screen reader line');await p.locator('#info').hover();await p.mouse.wheel(0,40);await p.waitForFunction('!GOLF.S.play&&GOLF.S.step===0',{timeout:3000}).catch(()=>fail('scrolling does not pause'));
 console.log((await p.evaluate(()=>Object.keys(GOLF.JOBS).map(k=>{GOLF.open(k);GOLF.start(0);GOLF.S.play=true;GOLF.S.rate=1;let t=0,q=0,seen=new Set([0]);while(GOLF.S.play&&t<900){GOLF.tick(.05);t+=.05;seen.add(GOLF.S.step)}const n=GOLF.JOBS[k].st.length;return `${seen.size===n&&GOLF.S.view==='steps'?'ok':'FAIL'} ${k} ${n} steps ${Math.floor(t/60)}:${String(Math.round(t%60)).padStart(2,'0')}`}))).map(x=>{if(x.startsWith('FAIL'))bad++;return x}).join('\n'));
 console.log(bad?'FAILED '+bad:'PLAY PASSED');await b.close()})();
