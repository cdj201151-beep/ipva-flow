/**
 * IPVA 精准客流 · 同源透明镜像代理
 *  整个 IPVA 官方应用镜像到本 Worker 域名，登录/选日期/查询全部由官方原生代码完成
 *  不逆向接口、不抓取 token、不落库任何用户数据
 */
const UPSTREAM = 'https://apple.winneryun.com';

const ICON_B64 = {
  '/icon-192.png': 'iVBORw0KGgoAAAANSUhEUgAAAMAAAADACAIAAADdvvtQAAAClElEQVR4nO3c0Y3aQBRAUYi2vdSQPna/U0hqSIHkP1IUifvwDPY5/zyM5moMYuT77fNxg2d9W30BvDcBkQiIREAkAiIREImASAREIiASAZEIiERAJAIiERCJgEgERCIgEgGRCIhEQCQCIhEQiYBIBEQiIBIBkQiIREAkAiIREImASAREIiASAZEIiERAJAIiERCJgEgERCIgEgGRCIhEQCQCIhEQiYBIBEQiIBIBkQiIREAkAiIREImASAREIiASAZEIiERAJAIiERCJgEgERCIgEgGRCIhEQCQCIvlYfQFbePycmXP/mpnzRuxAY/XMjnoXVw9ofMmv1tClA3rRYl+qoUsHRCcgEgGRCIhEQCQCIhEQiYBIBEQiIBIBkQiIREAkAiIREIkjrdsZOU502OFaO9Bepg6jHXaoTUAbmV31YxoS0C5esd4HNCQgEgGRCIhEQCQCIhEQiYBIBEQiIBIBkQiIREAkAiIREImASFYeafVs1BNYtgN5Nuo5rAnIs1FPY0FAno16Jr5EkwiIREAkAiIREImASAREIiASAZEIiERAJAIiERCJgEgERCIgEgGRCIhEQCQCIhEQiYBIBEQiIBIBkQiIREAkAiIREImASAREIiASAZEIiERAJAIiERCJgEgERCIgEgGRCIhEQCQCIhEQiYBIBEQiIBIBkQiIREAkAiIREImASAREsiCg+9cuY/e5kqdfdfzMv6zZgcY/2NMD97mS+NpXT/uXZbewwY8XR+1zJSMTZuf8/41un4+D3ooz8iWaREAkH1ODfv+YmsRBvv8aGDKzA6nnHY2smlsYiYBIBEQiIBIBkcwENPKDkIONrJq/MkjcwkgERCIgEgGRCIhEQCQCIhEQiYBIBETyB1DkNfG+BPwoAAAAAElFTkSuQmCC',
  '/icon-512.png': 'iVBORw0KGgoAAAANSUhEUgAAAgAAAAIACAIAAAB7GkOtAAAJK0lEQVR4nO3d21FjVxBAUeEiPcfgPIZvAnEMDlD+oIoaMxjQg7nn9F4rgu5boreQapiH04/zCYCeP44eAIBjCABAlAAARAkAQJQAAEQJAECUAABECQBAlAAARAkAQJQAAEQJAECUAABECQBAlAAARAkAQJQAAEQJAECUAABECQBAlAAARAkAQJQAAEQJAECUAABECQBAlAAARAkAQJQAAEQJAECUAABECQBAlAAARAkAQJQAAEQJAECUAABECQBAlAAARAkAQJQAAEQJAECUAABECQBAlAAARAkAQJQAAEQJAECUAABECQBAlAAARAkAQJQAAEQJAECUAABECQBAlAAARAkAQJQAAEQJAECUAABECQBAlAAARAkAQJQAAEQJAECUAABECQBAlAAARAkAQJQAAEQJAECUAABECQBAlAAARAkAQJQAAEQJAECUAABECQBAlAAARAkAQJQAAEQJAECUAABECQBAlAAARAkAQJQAAEQJAECUAABECQBAlAAARAkAQJQAAEQJAECUAABECQBAlAAARAkAQJQAAEQJAECUAABECQBAlAAARAkAQJQAAEQJAECUAABECQBAlAAARAkAQJQAAEQJAECUAABECQBAlAAARAkAQJQAAEQJAECUAABECQBAlAAARAkAQJQAAEQJAECUAABECQBAlAAARAkAQJQAAEQJAECUAABECQBAlAAARAkAQJQAAEQJAECUAABECQBAlAAARAkAQJQAAEQJAECUAABECQBAlAAARAkAQJQAAEQJAECUAABECQBAlAAARAkAQJQAAEQJAECUAABECQBAlAAARAkAQJQAAEQJAECUAABECQBAlAAARAkAQJQAAEQJAECUAABECQBAlAAARAkAQJQAAEQJAECUAABECQBAlAAARAkAQJQAAEQJAECUAABECQBAlAAARAkAQJQAAEQ9Hj0A3MH5+egJPvPwdPQE8IuH04/z0TPAlda/+79SAtYhAGxpx9P/MxlgBb4DYD+7X//TiBUYQADYzJjTOWYR9iUA7GTY0Ry2DtsRALYx8lyOXIpdCAB7GHwoB6/G4gQAIEoA2MD498jjF2RNAgAQJQAAUQLA6iIfj0TWZCkCABAlAABRAgAQJQAAUQIAECUAAFECABAlAABRAgAQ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',
  '/apple-touch-icon.png': 'iVBORw0KGgoAAAANSUhEUgAAALQAAAC0CAIAAACyr5FlAAACS0lEQVR4nO3d0W3CMBRAUahYrzN0D/rdQTpDB6QL9ErQmCQm5wzgOMqVE6EncT5dbyf4y9vWG2C/xEESB0kcJHGQxEESB0kcJHGQxEESB0kcJHGQxEESB0kcJHGQxEESB0kcJHGQxEESB0kcJHGQxEESB0kcJHGQxEESB0kcJHGQxEESB0kcJHGQxEESB0kcJHGQxEESB0kcJHGQxEESB0kcJHGQxEESB0kcJHGQxEESB0kcJHGQxEESB0kcJHGQxEESB0kcpMvWG9jG7WvpCufPEfvYtyOeHMvLGLXIzh0ujoEP9eX7OFYcwx/na/dxrDh4iDhI4iCJgyQOkjhI4iCJgyQOkjhI4iCJgyQOkjhIB50E29wUo2hOjg3MMoomjrVNNIomjlXNNYomDpI4SOIgiYMkDpI4SOIgiYMkDpI4SOIgiYMkDpI4SNtMgk0xB8UGJ8csc1CsHcdEc1CsGsdcc1D4ICWJgyQOkjhI4iCJgyQOkjhI4iCJgyQOkjhI4iCJgyQOkjhI4iCJgyQOkjhI4iCJgyQOkjhI4iCJgyQOkjhI4iCJgyQOkjhI4iCJgyQOkjhI4iCJgyQOkjhI4iCJgyQOkjhI4iCJgyQOkjhI4iCJgyQO0qpxDP+/z0cXtIGHrH1yDLyZ/y1lA/fb4LUy5JaWLGID917idL09/SLMyQcpSRyky5BVfj6GLMNI799LVxhwcihjn5Y/F68VkjhI4iCJgzQgjuVfxTzD8ufiF1KS1wpJHCRxkMRBEgdJHCRxkMRBEgdJHKRfl6c12cBuXZEAAAAASUVORK5CYII=',
  '/favicon.ico': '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'
};

