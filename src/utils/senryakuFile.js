/**
 * 戦略ファイル（共通JSON）の共通部品 v1.0
 *
 * 財務コンパス・戦略コンパス・戦略決定ナビの3ツールで同じものをコピーして使う。
 * 仕様：経営戦略一連の流れまとめ/戦略ファイル仕様/戦略ファイル仕様書_v1.0.md
 *
 * 依存なし・副作用なし（ダウンロードやファイル選択は各ツール側で行う）。
 * 直すときは3ツールのコピーを同じ内容にそろえること。
 */

export const SENRYAKU_FORMAT = 'frs-senryaku-file';
export const SENRYAKU_SCHEMA_VERSION = '1.0';
export const SENRYAKU_SECTION_VERSION = '1.0';
export const SENRYAKU_HISTORY_MAX = 100;

/** ツールID → 自分が書く欄 */
export const SENRYAKU_SECTION_OF = {
  'finance-compass': 'finance',
  'senryaku-compass': 'compass',
  'senryaku-kettei-navi': 'navi',
};

/** 欄 → 画面に出す名前 */
export const SENRYAKU_SECTION_LABEL = {
  finance: '財務コンパス',
  compass: '戦略コンパス',
  navi: '戦略決定ナビ',
};

const SECTIONS = ['finance', 'compass', 'navi'];

/** 戦略ファイルかどうか（拡張子ではなく format で判定） */
export function isSenryakuFile(obj) {
  return !!obj && typeof obj === 'object' && !Array.isArray(obj) && obj.format === SENRYAKU_FORMAT;
}

function major(v) {
  const m = /^(\d+)\./.exec(String(v || ''));
  return m ? Number(m[1]) : NaN;
}

/**
 * 版の確認。
 * readable：読んでよいか ／ writable：自分の欄を書き出してよいか ／ message：利用者に見せる文（問題なければ空）
 */
export function checkSenryakuVersion(obj) {
  if (!isSenryakuFile(obj)) {
    return { readable: false, writable: false, message: '戦略ファイルではありません。' };
  }
  const fileMajor = major(obj.schemaVersion);
  const myMajor = major(SENRYAKU_SCHEMA_VERSION);
  if (!Number.isFinite(fileMajor)) {
    return { readable: false, writable: false, message: '戦略ファイルの版（schemaVersion）が読み取れません。' };
  }
  if (fileMajor > myMajor) {
    return {
      readable: true,
      writable: false,
      message: `新しい版（${obj.schemaVersion}）のツールで作られた戦略ファイルです。内容は表示できますが、このツールからは書き出せません。ツールを最新にしてください。`,
    };
  }
  return { readable: true, writable: true, message: '' };
}

