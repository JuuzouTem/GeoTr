import type { UnitDef } from '../types/geometry';
import {
  circumradiusFromTriangle,
  degToRad,
  dist,
  formatTrNumber,
  lineSlope,
  pointToAnalyticLineDistance,
} from '../engine/geometryKernel';

export const GRADE_11_UNITS: UnitDef[] = [
  // =========================================================================
  // 11.2.1. DOĞRUNUN ANALİTİK İNCELENMESİ (24 saat)
  // =========================================================================
  {
    id: '11.2.1',
    grade: 11,
    code: '11.2.1',
    title: 'Doğrunun Analitik İncelenmesi',
    hours: 24,
    available: true,
    kazanimCodes: ['11.2.1.1', '11.2.1.2', '11.2.1.3', '11.2.1.4'],
    forbiddenNotes: [
      'İki doğru arasındaki açının tanjantı, açıortay doğrusu denklemi ve determinantla üçgen alanı yer almaz.',
    ],
    kazanimlar: [
      // 11.2.1.1
      {
        code: '11.2.1.1',
        shortTitle: 'İki Nokta Uzaklığı',
        title: 'Analitik düzlemde iki nokta arasındaki uzaklığı veren bağıntıyı elde ederek problemler çözer.',
        symbolsLatex: '$A(x_1, y_1),\\; |AB| = \\sqrt{(x_2-x_1)^2 + (y_2-y_1)^2}$',
        summary: 'Dik koordinat sisteminde iki nokta arasındaki uzaklık, eksenlere paralel dik kenarlarla kurulan Pisagor bağıntısından doğar.',
        steps: [
          {
            id: '11.2.1.1-explore',
            kazanimCode: '11.2.1.1',
            phase: 'explore',
            title: 'Koordinat Düzleminde Pisagor Köprüsü',
            microPromptLatex:
              '$A$ ve $B$ noktalarını koordinat düzleminde sürükle. Yatay fark $|x_2 - x_1|$ ile dikey fark $|y_2 - y_1|$ dik üçgenin kenarlarını oluştururken $|AB|$ hipotenüsü nasıl değişiyor?',
            scene: {
              id: 'sc_11211_explore',
              viewBoxWorld: { minX: -6, maxX: 6, minY: -4.5, maxY: 4.5 },
              showGrid: true,
              showAxes: true,
              points: [
                { id: 'A', label: 'A', initial: { x: -2, y: -1 }, constraint: { kind: 'free', bounds: { minX: -5, maxX: 5, minY: -3.5, maxY: 3.5 } }, draggable: true, showCoordinates: true, colorRole: 'primary' },
                { id: 'B', label: 'B', initial: { x: 2, y: 2 }, constraint: { kind: 'free', bounds: { minX: -5, maxX: 5, minY: -3.5, maxY: 3.5 } }, draggable: true, showCoordinates: true, colorRole: 'amber' },
                { id: 'H', label: 'C', initial: { x: 2, y: -1 }, constraint: { kind: 'foot_of_perpendicular', from: 'B', lineA: 'A', lineB: 'Ax' }, hidden: true },
                { id: 'Ax', label: '', initial: { x: 5, y: -1 }, constraint: { kind: 'fixed' }, hidden: true },
              ],
              objects: [
                { type: 'segment', id: 's_AB', from: 'A', to: 'B', showLength: true, colorRole: 'amber', strokeWidth: 2.8 },
              ],
            },
            liveReadouts: [
              {
                labelLatex: '$|x_2 - x_1|$',
                compute: (r) => `${formatTrNumber(Math.abs((r.points.B?.x ?? 0) - (r.points.A?.x ?? 0)), 2)} br`,
              },
              {
                labelLatex: '$|y_2 - y_1|$',
                compute: (r) => `${formatTrNumber(Math.abs((r.points.B?.y ?? 0) - (r.points.A?.y ?? 0)), 2)} br`,
              },
              {
                labelLatex: '$|AB|$',
                highlightId: 's_AB',
                compute: (r) => `${formatTrNumber(r.lengths.s_AB ?? 0, 2)} br`,
              },
            ],
            question: {
              kind: 'manipulative_target',
              id: 'mq_11211',
              promptLatex: '$A$ veya $B$ noktasını sürükleyerek iki nokta arasındaki uzaklığı $|AB| = 5\\text{ br}$ olacak şekilde ayarla.',
              evaluate: (r) => {
                const d = r.lengths.s_AB ?? 0;
                const passed = Math.abs(d - 5) <= 0.25;
                return {
                  passed,
                  feedbackLatex: passed
                    ? `Harika! $|AB| = ${formatTrNumber(d, 2)}\\text{ br}$ ile hedef uzaklığı yakaladın.`
                    : `Şu an $|AB| = ${formatTrNumber(d, 2)}\\text{ br}$. Örneğin yatay farkı $3$, dikey farkı $4$ birim yapmayı dene.`,
                };
              },
              hints: [
                { level: 1, highlightIds: ['s_AB'], promptLatex: '$3-4-5$ dik üçgenini koordinat düzleminde kurabilirsin.' },
                { level: 2, highlightIds: ['s_AB'], promptLatex: '$A(-2, -1)$ sabitken $B(2, 2)$ veya $B(1, 3)$ konumlarında uzaklık $5\\text{ br}$ olur.' },
                { level: 3, highlightIds: ['s_AB'], promptLatex: '$|x_2-x_1|=4$ ve $|y_2-y_1|=3$ olduğunda $\\sqrt{4^2 + 3^2} = 5\\text{ br}$ sağlanır.' },
              ],
            },
          },
          {
            id: '11.2.1.1-verify',
            kazanimCode: '11.2.1.1',
            phase: 'verify',
            title: 'İki Nokta Uzaklığı Uygulaması',
            microPromptLatex: 'Verilen koordinatları kullanarak iki nokta arasındaki uzaklığı hesapla.',
            question: {
              kind: 'parametric',
              id: 'pq_11211',
              templateId: 'q_11211_two_point_distance',
              defaultSeed: 11,
            },
          },
        ],
      },

      // 11.2.1.2
      {
        code: '11.2.1.2',
        shortTitle: 'Oranlı Bölme ve G',
        title: 'Bir doğru parçasını belli bir oranda (içten veya dıştan) bölen noktanın koordinatlarını hesaplar.',
        symbolsLatex: '$C \\in [AB],\\; \\frac{|AC|}{|CB|} = \\frac{m}{n},\\; G\\left(\\frac{x_1+x_2+x_3}{3},\\frac{y_1+y_2+y_3}{3}\\right)$',
        summary: 'Doğrusal oranlama ile orta nokta, içten/dıştan bölme ve üçgenin ağırlık merkezi koordinatları elde edilir.',
        steps: [
          {
            id: '11.2.1.2-explore',
            kazanimCode: '11.2.1.2',
            phase: 'explore',
            title: 'Oranlı Bölme Sürgüsü',
            microPromptLatex:
              'Oran sürgüsünü ($t = \\frac{|AC|}{|AB|}$) kaydırarak $C$ noktasının $[AB]$ üzerinde nasıl ilerlediğini izle. $t = 0{,}5$ olduğunda orta noktaya ulaştığını fark et.',
            scene: {
              id: 'sc_11212_explore',
              viewBoxWorld: { minX: -5.5, maxX: 6.5, minY: -4, maxY: 5 },
              showGrid: true,
              showAxes: true,
              sliders: [
                { id: 't_ratio', label: 'Bölme Oranı (|AC|/|AB|)', min: 0.1, max: 0.9, step: 0.05, initial: 0.25 },
              ],
              points: [
                { id: 'A', label: 'A', initial: { x: -4, y: -2 }, constraint: { kind: 'free', bounds: { minX: -5, maxX: 0, minY: -3.5, maxY: 3.5 } }, draggable: true, showCoordinates: true, colorRole: 'primary' },
                { id: 'B', label: 'B', initial: { x: 4, y: 2 }, constraint: { kind: 'free', bounds: { minX: 1, maxX: 5.5, minY: -3.5, maxY: 4 } }, draggable: true, showCoordinates: true, colorRole: 'primary' },
                { id: 'C', label: 'C', initial: { x: -2, y: -1 }, constraint: { kind: 'segment_division', p1: 'A', p2: 'B', ratioParam: 't_ratio' }, showCoordinates: true, colorRole: 'amber' },
              ],
              objects: [
                { type: 'segment', id: 's_AC', from: 'A', to: 'C', showLength: true, colorRole: 'emerald', strokeWidth: 3 },
                { type: 'segment', id: 's_CB', from: 'C', to: 'B', showLength: true, colorRole: 'primary', strokeWidth: 2.4 },
              ],
            },
            liveReadouts: [
              {
                labelLatex: '$|AC| / |CB|$',
                highlightId: 's_AC',
                compute: (r) => {
                  const cb = r.lengths.s_CB ?? 1;
                  return cb > 1e-4 ? formatTrNumber((r.lengths.s_AC ?? 0) / cb, 2) : '-';
                },
              },
              {
                labelLatex: '$C(x_C, y_C)$',
                compute: (r) => `(${formatTrNumber(r.points.C?.x ?? 0, 2)}; ${formatTrNumber(r.points.C?.y ?? 0, 2)})`,
              },
            ],
            question: {
              kind: 'manipulative_target',
              id: 'mq_11212',
              promptLatex: 'Oran sürgüsünü ayarlayarak $C$ noktasını $[AB]$ doğru parçasının tam **orta noktası** ($|AC| = |CB|$) yap.',
              evaluate: (r) => {
                const t = r.sliders.t_ratio ?? 0;
                const passed = Math.abs(t - 0.5) < 0.01;
                return {
                  passed,
                  feedbackLatex: passed
                    ? 'Doğru! $t = 0{,}5$ olduğunda $|AC| = |CB|$ olur ve $C\\left(\\frac{x_1+x_2}{2}, \\frac{y_1+y_2}{2}\\right)$ orta noktadır.'
                    : `Şu an oran $t = ${formatTrNumber(t, 2)}$. Orta nokta için $t = 0{,}50$ değerini seç.`,
                };
              },
              hints: [
                { level: 1, highlightIds: ['s_AC', 's_CB'], promptLatex: 'Orta noktada yeşil ve mavi parçaların uzunlukları eşit olur.' },
                { level: 2, highlightIds: ['s_AC', 's_CB'], promptLatex: '$|AC| / |AB|$ sürgüsünü tam ortaya ($0{,}5$) getir.' },
                { level: 3, highlightIds: ['s_AC'], promptLatex: 'Sürgüyü $0{,}50$ konumuna getirdiğinde $|AC| = |CB|$ eşitliği sağlanır.' },
              ],
            },
          },
          {
            id: '11.2.1.2-verify',
            kazanimCode: '11.2.1.2',
            phase: 'verify',
            title: 'Oranlı Bölme ve Ağırlık Merkezi Sorusu',
            microPromptLatex: 'Verilen koordinatlara göre istenen bölme veya ağırlık merkezi değerini hesapla.',
            question: {
              kind: 'parametric',
              id: 'pq_11212',
              templateId: 'q_11212_division_and_centroid',
              defaultSeed: 12,
            },
          },
        ],
      },

      // 11.2.1.3
      {
        code: '11.2.1.3',
        shortTitle: 'Eğim ve Doğru Denklemi',
        title: 'Analitik düzlemde doğruları inceleyerek işlemler yapar (eğim, denklem, paralellik ve diklik).',
        symbolsLatex: '$m = \\tan\\alpha = \\frac{y_2-y_1}{x_2-x_1},\\; d_1 // d_2 \\Leftrightarrow m_1=m_2,\\; d_1 \\perp d_2 \\Leftrightarrow m_1\\cdot m_2=-1$',
        summary: 'Doğrunun eğimi, eksenlerle yaptığı açı ve iki doğrunun birbirine paralel veya dik olma koşulları incelenir.',
        steps: [
          {
            id: '11.2.1.3-explore',
            kazanimCode: '11.2.1.3',
            phase: 'explore',
            title: 'Dinamik Eğim ve Diklik Laboratuvarı',
            microPromptLatex:
              '$B$ noktasını sürükleyerek $d_1$ doğrusunun eğimini değiştir. Sabit $d_2$ doğrusu (eğimi $m_2 = -1$) ile dik kesiştiği ($m_1 \\cdot m_2 = -1$) konumu bul.',
            scene: {
              id: 'sc_11213_explore',
              viewBoxWorld: { minX: -5, maxX: 5, minY: -4.5, maxY: 4.5 },
              showGrid: true,
              showAxes: true,
              points: [
                { id: 'O', label: 'O', initial: { x: 0, y: 0 }, constraint: { kind: 'fixed' } },
                { id: 'B', label: 'B', initial: { x: 3, y: 1.5 }, constraint: { kind: 'free', bounds: { minX: 0.5, maxX: 4.5, minY: -4, maxY: 4 } }, draggable: true, showCoordinates: true, colorRole: 'amber' },
                { id: 'D2', label: '', initial: { x: -2, y: 2 }, constraint: { kind: 'fixed' }, hidden: true },
              ],
              objects: [
                { type: 'line', id: 'l_d1', through: ['O', 'B'], label: 'd₁', colorRole: 'primary' },
                { type: 'line', id: 'l_d2', through: ['O', 'D2'], label: 'd₂ (m₂=-1)', style: 'dashed', colorRole: 'emerald' },
                { type: 'angle', id: 'ang_lines', points: ['B', 'O', 'D2'], showMeasure: true, colorRole: 'amber' },
              ],
            },
            liveReadouts: [
              {
                labelLatex: '$m_1$ ($d_1$ eğimi)',
                highlightId: 'l_d1',
                compute: (r) => {
                  const m = lineSlope(r.points.O, r.points.B);
                  return m === null ? 'Tanımsız' : formatTrNumber(m, 2);
                },
              },
              {
                labelLatex: '$m_1 \\cdot m_2$',
                highlightId: 'ang_lines',
                compute: (r) => {
                  const m = lineSlope(r.points.O, r.points.B);
                  return m === null ? '-' : formatTrNumber(m * -1, 2);
                },
              },
            ],
            question: {
              kind: 'manipulative_target',
              id: 'mq_11213',
              promptLatex: '$B$ noktasını sürükleyerek $d_1 \\perp d_2$ dikliğini ($m_1 = +1$) oluştur.',
              evaluate: (r) => {
                const m1 = lineSlope(r.points.O, r.points.B);
                const passed = m1 !== null && Math.abs(m1 - 1) <= 0.12;
                return {
                  passed,
                  feedbackLatex: passed
                    ? `Tebrikler! $m_1 \\approx ${formatTrNumber(m1!, 2)}$ ve $m_2 = -1$ için $m_1 \\cdot m_2 = -1$ olduğundan $d_1 \\perp d_2$ sağlandı.`
                    : `Şu an $m_1 = ${m1 === null ? 'Tanımsız' : formatTrNumber(m1, 2)}$. $m_1 \\cdot (-1) = -1$ için $y = x$ doğrusu üzerine getir.`,
                };
              },
              hints: [
                { level: 1, highlightIds: ['l_d1', 'l_d2'], promptLatex: '$d_1 \\perp d_2$ olması için $m_1 \\cdot m_2 = -1$ olmalıdır.' },
                { level: 2, highlightIds: ['l_d1'], promptLatex: '$m_2 = -1$ olduğuna göre $m_1 = +1$ olmalıdır.' },
                { level: 3, highlightIds: ['ang_lines'], promptLatex: '$B$ noktasını $x$ ve $y$ koordinatları eşit olacak şekilde (örneğin $(3, 3)$) konumlandır.' },
              ],
            },
          },
          {
            id: '11.2.1.3-verify',
            kazanimCode: '11.2.1.3',
            phase: 'verify',
            title: 'Eğim ve Diklik Uygulaması',
            microPromptLatex: 'Verilen doğruların eğim ilişkisini kullanarak istenen değeri bul.',
            question: {
              kind: 'parametric',
              id: 'pq_11213',
              templateId: 'q_11213_slope_and_lines',
              defaultSeed: 14,
            },
          },
        ],
      },

      // 11.2.1.4
      {
        code: '11.2.1.4',
        shortTitle: 'Noktanın Doğruya Uzaklığı',
        title: 'Bir noktanın bir doğruya uzaklığını ve paralel iki doğru arasındaki uzaklığı hesaplar.',
        symbolsLatex: '$d(P, d) = \\frac{|ax_0+by_0+c|}{\\sqrt{a^2+b^2}},\\; d(d_1, d_2) = \\frac{|c_2-c_1|}{\\sqrt{a^2+b^2}}$',
        summary: 'Bir noktanın doğruya en kısa uzaklığı dik izdüşüm uzunluğudur ve doğru denklemi katsayılarıyla doğrudan hesaplanır.',
        steps: [
          {
            id: '11.2.1.4-explore',
            kazanimCode: '11.2.1.4',
            phase: 'explore',
            title: 'Dik Uzaklık Laboratuvarı',
            microPromptLatex:
              '$P$ noktasını sürükle ve $d: 3x + 4y - 12 = 0$ doğrusuna inen dikme uzunluğu $|PH|$ değerinin formülle birebir örtüştüğünü gözlemle.',
            scene: {
              id: 'sc_11214_explore',
              viewBoxWorld: { minX: -4, maxX: 6.5, minY: -3, maxY: 6 },
              showGrid: true,
              showAxes: true,
              points: [
                { id: 'L1', label: '', initial: { x: 0, y: 3 }, constraint: { kind: 'fixed' }, hidden: true },
                { id: 'L2', label: '', initial: { x: 4, y: 0 }, constraint: { kind: 'fixed' }, hidden: true },
                { id: 'P', label: 'P', initial: { x: 4, y: 4 }, constraint: { kind: 'free', bounds: { minX: -3, maxX: 5.5, minY: -2, maxY: 5 } }, draggable: true, showCoordinates: true, colorRole: 'amber' },
                { id: 'H', label: 'H', initial: { x: 2, y: 1.5 }, constraint: { kind: 'line_normal_foot', from: 'P', a: 3, b: 4, c: -12 }, colorRole: 'emerald' },
              ],
              objects: [
                { type: 'line', id: 'l_d', through: ['L1', 'L2'], label: '3x+4y-12=0', colorRole: 'primary' },
                { type: 'segment', id: 's_PH', from: 'P', to: 'H', showLength: true, style: 'dashed', colorRole: 'amber' },
                { type: 'angle', id: 'ra_H', points: ['P', 'H', 'L2'], rightAngleSquare: true, colorRole: 'emerald' },
              ],
            },
            liveReadouts: [
              {
                labelLatex: '$|PH|$ (Geometrik)',
                highlightId: 's_PH',
                compute: (r) => `${formatTrNumber(r.lengths.s_PH ?? 0, 2)} br`,
              },
              {
                labelLatex: '$\\frac{|3x_0+4y_0-12|}{5}$',
                compute: (r) => {
                  const p = r.points.P ?? { x: 0, y: 0 };
                  return `${formatTrNumber(pointToAnalyticLineDistance(p, 3, 4, -12), 2)} br`;
                },
              },
            ],
            question: {
              kind: 'manipulative_target',
              id: 'mq_11214',
              promptLatex: '$P$ noktasını sürükleyerek $d: 3x + 4y - 12 = 0$ doğrusunun tam üzerine ($|PH| = 0$) yerleştir.',
              evaluate: (r) => {
                const d = r.lengths.s_PH ?? 9;
                const passed = d <= 0.18;
                return {
                  passed,
                  feedbackLatex: passed
                    ? 'Doğru! Nokta doğru üzerindeyken $3x_0 + 4y_0 - 12 = 0$ sağlanır ve uzaklık sıfırdır.'
                    : `Şu an uzaklık $|PH| = ${formatTrNumber(d, 2)}\\text{ br}$. $P$ noktasını mavi doğrunun üzerine sürükle.`,
                };
              },
              hints: [
                { level: 1, highlightIds: ['l_d', 's_PH'], promptLatex: 'Doğrunun üzerindeki tüm noktaların doğruya uzaklığı $0$ birimdir.' },
                { level: 2, highlightIds: ['l_d'], promptLatex: '$(0, 3)$ veya $(4, 0)$ noktaları bu doğru üzerindedir.' },
                { level: 3, highlightIds: ['s_PH'], promptLatex: '$P$ noktasını mavi çizgiyle üst üste gelecek biçimde sürükle.' },
              ],
            },
          },
          {
            id: '11.2.1.4-verify',
            kazanimCode: '11.2.1.4',
            phase: 'verify',
            title: 'Nokta-Doğru ve Paralel Doğrular Uzaklığı',
            microPromptLatex: 'Verilen doğru denklemlerine göre dik uzaklığı hesapla.',
            question: {
              kind: 'parametric',
              id: 'pq_11214',
              templateId: 'q_11214_point_line_distance',
              defaultSeed: 16,
            },
          },
        ],
      },
    ],
  },

  // =========================================================================
  // 11.5. ÇEMBER VE DAİRE (28 saat)
  // =========================================================================
  {
    id: '11.5',
    grade: 11,
    code: '11.5',
    title: 'Çember ve Daire',
    hours: 28,
    available: true,
    kazanimCodes: ['11.5.1.1', '11.5.1.2', '11.5.2.1', '11.5.3.1', '11.5.4.1'],
    forbiddenNotes: [
      'İki çemberin ortak iç/dış teğeti ve çemberde kuvvet (teğet-kesen çarpım) formülleri müfredat dışıdır.',
    ],
    kazanimlar: [
      // 11.5.1.1
      {
        code: '11.5.1.1',
        shortTitle: 'Çemberin Temel Elemanları',
        title: 'Çemberde teğet, kiriş, çap, yay ve kesen kavramlarını açıklar.',
        symbolsLatex: '$r,\\; [AB]\\text{ (kiriş)},\\; \\widehat{AB}\\text{ (yay)}$',
        summary: 'Çemberin merkez, yarıçap, çap, kiriş, kesen, teğet ve yay elemanları dinamik sahne üzerinde görselleştirilir.',
        steps: [
          {
            id: '11.5.1.1-explore',
            kazanimCode: '11.5.1.1',
            phase: 'explore',
            title: 'Kirişten Çapa: En Uzun Kiriş',
            microPromptLatex:
              '$B$ noktasını çember yayı boyunca sürükleyerek $[AB]$ kirişinin uzunluğunu izle. Kirişin merkeze yaklaştıkça nasıl uzadığını ve en büyük değerine nerede ulaştığını keşfet.',
            scene: {
              id: 'sc_11511_explore',
              viewBoxWorld: { minX: -4.8, maxX: 4.8, minY: -4.6, maxY: 4.6 },
              showGrid: false,
              points: [
                { id: 'O', label: 'O', initial: { x: 0, y: 0 }, constraint: { kind: 'fixed' }, colorRole: 'emerald' },
                { id: 'A', label: 'A', initial: { x: -3.2, y: 0 }, constraint: { kind: 'fixed' }, colorRole: 'primary' },
                { id: 'B', label: 'B', initial: { x: 1.6, y: 2.77 }, constraint: { kind: 'on_circle', center: 'O', radius: 3.2, minDeg: 0, maxDeg: 359 }, draggable: true, colorRole: 'amber' },
              ],
              objects: [
                { type: 'circle', id: 'c_O', center: 'O', radiusValue: 3.2, colorRole: 'primary' },
                { type: 'segment', id: 's_AB', from: 'A', to: 'B', showLength: true, colorRole: 'amber', strokeWidth: 2.8 },
                { type: 'segment', id: 's_OA', from: 'O', to: 'A', label: 'r = 3,2', style: 'dashed', colorRole: 'emerald' },
                { type: 'segment', id: 's_OB', from: 'O', to: 'B', style: 'dashed', colorRole: 'emerald' },
              ],
            },
            liveReadouts: [
              { labelLatex: 'Yarıçap ($r$)', compute: () => '3,20 br' },
              { labelLatex: 'Kiriş $|AB|$', highlightId: 's_AB', compute: (r) => `${formatTrNumber(r.lengths.s_AB ?? 0, 2)} br` },
            ],
            question: {
              kind: 'manipulative_target',
              id: 'mq_11511',
              promptLatex: '$B$ noktasını sürükleyerek $[AB]$ kirişini çemberin **çapı** ($|AB| = 2r = 6{,}4\\text{ br}$) hâline getir.',
              evaluate: (r) => {
                const ab = r.lengths.s_AB ?? 0;
                const passed = ab >= 6.32;
                return {
                  passed,
                  feedbackLatex: passed
                    ? 'Mükemmel! Merkezden geçen kiriş çaptır ve çemberin en uzun kirişidir ($2r = 6{,}40\\text{ br}$).'
                    : `Şu an $|AB| = ${formatTrNumber(ab, 2)}\\text{ br}$. $[AB]$ doğru parçası $O$ merkezinden geçecek şekilde $B$’yi $A$’nın tam karşısına taşı.`,
                };
              },
              hints: [
                { level: 1, highlightIds: ['s_AB'], promptLatex: 'Çemberde en uzun kiriş merkezden geçen çaptır.' },
                { level: 2, highlightIds: ['s_AB'], promptLatex: '$A$ noktası sol uçtadır; $B$ noktasını tam sağ uca ($0^\\circ$) sürükle.' },
                { level: 3, highlightIds: ['s_AB'], promptLatex: '$|AB| = 6{,}4\\text{ br}$ olana kadar $B$ noktasını sağ yatay eksene hizala.' },
              ],
            },
          },
        ],
      },

      // 11.5.1.2
      {
        code: '11.5.1.2',
        shortTitle: 'Kiriş Özellikleri',
        title: 'Çemberde kirişin özelliklerini göstererek işlemler yapar.',
        symbolsLatex: '$[OH] \\perp [AB] \\iff |AH| = |HB|$',
        summary: 'Merkezden kirişe indirilen dikme kirişi ortalar; merkeze eşit uzaklıktaki kirişler eş uzunluktadır.',
        steps: [
          {
            id: '11.5.1.2-explore',
            kazanimCode: '11.5.1.2',
            phase: 'explore',
            title: 'Merkezden Kirişe İnen Dikme',
            microPromptLatex:
              '$A$ noktasını çember üzerinde sürükleyerek yatay $[AB]$ kirişini merkeze yaklaştır veya uzaklaştır. $|AH|$ ile $|HB|$ eşitliğini ve $\\widehat{OHA}$ Pisagor üçgenini gözlemle.',
            scene: {
              id: 'sc_11512_explore',
              viewBoxWorld: { minX: -5, maxX: 5, minY: -4.8, maxY: 4.8 },
              showGrid: false,
              points: [
                { id: 'O', label: 'O', initial: { x: 0, y: 0 }, constraint: { kind: 'fixed' }, colorRole: 'primary' },
                { id: 'A', label: 'A', initial: { x: -3.2, y: -2.4 }, constraint: { kind: 'on_circle', center: 'O', radius: 4, minDeg: 185, maxDeg: 262 }, draggable: true, colorRole: 'amber' },
                { id: 'B', label: 'B', initial: { x: 3.2, y: -2.4 }, constraint: { kind: 'on_circle', center: 'O', radius: 4, minDeg: 278, maxDeg: 355 }, draggable: true, colorRole: 'amber' },
                { id: 'H', label: 'H', initial: { x: 0, y: -2.4 }, constraint: { kind: 'foot_of_perpendicular', from: 'O', lineA: 'A', lineB: 'B' }, colorRole: 'emerald' },
              ],
              objects: [
                { type: 'circle', id: 'c_O', center: 'O', radiusValue: 4, colorRole: 'primary' },
                { type: 'segment', id: 's_AH', from: 'A', to: 'H', showLength: true, tickMarks: 1, colorRole: 'primary' },
                { type: 'segment', id: 's_HB', from: 'H', to: 'B', showLength: true, tickMarks: 1, colorRole: 'primary' },
                { type: 'segment', id: 's_OH', from: 'O', to: 'H', showLength: true, style: 'dashed', colorRole: 'emerald' },
                { type: 'segment', id: 's_OA', from: 'O', to: 'A', label: 'r = 4', colorRole: 'amber' },
                { type: 'angle', id: 'ra_H', points: ['O', 'H', 'B'], rightAngleSquare: true, colorRole: 'emerald' },
              ],
            },
            liveReadouts: [
              { labelLatex: '$|AH|$', highlightId: 's_AH', compute: (r) => `${formatTrNumber(r.lengths.s_AH ?? 0, 2)} br` },
              { labelLatex: '$|HB|$', highlightId: 's_HB', compute: (r) => `${formatTrNumber(r.lengths.s_HB ?? 0, 2)} br` },
              { labelLatex: '$|OH|^2 + |AH|^2$', compute: (r) => formatTrNumber((r.lengths.s_OH ?? 0) ** 2 + (r.lengths.s_AH ?? 0) ** 2, 2) },
            ],
          },
          {
            id: '11.5.1.2-verify',
            kazanimCode: '11.5.1.2',
            phase: 'verify',
            title: 'Kiriş Uzunluğu ve Yarıçap Hesabı',
            microPromptLatex: 'Merkezden kirişe inen dikme ve Pisagor bağıntısını kullanarak sonucu bul.',
            question: {
              kind: 'parametric',
              id: 'pq_11512',
              templateId: 'q_11512_chord_pythagoras',
              defaultSeed: 21,
            },
          },
        ],
      },

      // 11.5.2.1
      {
        code: '11.5.2.1',
        shortTitle: 'Çemberde Açılar ve 2R',
        title: 'Bir çemberde merkez, çevre, iç, dış ve teğet-kiriş açıların özelliklerini kullanarak işlemler yapar.',
        symbolsLatex: '$m(\\widehat{AOB}) = 2\\,m(\\widehat{ACB}),\\; \\frac{a}{\\sin A} = 2R$',
        summary: 'Aynı yayı gören çevre açılar eş, merkez açı ise çevre açının 2 katıdır; üçgenin çevrel çember yarıçapı Sinüs Teoremi ile bağlanır.',
        steps: [
          {
            id: '11.5.2.1-explore',
            kazanimCode: '11.5.2.1',
            phase: 'explore',
            title: 'Merkez Açı, Çevre Açı ve Çevrel Çember 2R İlişkisi',
            microPromptLatex:
              '$C$ noktasını büyük yay boyunca sürükle: $m(\\widehat{ACB})$ çevre açısı hiç değişmeden kalırken $m(\\widehat{AOB})$ merkez açısının daima yarısıdır. Aynı zamanda $\\frac{|AB|}{\\sin C} = 2R$ değişmezini izle.',
            scene: {
              id: 'sc_11521_explore',
              viewBoxWorld: { minX: -4.8, maxX: 4.8, minY: -4.8, maxY: 4.8 },
              showGrid: false,
              points: [
                { id: 'O', label: 'O', initial: { x: 0, y: 0 }, constraint: { kind: 'fixed' }, colorRole: 'emerald' },
                { id: 'A', label: 'A', initial: { x: -2.8, y: -2.2 }, constraint: { kind: 'on_circle', center: 'O', radius: 3.5, minDeg: 195, maxDeg: 255 }, draggable: true, colorRole: 'primary' },
                { id: 'B', label: 'B', initial: { x: 2.8, y: -2.2 }, constraint: { kind: 'on_circle', center: 'O', radius: 3.5, minDeg: 285, maxDeg: 345 }, draggable: true, colorRole: 'primary' },
                { id: 'C', label: 'C', initial: { x: 0.4, y: 3.48 }, constraint: { kind: 'on_circle', center: 'O', radius: 3.5, minDeg: 30, maxDeg: 155 }, draggable: true, colorRole: 'amber' },
              ],
              objects: [
                { type: 'circle', id: 'c_circ', center: 'O', radiusValue: 3.5, colorRole: 'primary' },
                { type: 'segment', id: 's_OA', from: 'O', to: 'A', colorRole: 'emerald' },
                { type: 'segment', id: 's_OB', from: 'O', to: 'B', colorRole: 'emerald' },
                { type: 'segment', id: 's_CA', from: 'C', to: 'A', colorRole: 'amber' },
                { type: 'segment', id: 's_CB', from: 'C', to: 'B', colorRole: 'amber' },
                { type: 'segment', id: 's_AB', from: 'A', to: 'B', showLength: true, style: 'dashed', colorRole: 'primary' },
                { type: 'angle', id: 'ang_O', points: ['A', 'O', 'B'], showMeasure: true, colorRole: 'emerald' },
                { type: 'angle', id: 'ang_C', points: ['A', 'C', 'B'], showMeasure: true, colorRole: 'amber' },
              ],
            },
            liveReadouts: [
              { labelLatex: '$m(\\widehat{AOB})$', highlightId: 'ang_O', compute: (r) => `${formatTrNumber(r.angles.ang_O ?? 0, 1)}°` },
              { labelLatex: '$m(\\widehat{ACB})$', highlightId: 'ang_C', compute: (r) => `${formatTrNumber(r.angles.ang_C ?? 0, 1)}°` },
              {
                labelLatex: '$\\frac{|AB|}{\\sin C} = 2R$',
                compute: (r) => {
                  const ab = r.lengths.s_AB ?? 0;
                  const angC = r.angles.ang_C ?? 45;
                  const sinC = Math.sin(degToRad(angC));
                  const R = r.points.A && r.points.B && r.points.C ? circumradiusFromTriangle(r.points.A, r.points.B, r.points.C) : 3.5;
                  return `${formatTrNumber(ab / Math.max(1e-4, sinC), 2)} (2R=${formatTrNumber(2 * R, 2)})`;
                },
              },
            ],
            question: {
              kind: 'manipulative_target',
              id: 'mq_11521',
              promptLatex: '$A$ veya $B$ noktasını sürükleyerek çevre açıyı $m(\\widehat{ACB}) = 60^\\circ$ (merkez açı $120^\\circ$) yap.',
              evaluate: (r) => {
                const cDeg = r.angles.ang_C ?? 0;
                const passed = Math.abs(cDeg - 60) <= 2.0;
                return {
                  passed,
                  feedbackLatex: passed
                    ? `Harika! $m(\\widehat{ACB}) = ${formatTrNumber(cDeg, 1)}^\\circ$ iken merkez açı tam $2$ katı olan $${formatTrNumber(r.angles.ang_O ?? 0, 1)}^\\circ$ oldu.`
                    : `Şu an $m(\\widehat{ACB}) = ${formatTrNumber(cDeg, 1)}^\\circ$. $A$ ve $B$ noktalarını biraz daha açarak $60^\\circ$ ye yaklaş.`,
                };
              },
              hints: [
                { level: 1, highlightIds: ['ang_C', 'ang_O'], promptLatex: '$A$ ve $B$ noktaları birbirinden uzaklaştıkça gördükleri yay ve çevre açı büyür.' },
                { level: 2, highlightIds: ['ang_O'], promptLatex: 'Merkez açı $m(\\widehat{AOB}) = 120^\\circ$ olduğunda çevre açı $60^\\circ$ olur.' },
                { level: 3, highlightIds: ['ang_C'], promptLatex: '$A$’yı sola, $B$’yi sağa doğru hafifçe sürükleyerek $60^\\circ$ değerini yakala.' },
              ],
            },
          },
          {
            id: '11.5.2.1-verify',
            kazanimCode: '11.5.2.1',
            phase: 'verify',
            title: 'Çemberde Açı ve Çevrel Çember Sorusu',
            microPromptLatex: 'Merkez-çevre açı ilişkisi ve çevrel çember yarıçapı bağıntısıyla sonuca ulaş.',
            question: {
              kind: 'parametric',
              id: 'pq_11521',
              templateId: 'q_11521_circle_angles_sine',
              defaultSeed: 23,
            },
          },
        ],
      },

      // 11.5.3.1
      {
        code: '11.5.3.1',
        shortTitle: 'Çemberde Teğet',
        title: 'Çemberde teğetin özelliklerini göstererek işlemler yapar.',
        symbolsLatex: '$[OA] \\perp [PA],\\; |PA| = |PB|$',
        summary: 'Teğet değme noktasında yarıçapa diktir; dış bir noktadan çembere çizilen iki teğet parçası eş uzunluktadır.',
        steps: [
          {
            id: '11.5.3.1-explore',
            kazanimCode: '11.5.3.1',
            phase: 'explore',
            title: 'Dış Noktadan Çizilen Teğetler Laboratuvarı',
            microPromptLatex:
              'Çember dışındaki $P$ noktasını sürükle. Teğet değme noktaları $A$ ve $B$ otomatik hesaplanırken $[OA] \\perp [PA]$ dikliğini ve $|PA| = |PB|$ eşitliğini her konumda doğrula.',
            scene: {
              id: 'sc_11531_explore',
              viewBoxWorld: { minX: -5, maxX: 6.5, minY: -4.2, maxY: 4.2 },
              showGrid: false,
              points: [
                { id: 'O', label: 'O', initial: { x: -1.6, y: 0 }, constraint: { kind: 'fixed' }, colorRole: 'primary' },
                { id: 'P', label: 'P', initial: { x: 3.4, y: 0.4 }, constraint: { kind: 'free', bounds: { minX: 1.5, maxX: 5.8, minY: -3.2, maxY: 3.2 } }, draggable: true, colorRole: 'amber' },
                { id: 'A', label: 'A', initial: { x: 0, y: 2 }, constraint: { kind: 'circle_tangent_point', center: 'O', radius: 2.4, externalPoint: 'P', branch: 'upper' }, colorRole: 'emerald' },
                { id: 'B', label: 'B', initial: { x: 0, y: -2 }, constraint: { kind: 'circle_tangent_point', center: 'O', radius: 2.4, externalPoint: 'P', branch: 'lower' }, colorRole: 'emerald' },
              ],
              objects: [
                { type: 'circle', id: 'c_O', center: 'O', radiusValue: 2.4, colorRole: 'primary' },
                { type: 'segment', id: 's_OA', from: 'O', to: 'A', label: 'r = 2,4', colorRole: 'emerald' },
                { type: 'segment', id: 's_OB', from: 'O', to: 'B', style: 'dashed', colorRole: 'emerald' },
                { type: 'segment', id: 's_OP', from: 'O', to: 'P', showLength: true, style: 'dashed', colorRole: 'primary' },
                { type: 'segment', id: 's_PA', from: 'P', to: 'A', showLength: true, tickMarks: 1, colorRole: 'amber', strokeWidth: 2.6 },
                { type: 'segment', id: 's_PB', from: 'P', to: 'B', showLength: true, tickMarks: 1, colorRole: 'amber', strokeWidth: 2.6 },
                { type: 'angle', id: 'ra_A', points: ['O', 'A', 'P'], rightAngleSquare: true, colorRole: 'emerald' },
                { type: 'angle', id: 'ra_B', points: ['O', 'B', 'P'], rightAngleSquare: true, colorRole: 'emerald' },
              ],
            },
            liveReadouts: [
              { labelLatex: '$|PA|$', highlightId: 's_PA', compute: (r) => `${formatTrNumber(r.lengths.s_PA ?? 0, 2)} br` },
              { labelLatex: '$|PB|$', highlightId: 's_PB', compute: (r) => `${formatTrNumber(r.lengths.s_PB ?? 0, 2)} br` },
              { labelLatex: '$m(\\widehat{OAP})$', highlightId: 'ra_A', compute: (r) => `${formatTrNumber(r.angles.ra_A ?? 90, 1)}°` },
            ],
            question: {
              kind: 'manipulative_target',
              id: 'mq_11531',
              promptLatex: '$P$ noktasını sürükleyerek $|OP| = 4{,}0\\text{ br}$ olacak şekilde konumlandır (bu durumda $|PA| = |PB| = 3{,}2\\text{ br}$ olur).',
              evaluate: (r) => {
                const op = r.lengths.s_OP ?? 0;
                const passed = Math.abs(op - 4.0) <= 0.2;
                return {
                  passed,
                  feedbackLatex: passed
                    ? `Doğru! $|OP| = ${formatTrNumber(op, 2)}\\text{ br}$ ve $r = 2{,}4\\text{ br}$ iken $|PA| = |PB| = ${formatTrNumber(r.lengths.s_PA ?? 0, 2)}\\text{ br}$ sağlanır.`
                    : `Şu an $|OP| = ${formatTrNumber(op, 2)}\\text{ br}$. $P$ noktasını $O$’ya yaklaştırarak veya uzaklaştırarak $4{,}0\\text{ br}$ yap.`,
                };
              },
              hints: [
                { level: 1, highlightIds: ['s_OP'], promptLatex: 'Kesikli mavi $|OP|$ uzunluğunu canlı izleyerek $P$’yi sola/sağa hareket ettir.' },
                { level: 2, highlightIds: ['s_OP', 's_PA'], promptLatex: '$r = 2{,}4$ ve $|OP| = 4{,}0$ bir $3-4-5$ dik üçgeninin $0{,}8$ katıdır.' },
                { level: 3, highlightIds: ['s_OP'], promptLatex: '$|OP|$ değeri $3{,}8$ ile $4{,}2$ arasına geldiğinde hedef sağlanır.' },
              ],
            },
          },
          {
            id: '11.5.3.1-verify',
            kazanimCode: '11.5.3.1',
            phase: 'verify',
            title: 'Teğet Uzunluğu Problemi',
            microPromptLatex: 'Yarıçap-teğet dikliği ve Pisagor bağıntısıyla teğet uzunluğunu bul.',
            question: {
              kind: 'parametric',
              id: 'pq_11531',
              templateId: 'q_11531_tangent_lengths',
              defaultSeed: 27,
            },
          },
        ],
      },

      // 11.5.4.1
      {
        code: '11.5.4.1',
        shortTitle: 'Dairenin Alanı ve Dilimi',
        title: 'Dairenin çevre ve alan bağıntılarını oluşturur; yay uzunluğu ve daire diliminin alanını hesaplar.',
        symbolsLatex: '$Ç = 2\\pi r,\\; A = \\pi r^2,\\; |\\widehat{AB}| = 2\\pi r \\frac{\\alpha}{360^\\circ},\\; A_{\\text{dilim}} = \\pi r^2 \\frac{\\alpha}{360^\\circ}$',
        summary: 'İç teğet düzgün çokgenlerin kenar sayısı arttıkça alanın $\\pi r^2$ değerine yakınsadığı ve dilim alanının merkez açıyla doğru orantılı olduğu görülür.',
        steps: [
          {
            id: '11.5.4.1-explore',
            kazanimCode: '11.5.4.1',
            phase: 'explore',
            title: 'Arşimet Yakınsaması ve Daire Dilimi Laboratuvarı',
            microPromptLatex:
              'Merkez açı sürgüsüyle daire dilimini büyütüp küçült; çokgen kenar sayısı ($n$) sürgüsünü artırarak iç teğet düzgün $n$-genin alanının dairenin $\\pi r^2$ alanına nasıl yaklaştığını gözlemle.',
            culturalNote: {
              title: 'Archimedes (Arşimet) ve Dairenin Alanı',
              context: 'MEB 11.5.4.1-b Tarihsel Bağlam',
              summary:
                'MÖ 3. yüzyılda Archimedes, bir çemberin içine ve dışına çizilen düzgün çokgenlerin kenar sayısını 96’ya kadar ikiye katlayarak $\\pi$ sayısını $\\frac{223}{71} < \\pi < \\frac{22}{7}$ aralığında sıkıştırmış ve daire alanının $\\pi r^2$ olduğunu göstermiştir.',
            },
            scene: {
              id: 'sc_11541_explore',
              viewBoxWorld: { minX: -4.8, maxX: 4.8, minY: -4.6, maxY: 4.6 },
              showGrid: false,
              circularSectorMode: {
                radius: 3.4,
                angleSliderId: 'alpha',
                archimedesSidesSliderId: 'arch_n',
              },
              sliders: [
                { id: 'alpha', label: 'Dilim Merkez Açısı (α)', min: 30, max: 360, step: 15, initial: 90, unit: '°' },
                { id: 'arch_n', label: 'Arşimet Çokgeni (n)', min: 4, max: 48, step: 2, initial: 6, unit: ' kenar' },
              ],
              points: [],
              objects: [],
            },
            liveReadouts: [
              {
                labelLatex: 'Yay Uzunluğu $|\\widehat{AB}|$',
                compute: (r) => `${formatTrNumber(r.circularSector?.arcLength ?? 0, 2)} br`,
              },
              {
                labelLatex: 'Dilim Alanı',
                compute: (r) => `${formatTrNumber(r.circularSector?.sectorArea ?? 0, 2)} br²`,
              },
              {
                labelLatex: 'Çokgen Alanı / $\\pi r^2$',
                compute: (r) => {
                  const cs = r.circularSector;
                  if (!cs || !cs.archimedesArea) return '-';
                  return `%${formatTrNumber((cs.archimedesArea / cs.fullArea) * 100, 1)}`;
                },
              },
            ],
            question: {
              kind: 'manipulative_target',
              id: 'mq_11541',
              promptLatex: 'Dilim açısını yarım daire ($180^\\circ$) yap ve Arşimet çokgeninin kenar sayısını en az $n = 24$ yaparak yakınsamayı %98’in üzerine çıkar.',
              evaluate: (r) => {
                const cs = r.circularSector;
                const angOk = cs ? Math.abs(cs.angleDeg - 180) < 1 : false;
                const nOk = (cs?.archimedesSides ?? 0) >= 24;
                const passed = angOk && nOk;
                return {
                  passed,
                  feedbackLatex: passed
                    ? `Harika! $180^\\circ$ yarım daire dilimi oluşturuldu ve $n = ${cs?.archimedesSides}$ kenarlı çokgen daire alanının %${formatTrNumber(((cs?.archimedesArea ?? 0) / (cs?.fullArea ?? 1)) * 100, 1)}’ini doldurdu.`
                    : `Şu an açı $${cs?.angleDeg ?? 0}^\\circ$ ve $n = ${cs?.archimedesSides ?? 0}$. Açıyı $180^\\circ$ yap ve $n \\ge 24$ seç.`,
                };
              },
              hints: [
                { level: 1, highlightIds: [], promptLatex: 'Üstteki sürgü dilimin merkez açısını, alttaki sürgü yeşil çokgenin kenar sayısını kontrol eder.' },
                { level: 2, highlightIds: [], promptLatex: 'Yarım daire için merkez açı $180^\\circ$ olmalıdır.' },
                { level: 3, highlightIds: [], promptLatex: 'İlk sürgüyü $180^\\circ$ ye, ikinci sürgüyü $24$ veya üzerine getir.' },
              ],
            },
          },
          {
            id: '11.5.4.1-verify',
            kazanimCode: '11.5.4.1',
            phase: 'verify',
            title: 'Yay Uzunluğu ve Daire Dilimi Hesabı',
            microPromptLatex: 'Verilen yarıçap ve merkez açıya göre istenen $\\pi$ katsayısını hesapla.',
            question: {
              kind: 'parametric',
              id: 'pq_11541',
              templateId: 'q_11541_sector_area_arc',
              defaultSeed: 29,
            },
          },
        ],
      },
    ],
  },

  // =========================================================================
  // 11.6.1. KATI CİSİMLER: SİLİNDİR, KONİ, KÜRE (14 saat)
  // =========================================================================
  {
    id: '11.6.1',
    grade: 11,
    code: '11.6.1',
    title: 'Katı Cisimler (Silindir, Koni, Küre)',
    hours: 14,
    available: true,
    kazanimCodes: ['11.6.1.1'],
    forbiddenNotes: ['Yalnızca dik dairesel silindir, dik dairesel koni ve küre incelenir; eğik cisimler yer almaz.'],
    kazanimlar: [
      {
        code: '11.6.1.1',
        shortTitle: 'Silindir, Koni ve Küre',
        title: 'Küre, dik dairesel silindir ve dik dairesel koninin alan ve hacim bağıntılarını oluşturarak işlemler yapar.',
        symbolsLatex: '$V_{\\text{sil}}=\\pi r^2 h,\\; V_{\\text{koni}}=\\frac{1}{3}\\pi r^2 h,\\; A_{\\text{küre}}=4\\pi r^2,\\; V_{\\text{küre}}=\\frac{4}{3}\\pi r^3$',
        summary: '3B dönel cisimlerin açınımları, ana doğru Pisagor ilişkisi ($l^2=r^2+h^2$), büyük daire kesiti ve 1:3 hacim oranı etkileşimli incelenir.',
        steps: [
          {
            id: '11.6.1.1-cylinder',
            kazanimCode: '11.6.1.1',
            phase: 'explore',
            title: '3B Dik Dairesel Silindir Açınımı',
            microPromptLatex:
              'Açınım sürgüsünü çekerek silindirin yanal yüzeyinin kenarları $2\\pi r$ ve $h$ olan bir dikdörtgene açıldığını gözlemle.',
            scene3D: {
              id: 's3d_11611_cyl',
              solidKind: 'right_cylinder',
              baseEdge: 2.5,
              height: 4.5,
              initialUnfold: 0,
              allowDimensionSliders: true,
              highlightPart: 'lateral',
            },
            liveReadouts3D: [
              { labelLatex: 'Taban Alanı ($\\pi r^2$)', compute: (m) => `${formatTrNumber(m.baseArea, 2)} br²` },
              { labelLatex: 'Yanal Alan ($2\\pi rh$)', compute: (m) => `${formatTrNumber(m.lateralArea, 2)} br²` },
              { labelLatex: 'Hacim ($\\pi r^2 h$)', compute: (m) => `${formatTrNumber(m.volume, 2)} br³` },
            ],
            question: {
              kind: 'manipulative_3d_target',
              id: 'm3d_11611_cyl',
              promptLatex: 'Açınım sürgüsünü en az **%90** açarak silindirin iki daire tabanı ve dikdörtgen yanal yüzeyini düzlemde incele.',
              evaluate3D: (m) => {
                const passed = m.unfoldProgress >= 0.9;
                return {
                  passed,
                  feedbackLatex: passed
                    ? `Harika! Dikdörtgen yanal yüzey ($${formatTrNumber(m.lateralArea, 1)}\\text{ br}^2$) ve iki taban dairesi ($2 \\cdot ${formatTrNumber(m.baseArea, 1)}\\text{ br}^2$) toplam yüzey alanını oluşturur.`
                    : `Şu an açınım %${Math.round(m.unfoldProgress * 100)}. Sürgüyü en az %90’a kadar sağa kaydır.`,
                };
              },
              hints: [
                { level: 1, highlightIds: [], promptLatex: '3B sahnenin alt kontrol panelindeki "Açınım (Katla / Aç)" sürgüsünü kullan.' },
                { level: 2, highlightIds: [], promptLatex: 'Sürgüyü sağa çektikçe silindir yüzeyi bir dikdörtgen levhaya açılır.' },
                { level: 3, highlightIds: [], promptLatex: 'Açınım yüzdesini %90–%100 aralığına getir.' },
              ],
            },
          },
          {
            id: '11.6.1.1-cone',
            kazanimCode: '11.6.1.1',
            phase: 'formalize',
            title: '3B Dik Dairesel Koni: Ana Doğru ve Daire Dilimi',
            microPromptLatex:
              'Koniyi **Şeffaf** modda inceleyerek yükseklik ($h$), yarıçap ($r$) ve ana doğru ($l = \\sqrt{r^2+h^2}$) dik üçgenini gör. Açınım sürgüsüyle yanal yüzeyin yarıçapı $l$ olan bir daire dilimine açıldığını keşfet.',
            scene3D: {
              id: 's3d_11611_cone',
              solidKind: 'right_cone',
              baseEdge: 3,
              height: 4,
              initialUnfold: 0,
              allowDimensionSliders: true,
              allowSolidSwitch: true,
              allowedSolids: ['right_cone', 'right_cylinder', 'sphere'],
            },
            liveReadouts3D: [
              { labelLatex: 'Ana Doğru ($l$)', compute: (m) => m.slantHeight ? `${formatTrNumber(m.slantHeight, 2)} br` : '-' },
              { labelLatex: 'Yanal Alan ($\\pi r l$)', compute: (m) => `${formatTrNumber(m.lateralArea, 2)} br²` },
              { labelLatex: 'Hacim ($V$)', compute: (m) => `${formatTrNumber(m.volume, 2)} br³` },
            ],
            question: {
              kind: 'manipulative_3d_target',
              id: 'm3d_11611_sph',
              promptLatex: 'Üstteki cisim seçiciden **Küre**yi seç ve **Kesit** düğmesini açarak merkezden geçen büyük daire kesitini görselleştir.',
              evaluate3D: (m) => {
                const passed = m.solidKind === 'sphere' && m.crossSectionVisible;
                return {
                  passed,
                  feedbackLatex: passed
                    ? `Mükemmel! Kürenin yüzey alanı ($4\\pi r^2 = ${formatTrNumber(m.totalSurfaceArea, 1)}\\text{ br}^2$), yeşil büyük daire kesitinin ($\\pi r^2 = ${formatTrNumber(m.baseArea, 1)}\\text{ br}^2$) tam $4$ katıdır.`
                    : `Şu an seçili cisim farklı veya kesit kapalı. Menüden "Küre"yi seçip "Kesit" düğmesini aktif et.`,
                };
              },
              hints: [
                { level: 1, highlightIds: [], promptLatex: 'Alt kontrol panelindeki açılır menüden "Küre" seçeneğine geç.' },
                { level: 2, highlightIds: [], promptLatex: 'Küre seçiliyken "Kesit" düğmesine tıklayarak ekvator düzlemini aç.' },
                { level: 3, highlightIds: [], promptLatex: 'Küre + Kesit açık olduğunda görev tamamlanır.' },
              ],
            },
          },
          {
            id: '11.6.1.1-verify',
            kazanimCode: '11.6.1.1',
            phase: 'verify',
            title: 'Silindir, Koni ve Küre Problemi',
            microPromptLatex: '3B modeli inceleyerek istenen alan veya hacmin $\\pi$ katsayısını hesapla.',
            question: {
              kind: 'parametric',
              id: 'pq_11611',
              templateId: 'q_11611_revolved_solids',
              defaultSeed: 33,
            },
          },
        ],
      },
    ],
  },
];

// Suppress unused import lint if needed (dist kept for geometric helpers parity)
void dist;
