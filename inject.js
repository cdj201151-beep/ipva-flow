(function(){
  if (window.__IPVA_CAPTURE_HOOK__) return;
  window.__IPVA_CAPTURE_HOOK__ = true;
  window.__IPVA_CAPTURE__ = [];

  /* ---- 1. 挂钩 XMLHttpRequest，截获官方查询的响应 ---- */
  var OldXHR = window.XMLHttpRequest;
  function HookedXHR(){
    var x = new OldXHR();
    x.__captureUrl = '';
    var oldOpen = x.open;
    x.open = function(m, u){
      x.__captureUrl = (typeof u === 'string') ? u : (u && u.url) || '';
      return oldOpen.apply(x, arguments);
    };
    x.addEventListener('load', function(){
      try{
        var url = x.__captureUrl || '';
        if (!/api|Report|Flow|Traffic| survey/i.test(url)) return;
        if (!/\/api\//i.test(url)) return;
        var txt = x.responseText;
        if (!txt || txt.length > 3000000) return;
        var d = JSON.parse(txt);
        if (!d || typeof d !== 'object') return;
        // 过滤登录/菜单/门店树等噪声，保留有实质内容的响应
        if (/login|Login|GetTrafficSites|SiteTree|Menu|menu|config|Config/i.test(url)) return;
        var rec = { url: url, at: Date.now(), data: d };
        var arr = window.__findTable(d);
        if (!arr && !window.__hasData(d)) return;
        receive(rec);
      }catch(e){}
    });
    return x;
  }
  HookedXHR.prototype = OldXHR.prototype;
  window.XMLHttpRequest = HookedXHR;

  /* ---- 统一接收：iframe 抓到的数据回传给顶层，避免重复浮层 ---- */
  function receive(rec){
    if (window !== window.top) {
      try{ (window.top || window.parent).postMessage({ type:'__IPVA_CAPTURE_MSG__', rec: rec }, '*'); }catch(e){}
      return;
    }
    window.__IPVA_CAPTURE__.push(rec);
    if (window.__IPVA_CAPTURE__.length > 40) window.__IPVA_CAPTURE__.shift();
    try{ localStorage.setItem('__ipva_capture__', JSON.stringify(window.__IPVA_CAPTURE__.slice(-20))); }catch(e){}
    window.dispatchEvent(new CustomEvent('ipva-captured', { detail: rec }));
  }
  window.addEventListener('message', function(e){
    if (e.data && e.data.type === '__IPVA_CAPTURE_MSG__' && e.data.rec) receive(e.data.rec);
  });

  /* ---- 2. 通用数据发现：从响应里找出可展示的表格数组 ---- */
  window.__hasData = function(d){
    if (!d || typeof d !== 'object') return false;
    if (Array.isArray(d)) return d.length > 0;
    var ks = Object.keys(d);
    for (var i=0;i<ks.length;i++){
      var v = d[ks[i]];
      if (Array.isArray(v) && v.length) return true;
      if (v && typeof v === 'object' && window.__hasData(v)) return true;
    }
    return false;
  };
  window.__findTable = function(d){
    if (!d || typeof d !== 'object') return null;
    if (Array.isArray(d)) {
      return (d.length && typeof d[0] === 'object') ? d : null;
    }
    // 优先常见的表格字段
    var prefer = ['rows','Rows','list','List','data','Data','Table','table','items','Items','result','Result'];
    for (var p=0;p<prefer.length;p++){
      var v = d[prefer[p]];
      if (Array.isArray(v) && v.length && typeof v[0]==='object') return v;
    }
    var ks = Object.keys(d);
    for (var i=0;i<ks.length;i++){
      var v2 = d[ks[i]];
      if (Array.isArray(v2) && v2.length && typeof v2[0]==='object') return v2;
      if (v2 && typeof v2 === 'object') {
        var sub = window.__findTable(v2);
        if (sub) return sub;
      }
    }
    return null;
  };
  window.__flatten = function(d){
    var out = {};
    function walk(o, prefix){
      if (!o || typeof o !== 'object' || Array.isArray(o)) return;
      Object.keys(o).forEach(function(k){
        var v = o[k];
        if (v && typeof v === 'object' && !Array.isArray(v)) walk(v, prefix ? prefix+'.'+k : k);
        else if (typeof v !== 'object') out[prefix ? prefix+'.'+k : k] = v;
      });
    }
    walk(d, '');
    return out;
  };

  /* ---- 3. 悬浮抓取面板 ---- */
  var panel = null, listEl = null, badge = null, open = false;
  function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function buildUI(){
    if (document.getElementById('__ipva_float')) return;
    var box = document.createElement('div');
    box.id = '__ipva_float';
    box.style.cssText = 'position:fixed;right:12px;bottom:calc(18px + env(safe-area-inset-bottom));z-index:99999;font-family:-apple-system,"PingFang SC",sans-serif;font-size:13px;';
    box.innerHTML =
      '<div id="__ipva_toggle" style="display:flex;align-items:center;gap:6px;background:#007AFF;color:#fff;padding:11px 15px;border-radius:999px;box-shadow:0 4px 16px rgba(0,122,255,.4);cursor:pointer;font-weight:700;user-select:none">' +
        '<span>客流数据</span><span id="__ipva_badge" style="background:#fff;color:#007AFF;border-radius:999px;min-width:20px;height:20px;line-height:20px;text-align:center;font-size:11px;padding:0 5px">0</span>' +
      '</div>' +
      '<div id="__ipva_panel" style="display:none;width:min(92vw,420px);max-height:70vh;overflow:hidden;flex-direction:column;background:#fff;border-radius:16px;box-shadow:0 8px 32px rgba(0,0,0,.2);margin-top:8px;border:1px solid #e5e5ea">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;padding:12px 14px;border-bottom:1px solid #e5e5ea;background:#f8f9fb">' +
          '<b style="font-size:14px">抓取到的客流数据</b>' +
          '<div style="display:flex;gap:6px">' +
            '<button id="__ipva_export" style="border:0;background:#007AFF;color:#fff;border-radius:8px;padding:6px 10px;font-size:12px;font-weight:700;cursor:pointer">导出CSV</button>' +
            '<button id="__ipva_close" style="border:0;background:#e5e5ea;color:#333;border-radius:8px;padding:6px 10px;font-size:12px;cursor:pointer">收起</button>' +
          '</div>' +
        '</div>' +
        '<div id="__ipva_list" style="overflow:auto;padding:10px 12px"></div>' +
        '<div style="padding:8px 12px;border-top:1px solid #e5e5ea;font-size:11px;color:#8e8e93;text-align:center">在官方页面点「查询」后，数据会自动出现在这里</div>' +
      '</div>';
    document.body.appendChild(box);
    panel = document.getElementById('__ipva_panel');
    listEl = document.getElementById('__ipva_list');
    badge = document.getElementById('__ipva_badge');
    document.getElementById('__ipva_toggle').onclick = function(){
      open = !open;
      panel.style.display = open ? 'flex' : 'none';
      if (open) renderList();
    };
    document.getElementById('__ipva_close').onclick = function(){ open = false; panel.style.display = 'none'; };
    document.getElementById('__ipva_export').onclick = exportCSV;
    renderList();
  }

  function renderList(){
    var caps = window.__IPVA_CAPTURE__;
    badge.textContent = caps.length;
    if (!caps.length) { listEl.innerHTML = '<div style="text-align:center;color:#8e8e93;padding:18px 8px">尚未抓取到数据，请先在页面点「查询」</div>'; return; }
    var h = '';
    caps.slice().reverse().forEach(function(rec, idx){
      var realIdx = caps.length - 1 - idx;
      var t = new Date(rec.at);
      var time = t.getHours()+':'+pad(t.getMinutes())+':'+pad(t.getSeconds());
      var rows = window.__findTable(rec.data);
      h += '<div style="margin-bottom:12px;border:1px solid #e5e5ea;border-radius:10px;overflow:hidden">' +
           '<div style="background:#f2f2f7;padding:7px 10px;font-size:11px;color:#555;display:flex;justify-content:space-between"><span>'+shortUrl(rec.url)+'</span><span>'+time+'</span></div>';
      if (rows && rows.length) {
        h += tableHTML(rows);
      } else {
        var flat = window.__flatten(rec.data);
        var ks = Object.keys(flat);
        h += '<table style="width:100%;border-collapse:collapse;font-size:12px">';
        ks.slice(0,40).forEach(function(k){
          h += '<tr><td style="padding:6px 8px;border-bottom:1px solid #eee;color:#666;width:45%">'+esc(k)+'</td><td style="padding:6px 8px;border-bottom:1px solid #eee;font-weight:600">'+esc(flat[k])+'</td></tr>';
        });
        h += '</table>';
      }
      h += '</div>';
    });
    listEl.innerHTML = h;
  }
  function pad(n){ return n<10?'0'+n:''+n; }
  function shortUrl(u){ var m = u.match(/\/([^/?]+)(?:\?|$)/); return m?m[1]:u.slice(-40); }
  function tableHTML(rows){
    var cols = Object.keys(rows[0]).filter(function(k){ return typeof rows[0][k] !== 'object'; });
    if (!cols.length) cols = Object.keys(rows[0]);
    var h = '<div style="overflow-x:auto"><table style="border-collapse:collapse;width:100%;font-size:11.5px;white-space:nowrap">';
    h += '<tr>'+cols.map(function(c){ return '<th style="background:#fafafa;padding:6px 8px;border-bottom:1px solid #e5e5ea;text-align:left;color:#666">'+esc(c)+'</th>'; }).join('')+'</tr>';
    rows.slice(0,60).forEach(function(r){
      h += '<tr>'+cols.map(function(c){ return '<td style="padding:6px 8px;border-bottom:1px solid #f0f0f0">'+esc(r[c])+'</td>'; }).join('')+'</tr>';
    });
    return h + '</table></div>';
  }
  function exportCSV(){
    var caps = window.__IPVA_CAPTURE__;
    if (!caps.length) { alert('还没有抓取到数据'); return; }
    var rec = caps[caps.length-1];
    var rows = window.__findTable(rec.data);
    var lines = [];
    if (rows && rows.length) {
      var cols = Object.keys(rows[0]);
      lines.push(cols.join(','));
      rows.forEach(function(r){ lines.push(cols.map(function(c){ return '"'+String(r[c]==null?'':r[c]).replace(/"/g,'""')+'"'; }).join(',')); });
    } else {
      var flat = window.__flatten(rec.data);
      Object.keys(flat).forEach(function(k){ lines.push('"'+k+'","'+flat[k]+'"'); });
    }
    var blob = new Blob(['\ufeff'+lines.join('\r\n')], {type:'text/csv;charset=utf-8'});
    var u = URL.createObjectURL(blob);
    var a = document.createElement('a'); a.href=u; a.download='客流数据_'+new Date().toISOString().slice(0,10)+'.csv';
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function(){ URL.revokeObjectURL(u); }, 3000);
  }

  window.addEventListener('ipva-captured', function(){
    if (window !== window.top) return;
    buildUI(); renderList();
    // 抓到新数据自动展开面板
    open = true; if (panel) panel.style.display = 'flex';
  });
  if (window === window.top) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', buildUI);
    else buildUI();
  }
})();
