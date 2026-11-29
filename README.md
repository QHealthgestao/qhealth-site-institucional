# Site Institucional QHealth

Site público da QHealth — **Software, Consultoria e Academia**.

**Slogan:** Gestão inteligente. Saúde mais segura.

## Arquitetura
- Site estático, independente do QHealth Software e do Control Center.
- `index.html`: página institucional completa, responsiva e sem etapa de compilação.
- `qhealth-logo-oficial.webp`: identidade visual oficial.
- `qhealth-gestao-riscos.webp`: captura real e preparada do módulo Gestão de Riscos.
- `_headers`: cabeçalhos de segurança da hospedagem.
- `robots.txt`: indexação pública.

## Publicação gratuita — Cloudflare Pages
1. Acessar **Workers & Pages → Create application → Pages → Connect to Git**.
2. Autorizar a conta GitHub `QHealthgestao` e selecionar **somente** este repositório.
3. Selecionar a branch de produção **main**.
4. Framework preset: **None**. Build command: **em branco**. Build output directory: **/** (raiz do repositório). Se o painel exigir uma pasta de saída, usar `.`.
5. Publicar e validar primeiro o domínio gratuito `*.pages.dev`.
6. Somente depois da homologação, adicionar `qhealth.com.br` e `www.qhealth.com.br` como domínios personalizados; ao migrar DNS, preservar integralmente registros MX/SPF/DKIM/TXT dos e-mails Lark e outros subdomínios ativos.

**Importante:** nunca conectar este projeto às bases do software ou modificar `qhealth-gestao` / `qhealth-control-center` por causa da hospedagem institucional.

## Contato comercial
O formulário estático prepara um e-mail para `danielfernando@qhealth.com.br`. Não há envio, armazenamento ou coleta automática de dados; o visitante confirma o envio no cliente de e-mail.

## Endereço oficial da Academia (novembro/2026)

- Endereço público: **https://qhealth.com.br/academia/**.
- A publicação institucional encaminha apenas `/academia/*`, `/api/academia/*` e `/api/contato` para o projeto Cloudflare Pages da Academia.
- Não altera o projeto, o banco D1, os materiais R2 nem o login da Academia.
- O subdomínio `academia.qhealth.com.br` permanece ativo para compatibilidade com links anteriores e certificados já emitidos.
- O novo caminho público requer a ativação de Pages Functions na publicação do site institucional. Conferir depois do deploy `/academia/`, `/academia/validar.html`, os recursos `/academia/src/`, as APIs e o login.

## QHealth Software — página institucional dedicada

- Endereço: **https://qhealth.com.br/software/**.
- Implementação em `software/` (HTML, CSS e JS), sem conexão com bancos, APIs privadas ou repositórios da aplicação QHealth Software.
- Respeita cores, fontes e estilo da página institucional principal.
- Usa as capturas reais existentes `qhealth-gestao-riscos.png` e `qhealth-notificacoes.png`.
- Formulário comercial utiliza FormSubmit, conforme o site institucional; a ativação do endereço de destino é um requisito externo e falhas não são apresentadas como entregas concluídas.
- Conferir navegação móvel, formulário, imagens, arquivos estáticos e integridade do domínio institucional após publicar.

## Navegação separada por página — QHealth Software (novembro/2026)

As seções comerciais foram distribuídas em páginas reais e independentes para evitar sobreposição de conteúdos nas âncoras da antiga página única:

- `/software/`: visão geral, imagem real da plataforma e faixa de valor.
- `/software/funcionalidades/`: módulos e áreas funcionais.
- `/software/como-funciona/`: metodologia, jornada da notificação à melhoria e exemplo de tela real.
- `/software/diferenciais/`: diferenciais e requisitos de acesso.
- `/software/apresentacao/`: formulário comercial.

As antigas URLs com `#funcionalidades`, `#fluxo`, `#diferenciais` e `#contato` são encaminhadas no navegador às respectivas páginas. Os arquivos de imagem, estilos, scripts e links institucionais usam caminhos absolutos para funcionar em qualquer profundidade. A navegação e os cinco endereços devem passar nos testes com dez larguras de tela.

## QHealth Consultoria — site próprio (29/11/2026)

A página institucional `/#consultoria` permanece apenas como apresentação da frente Consultoria e encaminha ao novo site por meio do botão **Conhecer a QHealth Consultoria**. O site independente mantém o padrão visual da marca, sem alterar a operação do Software ou da Academia.

- `/consultoria/`: visão geral, proposta de valor e jornada de quatro etapas.
- `/consultoria/servicos/`: seis frentes de atuação em qualidade, segurança do paciente, processos, auditorias, acreditação e indicadores.
- `/consultoria/como-funciona/`: diagnóstico, planejamento, implementação e acompanhamento.
- `/consultoria/diferenciais/`: abordagem contextualizada, construção com equipes e evidências.
- `/consultoria/proposta/`: formulário comercial com seis opções, direcionado a `consultoria@qhealth.com.br` pelo FormSubmit.

O formulário informa o resultado confirmado pelo serviço e não promete entrega quando o destinatário ainda precisar de ativação. Não armazenar dados de pacientes nem inserir informações de saúde. O CSS e o JS são independentes em `consultoria/`. A workflow `verificar-consultoria.yml` confere o domínio real e usa testes de navegador em 11 resoluções.