const MANIFEST = JSON.stringify({
  name: '精准客流 · IPVA',
  short_name: '精准客流',
  description: 'IPVA 精准客流查询（官方页面同源镜像）',
  start_url: '/ipva/',
  scope: '/',
  display: 'standalone',
  background_color: '#F2F2F7',
  theme_color: '#007AFF',
  icons: [
    { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any maskable' },
    { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' }
  ]
});

const SW_JS = [
  "const CACHE='ipva-shell-v1';",
  "self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(['/manifest.json','/icon-192.png','/icon-512.png'])).then(()=>self.skipWaiting()));});",
  "self.addEventListener('activate',e=>{e.waitUntil(self.clients.claim());});",
  "self.addEventListener('fetch',()=>{});"
].join('\n');

const PWA_HEAD = '<link rel="manifest" href="/manifest.json">' +
  '<meta name="apple-mobile-web-app-capable" content="yes">' +
  '<meta name="apple-mobile-web-app-status-bar-style" content="default">' +
  '<meta name="apple-mobile-web-app-title" content="精准客流">' +
  '<meta name="theme-color" content="#007AFF">' +
  '<link rel="apple-touch-icon" href="/apple-touch-icon.png">' +
  '<link rel="icon" href="/favicon.ico">';

const PWA_TAIL = '<script>if("serviceWorker" in navigator){navigator.serviceWorker.register("/sw.js").catch(function(){});}</scr' + 'ipt>';

function b64ToBytes(b64) {
  const bin = atob(b64);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return arr;
}

addEventListener('fetch', function(event) {
  event.respondWith(handle(event.request));
});

async function handle(request) {
  try {
    const url = new URL(request.url);
    const p = url.pathname;

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204 });
    }
    if (p === '/health') {
      return new Response('IPVA Mirror OK', { headers: { 'Content-Type': 'text/plain;charset=utf-8' } });
    }
    if (p === '/diag') {
      const r = await fetch(UPSTREAM + '/', { redirect: 'manual' });
      const t = await r.text();
      const injected = t.replace('</head>', PWA_HEAD + '</head>').replace('</body>', PWA_TAIL + '</body>');
      return new Response('CT=' + r.headers.get('content-type') + '\nHAS_HEAD=' + t.includes('</head>') + '\nHAS_BODY=' + t.includes('</body>') + '\nINJECT_MANIFEST=' + injected.includes('rel="manifest"') + '\nINJECT_SW=' + injected.includes('serviceWorker.register') + '\nSW_SNIPPET=' + PWA_TAIL, { headers: { 'Content-Type': 'text/plain;charset=utf-8' } });
    }
    if (p === '/manifest.json') {
      return new Response(MANIFEST, { headers: { 'Content-Type': 'application/manifest+json;charset=utf-8' } });
    }
    if (p === '/sw.js') {
      return new Response(SW_JS, { headers: { 'Content-Type': 'application/javascript;charset=utf-8', 'Service-Worker-Allowed': '/' } });
    }
    if (ICON_B64[p]) {
      const ct = p.endsWith('.ico') ? 'image/x-icon' : 'image/png';
      return new Response(b64ToBytes(ICON_B64[p]), { headers: { 'Content-Type': ct } });
    }
    if (p === '/' || p === '/index.html') {
      return Response.redirect(url.origin + '/ipva/', 302);
    }

    // 将 /ipva/* 映射到上游 /*；/api/* 及其它路径直接映射
    let upstreamPath = p;
    if (p === '/ipva') return Response.redirect(url.origin + '/ipva/', 302);
    if (p.startsWith('/ipva/')) upstreamPath = p.slice('/ipva'.length) || '/';

    const target = UPSTREAM + upstreamPath + url.search;
    const headers = new Headers(request.headers);
    headers.delete('host');
    headers.delete('origin');
    headers.delete('referer');
    headers.set('origin', UPSTREAM);
    headers.set('referer', UPSTREAM + '/');
    const init = { method: request.method, headers, redirect: 'manual' };
    if (request.method !== 'GET' && request.method !== 'HEAD') init.body = request.body;

    let resp;
    try {
      resp = await fetch(target, init);
    } catch (e) {
      return new Response('UPSTREAM_ERROR: ' + String(e), { status: 502 });
    }

    const out = new Headers(resp.headers);
    out.delete('content-security-policy');
    out.delete('content-security-policy-report-only');
    out.delete('x-frame-options');
    out.delete('content-length');
    // 让上游 Set-Cookie 绑定到本 Worker 域名（去掉 Domain 属性）
    try {
      const cookies = resp.headers.getAll ? resp.headers.getAll('Set-Cookie') : [];
      if (cookies.length) {
        out.delete('Set-Cookie');
        cookies.forEach(function(c){
          out.append('Set-Cookie', c.replace(/;\s*Domain=[^;]*/gi, '').replace(/;\s*Secure/gi, ''));
        });
      }
    } catch (e) {}
    // 重写 Location 到同源
    const loc = resp.headers.get('location');
    if (loc) {
      let rewritten = loc;
      if (loc.startsWith(UPSTREAM)) rewritten = loc.slice(UPSTREAM.length);
      if (rewritten.startsWith('/') && !rewritten.startsWith('/ipva/') && !rewritten.startsWith('/api/')) {
        rewritten = '/ipva' + rewritten;
      }
      out.set('location', rewritten);
    }

    const ct = resp.headers.get('content-type') || '';
    const isMainHtml = upstreamPath === '/' && ct.includes('text/html');
    if (isMainHtml) {
      let text = await resp.text();
      // 移除上游可能存在的 base/manifest 冲突，注入 PWA 标签
      if (!text.includes('rel="manifest"')) {
        text = text.replace('</head>', PWA_HEAD + '</head>');
      }
      text = text.replace('</body>', PWA_TAIL + '</body>');
      out.delete('content-encoding');
      return new Response(text, { status: resp.status, headers: out });
    }
    return new Response(resp.body, { status: resp.status, headers: out });
  } catch (e) {
    return new Response('ERR: ' + String(e), { status: 500 });
  }
}
