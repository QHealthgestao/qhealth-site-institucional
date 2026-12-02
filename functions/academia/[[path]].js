// QHealth Academia — encaminhamento de rota sem compartilhar banco ou autenticação.
// Preserva a Academia na sua implantação Cloudflare Pages e apresenta as páginas
// no caminho público /academia/ do site institucional.
const ACADEMIA_ORIGIN = 'https://qhealth-academia.pages.dev';

export async function proxyAcademia({request}) {
  const incoming = new URL(request.url);
  const path = incoming.pathname;
  // O catch-all tambem pode receber /academia sem barra; preservar query e origem.
  if (path === '/academia') {
    incoming.pathname = '/academia/';
    return Response.redirect(incoming.toString(), 308);
  }
  const api = path === '/api/contato' || path.startsWith('/api/academia/');
  if (!api && !path.startsWith('/academia/')) {
    return new Response('Não encontrado', {status:404});
  }

  const upstreamPath = api ? path : path.slice('/academia'.length);
  const upstream = new URL(upstreamPath + incoming.search, ACADEMIA_ORIGIN);
  const forwarded = new Request(upstream.toString(), request);

  // O backend da Academia exige POST de mesma origem.
  // Reescrever apenas a origem do domínio oficial, não a de terceiros.
  if (forwarded.headers.get('Origin') === incoming.origin) {
    forwarded.headers.set('Origin', ACADEMIA_ORIGIN);
  }
  forwarded.headers.delete('Host');

  let response;
  try {
    response = await fetch(forwarded, {redirect:'manual'});
  } catch (error) {
    return new Response('Não foi possível acessar a QHealth Academia.', {
      status:502, headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'}
    });
  }

  const headers = new Headers(response.headers);
  const location = headers.get('Location');
  if (location) {
    const dest = new URL(location, upstream);
    if (dest.origin === ACADEMIA_ORIGIN) {
      const nextPath = dest.pathname.startsWith('/api/academia/') ||
        dest.pathname === '/api/contato' ? dest.pathname : '/academia' + dest.pathname;
      headers.set('Location', nextPath + dest.search + dest.hash);
    }
  }
  // A interface da Academia é uma aplicação de módulos ES servidos por proxy.
  // Não armazenar HTML/JS de versões anteriores no domínio institucional:
  // uma versão antiga apontava o PDF.js para /src/vendor fora de /academia/.
  if (api || /\.(?:m?js|html)$/.test(upstreamPath) || upstreamPath === '/') {
    headers.set('Cache-Control','no-store, max-age=0');
    headers.delete('ETag');
    headers.delete('Last-Modified');
  }

  return new Response(response.body, {
    status:response.status, statusText:response.statusText, headers
  });
}

export const onRequest = proxyAcademia;
