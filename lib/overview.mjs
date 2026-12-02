/**
 * 店铺速览（对齐 Accio「店铺速览」那一块）。
 *
 * 用途：一张表看所有店铺在同一个区间里的八个核心指标，每格给出「本期 / 上期 / 环比」，
 * 没采过的店铺标「尚未采集数据」，而不是显示 0 —— 0 和「没数据」在看板上是两件事。
 *
 * 纯函数 + 复用 dashboard.mjs 的 buildDashboard：一家店一次，返回该店的经营总览卡片。
 */
import { buildDashboard, resolveRange, shiftRange } from './dashboard.mjs';

export const PLATFORM_LABELS = {
  taobao: '淘宝',
  tmall: '天猫',
  pinduoduo: '拼多多',
  pdd: '拼多多',
  douyin: '抖音',
  jd: '京东',
  ali1688: '1688',
};

/** 店铺速览的表头顺序（与 Accio 一致：金额 → 花费 → 派生 → 人数 → 转化）。 */
export const SHOP_COLUMN_IDS = ['gmv', 'refund', 'spend', 'salesRevenue', 'aov', 'visitors', 'buyers', 'conversion'];

function platformLabelOf(id) {
  return PLATFORM_LABELS[String(id || '')] || String(id || '其他');
}

/** 一家店一行：cards 直接取经营总览，missing = 这个区间一点数据都没有。 */
function rowOf(account, opts) {
  const dash = buildDashboard({ ...opts, accounts: [account], store: account.id, group: 'overview', mode: 'combined' });
  const cards = (dash.groups && dash.groups[0] && dash.groups[0].cards) || dash.cards || [];
  const byId = new Map(cards.map((c) => [c.id, c]));
  const cells = SHOP_COLUMN_IDS.map((id) => {
    const c = byId.get(id) || { id, type: 'number', value: null };
    return {
      id,
      label: c.label || id,
      type: c.type || 'number',
      value: c.value === undefined ? null : c.value,
      prev: c.prev === undefined ? null : c.prev,
      valueText: c.valueText === undefined ? '—' : c.valueText,
      deltaText: c.deltaText || '',
      deltaState: c.deltaState || 'missing',
      bad: Boolean(c.bad),
      hint: c.hint || '',
    };
  });
  const missing = !cards.some((c) => c.value !== null && c.value !== undefined);
  return {
    id: String(account.id || ''),
    name: String(account.name || ''),
    platform: String(account.platform || ''),
    platformLabel: platformLabelOf(account.platform),
    accountType: String(account.accountType || 'seller'),
    missing,
    cells,
    coverage: dash.coverage === undefined ? 0 : dash.coverage,
    notes: dash.notes || [],
  };
}

/**
 * `opts` 与 buildDashboard 相同（range/days/from/to/now），额外支持 `store`。
 * 返回按平台分组的店铺行；平台内部按名字排序，平台之间按「有数据的店多」在前。
 */
export function buildShopOverview(opts = {}) {
  const accounts = (Array.isArray(opts.accounts) ? opts.accounts : []).filter((a) => a && a.platform && a.accountType !== 'buyer');
  const store = String(opts.store || 'all');
  const picked = store && store !== 'all' ? accounts.filter((a) => a.id === store) : accounts;
  const now = opts.now instanceof Date ? opts.now : new Date();
  const span = resolveRange({ ...opts, now });
  const daysBetween = (a, b) => Math.max(1, Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000) + 1);
  const range = { start: span.start, end: span.end, days: daysBetween(span.start, span.end), label: span.start + ' — ' + span.end };
  const prevSpan = shiftRange(span.start, span.end);
  const prevRange = { start: prevSpan.start, end: prevSpan.end, days: daysBetween(prevSpan.start, prevSpan.end), label: prevSpan.start + ' — ' + prevSpan.end };
  const rows = picked.map((a) => rowOf(a, opts));
  const platforms = [];
  for (const row of rows) {
    let p = platforms.find((x) => x.id === row.platform);
    if (!p) {
      p = { id: row.platform, label: row.platformLabel, stores: [] };
      platforms.push(p);
    }
    p.stores.push(row);
  }
  for (const p of platforms) {
    p.stores.sort((a, b) => String(a.name).localeCompare(String(b.name), 'zh-Hans-CN'));
    p.count = p.stores.length;
    p.withData = p.stores.filter((s) => !s.missing).length;
  }
  platforms.sort((a, b) => (b.withData - a.withData) || String(a.label).localeCompare(String(b.label), 'zh-Hans-CN'));

  return {
    ok: true,
    range: range,
    prevRange: prevRange,
    platforms,
    total: rows.length,
    withData: rows.filter((r) => !r.missing).length,
    columns: SHOP_COLUMN_IDS.slice(),
  };
}

/**
 * 经营贡献对比：按平台把四个指标加总，给出「占全部的比例」。
 * 数据不全的平台照实给数，并带 `partial` 标记（对齐 Accio 的「数据不完整」口径）。
 */
export const CONTRIBUTION_IDS = ['visitors', 'gmv', 'spend', 'salesRevenue'];

export function buildContribution(overview) {
  const platforms = (overview && overview.platforms) || [];
  const out = [];
  for (const p of platforms) {
    const sums = new Map();
    for (const s of p.stores || []) {
      for (const cell of s.cells || []) {
        if (!CONTRIBUTION_IDS.includes(cell.id)) continue;
        if (cell.value === null || cell.value === undefined) continue;
        sums.set(cell.id, (sums.get(cell.id) || 0) + Number(cell.value));
      }
    }
    out.push({
      id: p.id,
      label: p.label,
      count: p.count,
      withData: p.withData,
      partial: p.withData !== p.count,
      metrics: CONTRIBUTION_IDS.map((id) => {
        const sample = ((p.stores || [])[0] || {}).cells || [];
        const meta = sample.find((c) => c.id === id) || { id, label: id, type: 'number' };
        return { id, label: meta.label, type: meta.type, value: sums.has(id) ? sums.get(id) : null };
      }),
    });
  }
  const totals = new Map();
  for (const p of out) {
    for (const m of p.metrics) {
      if (m.value === null) continue;
      totals.set(m.id, (totals.get(m.id) || 0) + m.value);
    }
  }
  for (const p of out) {
    for (const m of p.metrics) {
      const total = totals.get(m.id) || 0;
      m.total = total || null;
      m.share = total > 0 && m.value !== null ? m.value / total : null;
    }
  }
  return { ok: true, range: overview && overview.range, platforms: out };
}
