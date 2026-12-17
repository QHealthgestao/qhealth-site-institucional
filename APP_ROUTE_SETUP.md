# Rota reservada do QHealth Software — `qhealth.com.br/app`

## Escopo e isolamento

Esta implementação **não** transfere o QHealth Software para o repositório institucional.
Somente duas funções da Cloudflare Pages são adicionadas:
- `functions/app.js`: redireciona `/app` para `/app/` com 308, preservando recursos relativos.
- `functions/app/[[path]].js`: encaminha apenas `/app/*` para a origem independente do QHealth Software.

O aplicativo permanece no repositório `QHealthgestao/qhealth-gestao`,
branch de homologação `feat/document-intelligence-v2-clean`, hospedagem Vercel.
Nenhuma mudança é necessária em `/`, `/academia`, `/notificar`, `/software`,
nas APIs, no banco ou nas permissões do Software.

## Situação antes da ativação

A função retorna `503` sob `/app/*` enquanto
`QHEALTH_SOFTWARE_ROUTE_ENABLED` não estiver exatamente `true`.
Não configurar o sinalizador na publicação principal até concluir os itens abaixo.
O cabeçalho `X-Robots-Tag: noindex, nofollow` permanece no ambiente de teste.
HTML, JavaScript e CSS não são armazenados em cache pelo proxy durante a homologação.

## Requisitos de ativação (Cloudflare Pages do site institucional)

1. Confirmar o projeto Cloudflare Pages vinculado a `qhealth-site-institucional`.
2. Confirmar uma **origem HTTPS do QHealth Software** que devolva os arquivos da branch homologada (não a `main` desatualizada).
3. Na Vercel, uma implantação `READY` da branch correta precisa estar acessível pela origem.
   Os endereços `*.vercel.app` podem exigir SSO e por isso não devem ser assumidos como públicos.
   Se necessário, usar domínio técnico `software-origin.qhealth.com.br` vinculado **somente** ao projeto
   do Software, sem alterar o DNS nem a associação de `qhealth.com.br`.
4. Configurar Cloudflare Access (ou mecanismo institucional de acesso com proteção equivalente)
   **exclusivamente para o caminho `/app/*` e `/app`** antes de liberar o backend.
   O login do aplicativo é adicional; não substitui a restrição de homologação.
5. Definir as variáveis de ambiente **no projeto Cloudflare Pages institucional**:
   - `QHEALTH_SOFTWARE_ORIGIN`: origem HTTPS validada do Software, sem caminho final.
   - `QHEALTH_SOFTWARE_ROUTE_ENABLED`: `true` somente depois das verificações anteriores.
6. Validar `/app` → `/app/` (308), tela de login e assets `/app/*.js`,
   `/app/*.css`, `/app/assets/*`, sessão e logout.
7. Revalidar explicitamente `/`, `/academia/`, `/software/`, `/consultoria/`
   e APIs existentes após o deploy. Verificar que cookies e dados não vazam entre projetos.

## Compatibilidade da aplicação

O arquivo `index.html` do QHealth Software utiliza caminhos relativos para os
assets; a barra final em `/app/` é necessária para que o navegador os resolva
dentro de `/app/` em vez da raiz institucional.

A função **não** encaminha cookies, autorização, Origin nem Referer do site
institucional para o servidor de origem. Isso não altera a conexão Supabase do
aplicativo, que é feita pelo próprio navegador e deve ser testada em homologação.

## Regra para liberação

Não fazer merge/publicação automática desta branch como produção até:
origem aprovada, acesso privado configurado, testes do proxy aprovados e confirmação
de que as rotas existentes continuam intactas.
