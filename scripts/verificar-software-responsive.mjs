import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';

const BASE='https://qhealth.com.br';
const sizes=[
  {width:320,height:568},{width:375,height:667},{width:430,height:932},
  {width:768,height:800},{width:1024,height:768},{width:1280,height:720},
  {width:1366,height:768},{width:1440,height:650},{width:1728,height:864},
  {width:1920,height:1080}
];
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
await mkdir('test-evidence/software',{recursive:true});
let failed=false;
try{
  // Cloudflare pode publicar apos o inicio do job; conferir a versao efetiva
  // antes de abrir capturas e verificar ancoras no dominio publico.
  const publishedVersion='site.css?v=20261129-5';
  let live=false;
  for(let attempt=1;attempt<=48;attempt++){
    try{
      const home=await fetch(BASE+'/software/?check_version='+attempt,{cache:'no-store'});
      const markup=home.ok?await home.text():'';
      const stylesheet=await fetch(BASE+'/software/'+publishedVersion,{cache:'no-store'});
      const css=stylesheet.ok?await stylesheet.text():'';
      live=markup.includes(publishedVersion)&&css.includes('main>section[id]{scroll-margin-top:0}');
      if(live){console.log('Versao publica conferida:',publishedVersion);break;}
    }catch(error){console.log('Aguardando publicacao real:',String(error.message||error));}
    await new Promise(resolve=>setTimeout(resolve,3000));
  }
  assert.ok(live,'A versao corrigida ainda nao foi disponibilizada pelo Cloudflare');
  for (const {width,height} of sizes) {
    const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,
      reducedMotion:'reduce',isMobile:width<=430,hasTouch:width<=430});
    try {
      const resp=await page.goto(BASE+'/software/',{waitUntil:'domcontentloaded',timeout:30000});
      assert.equal(resp.status(),200,'HTML nao abriu '+width+'x'+height);
      await page.evaluate(()=>document.fonts?.ready);
      await page.evaluate(()=>scrollTo(0,0));

      const inspect=async label=>{
        const data=await page.evaluate(()=>{
          const sw=document.documentElement.scrollWidth;
          const w=window.innerWidth;
          const selectors=['.brand','.hero-copy','.hero-copy h1','.hero-visual',
            '.value-strip-inner','.capabilities .section-heading','.capability-feature',
            '.flow-layout','.proof-layout','.differential-grid','.assurance-layout',
            '.contact-panel','.footer-grid'];
          const wrong=[];
          for(const selector of selectors){
            for(const el of document.querySelectorAll(selector)){
              const st=getComputedStyle(el);
              if(st.display==='none'||st.visibility==='hidden')continue;
              const r=el.getBoundingClientRect();
              if(r.width>0&&(r.left< -2||r.right>w+2))wrong.push({selector,left:Math.round(r.left),right:Math.round(r.right)});
            }
          }
          return {scrollWidth:sw,viewport:w,wrong};
        });
        assert.ok(data.scrollWidth<=data.viewport+2,label+': scroll horizontal de '+(data.scrollWidth-data.viewport)+'px');
        assert.deepEqual(data.wrong,[],label+': elementos fora da tela');
      };
      await inspect('Software '+width+'x'+height);
      const top=await page.evaluate(()=>{
        const header=document.querySelector('.topbar').getBoundingClientRect();
        const eyebrow=document.querySelector('.hero-copy .eyebrow').getBoundingClientRect();
        return {headerBottom:header.bottom,eyebrowTop:eyebrow.top};
      });
      assert.ok(top.eyebrowTop>=top.headerBottom-2,'Inicio oculto pelo cabecalho em '+width+'x'+height+': '+JSON.stringify(top));
      for(const id of ['funcionalidades','fluxo','diferenciais','contato']){
        await page.locator('#'+id).evaluate(el=>el.scrollIntoView());
        await inspect('#'+id+' '+width+'x'+height);
        const state=await page.locator('#'+id).evaluate(el=>{
          const r=el.getBoundingClientRect(),h=document.querySelector('.topbar').getBoundingClientRect();
          return {top:r.top,headerBottom:h.bottom};
        });
        assert.ok(state.top>=state.headerBottom-5,'Ancora #'+id+' atras do menu em '+width+'x'+height+': '+JSON.stringify(state));
      }
      const deepLink=BASE+'/software/?utm_source=chatgpt.com#funcionalidades';
      const deepResp=await page.goto(deepLink,{waitUntil:'domcontentloaded',timeout:30000});
      assert.equal(deepResp.status(),200,'Deep link nao abriu '+width+'x'+height);
      await page.evaluate(()=>document.fonts?.ready);
      await page.waitForTimeout(150);
      const placement=await page.evaluate(()=>{
        const header=document.querySelector('.topbar').getBoundingClientRect();
        const section=document.getElementById('funcionalidades').getBoundingClientRect();
        const prior=document.querySelector('.intro-principles').getBoundingClientRect();
        const eyebrow=document.querySelector('#funcionalidades .eyebrow').getBoundingClientRect();
        return {headerBottom:header.bottom,sectionTop:section.top,priorBottom:prior.bottom,eyebrowTop:eyebrow.top};
      });
      assert.ok(placement.sectionTop>=placement.headerBottom-5&&placement.sectionTop<=placement.headerBottom+26,
        'Anchor abre com parte anterior ou espaco excessivo em '+width+'x'+height+': '+JSON.stringify(placement));
      assert.ok(placement.eyebrowTop>=placement.headerBottom+3&&placement.eyebrowTop<=placement.headerBottom+75,
        'Título da seção distante do menu em '+width+'x'+height+': '+JSON.stringify(placement));
      await inspect('Deep link #funcionalidades '+width+'x'+height);
      if(width<=1024){
        const toggle=page.locator('.menu-toggle');
        await toggle.click();
        assert.equal(await toggle.getAttribute('aria-expanded'),'true','Menu movel nao abriu');
        await page.locator('.menu a[href="#funcionalidades"]').click();
        assert.equal(await toggle.getAttribute('aria-expanded'),'false','Menu movel nao fechou');
        await inspect('Menu '+width+'x'+height);
      }
      if([375,1366,1728].includes(width)){
        await page.evaluate(()=>scrollTo(0,0));
        await page.screenshot({path:'test-evidence/software/'+width+'x'+height+'.png',fullPage:true});
      }
      console.log('OK',width,height,'sem corte/horizontal, ancora e menu');
    }catch(error){
      failed=true;console.error('FALHA',width,height,error.message);
      await page.screenshot({path:'test-evidence/software/falha-'+width+'x'+height+'.png',fullPage:true}).catch(()=>{});
    }finally{await page.close();}
  }
  for(const url of ['/','/academia/']){
    const page=await browser.newPage({viewport:{width:375,height:812},reducedMotion:'reduce'});
    try{
      const resp=await page.goto(BASE+url,{waitUntil:'domcontentloaded',timeout:30000});
      assert.equal(resp.status(),200,url+' nao carregou');
      const data=await page.evaluate(()=>({w:innerWidth,sw:document.documentElement.scrollWidth}));
      assert.ok(data.sw<=data.w+2,url+' tem rolagem horizontal de '+(data.sw-data.w)+'px');
      console.log('OK integridade',url);
    }catch(error){failed=true;console.error('FALHA integridade',url,error.message);}
    finally{await page.close();}
  }
}finally{await browser.close();}
if(failed)process.exitCode=1;
