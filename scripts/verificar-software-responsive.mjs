import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';

const BASE='https://qhealth.com.br';
const routes=[
  {path:'/software/',cls:'page-home',expected:'A qualidade acontece quando',current:'Visão geral'},
  {path:'/software/funcionalidades/',cls:'page-features',expected:'Ferramentas para conectar',current:'Funcionalidades'},
  {path:'/software/como-funciona/',cls:'page-how',expected:'Uma notificação não deve terminar',current:'Como funciona'},
  {path:'/software/como-funciona/tela-real/',cls:'page-how-real',expected:'Informação organizada para apoiar',current:'Como funciona'},
  {path:'/software/diferenciais/',cls:'page-differences',expected:'Não é sobre ter mais telas',current:'Diferenciais'},
  {path:'/software/apresentacao/',cls:'page-contact',expected:'Solicitar apresentação',current:'Solicitar apresentação'}
];
const sizes=[
  {width:320,height:568},{width:375,height:667},{width:430,height:932},
  {width:768,height:800},{width:1024,height:768},{width:1280,height:720},
  {width:1366,height:768},{width:1440,height:650},{width:1647,height:864},{width:1728,height:864},
  {width:1647,height:786},
  {width:1920,height:1080}
];
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
await mkdir('test-evidence/software',{recursive:true});
let failed=false;
try {
  const expectedVersion='site.css?v=20261201-1';
  let live=false;
  for (let attempt=1;attempt<=48;attempt++){
    try{
      const r=await fetch(BASE+'/software/funcionalidades/?check_version='+attempt,{cache:'no-store'});
      const html=r.ok?await r.text():'';
      const cssResp=await fetch(BASE+'/software/'+expectedVersion,{cache:'no-store'});
      const css=cssResp.ok?await cssResp.text():'';
      live=html.includes('page-features')&&html.includes(expectedVersion)&&css.includes('.software-page');
      if(live){console.log('Site novo confirmado no domínio:',expectedVersion);break;}
    }catch(e){console.log('Verificando publicação:',String(e.message||e));}
    await new Promise(resolve=>setTimeout(resolve,3000));
  }
  assert.ok(live,'A versão publicada das páginas independentes ainda não apareceu');
  // A página Como funciona usa a versão atualizada do CSS,
  // independentemente da versão que a página Funcionalidades mantém.
  // A versão do CSS da página Diferenciais carrega os 17 cartões migrados.
  let diffLive=false;
  for(let attempt=1;attempt<=36;attempt++){
    try{
      const r=await fetch(BASE+'/software/diferenciais/?ver='+attempt,{cache:'no-store'});
      const markup=r.ok?await r.text():'';
      diffLive=markup.includes('site.css?v=20261201-4')&&
        markup.includes('id="software-detail-grid"')&&markup.includes('Não é sobre ter mais telas');
      if(diffLive){console.log('Diferenciais do Software atualizados');break;}
    }catch(e){console.log('Conferindo publicação dos Diferenciais:',String(e.message||e));}
    await new Promise(resolve=>setTimeout(resolve,3000));
  }
  assert.ok(diffLive,'Os cartões antigos ainda não aparecem na rota Diferenciais do Software');
  let howLive=false;
  for(let attempt=1;attempt<=36;attempt++){
    try{
      const r=await fetch(BASE+'/software/como-funciona/?v='+attempt,{cache:'no-store'});
      const markup=r.ok?await r.text():'';
      howLive=markup.includes('site.css?v=20261129-18')&&markup.includes('class="how-journey"');
      if(howLive){console.log('Como funciona atualizado no domínio');break;}
    }catch(error){console.log('Conferindo a rota Como funciona:',String(error.message||error));}
    await new Promise(resolve=>setTimeout(resolve,3000));
  }
  assert.ok(howLive,'A nova versão de Como funciona ainda não apareceu no domínio oficial');
  let contactLive=false;
  for(let attempt=1;attempt<=36;attempt++){
    try{
      const r=await fetch(BASE+'/software/apresentacao/?check='+attempt,{cache:'no-store'});
      const markup=r.ok?await r.text():'';
      contactLive=markup.includes('site.css?v=contact-fit-screen-v2-20261201')&&markup.includes('software-contact-dialog')&&markup.includes('software-contact-form');
      if(contactLive){console.log('Apresentacao responsiva publicada no dominio');break;}
    }catch(error){console.log('Verificando o formulario:',String(error.message||error));}
    await new Promise(resolve=>setTimeout(resolve,3000));
  }
  assert.ok(contactLive,'A nova versão de apresentação ainda não apareceu no domínio oficial');
  let optionsLive=false;
  for(let attempt=1;attempt<=36;attempt++){
    try{
      const r=await fetch(BASE+'/software/apresentacao/?modulos='+attempt,{cache:'no-store'});
      const html=r.ok?await r.text():'';
      optionsLive=html.includes('Planos, valores e contratação')&&html.includes('Funcionalidades e recursos do Software')&&!html.includes('<optgroup');
      if(optionsLive){console.log('Lista de interesses do QHealth Software publicada');break;}
    }catch(error){console.log('Conferindo lista de módulos:',String(error.message||error));}
    await new Promise(resolve=>setTimeout(resolve,3000));
  }
  assert.ok(optionsLive,'As opções novas do formulário ainda não estão publicadas');

  // O padrão aprovado é em duas etapas para todos os canais.
  {
    const contactPage=await browser.newPage({viewport:{width:1440,height:900}});
    try{
      await contactPage.goto(BASE+'/#inicio',{waitUntil:'domcontentloaded'});
      await contactPage.locator('.topbar .nav-cta').click();
      await contactPage.waitForURL('**/#contato');
      assert.equal(await contactPage.locator('#contact-dialog').evaluate(el=>el.open),false,
        'Falar com QHealth deve levar à seção, sem abrir formulário');
      await contactPage.locator('#open-contact').click();
      assert.equal(await contactPage.locator('#contact-dialog').evaluate(el=>el.open),true,
        'Somente Solicitar apresentação deve abrir formulário');
      await contactPage.locator('#close-contact').click();
      await contactPage.goto(BASE+'/software/');
      await contactPage.locator('.topbar .nav-cta').click();
      await contactPage.waitForURL('**/software/apresentacao/');
      assert.equal(await contactPage.locator('#software-contact-dialog').evaluate(el=>el.open),false,
        'Software: modal não deve abrir antes do botão');
      await contactPage.locator('#open-software-contact').click();
      assert.equal(await contactPage.locator('#software-contact-form').isVisible(),true);
      await contactPage.locator('#close-software-contact').click();
      await contactPage.goto(BASE+'/consultoria/');
      await contactPage.locator('.topbar .nav-cta').click();
      await contactPage.waitForURL('**/consultoria/proposta/');
      assert.equal(await contactPage.locator('#consultoria-contact-dialog').evaluate(el=>el.open),false,
        'Consultoria: modal não deve abrir antes do botão');
      await contactPage.locator('#open-consultoria-contact').click();
      assert.equal(await contactPage.locator('#consultoria-contact-form').isVisible(),true);
      console.log('OK: QHealth, Software e Consultoria seguem o fluxo de contato em duas etapas');
    }catch(error){
      failed=true;console.error('FALHA: fluxo de contato QHealth/Software/Consultoria',error.message);
      await contactPage.screenshot({path:'test-evidence/software/falha-fluxo-contato.png',fullPage:true}).catch(()=>{});
    }finally{await contactPage.close();}
  }

  for (const {width,height} of sizes){
    const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,
      reducedMotion:'reduce',isMobile:width<=430,hasTouch:width<=430});
    try{
      for(const route of routes){
        const resp=await page.goto(BASE+route.path,{waitUntil:'domcontentloaded',timeout:30000});
        assert.equal(resp.status(),200,route.path+' HTTP '+resp.status());
        await page.evaluate(()=>document.fonts?.ready);
        const state=await page.evaluate(()=>{
          const h=document.querySelector('.topbar').getBoundingClientRect();
          const main=document.querySelector('main');
          const section=main?.querySelector('section');
          const r=section?.getBoundingClientRect();
          const header=document.querySelector('.menu a[aria-current="page"]');
          const brand=document.querySelector('.topbar .brand');
          const institutional=document.querySelector('.topbar .menu-institutional');
          const bad=[];
          for(const selector of ['.brand','.hero-copy','.hero-visual','.value-strip-inner',
             '.capability-feature','.section-heading','.flow-layout','.proof-layout',
             '.software-detail-grid','.software-detail-card','.contact-panel','.footer-grid']){
            for(const el of document.querySelectorAll(selector)){
              const display=getComputedStyle(el);
              if(display.display==='none'||display.visibility==='hidden')continue;
              const b=el.getBoundingClientRect();
              if(b.width>0&&(b.left< -2||b.right>innerWidth+2))bad.push({selector,left:Math.round(b.left),right:Math.round(b.right)});
            }
          }
          return {
            width:innerWidth,scrollWidth:document.documentElement.scrollWidth,
            headerBottom:h.bottom,sectionTop:r?.top??-999,
            current:header?.textContent?.trim()||null,
            brandTarget:brand?.getAttribute('href'),
            institutionalMenuPresent:Boolean(institutional),
            bodyClass:document.body.className,
            bad,mainText:main?.textContent||'',
            sectionIds:[...main.querySelectorAll('section[id]')].map(n=>n.id)
          };
        });
        const context=route.path+' '+width+'x'+height;
        assert.ok(state.bodyClass.includes(route.cls),context+' classe incorreta');
        assert.ok(state.mainText.includes(route.expected),context+' conteúdo errado');
        assert.equal(state.current,route.current,context+' menu ativo incorreto');
        assert.equal(state.brandTarget,'/software/',context+' logo aponta fora da Visão geral');
        const socialFooter=await page.evaluate(()=>{
          const identity=document.querySelector('.site-footer .footer-identity');
          const copyright=identity.querySelector('.footer-copyright');
          const img=identity.querySelector('img').getBoundingClientRect();
          const copy=copyright.getBoundingClientRect();
          const social=document.querySelector('.site-footer .footer-social');
          const socialRect=social.getBoundingClientRect();
          return {
            yearCount:document.querySelectorAll('#footer-year').length,
            text:copyright.textContent.trim(),
            copyrightBelowLogo:copy.top>=img.bottom-2,
            hasDuplicateSlogan:Boolean(identity.querySelector(':scope>span')),
            links:[...social.querySelectorAll('a.footer-social-link')].map(a=>a.href),
            icons:[...social.querySelectorAll('svg use')].map(el=>el.getAttribute('href')),
            whatsappPending:social.querySelectorAll('.footer-social-pending').length,
            allVisible: socialRect.left>=0&&socialRect.right<=innerWidth+2
          };
        });
        assert.equal(socialFooter.yearCount,1,context+' ano duplicado');
        assert.ok(socialFooter.text.includes('Todos os direitos reservados'),context+' copyright não está sob a logo');
        assert.ok(socialFooter.copyrightBelowLogo,context+' copyright acima da logo');
        assert.equal(socialFooter.hasDuplicateSlogan,false,context+' slogan duplicado');
        assert.deepEqual(socialFooter.links,[
          'https://www.linkedin.com/company/qhealthgestao',
          'https://www.instagram.com/qhealthgestao',
          'https://www.facebook.com/qhealthgestao'
        ],context+' links de redes não correspondem ao institucional');
        assert.deepEqual(socialFooter.icons,[
          '#s-social-linkedin','#s-social-instagram','#s-social-whatsapp','#s-social-facebook'
        ],context+' ícones não correspondem aos oficiais');
        assert.equal(socialFooter.whatsappPending,1,context+' WhatsApp sem número indevidamente clicável');
        assert.ok(socialFooter.allVisible,context+' ícones fora da tela');

        const logoStyle=await page.locator('.topbar .brand-product').evaluate(el=>{
          const style=getComputedStyle(el);
          const bounds=el.getBoundingClientRect();
          return {text:el.textContent.trim(),fontSize:parseFloat(style.fontSize),
            gradient:style.backgroundImage,clip:style.backgroundClip,
            left:bounds.left,right:bounds.right};
        });
        assert.equal(logoStyle.text,'SOFTWARE',context+' nome da marca alterado');
        assert.ok(logoStyle.gradient.includes('linear-gradient'),context+' falta degradê da marca HEALTH');
        assert.ok(logoStyle.clip.includes('text'),context+' degradê não aplicado às letras');
        const minLogoSize=width>1230?25:width>700?19:width>380?14:11;
        assert.ok(logoStyle.fontSize>=minLogoSize,context+' SOFTWARE pequeno demais no cabeçalho: '+logoStyle.fontSize);
        assert.ok(logoStyle.left>=0&&logoStyle.right<=width+1,context+' SOFTWARE fora da tela');

        assert.equal(state.institutionalMenuPresent,false,context+' menu institucional não removido');
        assert.ok(state.scrollWidth<=state.width+2,context+' rolagem horizontal '+(state.scrollWidth-state.width));
        assert.deepEqual(state.bad,[],context+' elementos fora da tela');
        assert.ok(state.sectionTop>=state.headerBottom-3,context+' topo coberto pelo menu');
        if(route.cls==='page-home') assert.deepEqual(state.sectionIds,['visao-geral'],context+' seções misturadas na home');
        if(route.cls==='page-features'){
          const fold=await page.evaluate(()=>{
            const footer=document.querySelector('.site-footer').getBoundingClientRect();
            const content=document.querySelector('.capabilities').getBoundingClientRect();
            return {footerTop:footer.top,contentBottom:content.bottom,viewport:innerHeight};
          });
          assert.ok(fold.footerTop>=height-2,context+' rodapé entrou na primeira tela');
          assert.ok(Math.abs(fold.contentBottom-fold.footerTop)<=3,context+' espaçamento estranho entre Funcionalidades e rodapé');
          assert.deepEqual(state.sectionIds,['funcionalidades'],context+' Funcionalidades deve ser uma única seção');
          assert.equal(await page.locator('.software-detail-card').count(),0,context+' os cartões foram duplicados fora de Diferenciais');
          assert.equal(await page.locator('.capability-note').count(),0,
            context+' aviso removido voltou à página Funcionalidades');
          assert.ok(!state.mainText.includes('A apresentação de cada módulo'),
            context+' texto dispensável não foi retirado');
          const cta=await page.locator('.capabilities-cta').boundingBox();
          const contentBox=await page.locator('.page-features .capabilities>.container').boundingBox();
          const cards=await page.locator('.capability-grid').boundingBox();
          assert.ok(contentBox&&cards,context+' container/cards ausentes');
          const maxWidth=Math.min(1360,width-((width<=380)?28:(width<=700)?34:52));
          assert.ok(contentBox.width<=maxWidth+2,context+' conteudo expandido lateralmente '+contentBox.width);
          assert.ok(contentBox.x>=Math.max(12,(width-1360)/2)-3,context+' margem esquerda ausente '+contentBox.x);
          assert.ok(Math.abs((width-(contentBox.x+contentBox.width))-contentBox.x)<=3,context+' conteudo nao centralizado');
          assert.ok(cards.x>=contentBox.x-2&&cards.x+cards.width<=contentBox.x+contentBox.width+2,context+' cards fora do container');
          assert.ok(cta&&cta.width>0,context+' faixa de apresentação ausente');
          if(width>=1280&&height>=720){
            assert.ok(cta.y+cta.height<=height+8,context+' faixa final ultrapassa a altura visível');
            // A segunda seção, agora exclusiva de recursos do Software, vem após a primeira dobra.
          }
        }
        if(route.cls==='page-how'){
          const fold=await page.evaluate(()=>{
            const footer=document.querySelector('.site-footer').getBoundingClientRect();
            const main=document.querySelector('.software-main').getBoundingClientRect();
            const section=document.querySelector('.how-journey').getBoundingClientRect();
            return {footerTop:footer.top,mainBottom:main.bottom,sectionBottom:section.bottom,viewport:innerHeight};
          });
          assert.ok(fold.footerTop>=height-2,context+' rodapé cortado na primeira tela: '+JSON.stringify(fold));
          assert.ok(fold.mainBottom>=height-2,context+' área principal não ocupa a primeira tela: '+JSON.stringify(fold));
          assert.ok(Math.abs(fold.sectionBottom-fold.footerTop)<=3,context+' diferença entre a seção e o rodapé');
          assert.deepEqual(state.sectionIds,['fluxo'],context+' Como funciona dividido em múltiplas seções');
          assert.equal(await page.locator('.how-actions .how-secondary').count(),0,
            context+' link Solicitar apresentação precisa estar ausente do fluxo');
          assert.equal(await page.locator('.how-actions a').count(),1,
            context+' manter apenas Ver tela real do sistema');
          assert.ok((await page.locator('.how-actions a').textContent()).includes('Ver tela real do sistema'),
            context+' CTA Ver tela real foi alterada');
          const journey=await page.locator('.how-journey').boundingBox();
          const hasLink=await page.locator('a[href="/software/como-funciona/tela-real/"]').count();
          assert.equal(hasLink,1,context+' tela real sem link');
          if(width>=1280&&height>=700)assert.ok(journey.y+journey.height<=height+10,context+' Como funciona ultrapassa a tela');
        }
        if(route.cls==='page-differences'){
          const fold=await page.evaluate(()=>{
            const footer=document.querySelector('.site-footer').getBoundingClientRect();
            const main=document.querySelector('.software-main').getBoundingClientRect();
            const directory=document.querySelector('.software-detail-section').getBoundingClientRect();
            const assurance=document.querySelector('.software-main>.assurance').getBoundingClientRect();
            const cards=[...document.querySelectorAll('.software-detail-card:not([hidden])')]
              .map(e=>e.getBoundingClientRect().bottom);
            return {footerTop:footer.top,mainBottom:main.bottom,directoryBottom:directory.bottom,
              bandTop:assurance.top,bandBottom:assurance.bottom,cardBottom:Math.max(...cards),
              viewport:innerHeight,bodyScrollHeight:document.documentElement.scrollHeight};
          });
          assert.equal(await page.locator('.software-main>.assurance').count(),1,
            context+' a faixa Acesso e Responsabilidades precisa permanecer nesta página');
          assert.ok(Math.abs(fold.bandTop-fold.directoryBottom)<=3,
            context+' faixa separada da grade de recursos: '+JSON.stringify(fold));
          assert.ok(Math.abs(fold.bandBottom-fold.footerTop)<=3,
            context+' faixa não fica imediatamente acima do rodapé');
          assert.ok(fold.cardBottom<fold.bandTop-3,
            context+' cartões invadem a faixa: '+JSON.stringify(fold));
          if(width>=1280&&height>=760){
            assert.ok(fold.bandBottom<=height+3,
              context+' faixa inferior não coube na mesma tela: '+JSON.stringify(fold));
            assert.ok(fold.cardBottom<=height-50,
              context+' cartões não couberam antes da faixa: '+JSON.stringify(fold));
          }
          assert.ok(fold.footerTop>=height-2,
            context+' rodapé invade a área principal: '+JSON.stringify(fold));
          assert.deepEqual(state.sectionIds,['diferenciais'],context+' rota deve conter os diferenciais do Software');
          const resources=page.locator('.software-detail-card');
          assert.equal(await resources.count(),17,context+' cartões originais incompletos');
          assert.equal(await page.locator('.software-detail-filter').count(),4,context+' filtros originais ausentes');
          assert.equal(await resources.filter({visible:true}).count(),5,context+' filtro inicial Desempenho incorreto');
          for(const [category,expected] of [['governanca',4],['pessoas',4],['seguranca',4],['desempenho',5]]){
            await page.locator('[data-feature-filter="'+category+'"]').click();
            assert.equal(await resources.filter({visible:true}).count(),expected,
              context+' filtro '+category+' incorreto');
          }
          const detailLayout=await page.evaluate(()=>{
            const filters=document.querySelector('.software-detail-filters').getBoundingClientRect();
            const cards=document.querySelector('.software-detail-grid').getBoundingClientRect();
            const titleEl=document.querySelector('.software-detail-head .section-title');
            const title=titleEl.getBoundingClientRect();
            const range=document.createRange();range.selectNodeContents(titleEl);
            const titleText=range.getBoundingClientRect();
            return {filtersBottom:filters.bottom,cardsTop:cards.top,titleWidth:title.width,
              titleTextWidth:titleText.width,titleTextHeight:titleText.height,
              fontSize:parseFloat(getComputedStyle(titleEl).fontSize)};
          });
          assert.ok(detailLayout.cardsTop-detailLayout.filtersBottom>=19,
            context+' filtros encostados nos cartões: '+JSON.stringify(detailLayout));
          if(width>=1500){
            assert.ok(detailLayout.fontSize>=56,
              context+' título ainda pequeno: '+JSON.stringify(detailLayout));
            assert.ok(detailLayout.titleTextWidth>=detailLayout.titleWidth*.86,
              context+' título não preenche a largura marcada: '+JSON.stringify(detailLayout));
            assert.ok(detailLayout.titleTextHeight<detailLayout.fontSize*1.5,
              context+' título não cabe em uma linha: '+JSON.stringify(detailLayout));
          }
          const directory=await page.locator('.software-detail-grid').boundingBox();
          assert.ok(directory&&directory.x>=-2&&directory.x+directory.width<=width+2,
            context+' grade de diferenciais fora da tela');
        }
        if(route.cls==='page-contact'){
          assert.deepEqual(state.sectionIds,['contato'],context+' seção de contato alterada');
          const layout=await page.evaluate(()=>{
            const rect=sel=>{const r=document.querySelector(sel).getBoundingClientRect();
              return {top:r.top,bottom:r.bottom,left:r.left,right:r.right,height:r.height,width:r.width};};
            const heading=document.querySelector('.qh-contact-introduction h1');
            const b1=document.querySelector('#open-software-contact').getBoundingClientRect();
            const b2=document.querySelector('.qh-contact-actions a').getBoundingClientRect();
            return {header:rect('.topbar'),stage:rect('.qh-contact-stage'),
              footer:rect('.site-footer'),title:rect('.qh-contact-introduction h1'),
              description:rect('.qh-contact-introduction p'),actions:rect('.qh-contact-actions'),
              firstButton:{left:b1.left,right:b1.right,top:b1.top,bottom:b1.bottom},
              secondButton:{left:b2.left,right:b2.right,top:b2.top,bottom:b2.bottom},
              scrollHeight:document.documentElement.scrollHeight,viewport:innerHeight};
          });
          if(width>=1600&&height>=780){
            assert.ok(layout.footer.bottom<=height+4,
              context+' rodapé não coube na mesma tela: '+JSON.stringify(layout));
            assert.ok(layout.scrollHeight<=height+4,
              context+' página exige rolagem desnecessária no desktop: '+JSON.stringify(layout));
            assert.ok(layout.stage.top>=layout.header.bottom-2,
              context+' seção começa sob o cabeçalho: '+JSON.stringify(layout));
            assert.ok(Math.abs(layout.stage.bottom-layout.footer.top)<=3,
              context+' existe espaço entre a seção e o rodapé: '+JSON.stringify(layout));
            assert.ok(layout.title.left<=48,
              context+' título afastado da margem da referência: '+JSON.stringify(layout));
            assert.ok(layout.actions.left>layout.title.right,
              context+' ações não estão à direita do texto: '+JSON.stringify(layout));
            assert.ok(Math.abs(layout.firstButton.top-layout.secondButton.top)<=3,
              context+' botões desalinhados: '+JSON.stringify(layout));
            console.log('LAYOUT APRESENTAÇÃO',width,height,JSON.stringify(layout));
          }
          if(width===1647&&height===786){
            await page.screenshot({path:'test-evidence/software/apresentacao-referencia-1647x786.png',fullPage:true});
          }
          assert.equal(await page.locator('#software-contact-dialog').evaluate(el=>el.open),false,
            context+' janela aberta sem clique');
          assert.ok(await page.locator('#open-software-contact').isVisible(),
            context+' botão de apresentação ausente');
          await page.locator('#open-software-contact').click();
          assert.equal(await page.locator('#software-contact-dialog').evaluate(el=>el.open),true,
            context+' formulário não abriu após clique');
          const options=await page.locator('#software-contact-form select[name="interesse"] option').allTextContents();
          assert.deepEqual(options,[
            'Selecione o assunto','Apresentação do QHealth Software','Demonstração da plataforma',
            'Funcionalidades e recursos do Software','Planos, valores e contratação',
            'Implantação e configuração do Software','Dúvidas comerciais sobre o Software'
          ],context+' opções comerciais diferentes');
          const submit=page.locator('#software-contact-form button[type="submit"]');
          await submit.scrollIntoViewIfNeeded();
          assert.ok(await submit.isVisible(),context+' envio inacessível na janela');
          await page.locator('#close-software-contact').click();
          assert.equal(await page.locator('#software-contact-dialog').evaluate(el=>el.open),false);
        }
        if([375,1366,1728].includes(width)){
          await page.screenshot({path:'test-evidence/software/'+route.cls+'-'+width+'x'+height+'.png',fullPage:true});
        }
        console.log('OK',context,'sem cortes nem seções misturadas');
      }
      if(width<=1024){
        await page.goto(BASE+'/software/funcionalidades/',{waitUntil:'domcontentloaded'});
        const toggle=page.locator('.menu-toggle');
        await toggle.click();
        assert.equal(await toggle.getAttribute('aria-expanded'),'true','Menu não abre '+width);
        await page.locator('.menu a[href="/software/como-funciona/"]').click();
        await page.waitForURL('**/software/como-funciona/');
        assert.equal(await page.locator('.topbar .brand').getAttribute('href'),'/software/','Logo do Software deve voltar à Visão geral');
        assert.equal(await page.locator('.menu-toggle').getAttribute('aria-expanded'),'false','Menu não fecha '+width);
        console.log('OK',width,'navegação móvel entre páginas');
      }
    }catch(e){
      failed=true;
      console.error('FALHA',width,height,e.message);
      await page.screenshot({path:'test-evidence/software/falha-'+width+'x'+height+'.png',fullPage:true}).catch(()=>{});
    }finally{await page.close();}
  }
  const redirect=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce'});
  try{
    await redirect.goto(BASE+'/software/?utm_source=chatgpt.com#funcionalidades',{waitUntil:'domcontentloaded',timeout:30000});
    await redirect.waitForURL('**/software/funcionalidades/?utm_source=chatgpt.com',{timeout:15000});
    assert.ok(redirect.url().includes('/software/funcionalidades/'),'Link antigo não encaminhado');
    console.log('OK link antigo #funcionalidades preservado');
  }catch(e){failed=true;console.error('FALHA link antigo',e.message);}
  finally{await redirect.close();}
  // Validação da página institucional exatamente no arranjo horizontal aprovado:
  // título e descrição em largura total, quatro cartões na mesma linha e faixa abaixo.
  let institutionalLive=false;
  for(let i=1;i<=48;i++){
    try{
      const response=await fetch(BASE+'/?diferenciais_visual='+i,{cache:'no-store'});
      institutionalLive=response.ok&&(await response.text()).includes('data-layout="fullwidth-typography-20261201"');
      if(institutionalLive)break;
    }catch(e){console.log('Conferindo publicação do institucional:',String(e.message||e));}
    await new Promise(resolve=>setTimeout(resolve,3000));
  }
  assert.ok(institutionalLive,'Novo layout horizontal de Diferenciais ainda não publicado');
  for(const {width,height} of [
    {width:375,height:812},{width:768,height:800},{width:1366,height:768},
    {width:1648,height:864},{width:1920,height:1080}
  ]){
    const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,reducedMotion:'reduce'});
    try{
      const response=await page.goto(BASE+'/#diferenciais',{waitUntil:'domcontentloaded',timeout:30000});
      assert.equal(response.status(),200,'Institucional indisponível');
      await page.evaluate(()=>document.fonts?.ready);
      const box=await page.evaluate(()=>{
        const rect=selector=>{const e=document.querySelector(selector),r=e?.getBoundingClientRect();
          return r?{x:r.x,y:r.y,width:r.width,height:r.height,bottom:r.bottom,right:r.right}:null;};
        return {
          title:rect('.institutional-diff-head .section-title'),
          description:rect('.institutional-diff-head .section-lead'),
          cards:[...document.querySelectorAll('.institutional-diff-step')].map(e=>{
            const r=e.getBoundingClientRect();return {y:r.y,bottom:r.bottom,x:r.x,right:r.right};
          }),
          banner:rect('.institutional-diff-outcome'),
          section:rect('.institutional-diff'),scrollWidth:document.documentElement.scrollWidth,
          computedLineHeight:parseFloat(getComputedStyle(document.querySelector('.institutional-diff-head .section-title')).lineHeight),
          titleFontSize:parseFloat(getComputedStyle(document.querySelector('.institutional-diff-head .section-title')).fontSize),
          descriptionFontSize:parseFloat(getComputedStyle(document.querySelector('.institutional-diff-head .section-lead')).fontSize)
        };
      });
      assert.ok(box.title&&box.description&&box.banner,'Seção Diferenciais incompleta');
      assert.equal(box.cards.length,4,'Diferenciais sem quatro cartões');
      assert.ok(box.description.y>=box.title.bottom-2,
        'Texto descritivo deve vir abaixo do título, não ao lado: '+JSON.stringify(box));
      assert.ok(box.banner.y>=Math.max(...box.cards.map(x=>x.bottom))+12,
        'Faixa Nossa Proposta de Valor sobreposta aos cartões');
      assert.ok(box.scrollWidth<=width+2,'Rolagem horizontal na página Diferenciais: '+JSON.stringify(box));
      if(width>=1200){
        assert.ok(box.cards.every(x=>Math.abs(x.y-box.cards[0].y)<3),
          'Quatro cartões não alinhados na mesma linha');
      }
      if(width>=1500){
        assert.ok(box.title.height<box.computedLineHeight*1.5,
          'Título da página Diferenciais quebrou em mais de uma linha: '+JSON.stringify(box));
      }
      if(width===1648){
        assert.ok(box.titleFontSize>=53,
          'Título da área destacada não aumentou suficientemente: '+JSON.stringify(box));
        assert.ok(box.descriptionFontSize>=18.7,
          'Descrição da área destacada não aumentou suficientemente: '+JSON.stringify(box));
        assert.ok(box.banner.bottom<=height+5,
          'Faixa final cortada na captura de 1648x864: '+JSON.stringify(box));
        await page.screenshot({path:'test-evidence/software/institucional-diferenciais-1648x864.png'});
      }
      console.log('OK Diferenciais institucional',width,height,
        'título largura total, descrição abaixo, 4 cartões e faixa final');
    }catch(e){
      failed=true;
      console.error('FALHA Diferenciais institucional',width,height,e.message);
      await page.screenshot({path:'test-evidence/software/falha-institucional-'+width+'x'+height+'.png',fullPage:true}).catch(()=>{});
    }finally{await page.close();}
  }
  // Ecossistema: o texto à direita desce no desktop sem cobrir os três cartões.
  for(const width of [375,1648]){
    const height=width===1648?864:812;
    const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
    try{
      const response=await page.goto(BASE+'/?ecossistema_alinhamento=20261201#ecossistema',
        {waitUntil:'domcontentloaded',timeout:30000});
      assert.equal(response.status(),200,'Página Ecossistema indisponível');
      await page.evaluate(()=>document.fonts?.ready);
      const metrics=await page.evaluate(()=>{
        const lead=document.querySelector('.ecosystem .section-lead');
        const title=document.querySelector('.ecosystem .section-title');
        const cards=document.querySelector('.ecosystem .pillar-grid');
        const p=lead.getBoundingClientRect(),h=title.getBoundingClientRect(),c=cards.getBoundingClientRect();
        return {marginTop:parseFloat(getComputedStyle(lead).marginTop),
          leadTop:p.top,leadBottom:p.bottom,titleTop:h.top,cardsTop:c.top,
          scrollWidth:document.documentElement.scrollWidth};
      });
      assert.equal(metrics.marginTop,width===1648?46:16,
        'Alinhamento do parágrafo difere do solicitado: '+JSON.stringify(metrics));
      assert.ok(metrics.leadBottom<=metrics.cardsTop-4,
        'Descrição invadiu os cartões do Ecossistema: '+JSON.stringify(metrics));
      assert.ok(metrics.scrollWidth<=width+2,
        'Ecossistema criou rolagem horizontal: '+JSON.stringify(metrics));
      if(width===1648){
        assert.ok(metrics.leadTop>=metrics.titleTop+12,
          'Texto não foi abaixado no desktop: '+JSON.stringify(metrics));
        await page.screenshot({path:'test-evidence/software/institucional-ecossistema-texto-1648x864.png'});
      }
      console.log('OK Ecossistema',width,'texto abaixo e cartões preservados');
    }catch(e){
      failed=true;console.error('FALHA Ecossistema',width,e.message);
    }finally{await page.close();}
  }
  for(const route of ['/','/academia/']){
    const p=await browser.newPage({viewport:{width:375,height:812},reducedMotion:'reduce'});
    try{
      const r=await p.goto(BASE+route,{waitUntil:'domcontentloaded',timeout:30000});
      assert.equal(r.status(),200,route+' indisponível');
      const size=await p.evaluate(()=>({w:innerWidth,sw:document.documentElement.scrollWidth}));
      assert.ok(size.sw<=size.w+2,route+' com largura acima da tela');
      console.log('OK integridade',route);
    }catch(e){failed=true;console.error('FALHA integridade',route,e.message);}
    finally{await p.close();}
  }
}finally{await browser.close();}
if(failed)process.exitCode=1;
