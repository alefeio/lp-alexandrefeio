import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import assert from 'node:assert/strict';
import { fileURLToPath, pathToFileURL } from 'node:url';
const __dirname=path.dirname(fileURLToPath(import.meta.url));
const {chromium}=await import(pathToFileURL(path.join(process.env.PROSPECT_QA_MODULES,'playwright','index.mjs')).href);
const root=path.resolve(__dirname,'../../public');
const output=process.env.PROSPECT_QA_ARTIFACTS;
const browserPath=process.env.PROSPECT_CHROME;
const route='/alugando-festa';
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.webp':'image/webp','.jpg':'image/jpeg'};
const server=http.createServer(async(req,res)=>{
  try {
    const p=new URL(req.url,'http://localhost').pathname;
    const relative=p===route?'prospectos/alugando-festa.html':p.replace(/^\//,'');
    const file=path.resolve(root,relative);
    if(!file.startsWith(root+path.sep)) {res.writeHead(404).end();return;}
    const b=await fs.readFile(file);
    res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Content-Length':b.length});res.end(b);
  } catch {res.writeHead(404).end();}
});
const report=[];
(async()=>{
  assert(output,'PROSPECT_QA_ARTIFACTS is required');
  await fs.mkdir(output,{recursive:true});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const origin='http://127.0.0.1:'+server.address().port;
  const browser=await chromium.launch({executablePath:browserPath||undefined,headless:true,args:['--no-sandbox']});
  try {
    for(const [width,height] of [[320,650],[360,780],[390,844],[414,896],[768,1024],[1024,768],[1440,900]]) {
      const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,reducedMotion:'reduce'});
      await context.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
      const page=await context.newPage();
      await page.addInitScript(()=>{Object.defineProperty(navigator,'share',{value:undefined,configurable:true});Object.defineProperty(navigator,'clipboard',{value:{writeText:async()=>{throw new Error('Clipboard intentionally disabled for the fallback test');}},configurable:true});});
      const errors=[];page.on('pageerror',e=>errors.push(e.message));
      await page.goto(origin+route,{waitUntil:'networkidle'});
      await page.evaluate(()=>document.querySelectorAll('img[loading="lazy"]').forEach(i=>i.loading='eager'));
      await page.waitForFunction(()=>Array.from(document.images).filter(i=>i.id!=='gallery-image').every(i=>i.complete&&i.naturalWidth>0));
      const findings=await page.evaluate(()=>{
        const p=document.documentElement;
        const rect=(selector)=>document.querySelector(selector).getBoundingClientRect();
        const h=rect('.hero-media'),img=rect('.hero-image'),head=rect('.site-header'),cta=rect('.header-cta');
        return { viewport:p.clientWidth,scroll:p.scrollWidth,heroInside:img.left>=h.left&&img.right<=h.right&&img.top>=h.top&&img.bottom<=h.bottom,ctaInside:cta.left>=0&&cta.right<=p.clientWidth&&cta.top>=head.top&&cta.bottom<=head.bottom,ctaSize:[cta.width,cta.height],fixed:[...document.querySelectorAll('body *')].filter(e=>getComputedStyle(e).position==='fixed'&&!e.classList.contains('skip')).map(e=>e.className).filter(Boolean),forbiddenCopy:/publicação da marca|publicada pela|foto ilustrativa|layout de teste/i.test(document.body.innerText),og:document.querySelector('meta[property="og:title"]')?.content,robots:document.querySelector('meta[name="robots"]')?.content};
      });
      assert.equal(findings.scroll,findings.viewport,JSON.stringify(findings));
      assert(findings.heroInside&&findings.ctaInside&&findings.ctaSize[1]>=44,JSON.stringify(findings));
      assert(!findings.forbiddenCopy,JSON.stringify(findings));assert.deepEqual(findings.fixed,[]);
      assert(findings.og?.startsWith('Alugando Festa'));assert.equal(findings.robots,'noindex,nofollow');
      await page.screenshot({path:path.join(output,width+'-hero.png'),animations:'disabled'});
      await page.locator('#servicos').evaluate(el=>el.scrollIntoView({block:'start'}));
      await page.screenshot({path:path.join(output,width+'-services.png'),animations:'disabled'});
      await page.locator('.service-link').first().click();
      await page.waitForFunction(()=>document.querySelector('#service').value==='Aluguel de kits');
      await page.locator('#event-date').fill('2027-06-01');
      await page.locator('#guest-count').fill('50');
      await page.locator('#details').fill('Festa fictícia de teste');
      await page.locator('.prepare').click();
      await page.locator('#review').waitFor({state:'visible'});
      const msg=await page.locator('#message').inputValue();
      assert(msg.includes('Aluguel de kits')&&msg.includes('01/06/2027')&&msg.includes('50')&&msg.includes('Festa fictícia de teste'));
      await page.locator('#message').fill(msg+'\nMensagem revisada.');
      const href=new URL(await page.locator('#send-message').getAttribute('href'));
      assert.equal(href.origin,'https://wa.me');assert.equal(href.pathname,'/5591985130306');
      assert.equal(href.searchParams.get('text'),msg+'\nMensagem revisada.');
      await page.locator('.quote-panel').evaluate(el=>el.scrollIntoView({block:'center'}));
      await page.screenshot({path:path.join(output,width+'-quote.png'),animations:'disabled'});
      await page.locator('#message').fill(' ');assert.equal(await page.locator('#send-message').getAttribute('href'),null);
      await page.locator('#back-to-form').click();assert.equal(await page.locator('#service').inputValue(),'Aluguel de kits');
      await page.locator('[data-gallery]').first().click();
      await page.locator('#gallery-dialog').waitFor({state:'visible'});
      assert.equal(await page.locator('#image-count').innerText(),'1 / 3');
      await page.keyboard.press('ArrowRight');assert.equal(await page.locator('#image-count').innerText(),'2 / 3');
      await page.keyboard.press('ArrowLeft');assert.equal(await page.locator('#image-count').innerText(),'1 / 3');
      await page.locator('#gallery-image').evaluate(img=>img.decode());
      await page.screenshot({path:path.join(output,width+'-gallery.png'),animations:'disabled'});
      await page.keyboard.press('Escape');assert(!await page.locator('#gallery-dialog').isVisible());
      assert(await page.locator('[data-gallery]').first().evaluate(el=>el===document.activeElement));
      await page.locator('#duvidas summary').first().click();assert(await page.locator('#duvidas details').first().evaluate(el=>el.open));
      await page.locator('#share-page').click();await page.locator('#share-fallback').waitFor({state:'visible'});
      assert.equal(await page.locator('#share-url').inputValue(),'https://alexandrefeio.com.br/alugando-festa');
      assert.equal(await page.locator('#share-status').innerText(),'Selecione o link e copie.');
      assert.equal(errors.length,0,errors.join('\n'));
      report.push({width,height,...findings,quote:true,gallery:true,faq:true,shareFallback:true});
      await context.close();
    }
    const zoom=await browser.newContext({viewport:{width:720,height:450},deviceScaleFactor:2,reducedMotion:'reduce'});
    await zoom.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
    const page=await zoom.newPage();await page.goto(origin+route,{waitUntil:'networkidle'});// A 1440×900 browser at 200% desktop zoom has an effective CSS viewport of 720×450.
    await page.evaluate(()=>document.fonts.ready);
    const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth);
    assert(!overflow,'200% zoom horizontal overflow');await page.screenshot({path:path.join(output,'200pct-zoom.png'),animations:'disabled'});
    await zoom.close();
    const fallback=await browser.newContext({viewport:{width:390,height:844},javaScriptEnabled:false});
    await fallback.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
    const nojs=await fallback.newPage();await nojs.goto(origin+route);
    assert(await nojs.getByRole('link',{name:'Solicitar orçamento no WhatsApp'}).isVisible());assert(await nojs.locator('[data-gallery]').first().getAttribute('href'));
    await fallback.close();
    await fs.writeFile(path.join(output,'report.json'),JSON.stringify({viewportChecks:report,zoom200:true,noJsFallback:true},null,2));
    console.log('7 responsive viewport + 200% zoom + no-JS fallback checks passed.');
  } finally {await browser.close();server.close();}
})().catch(error=>{console.error(error);server.close();process.exitCode=1;});
