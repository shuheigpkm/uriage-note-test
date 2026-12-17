// node review-test.cjs (Playwright + Chromium)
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
 assert.deepEqual(errors,[]);console.log('PASS',count,results);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
