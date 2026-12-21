/*
 * 自宅でできること（運動・ストレッチ・体の使い方）  undou.js  v2.0（2026-12-21）
 *
 * v2.0：会員証から外し、「あなた専用の通い方」（navi.html）と一覧（undou.html）で使う部品にした
 *  - 種類を増やした：ストレッチ／筋トレ／バランス／動かす（関節をほぐす）／有酸素／呼吸・リラックス／生活のコツ（座り方・持ち上げ方・寝方など）
 *  - 部位を増やした：首・肩／肩（腕が上がらない）／背中／腰／お尻・股関節／ひざ／足首・足／全身
 *  - 場面で探せる：座ったまま／寝たまま／立ったまま／仕事の合間／寝る前／運動の前
 *  - 図は「動くお手本」：人の形（服・肌の色つき）が、はじめの姿勢 → 動かしたあと を、ゆっくりくり返す
 *    （止める時間がある運動は、その秒数だけ止まる）。動きを止めたい設定（視差効果を減らす）の端末では、2コマ並べて出す
 *  - おすすめ：その方の部位・時期（痛みが強い時期か）から、まずやる3つを選ぶ（UNDOU.recommend）
 *
 * 回数の基本（Garber 2011 ACSM の運動の指針）
 *  - 筋トレ：週2〜3日、1つの運動を8〜12回 × 1〜3セット
 *  - ストレッチ：週2〜3日以上、1回10〜30秒（60歳以上は30〜60秒）× 2〜4回
 *  - 有酸素：週5日・1日30分（10分ずつに分けてもよい）
 * 痛みの目安：運動中の痛みが「0〜10で3〜4くらいまで」で、翌朝ふだんより強く残らなければ続けてよい（Silbernagel 2007 の痛みを見ながら進める方法）。
 * 生活のコツは「研究で決まった正しい姿勢」ではなく、楽に続けられる一例として出す（座り方・持ち上げ方に1つの正解はない：O'Sullivan 2018、Verbeek 2011 Cochrane）
 */
