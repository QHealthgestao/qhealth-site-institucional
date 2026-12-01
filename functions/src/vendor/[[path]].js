// Compatibilidade de módulos PDF.js publicados antes da migração da Academia.
// Redireciona a URL antiga de worker para a única origem canônica em /academia/.
// Sem duplicação de conteúdo, sem exposição de arquivos privados e sem acesso ao R2.
const ASSETS=new Set(['pdf.worker.min.mjs','pdf.min.mjs','pdf-lib.esm.js']);
export function onRequest({request}){
 const url=new URL(request.url);
 const base='/src/vendor/';
 if(!url.pathname.startsWith(base))return new Response('Não encontrado',{status:404});
 const asset=url.pathname.slice(base.length);
 if(!ASSETS.has(asset))return new Response('Não encontrado',{status:404});
 const destination=new URL('/academia/src/vendor/'+asset+url.search,url.origin);
 return Response.redirect(destination.toString(),307);
}
