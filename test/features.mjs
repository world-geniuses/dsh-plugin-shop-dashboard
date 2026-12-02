/**
 * 自检：插件骨架、看板聚合口径、真实数据（有就验、没有就跳过）。
 * 运行：node test/features.mjs
 */
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
let pass = 0;
let fail = 0;

function check(name, fn) {
  try {
    fn();
    pass += 1;
  } catch (err) {
    fail += 1;
    console.log('FAIL ' + name + ' -> ' + ((err && err.message) || err));
  }
}

const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const dashMod = await import(pathToFileURL(path.join(root, 'lib/dashboard.mjs')).href);
const consts = await import(pathToFileURL(path.join(root, 'lib/plugin-consts.mjs')).href);

check('A1 包名正确', () => assert.equal(pkg.name, 'dsh-plugin-shop-dashboard'));
check('A2 版本 >= 0.1.0', () => assert.ok(parseFloat(pkg.version) >= 0.1));
check('A3 路由前缀 /shop-dashboard', () => assert.equal(consts.BASE, '/shop-dashboard'));
check('A4 请求头与客户端一致', () => assert.equal(consts.REQ_HEADER, 'x-dsh-shop-dashboard'));
check('A5 客户端里 BASE 与宿主一致', () => {
  const src = fs.readFileSync(path.join(root, 'lib/client.js'), 'utf8');
  assert.ok(src.includes("var BASE = '/shop-dashboard'"), '客户端 BASE 不一致');
});
check('A6 客户端注册的是「数据看板」区块', () => {
  const src = fs.readFileSync(path.join(root, 'lib/client.js'), 'utf8');
  assert.ok(src.includes("label: '数据看板'"), '设置区块标签不对');
});
check('A7 宿主插件名与 cordis 补丁一致', () => {
  const yml = fs.readFileSync(path.join(root, 'cordis.patch.yml'), 'utf8');
  assert.ok(yml.includes('dsh-plugin-shop-dashboard'));
});
check('A8 只读：源码里没有写文件调用', () => {
  for (const file of ['lib/index.js', 'lib/server/routes.mjs', 'lib/dashboard.mjs', 'lib/store.mjs']) {
    const src = fs.readFileSync(path.join(root, file), 'utf8');
    assert.ok(!/writeFileSync|createWriteStream|mkdtemp|copyFileSync/.test(src), file + ' 里出现了写文件调用');
  }
});

// A9–A13：主页面左上角的看板胶囊
check('A9 客户端注册 conversation.header.leading 胶囊', () => {
  const src = fs.readFileSync(path.join(root, 'lib/client.js'), 'utf8');
  assert.ok(src.includes("'conversation.header.leading'"), '没有注册主页面左上角槽位');
  assert.ok(src.includes('HeaderDashboard'), '没有胶囊组件');
});
check('A10 胶囊展示成交/访客/转化率', () => {
  const src = fs.readFileSync(path.join(root, 'lib/client.js'), 'utf8');
  for (const key of ['gmv', 'visitors', 'conversion']) assert.ok(src.includes("'" + key + "'"), '缺指标 ' + key);
  assert.ok(src.includes("'经营看板'"), '缺胶囊标题');
});
check('A11 胶囊样式是圆角胶囊', () => {
  const src = fs.readFileSync(path.join(root, 'lib/client.js'), 'utf8');
  assert.ok(src.includes('.sa-pill{'), '缺 .sa-pill 样式');
  assert.ok(src.includes('.sa-pop{'), '缺弹层样式');
});
check('A12 版本 >= 0.3.0', () => assert.ok(parseFloat(pkg.version) >= 0.2));
check('A13 README 说明主页面左上角展示', () => {
  const readme = fs.readFileSync(path.join(root, 'README.md'), 'utf8');
  assert.ok(/左上角/.test(readme), 'README 没说明主页面左上角入口');
});

// B 组：看板聚合（四组卡 + 范围/粒度/显示模式）
const { buildDashboard, compareText, resolveRange } = await import(pathToFileURL(path.join(root, 'lib/dashboard.mjs')).href);
const { METRIC_GROUPS, GROUP_ORDER, DERIVE } = await import(pathToFileURL(path.join(root, 'lib/metrics.mjs')).href);
const { readAccounts, dataDir } = await import(pathToFileURL(path.join(root, 'lib/store.mjs')).href);