/** ISO 8601・時差つきの現在時刻（例 2026-12-05T10:00:00+09:00） */
export function senryakuNow(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  const off = -date.getTimezoneOffset();
  const sign = off >= 0 ? '+' : '-';
  const a = Math.abs(off);
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}` +
    `${sign}${pad(Math.floor(a / 60))}:${pad(a % 60)}`
  );
}

function newId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

function clone(obj) {
  return obj == null ? obj : JSON.parse(JSON.stringify(obj));
}

/** 時刻の比較用（読めなければ NaN） */
function t(v) {
  const n = Date.parse(v);
  return Number.isFinite(n) ? n : NaN;
}

/**
 * 自分の欄を書き込んだ戦略ファイルを返す（元のオブジェクトは変えない）。
 *
 * @param {object|null} base      読み込んで保持していた戦略ファイル。なければ null（新規作成）
 * @param {object} p
 * @param {string} p.tool         ツールID（'finance-compass' など）
 * @param {string} p.toolVersion  ツールの版
 * @param {object} p.handoff      次の工程に渡す要約
 * @param {object} [p.data]       自分の保存データ（単独JSONと同じ中身）
 * @param {object} [p.company]    {name, marketType, businessDescription, industry}。空欄の項目だけ埋める
 * @param {string} [p.note]       更新記録に残す一言
 * @param {string} [p.now]        テスト用の現在時刻
 */
export function writeSenryakuSection(base, p) {
  const section = SENRYAKU_SECTION_OF[p.tool];
  if (!section) throw new Error(`未知のツールIDです：${p.tool}`);
  const now = p.now || senryakuNow();
  const isNew = !isSenryakuFile(base);
  if (!isNew) {
    const v = checkSenryakuVersion(base);
    if (!v.writable) throw new Error(v.message);
  }

  // 知らない項目も含めて丸ごと引き継ぐ（持ち回りのルール）
  const file = isNew
    ? {
        format: SENRYAKU_FORMAT,
        schemaVersion: SENRYAKU_SCHEMA_VERSION,
        fileId: newId(),
        revision: 0,
        createdAt: now,
        updatedAt: now,
        updatedBy: null,
        company: { name: '' },
        finance: null,
        compass: null,
        navi: null,
        history: [],
      }
    : clone(base);

  // 参照した前の工程の時刻（自分以外で、存在する欄）
  const basedOn = {};
  SECTIONS.forEach((s) => {
    if (s !== section && file[s] && file[s].updatedAt) basedOn[s] = file[s].updatedAt;
  });

  const sec = {
    schemaVersion: SENRYAKU_SECTION_VERSION,
    updatedAt: now,
    tool: { tool: p.tool, version: String(p.toolVersion || '') },
    basedOn,
    handoff: p.handoff || {},
  };
  if (p.data !== undefined) sec.data = p.data;
  file[section] = sec;

  // 会社情報：空欄だけ埋める
  file.company = file.company && typeof file.company === 'object' ? file.company : { name: '' };
  if (typeof file.company.name !== 'string') file.company.name = '';
  const c = p.company || {};
  ['name', 'marketType', 'businessDescription', 'industry'].forEach((k) => {
    const v = typeof c[k] === 'string' ? c[k].trim() : '';
    if (v && !(typeof file.company[k] === 'string' && file.company[k].trim())) file.company[k] = v;
  });

  file.revision = (Number(file.revision) || 0) + 1;
  file.updatedAt = now;
  file.updatedBy = { tool: p.tool, version: String(p.toolVersion || '') };
  const hist = Array.isArray(file.history) ? file.history : [];
  const entry = { at: now, tool: p.tool, action: isNew ? 'create' : 'update' };
  if (p.note) entry.note = p.note;
  hist.push(entry);
  file.history = hist.slice(-SENRYAKU_HISTORY_MAX);
  return file;
}

/**
 * 前の工程（他の欄）が、自分の欄を作ったときより新しくなっていないか。
 * 自分の欄がまだなければ、他の欄はすべて「未取込」として返す。
 * @returns {{section:string,label:string,updatedAt:string}[]}
 */
export function senryakuStaleSections(file, tool) {
  const section = SENRYAKU_SECTION_OF[tool];
  if (!isSenryakuFile(file) || !section) return [];
  const own = file[section];
  const basedOn = (own && own.basedOn) || {};
  const out = [];
  SECTIONS.forEach((s) => {
    if (s === section || !file[s] || !file[s].updatedAt) return;
    const seen = basedOn[s];
    if (!own || !seen || t(file[s].updatedAt) > t(seen)) {
      out.push({ section: s, label: SENRYAKU_SECTION_LABEL[s], updatedAt: file[s].updatedAt });
    }
  });
  return out;
}

/** 会社名の食い違い（どちらかが空なら食い違いとしない） */
export function senryakuCompanyConflict(file, localName) {
  const a = ((file && file.company && file.company.name) || '').trim();
  const b = (localName || '').trim();
  return !!a && !!b && a !== b;
}

/** 他の欄の handoff を安全に取り出す（版が読めないときは null） */
export function senryakuHandoff(file, section) {
  if (!isSenryakuFile(file)) return null;
  const s = file[section];
  if (!s || typeof s !== 'object' || !s.handoff || typeof s.handoff !== 'object') return null;
  if (major(s.schemaVersion) > major(SENRYAKU_SECTION_VERSION)) return null;
  return s.handoff;
}

/** 保存用のファイル名：{会社名}_戦略ファイル_{YYYYMMDD}.json */
export function senryakuFileName(companyName, date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  const ymd = `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}`;
  const name = String(companyName || '').replace(/[\\/:*?"<>|\s]/g, '').trim();
  return name ? `${name}_戦略ファイル_${ymd}.json` : `戦略ファイル_${ymd}.json`;
}

/** 文字列化（インデント2） */
export function stringifySenryakuFile(file) {
  return JSON.stringify(file, null, 2);
}

/** 保存時に出す注意 */
export const SENRYAKU_SAVE_NOTICE =
  '戦略ファイルには、決算の数字や戦略の内容が入ります。社外に送るときは取り扱いにご注意ください。';

/** 日付の短い表示（12/5 13:30） */
export function senryakuShortTime(iso) {
  const d = new Date(iso);
  if (!Number.isFinite(d.getTime())) return String(iso || '');
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getMonth() + 1}/${d.getDate()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
