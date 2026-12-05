import { createContext, useContext, useReducer, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createInitialProject, DEFAULT_TARGETING_AXES } from '../data/defaultData';
import {
  isSenryakuFile, checkSenryakuVersion, writeSenryakuSection, senryakuStaleSections,
  senryakuCompanyConflict, senryakuFileName, senryakuHandoff, stringifySenryakuFile, senryakuShortTime, SENRYAKU_SAVE_NOTICE,
} from '../utils/senryakuFile';
import { buildCompassHandoff, compassCompanyInfo, projectFromSenryakuCompany, COMPASS_APP_VERSION } from '../utils/senryakuHandoff';

const ProjectContext = createContext(null);
const STORAGE_KEY = 'stpAnalysisProject_v1';
const HISTORY_KEY = 'stpAnalysisProjects_v1'; // プロジェクト一覧
const MAX_UNDO = 30;
// 読み込んだ戦略ファイル（3ツール共通JSON）を丸ごと保持する。他ツールの欄をそのまま書き戻すため
const SENRYAKU_FILE_KEY = 'stpSenryakuFile_v1';

function loadSenryakuFileFromStorage() {
  try {
    const raw = localStorage.getItem(SENRYAKU_FILE_KEY);
    const d = raw ? JSON.parse(raw) : null;
    return isSenryakuFile(d) ? d : null;
  } catch { return null; }
}
function storeSenryakuFile(file) {
  try {
    if (file) localStorage.setItem(SENRYAKU_FILE_KEY, JSON.stringify(file));
    else localStorage.removeItem(SENRYAKU_FILE_KEY);
  } catch { /* 容量超過などは無視（ファイル側に保存済み） */ }
}

/** 読み込んだプロジェクトに作業内容があるか（空のプロジェクトを上書き確認の対象にしない） */
function hasWork(p) {
  if (!p) return false;
  return !!((p.settings?.companyName || '').trim() || (p.step0?.top5 || []).length || (p.swot?.strategyOptions || []).length || (p.step2?.candidates || []).length);
}

/** 古いデータ構造を最新に移行 */
function migrateProject(data) {
  // v1→v2: swotフィールドを追加
  if (!data.swot) {
    data.swot = {
      strengths: [], weaknesses: [], opportunities: [], threats: [],
      strategyOptions: [],
      skipped: false,
    };
  }
  // v4→v5: クロスSWOTを「4象限固定入力」から「戦略オプション方式」に移行
  // 旧 crossStrategies の記入内容は、視点タグ付きの戦略オプションとして引き継ぐ
  if (data.swot && !data.swot.strategyOptions) {
    const cs = data.swot.crossStrategies || {};
    data.swot.strategyOptions = ['so', 'st', 'wo', 'wt']
      .filter(k => (cs[k] || '').trim())
      .map((k, i) => ({ id: `opt_migrated_${i}`, type: k, text: cs[k], effect: '', feasibility: '' }));
    delete data.swot.crossStrategies;
  }
  // v2→v3: step3.kbfフィールドを追加
  if (data.step3 && !data.step3.kbf) {
    data.step3.kbf = [];
  }
  // v5→v6: 6R評価軸の軸名・説明文をマスタ定義（DEFAULT_TARGETING_AXES）に揃える
  // 軸名はユーザーが編集できるものではなく、保存時点のマスタがコピーされて固まっただけのもの。
  // 「競合の強さ」→「競合の少なさ／参入余地」への改称（課題P-03）を保存済みデータにも反映する。
  // weight はユーザーが設定するものなので必ず保持し、スコアには一切触れない（＝加重計は不変）。
  if (data.step2 && Array.isArray(data.step2.axes)) {
    data.step2.axes = data.step2.axes.map(axis => {
      const master = DEFAULT_TARGETING_AXES.find(m => m.id === axis.id);
      return master ? { ...axis, name: master.name, description: master.description } : axis;
    });
  }
  // v1→v2: customizationフィールドを追加
  if (!data.customization) {
    data.customization = { theme: 'light', brandColor: '#2563eb', logoUrl: '' };
  }
  return data;
}

/** localStorage から復元 */
function loadFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return migrateProject(JSON.parse(raw));
    }
  } catch { /* ignore */ }
  return null;
}

/** localStorage に保存。失敗時はエラー内容を返して呼び出し側で警告表示する */
function saveToStorage(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return { time: new Date().toLocaleTimeString('ja-JP'), error: null };
  } catch (e) {
    console.error('自動保存に失敗:', e);
    const isQuota = e && (e.name === 'QuotaExceededError' || e.code === 22);
    return {
      time: null,
      error: isQuota
        ? 'ブラウザの保存容量が上限に達しています。「💾 保存」でファイルに退避してください。'
        : '自動保存に失敗しました。「💾 保存」でファイルに退避してください。',
    };
  }
}

