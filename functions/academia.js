// /academia deve ter barra final para que imagens e scripts relativos funcionem.
// A rota com barra também atende diretamente à Academia, sem redirecionamento cíclico.
import {proxyAcademia} from './academia/[[path]].js';

export function onRequest(context) {
  const url = new URL(context.request.url);
  if (url.pathname !== '/academia') return proxyAcademia(context);
  url.pathname = '/academia/';
  return Response.redirect(url.toString(), 308);
}
