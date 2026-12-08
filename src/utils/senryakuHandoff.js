/**
 * 戦略ファイル（3ツール共通JSON）の compass 欄を組み立てる／戦略ファイルからプロジェクトを作る。
 * 仕様：経営戦略一連の流れまとめ/戦略ファイル仕様/戦略ファイル仕様書_v1.0.md §4-2
 */
import { createInitialProject } from '../data/defaultData';

export const COMPASS_APP_VERSION = '2026.12.05';

const str = (v) => (typeof v === 'string' ? v.trim() : '');

/** SWOTの強み：SWOT欄が空ならTop強みの名前を使う（StepSwot.jsx の effectiveStrengths と同じ考え方） */
function effectiveStrengths(project) {
  const swot = project.swot || {};
  const list = Array.isArray(swot.strengths) ? swot.strengths : [];
  if (list.length > 0) return list;
  return (project.step0?.top5 || []).map((t) => t.name);
}

function numbered(prefix, list, fromFinance = {}) {
  return (list || [])
    .map(str)
    .filter(Boolean)
    .map((text, i) => {
      const ref = Object.prototype.hasOwnProperty.call(fromFinance, text) ? fromFinance[text] : null;
      return ref
        ? { id: `${prefix}${i + 1}`, text, source: 'finance', financeRef: String(ref) }
        : { id: `${prefix}${i + 1}`, text, source: 'self' };
    });
}

/** compass 欄の handoff（次の工程に渡す要約） */
export function buildCompassHandoff(project) {
  const settings = project.settings || {};
  const cats = project.step0?.categories || [];
  const itemById = {};
  cats.forEach((c) => (c.items || []).forEach((it) => { itemById[it.id] = { ...it, categoryName: c.categoryName }; }));

  const strengths = (project.step0?.top5 || [])
    .filter((t) => str(t.name))
    .map((t) => ({
      id: String(t.id || ''),
      name: str(t.name),
      category: str(t.categoryName) || str(itemById[t.id]?.categoryName),
      detail: str(itemById[t.id]?.strength),
      reason: str(t.reason),
    }));

  const cands = project.step2?.candidates || [];
  const tg = project.step2?.targets || {};
  const pick = (label) =>
    cands
      .filter((c) => tg[c.id]?.label === label && str(c.name))
      .map((c) => ({ id: String(c.id), name: str(c.name), reason: str(tg[c.id]?.reason) }));

  // ポジショニングを「作成しない」にした場合はKBFも渡さない
  const kbf = (project.step3?.skipped ? [] : (project.step3?.kbf || []))
    .filter((k) => str(k.name))
    .map((k) => ({ name: str(k.name), importance: ['high', 'medium', 'low'].includes(k.importance) ? k.importance : 'medium' }));

  const swot = project.swot || {};
  const lv = ['高', '中', '低'];
  const strategyOptions = (swot.strategyOptions || [])
    .filter((o) => str(o.text))
    .map((o) => ({
      id: String(o.id),
      type: ['so', 'st', 'wo', 'wt'].includes(o.type) ? o.type : '',
      text: str(o.text),
      basis: [], // どのSWOT項目から出たか（課題P-05の実装後に埋める）
      provisionalEval: {
        effect: lv.includes(o.effect) ? o.effect : '',
        feasibility: lv.includes(o.feasibility) ? o.feasibility : '',
      },
    }));

  return {
    marketType: settings.marketType === 'btoc' ? 'btoc' : settings.marketType === 'btob' ? 'btob' : '',
    businessDescription: str(settings.businessDescription),
    strengths,
    targets: { main: pick('main'), sub: pick('sub') },
    kbf,
    swot: {
      strengths: numbered('S', effectiveStrengths(project), swot.fromFinance || {}),
      weaknesses: numbered('W', swot.weaknesses, swot.fromFinance || {}),
      opportunities: numbered('O', swot.opportunities),
      threats: numbered('T', swot.threats),
    },
    strategyOptions,
  };
}

/** 戦略ファイルの会社情報 */
export function compassCompanyInfo(project) {
  const s = project.settings || {};
  return {
    name: str(s.companyName),
    marketType: s.marketType === 'btoc' ? 'btoc' : s.marketType === 'btob' ? 'btob' : '',
    businessDescription: str(s.businessDescription),
  };
}

/** 戦略コンパスの記録がない戦略ファイルから、新しいプロジェクトを作る（会社情報だけ入れる） */
export function projectFromSenryakuCompany(file) {
  const p = createInitialProject();
  const c = (file && file.company) || {};
  p.settings.companyName = str(c.name);
  p.settings.projectName = str(c.name) ? `${str(c.name)}の戦略づくり` : '';
  if (c.marketType === 'btob' || c.marketType === 'btoc') p.settings.marketType = c.marketType;
  p.settings.businessDescription = str(c.businessDescription);
  return p;
}