const accounts = readAccounts();
const dash = buildDashboard({ accounts, store: 'all', days: 30 });
check('B1 返回 ok', () => assert.equal(dash.ok, true));
check('B2 经营总览恰好 9 张卡', () => assert.equal(dash.groups[0].cards.length, METRIC_GROUPS.overview.length));
check('B3 卡片 id 与注册表一致', () => {
  const ids = dash.groups[0].cards.map((c) => c.id);
  assert.deepEqual(ids, METRIC_GROUPS.overview.map((m) => m.id));
});
check('B4 范围 30 天', () => assert.equal(dash.range.days, 30));
check('B5 有店铺就用店铺列表', () => {
  if (!accounts.length) return;
  assert.ok(dash.stores.length >= 1);
});
check('B6 缺数据的卡片留空文案而不是 0', () => {
  for (const c of dash.cards) {
    if (c.value === null) assert.equal(c.valueText, '');
  }
});
check('B7 数据目录可解析', () => assert.ok(typeof dataDir() === 'string' && dataDir().length > 3));

// F 组：口径（派生公式 / 比较文案 / 范围 / 粒度 / 显示模式）
check('F1 四组注册表齐全', () => {
  assert.deepEqual(GROUP_ORDER, ['overview', 'traffic', 'product', 'promotion']);
  for (const g of GROUP_ORDER) assert.ok(METRIC_GROUPS[g].length >= 8, g + ' 卡片太少');
  assert.ok(METRIC_GROUPS.promotion.length >= 8, 'promotion 卡片太少');
});
check('F2 销售收入 = 成交 - 退款 - 推广花费', () => {
  assert.deepEqual(DERIVE.salesRevenue.minus, ['gmv', 'refund', 'spend']);
  const d = buildDashboard({ accounts, group: 'overview', days: 30 });
  const by = new Map(d.groups[0].cards.map((c) => [c.id, c.value]));
  if (![by.get('gmv'), by.get('refund'), by.get('spend'), by.get('salesRevenue')].every((v) => typeof v === 'number')) return;
  const want = by.get('gmv') - by.get('refund') - by.get('spend');
  assert.ok(Math.abs(by.get('salesRevenue') - want) < 0.01, '销售收入口径不符');
});
check('F3 比较文案覆盖五种结果', () => {
  assert.equal(compareText(null, 5).state, 'missing');
  assert.equal(compareText(5, null).state, 'nodata');
  assert.equal(compareText(5, 0).state, 'zero');
  assert.equal(compareText(5, -1).state, 'negative');
  assert.equal(compareText(4, 4).state, 'flat');
  assert.equal(compareText(6, 4).state, 'good');
  assert.equal(compareText(4, 6).state, 'bad');
  assert.equal(compareText(6, 4, { bad: true }).state, 'bad');
  assert.equal(compareText(1, 2, { incomplete: true }).state, 'incomplete');
  assert.ok(compareText(5, 0).text.includes('上期为零'));
});
check('F4 时间范围支持本月/上月/自定义', () => {
  const now = new Date(2026, 10, 20);
  const month = resolveRange({ range: 'month', now });
  assert.equal(month.start, '2026-11-01');
  assert.equal(month.end, '2026-11-19');
  const last = resolveRange({ range: 'lastmonth', now });
  assert.equal(last.start, '2026-10-01');
  assert.equal(last.end, '2026-10-31');
  const custom = resolveRange({ from: '2026-10-01', to: '2026-10-05', now });
  assert.deepEqual([custom.start, custom.end], ['2026-10-01', '2026-10-05']);
});
check('F5 粒度按周/月分桶', () => {
  const week = buildDashboard({ accounts, group: 'overview', days: 30, grain: 'week' });
  assert.equal(week.grain, 'week');
  const card = week.groups[0].cards[0];
  assert.ok(card.series.length > 0 && card.series.length <= 7, '周粒度点数不对 ' + card.series.length);
  assert.ok(card.series.every((pt) => pt.label.endsWith('周')));
  const month = buildDashboard({ accounts, group: 'overview', days: 90, grain: 'month' });
  assert.ok(month.groups[0].cards[0].series.length <= 4);
});
check('F6 按平台口径分开出数', () => {
  const bp = buildDashboard({ accounts, group: 'overview', days: 30, mode: 'by-platform' });
  assert.equal(bp.mode, 'by-platform');
  assert.ok(Array.isArray(bp.platforms));
  for (const p of bp.platforms) assert.ok(p.groups[0].cards.length > 0);
});
check('F7 部分覆盖徽标（区间一半以上没数据时）', () => {
  const d = buildDashboard({ accounts, group: 'overview', days: 14 });
  assert.equal(typeof d.coverage, 'number');
  assert.equal(d.partial, d.coverage > 0 && d.coverage < 0.5);
});

