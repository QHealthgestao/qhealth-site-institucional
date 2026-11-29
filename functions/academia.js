// Normaliza a entrada para resolver corretamente caminhos relativos de imagens e scripts.
export function onRequest({request}) {
  const url = new URL(request.url);
  url.pathname = '/academia/';
  return Response.redirect(url.toString(), 308);
}