/** プロジェクト一覧の管理 */
function loadProjectList() {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

function saveProjectList(list) {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(list));
  } catch { /* ignore */ }
}

function projectReducer(state, action) {
  switch (action.type) {
    case 'SET_PROJECT':
      return { ...action.payload };
    case 'UPDATE_SETTINGS':
      return { ...state, settings: { ...state.settings, ...action.payload } };
    case 'UPDATE_STEP0':
      return { ...state, step0: { ...state.step0, ...action.payload } };
    case 'UPDATE_STEP1':
      return { ...state, step1: { ...state.step1, ...action.payload } };
    case 'UPDATE_STEP2':
      return { ...state, step2: { ...state.step2, ...action.payload } };
    case 'UPDATE_STEP3':
      return { ...state, step3: { ...state.step3, ...action.payload } };
    case 'UPDATE_SWOT':
      return { ...state, swot: { ...state.swot, ...action.payload } };
    case 'UPDATE_CUSTOMIZATION':
      return { ...state, customization: { ...state.customization, ...action.payload } };
    case 'RESET':
      return createInitialProject();
    default:
      return state;
  }
}

function initProject() {
  return loadFromStorage() || createInitialProject();
}

export function ProjectProvider({ children }) {
  const [project, dispatch] = useReducer(projectReducer, null, initProject);

  // Undo/Redo 履歴
  const undoStack = useRef([]);
  const redoStack = useRef([]);
  const isUndoRedo = useRef(false);
  const prevState = useRef(null);
  const [lastSaved, setLastSaved] = useState('');
  const [saveError, setSaveError] = useState('');
  const saveErrorRef = useRef('');

  // 自動保存: state変更のたびにlocalStorageに保存（300msデバウンス）
  const saveTimer = useRef(null);
  useEffect(() => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      const result = saveToStorage(project);
      if (result.time) setLastSaved(result.time);
      setSaveError(result.error || '');
      saveErrorRef.current = result.error || '';

      // プロジェクト一覧に登録済みなら、個別データと一覧メタデータも同期更新
      // （「一覧に保存」の押し忘れで編集が古い状態に戻る事故を防ぐ）
      if (!result.error && project._projectId) {
        try {
          localStorage.setItem(`stpProject_${project._projectId}`, JSON.stringify(project));
          const list = loadProjectList();
          const idx = list.findIndex(p => p.id === project._projectId);
          if (idx >= 0) {
            list[idx] = {
              ...list[idx],
              name: project.settings.projectName || '無題プロジェクト',
              companyName: project.settings.companyName,
              marketType: project.settings.marketType,
              updatedAt: new Date().toISOString(),
            };
            saveProjectList(list);
          }
        } catch (e) {
          console.error('プロジェクト一覧の同期に失敗:', e);
        }
      }

      // Undo履歴に追加（Undo/Redo操作自体でない場合のみ）
      if (!isUndoRedo.current && prevState.current) {
        undoStack.current.push(prevState.current);
        if (undoStack.current.length > MAX_UNDO) undoStack.current.shift();
        redoStack.current = [];
      }
      isUndoRedo.current = false;
      prevState.current = JSON.parse(JSON.stringify(project));
    }, 300);
    return () => clearTimeout(saveTimer.current);
  }, [project]);

  // 保存に失敗している間は、タブを閉じる前にブラウザ標準の確認ダイアログを出す
  useEffect(() => {
    const handler = (e) => {
      if (saveErrorRef.current) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, []);

  // 初回のprevState設定
  useEffect(() => {
    prevState.current = JSON.parse(JSON.stringify(project));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const undo = useCallback(() => {
    if (undoStack.current.length === 0) return;
    const prev = undoStack.current.pop();
    redoStack.current.push(JSON.parse(JSON.stringify(project)));
    isUndoRedo.current = true;
    dispatch({ type: 'SET_PROJECT', payload: prev });
  }, [project]);

  const redo = useCallback(() => {
    if (redoStack.current.length === 0) return;
    const next = redoStack.current.pop();
    undoStack.current.push(JSON.parse(JSON.stringify(project)));
    isUndoRedo.current = true;
    dispatch({ type: 'SET_PROJECT', payload: next });
  }, [project]);

  const canUndo = undoStack.current.length > 0;
  const canRedo = redoStack.current.length > 0;

  // Ctrl+Z / Ctrl+Shift+Z キーボードショートカット
  useEffect(() => {
    const handler = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [undo, redo]);

  const saveToFile = useCallback(() => {
    const blob = new Blob([JSON.stringify(project, null, 2)], { type: 'application/json' });
    const name = project.settings.projectName || 'STP分析';
    const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${name}_${date}.stp.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  }, [project]);

  const [senryakuFile, setSenryakuFileState] = useState(loadSenryakuFileFromStorage);
  const setSenryakuFile = useCallback((f) => { setSenryakuFileState(f); storeSenryakuFile(f); }, []);

  /**
   * 戦略ファイルに入っている財務コンパスの財務サマリー（finance.handoff）。
   * 会社名が食い違うときは、別の会社の数字を見せないよう null にする。
   */
  const financeFromFile = useMemo(() => {
    if (!senryakuFile || senryakuCompanyConflict(senryakuFile, project.settings.companyName)) return null;
    const handoff = senryakuHandoff(senryakuFile, 'finance');
    if (!handoff) return null;
    return { handoff, updatedAt: senryakuShortTime(senryakuFile.finance?.updatedAt) };
  }, [senryakuFile, project.settings.companyName]);

  /** 戦略ファイルとして保存（compass欄を書き足す。仕様書 §5-1） */
  const saveSenryakuFile = useCallback(() => {
    let base = senryakuFile;
    if (base) {
      const v = checkSenryakuVersion(base);
      if (!v.writable) { alert(v.message); return; }
      const localName = project.settings.companyName;
      if (senryakuCompanyConflict(base, localName)
        && !window.confirm(`開いている戦略ファイルの会社名は「${base.company.name}」ですが、この画面の会社名は「${localName}」です。\nこのファイルに書き足してよろしいですか？（キャンセルすると、新しい戦略ファイルとして保存します）`)) {
        base = null;
      }
    }
    let file;
    try {
      file = writeSenryakuSection(base, {
        tool: 'senryaku-compass',
        toolVersion: COMPASS_APP_VERSION,
        handoff: buildCompassHandoff(project),
        data: JSON.parse(JSON.stringify(project)),
        company: compassCompanyInfo(project),
      });
    } catch (e) {
      alert(`戦略ファイルを作れませんでした：${e.message}`);
      return;
    }
    const blob = new Blob([stringifySenryakuFile(file)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = senryakuFileName(file.company.name);
    a.click();
    URL.revokeObjectURL(a.href);
    setSenryakuFile(file);
    setTimeout(() => alert(`戦略ファイルを保存しました（第${file.revision}版）。\n${SENRYAKU_SAVE_NOTICE}`), 50);
  }, [project, senryakuFile, setSenryakuFile]);

  /** 戦略ファイルを開く（仕様書 §5-2） */
  const openSenryakuFile = useCallback((d) => {
    const v = checkSenryakuVersion(d);
    if (!v.readable) { alert(v.message); return; }
    const msgs = [];
    if (v.message) msgs.push(v.message);
    const own = d.compass;
    if (own && own.data && own.data.settings && own.data.step0) {
      const incoming = migrateProject(JSON.parse(JSON.stringify(own.data)));
      const localName = project.settings.companyName;
      let restore = true;
      if (hasWork(project) && senryakuCompanyConflict(d, localName)) {
        if (!window.confirm(`いまの画面の「${localName}」を、戦略ファイルの「${d.company.name}」で置き換えます。よろしいですか？\n（いまの内容が必要なら、先に「保存」で書き出してください）`)) return;
      } else if (hasWork(project) && JSON.stringify(project) !== JSON.stringify(own.data)) {
        restore = window.confirm('この会社の作業データが、すでに画面にあります。\n［OK］戦略ファイルに記録された戦略コンパスの内容で開く\n［キャンセル］画面の内容を残し、ほかの工程（財務コンパス）の情報だけ取り込む');
      }
      if (restore) {
        dispatch({ type: 'SET_PROJECT', payload: incoming });
        msgs.push(`戦略コンパスの記録を復元しました（${senryakuShortTime(own.updatedAt)} 保存分）。`);
      } else {
        msgs.push('画面の内容をそのまま使います（戦略ファイルの戦略コンパスの記録は読み込んでいません）。');
      }
    } else if (hasWork(project) && !senryakuCompanyConflict(d, project.settings.companyName)) {
      // 戦略コンパスの記録がないファイルでも、同じ会社の作業が画面にあればそれを使う
      msgs.push('戦略ファイルに戦略コンパスの記録はまだありません。画面の内容をそのまま使います。');
    } else {
      if (hasWork(project) && !window.confirm(`戦略ファイル（${d.company?.name || '会社名なし'}）に、戦略コンパスの記録はまだありません。\n新しいプロジェクトとして始めます（会社名などを引き継ぎます）。いまの画面の内容は置き換わります。よろしいですか？`)) return;
      dispatch({ type: 'SET_PROJECT', payload: projectFromSenryakuCompany(d) });
      msgs.push('新しいプロジェクトとして始めます。会社名などを戦略ファイルから引き継ぎました。');
    }
    const stale = senryakuStaleSections(d, 'senryaku-compass');
    if (d.finance && stale.some(x => x.section === 'finance')) {
      msgs.push(`財務コンパスの記録があります（${senryakuShortTime(d.finance.updatedAt)} 保存分）。`);
    }
    msgs.push('作業のあと「戦略ファイルで保存」すると、このファイルに書き足されます。');
    setSenryakuFile(d);
    alert(msgs.join('\n'));
  }, [project, setSenryakuFile]);

  const loadFromFile = useCallback(() => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,.stp.json';
    input.onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const data = JSON.parse(ev.target.result);
          // 3ツール共通の戦略ファイル
          if (isSenryakuFile(data)) { openSenryakuFile(data); return; }
          // 本アプリのプロジェクトファイルかを最低限確認し、旧形式は最新構造に移行
          if (!data || typeof data !== 'object' || !data.settings || !data.step0) {
            alert('このファイルは戦略コンパス（旧STP分析アプリ）のプロジェクトファイル（.stp.json）ではないようです。');
            return;
          }
          dispatch({ type: 'SET_PROJECT', payload: migrateProject(data) });
        } catch {
          alert('ファイルの読み込みに失敗しました。正しいJSON形式か確認してください。');
        }
      };
      reader.readAsText(file);
    };
    input.click();
  }, [openSenryakuFile]);

  // プロジェクト一覧管理
  const saveProjectToList = useCallback(() => {
    const list = loadProjectList();
    const name = project.settings.projectName || '無題プロジェクト';
    const id = project._projectId || `proj_${Date.now()}`;
    const entry = {
      id,
      name,
      companyName: project.settings.companyName,
      marketType: project.settings.marketType,
      updatedAt: new Date().toISOString(),
      createdAt: list.find(p => p.id === id)?.createdAt || new Date().toISOString(),
    };
    // 既存エントリを更新、なければ先頭に追加
    const idx = list.findIndex(p => p.id === id);
    if (idx >= 0) {
      list[idx] = entry;
    } else {
      list.unshift(entry);
    }
    saveProjectList(list);

    // プロジェクトデータ自体も個別に保存
    const saveData = { ...project, _projectId: id };
    try { localStorage.setItem(`stpProject_${id}`, JSON.stringify(saveData)); } catch { /* */ }

    // _projectId をstateにセット
    if (!project._projectId) {
      dispatch({ type: 'SET_PROJECT', payload: { ...project, _projectId: id } });
    }
    return id;
  }, [project]);

  const loadProjectFromList = useCallback((id) => {
    try {
      const raw = localStorage.getItem(`stpProject_${id}`);
      if (raw) {
        dispatch({ type: 'SET_PROJECT', payload: migrateProject(JSON.parse(raw)) });
        return true;
      }
    } catch { /* */ }
    return false;
  }, []);

  const deleteProjectFromList = useCallback((id) => {
    const list = loadProjectList().filter(p => p.id !== id);
    saveProjectList(list);
    try { localStorage.removeItem(`stpProject_${id}`); } catch { /* */ }
  }, []);

  const getProjectList = useCallback(() => loadProjectList(), []);

  const duplicateProject = useCallback((id) => {
    try {
      const raw = localStorage.getItem(`stpProject_${id}`);
      if (!raw) return null;
      const data = JSON.parse(raw);
      const newId = `proj_${Date.now()}`;
      data._projectId = newId;
      data.settings.projectName = `${data.settings.projectName || '無題'} (コピー)`;
      localStorage.setItem(`stpProject_${newId}`, JSON.stringify(data));

      const list = loadProjectList();
      list.unshift({
        id: newId,
        name: data.settings.projectName,
        companyName: data.settings.companyName,
        marketType: data.settings.marketType,
        updatedAt: new Date().toISOString(),
        createdAt: new Date().toISOString(),
      });
      saveProjectList(list);
      return newId;
    } catch { return null; }
  }, []);

  return (
    <ProjectContext.Provider value={{
      project, dispatch,
      saveToFile, loadFromFile,
      senryakuFile, saveSenryakuFile, financeFromFile,
      undo, redo, canUndo, canRedo,
      lastSaved, saveError,
      saveProjectToList, loadProjectFromList, deleteProjectFromList, getProjectList, duplicateProject,
    }}>
      {children}
    </ProjectContext.Provider>
  );
}

export function useProject() {
  const ctx = useContext(ProjectContext);
  if (!ctx) throw new Error('useProject must be used within ProjectProvider');
  return ctx;
}