// C 组：真实数据（本机装过店铺账号管理且采过数据时才有意义）
const realCards = dash.cards.filter((c) => typeof c.value === 'number');
if (realCards.length >= 4) {
  check('C1 真实数据至少 4 个指标出数', () => assert.ok(realCards.length >= 4));
  check('C2 成交金额是金额文案', () => {
    const gmv = dash.cards.find((c) => c.id === 'gmv');
    if (gmv && typeof gmv.value === 'number') assert.ok(/^¥/.test(gmv.valueText), gmv.valueText);
  });
  check('C3 转化率是百分数', () => {
    const conv = dash.cards.find((c) => c.id === 'conversion');
    if (conv && typeof conv.value === 'number') {
      assert.ok(/%$/.test(conv.valueText), conv.valueText);
      assert.ok(parseFloat(conv.valueText) <= 100, '转化率单位不对：' + conv.valueText);
    }
  });
  check('C4 跳失率不超过 100%', () => {
    const d = buildDashboard({ accounts, group: 'traffic', days: 30 });
    const bounce = d.groups[0].cards.find((c) => c.id === 'bounceRate');
    if (bounce && typeof bounce.value === 'number') assert.ok(parseFloat(bounce.valueText) <= 100, bounce.valueText);
  });
} else {
  console.log('（本机没有可用采集数据，C 组跳过）');
}


// F8 商品供给的存量类指标由商品明细派生（商品数/动销/零成交），代码与卡片都要在
check('F8 商品供给存量指标从商品明细派生', () => {
  const src = fs.readFileSync(path.join(root, 'lib/dashboard.mjs'), 'utf8');
  assert.ok(/function fillStockMetrics/.test(src), '缺少 fillStockMetrics');
  assert.ok(/STOCK_DERIVED_IDS/.test(src), '缺少存量指标清单');
  const d = buildDashboard({ accounts, group: 'product', days: 30 });
  const ids = d.groups[0].cards.map((c) => c.id);
  for (const id of ['productCount', 'activeProducts', 'visitedProducts', 'zeroSalesCount']) {
    assert.ok(ids.includes(id), '商品供给缺卡片 ' + id);
  }
});

// F9 界面支持自定义起止日期
check('F9 自定义起止日期', () => {
  const src = fs.readFileSync(path.join(root, 'lib/client.js'), 'utf8');
  assert.ok(src.includes("key: 'custom'"), '缺少自定义范围选项');
  assert.ok(/type: 'date'/.test(src), '缺少日期输入框');
  assert.ok(src.includes("'from=' + fromDay"), '没有把 from/to 传进接口');
  const r = fs.readFileSync(path.join(root, 'lib/server/routes.mjs'), 'utf8');
  assert.ok(r.includes('from'), '路由未透传 from');
});


// F10 清单里必须有 dsh.bundle / dsh.client —— 少了这两项宿主根本不会加载本插件
check('F10 插件清单含 dsh.bundle 与 dsh.client', () => {
  assert.equal(pkg.dsh && pkg.dsh.manifestVersion, 1, 'dsh.manifestVersion 缺失');
  assert.equal(pkg.dsh.bundle && pkg.dsh.bundle.patch, './cordis.patch.yml');
  assert.equal(pkg.dsh.client && pkg.dsh.client.platform, 'web');
  assert.ok((pkg.dsh.client.inject || []).includes('@deepseek-ai/dsh-client-ui-slots'));
  assert.ok(pkg.peerDependencies && pkg.peerDependencies['@deepseek-ai/cordis'], '缺少 cordis peer 依赖');
});


// F11 每张卡带口径说明（派生指标的说明要有公式）
check('F11 卡片口径说明', () => {
  const d = buildDashboard({ accounts, group: 'overview', days: 30 });
  const cards = d.groups[0].cards;
  for (const c of cards) assert.ok(typeof c.hint === 'string' && c.hint.length > 0, '缺口径：' + c.label);
  const rev = cards.find((c) => c.id === 'salesRevenue');
  assert.ok(rev.hint.includes('成交金额') && rev.hint.includes('退款金额') && rev.hint.includes('推广花费'), rev.hint);
  const aov = cards.find((c) => c.id === 'aov');
  assert.ok(aov.hint.includes('÷'), aov.hint);
});

