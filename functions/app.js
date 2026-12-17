// QHealth Software — somente /app no domínio institucional.
// O caminho sem barra redireciona para preservar CSS/JS relativos da aplicação.
import {proxySoftware} from './app/[[path]].js';

export function onRequest(context) {
  const url = new URL(context.request.url);
  if (url.pathname !== '/app') return proxySoftware(context);
  url.pathname = '/app/';
  return Response.redirect(url.toString(), 308);
}
