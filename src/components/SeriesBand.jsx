/**
 * 3ツール共通の道案内帯（財務コンパス／戦略コンパス／戦略決定ナビ）
 * 3アプリで同じ見た目・同じ文言にそろえている。変更するときは3アプリとも直すこと。
 */
const STEPS = [
  { n: '①', tool: '財務コンパス', verb: '数字をつかむ', url: 'https://finance-compass-frs.netlify.app/', key: 'finance' },
  { n: '②', tool: '戦略コンパス', verb: '戦略候補を出す', url: 'https://senryaku-compass.netlify.app/', key: 'compass' },
  { n: '③', tool: '戦略決定ナビ', verb: '決める', url: 'https://senryaku-kettei-navi.netlify.app/', key: 'navi' },
  { n: '④', tool: '財務コンパス', verb: '数字で確かめる', url: 'https://finance-compass-frs.netlify.app/', key: 'finance-again' },
];
const PORTAL_URL = 'https://senryaku-portal.netlify.app/';

const wrap = {
  background: '#0f2a4a', color: '#cbd5e1', fontSize: 12, lineHeight: 1.4,
  padding: '6px 16px', display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap',
};
const portal = { color: '#e2e8f0', fontWeight: 700, textDecoration: 'none', marginRight: 6, whiteSpace: 'nowrap' };
const stepBase = { padding: '2px 8px', borderRadius: 999, textDecoration: 'none', whiteSpace: 'nowrap' };
const stepLink = { ...stepBase, color: '#cbd5e1' };
const stepCurrent = { ...stepBase, background: '#ffffff', color: '#0f2a4a', fontWeight: 700 };
const arrow = { color: '#64748b' };

export default function SeriesBand({ current }) {
  return (
    <nav style={wrap} aria-label="経営戦略ツールの流れ">
      <a href={PORTAL_URL} target="_blank" rel="noopener noreferrer" style={portal}>経営戦略ツール</a>
      {STEPS.map((s, i) => (
        <span key={s.key} style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
          {i > 0 && <span style={arrow}>→</span>}
          {s.key === current ? (
            <span style={stepCurrent} aria-current="step">{s.n} {s.tool}（{s.verb}）</span>
          ) : (
            <a href={s.url} target="_blank" rel="noopener noreferrer" style={stepLink}>{s.n} {s.tool}（{s.verb}）</a>
          )}
        </span>
      ))}
    </nav>
  );
}