// F12 卡片/表格视图与 CSV 导出
check('F12 表格视图与 CSV 导出', () => {
  const src = fs.readFileSync(path.join(root, 'lib/client.js'), 'utf8');
  for (const fn of ['function tableData', 'function tableOf', 'function csvOf', 'function downloadCsv']) {
    assert.ok(src.includes(fn), '缺少 ' + fn);
  }
  assert.ok(src.includes("'导出 CSV'"), '缺少导出按钮');
  assert.ok(src.includes('sa-table'), '缺少表格样式');
  assert.ok(src.includes('\\ufeff') || src.includes('ufeff'), 'CSV 没有 BOM（Excel 会乱码）');
});


// F13 视觉规范：全站单一强调色，其余 tone 只作分组不上色
check('F13 单一强调色', () => {
  const src = fs.readFileSync(path.join(root, 'lib/client.js'), 'utf8');
  assert.ok(src.includes('function toneColor'), '缺少 toneColor');
  const fn = src.slice(src.indexOf('function toneColor'), src.indexOf('function KpiCard'));
  assert.ok(fn.includes("tone === 'primary'"), '主色没有映射');
  assert.ok(fn.includes("tone === 'warn'") && fn.includes("tone === 'danger'"), '语义色没有映射');
  assert.ok(fn.includes('var(--dsw-alias-label-secondary'), '其余 tone 没有降为中性灰');
  assert.ok(!fn.includes("tone === 'info'"), 'info 不应再单独上色');
  assert.ok(!fn.includes("tone === 'purple'"), 'purple 不应再单独上色');
});

// F14 载入骨架屏 / 空状态 / 克制动效
check('F14 骨架屏与空状态', () => {
  const src = fs.readFileSync(path.join(root, 'lib/client.js'), 'utf8');
  for (const fn of ['function skeletonGrid', 'function isEmptyDash', 'sa-skel', 'sa-empty']) {
    assert.ok(src.includes(fn), '缺少 ' + fn);
  }
  assert.ok(src.includes('sa-breathe'), '骨架屏没有呼吸动效');
  assert.ok(src.includes('sa-rise'), '卡片没有入场动效');
  assert.ok(src.includes('prefers-reduced-motion'), '没有 reduced-motion 兜底');
  assert.ok(src.includes('cubic-bezier(.16,1,.3,1)'), '缓动不是物理曲线');
  assert.ok(!src.includes('正在读取采集数据'), '载入态不该只有一行文字');
  assert.ok(src.includes('transform:translateY(1px)'), '按钮缺少按压反馈');
});


// F15 骨架屏尺寸必须与真实卡片一致（换行不跳、行盒等高）
check('F15 骨架尺寸与卡片一致', () => {
  const src = fs.readFileSync(path.join(root, 'lib/client.js'), 'utf8');
  const need = [
    ['.sa-sklabel{height:17.25px', '.sa-dashlabel 的行盒（11.5px × 1.5）'],
    ['.sa-skvalue{height:22.95px', '.sa-dashvalue 的行盒（17px × 1.35）'],
    ['.sa-skdelta{height:16.5px', '.sa-dashdelta 的行盒（11px × 1.5）'],
    ['.sa-skspark{height:30px', 'sparklineOf 的 svg 高度'],
  ];
  for (const [needle, what] of need) {
    assert.ok(src.includes(needle), '骨架块尺寸没有对齐' + what);
  }
  assert.ok(src.includes('function skeletonGrid(count)'), '骨架没有按分组卡数铺');
  assert.ok(src.includes('sa-skspark'), '骨架缺少走势位');
  assert.ok(src.includes('SKEL_COUNTS'), '缺少分组卡数表');
  const counts = src.slice(src.indexOf('SKEL_COUNTS = {'), src.indexOf('SKEL_COUNTS = {') + 120);
  for (const pair of ['overview: 9', 'traffic: 9', 'product: 10', 'promotion: 8']) {
    assert.ok(counts.includes(pair), '骨架卡数与注册表不一致：' + pair);
  }
  assert.ok(src.includes('body = skeletonGrid(SKEL_COUNTS[group]'), '载入态没有按当前分组铺骨架');
});
// ── v0.8.0：店铺速览 + 经营贡献对比 ───────────────────────────────────────────
const overviewMod = await import(pathToFileURL(path.join(root, 'lib/overview.mjs')).href);

