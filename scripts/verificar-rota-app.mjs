import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const source = readFileSync('functions/app/[[path]].js', 'utf8');
const entrySource = readFileSync('functions/app.js', 'utf8');
assert(source.includes("const PREFIX = '/app'"));
assert(!source.includes("qhealth-academia.pages.dev"));
assert(!source.includes("notificar.qhealth.com.br"));
assert(!source.includes('MutationObserver') && !source.includes('setInterval'));
const internal = source.replaceAll('export async function ', 'async function ').replace('export const onRequest = proxySoftware;', '');
const proxy = new Function('URL','Request','Response','Headers','fetch',internal+';return proxySoftware;');
const requests = [];
const upstreamFetch = async (input, opts) => {
  requests.push({url:input.url,method:input.method,headers:input.headers,redirect:opts.redirect});
  if (input.url.endsWith('/page'))return Response.redirect('https://software-origin.qhealth.com.br/login',302);
  if (input.url.endsWith('/external'))return Response.redirect('https://vercel.com/sso/login',302);
  return new Response('OK - ' + input.url, {status:200,headers:{'Content-Type':'text/plain', 'Set-Cookie':'origin=secret'}});
};
const handler = proxy(URL,Request,Response,Headers,upstreamFetch);
const origin='https://qhealth.com.br';
const env={QHEALTH_SOFTWARE_ROUTE_ENABLED:'true',QHEALTH_SOFTWARE_ORIGIN:'https://software-origin.qhealth.com.br'};
const run=(pathname,e=env,method='GET',headers={})=>handler({request:new Request(origin+pathname,{method,headers}),env:e});
for (const path of ['/','/academia/','/notificar/','/software/','/consultoria/','/api/academia/ping']) {
  const res=await run(path);
  assert.equal(res.status,404,'O proxy não pode interceptar '+path);
}
assert.equal(requests.length,0,'Rota fora de /app não pode fazer fetch.');
assert.equal((await run('/app')).status,308);
assert.equal((await run('/app/',{})).status,503,'Desabilitado por padrão.');
assert.equal((await run('/app/',{...env,QHEALTH_SOFTWARE_ORIGIN:'https://qhealth.com.br'})).status,503,'Bloquear loop no domínio principal.');
assert.equal((await run('/app/',{...env,QHEALTH_SOFTWARE_ORIGIN:'http://software-origin.qhealth.com.br'})).status,503,'Exigir HTTPS.');
assert.equal((await run('/app/',{...env,QHEALTH_SOFTWARE_ORIGIN:'https://notificar.qhealth.com.br'})).status,503,'Não usar Notificar como origem.');
assert.equal((await run('/app/',env,'POST')).status,405);
const fetched=await run('/app/assets/qhealth-logo.png?v=1',env,'GET',{Cookie:'academia=session','Authorization':'Bearer token','Referer':'https://qhealth.com.br/academia/'});
assert.equal(fetched.status,200);
assert.equal(requests.at(-1).url,'https://software-origin.qhealth.com.br/assets/qhealth-logo.png?v=1');
assert.equal(requests.at(-1).headers.has('cookie'),false);
assert.equal(requests.at(-1).headers.has('authorization'),false);
assert.equal(requests.at(-1).headers.has('referer'),false);
assert.equal(fetched.headers.has('set-cookie'),false);
assert.equal(fetched.headers.get('x-robots-tag'),'noindex, nofollow');
assert.equal(fetched.headers.get('cache-control'),'private, no-store, max-age=0');
const redirect=await run('/app/page');assert.equal(redirect.status,302);
assert.equal(redirect.headers.get('location'),'/app/login');
assert.equal((await run('/app/external')).status,503,'Não redirecionar o usuário a SSO externo.');
const entry=entrySource.replace(/^import .*;$/m,'').replace('export function onRequest','function onRequest');
const bare=new Function('proxySoftware','Response','URL',entry+';return onRequest;')(handler,Response,URL);
assert.equal((await bare({request:new Request(origin+'/app'),env})).headers.get('location'),origin+'/app/');
console.log('PASS verificar-rota-app: /app isolado, bloqueio seguro, proxy estático e sem vazamento de cookies.');
