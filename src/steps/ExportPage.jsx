import { useState } from 'react';
import { useProject } from '../context/ProjectContext';
import { exportToWord } from '../utils/exportWord';
import { exportToHtmlReport } from '../utils/exportHtml';
import { exportToExcel } from '../utils/exportExcel';

export default function ExportPage({ onBack }) {
  const { project, saveToFile, saveSenryakuFile, senryakuFile } = useProject();
  const optionCount = (project.swot?.strategyOptions || []).filter(o => (o.text || '').trim()).length;
  const [exporting, setExporting] = useState('');

  const handleExport = async (type) => {
    setExporting(type);
    try {
      if (type === 'word') await exportToWord(project);
      else if (type === 'html') exportToHtmlReport(project);
      else if (type === 'excel') exportToExcel(project);
    } catch (e) {
      const messages = {
        word: 'Word出力に失敗しました',
        html: 'HTMLレポート出力に失敗しました',
        excel: 'Excel出力に失敗しました',
      };
      alert(`${messages[type] || '出力エラー'}: ${e.message}\n\n対処法:\n・ブラウザを再読み込みして再試行\n・データが正しく入力されているか確認`);
    } finally {
      setExporting('');
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      {/* Step 3 skipped notice */}
      {project.step3.skipped && (
        <div className="card mb-6 bg-amber-50 border-amber-200">
          <div className="flex items-center gap-3">
            <span className="text-xl">ℹ️</span>
            <div>
              <p className="text-sm font-semibold text-amber-800">Step 3（ポジショニング）はスキップされました</p>
              <p className="text-xs text-amber-700 mt-1">
                出力にポジショニング分析セクションは含まれません。必要に応じて
                <button onClick={onBack} className="text-primary underline cursor-pointer mx-1 font-bold">
                  ポジショニングに戻って
                </button>
                入力できます。
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="card mb-6">
        <h2 className="section-title">出力</h2>
        <p className="text-sm text-gray-500 mb-6">
          分析の結果を各種形式で出力します。用途に応じて出力形式を選択してください。
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Word */}
          <div className="border-2 border-gray-200 rounded-xl p-5 hover:border-blue-400 transition-colors">
            <div className="text-3xl mb-3">📝</div>
            <h3 className="font-bold text-gray-800 mb-1">Word</h3>
            <p className="text-xs text-gray-500 mb-3">
              提案書・報告書として使用可能。SWOT分析・クロス戦略・AIコメントまで全セクションを含む完全版。
            </p>
            <button
              onClick={() => handleExport('word')}
              disabled={exporting === 'word'}
              className="btn-primary w-full justify-center"
            >
              {exporting === 'word' ? '⏳ 出力中...' : '📝 Word'}
            </button>
          </div>

          {/* Excel */}
          <div className="border-2 border-gray-200 rounded-xl p-5 hover:border-green-400 transition-colors">
            <div className="text-3xl mb-3">📊</div>
            <h3 className="font-bold text-gray-800 mb-1">Excel</h3>
            <p className="text-xs text-gray-500 mb-3">
              4シート構成（強み棚卸・セグメント・ターゲティング・ポジショニング）。データの再加工用。
            </p>
            <button
              onClick={() => handleExport('excel')}
              disabled={exporting === 'excel'}
              className="btn-primary w-full justify-center"
            >
              {exporting === 'excel' ? '⏳ 出力中...' : '📊 Excel'}
            </button>
          </div>

          {/* HTML */}
          <div className="border-2 border-gray-200 rounded-xl p-5 hover:border-purple-400 transition-colors">
            <div className="text-3xl mb-3">🌐</div>
            <h3 className="font-bold text-gray-800 mb-1">HTML</h3>
            <p className="text-xs text-gray-500 mb-3">
              ブラウザで表示→印刷でPDF化。SVGグラフ付き。社内共有・画面確認用。
            </p>
            <button
              onClick={() => handleExport('html')}
              disabled={exporting === 'html'}
              className="btn-primary w-full justify-center"
            >
              {exporting === 'html' ? '⏳ 出力中...' : '🌐 HTML'}
            </button>
          </div>
        </div>

        <div className="mt-6 p-4 bg-gray-50 rounded-lg">
          <h4 className="text-sm font-bold text-gray-600 mb-2">出力形式の使い分け</h4>
          <ul className="text-xs text-gray-500 space-y-1">
            <li>・<strong>Word</strong>：提案書として製本・送付したいとき。社内稟議書への添付にも。</li>
            <li>・<strong>Excel</strong>：スコアやセグメントのデータを自社で再加工・更新したいとき。</li>
            <li>・<strong>HTML</strong>：ブラウザで表示。SVGグラフ付きでビジュアル確認や印刷／PDF化（ブラウザの「印刷→PDFとして保存」）に対応。</li>
          </ul>
        </div>
      </div>

      {/* 次の工程：戦略決定ナビへの引き継ぎ */}
      <div className="card mb-6 border-2 border-blue-200 bg-blue-50">
        <h2 className="section-title mb-1">次の工程：戦略決定ナビで「決める」</h2>
        <p className="text-sm text-gray-600 mb-3">
          ここまでで出しきった戦略オプション（{optionCount}件）は、戦略決定ナビで共通5軸で採点し、1st・2nd・ベース戦略に絞り込みます。
        </p>
        <ol className="text-sm text-gray-700 space-y-1 mb-4 list-decimal pl-5">
          <li>下の「戦略ファイルで保存」でファイルを書き出す（財務コンパス・戦略決定ナビと共通のファイルです）</li>
          <li>戦略決定ナビの「📂 読み込む」で、そのファイルを選ぶ</li>
        </ol>
        {senryakuFile && (
          <p className="text-xs text-gray-600 mb-2">
            いま開いている戦略ファイル：{senryakuFile.company?.name || '（会社名なし）'}（第{senryakuFile.revision}版）に書き足します。
          </p>
        )}
        <p className="text-xs text-gray-600 mb-4">
          引き継がれるもの：戦略オプションと組み合わせ（S×O等）・会社名・メインターゲット・Top強み・重要度「高」のKBF・実現性の仮評価
        </p>
        <div className="flex flex-wrap gap-3">
          <button onClick={saveSenryakuFile} className="btn-primary">🧭 戦略ファイルで保存</button>
          <button onClick={saveToFile} className="btn-secondary">💾 分析データだけを保存（JSON）</button>
          <a href="https://senryaku-kettei-navi.netlify.app/" target="_blank" rel="noopener noreferrer" className="btn-secondary">
            戦略決定ナビを開く ↗
          </a>
        </div>
      </div>

      <div className="mt-6 flex justify-start">
        <button onClick={onBack} className="btn-secondary">← 前のステップ</button>
      </div>
    </div>
  );
}