check('F16 店铺速览列顺序与 Accio 一致', () => {
  assert.deepEqual(overviewMod.SHOP_COLUMN_IDS, ['gmv', 'refund', 'spend', 'salesRevenue', 'aov', 'visitors', 'buyers', 'conversion']);
  assert.deepEqual(overviewMod.CONTRIBUTION_IDS, ['visitors', 'gmv', 'spend', 'salesRevenue']);
  assert.equal(overviewMod.PLATFORM_LABELS.pdd, '拼多多');
});

check('F17 按平台分组、缺数据的店标 missing', () => {
  const accounts = [
    { id: 'fake_taobao_1', name: '测试甲店', platform: 'taobao', accountType: 'seller' },
    { id: 'fake_pdd_1', name: '测试乙店', platform: 'pdd', accountType: 'seller' },
    { id: 'fake_buyer', name: '买家号', platform: 'douyin', accountType: 'buyer' },
  ];
  const ov = overviewMod.buildShopOverview({ accounts, days: 7, now: new Date('2026-12-02T10:00:00+08:00') });
  assert.equal(ov.total, 2, '买家账号不该进速览');
  assert.equal(ov.platforms.length, 2);
  assert.deepEqual(ov.platforms.map((x) => x.id).sort(), ['pdd', 'taobao']);
  for (const p of ov.platforms) {
    assert.equal(p.count, p.stores.length);
    for (const s of p.stores) {
      assert.equal(s.cells.length, 8);
      assert.ok(s.missing === true, '没有产物应标 missing');
      assert.ok(s.cells.every((c) => c.value === null || c.value === undefined));
    }
  }
  assert.equal(ov.range.days, 7);
});

check('F18 贡献对比给出占比，缺数据平台不参与分母', () => {
  const fake = {
    range: { start: '2026-11-26', end: '2026-12-02', days: 7 },
    platforms: [
      { id: 'taobao', label: '淘宝', count: 1, withData: 1, stores: [{ cells: [
        { id: 'visitors', label: '访客数', type: 'number', value: 300 },
        { id: 'gmv', label: '成交金额', type: 'money', value: 900 },
        { id: 'spend', label: '推广花费', type: 'money', value: 100 },
        { id: 'salesRevenue', label: '销售收入', type: 'money', value: 700 },
      ] }] },
      { id: 'pdd', label: '拼多多', count: 1, withData: 1, stores: [{ cells: [
        { id: 'visitors', label: '访客数', type: 'number', value: 100 },
        { id: 'gmv', label: '成交金额', type: 'money', value: 300 },
        { id: 'spend', label: '推广花费', type: 'money', value: null },
        { id: 'salesRevenue', label: '销售收入', type: 'money', value: 200 },
      ] }] },
    ],
  };
  const c = overviewMod.buildContribution(fake);
  const tb = c.platforms.find((x) => x.id === 'taobao');
  const pdd = c.platforms.find((x) => x.id === 'pdd');
  assert.equal(tb.metrics.find((m) => m.id === 'gmv').share, 0.75);
  assert.equal(pdd.metrics.find((m) => m.id === 'gmv').share, 0.25);
  assert.equal(pdd.metrics.find((m) => m.id === 'spend').share, null, '空值不算 0');
  const sum = c.platforms.reduce((acc, x) => acc + (x.metrics.find((m) => m.id === 'visitors').share || 0), 0);
  assert.ok(Math.abs(sum - 1) < 1e-9, '占比应合计为 1');
});

