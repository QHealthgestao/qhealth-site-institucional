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
  // Cache curto apenas de recursos estáticos versionados pelo build da Academia.
  // HTML, APIs, respostas com cookies e arquivos sem versão continuam sem cache.
  const versioned = !api && ['GET','HEAD'].includes(request.method) &&
    /^\/src\/[a-zA-Z0-9_.-]+\.(?:m?js|css)$/.test(upstreamPath) &&
    /^[a-f0-9]{20}$/.test(incoming.searchParams.get('v')||'') &&
    [...incoming.searchParams.keys()].length===1 &&
    response.status===200 && !headers.has('Set-Cookie') &&
    /^(?:text\/(?:javascript|css)|application\/javascript)(?:;|$)/i.test(headers.get('Content-Type')||'');
  if(versioned) {
    headers.set('Cache-Control','public, max-age=300');
  } else if (api || /\.(?:m?js|html|css)$/.test(upstreamPath) || upstreamPath === '/') {
    headers.set('Cache-Control','no-store, max-age=0');
    headers.delete('ETag');
    headers.delete('Last-Modified');
  }

  return new Response(response.body, {
    status:response.status, statusText:response.statusText, headers
  });
}

export const onRequest = proxyAcademia;
