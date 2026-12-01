(() => {
  // Enderecos antigos da pagina unica continuam abrindo a pagina certa.
  const legacyRoutes=Object.freeze({
    '#visao-geral':'/software/',
    '#funcionalidades':'/software/funcionalidades/',
    '#fluxo':'/software/como-funciona/',
    '#diferenciais':'/software/diferenciais/',
    '#contato':'/software/apresentacao/'
  });
  if((location.pathname==='/software/'||location.pathname==='/software/index.html')
    && Object.hasOwn(legacyRoutes,location.hash)){
    const next=legacyRoutes[location.hash];
    if(next!==location.pathname)location.replace(next+location.search);
  }

  const year = document.getElementById('footer-year');
  if (year) year.textContent = String(new Date().getFullYear());
  const menu = document.getElementById('site-menu');
  const toggle = document.querySelector('.menu-toggle');
  const setMenuOpen = open => {
    if (!menu || !toggle) return;
    menu.classList.toggle('open',open);
    toggle.setAttribute('aria-expanded',String(open));
    toggle.setAttribute('aria-label',open?'Fechar menu':'Abrir menu');
  };
  toggle?.addEventListener('click',() => setMenuOpen(!menu.classList.contains('open')));
  menu?.querySelectorAll('a').forEach(a => a.addEventListener('click',() => setMenuOpen(false)));
  window.addEventListener('keydown',e => {if(e.key === 'Escape')setMenuOpen(false);});

  // Filtros dos 17 recursos pertencem exclusivamente à página Diferenciais do Software.
  const featureButtons=[...document.querySelectorAll('.software-detail-filter')];
  const featureCards=[...document.querySelectorAll('.software-detail-card')];
  const featureCount=document.getElementById('software-detail-visible-count');
  const applyFeatureFilter=(category)=>{
    let visible=0;
    for(const card of featureCards){
      card.hidden=category!=='todos'&&!card.dataset.categories.split(' ').includes(category);
      if(!card.hidden)visible++;
    }
    for(const button of featureButtons){
      const selected=button.dataset.featureFilter===category;
      button.classList.toggle('active',selected);
      button.setAttribute('aria-pressed',String(selected));
    }
    if(featureCount)featureCount.textContent=String(visible);
  };
  if(featureButtons.length&&featureCards.length){
    featureButtons.forEach(button=>button.addEventListener('click',()=>applyFeatureFilter(button.dataset.featureFilter)));
    applyFeatureFilter('desempenho');
  }

  // Mesmo fluxo do site institucional: apresentação primeiro e formulário por clique.
  const contactDialog=document.getElementById('software-contact-dialog');
  document.getElementById('open-software-contact')?.addEventListener('click',()=>{
    if(contactDialog&&!contactDialog.open)contactDialog.showModal();
  });
  document.getElementById('close-software-contact')?.addEventListener('click',()=>contactDialog?.close());

  const form = document.getElementById('software-contact-form');
  const feedback = document.getElementById('form-feedback');
  const submit = form?.querySelector('button[type=submit]');
  const destination = 'comercial@qhealth.com.br';
  const report = (msg,status='neutral') => {
    if(feedback){feedback.textContent=msg;feedback.dataset.state=status;}
  };
  form?.addEventListener('submit',async e => {
    e.preventDefault();
    if(submit.disabled || !form.reportValidity())return;
    const data = new FormData(form);
    const name = String(data.get('nome')||'').trim();
    const institution = String(data.get('instituicao')||'').trim();
    const email = String(data.get('email')||'').trim();
    const phone = String(data.get('telefone')||'').trim();
    const interest = String(data.get('interesse')||'').trim();
    const message = String(data.get('mensagem')||'').trim();
    const digits = phone.replace(/\D/g,'');
    if(name.length<3||!institution||!email||!interest||message.length<12||digits.length<10||digits.length>13||!data.has('consentimento')){
      report('Confira os campos obrigatórios e informe um telefone válido com DDD.','error');
      return;
    }
    if(data.get('_honey')){report('Não foi possível processar a solicitação.','error');return;}
    submit.disabled = true;
    report('Encaminhando sua solicitação...','neutral');
    try{
      const payload = {
        name:name,email:email,phone:phone,organization:institution,
        interest:'QHealth Software — '+interest,message:message,
        _replyto:email,
        _subject:'[QHealth Software] Solicitação de apresentação — '+institution,
        _template:'table',_url:location.href,_honey:''
      };
      const response = await fetch('https://formsubmit.co/ajax/'+destination,{
        method:'POST',
        headers:{'Content-Type':'application/json','Accept':'application/json'},
        body:JSON.stringify(payload),
        credentials:'omit'
      });
      const result = await response.json().catch(()=>({}));
      const confirmed = response.ok && (result.success === true || result.success === 'true');
      if(confirmed){
        report('Solicitação aceita pelo serviço de envio. A equipe QHealth poderá responder aos dados informados.','success');
        form.reset();
      }else{
        const msg = String(result.message||'');
        if(/activat|confirma|confirm|verification/i.test(msg)){
          report('O e-mail comercial precisa concluir a ativação do formulário no serviço de envio. A entrega ainda não foi confirmada.','pending');
        }else{
          report('Não foi possível confirmar o envio. Escreva diretamente para '+destination+'.','error');
        }
      }
    }catch{
      report('Não foi possível confirmar o envio agora. Entre em contato pelo e-mail '+destination+'.','error');
    }finally{submit.disabled = false;}
  });
})();