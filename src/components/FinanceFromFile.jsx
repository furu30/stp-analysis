/**
 * 戦略ファイルに入っている「財務コンパスの財務サマリー」を戦略コンパスの画面で使う部品。
 * 仕様：経営戦略一連の流れまとめ/戦略ファイル仕様/戦略ファイル仕様書_v1.0.md §6-1
 *
 * 候補を出すだけで、SWOTに入れるかどうかは利用者が選ぶ。
 */

const STATUS_STYLE = {
  weak: 'bg-red-50 text-red-700 border-red-300',
  ok: 'bg-gray-50 text-gray-600 border-gray-200',
  strong: 'bg-blue-50 text-blue-700 border-blue-300',
  unknown: 'bg-gray-50 text-gray-400 border-gray-200',
};
const STATUS_LABEL = { weak: '弱い', ok: '普通', strong: '強い', unknown: '判定できず' };

/** 財務の出所タグ */
export function FinanceTag({ className = '' }) {
  return (
    <span className={`text-[9px] px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 font-bold shrink-0 ${className}`} title="財務コンパス（決算の数字）から採用した項目">
      財務
    </span>
  );
}

/** SWOT入力画面：財務から見た強み・弱みの候補 */
export function FinanceSwotCandidates({ handoff, adoptedTexts, onAdopt, updatedAt }) {
  const s = handoff?.swotCandidates?.strengths || [];
  const w = handoff?.swotCandidates?.weaknesses || [];
  if (!s.length && !w.length) return null;
  const base = handoff.basePeriodLabel;
  const bench = handoff.benchmark?.sourceLabel;
  const chip = (c, key, tone) => {
    const done = adoptedTexts.has(c.text);
    return (
      <button
        key={c.id}
        onClick={() => !done && onAdopt(key, c)}
        disabled={done}
        title={done ? 'SWOTに追加済み' : 'クリックでSWOTに追加'}
        className={`text-[11px] text-left px-2 py-1 rounded-lg border transition-colors ${done
          ? 'bg-gray-50 text-gray-400 border-gray-200 cursor-default'
          : tone === 'blue'
            ? 'bg-white text-blue-700 border-blue-300 hover:bg-blue-50 cursor-pointer'
            : 'bg-white text-red-700 border-red-300 hover:bg-red-50 cursor-pointer'}`}
      >
        {done ? '✓ ' : '+ '}{c.text}
      </button>
    );
  };
  return (
    <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 rounded-lg">
      <p className="text-xs font-bold text-emerald-800 mb-1">
        💴 財務コンパス（決算の数字）から見た強み・弱みの候補
        <span className="font-normal text-emerald-700">（クリックで追加。採用するかはご判断ください）</span>
      </p>
      <p className="text-[10px] text-emerald-700 mb-2">
        {base ? `${base}の決算から` : ''}{bench ? `・比較対象：${bench}` : '・業種比較なし（推移と水準から）'}{updatedAt ? `・${updatedAt} 保存分` : ''}
      </p>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <div className="text-[10px] font-bold text-blue-700 mb-1">強み（S）の候補</div>
          <div className="flex flex-col gap-1">{s.length ? s.map(c => chip(c, 'strengths', 'blue')) : <span className="text-[10px] text-gray-400">（なし）</span>}</div>
        </div>
        <div>
          <div className="text-[10px] font-bold text-red-700 mb-1">弱み（W）の候補</div>
          <div className="flex flex-col gap-1">{w.length ? w.map(c => chip(c, 'weaknesses', 'red')) : <span className="text-[10px] text-gray-400">（なし）</span>}</div>
        </div>
      </div>
    </div>
  );
}

/** クロスSWOT画面：利益改善の4方向（点検用） */
export function FinanceDirections({ handoff }) {
  const dirs = handoff?.directions || [];
  if (!dirs.length) return null;
  const weak = dirs.filter(d => d.status === 'weak');
  return (
    <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 rounded-xl">
      <p className="text-xs font-bold text-emerald-800 mb-2">💴 財務から見た利益改善の方向（財務コンパスより）</p>
      <div className="grid grid-cols-4 gap-2">
        {dirs.map(d => (
          <div key={d.key} className={`rounded-lg border px-2 py-1.5 ${STATUS_STYLE[d.status] || STATUS_STYLE.unknown}`}>
            <div className="text-[11px] font-bold">{d.label}</div>
            <div className="text-[10px]">{STATUS_LABEL[d.status] || ''}{d.reason ? `：${d.reason}` : ''}</div>
          </div>
        ))}
      </div>
      <p className="text-[10px] text-emerald-700 mt-2">
        {weak.length
          ? `「${weak.map(d => d.label.replace(/^[①-④]/, '')).join('」「')}」が弱い方向です。戦略オプションが売上を伸ばす案ばかりになっていないか、弱い方向に効く案が入っているかを確かめてください。`
          : '戦略オプションが一つの方向に偏っていないかを確かめてください。'}
      </p>
    </div>
  );
}

/** 6R評価：収益性・市場規模の参考値 */
export function FinanceReferenceLine({ handoff }) {
  const p = handoff?.periods?.find(x => x.label === handoff.basePeriodLabel) || handoff?.periods?.at?.(-1);
  if (!p) return null;
  const fmt = (v, d = 1) => (typeof v === 'number' ? v.toLocaleString('ja-JP', { maximumFractionDigits: d, minimumFractionDigits: d }) : '—');
  return (
    <div className="mb-3 px-3 py-2 bg-emerald-50 border border-emerald-200 rounded-lg text-[11px] text-emerald-800">
      💴 参考（財務コンパス・{p.label}）：売上高 {fmt(p.sales, 0)}千円／限界利益率 {fmt(p.marginalProfitRate)}%／経常利益 {fmt(p.ordinaryProfit, 0)}千円。
      「収益性」は、狙う顧客でこの限界利益率を保てるか（上げられるか）を目安に採点できます。
    </div>
  );
}
