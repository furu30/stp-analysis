import { createInitialProject, DEFAULT_TARGETING_AXES } from './defaultData';

/**
 * デモデータ：サンプル製造株式会社（3ツール通しデモ）
 *
 * 財務コンパスのデモ（サンプル製造株式会社・R4〜R6年3月期）と同じ会社。
 * 財務コンパス → 戦略コンパス → 戦略決定ナビ と1社を最後まで追えるように、
 * 決算の特徴（限界利益率は高いが、1人当たり加工高が人を増やした割合ほど伸びず、在庫が重い）と話をそろえてある。
 * 戦略オプションの id は、戦略決定ナビのデモ（compassOptionId）と対応している。変えるときは両方直すこと。
 * 架空のデータです。
 */
export function createDemoProjectSample() {
  const p = createInitialProject();

  p.settings = {
    projectName: 'サンプル製造株式会社 戦略づくり',
    companyName: 'サンプル製造株式会社',
    marketType: 'btob',
    productService: '産業機械メーカー向け精密部品の切削・板金・溶接・小組立（一貫加工）',
    businessDescription:
      '創業38年。産業機械・搬送装置メーカー向けに、精密部品の切削加工・板金加工・溶接から小組立までを一貫で請け負う。NC旋盤・マシニングセンタ・レーザー加工機・ベンディングマシンを保有し、多品種少量（月1,200品番）に対応。塗装・表面処理は外注。主要顧客は中堅の産業機械メーカー5社で売上の約6割。従業員52名、年商6.5億円（R6年3月期）。売上は2期連続で増加しているが、人の生産性（1人当たり加工高）は人を増やした割合ほどは伸びておらず、段取り替えの多さと仕掛在庫の多さが課題。',
  };

  // ── Step0：強みの棚卸（該当する項目だけ記入） ──
  const strengthText = {
    vc1_0: '鋼材・アルミ材を地元商社2社から安定調達。端材の再利用ルールを運用。',
    vc2_0: '切削・板金・溶接の3工程を社内に持ち、図面1枚から小組立品まで一貫で仕上げられる。',
    vc2_1: '段取り替えが1日平均18回と多く、稼働率は65%前後にとどまる。',
    vc2_2: '三次元測定機を導入し、主要顧客向けに検査成績書を添付。不良流出率0.05%。',
    vc2_3: '試作1個から月数百個の繰り返し品まで対応。短納期の割り込みにも柔軟に応じる。',
    vc2_4: 'NC旋盤6台・マシニングセンタ4台・ファイバーレーザー1台・ベンダー3台。',
    vc3_0: '自社トラック2台で県内の主要顧客へ定時配送。',
    vc4_2: '中堅の産業機械メーカー5社と20年以上の取引。リピート受注（全顧客）が売上の8割。',
    vc4_3: '図面段階で加工方法・材料の変更を提案し、顧客の部品コストを下げた実績が多い（VE提案 年40件）。',
    vc5_1: '急な設計変更・追加工に当日中に対応する体制がある。',
    vc6_1: '自己資本比率34%。借入金は月商の3か月分程度。',
    vc7_0: '溶接技能者（JIS資格）8名、技能検定1級保有者6名。',
    vc7_1: 'スキルマップは作成済みだが、多能工化は一部の班にとどまる。',
    vc8_3: '生産管理はExcel中心。工程の進み具合が見えにくい。',
  };
  p.step0.categories.forEach((c) =>
    c.items.forEach((it) => {
      if (strengthText[it.id]) {
        it.strength = strengthText[it.id];
        it.isStrengthFlag = ['vc2_0', 'vc2_2', 'vc2_3', 'vc4_2', 'vc4_3', 'vc7_0'].includes(it.id);
        it.communicationStatus = it.isStrengthFlag ? 'partial' : 'none';
      }
    })
  );
  const top = (id, name, rank, categoryName, categoryId, reason) => ({
    id, name, rank, categoryName, categoryId,
    strength: strengthText[id], communication: '', communicationStatus: 'partial', isStrengthFlag: true, isCustom: false, reason,
  });
  p.step0.top5 = [
    top('vc2_0', '製造技術', 1, '製造・オペレーション', 'vc2', '切削・板金・溶接を1社で完結できる同規模の会社は地域に少なく、顧客の発注先集約ニーズに応えられる。'),
    top('vc4_3', '提案力', 2, 'マーケティング・販売', 'vc4', 'VE提案で顧客の部品コストを下げた実績が、価格だけで選ばれない理由になっている。'),
    top('vc2_3', '柔軟性', 3, '製造・オペレーション', 'vc2', '試作から繰り返し品まで、短納期の割り込みにも応じられる。'),
    top('vc4_2', '顧客基盤', 4, 'マーケティング・販売', 'vc4', '20年以上の取引先5社からのリピートが売上の柱。'),
    top('vc7_0', '人材の質', 5, '人的資源管理', 'vc7', '溶接・機械加工の有資格者が多く、難しい品物を任される。'),
  ];

  // ── Step1：セグメンテーション ──
  p.step1.selectedAxes = [
    { id: 'b2b_1', name: '顧客の業界' },
    { id: 'b2b_7', name: '製品の特性' },
    { id: 'b2b_3', name: '購買行動' },
  ];
  p.step1.segments = {
    b2b_1: [
      { id: 'seg_s01', name: '産業機械・搬送装置', memo: '既存の主要顧客。多品種少量・設計変更が多い。' },
      { id: 'seg_s02', name: '半導体・電子部品装置', memo: '投資の波は大きいが、精度と清浄度の要求が高く単価も高い。' },
      { id: 'seg_s03', name: '食品・包装機械', memo: 'ステンレス加工と衛生設計の要求。地域に装置メーカーが多い。' },
    ],
    b2b_7: [
      { id: 'seg_s04', name: '単品部品', memo: '1品番ずつの加工。価格比較されやすい。' },
      { id: 'seg_s05', name: 'ユニット（部品＋小組立）', memo: '複数工程をまとめて任せたいニーズ。発注先を減らしたい購買部門に響く。' },
    ],
    b2b_3: [
      { id: 'seg_s06', name: '発注先を集約したい', memo: '購買の手間・品質管理の手間を減らしたい。' },
      { id: 'seg_s07', name: '価格最優先', memo: '相見積で最安値を選ぶ。' },
    ],
  };

  // ── Step2：ターゲティング（6R） ──
  p.step2.candidates = [
    {
      id: 'tc_s1', name: '産業機械・搬送装置×ユニット（部品＋小組立）×発注先を集約したい',
      segments: [
        { axisId: 'b2b_1', axisName: '顧客の業界', segName: '産業機械・搬送装置' },
        { axisId: 'b2b_7', axisName: '製品の特性', segName: 'ユニット（部品＋小組立）' },
        { axisId: 'b2b_3', axisName: '購買行動', segName: '発注先を集約したい' },
      ],
      memo: '既存顧客の中で、まとめて任せたい購買部門。一貫加工の強みがもっとも評価される。',
    },
    {
      id: 'tc_s2', name: '半導体・電子部品装置×単品部品×発注先を集約したい',
      segments: [
        { axisId: 'b2b_1', axisName: '顧客の業界', segName: '半導体・電子部品装置' },
        { axisId: 'b2b_7', axisName: '製品の特性', segName: '単品部品' },
        { axisId: 'b2b_3', axisName: '購買行動', segName: '発注先を集約したい' },
      ],
      memo: '成長市場だが、清浄度対応と品質認定に時間がかかる。',
    },
    {
      id: 'tc_s3', name: '食品・包装機械×ユニット（部品＋小組立）×発注先を集約したい',
      segments: [
        { axisId: 'b2b_1', axisName: '顧客の業界', segName: '食品・包装機械' },
        { axisId: 'b2b_7', axisName: '製品の特性', segName: 'ユニット（部品＋小組立）' },
        { axisId: 'b2b_3', axisName: '購買行動', segName: '発注先を集約したい' },
      ],
      memo: '地域の装置メーカーへの新規開拓。ステンレス溶接の技能が活きる。',
    },
    {
      id: 'tc_s4', name: '産業機械・搬送装置×単品部品×価格最優先',
      segments: [
        { axisId: 'b2b_1', axisName: '顧客の業界', segName: '産業機械・搬送装置' },
        { axisId: 'b2b_7', axisName: '製品の特性', segName: '単品部品' },
        { axisId: 'b2b_3', axisName: '購買行動', segName: '価格最優先' },
      ],
      memo: '量は多いが、相見積で価格勝負になる。',
    },
  ];
  p.step2.axes = DEFAULT_TARGETING_AXES.map((a) => ({
    ...a,
    weight: { ta1: 'medium', ta2: 'medium', ta3: 'medium', ta4: 'high', ta5: 'high', ta6: 'high' }[a.id] || 'low',
  }));
  const sc = {
    tc_s1: [3, 3, 4, 5, 5, 4],
    tc_s2: [4, 5, 2, 3, 2, 4],
    tc_s3: [3, 3, 4, 4, 3, 4],
    tc_s4: [5, 2, 1, 3, 4, 1],
  };
  p.step2.scores = {};
  Object.entries(sc).forEach(([cid, arr]) => arr.forEach((v, i) => { p.step2.scores[`${cid}_ta${i + 1}`] = v; }));
  p.step2.targets = {
    tc_s1: { label: 'main', reason: '既存の取引基盤の中で、一貫加工と提案力がもっとも価値になる。受注額を増やしやすい。' },
    tc_s3: { label: 'sub', reason: 'ステンレス溶接とユニット対応で、地域の食品・包装機械メーカーを開拓できる。' },
    tc_s2: { label: 'none', reason: '' },
    tc_s4: { label: 'none', reason: '' },
  };

  // ── Step3：ポジショニング ──
  p.step3.kbf = [
    { id: 'kbf_s1', name: '納期の確実さ', importance: 'high' },
    { id: 'kbf_s2', name: '部品から組立まで一括で頼めること', importance: 'high' },
    { id: 'kbf_s3', name: '品質の安定', importance: 'high' },
    { id: 'kbf_s4', name: '価格', importance: 'medium' },
    { id: 'kbf_s5', name: '設計段階からの提案', importance: 'medium' },
  ];
  p.step3.competitors = [
    { id: 'comp_s1', name: '県内の切削専業K社', scale: '中堅' },
    { id: 'comp_s2', name: '板金専業M社', scale: '小規模' },
    { id: 'comp_s3', name: '海外調達（商社経由）', scale: '海外' },
  ];
  p.step3.axes = [
    { id: 'pa_0', name: '一括対応力' },
    { id: 'pa_1', name: '納期対応力' },
    { id: 'pa_2', name: '価格競争力' },
    { id: 'pa_3', name: '品質・精度' },
  ];
  p.step3.scores = {
    self_pa_0: 9, self_pa_1: 8, self_pa_2: 5, self_pa_3: 7,
    comp_s1_pa_0: 4, comp_s1_pa_1: 7, comp_s1_pa_2: 6, comp_s1_pa_3: 8,
    comp_s2_pa_0: 3, comp_s2_pa_1: 8, comp_s2_pa_2: 7, comp_s2_pa_3: 6,
    comp_s3_pa_0: 2, comp_s3_pa_1: 3, comp_s3_pa_2: 9, comp_s3_pa_3: 5,
  };
  p.step3.maps = [
    { id: 'map1', name: '一括対応 × 価格', xAxis: 'pa_2', yAxis: 'pa_0' },
    { id: 'map2', name: '品質 × 納期', xAxis: 'pa_1', yAxis: 'pa_3' },
    { id: 'map3', name: 'マップ3', xAxis: '', yAxis: '' },
  ];

  // ── SWOT（財務コンパスの候補から採ったものは fromFinance に記録） ──
  // 財務コンパスのデモで「戦略ファイルで保存」したときに出る候補と同じ文（業種比較なしの場合）
  const finS = '売上高が2期連続で増加（520,000→650,000千円）';
  p.swot = {
    strengths: [
      '【製造技術】切削・板金・溶接から小組立まで社内で一貫して仕上げられる',
      '【提案力】図面段階からのVE提案（年40件）で顧客の部品コストを下げている',
      '【柔軟性】試作1個から繰り返し品まで、短納期の割り込みにも対応できる',
      '【顧客基盤】中堅の産業機械メーカー5社と20年以上の取引（リピート受注が全体の8割）',
      finS,
    ],
    weaknesses: [
      '1人当たり加工高（月）は589千円。人を増やした割合（2年で+16%）ほどは伸びていない',
      '棚卸資産が月商の1.3か月分（多くは仕掛品）あり、資金が寝ている',
      '段取り替えが1日平均18回と多く、稼働率が65%前後にとどまる',
      '塗装・表面処理を外注しており、納期と品質を自社で握れない',
      '主要5社への依存度が高い（売上の約6割）',
    ],
    opportunities: [
      '顧客の購買部門が発注先を減らす動き（サプライヤーの集約）',
      '産業機械メーカーの人手不足で、組立工程の外部委託が増えている',
      '地域の食品・包装機械メーカーの設備更新需要',
    ],
    threats: [
      '採用難と賃金の上昇',
      '鋼材・エネルギー価格の上昇',
      '海外調達（商社経由）との価格比較',
    ],
    fromFinance: { [finS]: 'F-S1' },
    strategyOptions: [
      { id: 'demo_s_opt1', type: 'so', text: '既存の主要顧客に、部品から小組立までのユニット一括受注を提案し、1社あたりの受注額を増やす', effect: '高', feasibility: '中' },
      { id: 'demo_s_opt2', type: 'wt', text: '段取り時間の短縮と多能工化で、今の人数のまま加工高を増やす（1人当たり加工高の改善）', effect: '中', feasibility: '高' },
      { id: 'demo_s_opt3', type: 'wo', text: '外注している塗装・表面処理を内製化し、納期を短くして限界利益率を上げる', effect: '中', feasibility: '中' },
      { id: 'demo_s_opt4', type: 'so', text: '地域の食品・包装機械メーカーを新規開拓し、ステンレス溶接とユニット対応で主要5社への依存を下げる', effect: '高', feasibility: '低' },
      { id: 'demo_s_opt5', type: 'st', text: '見積の原価根拠を標準化し、材料・エネルギー高騰分の価格転嫁を進める', effect: '中', feasibility: '中' },
    ],
    skipped: false,
  };
  return p;
}
