/**
 * dsh-plugin-shop-dashboard 的「客户端半身」—— 设置 → 数据看板，以及主页面左上角的胶囊。
 *
 * 打包格式：DSH 客户端 bundle 是 classic script + 模块表，
 * 只有 react 等平台种子模块能 require；这里只 require `react`。
 * 数据来自宿主半身的 `/shop-dashboard/dashboard`。
 *
 * v0.3.0：按指标注册表（四组卡）+ 时间范围/粒度/显示模式渲染，口径与上游一致。
 */
window.__ModuleLoader__.load({
  id: 'dsh-plugin-shop-dashboard',
  factory: (require) => {
    var module = { exports: {} };
    var exports = module.exports;
    var React = require('react');
    var h = React.createElement;

    var PACKAGE = 'dsh-plugin-shop-dashboard';
    /** 必须与 lib/index.js 的 BASE 一致。 */
    var BASE = '/shop-dashboard';
    var SECTION_ID = 'shop-dashboard';
    var CSS_ID = 'sa-dashboard-style';

    var PLATFORM_LABELS = { taobao: '淘宝', tmall: '天猫', pdd: '拼多多', douyin: '抖音', jd: '京东', ali1688: '1688' };
    // 与 lib/metrics.mjs 的 TONE 同一套取色（只取主色，卡片底色保持主题中性）
    var TONE_COLORS = {
      primary: '#1ead6f',
      info: '#3080ff',
      teal: '#0092b5',
      purple: '#6d3ed1',
      warn: '#ff8800',
      danger: '#e52828',
    };
    var GOOD = '#1ead6f';
    var BAD = '#e52828';

    function platformLabel(id) {
      return PLATFORM_LABELS[id] || String(id || '');
    }

    function fmtTime(iso) {
      if (!iso) return '';
      try {
        var d = new Date(iso);
        if (Number.isNaN(d.getTime())) return '';
        return d.toLocaleString('zh-CN', { hour12: false });
      } catch (e) {
        return '';
      }
    }

    function api(pathname) {
      return fetch(BASE + pathname, {
        headers: { 'X-DSH-Shop-Dashboard': '1' },
        cache: 'no-store',
      }).then(function (res) {
        return res.text().then(function (text) {
          var data = {};
          try { data = text ? JSON.parse(text) : {}; } catch (e) { data = { ok: false, error: text }; }
          if (!res.ok || data.ok === false) {
            var msg = (data && data.error) || ('HTTP ' + res.status);
            throw new Error(msg);
          }
          return data;
        });
      });
    }

    function injectCss() {
      if (typeof document === 'undefined' || !document.head) return;
      if (document.getElementById(CSS_ID)) return;
      var style = document.createElement('style');
      style.id = CSS_ID;
      style.textContent = [
        '.sa-card,.sa-pop,.sa-dash,.sa-pill{--sa-line:rgba(127,127,127,.18);--sa-line-strong:rgba(127,127,127,.30);--sa-soft:rgba(127,127,127,.07);--sa-softer:rgba(127,127,127,.035);--sa-accent:#1ead6f;}',
        '.sa-card{border:1px solid var(--sa-line);border-radius:12px;padding:14px;display:flex;flex-direction:column;gap:12px;}',
        '.sa-dash{display:flex;flex-direction:column;gap:12px;}',
        '.sa-hint{font-size:11.5px;line-height:1.6;color:var(--dsw-alias-label-secondary,#5b6270);}',
        '.sa-toolbar{display:flex;align-items:center;flex-wrap:wrap;gap:10px;row-gap:8px;}',
        '.sa-seg{display:inline-flex;align-items:center;gap:8px;flex:0 0 auto;}',
        '.sa-seglabel{font-size:11px;color:var(--dsw-alias-label-secondary,#5b6270);}',
        '.sa-segend{margin-left:auto;gap:8px;}',
        '.sa-tab,.sa-btn{appearance:none;-webkit-appearance:none;font-family:inherit;font-size:12px;height:26px;line-height:24px;padding:0 10px;cursor:pointer;color:inherit;border:1px solid var(--sa-line-strong);background:transparent;border-radius:7px;transition:background .2s cubic-bezier(.16,1,.3,1),border-color .2s cubic-bezier(.16,1,.3,1),color .2s cubic-bezier(.16,1,.3,1),transform .12s cubic-bezier(.16,1,.3,1);}',
        '.sa-tab:hover,.sa-btn:hover{background:var(--sa-soft);}',
        '.sa-tab:active,.sa-btn:active{background:rgba(127,127,127,.14);transform:translateY(1px);}',
        '.sa-tab:disabled,.sa-btn:disabled{opacity:.45;cursor:not-allowed;}',
        '.sa-tab[data-on="1"],.sa-btn[data-on="1"]{border-color:rgba(30,173,111,.55);color:var(--sa-accent);background:rgba(30,173,111,.10);}',
        '.sa-btn-primary{border-color:rgba(30,173,111,.5);background:rgba(30,173,111,.12);color:var(--sa-accent);}',
        '.sa-segbtns{display:inline-flex;align-items:center;gap:0;}',
        '.sa-segbtns > .sa-tab,.sa-segbtns > .sa-btn{border-radius:0;margin-left:-1px;}',
        '.sa-segbtns > :first-child{border-radius:7px 0 0 7px;margin-left:0;}',
        '.sa-segbtns > :last-child{border-radius:0 7px 7px 0;}',
        '.sa-tabs{display:flex;flex-wrap:wrap;gap:6px;}',
        '.sa-dashright{display:inline-flex;align-items:center;gap:8px;flex-wrap:wrap;}',
        '.sa-dashhead{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;}',
        '.sa-dashtitle{font-size:13px;font-weight:600;letter-spacing:-.01em;}',
        '.sa-dashbar{display:flex;align-items:center;gap:10px;}',
        '.sa-dashcap{font-size:11px;letter-spacing:.04em;text-transform:uppercase;color:var(--dsw-alias-label-secondary,#5b6270);flex:1 1 auto;}',
        '.sa-dashgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(176px,1fr));gap:10px;}',
        '.sa-dashcard{position:relative;border:1px solid var(--sa-line);border-radius:10px;padding:10px 12px 9px 14px;display:flex;flex-direction:column;gap:3px;min-width:0;background:var(--sa-softer);overflow:hidden;transition:border-color .2s cubic-bezier(.16,1,.3,1),background .2s cubic-bezier(.16,1,.3,1);animation:sa-rise .34s cubic-bezier(.16,1,.3,1) both;animation-delay:calc(var(--i,0) * 38ms);}',
        '.sa-dashcard:hover{border-color:var(--sa-line-strong);background:var(--sa-soft);}',
        '.sa-dashcard::before{content:"";position:absolute;left:0;top:0;bottom:0;width:3px;background:currentColor;opacity:.85;}',
        '.sa-dashlabel{font-size:11.5px;line-height:1.5;color:var(--dsw-alias-label-secondary,#5b6270);white-space:normal;overflow-wrap:anywhere;}',
        '.sa-dashvalue{font-size:17px;font-weight:600;line-height:1.35;letter-spacing:-.01em;font-variant-numeric:tabular-nums;}',
        '.sa-dashvalue[data-empty="1"]{font-size:12px;font-weight:400;color:var(--dsw-alias-label-secondary,#5b6270);}',
        '.sa-dashdelta{font-size:11px;line-height:1.5;font-variant-numeric:tabular-nums;}',
        '.sa-dashdelta[data-state="good"]{color:' + GOOD + ';}',
        '.sa-dashdelta[data-state="bad"]{color:' + BAD + ';}',
        '.sa-dashdelta[data-state="flat"],.sa-dashdelta[data-state="nodata"]{color:var(--dsw-alias-label-secondary,#5b6270);}',
        '.sa-dashhint{display:inline-flex;align-items:center;justify-content:center;width:14px;height:14px;margin-left:5px;border-radius:50%;border:1px solid currentColor;opacity:.4;font-size:10px;line-height:1;cursor:help;transition:opacity .12s ease;}',
        '.sa-dashcard:hover .sa-dashhint{opacity:.75;}',
        '.sa-badge{display:inline-block;font-size:10px;line-height:16px;padding:0 6px;border-radius:6px;margin-left:8px;vertical-align:middle;border:1px solid rgba(255,136,0,.45);color:' + TONE_COLORS.warn + ';background:rgba(255,136,0,.08);}',
        '.sa-group{margin-bottom:12px;}',
        '.sa-grouptitle{font-size:12px;font-weight:600;margin:2px 0 8px 0;}',
        '.sa-input{width:100%;box-sizing:border-box;height:26px;padding:0 10px;border-radius:7px;font-size:12px;color:inherit;border:1px solid var(--sa-line-strong);background:transparent;outline:none;font-variant-numeric:tabular-nums;}',
        '.sa-input:focus{border-color:rgba(30,173,111,.6);background:rgba(30,173,111,.06);}',
        '.sa-select{appearance:none;-webkit-appearance:none;cursor:pointer;padding-right:26px;background-image:url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2710%27 height=%276%27 viewBox=%270 0 10 6%27%3E%3Cpath d=%27M1 1l4 4 4-4%27 fill=%27none%27 stroke=%27%23888%27 stroke-width=%271.4%27/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 9px center;}',
        '.sa-select option{background:var(--dsw-alias-bg-base,#1f2227);color:var(--dsw-alias-label-primary,#e8eaee);}',
        '.sa-egobox{display:flex;align-items:center;gap:10px;padding:10px 12px;border:1px dashed var(--sa-line-strong);border-radius:9px;}',
        '.sa-egobox .sa-hint{flex:1 1 auto;min-width:0;}',
        '.sa-pill{appearance:none;font-family:inherit;display:inline-flex;align-items:center;gap:8px;padding:4px 10px;border-radius:999px;cursor:pointer;font-size:12px;line-height:20px;max-width:min(62vw,560px);white-space:nowrap;overflow:hidden;border:1px solid var(--sa-line-strong);background:transparent;color:inherit;transition:background .16s cubic-bezier(.16,1,.3,1),border-color .16s cubic-bezier(.16,1,.3,1);}',
        '.sa-pill:hover{background:var(--sa-soft);border-color:rgba(30,173,111,.55);}',
        '.sa-pill:active{transform:translateY(1px);}',
        '.sa-pillcaret{font-size:9px;line-height:1;opacity:.55;transition:transform .16s cubic-bezier(.16,1,.3,1);}',
        '.sa-pill[data-open="1"] .sa-pillcaret{transform:rotate(180deg);opacity:.85;}',
        '.sa-pill[data-open="1"]{border-color:rgba(30,173,111,.55);background:rgba(30,173,111,.10);}',
        '.sa-pilldot{width:6px;height:6px;border-radius:50%;background:var(--sa-accent);flex:0 0 auto;}',
        '.sa-pillmain{font-weight:600;flex:0 0 auto;}',
        '.sa-pillsub{color:var(--dsw-alias-label-secondary,#5b6270);overflow:hidden;text-overflow:ellipsis;}',
        '.sa-pop{position:fixed;z-index:2147483000;left:12px;top:54px;width:min(860px,94vw);height:min(76vh,720px);border:1px solid var(--sa-line-strong);border-radius:14px;padding:14px;background:#fff;box-shadow:inset 0 1px 0 rgba(255,255,255,.06),0 24px 64px -18px rgba(16,24,20,.55),0 2px 8px -2px rgba(16,24,20,.35);}',
        '.sa-scrollbody{display:block;}',
        '.sa-pop{display:flex;flex-direction:column;padding:0;overflow:hidden;}',
        '.sa-pop > .sa-card{height:100%;min-height:0;border:0;border-radius:14px;padding:14px 14px 0;overflow:hidden;}',
        '.sa-pop .sa-scrollbody{flex:1 1 auto;min-height:0;overflow:auto;margin:0 -14px;padding:12px 14px 14px;}',
        '@media (prefers-color-scheme:dark){.sa-pop{background:#1f2227;}}',
        '.sa-popclose{appearance:none;font-family:inherit;font-size:12px;height:26px;padding:0 10px;border-radius:7px;cursor:pointer;border:1px solid var(--sa-line-strong);background:transparent;color:inherit;margin-left:auto;}',
        '.sa-popclose:hover{background:var(--sa-soft);}',
        '.sa-tablewrap{overflow:auto;max-height:46vh;border:1px solid var(--sa-line);border-radius:10px;}',
        '.sa-table{border-collapse:separate;border-spacing:0;width:100%;font-size:12px;font-variant-numeric:tabular-nums;}',
        '.sa-table th,.sa-table td{padding:5px 10px;border-bottom:1px solid var(--sa-line);white-space:nowrap;text-align:right;}',
        '.sa-table tbody tr:nth-child(even) td{background:var(--sa-softer);}',
        '.sa-table thead th{position:sticky;top:0;z-index:2;background:var(--dsw-alias-bg-base,#1f2227);font-weight:600;}',
        '.sa-table th:first-child,.sa-table td:first-child{text-align:left;position:sticky;left:0;z-index:1;background:var(--dsw-alias-bg-base,#1f2227);}',
        '.sa-skel{background:var(--sa-softer);}',
        '.sa-skel::before{display:none;}',
        '.sa-sk{border-radius:5px;background:rgba(127,127,127,.12);animation:sa-breathe 1.7s cubic-bezier(.4,0,.2,1) infinite;animation-delay:calc(var(--i,0) * 62ms);}',
        '.sa-sklabel{height:17.25px;width:62%;}',
        '.sa-skvalue{height:22.95px;width:44%;}',
        '.sa-skdelta{height:16.5px;width:34%;}',
        '.sa-skspark{height:30px;width:100%;opacity:.6;}',
        '.sa-empty{display:flex;flex-direction:column;align-items:flex-start;gap:6px;padding:22px 20px;border:1px dashed var(--sa-line-strong);border-radius:12px;}',
        '.sa-emptyicon{display:inline-flex;align-items:center;justify-content:center;width:38px;height:38px;border-radius:10px;border:1px solid var(--sa-line);color:var(--dsw-alias-label-secondary,#5b6270);margin-bottom:2px;}',
        '.sa-emptytitle{font-size:13px;font-weight:600;letter-spacing:-.01em;}',
        '@keyframes sa-rise{from{opacity:0;transform:translateY(6px);}to{opacity:1;transform:translateY(0);}}',
        '@keyframes sa-breathe{0%,100%{opacity:.5;}50%{opacity:1;}}',
        '@media (prefers-reduced-motion:reduce){.sa-dashcard,.sa-sk{animation:none;}.sa-tab:active,.sa-btn:active{transform:none;}}',
        // v0.8.0：店铺速览表 + 经营贡献对比条
        '.sa-shopwrap{overflow-x:auto;margin:2px 0 14px;border:1px solid var(--sa-line);border-radius:10px;}',
        '.sa-shoptable{width:100%;border-collapse:separate;border-spacing:0;font-size:12px;}',
        '.sa-shoptable th{position:sticky;top:0;background:var(--sa-softer);text-align:right;font-weight:500;color:var(--dsw-alias-label-secondary,#5b6270);padding:8px 10px;white-space:nowrap;border-bottom:1px solid var(--sa-line);}',
        '.sa-shoptable th:first-child,.sa-shoptable td:first-child{text-align:left;}',
        '.sa-shoptable td{padding:8px 10px;text-align:right;vertical-align:top;border-bottom:1px solid var(--sa-line);white-space:nowrap;font-variant-numeric:tabular-nums;}',
        '.sa-platrow td{background:var(--sa-softer);font-weight:600;text-align:left;padding:7px 10px;}',
        '.sa-platlabel{display:inline-flex;align-items:center;gap:6px;}',
        '.sa-shopname{color:var(--sa-accent);}',
        '.sa-cellval{font-size:13px;}',
        '.sa-cellsub{font-size:11px;color:var(--dsw-alias-label-secondary,#5b6270);margin-top:2px;}',
        '.sa-cellsub[data-state="bad"]{color:' + BAD + ';}',
        '.sa-cellsub[data-state="good"]{color:' + GOOD + ';}',
        '.sa-shopmiss{font-size:11px;color:var(--dsw-alias-label-secondary,#5b6270);}',
        '.sa-contrib{display:flex;flex-direction:column;gap:10px;margin:2px 0 16px;}',
        '.sa-crow{display:grid;grid-template-columns:88px 64px 1fr 56px 84px;align-items:center;gap:10px;font-size:12px;}',
        '.sa-crow .sa-cname{font-weight:600;}',
        '.sa-bar{position:relative;height:8px;border-radius:5px;background:var(--sa-soft);overflow:hidden;}',
        '.sa-barfill{position:absolute;left:0;top:0;bottom:0;border-radius:5px;background:var(--sa-accent);}',
        '.sa-ctitle{font-size:13px;font-weight:600;margin:0 0 8px;}',
        '.sa-csec{margin-top:16px;}',
        // v0.9.1：顶部导航栏（sticky，一行放不下时在组之间换行）
        '.sa-nav{position:sticky;top:0;z-index:6;display:block;padding:10px 2px 8px;margin:-4px -2px 0;background:#fff;border-bottom:1px solid var(--sa-line);}',
        '@media (prefers-color-scheme:dark){.sa-nav{background:#1f2227;}}',
        '.sa-navmain{display:flex;align-items:center;gap:8px;flex:0 0 auto;}',
        '.sa-navrange{font-size:12px;color:var(--dsw-alias-label-secondary,#5b6270);font-variant-numeric:tabular-nums;}',
        '.sa-navtools{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-left:auto;}',
        // v0.9.2：降低按钮密度——顶部分两层，控件改无边框胶囊，只在选中时着色
        '.sa-nav{display:flex;flex-wrap:wrap;align-items:center;gap:8px 10px;}',
        '.sa-navact{display:flex;align-items:center;gap:8px;margin-left:auto;}',
        '.sa-nav .sa-dashcap{font-size:13px;font-weight:600;letter-spacing:.02em;}',
        '.sa-nav .sa-tab,.sa-nav .sa-btn{height:26px;border-color:transparent;background:transparent;}',
        '.sa-nav .sa-tab:hover,.sa-nav .sa-btn:hover{background:var(--sa-soft);}',
        '.sa-nav .sa-tab[data-on="1"]{background:rgba(30,173,111,.12);border-color:rgba(30,173,111,.38);color:#178a58;font-weight:500;}',
        '.sa-nav .sa-segbtns{gap:2px;}',
        '.sa-nav .sa-segbtns > .sa-tab,.sa-nav .sa-segbtns > .sa-btn{border-radius:6px;margin-left:0;}',
        '.sa-nav .sa-segbtns > :first-child{border-radius:6px;}',
        '.sa-nav .sa-segbtns > :last-child{border-radius:6px;}',
        '.sa-nav .sa-seglabel{font-size:11px;opacity:.72;}',
        '.sa-nav .sa-tabs{gap:4px;}',
        '.sa-nav .sa-btn-primary{background:#1ead6f;color:#fff;border-color:#1ead6f;}',
        '.sa-nav .sa-btn-primary:hover{background:#199a61;}',
        '@media (max-width:920px){.sa-nav .sa-seglabel{display:none;}}',
      ].join('');
      document.head.appendChild(style);
    }

    // series: [{ key, label, value }]
    function sparklineOf(series) {
      var pts = [];
      var max = 0;
      var i;
      for (i = 0; i < series.length; i += 1) {
        var v0 = series[i] && series[i].value;
        if (typeof v0 === 'number' && isFinite(v0) && v0 > max) max = v0;
      }
      if (!max) return null;
      for (i = 0; i < series.length; i += 1) {
        var v = series[i] && series[i].value;
        if (typeof v !== 'number' || !isFinite(v)) continue;
        var x = series.length <= 1 ? 0 : (i / (series.length - 1)) * 100;
        var y = 27 - (v / max) * 23;
        pts.push(x.toFixed(1) + ',' + y.toFixed(1));
      }
      if (!pts.length) return null;
      return h('svg', {
        viewBox: '0 0 100 30', preserveAspectRatio: 'none',
        style: { width: '100%', height: '30px', display: 'block', marginTop: '2px' },
      }, h('polyline', { points: pts.join(' '), fill: 'none', stroke: 'currentColor', strokeWidth: 1.3, opacity: 0.7 }));
    }

    function numText(v, c) {
      if (typeof v !== 'number' || !isFinite(v)) return '—';
      if (c.type === 'money' || c.type === 'yuan') return '¥' + v.toFixed(2);
      if (c.type === 'pct') return v.toFixed(2) + '%';
      if (c.type === 'ratio') return v.toFixed(2);
      if (c.type === 'seconds') return v.toFixed(1) + 's';
      return (Math.abs(v) >= 100 ? Math.round(v) : Number(v.toFixed(2))).toString();
    }

    // 卡片 / 表格两种视图：表格按「日期 × 指标」展开当前组
    function tableData(groups) {
      var cards = (groups && groups[0] && groups[0].cards) || [];
      if (!cards.length) return { cards: [], dates: [], labels: {} };
      var labels = {};
      var dates = [];
      cards.forEach(function (c) {
        (c.series || []).forEach(function (p) {
          if (!labels[p.key]) { labels[p.key] = p.label; dates.push(p.key); }
        });
      });
      dates.sort();
      return { cards: cards, dates: dates, labels: labels };
    }

    // 导出当前视图的 CSV（Excel 直接打开，带 BOM）
    function csvOf(groups) {
      var t = tableData(groups);
      if (!t.cards.length) return '';
      var lines = [['日期'].concat(t.cards.map(function (c) { return c.label; })).join(',')];
      t.dates.forEach(function (d) {
        var cells = [t.labels[d] || d];
        t.cards.forEach(function (c) {
          var p = null;
          (c.series || []).forEach(function (x) { if (x.key === d) p = x; });
          var v = p && typeof p.value === 'number' ? numText(p.value, c) : '';
          cells.push(String(v).replace(/"/g, '""'));
        });
        lines.push(cells.join(','));
      });
      return '\ufeff' + lines.join('\r\n');
    }

    function downloadCsv(groups, name) {
      try {
        var blob = new Blob([csvOf(groups)], { type: 'text/csv;charset=utf-8' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = name || '看板数据.csv';
        document.body.appendChild(a);
        a.click();
        setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(url); }, 0);
      } catch (e) { /* 导出失败不影响看板 */ }
    }

    function tableOf(groups) {
      var t = tableData(groups);
      var cards = t.cards;
      if (!cards.length) return h('div', { className: 'sa-hint' }, '暂无数据');
      var labels = t.labels;
      var dates = t.dates;
      var head = h('tr', { key: 'h' }, [h('th', { key: 'd' }, '日期')].concat(
        cards.map(function (c) { return h('th', { key: c.id, title: c.hint || '' }, c.label); })));
      var body = dates.map(function (d) {
        return h('tr', { key: d }, [h('td', { key: 'd' }, labels[d] || d)].concat(
          cards.map(function (c) {
            var p = null;
            (c.series || []).forEach(function (x) { if (x.key === d) p = x; });
            return h('td', { key: c.id, title: c.hint || '' }, p ? numText(p.value, c) : '—');
          })));
      });
      return h('div', { className: 'sa-tablewrap' }, h('table', { className: 'sa-table' }, [head].concat(body)));
    }

    // 设计口径：全站只保留 1 个强调色（主色），warn/danger 只作语义（变差方向），
    // 其余上游 tone（info/teal/purple）只用来分组，不再上色，避免彩色卡片墙。
    function toneColor(tone) {
      if (tone === 'primary') return TONE_COLORS.primary;
      if (tone === 'warn') return TONE_COLORS.warn;
      if (tone === 'danger') return TONE_COLORS.danger;
      return 'var(--dsw-alias-label-secondary,#5b6270)';
    }

    function KpiCard(c, idx) {
      var empty = c.valueText === '' || c.valueText === undefined;
      var color = toneColor(c.tone);
      var title = c.label + (c.hint ? '（口径：' + c.hint + '）' : '');
      return h('div', { key: c.id, className: 'sa-dashcard', style: { color: color, '--i': String(idx || 0) }, title: title },
        h('div', { className: 'sa-dashlabel' }, c.label,
          c.hint ? h('span', { className: 'sa-dashhint', title: title }, '?') : null,
          c.partial ? h('span', { className: 'sa-badge' }, '部分覆盖') : null),
        h('div', { className: 'sa-dashvalue', 'data-empty': empty ? '1' : '0', style: { color: 'inherit' } }, empty ? '暂无数据' : c.valueText),
        h('div', { className: 'sa-dashdelta', 'data-state': c.deltaState || 'missing' }, c.deltaText || '首期缺失'),
        sparklineOf(c.series || []));
    }

    var RANGE_CHOICES = [
      { key: '7', label: '近7天', query: 'days=7' },
      { key: '14', label: '近14天', query: 'days=14' },
      { key: '30', label: '近30天', query: 'days=30' },
      { key: '90', label: '近90天', query: 'days=90' },
      { key: 'month', label: '本月', query: 'range=month' },
      { key: 'lastmonth', label: '上月', query: 'range=lastmonth' },
      { key: 'custom', label: '自定义', query: '' },
    ];
    var GRAIN_CHOICES = [
      { key: 'day', label: '日' },
      { key: 'week', label: '周' },
      { key: 'month', label: '月' },
    ];
    var GROUP_CHOICES = [
      { key: 'overview', label: '经营总览' },
      { key: 'traffic', label: '流量转化' },
      { key: 'product', label: '商品供给' },
      { key: 'promotion', label: '运营推广' },
    ];
    // 各分组的真实卡片数（与 lib/metrics.mjs 的 METRIC_GROUPS 保持一致，只用于骨架层数）
    var SKEL_COUNTS = { overview: 9, traffic: 9, product: 10, promotion: 8 };

    // 载入骨架：与卡片同尺寸、同栅格，避免加载时布局抖动。
    // 骨架必须与真实卡片同尺寸：行盒高度取自 .sa-dashlabel/.sa-dashvalue/.sa-dashdelta，
    // 走势位固定 30px（真实卡片 sparklineOf 的 svg 高 30px），卡数按分组指标数铺满。
    function skeletonGrid(count) {
      var tiles = [];
      var n = count > 0 ? count : 9;
      for (var i = 0; i < n; i += 1) {
        tiles.push(h('div', { key: 'sk' + i, className: 'sa-dashcard sa-skel', style: { '--i': String(i) } },
          h('div', { className: 'sa-sk sa-sklabel' }),
          h('div', { className: 'sa-sk sa-skvalue' }),
          h('div', { className: 'sa-sk sa-skdelta' }),
          h('div', { className: 'sa-sk sa-skspark' })));
      }
      return h('div', { className: 'sa-dashgrid' }, tiles);
    }

    function isEmptyDash(data) {
      var cards = (data && data.cards) || [];
      if (!cards.length) {
        var groups = (data && data.groups) || [];
        for (var g = 0; g < groups.length; g += 1) cards = cards.concat(groups[g].cards || []);
      }
      if (!cards.length) return true;
      for (var i = 0; i < cards.length; i += 1) {
        var v = cards[i].valueText;
        if (v !== '' && v !== undefined && v !== null) return false;
      }
      return true;
    }

    function DashboardPanel(props) {
      var _s = React.useState(null), data = _s[0], setData = _s[1];
      var _e = React.useState(''), err = _e[0], setErr = _e[1];
      var _r = React.useState('7'), rangeKey = _r[0], setRangeKey = _r[1];
      var _g = React.useState('overview'), group = _g[0], setGroup = _g[1];
      var _gr = React.useState('day'), grain = _gr[0], setGrain = _gr[1];
      var _m = React.useState('combined'), mode = _m[0], setMode = _m[1];
      var _v = React.useState('all'), store = _v[0], setStore = _v[1];
      var _n = React.useState(0), nonce = _n[0], setNonce = _n[1];
      var _l = React.useState(0), loading = _l[0], setLoading = _l[1];
      var _cf = React.useState(''), fromDay = _cf[0], setFromDay = _cf[1];
      var _vw = React.useState('card'), view = _vw[0], setView = _vw[1];
      var _ct = React.useState(''), toDay = _ct[0], setToDay = _ct[1];
      // v0.8.0：店铺速览（按平台分组、每店一行）+ 经营贡献对比
      // v0.9.0：日期明细与同期对比
      var _dt = React.useState(null), detail = _dt[0], setDetail = _dt[1];

      React.useEffect(function () {
        var alive = true;
        setLoading(1);
        setErr('');
        var choice = null;
        for (var i = 0; i < RANGE_CHOICES.length; i += 1) if (RANGE_CHOICES[i].key === rangeKey) choice = RANGE_CHOICES[i];
        var base = choice && choice.query ? choice.query : 'days=7';
        if (rangeKey === 'custom' && fromDay && toDay) base = 'from=' + fromDay + '&to=' + toDay;
        var query = base
          + '&store=' + encodeURIComponent(store)
          + '&group=' + group
          + '&grain=' + grain
          + '&mode=' + mode;
        var dashReq = api('/dashboard?' + query);
        var ovReq = api('/overview?' + base + '&store=' + encodeURIComponent(store) + '&contribution=1')
          .catch(function () { return null; });
        Promise.all([dashReq, ovReq]).then(function (pair) {
          if (!alive) return;
          var dash = pair[0] || {};
          var ov = pair[1];
          setData(Object.assign({}, dash, { overview: ov }));
          setLoading(0);
        }).catch(function (e) {
          if (!alive) return;
          var msg = String((e && e.message) || e);
          setErr(/404|not found|unknown/i.test(msg) ? '插件服务是旧版本，完全退出 DSH 再打开就能看到数据看板。' : msg);
          setLoading(0);
        });
        return function () { alive = false; };
      }, [rangeKey, group, grain, mode, store, nonce, fromDay, toDay]);

      var overview = (data && data.overview) || null;


      React.useEffect(function () {
        if (view !== 'detail') return function () {};
        var alive = true;
        var choice = null;
        for (var i = 0; i < RANGE_CHOICES.length; i += 1) if (RANGE_CHOICES[i].key === rangeKey) choice = RANGE_CHOICES[i];
        var base = choice && choice.query ? choice.query : 'days=7';
        if (rangeKey === 'custom' && fromDay && toDay) base = 'from=' + fromDay + '&to=' + toDay;
        setDetail(null);
        api('/detail?' + base + '&store=' + encodeURIComponent(store)).then(function (r) {
          if (alive) setDetail(r);
        }).catch(function () {
          if (alive) setDetail({ error: true });
        });
        return function () { alive = false; };
      }, [view, rangeKey, store, nonce, fromDay, toDay]);

      var storeSel = h('select', {
        className: 'sa-input sa-select',
        value: store,
        onChange: function (e) { setStore(e.target.value); },
        style: { maxWidth: '240px' },
      },
        h('option', { value: 'all' }, '全部店铺' + (data && data.stores ? '（' + data.stores.length + ' 家）' : '')),
        ((data && data.stores) || []).map(function (s) {
          return h('option', { key: s.id, value: s.id }, s.name + ' · ' + platformLabel(s.platform));
        }));

      function seg(label, items, cur, setter) {
        return h('div', { className: 'sa-seg' },
          h('span', { className: 'sa-seglabel' }, label),
          h('div', { className: 'sa-segbtns' },
            items.map(function (it) {
              return h('button', {
                key: it[0], className: 'sa-btn',
                'data-on': cur === it[0] ? '1' : '0',
                onClick: function () { setter(it[0]); },
              }, it[1]);
            })));
      }

      var rangeTabs = h('div', { className: 'sa-segbtns' },
        RANGE_CHOICES.map(function (c) {
          return h('button', {
            key: c.key, className: 'sa-tab',
            'data-on': rangeKey === c.key ? '1' : '0',
            onClick: function () { setRangeKey(c.key); },
          }, c.label);
        }));

      var customRange = rangeKey === 'custom'
        ? h('div', { className: 'sa-seg' },
            h('span', { className: 'sa-seglabel' }, '起止'),
            h('input', {
              className: 'sa-input', type: 'date', value: fromDay, style: { width: '144px' },
              onChange: function (e) { setFromDay(e.target.value); },
            }),
            h('span', { className: 'sa-hint' }, '至'),
            h('input', {
              className: 'sa-input', type: 'date', value: toDay, style: { width: '144px' },
              onChange: function (e) { setToDay(e.target.value); },
            }))
        : null;

      var groupTabs = h('div', { className: 'sa-tabs' },
        GROUP_CHOICES.map(function (g) {
          return h('button', {
            key: g.key, className: 'sa-tab',
            'data-on': group === g.key ? '1' : '0',
            onClick: function () { setGroup(g.key); },
          }, g.label);
        }));

      function exportCsv() {
        var gs = (mode === 'by-platform' && data && (data.platforms || []).length)
          ? (data.platforms || []).map(function (pp) { return pp.groups; })[0]
          : (data && data.groups);
        downloadCsv(gs, '看板_' + group + '_' + ((data && data.range && data.range.label) || '') + '.csv');
      }

      var viewSeg = seg('查看', [['card', '卡片'], ['table', '表格'], ['detail', '明细']], view, setView);
      var grainSeg = seg('走势', GRAIN_CHOICES.map(function (g) { return [g.key, g.label]; }), grain, setGrain);
      var modeSeg = seg('口径', [['combined', '合并'], ['by-platform', '按平台']], mode, setMode);

      var toolbar = h('div', { className: 'sa-toolbar' },
        h('div', { className: 'sa-seg' },
          h('span', { className: 'sa-seglabel' }, '范围'), rangeTabs),
        customRange,
        viewSeg, grainSeg, modeSeg,
        h('div', { className: 'sa-seg sa-segend' },
          h('button', { className: 'sa-btn', onClick: exportCsv }, '导出 CSV'),
          h('button', {
            className: 'sa-btn sa-btn-primary',
            onClick: function () { setNonce(nonce + 1); },
          }, loading ? '读取中…' : '刷新'),
        props && props.onClose ? h('button', { className: 'sa-btn', onClick: props.onClose }, '收起') : null,
        ));

      var head = h('div', { className: 'sa-dashhead' },
        h('div', { className: 'sa-dashtitle' },
          '核心指标' + ((data && data.range && data.range.label) ? ' · ' + data.range.label : ''),
          data && data.partial ? h('span', { className: 'sa-badge' }, '部分覆盖') : null));


      function gridOf(cards, keyPrefix) {
        return h('div', { className: 'sa-dashgrid', key: keyPrefix },
          (cards || []).map(function (c, i) { return KpiCard(c, i); }));
      }

      function tablesBlock() {
        if (mode === 'by-platform' && data && (data.platforms || []).length) {
          return (data.platforms || []).map(function (p) {
            return h('div', { key: p.platform, className: 'sa-group' },
              h('div', { className: 'sa-grouptitle' }, platformLabel(p.platform)),
              tableOf(p.groups));
          });
        }
        return tableOf(data && data.groups);
      }

      function groupsBlock() {
        if (mode === 'by-platform' && data && (data.platforms || []).length) {
          return (data.platforms || []).map(function (p) {
            return h('div', { key: p.platform, className: 'sa-group' },
              h('div', { className: 'sa-grouptitle' }, platformLabel(p.platform)),
              (p.groups || []).map(function (g) {
                return h('div', { key: g.id, className: 'sa-group' },
                  h('div', { className: 'sa-hint' }, g.label),
                  gridOf(g.cards, p.platform + '-' + g.id));
              }));
          });
        }
        return ((data && data.groups) || []).map(function (g) {
          return h('div', { key: g.id, className: 'sa-group' },
            h('div', { className: 'sa-grouptitle' }, g.label),
            gridOf(g.cards, g.id));
        });
      }

      // ── 店铺速览（对齐 Accio：一店一行、八列、本期 / 上期 / 环比） ─────────────
      function shopCell(c) {
        var sub = c.deltaText ? h('div', { className: 'sa-cellsub', 'data-state': c.deltaState === 'good' ? 'good' : (c.deltaState === 'bad' ? 'bad' : 'flat') }, '环比 ' + c.deltaText) : null;
        var prevText = c.prev === null || c.prev === undefined ? '上期 —' : '上期 ' + numText(c.prev, c);
        return h('td', null,
          h('div', { className: 'sa-cellval' }, c.valueText || '—'),
          h('div', { className: 'sa-cellsub' }, prevText),
          sub);
      }

      function shopsBlock() {
        if (!overview || !(overview.platforms || []).length) return null;
        var cols = overview.columns || [];
        var nameOf = {};
        for (var ci = 0; ci < cols.length; ci += 1) {
          var found = null;
          for (var pi = 0; pi < overview.platforms.length && !found; pi += 1) {
            var ss = overview.platforms[pi].stores || [];
            for (var si = 0; si < ss.length && !found; si += 1) {
              for (var k = 0; k < (ss[si].cells || []).length; k += 1) {
                if (ss[si].cells[k].id === cols[ci]) found = ss[si].cells[k].label;
              }
            }
          }
          nameOf[cols[ci]] = found || cols[ci];
        }
        var head = h('tr', null, [h('th', { key: 'shop' }, '店铺')].concat(cols.map(function (id) {
          return h('th', { key: id }, nameOf[id]);
        })));
        var bodyRows = [];
        overview.platforms.forEach(function (p) {
          bodyRows.push(h('tr', { key: 'p-' + p.id, className: 'sa-platrow' },
            h('td', { colSpan: cols.length + 1 },
              h('span', { className: 'sa-platlabel' }, platformLabel(p.id), ' ',
                h('span', { className: 'sa-hint' }, p.count + ' 家店铺' + (p.withData < p.count ? '（' + (p.count - p.withData) + ' 家尚未采集）' : ''))))));
          (p.stores || []).forEach(function (s) {
            var first = h('td', null,
              h('div', { className: 'sa-shopname' }, s.name),
              s.missing ? h('div', { className: 'sa-shopmiss' }, '尚未采集数据，请先采集') : null);
            var cells = (s.cells || []).map(function (c, i) {
              return h(React.Fragment, { key: (c.id || i) }, shopCell(c));
            });
            bodyRows.push(h('tr', { key: s.id }, [first].concat(cells)));
          });
        });
        return h('div', null,
          h('div', { className: 'sa-ctitle' }, '店铺速览'),
          h('div', { className: 'sa-shopwrap' }, h('table', { className: 'sa-shoptable' }, h('thead', null, head), h('tbody', null, bodyRows))));
      }

      // ── 经营贡献对比（平台 × 四个指标，带占比条） ─────────────────────────────
      function contribBlock() {
        var c = overview && overview.contribution;
        if (!c || !(c.platforms || []).length) return null;
        var rows = [];
        c.platforms.forEach(function (p) {
          (p.metrics || []).forEach(function (m, mi) {
            var pct = m.share === null || m.share === undefined ? null : Math.round(m.share * 1000) / 10;
            rows.push(h('div', { key: p.id + '-' + m.id, className: 'sa-crow' },
              h('span', { className: 'sa-cname' }, mi === 0 ? p.label : ''),
              h('span', { className: 'sa-hint' }, m.label),
              h('span', { className: 'sa-bar' }, h('span', { className: 'sa-barfill', style: { width: (pct === null ? 0 : pct) + '%' } })),
              h('span', { className: 'sa-hint' }, pct === null ? '—' : pct + '%'),
              h('span', { className: 'sa-hint' }, m.value === null || m.value === undefined ? '—' : numText(m.value, m))));
          });
        });
        return h('div', { className: 'sa-csec' },
          h('div', { className: 'sa-ctitle' }, '经营贡献对比'),
          h('div', { className: 'sa-contrib' }, rows));
      }

      // ── 日期明细与同期对比（对齐 Accio：一天一行 + 本期汇总） ─────────────────
      function detailBlock() {
        if (!detail) return skeletonGrid(SKEL_COUNTS.overview || 9);
        if (detail.error) return h('div', { className: 'sa-egobox' }, h('div', { className: 'sa-hint' }, '读取明细失败'),
          h('button', { className: 'sa-btn', onClick: function () { setNonce(nonce + 1); } }, '重新读取'));
        var cols = detail.columns || [];
        var head = h('tr', null, [h('th', { key: 'd' }, '日期 / 对应上期')].concat(cols.map(function (c) {
          return h('th', { key: c.id }, c.label);
        })));
        function cellTd(c) {
          var sub = c.deltaText ? h('div', { className: 'sa-cellsub', 'data-state': c.deltaState === 'good' ? 'good' : (c.deltaState === 'bad' ? 'bad' : 'flat') }, c.deltaText) : null;
          return h('td', null,
            h('div', { className: 'sa-cellval' }, c.valueText || '—'),
            h('div', { className: 'sa-cellsub' }, '上期 ' + (c.prevText || '—')),
            sub);
        }
        var rows = (detail.rows || []).map(function (r) {
          return h('tr', { key: r.key },
            h('td', null,
              h('div', { className: 'sa-cellval' }, r.label),
              h('div', { className: 'sa-cellsub' }, '上期 ' + (r.prevLabel || '—'))),
            r.cells.map(function (c) { return h(React.Fragment, { key: c.id }, cellTd(c)); }));
        });
        var t = detail.total;
        if (t) {
          rows.push(h('tr', { key: 'total', className: 'sa-platrow' },
            h('td', null,
              h('div', { className: 'sa-cellval' }, t.label),
              h('div', { className: 'sa-cellsub' }, '上期 ' + (t.prevLabel || '—'))),
            t.cells.map(function (c) {
              return h('td', { key: c.id },
                h('div', { className: 'sa-cellval' }, c.valueText || '—'),
                h('div', { className: 'sa-cellsub' }, '上期 ' + (c.prevText || '—')));
            })));
        }
        return h('div', null,
          h('div', { className: 'sa-ctitle' }, '日期明细与同期对比'),
          h('div', { className: 'sa-hint', style: { marginBottom: '8px' } },
            '本期 ' + detail.range.label + ' · 上期 ' + detail.prevRange.label),
          h('div', { className: 'sa-shopwrap' }, h('table', { className: 'sa-shoptable' }, h('thead', null, head), h('tbody', null, rows))));
      }

      var body;
      if (err) {
        body = h('div', { className: 'sa-egobox' },
          h('div', { className: 'sa-hint' }, err),
          h('button', { className: 'sa-btn', onClick: function () { setNonce(nonce + 1); } }, '重新读取'));
      } else if (!data) {
        body = skeletonGrid(SKEL_COUNTS[group] || 9);
      } else if (isEmptyDash(data)) {
        body = h('div', { className: 'sa-empty' },
          h('div', { className: 'sa-emptyicon' },
            h('svg', { width: 22, height: 22, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.5 },
              h('rect', { x: 3, y: 4, width: 18, height: 14, rx: 3 }),
              h('line', { x1: 3, y1: 9, x2: 21, y2: 9 }),
              h('line', { x1: 8, y1: 13, x2: 12, y2: 13 }))),
          h('div', { className: 'sa-emptytitle' }, '这个范围还没有数据'),
          h('div', { className: 'sa-hint' }, '确认店铺已勾选采集域，并在「店铺账号管理」里跑一次采集；数据到了这里会自动出现。'),
          h('button', { className: 'sa-btn', onClick: function () { setNonce(nonce + 1); } }, '重新读取'));
      } else {
        body = view === 'detail'
          ? h('div', null, detailBlock())
          : h('div', null, shopsBlock(), view === 'table' ? tablesBlock() : groupsBlock(),
          contribBlock(),
          (data.notes || []).length ? (data.notes || []).map(function (n, i) {
            return h('div', { key: 'n' + i, className: 'sa-hint', style: { marginTop: '4px' } }, '· ' + n);
          }) : null);
      }

      var footer = data && data.generatedAt
        ? h('div', { className: 'sa-hint' }, '数据来自 ' + fmtTime(data.generatedAt) + ' 的采集产物')
        : null;

      // v0.9.4：单行导航（不要两层），靠无边框胶囊降低密度
      var navBar = h('div', { className: 'sa-nav' },
        h('div', { className: 'sa-navmain' },
          h('div', { className: 'sa-dashcap' }, '店铺数据看板'),
          h('div', { className: 'sa-navrange' }, (data && data.range && data.range.label) || ''),
          data && data.partial ? h('span', { className: 'sa-badge' }, '部分覆盖') : null),
        groupTabs,
        h('div', { className: 'sa-navtools' },
          h('div', { className: 'sa-seg' }, h('span', { className: 'sa-seglabel' }, '范围'), rangeTabs),
          customRange,
          viewSeg, grainSeg, modeSeg),
        h('div', { className: 'sa-navact' },
          storeSel,
          h('button', { className: 'sa-btn', onClick: exportCsv }, '导出'),
          h('button', {
            className: 'sa-btn sa-btn-primary',
            onClick: function () { setNonce(nonce + 1); },
          }, loading ? '读取中…' : '刷新'),
          props && props.onClose ? h('button', { className: 'sa-btn', onClick: props.onClose }, '收起') : null));

      return h('div', { className: 'sa-card sa-dash' },
        navBar,
        h('div', { className: 'sa-scrollbody' },
          body,
          footer));

    }

    function Section() {
      return h('div', { style: { padding: '4px 2px' } },
        h('h2', { className: 'sa-title', style: { fontSize: '15px', fontWeight: 600, margin: '0 0 8px 0' } }, '数据看板'),
        h(DashboardPanel));
    }

    // 主页面左上角的一枚小胶囊：近 7 天成交 / 访客 / 转化率，点开是一整张看板。
    function HeaderDashboard() {
      var _o = React.useState(false), open = _o[0], setOpen = _o[1];
      var _s = React.useState(null), sum = _s[0], setSum = _s[1];
      var _e = React.useState(''), err = _e[0], setErr = _e[1];
      var _n = React.useState(0), nonce = _n[0], setNonce = _n[1];

      React.useEffect(function () {
        var alive = true;
        api('/dashboard?days=7&store=all&group=overview').then(function (r) {
          if (!alive) return;
          setSum(r);
          setErr('');
        }).catch(function (e) {
          if (!alive) return;
          setErr(String((e && e.message) || e));
        });
        return function () { alive = false; };
      }, [nonce]);

      var cards = (sum && sum.cards) || [];
      function pick(id) {
        for (var i = 0; i < cards.length; i += 1) if (cards[i].id === id) return cards[i];
        return null;
      }
      var gmv = pick('gmv');
      var visitors = pick('visitors');
      var conv = pick('conversion');

      var summaryText;
      if (err) summaryText = '看板未连接';
      else if (!sum) summaryText = '读取中…';
      else {
        var parts = [];
        if (gmv && gmv.valueText) parts.push('成交 ' + gmv.valueText);
        if (visitors && visitors.valueText) parts.push('访客 ' + visitors.valueText);
        if (conv && conv.valueText) parts.push('转化 ' + conv.valueText);
        summaryText = parts.length ? parts.join(' · ') : '暂无采集数据';
      }

      // 点空白处或按 Esc 收起弹层
      React.useEffect(function () {
        if (!open) return function () {};
        function onDown(e) {
          var t = e && e.target;
          while (t && t.nodeType === 1) {
            if (t.className && String(t.className).indexOf('sa-pop') >= 0) return;
            if (t.className && String(t.className).indexOf('sa-pill') >= 0) return;
            t = t.parentNode;
          }
          setOpen(false);
        }
        function onKey(e) { if (e && (e.key === 'Escape' || e.keyCode === 27)) setOpen(false); }
        document.addEventListener('mousedown', onDown, true);
        document.addEventListener('keydown', onKey, true);
        return function () {
          document.removeEventListener('mousedown', onDown, true);
          document.removeEventListener('keydown', onKey, true);
        };
      }, [open]);

      function toggle() {
        var next = !open;
        setOpen(next);
        if (next) setNonce(nonce + 1);
      }

      return h('div', { style: { position: 'relative', display: 'inline-flex' } },
        h('button', {
          className: 'sa-pill',
          'data-open': open ? '1' : '0',
          title: '店铺数据看板（点开查看完整指标）',
          onClick: toggle,
        },
          h('span', { className: 'sa-pilldot' }),
          h('span', { className: 'sa-pillmain' }, '经营看板'),
          h('span', { className: 'sa-pillcaret' }, '▾'),
          h('span', { className: 'sa-pillsub' }, summaryText)),
        open ? h('div', { className: 'sa-pop' },
          h(DashboardPanel, { onClose: function () { setOpen(false); } })) : null);
    }

    exports.name = PACKAGE;
    exports.inject = ['slots'];
    exports.apply = function apply(ctx) {
      injectCss();
      ctx.slots.inject('settings.section', function () {
        return ctx.slots.register(
          { name: 'settings.section', id: SECTION_ID, order: 301, label: '数据看板' },
          function () { return h(Section); },
        );
      });
      // 主页面左上角（会话头部前方的导航位）放一枚经营看板胶囊。
      ctx.slots.inject('conversation.header.leading', function () {
        return ctx.slots.register(
          { name: 'conversation.header.leading' },
          function () { return h(HeaderDashboard); },
        );
      });
    };

    return module.exports;
  },
});
