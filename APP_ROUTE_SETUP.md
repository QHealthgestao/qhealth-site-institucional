# Rota reservada do QHealth Software — `qhealth.com.br/app`

## Escopo e isolamento

Esta implementação **não** transfere o QHealth Software para o repositório institucional.
Somente duas funções da Cloudflare Pages são adicionadas:
- `functions/app.js`: redireciona `/app` para `/app/` com 308, preservando recursos relativos.
- `functions/app/[[path]].js`: encaminha apenas `/app/*` para a origem independente do QHealth Software.

O aplicativo permanece no repositório `QHealthgestao/qhealth-gestao`,
branch de homologação `feat/document-intelligence-v2-clean`, com hospedagem independente planejada na Cloudflare Pages.
Nenhuma mudança é necessária em `/`, `/academia`, `/notificar`, `/software`,
nas APIs, no banco ou nas permissões do Software.

## Situação antes da ativação

A função retorna `503` sob `/app/*` enquanto
`QHEALTH_SOFTWARE_ROUTE_ENABLED` não estiver exatamente `true`.
Não configurar o sinalizador na publicação principal até concluir os itens abaixo.
O cabeçalho `X-Robots-Tag: noindex, nofollow` permanece no ambiente de teste.
HTML, JavaScript e CSS não são armazenados em cache pelo proxy durante a homologação.

## Requisitos para disponibilizar o login em /app

1. Na **conta Cloudflare que já serve `qhealth.com.br`**, criar um projeto Pages independente chamado **`qhealth-software`** pela integração GitHub, usando somente o repositório `QHealthgestao/qhealth-gestao` e a branch **`feat/document-intelligence-v2-clean`**. Build de aplicação estática: preset **None**, sem comando de compilação, diretório de saída **raiz do repositório**. Não usar `main`.
2. Verificar que a origem exata `https://qhealth-software.pages.dev/` serve o login e os scripts. Não associar o domínio raiz a esse novo projeto; a raiz continua no projeto institucional.
3. No projeto Cloudflare Pages institucional (não no Software), configurar `QHEALTH_SOFTWARE_ORIGIN=https://qhealth-software.pages.dev` e `QHEALTH_SOFTWARE_ROUTE_ENABLED=true` para habilitar **apenas** `/app/*`.
4. Publicar a branch desta rota no projeto institucional **após** validar a origem. Não fazer alterações no software, Supabase, banco, Academia, Notificar ou raiz do domínio.
5. Abrir `https://qhealth.com.br/app/` e testar login, arquivos relativos, navegação, saída e os cinco perfis. O teste funcional final será feito pelo proprietário.

Observações:
- Não há conta Cloudflare conectada a esta conversa para executar os passos administrativos (criação de Pages, variáveis, publicação).
- O proxy ficará desativado por padrão até a origem estar vinculada. Publicar a rota antes disso abriria uma página 503, não o programa.
- Esta configuração não utiliza Vercel nem altera sua integração legada.
- Esta implementação envia somente `GET`/`HEAD` à origem estática. O frontend acessa o Supabase diretamente, como já faz na versão aprovada.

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