(function () {
  'use strict';

  const PARTS = ['首・肩', '肩', '背中', '腰', 'お尻・股関節', 'ひざ', '足首・足', '全身'];
  const KINDS = ['ストレッチ', '筋トレ', 'バランス', '動かす', '有酸素', '呼吸・リラックス', '生活のコツ'];
  const SCENES = ['座ったまま', '寝たまま', '立ったまま', '仕事の合間', '寝る前', '運動の前'];

  // ===== 人の形（ポーズ）=====
  // 角度は「真下＝0、右＝90、真上＝180、左＝270」（度）。横から見た図は右向き。
  // v：'s'（横から）／'f'（前から）。x,y：腰（骨盤）の位置。t：胴、h：頭、a1/a2：手前と奥の腕[上腕, 前腕]、l1/l2：手前と奥の脚[太もも, すね, 足]
  // face：顔の向き（横からの図で鼻を描く向き。度）
  const L = { tr: 44, ua: 23, fa: 21, th: 33, sh: 32, ft: 11, hd: 9.5 };
  const FLOOR = 142;
  function ext(base, o) { const r = JSON.parse(JSON.stringify(base)); Object.keys(o || {}).forEach(function (k) { r[k] = o[k]; }); return r; }
  const STAND = { v: 's', x: 100, y: FLOOR - L.th - L.sh - 4, t: 180, h: 180, face: 90, a1: [8, 4], a2: [-6, -4], l1: [2, 0, 90], l2: [-2, 0, 90] };
  const SIT = { v: 's', x: 92, y: 104, t: 175, h: 180, face: 90, a1: [20, 60], a2: [14, 55], l1: [90, 2, 90], l2: [88, -2, 90] };
  const SUP = { v: 's', x: 112, y: 133, t: 270, h: 270, face: 180, a1: [85, 88], a2: [92, 92], l1: [90, 90, 180], l2: [90, 90, 180] };
  const PRONE = { v: 's', x: 112, y: 133, t: 270, h: 268, face: 0, a1: [95, 92], a2: [92, 90], l1: [90, 90, 0], l2: [90, 90, 0] };
  const QUAD = { v: 's', x: 122, y: 104, t: 254, h: 262, face: 30, a1: [0, 0], a2: [3, 3], l1: [0, 90, 90], l2: [3, 90, 90] };
  const FSTAND = { v: 'f', x: 100, y: FLOOR - L.th - L.sh - 4, t: 180, h: 180, a1: [8, 4], a2: [-8, -4], l1: [3, 0, 90], l2: [-3, 0, 270] };
  function S(o) { return ext(STAND, o); }
  function C(o) { return ext(SIT, o); }
  function U(o) { return ext(SUP, o); }
  function P(o) { return ext(PRONE, o); }
  function Q(o) { return ext(QUAD, o); }
  function F(o) { return ext(FSTAND, o); }

  // ===== 運動・コツの一覧 =====
  // a：動き [[ポーズ, 動く時間ms, 止める時間ms], ...]（最後から最初へ戻ってくり返す）。props：いす・壁・マットなど
  // early：痛みが強い時期からしてよいもの。sc：場面
  const LIB = [
    // ---------- 首・肩 ----------
    { id: 'N1', name: 'あご引き', parts: ['首・肩'], kind: '筋トレ', sc: ['座ったまま', '仕事の合間'], early: true,
      dose: '5秒止める × 10回', props: ['chair'],
      a: [[C({ h: 186, x: 92 }), 900, 600], [C({ h: 172, face: 88 }), 900, 5000]],
      steps: ['背すじを軽くのばして座ります', '目線は前のまま、あごを後ろへまっすぐ引きます（二重あごを作るように）', '5秒止めて、ゆっくり戻します'],
      care: '首を下に曲げるのではなく、頭ごと後ろへ引きます。腕にしびれが出たら中止してください',
      why: '首の奥の筋肉を使う運動で、首の痛みが減ることがわかっています（Gross 2015 Cochrane）' },
    { id: 'N2', name: '首の横のストレッチ', parts: ['首・肩'], kind: 'ストレッチ', sc: ['座ったまま', '仕事の合間', '寝る前'], early: true,
      dose: '20〜30秒 × 左右2回',
      a: [[F({}), 1000, 600], [F({ h: 205, a2: [200, 215] }), 1400, 4000]],
      steps: ['背すじをのばし、片方の手を頭の反対側にそえます', '耳を肩に近づけるように、頭をゆっくり横に倒します', '首の横が気持ちよくのびるところで止めます。反対側も'],
      care: '手で強く引っぱらないでください。痛み・しびれが出るところまでは倒しません',
      why: 'ストレッチは動かしやすさを保ちます。首の痛みには、ストレッチと筋トレを組み合わせると効果がはっきりします（Gross 2015）' },
    { id: 'N3', name: '肩甲骨よせ', parts: ['首・肩', '背中'], kind: '筋トレ', sc: ['座ったまま', '仕事の合間'], early: true,
      dose: '5秒止める × 10回', props: ['chair'],
      a: [[C({ a1: [40, 120], a2: [36, 116] }), 900, 400], [C({ a1: [-25, 85], a2: [-28, 82], t: 177 }), 900, 5000]],
      steps: ['ひじを軽く曲げて、胸の前に出します', 'ひじを後ろへ引き、左右の肩甲骨を背中の真ん中によせます', '5秒止めて戻します'],
      care: '肩がすくまないように。腰を反らしすぎないように',
      why: '肩甲骨のまわりの筋トレは、首・肩のこりと痛みを減らします（Andersen 2008）' },
    { id: 'N4', name: '肩すくめ', parts: ['首・肩'], kind: '動かす', sc: ['座ったまま', '立ったまま', '仕事の合間'], early: true,
      dose: '10回 × 1〜2セット',
      a: [[F({}), 700, 200], [F({ sh: 7, a1: [10, 6], a2: [-10, -6] }), 700, 1200]],
      steps: ['腕の力を抜いて立ちます（座っても大丈夫です）', '両肩を耳に近づけるように上げ、1〜2秒止めます', 'ストンと力を抜いて下ろします'],
      care: '首に痛みが出るときは、上げる高さを小さくします',
      why: '肩を大きく動かすと、こわばりが和らぎます。仕事の合間に体を動かすと首・肩の痛みが減る傾向があります（Shariat 2018）' },
    { id: 'N5', name: '胸を開くストレッチ（壁）', parts: ['首・肩', '肩', '背中'], kind: 'ストレッチ', sc: ['立ったまま', '仕事の合間'], early: false,
      dose: '20〜30秒 × 左右2回', props: ['wallL'],
      a: [[S({ x: 92, a2: [270, 200], a1: [6, 4] }), 1000, 400], [S({ x: 98, t: 182, face: 80, a2: [272, 205], a1: [6, 4] }), 1400, 4000]],
      steps: ['壁の横に立ち、ひじを肩の高さにして前腕を壁につけます', '体を壁と反対の方へゆっくりひねり、胸の前をのばします', '20〜30秒止めて、反対側も'],
      care: '肩の前に強い痛みが出るときは、ひじの高さを下げます',
      why: '前かがみの姿勢が続くと胸の前がかたくなります。ストレッチで動かしやすさを保ちます（Garber 2011）' },
    { id: 'N6', name: '肩回し', parts: ['首・肩', '肩'], kind: '動かす', sc: ['座ったまま', '立ったまま', '仕事の合間', '運動の前'], early: true,
      dose: '前回し・後ろ回し 各10回',
      a: [[S({ a1: [40, 150], a2: [36, 146] }), 500, 0], [S({ a1: [140, 200], a2: [136, 196] }), 500, 0], [S({ a1: [210, 260], a2: [206, 256] }), 500, 0], [S({ a1: [-30, 60], a2: [-34, 56] }), 500, 0]],
      steps: ['指先を肩にのせます', 'ひじで大きな円をかくように、ゆっくり回します', '前回し・後ろ回しを10回ずつ'],
      care: '痛みが出る大きさまでは回しません。小さな円から始めます',
      why: '関節を大きく動かすことは、こわばりを減らす基本の運動です（Garber 2011）' },

    // ---------- 肩 ----------
    { id: 'S1', name: '振り子運動', parts: ['肩'], kind: '動かす', sc: ['立ったまま'], early: true,
      dose: '30秒〜1分 × 2〜3回', props: ['tableR'],
      a: [[S({ t: 105, h: 100, face: 120, x: 78, y: 74, a2: [48, 48], a1: [-14, -14], l1: [8, 0, 90], l2: [-12, 0, 90] }), 900, 0], [S({ t: 105, h: 100, face: 120, x: 78, y: 74, a2: [48, 48], a1: [16, 16], l1: [8, 0, 90], l2: [-12, 0, 90] }), 900, 0]],
      steps: ['机に痛くない方の手をついて、体を前に倒します', '痛い方の腕の力を抜いて、だらんと下げます', '体を小さくゆらして、腕を前後・左右・円を描くようにゆらします（腕の力は使いません）'],
      care: '腕の力で振らないでください。体のゆれで腕が動くくらいで十分です',
      why: '肩の痛みが強い時期に、関節をやさしく動かす方法として広く使われています（Kelley 2013 JOSPT）' },
    { id: 'S2', name: '壁を指で登る', parts: ['肩'], kind: '動かす', sc: ['立ったまま'], early: true,
      dose: '5〜10回', props: ['wallR'],
      a: [[S({ x: 96, a1: [80, 95], a2: [-4, -4] }), 1400, 200], [S({ x: 98, a1: [150, 158], a2: [-4, -4] }), 2200, 1500]],
      steps: ['壁の前に立ち、指先を胸の高さで壁につけます', '指で壁を少しずつ登るように、腕を上げていきます', '痛みが出る手前で止め、ゆっくり下ろします'],
      care: '肩をすくめて上げないように。前の日より少し高く、を目安にします',
      why: '肩が上がりにくいときに、無理のない範囲で動かす範囲を広げる方法です（Kelley 2013）' },
    { id: 'S3', name: '寝て腕上げ（棒・タオル）', parts: ['肩'], kind: '動かす', sc: ['寝たまま', '寝る前'], early: true,
      dose: '10回', props: ['mat'],
      a: [[U({ a1: [92, 92], a2: [90, 90] }), 1200, 600], [U({ a1: [180, 180], a2: [178, 178] }), 1200, 0], [U({ a1: [262, 264], a2: [260, 262] }), 1200, 1500], [U({ a1: [180, 180], a2: [178, 178] }), 1200, 0]],
      steps: ['あお向けで、両手で棒（またはタオル）を持ちます', '良い方の腕で助けながら、両腕を頭の方へゆっくり上げます', '痛みの出る手前で止めて、ゆっくり戻します'],
      care: '腰が反らないように、ひざを立てても大丈夫です',
      why: '寝た姿勢だと肩の力が抜けやすく、動かす範囲を安全に広げられます（Kelley 2013）' },
    { id: 'S4', name: '腕を前から上げる', parts: ['肩'], kind: '筋トレ', sc: ['立ったまま', '座ったまま'], early: false,
      dose: '10回 × 2セット（ペットボトルでもよい）',
      a: [[S({ a1: [4, 4] }), 1500, 300], [S({ a1: [150, 152] }), 1500, 800]],
      steps: ['腕をのばしたまま、親指を上にして前から上げます', '痛みの出ない高さまで上げ、ゆっくり下ろします', '慣れたら500mLのペットボトルを持ちます'],
      care: '肩をすくめないように。痛みが強くなる高さの手前で止めます',
      why: '肩のまわりの筋トレは、肩の痛みと動かしにくさを減らします（Littlewood 2012）' },
    { id: 'S5', name: '横から腕を上げる', parts: ['肩'], kind: '筋トレ', sc: ['立ったまま'], early: false,
      dose: '10回 × 2セット',
      a: [[F({}), 1500, 300], [F({ a1: [-95, -95], a2: [95, 95] }), 1500, 800]],
      steps: ['腕をのばしたまま、横から肩の高さまで上げます', 'ゆっくり下ろします'],
      care: '肩の高さより上げなくて大丈夫です。痛みが出るときは高さを下げます',
      why: '肩の横の筋肉をきたえ、腕を上げる動きを楽にします（Littlewood 2012）' },

    // ---------- 背中 ----------
    { id: 'B1', name: '背中を丸める・反らす（四つばい）', parts: ['背中', '腰'], kind: '動かす', sc: ['寝る前', '運動の前'], early: true,
      dose: '10回', props: ['mat'],
      a: [[Q({ y: 98, t: 250, h: 230, face: 0 }), 1500, 600], [Q({ y: 106, t: 258, h: 278, face: 60 }), 1500, 600]],
      steps: ['四つばいになり、手は肩の下、ひざは腰の下に置きます', '息をはきながら背中を丸め、おへそをのぞきます', '息をすいながら背中をゆっくり反らし、前を見ます'],
      care: '痛みの出ない範囲で。反らすときに腰に痛みが出る方は、丸める方だけにします',
      why: '背骨をやさしく動かす運動で、腰・背中のこわばりを和らげます（Hayden 2021）' },
    { id: 'B2', name: '座って背中のばし', parts: ['背中', '首・肩'], kind: 'ストレッチ', sc: ['座ったまま', '仕事の合間'], early: true,
      dose: '10秒 × 3〜5回', props: ['chair'],
      a: [[C({}), 1200, 300], [C({ t: 186, h: 190, face: 100, a1: [178, 178], a2: [176, 176] }), 1500, 3000]],
      steps: ['いすに浅く座り、両手を組みます', '手のひらを天井に向けて、腕と背中を上へのばします', '10秒止めて、力を抜きます'],
      care: '腰を反らしすぎないように。肩が痛いときは、上げられる高さまで',
      why: '同じ姿勢が続いたら、こまめに体を動かすのがよいとされています（O\'Sullivan 2018）' },
    { id: 'B3', name: 'うつ伏せで肘をつく', parts: ['背中', '腰'], kind: 'ストレッチ', sc: ['寝たまま', '寝る前'], early: false,
      dose: '30秒〜1分 × 2〜3回', props: ['mat'],
      a: [[P({}), 1200, 400], [P({ t: 252, h: 238, face: 30, a1: [0, 268], a2: [4, 268], x: 114 }), 1600, 4000]],
      steps: ['うつ伏せになります', '肘を肩の下について、上半身をゆっくり起こします', '腰の力を抜いて、そのまま止めます'],
      care: '脚にしびれや痛みが広がるときは中止します。腰が痛む方は起こす高さを低くします',
      why: '反らす方向で楽になる腰痛には、この姿勢がよく使われます（McKenzie 法。Surkitt 2012）' },
    { id: 'B4', name: 'お祈りのポーズ（背中・腰をのばす）', parts: ['背中', '腰', '肩'], kind: 'ストレッチ', sc: ['寝る前'], early: true,
      dose: '20〜30秒 × 2〜3回', props: ['mat'],
      a: [[Q({}), 1200, 300], [Q({ x: 150, y: 118, t: 244, h: 248, face: 340, a1: [252, 255], a2: [250, 252], l1: [325, 90, 90], l2: [328, 90, 90] }), 1800, 4000]],
      steps: ['四つばいから、お尻をかかとの方へゆっくり引きます', '腕は前にのばしたまま、頭を下げて力を抜きます', 'ゆっくり呼吸をしながら止めます'],
      care: 'ひざが痛いときは、ひざの下にクッションを置きます',
      why: '背中と腰をやさしくのばし、力を抜く姿勢です（Garber 2011）' },

    // ---------- 腰 ----------
    { id: 'L1', name: '歩く', parts: ['腰', '全身', 'ひざ'], kind: '有酸素', sc: ['立ったまま'], early: true,
      dose: '1日10〜30分。少しずつのばす',
      a: [[S({ a1: [-22, 0], a2: [24, 40], l1: [22, -6, 100], l2: [-18, -30, 60] }), 550, 0], [S({ a1: [24, 40], a2: [-22, 0], l1: [-18, -30, 60], l2: [22, -6, 100] }), 550, 0]],
      steps: ['痛みの出ない速さで歩きます', '慣れたら、少しずつ時間や距離をのばします'],
      care: '脚のしびれが強くなるときは、休んでから続けてください',
      why: '長引く腰痛は、歩くなどの運動を続けると痛みと動きが良くなります（Hayden 2021）。歩くことは腰痛の再発も減らしました（Pocovi 2024 Lancet）' },
    { id: 'L2', name: 'ひざ抱え', parts: ['腰', 'お尻・股関節'], kind: 'ストレッチ', sc: ['寝たまま', '寝る前'], early: true,
      dose: '20〜30秒 × 2〜3回', props: ['mat'],
      a: [[U({ l1: [140, 50, 140], l2: [140, 50, 140] }), 1200, 300], [U({ l1: [225, 70, 140], l2: [140, 50, 140], a1: [130, 220] }), 1500, 4000]],
      steps: ['あお向けで両ひざを立てます', '片方のひざを両手で胸に引き寄せ、そのまま止めます', '反対の脚も同じように'],
      care: 'お尻や脚にしびれが出たら中止してください',
      why: '腰とお尻をやさしくのばします。痛みを減らす効果は、筋トレや歩くことの方がはっきりしています（Hayden 2021）' },
    { id: 'L3', name: 'お尻上げ（ブリッジ）', parts: ['腰', 'お尻・股関節', 'ひざ'], kind: '筋トレ', sc: ['寝たまま'], early: false,
      dose: '10回 × 2〜3セット', props: ['mat'],
      a: [[U({ l1: [140, 50, 140], l2: [138, 48, 140] }), 1200, 300], [U({ y: 118, t: 282, h: 275, l1: [118, 30, 140], l2: [116, 28, 140] }), 1400, 2000]],
      steps: ['あお向けでひざを立てます', 'お尻をしめて、肩からひざが一直線になるまでお尻を上げます', '2秒止めて、ゆっくり下ろします'],
      care: '腰を反らしすぎないように。お尻の力で上げます',
      why: 'お尻と体幹の筋トレは、腰痛の痛みと生活の支障を減らします（Hayden 2021）' },
    { id: 'L4', name: '手足のばし（バードドッグ）', parts: ['腰', '背中'], kind: '筋トレ', sc: ['寝る前'], early: false,
      dose: '左右交互に10回 × 2セット', props: ['mat'],
      a: [[Q({}), 1200, 300], [Q({ a2: [262, 265], l2: [88, 90, 60] }), 1400, 3000]],
      steps: ['四つばいになります', '右手を前に、左脚を後ろに、床と平行になるまでのばします', '3秒止めて戻し、反対も'],
      care: '腰が反ったり、体が傾いたりしない高さまでにします',
      why: '体幹を安定させる運動で、腰痛に効果があります（Hayden 2021、Saragiotto 2016）' },
    { id: 'L5', name: 'お腹の力を入れる（ドローイン）', parts: ['腰'], kind: '筋トレ', sc: ['寝たまま', '座ったまま', '仕事の合間'], early: true,
      dose: '10秒 × 10回', props: ['mat'],
      a: [[U({ l1: [140, 50, 140], l2: [138, 48, 140], belly: 4 }), 1200, 300], [U({ l1: [140, 50, 140], l2: [138, 48, 140], belly: -2 }), 1200, 5000]],
      steps: ['あお向けでひざを立てます', '息をはきながら、おへそを背中の方へ軽く引きこみます', '呼吸は止めずに10秒キープします'],
      care: '息を止めないでください。強く力む必要はありません（3割くらいの力）',
      why: '体幹の筋肉を働かせる運動で、腰痛の痛みを減らします（Saragiotto 2016 Cochrane）' },
    { id: 'L6', name: 'ひざつきプランク', parts: ['腰', '全身'], kind: '筋トレ', sc: ['寝る前'], early: false,
      dose: '15〜30秒 × 3回', props: ['mat'],
      a: [[P({ t: 258, h: 260, face: 10, a1: [0, 268], a2: [4, 268], l1: [118, 90, 90], l2: [116, 88, 90], y: 118, x: 118 }), 1200, 500], [P({ t: 260, h: 262, face: 10, a1: [0, 268], a2: [4, 268], l1: [92, 72, 90], l2: [90, 70, 90], y: 118, x: 118 }), 1200, 4000]],
      steps: ['うつ伏せから、肘を肩の下について、ひざをつきます', 'お尻を上げて、頭からひざまで一直線にします', 'お腹に力を入れたまま止めます'],
      care: '腰が反ったり、お尻が上がりすぎたりしないように',
      why: '体幹全体の筋トレで、腰痛の予防と改善に使われます（Steffens 2016）' },
    { id: 'L7', name: '骨盤を前後に動かす（座って）', parts: ['腰'], kind: '動かす', sc: ['座ったまま', '仕事の合間'], early: true,
      dose: '10回', props: ['chair'],
      a: [[C({ t: 168, h: 176 }), 1300, 300], [C({ t: 186, h: 182 }), 1300, 300]],
      steps: ['いすに浅く座ります', '骨盤を後ろに倒して背中を丸め、次に骨盤を前に起こして背すじをのばします', 'ゆっくり前後にくり返します'],
      care: '痛みの出ない範囲で、小さな動きから始めます',
      why: '座りっぱなしの腰のこわばりを和らげます。こまめに姿勢を変えることが大事です（O\'Sullivan 2018）' },

    // ---------- お尻・股関節 ----------
    { id: 'H1', name: '太もも前のストレッチ（立って）', parts: ['お尻・股関節', 'ひざ'], kind: 'ストレッチ', sc: ['立ったまま', '運動の前'], early: false,
      dose: '20〜30秒 × 左右2回', props: ['wallR'],
      a: [[S({ x: 96, a1: [90, 90] }), 1200, 300], [S({ x: 96, a1: [90, 90], a2: [-30, -60], l2: [-14, 175, 220] }), 1500, 4000]],
      steps: ['壁に手をついて立ちます', '片方の足首を後ろでつかみ、かかとをお尻に近づけます', '太ももの前がのびたら止めます。反対も'],
      care: 'ひざが痛いときは、足首にタオルをかけて引きます。腰を反らさないように',
      why: '太もも前がかたいと、ひざや腰に負担がかかりやすくなります（Garber 2011）' },
    { id: 'H2', name: '脚のつけ根のストレッチ（片ひざ立ち）', parts: ['お尻・股関節', '腰'], kind: 'ストレッチ', sc: ['運動の前'], early: false,
      dose: '20〜30秒 × 左右2回', props: ['mat'],
      a: [[S({ x: 96, y: 98, l1: [82, -2, 90], l2: [-6, 90, 90], a1: [60, 20], a2: [50, 20] }), 1200, 300], [S({ x: 104, y: 100, l1: [96, -12, 90], l2: [-28, 74, 90], a1: [60, 20], a2: [50, 20] }), 1500, 4000]],
      steps: ['片ひざを床について、反対の脚を前に出します', '背すじをのばしたまま、体を少し前へ移します', '後ろの脚のつけ根の前がのびたら止めます。反対も'],
      care: 'ひざの下にタオルやクッションを。腰を反らさないように',
      why: '座っている時間が長いと、脚のつけ根の前がかたくなりやすいです（Garber 2011）' },
    { id: 'H3', name: 'お尻のストレッチ（あお向け）', parts: ['お尻・股関節', '腰'], kind: 'ストレッチ', sc: ['寝たまま', '寝る前'], early: true,
      dose: '20〜30秒 × 左右2回', props: ['mat'],
      a: [[U({ l1: [140, 50, 140], l2: [140, 50, 140] }), 1200, 300], [U({ l1: [200, 100, 140], l2: [195, 60, 140], a1: [150, 200], a2: [150, 200] }), 1600, 4000]],
      steps: ['あお向けでひざを立て、片方の足首を反対のひざにのせます', '下の脚の太もも裏を両手で持ち、胸の方へ引き寄せます', 'お尻がのびたら止めます。反対も'],
      care: 'ひざや股関節に痛みが出るときは、引く量を少なくします',
      why: 'お尻のかたさを和らげます（Garber 2011）' },
    { id: 'H4', name: '横向きで脚上げ', parts: ['お尻・股関節', 'ひざ', '腰'], kind: '筋トレ', sc: ['寝たまま'], early: false,
      dose: '10回 × 2セット（左右）', props: ['mat'],
      a: [[F({ x: 108, y: 128, t: 270, h: 270, a1: [96, 96], a2: [268, 200], l1: [92, 92, 182], l2: [90, 90, 180] }), 1200, 300], [F({ x: 108, y: 128, t: 270, h: 270, a1: [96, 96], a2: [268, 200], l1: [122, 122, 212], l2: [90, 90, 180] }), 1400, 1500]],
      steps: ['横向きに寝て、下の腕を枕にします', '上の脚をのばしたまま、かかとから斜め後ろへ上げます', 'ゆっくり下ろします。反対も'],
      care: '体が後ろに倒れないように。腰が痛むときは高さを低く',
      why: 'お尻の横の筋肉は、歩く・片脚で立つときに骨盤を支えます。ひざ・腰の痛みに使われる筋トレです（van der Heijden 2015）' },
    { id: 'H5', name: '貝のポーズ（クラムシェル）', parts: ['お尻・股関節', 'ひざ'], kind: '筋トレ', sc: ['寝たまま'], early: true,
      dose: '15回 × 2セット（左右）', props: ['mat'],
      a: [[F({ x: 108, y: 128, t: 270, h: 270, a1: [96, 96], a2: [268, 200], l1: [128, 52, 140], l2: [124, 48, 136] }), 1200, 300], [F({ x: 108, y: 128, t: 270, h: 270, a1: [96, 96], a2: [268, 200], l1: [168, 66, 150], l2: [124, 48, 136] }), 1200, 1500]],
      steps: ['横向きに寝て、ひざを軽く曲げます', 'かかとはつけたまま、上のひざを開きます', 'ゆっくり閉じます。反対も'],
      care: '骨盤が後ろに倒れないように。小さく開くだけで大丈夫です',
      why: 'お尻の横の筋肉をきたえる、痛みが強い時期からできる運動です（van der Heijden 2015）' },

    // ---------- ひざ ----------
    { id: 'K1', name: 'タオルつぶし', parts: ['ひざ'], kind: '筋トレ', sc: ['寝たまま', '座ったまま'], early: true,
      dose: '5秒 × 10回', props: ['mat', 'towelK'],
      a: [[U({ t: 240, h: 245, face: 120, y: 128, x: 100, a1: [20, 20], a2: [16, 16], l1: [92, 92, 170], l2: [100, 40, 150] }), 1000, 300], [U({ t: 240, h: 245, face: 120, y: 128, x: 100, a1: [20, 20], a2: [16, 16], l1: [90, 90, 160], l2: [100, 40, 150] }), 600, 5000]],
      steps: ['脚をのばして座り、ひざの下に丸めたタオルを置きます', 'ひざの裏でタオルをつぶすように、太ももに力を入れます', '5秒止めて、力を抜きます'],
      care: 'つま先を天井に向けたまま行います',
      why: '太もも前の筋肉（大腿四頭筋）の筋トレは、ひざの痛みを減らします（Fransen 2015 Cochrane）' },
    { id: 'K2', name: 'いすから立ち上がる', parts: ['ひざ', '腰', 'お尻・股関節', '全身'], kind: '筋トレ', sc: ['座ったまま', '仕事の合間'], early: false,
      dose: '10回 × 2セット', props: ['chair'],
      a: [[C({ t: 150, h: 160, a1: [60, 120], a2: [56, 116] }), 1000, 200], [S({ x: 112, a1: [60, 120], a2: [56, 116] }), 1400, 600], [C({ t: 150, h: 160, a1: [60, 120], a2: [56, 116] }), 1600, 400]],
      steps: ['いすに浅く座り、足を少し引きます', '体を前に倒して、手を使わずに立ち上がります', 'ゆっくり座ります（お尻がいすにつくまで3秒）'],
      care: 'ひざが内側に入らないように。むずかしいときは手を太ももにそえます',
      why: '立ち上がる動きの練習は、脚の力と生活の動きを良くします（Fransen 2015）' },
    { id: 'K3', name: '浅いスクワット', parts: ['ひざ', 'お尻・股関節'], kind: '筋トレ', sc: ['立ったまま', '運動の前'], early: false,
      dose: '10回 × 2〜3セット', props: ['chairB'],
      a: [[S({ a1: [80, 90], a2: [76, 86] }), 1200, 200], [S({ y: 86, x: 94, t: 162, h: 170, l1: [62, -20, 90], l2: [58, -24, 90], a1: [86, 90], a2: [82, 86] }), 1600, 800]],
      steps: ['足を肩はばに開いて立ちます', 'いすに座るように、お尻を後ろに引きながらひざを曲げます', 'ひざが痛くない深さまでで止め、ゆっくり立ちます'],
      care: 'ひざがつま先より内側に入らないように。うしろにいすを置くと安心です',
      why: '脚の筋トレは、ひざの痛みと動きを良くします（Fransen 2015）' },
    { id: 'K4', name: '座ってひざのばし', parts: ['ひざ'], kind: '筋トレ', sc: ['座ったまま', '仕事の合間'], early: true,
      dose: '5秒 × 10回（左右）', props: ['chair'],
      a: [[C({}), 1200, 300], [C({ l1: [92, 88, 170] }), 1200, 5000]],
      steps: ['いすに座ります', '片方のひざをのばして、つま先を天井に向けます', '5秒止めて、ゆっくり下ろします。反対も'],
      care: 'ひざに痛みが出るときは、のばす角度を小さくします',
      why: '太もも前の筋トレで、ひざの痛みを減らします（Fransen 2015）' },
    { id: 'K5', name: '太もも裏のストレッチ（座って）', parts: ['ひざ', '腰', 'お尻・股関節'], kind: 'ストレッチ', sc: ['座ったまま', '仕事の合間'], early: true,
      dose: '20〜30秒 × 左右2回', props: ['chair'],
      a: [[C({ l1: [92, 92, 170] }), 1200, 300], [C({ t: 140, h: 145, face: 110, l1: [92, 92, 170], a1: [70, 80], a2: [66, 76] }), 1500, 4000]],
      steps: ['いすに浅く座り、片脚をのばしてかかとを床につけます', '背すじをのばしたまま、体を前に倒します', '太ももの裏がのびたら止めます。反対も'],
      care: '背中を丸めず、脚のつけ根から倒します。しびれが出たら中止',
      why: '太もも裏のかたさを和らげます（Garber 2011）' },
    { id: 'K6', name: '台にのぼる（ステップアップ）', parts: ['ひざ', 'お尻・股関節'], kind: '筋トレ', sc: ['立ったまま'], early: false,
      dose: '10回 × 2セット（左右）', props: ['step'],
      a: [[S({ x: 92, l1: [58, 12, 90], a1: [-10, 0] }), 1000, 400], [S({ x: 132, y: 56, t: 176, l1: [2, 0, 90], l2: [-22, -40, 60], a1: [14, 10] }), 1400, 600]],
      steps: ['低い台（階段の1段目）の前に立ちます', '片足を台にのせ、その脚の力でのぼります', 'ゆっくり下ります。反対の脚も'],
      care: '手すりや壁につかまって行います。ひざが内側に入らないように',
      why: '階段の上り下りの練習になり、脚の力をつけます（Fransen 2015）' },
    { id: 'K7', name: '寝て脚上げ', parts: ['ひざ'], kind: '筋トレ', sc: ['寝たまま'], early: true,
      dose: '10回 × 2セット（左右）', props: ['mat'],
      a: [[U({ l2: [140, 50, 140] }), 1200, 300], [U({ l1: [130, 130, 220], l2: [140, 50, 140] }), 1500, 2000]],
      steps: ['あお向けで、片ひざを立てます', '反対の脚をのばしたまま、立てたひざの高さまで上げます', '2秒止めて、ゆっくり下ろします'],
      care: 'ひざが曲がらないように、太ももに力を入れたまま上げます',
      why: 'ひざを曲げずに太ももをきたえられるので、痛みが強い時期から使えます（Fransen 2015）' },

    // ---------- 足首・足 ----------
    { id: 'A1', name: '足首を回す・字を書く', parts: ['足首・足'], kind: '動かす', sc: ['座ったまま', '寝たまま', '仕事の合間'], early: true,
      dose: '10回ずつ', props: ['chair'],
      a: [[C({ l1: [92, 88, 130] }), 500, 0], [C({ l1: [92, 88, 175] }), 500, 0], [C({ l1: [92, 88, 210] }), 500, 0], [C({ l1: [92, 88, 175] }), 500, 0]],
      steps: ['いすに座って片脚をのばします', '足首を大きく回します（内回し・外回し）', '慣れたら、足の指で空中に「あいうえお」を書きます'],
      care: '痛みの出ない範囲で',
      why: '捻挫のあとは早めに足首を動かすと、回復が早いことがわかっています（Doherty 2017）' },
    { id: 'A2', name: '片脚立ち', parts: ['足首・足', 'ひざ', 'お尻・股関節'], kind: 'バランス', sc: ['立ったまま', '仕事の合間'], early: false,
      dose: '30秒 × 左右3回', props: ['wallR'],
      a: [[S({ x: 96, a1: [60, 70] }), 1200, 300], [S({ x: 96, a1: [60, 70], l2: [60, 0, 90] }), 1200, 5000]],
      steps: ['壁や机の近くに立ち、すぐつかまれるようにします', '片方の足を上げ、30秒立ちます', 'できたら目を閉じる・やわらかいクッションの上で、とむずかしくします'],
      care: 'ふらついたら、すぐ壁につかまってください',
      why: '足首の捻挫のあと、バランスの練習をすると再発が約3分の1減りました（Hupperets 2009 BMJ）' },
    { id: 'A3', name: 'かかと上げ', parts: ['足首・足', 'ひざ'], kind: '筋トレ', sc: ['立ったまま', '仕事の合間'], early: false,
      dose: '15回 × 2〜3セット', props: ['wallR'],
      a: [[S({ x: 96, a1: [60, 70] }), 1000, 200], [S({ x: 96, y: S({}).y - 9, a1: [60, 70], l1: [2, 0, 140], l2: [-2, 0, 140] }), 1000, 1000]],
      steps: ['壁に軽く手をついて立ちます', 'かかとを上げて、つま先立ちになります', 'ゆっくり下ろします'],
      care: 'アキレス腱が痛むときは、回数を減らします',
      why: 'ふくらはぎの筋トレで、歩く・立つが楽になります（Garber 2011）' },
    { id: 'A4', name: 'ふくらはぎのストレッチ（壁）', parts: ['足首・足', 'ひざ'], kind: 'ストレッチ', sc: ['立ったまま', '運動の前'], early: false,
      dose: '20〜30秒 × 左右2回', props: ['wallR'],
      a: [[S({ x: 104, a1: [90, 90], a2: [86, 86] }), 1200, 300], [S({ x: 104, t: 196, h: 196, a1: [110, 100], a2: [106, 96], l1: [16, 30, 90], l2: [-28, -28, 90] }), 1500, 4000]],
      steps: ['壁に両手をつき、片脚を後ろに引きます', '後ろの脚のかかとを床につけたまま、体を前に出します', 'ふくらはぎがのびたら止めます。反対も'],
      care: 'かかとが浮かないように',
      why: 'ふくらはぎのかたさは、足首の動きを小さくします（Garber 2011）' },
    { id: 'A5', name: 'タオルを足の指でたぐる', parts: ['足首・足'], kind: '筋トレ', sc: ['座ったまま'], early: true,
      dose: '1〜2分', props: ['chair', 'towelF'],
      a: [[C({ l1: [90, 0, 90] }), 700, 0], [C({ l1: [90, 0, 70] }), 700, 0]],
      steps: ['いすに座り、床に置いたタオルの上に足をのせます', '足の指でタオルをつかんで、手前にたぐり寄せます'],
      care: '足の裏がつるときは、休みながら',
      why: '足の指と足の裏の筋肉をきたえ、立つ・歩くを安定させます（McKeon 2015）' },
    { id: 'A6', name: 'つま先上げ', parts: ['足首・足'], kind: '筋トレ', sc: ['座ったまま', '立ったまま'], early: true,
      dose: '15回 × 2セット', props: ['chair'],
      a: [[C({}), 800, 200], [C({ l1: [90, 2, 125], l2: [88, -2, 125] }), 800, 1000]],
      steps: ['いすに座ります', 'かかとをつけたまま、つま先を上げます', 'ゆっくり下ろします'],
      care: 'すねの前が疲れたら休みます',
      why: 'すねの前の筋肉をきたえ、つまずきを減らします（Garber 2011）' },

    // ---------- 全身・有酸素 ----------
    { id: 'W1', name: 'その場で足ぶみ', parts: ['全身', 'ひざ'], kind: '有酸素', sc: ['立ったまま', '仕事の合間', '運動の前'], early: true,
      dose: '1〜3分',
      a: [[S({ a1: [-20, 10], a2: [20, 60], l1: [60, -10, 90], l2: [0, 0, 90] }), 450, 0], [S({ a1: [20, 60], a2: [-20, 10], l1: [0, 0, 90], l2: [60, -10, 90] }), 450, 0]],
      steps: ['その場で、ももを軽く上げて足ぶみします', '腕も一緒に振ります'],
      care: 'ひざや腰が痛むときは、ももを上げる高さを低くします',
      why: '座りっぱなしを短く区切ると、体への負担が減ります（WHO 2020 身体活動ガイドライン）' },
    { id: 'W2', name: '全身のびのび', parts: ['全身', '背中', '肩'], kind: 'ストレッチ', sc: ['立ったまま', '仕事の合間', '運動の前'], early: true,
      dose: '10秒 × 3回',
      a: [[S({}), 1200, 300], [S({ y: S({}).y - 6, a1: [180, 180], a2: [178, 178], l1: [2, 0, 140], l2: [-2, 0, 140] }), 1500, 3000]],
      steps: ['両手を組んで、頭の上へまっすぐのばします', 'つま先立ちになって、体全体を上へのばします', '力を抜いて戻します'],
      care: 'ふらつくときは、かかとをつけたままで',
      why: '同じ姿勢が続いたら、体を大きく動かすのがよいとされています（O\'Sullivan 2018）' },

    // ---------- 呼吸・リラックス ----------
    { id: 'R1', name: 'お腹で呼吸する', parts: ['全身', '首・肩', '腰'], kind: '呼吸・リラックス', sc: ['寝たまま', '寝る前', '座ったまま'], early: true,
      dose: '5分（5秒すって・5秒はく）', props: ['mat'],
      a: [[U({ l1: [140, 50, 140], l2: [138, 48, 140], belly: -1, a1: [120, 270] }), 5000, 0], [U({ l1: [140, 50, 140], l2: [138, 48, 140], belly: 5, a1: [120, 270] }), 5000, 0]],
      steps: ['あお向けでひざを立て、お腹に手をのせます', '鼻からゆっくり息をすって、お腹をふくらませます', '口からゆっくりはいて、お腹をしぼませます'],
      care: '苦しくならないペースで。めまいがしたら普通の呼吸に戻します',
      why: 'ゆっくりした呼吸は、体の緊張を和らげ、痛みの感じ方を和らげる助けになります（Zaccaro 2018）' },
    { id: 'R2', name: '力を入れて、ぬく', parts: ['首・肩', '全身'], kind: '呼吸・リラックス', sc: ['座ったまま', '寝る前', '仕事の合間'], early: true,
      dose: '5回', props: ['chair'],
      a: [[C({ a1: [30, 150], a2: [26, 146] }), 1000, 5000], [C({ a1: [10, 40], a2: [6, 36] }), 1000, 5000]],
      steps: ['手をにぎり、肩を上げて、5秒ぎゅっと力を入れます', 'ストンと力をぬいて、10秒ゆったりします', '体の力がぬけた感じを味わいます'],
      care: '痛いところには強く力を入れないでください',
      why: '力を入れてからぬく方法（漸進的筋弛緩法）は、緊張や不安を和らげます（Toussaint 2021）' },

    // ---------- 生活のコツ ----------
    { id: 'T1', name: '座り方：骨盤を起こし、こまめに動く', parts: ['腰', '首・肩', '背中'], kind: '生活のコツ', sc: ['座ったまま', '仕事の合間'], early: true,
      dose: '30分に1回は立つ・姿勢を変える', props: ['chair', 'desk'],
      a: [[C({ t: 160, h: 165, face: 110, a1: [60, 100], a2: [56, 96] }), 1500, 1500], [C({ t: 180, h: 180, a1: [40, 95], a2: [36, 92] }), 1500, 2500]],
      steps: ['いすに深く座り、骨盤を起こすと背すじが自然にのびます', 'ただし「正しい姿勢」を長く続けるより、こまめに姿勢を変える方が大事です', '30分に1回は立つ、肩を回すなど、少し動きます'],
      care: 'よい姿勢でも、同じ姿勢を長く続けると疲れます',
      why: '腰痛を防ぐ1つの正しい座り方はなく、楽な姿勢をいろいろ変えるのがよいとされています（O\'Sullivan 2018）' },
    { id: 'T2', name: '物の持ち上げ方：近くで、脚も使う', parts: ['腰'], kind: '生活のコツ', sc: ['立ったまま'], early: true,
      dose: '重い物を持つとき', props: ['box'],
      a: [[S({ x: 92 }), 1200, 300], [S({ x: 92, y: 98, t: 150, h: 160, face: 110, l1: [70, -30, 90], l2: [66, -34, 90], a1: [30, 30], a2: [26, 26] }), 1500, 1500]],
      steps: ['荷物に近づいて、足を開いて立ちます', 'ひざと股関節を曲げて、荷物を体に近づけて持ちます', '体をひねらずに、脚の力も使って立ちます'],
      care: '「腰を曲げてはいけない」わけではありません。重い物ほど体の近くで持つのがコツです',
      why: '持ち上げ方を教えるだけでは腰痛は防げないとされています（Verbeek 2011 Cochrane）。こわがらず、体の近くで・自分に合った方法で持つことが大事です' },
    { id: 'T3', name: '寝方：横向きで、ひざの間にクッション', parts: ['腰', 'お尻・股関節', '首・肩'], kind: '生活のコツ', sc: ['寝る前'], early: true,
      dose: '眠りにくいとき', props: ['bed', 'pillowK'],
      a: [[F({ x: 108, y: 126, t: 270, h: 268, a1: [100, 70], a2: [268, 200], l1: [120, 50, 130], l2: [114, 44, 124] }), 3000, 3000], [F({ x: 108, y: 126, t: 270, h: 268, a1: [100, 70], a2: [268, 200], l1: [121, 51, 131], l2: [114, 44, 124] }), 3000, 3000]],
      steps: ['横向きに寝て、ひざを軽く曲げます', 'ひざの間にクッションをはさむと、腰とお尻が楽になることがあります', 'あお向けなら、ひざの下にクッションを入れます'],
      care: '楽な姿勢は人によって違います。痛みが楽になる姿勢を選んでください',
      why: '腰痛に最もよい寝方は決まっていません。痛みの少ない姿勢で眠れることが大事です（院の目安）' },
    { id: 'T4', name: '冷やす？温める？', parts: ['全身', '腰', 'ひざ', '足首・足', '首・肩', '肩'], kind: '生活のコツ', sc: ['寝る前'], early: true,
      dose: 'ケガのすぐあと：冷やす（15〜20分）／長引く痛み・こわばり：温める', props: ['icon'],
      a: [[S({}), 1000, 2000], [S({ a1: [40, 120] }), 1000, 2000]],
      steps: ['ぶつけた・ひねったなど、ケガをしてすぐ（腫れ・熱がある）は、氷をタオルで包んで15〜20分冷やします', '長引く痛みや、こわばりには、温めると楽になることが多いです（入浴・温かいタオル）', 'どちらでも、楽になる方を選んで大丈夫です'],
      care: '冷やしすぎ（20分以上）・温めすぎ（低温やけど）に気をつけてください。腫れが強い・しびれがあるときは受診を',
      why: '急な腰痛は、温めると短い期間の痛みが和らぎます（French 2006 Cochrane）。ケガ直後の冷却は痛みを和らげますが、回復を早めるかははっきりしていません（Bleakley 2004）' }
  ];

  // ===== 小道具 =====
  function propSvg(k) {
    const pc = 'class="ud-pr"';
    switch (k) {
      case 'chair': return '<path d="M70 109 H112 M74 109 V142 M108 109 V142 M70 109 V62" ' + pc + '/>';
      case 'chairB': return '<path d="M62 109 H96 M66 109 V142 M92 109 V142 M62 109 V66" class="ud-pr2"/>';
      case 'desk': return '<path d="M128 98 H190 M134 98 V142 M184 98 V142" ' + pc + '/>';
      case 'wallR': return '<path d="M172 20 V142" class="ud-wall"/>';
      case 'wallL': return '<path d="M48 20 V142" class="ud-wall"/>';
      case 'tableR': return '<path d="M138 96 H192 M144 96 V142 M186 96 V142" ' + pc + '/>';
      case 'mat': return '<rect x="20" y="139" width="170" height="4" rx="2" class="ud-mat"/>';
      case 'bed': return '<rect x="22" y="132" width="168" height="10" rx="4" class="ud-mat"/>';
      case 'step': return '<rect x="120" y="125" width="58" height="17" rx="2" class="ud-box"/>';
      case 'box': return '<rect x="128" y="124" width="22" height="18" rx="2" class="ud-box"/>';
      case 'towelK': return '<ellipse cx="134" cy="134" rx="9" ry="5" class="ud-towel"/>';
      case 'towelF': return '<rect x="110" y="139" width="40" height="3.5" rx="1.5" class="ud-towel"/>';
      case 'pillowK': return '<ellipse cx="136" cy="112" rx="7" ry="5" class="ud-towel"/><ellipse cx="52" cy="128" rx="16" ry="6" class="ud-towel"/>';
      case 'icon': return '<g transform="translate(150,36)"><rect x="-14" y="-12" width="28" height="24" rx="6" class="ud-ice"/><path d="M-6 -4 l6 6 l6 -6" class="ud-icel"/></g><g transform="translate(150,82)"><path d="M-10 6 q5 -10 0 -18 M0 6 q5 -10 0 -18 M10 6 q5 -10 0 -18" class="ud-heat"/></g>';
      default: return '';
    }
  }

  // ===== 人を描く =====
  function rad(d) { return d * Math.PI / 180; }
  function dir(d) { return [Math.sin(rad(d)), Math.cos(rad(d))]; }
  function add(p, d, len) { const v = dir(d); return [p[0] + v[0] * len, p[1] + v[1] * len]; }
  function f1(n) { return Math.round(n * 10) / 10; }
  function seg(a, b, w, cls) { return '<line x1="' + f1(a[0]) + '" y1="' + f1(a[1]) + '" x2="' + f1(b[0]) + '" y2="' + f1(b[1]) + '" stroke-width="' + w + '" class="' + cls + '"/>'; }
  function dot(p, r, cls) { return '<circle cx="' + f1(p[0]) + '" cy="' + f1(p[1]) + '" r="' + r + '" class="' + cls + '"/>'; }
  function limbArm(sh, a, far) {
    const el = add(sh, a[0], L.ua), ha = add(el, a[1], L.fa);
    const k = far ? 'f' : 'n';
    return seg(sh, el, 9.5, 'ud-sl' + k) + seg(el, ha, 7, 'ud-sk' + k) + dot(add(el, a[1], L.fa + 2), 3.9, 'ud-skd' + k);
  }
  function limbLeg(hp, l, far) {
    const kn = add(hp, l[0], L.th), an = add(kn, l[1], L.sh), to = add(an, l[2], L.ft);
    const k = far ? 'f' : 'n';
    return seg(hp, kn, 13, 'ud-pa' + k) + seg(kn, an, 10.5, 'ud-pa' + k) + seg(an, to, 6.5, 'ud-ft' + k);
  }
  function headSvg(c, face, front) {
    if (front) return dot(c, L.hd + 0.6, 'ud-hair') + dot([c[0], c[1] + 1.2], L.hd - 0.6, 'ud-skd') + dot([c[0] - 3, c[1] + 1], 1.1, 'ud-eye') + dot([c[0] + 3, c[1] + 1], 1.1, 'ud-eye');
    const v = dir(face);
    const sk = [c[0] + v[0] * 1.6, c[1] + v[1] * 1.6];
    return dot(c, L.hd + 0.4, 'ud-hair') + dot(sk, L.hd - 0.8, 'ud-skd') + dot([c[0] + v[0] * (L.hd - 0.2), c[1] + v[1] * (L.hd - 0.2)], 1.8, 'ud-skd') +
      dot([c[0] + v[0] * 4.6 + (v[1] * 2.2), c[1] + v[1] * 4.6 - (v[0] * 2.2)], 1.05, 'ud-eye');
  }
  function bodySvg(p) {
    const hip = [p.x, p.y];
    const neck = add(hip, p.t, L.tr);
    const shd = add(hip, p.t, L.tr - 5 + (p.sh || 0));
    const hc = add(neck, p.h, 5 + L.hd);
    if (p.v === 'f') {
      // 前から：肩はば・腰はばを左右に
      const perp = p.t + 90;
      const shL = add(shd, perp, 13), shR = add(shd, perp, -13), hpL = add(hip, perp, 6.5), hpR = add(hip, perp, -6.5);
      const tor = '<path d="M' + f1(add(hip, perp, 10)[0]) + ' ' + f1(add(hip, perp, 10)[1]) + ' L' + f1(add(shd, perp, 15)[0]) + ' ' + f1(add(shd, perp, 15)[1]) +
        ' L' + f1(add(shd, perp, -15)[0]) + ' ' + f1(add(shd, perp, -15)[1]) + ' L' + f1(add(hip, perp, -10)[0]) + ' ' + f1(add(hip, perp, -10)[1]) + ' Z" class="ud-shirt"/>';
      const pel = seg(add(hip, perp, 8), add(hip, perp, -8), 9, 'ud-pan');
      const neckS = seg(neck, add(neck, p.h, 4), 7, 'ud-skd');
      return limbLeg(hpR, p.l1, false) + limbLeg(hpL, p.l2, false) + pel + tor + limbArm(shR, p.a1, false) + limbArm(shL, p.a2, false) + neckS + headSvg(hc, 0, true);
    }
    const belly = p.belly || 0;
    const mid = add(hip, p.t, L.tr * 0.45);
    const bv = dir(p.t + 90 * (p.face >= 0 ? 1 : 1));
    const front = [mid[0] + bv[0] * (belly), mid[1] + bv[1] * (belly)];
    const torso = '<path d="M' + f1(hip[0]) + ' ' + f1(hip[1]) + ' Q' + f1(front[0]) + ' ' + f1(front[1]) + ' ' + f1(shd[0]) + ' ' + f1(shd[1]) + '" stroke-width="21" class="ud-shirtL"/>';
    return limbArm(shd, p.a2, true) + limbLeg(hip, p.l2, true) + dot(hip, 10.5, 'ud-pann') + torso +
      seg(shd, neck, 7, 'ud-skd') + limbLeg(hip, p.l1, false) + limbArm(shd, p.a1, false) + headSvg(hc, p.face, false);
  }

  // ===== 動かす =====
  function lerpA(a, b, t) { let d = ((b - a + 540) % 360) - 180; if (Math.abs(b - a) > 180 && Math.abs(d) < 1e-6) d = 0; return a + d * t; }
  function lerpPose(a, b, t) {
    if (a.v !== b.v) return t < 0.5 ? a : b;
    const out = { v: a.v, face: lerpA(a.face || 0, b.face || 0, t) };
    ['x', 'y', 'belly', 'sh'].forEach(function (k) { out[k] = (a[k] || 0) + ((b[k] || 0) - (a[k] || 0)) * t; });
    ['t', 'h'].forEach(function (k) { out[k] = lerpA(a[k], b[k], t); });
    ['a1', 'a2', 'l1', 'l2'].forEach(function (k) { out[k] = a[k].map(function (v, i) { return lerpA(v, b[k][i], t); }); });
    return out;
  }
  const ease = function (t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; };
  function poseAt(x, ms) {
    const fr = x.a, n = fr.length;
    let total = 0; fr.forEach(function (f) { total += f[1] + f[2]; });
    let t = ms % total;
    for (let i = 0; i < n; i++) {
      const from = fr[(i - 1 + n) % n][0], to = fr[i][0], mv = fr[i][1], hold = fr[i][2];
      if (t < mv) return lerpPose(from, to, ease(t / mv));
      t -= mv;
      if (t < hold) return to;
      t -= hold;
    }
    return fr[0][0];
  }
  function figInner(x, pose) { return '<path d="M8 ' + FLOOR + ' H192" class="ud-fl"/>' + (x.props || []).map(propSvg).join('') + bodySvg(pose); }

  let STYLE_DONE = false;
  function style() {
    if (STYLE_DONE || typeof document === 'undefined') return;
    STYLE_DONE = true;
    const s = document.createElement('style');
    s.textContent = '' +
      '.ud-fig{width:100%;height:auto;max-height:200px;background:linear-gradient(#f7f5f1,#efebe4);border-radius:10px;display:block}' +
      '.ud-fl{stroke:#cfc8bc;stroke-width:2}.ud-pr{fill:none;stroke:#a89f92;stroke-width:4;stroke-linecap:round}.ud-pr2{fill:none;stroke:#cfc8bc;stroke-width:3;stroke-linecap:round;stroke-dasharray:4 4}' +
      '.ud-wall{stroke:#c9c1b4;stroke-width:6}.ud-mat{fill:#9fc7b6}.ud-box{fill:#d8c3a0;stroke:#b39b74;stroke-width:1.5}.ud-towel{fill:#f2d48a;stroke:#d9b55a;stroke-width:1}' +
      '.ud-ice{fill:#cfe6f5;stroke:#7fb2d4;stroke-width:2}.ud-icel{fill:none;stroke:#7fb2d4;stroke-width:2}.ud-heat{fill:none;stroke:#e8833a;stroke-width:2.5;stroke-linecap:round}' +
      '.ud-fig line{stroke-linecap:round}' +
      '.ud-sln{stroke:#3f7ea3}.ud-slf{stroke:#2f6283}.ud-skn{stroke:#efc19c}.ud-skf{stroke:#d9a983}.ud-skdn,.ud-skd{fill:#efc19c}.ud-skdf{fill:#d9a983}' +
      '.ud-skd{stroke:none}.ud-fig line.ud-skd{stroke:#efc19c}' +
      '.ud-pan{stroke:#3b4049}.ud-pann{fill:#3b4049}.ud-paf{stroke:#2a2e35}.ud-ftn{stroke:#f4f1ec}.ud-ftf{stroke:#dcd7cf}' +
      '.ud-shirt{fill:#3f7ea3}.ud-shirtL{fill:none;stroke:#3f7ea3;stroke-linecap:round}' +
      '.ud-hair{fill:#3a2d25}.ud-eye{fill:#2a2420}' +
      '@media (prefers-color-scheme:dark){.ud-fig{background:linear-gradient(#2b2a27,#23221f)}.ud-fl{stroke:#4a463f}}';
    document.head.appendChild(s);
  }

  /** 図（SVG）。data-ud に運動のIDが入り、UNDOU.animate() で動く */
  function figSvg(id) {
    style();
    const x = LIB.filter(function (y) { return y.id === id; })[0];
    if (!x) return '';
    return '<svg class="ud-fig" viewBox="0 -26 200 176" data-ud="' + x.id + '" role="img" aria-label="' + esc(x.name) + 'の動き">' + figInner(x, x.a[0][0]) + '</svg>';
  }
  /** 動きを止めたい端末向け：はじめ → 動かしたあと の2コマ */
  function figStill(x) {
    const a = x.a[0][0], b = x.a[Math.min(1, x.a.length - 1)][0];
    return '<svg class="ud-fig" viewBox="0 -26 400 176" role="img" aria-label="' + esc(x.name) + '（はじめ → 動かしたあと）"><g>' + figInner(x, a) + '</g><g transform="translate(200,0)">' + figInner(x, b) + '</g>' +
      '<path d="M192 60 h16" stroke="#e8650a" stroke-width="3" marker-end="url(#ud-ah)"/><defs><marker id="ud-ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0 L10 5 L0 10z" fill="#e8650a"/></marker></defs></svg>';
  }
  const RM = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let RAF = 0, VIS = new Set(), IO = null;
  function loop(ts) {
    VIS.forEach(function (el) {
      const x = BYID[el.getAttribute('data-ud')];
      if (!x) return;
      el.innerHTML = figInner(x, poseAt(x, ts + (el.__ofs || 0)));
    });
    RAF = VIS.size ? requestAnimationFrame(loop) : 0;
  }
  /** root の中の図を動かす（見えているものだけ） */
  function animate(root) {
    style();
    const els = (root || document).querySelectorAll('svg[data-ud]');
    if (RM) { els.forEach(function (el) { const x = BYID[el.getAttribute('data-ud')]; if (x) el.outerHTML = figStill(x); }); return; }
    if (!IO && typeof IntersectionObserver === 'function') {
      IO = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) VIS.add(e.target); else VIS.delete(e.target); });
        if (VIS.size && !RAF) RAF = requestAnimationFrame(loop);
      }, { rootMargin: '80px' });
    }
    els.forEach(function (el, i) { el.__ofs = i * 700; if (IO) IO.observe(el); else VIS.add(el); });
    if (!IO && VIS.size && !RAF) RAF = requestAnimationFrame(loop);
  }
  const BYID = {};
  LIB.forEach(function (x) { BYID[x.id] = x; });

  function esc(s) { return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /** 部位（問診の場所のことば）→ この一覧の部位 */
  function partsOf(words) {
    const t = String((words || []).join(' '));
    const out = [];
    const add2 = function (p) { if (out.indexOf(p) < 0) out.push(p); };
    if (/首|うなじ/.test(t)) add2('首・肩');
    if (/肩|腕|五十肩|四十肩/.test(t)) { add2('肩'); add2('首・肩'); }
    if (/背中|肩甲骨|胸/.test(t)) add2('背中');
    if (/腰|骨盤|坐骨/.test(t)) add2('腰');
    if (/お尻|股関節|脚のつけ根|太もも|鼠径/.test(t)) add2('お尻・股関節');
    if (/ひざ|膝/.test(t)) add2('ひざ');
    if (/足首|足|かかと|アキレス|ふくらはぎ|すね/.test(t)) add2('足首・足');
    return out;
  }
  /** おすすめ（部位・時期から）：まず3つ。opt：{ parts:[…], early:bool, n } */
  function recommend(opt) {
    opt = opt || {};
    const ps = opt.parts && opt.parts.length ? opt.parts : ['全身'];
    const n = opt.n || 3;
    const pick = [];
    const okKind = function (x) { return x.kind !== '生活のコツ'; };
    ps.forEach(function (p, pi) {
      const xs = LIB.filter(function (x) { return x.parts[0] === p && okKind(x) && (!opt.early || x.early); })
        .concat(LIB.filter(function (x) { return x.parts.indexOf(p) > 0 && okKind(x) && (!opt.early || x.early); }));
      xs.forEach(function (x) { if (pick.length < n + pi && pick.indexOf(x) < 0) pick.push(x); });
    });
    LIB.filter(function (x) { return x.id === 'L1' || x.id === 'W2'; }).forEach(function (x) { if (pick.length < n && pick.indexOf(x) < 0) pick.push(x); });
    return pick.slice(0, n);
  }

  /** 1つの運動のカード */
  function cardHtml(x, o) {
    o = o || {};
    style(); listStyle();
    return '<article class="ud-card" id="ud-' + x.id + '">' +
      '<h3>' + esc(x.name) + '</h3>' +
      '<p class="ud-tags"><span class="ud-tag k">' + esc(x.kind) + '</span>' + (x.early ? '<span class="ud-tag e">痛みが強い時期も可</span>' : '') + x.sc.slice(0, 2).map(function (s) { return '<span class="ud-tag">' + esc(s) + '</span>'; }).join('') + '</p>' +
      figSvg(x.id) +
      '<p class="ud-dose">' + esc(x.dose) + '</p>' +
      '<ol>' + x.steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>' +
      (x.care ? '<p class="ud-care">注意：' + esc(x.care) + '</p>' : '') +
      (x.why ? '<details class="ud-why"><summary>なぜこれ？（根拠）</summary><p>' + esc(x.why) + '</p></details>' : '') +
      '</article>';
  }

  /** 一覧（部位・種類・場面で探す）を el の中に作る。opt：{ part, early } */
  function mountList(el, opt) {
    style(); listStyle();
    opt = opt || {};
    const st = { part: opt.part && PARTS.indexOf(opt.part) >= 0 ? opt.part : 'すべて', kind: 'すべて', sc: 'すべて', early: !!opt.early };
    function chips(name, list, cur) {
      return '<div class="ud-chips" data-g="' + name + '">' + ['すべて'].concat(list).map(function (v) { return '<button type="button" aria-pressed="' + (v === cur) + '" data-v="' + esc(v) + '">' + esc(v) + '</button>'; }).join('') + '</div>';
    }
    function draw() {
      const xs = LIB.filter(function (x) {
        return (st.part === 'すべて' || x.parts.indexOf(st.part) >= 0) && (st.kind === 'すべて' || x.kind === st.kind) &&
          (st.sc === 'すべて' || x.sc.indexOf(st.sc) >= 0) && (!st.early || x.early);
      });
      el.innerHTML = '<div class="ud-filter"><p class="ud-fl-t">部位</p>' + chips('part', PARTS, st.part) +
        '<p class="ud-fl-t">種類</p>' + chips('kind', KINDS, st.kind) + '<p class="ud-fl-t">場面</p>' + chips('sc', SCENES, st.sc) +
        '<label class="ud-early"><input type="checkbox"' + (st.early ? ' checked' : '') + '> 痛みが強い時期でもできるものだけ</label>' +
        '<p class="ud-count">' + xs.length + '件</p></div>' +
        '<div class="ud-list">' + (xs.length ? xs.map(function (x) { return cardHtml(x); }).join('') : '<p class="ud-empty">当てはまるものがありません。条件をゆるめてください。</p>') + '</div>';
      animate(el);
    }
    el.addEventListener('click', function (e) {
      const b = e.target.closest('.ud-chips button'); if (!b) return;
      st[b.parentNode.getAttribute('data-g')] = b.getAttribute('data-v'); draw();
    });
    el.addEventListener('change', function (e) { if (e.target.closest('.ud-early')) { st.early = e.target.checked; draw(); } });
    draw();
  }
  let LS_DONE = false;
  function listStyle() {
    if (LS_DONE) return; LS_DONE = true;
    const s = document.createElement('style');
    s.textContent = '' +
      '.ud-filter{display:flex;flex-direction:column;gap:4px;margin:0 0 10px}.ud-fl-t{margin:4px 0 0;font-size:12px;font-weight:700;color:var(--fg3,#777)}' +
      '.ud-chips{display:flex;gap:6px;overflow-x:auto;padding:2px 0 4px;-webkit-overflow-scrolling:touch}' +
      '.ud-chips button{flex:0 0 auto;font:inherit;font-size:13px;border:1.5px solid var(--border,#ddd);background:var(--surface,#fff);color:var(--fg,#222);border-radius:999px;padding:5px 12px;min-height:36px;cursor:pointer}' +
      '.ud-chips button[aria-pressed="true"]{background:var(--accent-strong,#e8650a);border-color:var(--accent-strong,#e8650a);color:#fff;font-weight:700}' +
      '.ud-early{display:flex;align-items:center;gap:8px;font-size:13px;margin-top:6px}.ud-early input{width:18px;height:18px;accent-color:var(--accent-strong,#e8650a)}' +
      '.ud-count{margin:2px 0 0;font-size:12px;color:var(--fg3,#777)}' +
      '.ud-list{display:flex;flex-direction:column;gap:12px}' +
      '.ud-card{background:var(--surface,#fff);border:1px solid var(--border,#e4e3e0);border-radius:14px;padding:14px;display:flex;flex-direction:column;gap:8px}' +
      '.ud-card h3{margin:0;font-size:17px}.ud-tags{margin:0;display:flex;gap:6px;flex-wrap:wrap}' +
      '.ud-tag{font-size:11px;font-weight:700;border-radius:999px;padding:1px 9px;background:var(--surface2,#f2f2f0);color:var(--fg2,#555)}' +
      '.ud-tag.k{background:var(--accent-light,#fef0e6);color:var(--accent,#c9560a)}.ud-tag.e{background:var(--green-bg,#e8f6ee);color:var(--green,#1e7a46)}' +
      '.ud-dose{margin:0;font-size:14px;font-weight:700;color:var(--accent,#c9560a)}.ud-card ol{margin:0;padding-left:1.3em;font-size:14px;line-height:1.75}' +
      '.ud-care{margin:0;font-size:13px;color:var(--fg2,#555)}.ud-why{font-size:12.5px;color:var(--fg3,#777)}.ud-why summary{cursor:pointer}.ud-why p{margin:4px 0 0}' +
      '.ud-empty{color:var(--fg3,#777);font-size:14px}';
    document.head.appendChild(s);
  }

  const API = { LIB: LIB, PARTS: PARTS, KINDS: KINDS, SCENES: SCENES, figSvg: figSvg, animate: animate, recommend: recommend, partsOf: partsOf, cardHtml: cardHtml, mountList: mountList, poseAt: poseAt, figInner: figInner };
  if (typeof window !== 'undefined') window.UNDOU = API;
  if (typeof module !== 'undefined') module.exports = API;
})();
