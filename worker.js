/**
 * IPVA 精准客流 · Cloudflare Worker 同源代理
 *  /ipva/*  反向代理 apple.winneryun.com/*，注入脚本回传登录 token
 *  /api/*   反向代理 apple.winneryun.com/api/*，透传 Authorization + CORS
 */
const UPSTREAM = 'https://apple.winneryun.com';
const PWA_ORIGIN = 'https://cdj201151-beep.github.io';

function corsHeaders(h) {
  h.set('Access-Control-Allow-Origin', PWA_ORIGIN);
  h.set('Access-Control-Allow-Credentials', 'true');
  h.set('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  h.set('Access-Control-Allow-Headers', 'Authorization,Content-Type,Accept,Origin,X-Requested-With');
  h.set('Access-Control-Expose-Headers', 'Authorization,refreshtoken');
  h.set('Vary', 'Origin');
  return h;
}

function injectScript() {
  return '<script>(function(){' +
    'var target=' + JSON.stringify(PWA_ORIGIN) + ';' +
    'function push(){try{var t=localStorage.getItem("token");if(t&&window.opener){window.opener.postMessage({type:"IPVA_TOKEN",token:t},target);}}catch(e){}}' +
    'try{var orig=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){orig.call(this,k,v);if(k==="token")push();};}catch(e){}' +
    'setInterval(push,500);window.addEventListener("storage",push);push();' +
    '})();<\/script>';
}

addEventListener('fetch', function(event) {
  event.respondWith(handle(event.request));
});

async function handle(request) {
  try {
    const url = new URL(request.url);
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(new Headers()) });
    }
    if (url.pathname === '/' || url.pathname === '/health') {
      return new Response('IPVA Flow Proxy OK', {
        headers: corsHeaders(new Headers({ 'Content-Type': 'text/plain;charset=utf-8' }))
      });
    }
    if (url.pathname === '/diag') {
      return new Response('INJECT_SCRIPT:\n' + injectScript(), {
        headers: corsHeaders(new Headers({ 'Content-Type': 'text/plain;charset=utf-8' }))
      });
    }
    let upstreamPath = '';
    let inject = false;
    if (url.pathname.startsWith('/ipva/')) {
      upstreamPath = url.pathname.slice('/ipva'.length) || '/';
      inject = true;
    } else if (url.pathname === '/ipva') {
      return Response.redirect(url.origin + '/ipva/', 302);
    } else if (url.pathname.startsWith('/api/')) {
      upstreamPath = url.pathname;
    } else {
      return new Response('Not Found', { status: 404 });
    }
    const target = UPSTREAM + upstreamPath + url.search;
    const headers = new Headers(request.headers);
    headers.delete('host');
    headers.delete('origin');
    headers.delete('referer');
    const init = { method: request.method, headers, redirect: 'manual' };
    if (request.method !== 'GET' && request.method !== 'HEAD') init.body = request.body;
    let resp;
    try {
      resp = await fetch(target, init);
    } catch (e) {
      return new Response(JSON.stringify({ error: String(e) }), {
        status: 502, headers: corsHeaders(new Headers({ 'Content-Type': 'application/json;charset=utf-8' }))
      });
    }
    const out = corsHeaders(new Headers(resp.headers));
    out.delete('content-security-policy');
    out.delete('x-frame-options');
    const ct = resp.headers.get('content-type') || '';
    if (inject && ct.includes('text/html')) {
      let text = await resp.text();
      const s = injectScript();
      text = text.includes('</body>') ? text.replace('</body>', s + '</body>') : text + s;
      out.delete('content-length');
      out.delete('content-encoding');
      return new Response(text, { status: resp.status, headers: out });
    }
    return new Response(resp.body, { status: resp.status, headers: out });
  } catch (e) {
    return new Response('ERR: ' + String(e), { status: 500, headers: corsHeaders(new Headers()) });
  }
}
