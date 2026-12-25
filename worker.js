/**
 * IPVA 精准客流 · 同源透明镜像代理
 *  整个 IPVA 官方应用镜像到本 Worker 域名，登录/选日期/查询全部由官方原生代码完成
 *  不逆向接口、不抓取 token、不落库任何用户数据
 */
const UPSTREAM = 'https://apple.winneryun.com';
const INJECT_JS = "(function(){\n  if (window.__IPVA_CAPTURE_HOOK__) return;\n  window.__IPVA_CAPTURE_HOOK__ = true;\n  window.__IPVA_CAPTURE__ = [];\n\n  /* ---- 1. 挂钩 XMLHttpRequest，截获官方查询的响应 ---- */\n  var OldXHR = window.XMLHttpRequest;\n  function HookedXHR(){\n    var x = new OldXHR();\n    x.__captureUrl = '';\n    var oldOpen = x.open;\n    x.open = function(m, u){\n      x.__captureUrl = (typeof u === 'string') ? u : (u && u.url) || '';\n      return oldOpen.apply(x, arguments);\n    };\n    x.addEventListener('load', function(){\n      try{\n        var url = x.__captureUrl || '';\n        if (!/api|Report|Flow|Traffic| survey/i.test(url)) return;\n        if (!/\\/api\\//i.test(url)) return;\n        var txt = x.responseText;\n        if (!txt || txt.length > 3000000) return;\n        var d = JSON.parse(txt);\n        if (!d || typeof d !== 'object') return;\n        // 过滤登录/菜单/门店树等噪声，保留有实质内容的响应\n        if (/login|Login|GetTrafficSites|SiteTree|Menu|menu|config|Config/i.test(url)) return;\n        var rec = { url: url, at: Date.now(), data: d };\n        var arr = window.__findTable(d);\n        if (!arr && !window.__hasData(d)) return;\n        receive(rec);\n      }catch(e){}\n    });\n    return x;\n  }\n  HookedXHR.prototype = OldXHR.prototype;\n  window.XMLHttpRequest = HookedXHR;\n\n  /* ---- 统一接收：iframe 抓到的数据回传给顶层，避免重复浮层 ---- */\n  function receive(rec){\n    if (window !== window.top) {\n      try{ (window.top || window.parent).postMessage({ type:'__IPVA_CAPTURE_MSG__', rec: rec }, '*'); }catch(e){}\n      return;\n    }\n    window.__IPVA_CAPTURE__.push(rec);\n    if (window.__IPVA_CAPTURE__.length > 40) window.__IPVA_CAPTURE__.shift();\n    try{ localStorage.setItem('__ipva_capture__', JSON.stringify(window.__IPVA_CAPTURE__.slice(-20))); }catch(e){}\n    window.dispatchEvent(new CustomEvent('ipva-captured', { detail: rec }));\n  }\n  window.addEventListener('message', function(e){\n    if (e.data && e.data.type === '__IPVA_CAPTURE_MSG__' && e.data.rec) receive(e.data.rec);\n  });\n\n  /* ---- 2. 通用数据发现：从响应里找出可展示的表格数组 ---- */\n  window.__hasData = function(d){\n    if (!d || typeof d !== 'object') return false;\n    if (Array.isArray(d)) return d.length > 0;\n    var ks = Object.keys(d);\n    for (var i=0;i<ks.length;i++){\n      var v = d[ks[i]];\n      if (Array.isArray(v) && v.length) return true;\n      if (v && typeof v === 'object' && window.__hasData(v)) return true;\n    }\n    return false;\n  };\n  window.__findTable = function(d){\n    if (!d || typeof d !== 'object') return null;\n    if (Array.isArray(d)) {\n      return (d.length && typeof d[0] === 'object') ? d : null;\n    }\n    // 优先常见的表格字段\n    var prefer = ['rows','Rows','list','List','data','Data','Table','table','items','Items','result','Result'];\n    for (var p=0;p<prefer.length;p++){\n      var v = d[prefer[p]];\n      if (Array.isArray(v) && v.length && typeof v[0]==='object') return v;\n    }\n    var ks = Object.keys(d);\n    for (var i=0;i<ks.length;i++){\n      var v2 = d[ks[i]];\n      if (Array.isArray(v2) && v2.length && typeof v2[0]==='object') return v2;\n      if (v2 && typeof v2 === 'object') {\n        var sub = window.__findTable(v2);\n        if (sub) return sub;\n      }\n    }\n    return null;\n  };\n  window.__flatten = function(d){\n    var out = {};\n    function walk(o, prefix){\n      if (!o || typeof o !== 'object' || Array.isArray(o)) return;\n      Object.keys(o).forEach(function(k){\n        var v = o[k];\n        if (v && typeof v === 'object' && !Array.isArray(v)) walk(v, prefix ? prefix+'.'+k : k);\n        else if (typeof v !== 'object') out[prefix ? prefix+'.'+k : k] = v;\n      });\n    }\n    walk(d, '');\n    return out;\n  };\n\n  /* ---- 3. 悬浮抓取面板 ---- */\n  var panel = null, listEl = null, badge = null, open = false;\n  function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\"/g,'&quot;'); }\n  function buildUI(){\n    if (document.getElementById('__ipva_float')) return;\n    var box = document.createElement('div');\n    box.id = '__ipva_float';\n    box.style.cssText = 'position:fixed;right:12px;bottom:calc(18px + env(safe-area-inset-bottom));z-index:99999;font-family:-apple-system,\"PingFang SC\",sans-serif;font-size:13px;';\n    box.innerHTML =\n      '<div id=\"__ipva_toggle\" style=\"display:flex;align-items:center;gap:6px;background:#007AFF;color:#fff;padding:11px 15px;border-radius:999px;box-shadow:0 4px 16px rgba(0,122,255,.4);cursor:pointer;font-weight:700;user-select:none\">' +\n        '<span>客流数据</span><span id=\"__ipva_badge\" style=\"background:#fff;color:#007AFF;border-radius:999px;min-width:20px;height:20px;line-height:20px;text-align:center;font-size:11px;padding:0 5px\">0</span>' +\n      '</div>' +\n      '<div id=\"__ipva_panel\" style=\"display:none;width:min(92vw,420px);max-height:70vh;overflow:hidden;flex-direction:column;background:#fff;border-radius:16px;box-shadow:0 8px 32px rgba(0,0,0,.2);margin-top:8px;border:1px solid #e5e5ea\">' +\n        '<div style=\"display:flex;align-items:center;justify-content:space-between;padding:12px 14px;border-bottom:1px solid #e5e5ea;background:#f8f9fb\">' +\n          '<b style=\"font-size:14px\">抓取到的客流数据</b>' +\n          '<div style=\"display:flex;gap:6px\">' +\n            '<button id=\"__ipva_export\" style=\"border:0;background:#007AFF;color:#fff;border-radius:8px;padding:6px 10px;font-size:12px;font-weight:700;cursor:pointer\">导出CSV</button>' +\n            '<button id=\"__ipva_close\" style=\"border:0;background:#e5e5ea;color:#333;border-radius:8px;padding:6px 10px;font-size:12px;cursor:pointer\">收起</button>' +\n          '</div>' +\n        '</div>' +\n        '<div id=\"__ipva_list\" style=\"overflow:auto;padding:10px 12px\"></div>' +\n        '<div style=\"padding:8px 12px;border-top:1px solid #e5e5ea;font-size:11px;color:#8e8e93;text-align:center\">在官方页面点「查询」后，数据会自动出现在这里</div>' +\n      '</div>';\n    document.body.appendChild(box);\n    panel = document.getElementById('__ipva_panel');\n    listEl = document.getElementById('__ipva_list');\n    badge = document.getElementById('__ipva_badge');\n    document.getElementById('__ipva_toggle').onclick = function(){\n      open = !open;\n      panel.style.display = open ? 'flex' : 'none';\n      if (open) renderList();\n    };\n    document.getElementById('__ipva_close').onclick = function(){ open = false; panel.style.display = 'none'; };\n    document.getElementById('__ipva_export').onclick = exportCSV;\n    renderList();\n  }\n\n  function renderList(){\n    var caps = window.__IPVA_CAPTURE__;\n    badge.textContent = caps.length;\n    if (!caps.length) { listEl.innerHTML = '<div style=\"text-align:center;color:#8e8e93;padding:18px 8px\">尚未抓取到数据，请先在页面点「查询」</div>'; return; }\n    var h = '';\n    caps.slice().reverse().forEach(function(rec, idx){\n      var realIdx = caps.length - 1 - idx;\n      var t = new Date(rec.at);\n      var time = t.getHours()+':'+pad(t.getMinutes())+':'+pad(t.getSeconds());\n      var rows = window.__findTable(rec.data);\n      h += '<div style=\"margin-bottom:12px;border:1px solid #e5e5ea;border-radius:10px;overflow:hidden\">' +\n           '<div style=\"background:#f2f2f7;padding:7px 10px;font-size:11px;color:#555;display:flex;justify-content:space-between\"><span>'+shortUrl(rec.url)+'</span><span>'+time+'</span></div>';\n      if (rows && rows.length) {\n        h += tableHTML(rows);\n      } else {\n        var flat = window.__flatten(rec.data);\n        var ks = Object.keys(flat);\n        h += '<table style=\"width:100%;border-collapse:collapse;font-size:12px\">';\n        ks.slice(0,40).forEach(function(k){\n          h += '<tr><td style=\"padding:6px 8px;border-bottom:1px solid #eee;color:#666;width:45%\">'+esc(k)+'</td><td style=\"padding:6px 8px;border-bottom:1px solid #eee;font-weight:600\">'+esc(flat[k])+'</td></tr>';\n        });\n        h += '</table>';\n      }\n      h += '</div>';\n    });\n    listEl.innerHTML = h;\n  }\n  function pad(n){ return n<10?'0'+n:''+n; }\n  function shortUrl(u){ var m = u.match(/\\/([^/?]+)(?:\\?|$)/); return m?m[1]:u.slice(-40); }\n  function tableHTML(rows){\n    var cols = Object.keys(rows[0]).filter(function(k){ return typeof rows[0][k] !== 'object'; });\n    if (!cols.length) cols = Object.keys(rows[0]);\n    var h = '<div style=\"overflow-x:auto\"><table style=\"border-collapse:collapse;width:100%;font-size:11.5px;white-space:nowrap\">';\n    h += '<tr>'+cols.map(function(c){ return '<th style=\"background:#fafafa;padding:6px 8px;border-bottom:1px solid #e5e5ea;text-align:left;color:#666\">'+esc(c)+'</th>'; }).join('')+'</tr>';\n    rows.slice(0,60).forEach(function(r){\n      h += '<tr>'+cols.map(function(c){ return '<td style=\"padding:6px 8px;border-bottom:1px solid #f0f0f0\">'+esc(r[c])+'</td>'; }).join('')+'</tr>';\n    });\n    return h + '</table></div>';\n  }\n  function exportCSV(){\n    var caps = window.__IPVA_CAPTURE__;\n    if (!caps.length) { alert('还没有抓取到数据'); return; }\n    var rec = caps[caps.length-1];\n    var rows = window.__findTable(rec.data);\n    var lines = [];\n    if (rows && rows.length) {\n      var cols = Object.keys(rows[0]);\n      lines.push(cols.join(','));\n      rows.forEach(function(r){ lines.push(cols.map(function(c){ return '\"'+String(r[c]==null?'':r[c]).replace(/\"/g,'\"\"')+'\"'; }).join(',')); });\n    } else {\n      var flat = window.__flatten(rec.data);\n      Object.keys(flat).forEach(function(k){ lines.push('\"'+k+'\",\"'+flat[k]+'\"'); });\n    }\n    var blob = new Blob(['\\ufeff'+lines.join('\\r\\n')], {type:'text/csv;charset=utf-8'});\n    var u = URL.createObjectURL(blob);\n    var a = document.createElement('a'); a.href=u; a.download='客流数据_'+new Date().toISOString().slice(0,10)+'.csv';\n    document.body.appendChild(a); a.click(); document.body.removeChild(a);\n    setTimeout(function(){ URL.revokeObjectURL(u); }, 3000);\n  }\n\n  window.addEventListener('ipva-captured', function(){\n    if (window !== window.top) return;\n    buildUI(); renderList();\n    // 抓到新数据自动展开面板\n    open = true; if (panel) panel.style.display = 'flex';\n  });\n  if (window === window.top) {\n    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', buildUI);\n    else buildUI();\n  }\n})();\n";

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
      const cap = '<scr' + 'ipt>' + INJECT_JS + '</scr' + 'ipt>';
      const injected = t.replace(/<head[^>]*>/i, function(m){ return m + cap; }).replace('</head>', PWA_HEAD + '</head>').replace('</body>', PWA_TAIL + '</body>');
      const r2 = await fetch(UPSTREAM + '/ReportsAnalysis/AccurateFlowS0600/storeFlowV1/index.html', { redirect: 'manual' });
      const t2 = await r2.text();
      const injected2 = t2.replace(/<head[^>]*>/i, function(m){ return m + cap; });
      return new Response('MAIN: CT=' + r.headers.get('content-type') + ' HAS_HOOK=' + injected.includes('__IPVA_CAPTURE_HOOK__') + ' MANIFEST=' + injected.includes('rel="manifest"') + ' SW=' + injected.includes('serviceWorker.register') +
        '\nIFRAME: CT=' + r2.headers.get('content-type') + ' HAS_HOOK=' + injected2.includes('__IPVA_CAPTURE_HOOK__') +
        '\nINJECT_LEN=' + INJECT_JS.length, { headers: { 'Content-Type': 'text/plain;charset=utf-8' } });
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
    if (ct.includes('text/html')) {
      let text = await resp.text();
      // 尽早注入抓取脚本（早于官方 axios），所有页面含 iframe 子页都注入
      const cap = '<scr' + 'ipt>' + INJECT_JS + '</scr' + 'ipt>';
      if (/<head[^>]*>/i.test(text)) text = text.replace(/<head[^>]*>/i, function(m){ return m + cap; });
      else text = cap + text;
      // 主首页额外注入 PWA 标签
      if (upstreamPath === '/') {
        if (!text.includes('rel="manifest"')) text = text.replace('</head>', PWA_HEAD + '</head>');
        text = text.replace('</body>', PWA_TAIL + '</body>');
      }
      out.delete('content-encoding');
      return new Response(text, { status: resp.status, headers: out });
    }
    return new Response(resp.body, { status: resp.status, headers: out });
  } catch (e) {
    return new Response('ERR: ' + String(e), { status: 500 });
  }
}
