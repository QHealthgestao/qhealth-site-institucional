// QHealth Software — proxy restrito ao prefixo /app/.
// Isolado das rotas /, /academia, /notificar, /software e das APIs institucionais.
// A publicação fica desativada até que a origem correta e o controle de acesso
// de homologação tenham sido conferidos na hospedagem.
const PREFIX = '/app';
const unavailableHeaders = {
  'Content-Type': 'text/plain; charset=utf-8',
  'Cache-Control': 'private, no-store, max-age=0',
  'X-Robots-Tag': 'noindex, nofollow',
  'X-Content-Type-Options': 'nosniff'
};

function validOrigin(value) {
  if (typeof value !== 'string') return null;
  let parsed;
  try { parsed = new URL(value); } catch { return null; }
  if (parsed.protocol !== 'https:' || parsed.pathname !== '/' ||
      parsed.search || parsed.hash || parsed.username || parsed.password ||
      parsed.port) return null;

  // Não aceitar o próprio site: evitar loop na rota /app.
  const trustedVercel = /^qhealth-gestao(?:-[a-z0-9-]+)?\.vercel\.app$/i.test(parsed.hostname);
  const trustedCustom = parsed.hostname === 'software-origin.qhealth.com.br';
  return trustedVercel || trustedCustom ? parsed.origin : null;
}

export async function proxySoftware({request, env = {}}) {
  const incoming = new URL(request.url);
  const path = incoming.pathname;
  if (path === PREFIX) {
    incoming.pathname = PREFIX + '/';
    return Response.redirect(incoming.toString(), 308);
  }
  if (!path.startsWith(PREFIX + '/')) {
    return new Response('Não encontrado.', {status: 404, headers: unavailableHeaders});
  }
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response('Método não permitido.', {
      status: 405, headers: {...unavailableHeaders, Allow: 'GET, HEAD'}
    });
  }
  // Nunca publicar sem habilitação explícita na Cloudflare Pages.
  if (env.QHEALTH_SOFTWARE_ROUTE_ENABLED !== 'true') {
    return new Response('QHealth Software: acesso em preparação para homologação.', {
      status: 503, headers: unavailableHeaders
    });
  }

  const origin = validOrigin(env.QHEALTH_SOFTWARE_ORIGIN);
  if (!origin) {
    return new Response('QHealth Software: origem de homologação não configurada.', {
      status: 503, headers: unavailableHeaders
    });
  }

  const relativePath = path.slice(PREFIX.length);
  const upstream = new URL(relativePath + incoming.search, origin);
  const headers = new Headers(request.headers);
  // Cookies de Academia/Institucional não devem ser enviados ao host de software.
  headers.delete('Cookie');
  headers.delete('Authorization');
  headers.delete('Host');
  headers.delete('Origin');
  headers.delete('Referer');
  headers.delete('X-Forwarded-Host');

  let response;
  try {
    response = await fetch(new Request(upstream.toString(), {method: request.method, headers}), {
      redirect: 'manual'
    });
  } catch {
    return new Response('QHealth Software: origem temporariamente indisponível.', {
      status: 502, headers: unavailableHeaders
    });
  }

  const resultHeaders = new Headers(response.headers);
  resultHeaders.delete('Set-Cookie');
  resultHeaders.delete('Content-Length');
  resultHeaders.delete('ETag');
  resultHeaders.delete('Last-Modified');
  resultHeaders.set('Cache-Control', 'private, no-store, max-age=0');
  resultHeaders.set('X-Robots-Tag', 'noindex, nofollow');
  resultHeaders.set('X-Content-Type-Options', 'nosniff');

  // Manter o navegador no caminho oficial /app quando o destino for a origem.
  const location = resultHeaders.get('Location');
  if (location) {
    const destination = new URL(location, upstream);
    if (destination.origin !== origin) {
      // Não encaminhar acidentalmente o usuário para uma tela externa de
      // proteção da Vercel em vez do QHealth Software.
      return new Response('QHealth Software: origem de homologação ainda protegida.', {
        status: 503, headers: unavailableHeaders
      });
    }
    resultHeaders.set('Location', PREFIX + destination.pathname +
      destination.search + destination.hash);
  }

  return new Response(response.body, {
    status: response.status, statusText: response.statusText, headers: resultHeaders
  });
}

export const onRequest = proxySoftware;
