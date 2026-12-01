import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
const BASE='https://qhealth.com.br';
const routes=[
  {url:'/consultoria/',cls:'consulting-home',title:'Qualidade se constrói',active:'Visão geral',items:4,selector:'.consult-overview-steps li'},
  {url:'/consultoria/servicos/',cls:'consulting-services',title:'Soluções para fortalecer',active:'Serviços',items:6,selector:'.consult-service-card'},
  {url:'/consultoria/como-funciona/',cls:'consulting-method',title:'Um caminho estruturado',active:'Como funciona',items:4,selector:'.consult-method-steps li'},
  {url:'/consultoria/diferenciais/',cls:'consulting-differences',title:'Mais do que recomendações',active:'Diferenciais',items:3,selector:'.consult-diff-grid article'},
  {url:'/consultoria/proposta/',cls:'consulting-contact',title:'Toda melhoria começa',active:'Solicitar proposta',items:6,selector:'#consultoria-contact-form select[name="interesse"] option:not([value=""])'}
];
const widths=[
  [320,568],[375,667],[430,932],[768,800],[1024,768],
  [1280,720],[1366,768],[1440,650],[1647,790],[1647,864],[1728,864],[1920,1080]
];
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
await mkdir('test-evidence/consultoria',{recursive:true});
let failed=false;
try{
  let ready=false;
  for(let n=1;n<=48;n++){
    try{
      const [home,styles,script,sub]=await Promise.all([
        fetch(BASE+'/consultoria/?validacao='+n,{cache:'no-store'}),
        fetch(BASE+'/consultoria/site.css?v=20261129-1',{cache:'no-store'}),
        fetch(BASE+'/consultoria/site.js?v=20261129-1',{cache:'no-store'}),
        fetch(BASE+'/consultoria/proposta/?validacao='+n,{cache:'no-store'})
      ]);
      const [h,c,j,p]=await Promise.all([home.text(),styles.text(),script.text(),sub.text()]);
      ready=home.ok&&styles.ok&&script.ok&&sub.ok
        &&h.includes('consulting-home')
        &&h.includes('/consultoria/site.css?v=20261129-1')
        &&c.includes('consult-hero-grid')
        &&j.includes('consultoria-contact-form')&&j.includes('consultoria-contact-dialog')
        &&p.includes('consulting-contact');
      if(ready){console.log('Site Consultoria publicado e arquivos confirmados');break;}
    }catch(e){console.log('Conferindo publicacao:',String(e.message||e));}
    await new Promise(res=>setTimeout(res,3000));
  }
  assert.ok(ready,'Novo site Consultoria ainda nao esta publicado com CSS/JS no dominio oficial');
  let differencesReady=false;
  for(let n=1;n<=36;n++){
    try{
      const response=await fetch(BASE+'/consultoria/diferenciais/?verificacao='+n,{cache:'no-store'});
      const markup=response.ok?await response.text():'';
      differencesReady=markup.includes('site.css?v=20261201-1') &&
        markup.includes('Verificação dos resultados e da efetividade');
      if(differencesReady){console.log('Diferenciais com novos blocos publicados');break;}
    }catch(error){console.log('Aguardando nova versão de Diferenciais:',String(error.message||error));}
    await new Promise(resolve=>setTimeout(resolve,3000));
  }
  assert.ok(differencesReady,'Nova versão de Diferenciais não está disponível no domínio oficial');
  for(const [width,height] of widths){
    const page=await browser.newPage({
      viewport:{width,height},deviceScaleFactor:1,reducedMotion:'reduce',
      isMobile:width<=430,hasTouch:width<=430
    });
    try{
      for(const route of routes){
        const response=await page.goto(BASE+route.url,{waitUntil:'domcontentloaded',timeout:30000});
        assert.equal(response.status(),200,'HTTP em '+route.url);
        await page.evaluate(()=>document.fonts?.ready);
        const state=await page.evaluate(()=>{
          const topbar=document.querySelector('.topbar').getBoundingClientRect();
          const main=document.querySelector('.consult-main').getBoundingClientRect();
          const footer=document.querySelector('.site-footer').getBoundingClientRect();
          const section=document.querySelector('.consult-main section').getBoundingClientRect();
          const elems=['.topbar .brand','.topbar .brand-product','.consult-main>.consult-hero>.container',
            '.consult-main>.consult-light-section>.container',
            '.consult-main>.consult-dark-section>.container',
            '.consult-overview','.consult-service-grid','.consult-service-card',
            '.consult-method-steps','.consult-diff-grid','.consult-assurance',
            '.consult-form-panel','.site-footer .footer-grid'];
          const overflow=[];
          for(const selector of elems)for(const el of document.querySelectorAll(selector)){
            const st=getComputedStyle(el);
            if(st.display==='none'||st.visibility==='hidden')continue;
            const r=el.getBoundingClientRect();
            if(r.width>0&&(r.left< -2||r.right>innerWidth+2))overflow.push({selector,left:r.left,right:r.right});
          }
          return {
            width:innerWidth,scrollWidth:document.documentElement.scrollWidth,
            bodyClass:document.body.className,headerBottom:topbar.bottom,
            mainTop:main.top,mainBottom:main.bottom,footerTop:footer.top,
            sectionTop:section.top,sectionBottom:section.bottom,
            brandHref:document.querySelector('.topbar .brand').getAttribute('href'),
            brandName:document.querySelector('.topbar .brand-product').textContent.trim(),
            active:document.querySelector('.menu [aria-current="page"]')?.textContent?.trim(),
            footerYearCount:document.querySelectorAll('#footer-year').length,
            overflow
          };
        });
        const context=route.url+' '+width+'x'+height;
        assert.ok(state.bodyClass.includes(route.cls),context+' classe da pagina errada');
        assert.equal(await page.locator('main h1').count(),1,context+' deve haver um h1 unico');
        assert.ok((await page.locator('main h1').textContent()).includes(route.title),context+' titulo ausente');
        assert.equal(state.active,route.active,context+' destaque do menu errado');
        assert.equal(state.brandHref,'/consultoria/',context+' logo nao retorna a visao geral');
        assert.equal(state.brandName,'CONSULTORIA',context+' marca errada');
        assert.equal(state.footerYearCount,1,context+' ano duplicado');
        assert.equal(state.overflow.length,0,context+' elemento fora da largura: '+JSON.stringify(state.overflow));
        assert.ok(state.scrollWidth<=width+2,context+' rolagem horizontal');
        assert.ok(state.sectionTop>=state.headerBottom-3,context+' conteudo sob o menu');
        if(route.cls!=='consulting-contact'){
          assert.ok(state.footerTop>=height-2,context+' rodape cortado na primeira tela');
        }else{
          assert.ok(state.footerTop>=state.sectionBottom-3,
            context+' rodape sobreposto à apresentação de contato');
        }
        assert.equal(await page.locator(route.selector).count(),route.items,context+' elementos ausentes');
        if(route.cls==='consulting-home'){
          assert.equal(await page.locator('.consult-actions a').count(),1,
            context+' hero deve conter apenas Conhecer os serviços');
          assert.equal(await page.locator('.consult-actions .btn-primary').count(),0,
            context+' botão Solicitar proposta não foi retirado');
          assert.ok((await page.locator('.consult-actions a').textContent()).includes('Conhecer os serviços'),
            context+' botão dos serviços afetado');
          assert.equal(await page.locator('.nav-cta').count(),1,
            context+' chamada no menu deve permanecer');
        }
        if(route.cls==='consulting-services'){
          const cta=await page.locator('.consult-bottom-cta').boundingBox();
          assert.ok(cta,context+' faixa final não renderizada');
          const fullyVisible=cta.y+cta.height<=height-6;
          const entirelyBelow=cta.y>=height-1;
          assert.ok(fullyVisible||entirelyBelow,
            context+' faixa de proposta cortada na primeira tela: '+JSON.stringify({
              y:cta.y,height:cta.height,viewport:height
            }));
          if(width===1647&&height===790){
            assert.ok(fullyVisible,context+' faixa de proposta precisa aparecer inteira no monitor do print');
          }
          const grid=await page.locator('.consult-service-grid').boundingBox();
          assert.ok(grid&&grid.x>=0&&grid.x+grid.width<=width+2,
            context+' cartões ultrapassam as margens');
        }
        if(route.cls==='consulting-differences'){
          const cards=page.locator('.consult-diff-grid article');
          assert.equal(await page.locator('.consult-diff-highlights li').count(),6,
            context+' destaques práticos não aparecem');
          for(let i=0;i<3;i++){
            const card=cards.nth(i);
            const rect=await card.boundingBox();
            const body=await card.locator('p').textContent();
            assert.ok(rect&&rect.height>=(width>=1181&&height>800?295:width>=1181?275:220),context+' cartão '+i+' não foi ampliado');
            assert.ok(body.trim().length>=280,context+' explicação '+i+' insuficiente');
            assert.equal(await card.locator('.consult-diff-highlights li').count(),2,
              context+' pontos de destaque ausentes no cartão '+i);
          }
          const layout=await page.evaluate(()=>{
            const title=document.getElementById('differences-heading').getBoundingClientRect();
            const intro=document.querySelector('.consulting-differences .consult-section-head>p').getBoundingClientRect();
            const cards=document.querySelector('.consult-diff-grid').getBoundingClientRect();
            const heading=document.getElementById('differences-heading');
            const range=document.createRange();range.selectNodeContents(heading);
            const text=range.getBoundingClientRect();
            return {titleBottom:title.bottom,introTop:intro.top,introBottom:intro.bottom,cardsTop:cards.top,
              titleHeight:title.height,titleTextWidth:text.width,
              fontSize:parseFloat(getComputedStyle(heading).fontSize),titleWidth:title.width};
          });
          assert.ok(layout.introTop>=layout.titleBottom-2,context+' título sobreposto à introdução');
          assert.ok(layout.introTop-layout.titleBottom<=20,context+' espaço excessivo abaixo do título');
          assert.ok(layout.cardsTop>=layout.introBottom+2,context+' caixas sobrepõem a introdução');
          if(width>=1600){
            assert.ok(layout.fontSize>=57,context+' título não ampliado: '+JSON.stringify(layout));
            assert.ok(layout.titleTextWidth>=layout.titleWidth*.9,
              context+' título não aproveita a largura marcada: '+JSON.stringify(layout));
            assert.ok(layout.titleHeight<=layout.fontSize*1.35,
              context+' título quebrou em mais de uma linha: '+JSON.stringify(layout));
          }
          assert.equal(await page.locator('.consult-diff-title-accent').count(),1,
            context+' trecho colorido do título ausente');
          const margins=await page.locator('.consulting-differences .consult-section-content').boundingBox();
          assert.ok(margins,context+' contêiner principal não renderizado');
          assert.ok(margins.width<=1512,context+' conteúdo excessivamente largo: '+JSON.stringify(margins));
          const expectedMinimumMargin=width>1600?60:width>1400?24:width>700?24:13;
          assert.ok(margins.x>=expectedMinimumMargin-2,context+' margem esquerda pequena demais: '+JSON.stringify(margins));
          assert.ok(width-(margins.x+margins.width)>=expectedMinimumMargin-2,
            context+' margem direita pequena demais: '+JSON.stringify(margins));
          assert.ok(Math.abs(margins.x-(width-(margins.x+margins.width)))<=3,
            context+' margens laterais desalinhadas: '+JSON.stringify(margins));
          const cardRects=await page.locator('.consult-diff-grid article').evaluateAll(els=>
            els.map(el=>{const r=el.getBoundingClientRect();return {left:r.left,right:r.right}}));
          for(const rect of cardRects){
            assert.ok(rect.left>=margins.x-2&&rect.right<=margins.x+margins.width+2,
              context+' cartão fora do container: '+JSON.stringify(rect));
          }
          const assurance=await page.locator('.consult-assurance').boundingBox();
          assert.ok(assurance&&assurance.x>=0&&assurance.x+assurance.width<=width+2,
            context+' quadro Compromisso com a melhoria cortado horizontalmente');
          if(width===1647&&height===790){
            assert.ok(assurance.y+assurance.height<=height-4,
              context+' quadro inferior cortado no monitor do print: '+JSON.stringify(assurance));
          }
        }
        if(route.cls==='consulting-contact'){
          const layout=await page.evaluate(()=>{
            const rect=sel=>{const r=document.querySelector(sel).getBoundingClientRect();
              return {top:r.top,bottom:r.bottom,left:r.left,right:r.right,width:r.width,height:r.height};
            };
            const a=document.querySelector('#open-consultoria-contact').getBoundingClientRect();
            const b=document.querySelector('.qh-contact-actions a').getBoundingClientRect();
            return {header:rect('.topbar'),stage:rect('.qh-contact-stage'),
              footer:rect('.site-footer'),title:rect('.qh-contact-introduction h1'),
              intro:rect('.qh-contact-introduction p'),actions:rect('.qh-contact-actions'),
              firstButton:{top:a.top,bottom:a.bottom},secondButton:{top:b.top,bottom:b.bottom},
              viewport:innerHeight,scrollHeight:document.documentElement.scrollHeight};
          });
          if(width>=1600&&height>=780){
            assert.ok(layout.footer.bottom<=height+4,
              context+' rodapé não coube na mesma tela: '+JSON.stringify(layout));
            assert.ok(layout.scrollHeight<=height+4,
              context+' rolagem desnecessária na página de contato: '+JSON.stringify(layout));
            assert.ok(Math.abs(layout.stage.bottom-layout.footer.top)<=3,
              context+' espaço entre conteúdo e rodapé: '+JSON.stringify(layout));
            assert.ok(layout.title.left<=48,
              context+' título afastado da margem da referência: '+JSON.stringify(layout));
            assert.ok(layout.actions.left>layout.title.right,
              context+' botões não estão à direita do título: '+JSON.stringify(layout));
            assert.ok(Math.abs(layout.firstButton.top-layout.secondButton.top)<=3,
              context+' botões desalinhados verticalmente: '+JSON.stringify(layout));
            console.log('LAYOUT CONSULTORIA CONTATO',width,height,JSON.stringify(layout));
          }
          assert.equal(await page.locator('#consultoria-contact-form').count(),1,context+' formulário ausente');
          assert.equal(await page.locator('#consultoria-contact-dialog').evaluate(el=>el.open),false,
            context+' formulário não deve estar aberto ao entrar');
          assert.ok(await page.locator('#open-consultoria-contact').isVisible(),
            context+' botão Solicitar proposta não aparece');
          await page.locator('#open-consultoria-contact').click();
          assert.equal(await page.locator('#consultoria-contact-dialog').evaluate(el=>el.open),true,
            context+' formulário não abriu ao clicar');
          assert.equal(await page.locator('#consultoria-contact-form select[name="interesse"] optgroup').count(),0,
            context+' formulário deve conservar a lista comercial');
          assert.equal(await page.locator('#form-feedback').textContent(),'',
            context+' aviso de envio não deve aparecer sem submissão');
          const btn=page.locator('#consultoria-contact-form button[type="submit"]');
          await btn.scrollIntoViewIfNeeded();
          assert.ok(await btn.isVisible(),context+' botão de envio não alcançável dentro da janela');
          await page.locator('#close-consultoria-contact').click();
          assert.equal(await page.locator('#consultoria-contact-dialog').evaluate(el=>el.open),false);
        }
        if([375,1647].includes(width)){
          await page.screenshot({path:'test-evidence/consultoria/'+route.cls+'-'+width+'x'+height+'.png',fullPage:true});
        }
        console.log('OK',context,'sem corte horizontal e com rodape fora da primeira dobra');
      }
      if(width<=1024){
        await page.goto(BASE+'/consultoria/',{waitUntil:'domcontentloaded'});
        const toggle=page.locator('.menu-toggle');
        await toggle.click();
        assert.equal(await toggle.getAttribute('aria-expanded'),'true','Menu móvel não abre '+width);
        await page.locator('.menu a[href="/consultoria/servicos/"]').click();
        await page.waitForURL('**/consultoria/servicos/');
        assert.equal(await page.locator('.menu-toggle').getAttribute('aria-expanded'),'false','Menu móvel não fecha '+width);
        console.log('OK menu móvel '+width);
      }
    }catch(err){
      failed=true;console.error('FALHA '+width+'x'+height+' '+err.message);
      await page.screenshot({path:'test-evidence/consultoria/erro-'+width+'x'+height+'.png',fullPage:true}).catch(()=>{});
    }finally{await page.close();}
  }
  for(const p of ['/','/software/','/academia/']){
    const page=await browser.newPage({viewport:{width:375,height:812},reducedMotion:'reduce'});
    try{
      const response=await page.goto(BASE+p,{waitUntil:'domcontentloaded',timeout:30000});
      assert.equal(response.status(),200,p+' indisponivel');
      const size=await page.evaluate(()=>({w:innerWidth,s:document.documentElement.scrollWidth}));
      assert.ok(size.s<=size.w+2,p+' largura incorreta');
      if(p==='/'){
        const cta=page.locator('#consultoria .qh-service-cta');
        assert.equal(await cta.getAttribute('href'),'/consultoria/','Botão institucional não abre o site novo');
        assert.ok((await cta.textContent()).includes('Conhecer a QHealth Consultoria'));
      }
      console.log('OK integridade',p);
    }catch(err){failed=true;console.error('FALHA integridade '+p,err.message);}
    finally{await page.close();}
  }
}finally{await browser.close();}
if(failed)process.exitCode=1;