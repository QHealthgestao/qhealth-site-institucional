(() => {
  const year = document.getElementById('footer-year');
  if(year) year.textContent = String(new Date().getFullYear());
  const menu = document.getElementById('site-menu');
  const toggle = document.querySelector('.menu-toggle');
  const setMenuOpen = open => {
    if(!menu || !toggle) return;
    menu.classList.toggle('open',open);
    toggle.setAttribute('aria-expanded',String(open));
    toggle.setAttribute('aria-label',open?'Fechar menu':'Abrir menu');
  };
  toggle?.addEventListener('click',() => setMenuOpen(!menu.classList.contains('open')));
  menu?.querySelectorAll('a').forEach(a => a.addEventListener('click',() => setMenuOpen(false)));
  window.addEventListener('keydown',e => { if(e.key==='Escape') setMenuOpen(false); });

  // Mesmo fluxo do site institucional: apresentação primeiro e formulário por clique.
  const contactDialog=document.getElementById('consultoria-contact-dialog');
  document.getElementById('open-consultoria-contact')?.addEventListener('click',()=>{
    if(contactDialog&&!contactDialog.open)contactDialog.showModal();
  });
  document.getElementById('close-consultoria-contact')?.addEventListener('click',()=>contactDialog?.close());

  const form = document.getElementById('consultoria-contact-form');
  const feedback = document.getElementById('form-feedback');
  const submit = form?.querySelector('button[type="submit"]');
  const destination = 'consultoria@qhealth.com.br';
  const report = (message,status='neutral') => {
    if(feedback){feedback.textContent=message;feedback.dataset.state=status;}
  };
  form?.addEventListener('submit',async event => {
    event.preventDefault();
    if(submit.disabled || !form.reportValidity())return;
    const data=new FormData(form);
    const name=String(data.get('nome')||'').trim();
    const institution=String(data.get('instituicao')||'').trim();
    const email=String(data.get('email')||'').trim();
    const phone=String(data.get('telefone')||'').trim();
    const interest=String(data.get('interesse')||'').trim();
    const message=String(data.get('mensagem')||'').trim();
    const digits=phone.replace(/\D/g,'');
    if(name.length<3||!institution||!email||!interest||message.length<12||
      digits.length<10||digits.length>13||!data.has('consentimento')){
      report('Confira os campos obrigatórios e informe um telefone válido com DDD.','error');return;
    }
    if(data.get('_honey')){report('Não foi possível processar a solicitação.','error');return;}
    submit.disabled=true;
    report('Encaminhando sua solicitação...','neutral');
    try{
      const payload={
        name,email,phone,organization:institution,
        interest:'QHealth Consultoria — '+interest,message,
        _replyto:email,
        _subject:'[QHealth Consultoria] Solicitação — '+institution,
        _template:'table',_url:location.href,_honey:''
      };
      const response=await fetch('https://formsubmit.co/ajax/'+destination,{
        method:'POST',
        headers:{'Content-Type':'application/json','Accept':'application/json'},
        body:JSON.stringify(payload),
        credentials:'omit'
      });
      const result=await response.json().catch(()=>({}));
      const confirmed=response.ok&&(result.success===true||result.success==='true');
      if(confirmed){
        report('Solicitação aceita pelo serviço de envio. A equipe QHealth poderá responder aos dados informados.','success');
        form.reset();
      }else{
        const msg=String(result.message||'');
        if(/activat|confirma|confirm|verification/i.test(msg)){
          report('O endereço de e-mail da Consultoria precisa concluir a ativação do serviço de formulários. A entrega ainda não foi confirmada.','pending');
        }else{
          report('Não foi possível confirmar o envio. Escreva diretamente para '+destination+'.','error');
        }
      }
    }catch{
      report('Não foi possível confirmar o envio. Entre em contato pelo e-mail '+destination+'.','error');
    }finally{submit.disabled=false;}
  });
})();