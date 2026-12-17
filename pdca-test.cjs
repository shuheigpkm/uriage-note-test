// node pdca-test.cjs (Playwright + Chromium)
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
 const p=await b.newPage({viewport:{width:375,height:812}});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 p.setDefaultTimeout(3000);
 const base='http://localhost:8125/?t=1#/';
 await p.route('**/*',route=>route.request().isNavigationRequest()?route.fulfill({path:__dirname+'/index.html',contentType:'text/html'}):route.abort());
 const visit=async r=>{if(!p.url().startsWith(base))await p.goto(base+r);else await p.evaluate(r=>__t.go(r),r);await p.waitForTimeout(120);assert(!/表示できませんでした/.test(await p.innerText('body')),r)};
 await visit('home');
 await visit('close');
 await p.fill('#cl-sales','18500');await p.fill('#cl-guests','5');
 await p.locator('summary').filter({hasText:'気になった'}).click();
 await p.locator('summary').filter({hasText:'発生率と入力負担'}).click();
 await p.fill('#base-delay','10');await p.fill('#seconds','20');
 await p.fill('#issue-delay','3');await p.fill('#issue-card','0');await p.fill('#issue-bill','-1');
 await p.waitForFunction(()=>document.querySelector('#issue-warning').textContent.length);
 await p.reload();await visit('close');assert.equal(await p.inputValue('#issue-delay'),'3');assert.equal(await p.inputValue('#issue-bill'),'');
 await visit('home');assert.match(await p.innerText('body'),/配膳担当/);
 assert.deepEqual(await p.evaluate(()=>Object.values(__t.S.days)[0].issues),{delay:3,card:0});
 let count=0;
 for(const id of ['p1','p3','p4','p7','p5','p8','p6']){
   await visit('p/'+id+'/todo');count+=await p.locator('.todo .body').filter({hasText:'確認する指標'}).count();
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),id);
 }
 assert.equal(count,45);
 const results=await p.evaluate(()=>{
   const {S,return30,expResult}=__t;
   S.custs=['a','b','c','d'].map((id,i)=>({id,name:id,visits:[['2026-01-31'],['2026-02-01'],[],['2025-12-31']][i]}));
   S.talks=S.custs.map(c=>({custId:c.id,date:c.id==='c'?'2026-01-02':'2026-01-01',vis:'初めて'}));
   S.days={'2026-01-01':{sales:100},'2026-01-08':{sales:120}};
   const result=metric=>expResult({start:'2026-01-08',end:'2026-01-08',metric});
   return [return30('2026-02-01'),result('guests').actual,result('sales').lift];
 });
 assert.deepEqual(results,[{eligible:2,returned:1,pending:1},null,20]);
 await visit('p/p5/kpi');assert.match(await p.innerText('body'),/30日以内の再訪記録率/);
 await p.reload();
 const work=async tab=>{
   await visit('work/'+tab);
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),tab);
 };
 await work('plan');
 await work('funds');
 await p.fill('#balance','10000');
 await p.click('form[data-work=balance] button');
 await p.fill('#subject','家賃');await p.fill('#amount','15000');
 await p.click('form[data-work=line] button');
 assert.match(await p.innerText('body'),/不足見込/);
 await p.click('[data-act=settle]');
 assert.equal(await p.inputValue('#balance'),'-5000');
 await p.click('[data-act=settle]');
 assert.equal(await p.inputValue('#balance'),'10000');
 await p.reload();await work('funds');
 assert.equal(await p.inputValue('#balance'),'10000');
 await work('impact');
 await p.locator('details').filter({has:p.locator('#unit-delay')}).locator('summary').click();
 for(const [key,v] of Object.entries({unit:5000,chance:20,margin:60,cost:200,effort:2}))await p.fill('#'+key+'-delay',String(v));
 await p.click('form[data-work=delay] button');
 assert.match(await p.innerText('body'),/1,600/);
 await p.click('[data-act=trial][data-key=delay]');
 await p.waitForSelector('#x-review');
 await p.selectOption('#x-decision','2');await p.fill('#x-review','担当を分ける');
 await p.waitForFunction(()=>__t.S.exps[0]?.decision===2);
 assert.equal(await p.evaluate(()=>__t.S.exps[0].trial.before),3);
 await visit('cust/new');await p.fill('#c-name','確認用');await p.selectOption('#c-stage','1');await p.selectOption('#c-permit','2');
 await p.fill('#c-next','引継ぎテスト');await p.waitForFunction(()=>__t.S.custs.some(x=>x.next==='引継ぎテスト'));
 await p.reload();await work('pass');assert.match(await p.innerText('body'),/引継ぎテスト/);
 assert.match(await p.innerText('body'),/連絡停止/);
 const model=await p.evaluate(()=>{
  const {shiftDay,learn,priority,outlook,cashPlan}=__t,end='2026-02-07';
  const rows=Array.from({length:35},(_,i)=>({date:shiftDay(end,-i),sales:i%7===1?100:500,issues:{delay:2}}));
  const m=learn(rows,end);
  return [m.weak.label,m.error,learn(rows.slice(0,20),end).weak??null,
    outlook(rows,{bizDays:26,target:12000},end).forecast,outlook(rows,{bizDays:29},end).forecast,
    priority(rows,{delay:{unit:1000,chance:20,margin:60,cost:30,effort:2}},end)[0].score,
    cashPlan({balance:500,asOf:end,lines:['in','out'].map(kind=>({date:end,amount:800,kind}))},end).low];
 });
 assert.deepEqual(model,['金',0,null,11514,null,825,-300]);
 await p.setViewportSize({width:320,height:720});
 for(const tab of ['plan','impact','pass','funds'])await work(tab);
 await work('funds');
 await p.click('[data-act=matchLine]');
 assert.equal(await p.inputValue('#balance'),'10000');
 await p.click('[data-act=settle]');
 assert.equal(await p.inputValue('#balance'),'10000');
 await visit('settings');
 const dl=p.waitForEvent('download');
 await p.click('[data-act=backup]');
 const buffer=require('fs').readFileSync(await (await dl).path());
 const backup=JSON.parse(buffer).data;
 assert.equal(backup.settings.book.lines[0].amount,15000);
 assert.equal(backup.exps[0].trial.baseline[6],3);
 await p.click('[data-act=demo]');
 await work('plan');assert.match(await p.innerText('body'),/不足の可能性/);
 await work('impact');await work('pass');await work('funds');
 await p.click('[data-act=exitDemo]');
 assert.equal(await p.evaluate(()=>__t.S.settings.book.balance),10000);
 await p.evaluate(()=>localStorage.clear());await p.reload();
 await visit('settings');
 await p.setInputFiles('#file',{name:'test.json',mimeType:'application/json',buffer});
 await p.click('[data-m="1"]');
 await p.waitForFunction(()=>__t.S.settings.book?.lines.length===1);
 const id=await p.evaluate(()=>{
   const {S,shiftDay,bizDate}=__t,x=S.exps[0];
   x.end=shiftDay(bizDate(),-1);x.start=shiftDay(x.end,-6);
   S.days[x.end]={sales:10000,issues:{delay:1},bases:{delay:5},seconds:25};
   return x.id;
 });
 await visit('exp/'+id);
 assert.match(await p.innerText('body'),/2件減少/);
 assert.match(await p.innerText('body'),/差引 ¥1,000/);
 assert.equal(await p.inputValue('#x-decision'),'2');
 assert.match(await p.innerText('body'),/10ポイント低下/);
 await p.fill('#x-fee','2980');await p.selectOption('#x-intent','3');
 const file=p.waitForEvent('download');
 await p.click('[data-act=pilotExport]');
 const out=JSON.parse(require('fs').readFileSync(await (await file).path()));
 assert.deepEqual(out,{形式:'店舗検証 v1',種別:'端末記録',項目:'提供の遅れ',期間終了:true,比較曜日数:1,前週件数:3,前週総数:10,実施件数:1,実施総数:5,発生率差ポイント:-10,売上記録日数:1,件数記録日数:1,計測日数:1,追加秒数中央値:25,提示月額円:2980,継続意向:'有料を検討'});
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await p.evaluate(()=>{const x=__t.S.exps[0];__t.S.days[x.end].bases.delay=0;__t.go('exp/'+x.id)});
 assert.match(await p.innerText('body'),/比較待ち/);
 console.log('Pilot export fields and zero denominator passed');
 console.log('PDCA tests passed');
 assert.deepEqual(errors,[]);console.log('PASS',count,results);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