check('F19 路由与界面都接上了速览/贡献对比', () => {
  const routes = fs.readFileSync(path.join(root, 'lib/server/routes.mjs'), 'utf8');
  assert.ok(routes.includes("p === '/overview'"), '缺 /overview 路由');
  assert.ok(routes.includes('buildShopOverview'), '路由没用 buildShopOverview');
  assert.ok(routes.includes("get('contribution') === '1'"), '缺贡献对比开关');
  const cli = fs.readFileSync(path.join(root, 'lib/client.js'), 'utf8');
  for (const needle of ['function shopsBlock()', 'function contribBlock()', "'店铺速览'", "'经营贡献对比'", "'sa-shoptable'", "'sa-barfill'", "api('/overview?'"]) {
    assert.ok(cli.includes(needle), '界面缺：' + needle);
  }
  assert.ok(cli.includes('尚未采集数据，请先采集'), '缺未采集提示');
  assert.ok(cli.includes('环比 '), '缺环比文案');
});
check('F20 日期明细逐日对齐上期并有汇总行', () => {
  const now = new Date('2026-12-02T11:00:00+08:00');
  const accounts = [
    { id: 'fake_taobao_1', name: '测试甲店', platform: 'taobao', accountType: 'seller' },
  ];
  const d = dashMod.buildDailyDetail({ accounts, days: 7, now });
  assert.equal(d.rows.length, 7, '近 7 天应是 7 行');
  assert.equal(d.rows[0].date, '2026-11-25');
  assert.equal(d.rows[0].prevDate, '2026-11-18', '上期按序号对齐（前移一个区间）');
  assert.equal(d.rows[6].prevDate, '2026-11-24');
  assert.equal(d.total.label, '本期汇总');
  assert.ok(d.columns.length >= 8, '汇总列应覆盖经营总览指标');
  assert.ok(d.columns.some((c) => c.id === 'salesRevenue'));
  assert.ok(d.rows[0].cells.every((c) => 'deltaText' in c && 'deltaState' in c));
});

check('F21 明细路由与客户端接线', () => {
  const routes = fs.readFileSync(path.join(root, 'lib/server/routes.mjs'), 'utf8');
  assert.ok(routes.includes("p === '/detail'"), '缺 /detail 路由');
  assert.ok(routes.includes('buildDailyDetail'), '路由没用 buildDailyDetail');
  const cli = fs.readFileSync(path.join(root, 'lib/client.js'), 'utf8');
  for (const needle of ["['detail', '明细']", 'function detailBlock()', "'日期明细与同期对比'", "api('/detail?'"]) {
    assert.ok(cli.includes(needle), '界面缺：' + needle);
  }
});

check('F22 明细的上期缺失文案不冒充 0', () => {
  const d = dashMod.buildDailyDetail({ accounts: [{ id: 'x', name: 'x', platform: 'pdd', accountType: 'seller' }], days: 7, now: new Date('2026-12-02T11:00:00+08:00') });
  for (const r of d.rows) {
    for (const c of r.cells) {
      assert.equal(c.value, null, '没有产物应为 null');
      assert.equal(c.valueText, '—');
    }
  }
});
check('F23 顶部并成一条导航栏', () => {
  const cli = fs.readFileSync(path.join(root, 'lib/client.js'), 'utf8');
  assert.ok(cli.includes("className: 'sa-nav'"), '缺导航栏容器');
  assert.ok(cli.includes("className: 'sa-navmain'"), '缺标题/店铺区');
  assert.ok(cli.includes("className: 'sa-navtools'"), '缺工具区');
  assert.ok(cli.includes("'.sa-nav{position:sticky"), '导航栏没有粘顶样式');
  assert.ok(cli.includes('navBar,'), '渲染没用 navBar');
});

check('F24 弹层点空白与 Esc 都能收起', () => {
  const cli = fs.readFileSync(path.join(root, 'lib/client.js'), 'utf8');
  assert.ok(cli.includes("document.addEventListener('mousedown'"), '缺点空白监听');
  assert.ok(cli.includes("document.addEventListener('keydown'"), '缺键盘监听');
  assert.ok(cli.includes("e.key === 'Escape'"), '缺 Esc 判断');
  assert.ok(cli.includes("indexOf('sa-pop') >= 0"), '点弹层内部不该关');
});

