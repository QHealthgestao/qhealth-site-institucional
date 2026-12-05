import test from 'node:test';
import assert from 'node:assert/strict';
import {proxyAcademia} from '../functions/academia/[[path]].js';
const origin='https://qhealth.com.br',v='a'.repeat(20);
test('cache curto exclusivo de módulos e CSS versionados, jamais HTML ou API',async t=>{
 let type='application/javascript',setCookie=false,status=200;
 t.mock.method(globalThis,'fetch',async request=>{assert.equal(new URL(request.url).origin,'https://qhealth-academia.pages.dev');return new Response('test',{status,headers:{'Content-Type':type,'Cache-Control':'no-store',...(setCookie?{'Set-Cookie':'private=1'}:{})}});});
 const get=async(path,method='GET')=>proxyAcademia({request:new Request(origin+path,{method})});
 assert.equal((await get('/academia/src/app.js?v='+v)).headers.get('Cache-Control'),'public, max-age=300');
 for(const p of ['/academia/src/app.js','/academia/src/app.js?v=bad','/academia/src/app.js?v='+v+'&extra=1','/academia/?v='+v,'/academia/validar.html?v='+v,'/api/academia/admin-auth?v='+v])assert.match((await get(p)).headers.get('Cache-Control'),/no-store/);
 assert.match((await get('/academia/src/app.js?v='+v,'POST')).headers.get('Cache-Control'),/no-store/);
 setCookie=true;assert.match((await get('/academia/src/app.js?v='+v)).headers.get('Cache-Control'),/no-store/);
 setCookie=false;type='text/html';assert.match((await get('/academia/src/app.js?v='+v)).headers.get('Cache-Control'),/no-store/);
 type='text/css';assert.equal((await get('/academia/src/styles.css?v='+v)).headers.get('Cache-Control'),'public, max-age=300');
 status=404;assert.match((await get('/academia/src/styles.css?v='+v)).headers.get('Cache-Control'),/no-store/);
});
