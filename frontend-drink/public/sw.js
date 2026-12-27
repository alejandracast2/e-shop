// Keep all customer data, inventory and payment requests on the network.
self.addEventListener('fetch', event => {
  if (event.request.mode !== 'navigate' || event.request.method !== 'GET') return
  event.respondWith(fetch(event.request).catch(() => new Response(
    `<!doctype html><html lang="es"><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <title>La Cantina · Sin conexión</title>
    <style>body{background:#fffaf7;color:#40101c;text-align:center;padding:20vh 20px;font:16px system-ui}h1{font:700 36px Georgia}a{display:inline-block;background:#801925;color:white;padding:14px 30px;border-radius:32px;text-decoration:none}</style>
    <h1>La Cantina</h1><p>Revisa tu conexión para volver a la tienda.</p><a href="">Reintentar</a></html>`,
    { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } },
  )))
})