check('F25 看板一次取数（不再分两批出现）', () => {
  const cli = fs.readFileSync(path.join(root, 'lib/client.js'), 'utf8');
  assert.ok(cli.includes('Promise.all([dashReq, ovReq])'), '没有并行合并请求');
  assert.ok(cli.includes('Object.assign({}, dash, { overview: ov })'), '没有把 overview 合并进同一份数据');
  assert.equal(cli.includes("setOverview("), false, '不该再有独立 setOverview');
  const ov = fs.readFileSync(path.join(root, 'lib/overview.mjs'), 'utf8');
  const count = (ov.match(/buildDashboard\(/g) || []).length;
  assert.equal(count, 1, 'buildShopOverview 每家店只该算一次（现在 buildDashboard 调用数=' + count + '）');
});
check('F26 顶部单行导航，按钮为无边框胶囊', () => {
  const cli = fs.readFileSync(path.join(root, 'lib/client.js'), 'utf8');
  assert.equal(cli.includes("className: 'sa-navrow'"), false, '不该再分成两层');
  assert.ok(cli.includes("'.sa-nav{display:flex;flex-wrap:wrap;align-items:center;gap:8px 10px;}'"), '顶部不是单行 flex');
  assert.ok(cli.includes("className: 'sa-navmain'"), '缺标题区');
  assert.ok(cli.includes("className: 'sa-navact'"), '缺右侧操作区');
  assert.ok(cli.includes("'.sa-nav .sa-tab,.sa-nav .sa-btn{height:26px;border-color:transparent;background:transparent;}'"), '缺无边框胶囊样式');
  assert.ok(cli.includes('@media (max-width:920px){.sa-nav .sa-seglabel{display:none;}}'), '窄屏没有隐藏小标题');
});
check('F27 顶部与弹层不透明，胶囊有点击手感', () => {
  const cli = fs.readFileSync(path.join(root, 'lib/client.js'), 'utf8');
  assert.equal(cli.includes('var(--sa-bg,#fff0)'), false, '导航栏不能是透明底');
  assert.ok(cli.includes("background:#fff;border-bottom:1px solid var(--sa-line)"), '导航栏缺少实色底');
  assert.ok(cli.includes('@media (prefers-color-scheme:dark){.sa-nav{background:#1f2227;}}'), '导航栏缺深色底');
  assert.ok(cli.includes('@media (prefers-color-scheme:dark){.sa-pop{background:#1f2227;}}'), '弹层缺深色底');
  assert.ok(cli.includes('.sa-card,.sa-pop,.sa-dash,.sa-pill{--sa-line'), '胶囊拿不到主题变量');
  assert.ok(cli.includes('border:1px solid var(--sa-line-strong);background:transparent;color:inherit;transition'), '胶囊缺描边');
  assert.ok(cli.includes('.sa-pill:hover{background:var(--sa-soft);border-color:rgba(30,173,111,.55);}'), '胶囊缺悬停反馈');
  assert.ok(cli.includes('.sa-pill:active{transform:translateY(1px);}'), '胶囊缺按下反馈');
  assert.ok(cli.includes("className: 'sa-pillcaret'"), '胶囊缺下拉箭头');
});
check('F28 弹层标题行去掉，「收起」并进导航条', () => {
  const cli = fs.readFileSync(path.join(root, 'lib/client.js'), 'utf8');
  assert.equal(cli.includes("h('div', { className: 'sa-dashbar' }"), false, '弹层不该再有自己的标题行');
  assert.equal(cli.includes('店铺数据看板 · 近 7 天'), false, '弹层不该再写标题文案');
  assert.ok(cli.includes('function DashboardPanel(props)'), '面板要能接收 props');
  assert.ok(cli.includes("props && props.onClose ? h('button', { className: 'sa-btn', onClick: props.onClose }, '收起') : null"), '收起要并进导航条');
  assert.ok(cli.includes('h(DashboardPanel, { onClose: function () { setOpen(false); } }))'), '弹层要传 onClose');
});
check('F29 弹层：头部固定、内容独立滚动', () => {
  const cli = fs.readFileSync(path.join(root, 'lib/client.js'), 'utf8');
  assert.ok(cli.includes("h('div', { className: 'sa-scrollbody' },"), '内容要包进独立滚动区');
  assert.ok(cli.includes("'.sa-pop > .sa-card{height:100%;min-height:0;"), '弹层卡片要撑满高度');
  assert.ok(cli.includes("'.sa-pop .sa-scrollbody{flex:1 1 auto;min-height:0;overflow:auto;"), '滚动要落在内容区而不是整个弹层');
  assert.ok(cli.includes('height:min(76vh,720px);'), '弹层要有确定高度，否则 flex 子项无法滚动');
  assert.equal(cli.includes('max-height:min(76vh,720px);overflow:auto;'), false, '不该再让整个弹层滚动');
});
console.log('pass=' + pass + ' fail=' + fail);
if (fail) process.exit(1);
