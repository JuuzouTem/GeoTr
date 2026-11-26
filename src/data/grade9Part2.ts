import type { UnitDef } from '../types/geometry';
import { dist, formatTrNumber, triangleTypeByAngles } from '../engine/geometryKernel';

export const GRADE_9_UNITS_PART_2: UnitDef[] = [
  {
    id: '9.4.3',
    grade: 9,
    code: '9.4.3',
    title: 'Üçgenin Yardımcı Elemanları',
    hours: 14,
    available: true,
    kazanimCodes: ['9.4.3.1', '9.4.3.2', '9.4.3.3', '9.4.3.4'],
    forbiddenNotes: [
      'İç ve dış açıortay uzunlukları formülle hesaplatılmaz (9.4.3.1-b).',
      'Kenarortay uzunluğu formülle hesaplatılmaz (9.4.3.2-ç).',
    ],
    kazanimlar: [
      {
        code: '9.4.3.1',
        title: 'Üçgenin iç ve dış açıortaylarının özelliklerini elde eder.',
        shortTitle: 'İç ve Dış Açıortay Özellikleri',
        symbolsLatex: '$n_A,\\; n\'_A$',
        summary: 'Açıortay üzerindeki noktadan kollara inen dikmelerin eşitliği ve iç açıortay kenar bölme oranı (pergel-cetvel destekli).',
        steps: [
          {
            id: '9431-explore',
            kazanimCode: '9.4.3.1',
            phase: 'explore',
            title: 'Keşfet: Açıortaydan Kollara İnen Dikmeler',
            microPromptLatex:
              '$P$ noktasını $[AD]$ iç açıortayı boyunca sürükle. $P$ noktasından açının kollarına inen $|PE|$ ve $|PF|$ dikmelerinin daima eşit kaldığını gözlemle. İstersen üst araç çubuğundan **Pergel-Cetvel** ile kendi çizimini dene.',
            liveReadouts: [
              { labelLatex: '$|PE|$ ve $|PF|$ Dikmeleri', highlightId: 's_PE', compute: (s) => `${formatTrNumber(s.lengths.s_PE ?? 0, 2)} br = ${formatTrNumber(s.lengths.s_PF ?? 0, 2)} br` },
              { labelLatex: 'Oranlar $\\frac{|AB|}{|BD|}$ ve $\\frac{|AC|}{|DC|}$', highlightId: 's_AB', compute: (s) => `${formatTrNumber((s.lengths.s_AB ?? 0) / Math.max(0.01, s.lengths.s_BD ?? 1), 2)} = ${formatTrNumber((s.lengths.s_AC ?? 0) / Math.max(0.01, s.lengths.s_DC ?? 1), 2)}` },
            ],
            scene: {
              id: 's_9431_exp',
              viewBoxWorld: { minX: -5, maxX: 5, minY: -2.8, maxY: 4.2 },
              showGrid: true,
              compassRuler: {
                enabled: true,
                allowedTools: ['select', 'point', 'ruler_segment', 'compass_circle'],
                instruction: 'Pergel ile A merkezli yay çizerek açıortay üzerindeki eşitlikleri test edebilirsin.',
              },
              points: [
                { id: 'A', label: 'A', initial: { x: -0.6, y: 3.3 }, constraint: { kind: 'fixed' } },
                { id: 'B', label: 'B', initial: { x: -3.8, y: -2.0 }, constraint: { kind: 'fixed' } },
                { id: 'C', label: 'C', initial: { x: 4.1, y: -2.0 }, constraint: { kind: 'fixed' } },
                { id: 'D', label: 'D', initial: { x: 0, y: -2.0 }, constraint: { kind: 'angle_bisector_foot', vertex: 'A', oppA: 'B', oppB: 'C' } },
                { id: 'P', label: 'P', initial: { x: -0.4, y: 0.4 }, constraint: { kind: 'on_segment', from: 'A', to: 'D', t: 0.55, minT: 0.2, maxT: 0.88 }, draggable: true, colorRole: 'amber' },
                { id: 'E', label: 'E', initial: { x: 0, y: 0 }, constraint: { kind: 'foot_of_perpendicular', from: 'P', lineA: 'A', lineB: 'B' } },
                { id: 'F', label: 'F', initial: { x: 0, y: 0 }, constraint: { kind: 'foot_of_perpendicular', from: 'P', lineA: 'A', lineB: 'C' } },
              ],
              objects: [
                { type: 'polygon', id: 'tri_ABC', vertices: ['A', 'B', 'C'], fillRole: 'primary', fillOpacity: 0.06 },
                { type: 'segment', id: 's_AB', from: 'A', to: 'B', colorRole: 'primary' },
                { type: 'segment', id: 's_AC', from: 'A', to: 'C', colorRole: 'primary' },
                { type: 'segment', id: 's_BD', from: 'B', to: 'D', colorRole: 'muted' },
                { type: 'segment', id: 's_DC', from: 'D', to: 'C', colorRole: 'muted' },
                { type: 'segment', id: 's_AD', from: 'A', to: 'D', style: 'dashed', colorRole: 'emerald' },
                { type: 'segment', id: 's_PE', from: 'P', to: 'E', showLength: true, tickMarks: 1, colorRole: 'amber' },
                { type: 'segment', id: 's_PF', from: 'P', to: 'F', showLength: true, tickMarks: 1, colorRole: 'amber' },
                { type: 'angle', id: 'ang_1', points: ['B', 'A', 'D'], arcCount: 1, colorRole: 'emerald' },
                { type: 'angle', id: 'ang_2', points: ['D', 'A', 'C'], arcCount: 1, colorRole: 'emerald' },
                { type: 'angle', id: 'ra_E', points: ['P', 'E', 'B'], rightAngleSquare: true, colorRole: 'amber' },
                { type: 'angle', id: 'ra_F', points: ['P', 'F', 'C'], rightAngleSquare: true, colorRole: 'amber' },
              ],
            },
          },
          {
            id: '9431-verify',
            kazanimCode: '9.4.3.1',
            phase: 'verify',
            title: 'Doğrula: İç Açıortay Oranı',
            microPromptLatex: 'İç açıortayın karşı kenarda ayırdığı parçalarla kenarlar arasındaki orantıyı kullanarak $x$ uzunluğunu bul.',
            question: { kind: 'parametric', id: 'p_9431', templateId: 'q_9431_angle_bisector_ratio', defaultSeed: 12 },
          },
        ],
      },
      {
        code: '9.4.3.2',
        title: 'Üçgenin kenarortaylarının özelliklerini elde eder.',
        shortTitle: 'Kenarortay, Ağırlık Merkezi (G) ve Muhteşem Üçlü',
        symbolsLatex: '$v_a,\\; G,\\; |AG| = 2|GD|$',
        summary: 'Ağırlık merkezinin 2:1 bölme oranı ve dik üçgende hipotenüse ait kenarortayın hipotenüsün yarısı olması.',
        steps: [
          {
            id: '9432-explore',
            kazanimCode: '9.4.3.2',
            phase: 'explore',
            title: 'Keşfet: Ağırlık Merkezi (G) ve 2:1 Oranı',
            microPromptLatex:
              '$A$ köşesini serbestçe sürükle. Üç kenarortayın tek bir $G$ (ağırlık merkezi) noktasında kesiştiğini ve $\\frac{|AG|}{|GD|} = 2$ oranının asla bozulmadığını gözlemle.',
            liveReadouts: [
              { labelLatex: '$|AG|$ / $|GD|$ Oranı', highlightId: 's_AG', compute: (s) => `${formatTrNumber(s.lengths.s_AG ?? 0, 2)} / ${formatTrNumber(s.lengths.s_GD ?? 0, 2)} = ${formatTrNumber((s.lengths.s_AG ?? 0) / Math.max(0.01, s.lengths.s_GD ?? 1), 2)}` },
              { labelLatex: '$m(\\widehat{BAC})$ ve $|AD| / |BC|$', highlightId: 'ang_A', compute: (s) => `${formatTrNumber(s.angles.ang_A ?? 0, 1)}° → oran ${formatTrNumber(((s.lengths.s_AG ?? 0) + (s.lengths.s_GD ?? 0)) / Math.max(0.01, s.lengths.s_BC ?? 1), 2)}` },
            ],
            scene: {
              id: 's_9432_exp',
              viewBoxWorld: { minX: -5, maxX: 5, minY: -2.8, maxY: 4.4 },
              showGrid: true,
              compassRuler: { enabled: true, allowedTools: ['select', 'point', 'ruler_segment', 'compass_circle'] },
              points: [
                { id: 'A', label: 'A', initial: { x: -0.8, y: 3.1 }, constraint: { kind: 'free', bounds: { minX: -3.5, maxX: 3.5, minY: 0.6, maxY: 3.9 } }, draggable: true, colorRole: 'amber' },
                { id: 'B', label: 'B', initial: { x: -3.5, y: -1.8 }, constraint: { kind: 'fixed' } },
                { id: 'C', label: 'C', initial: { x: 3.5, y: -1.8 }, constraint: { kind: 'fixed' } },
                { id: 'D', label: 'D', initial: { x: 0, y: -1.8 }, constraint: { kind: 'midpoint', p1: 'B', p2: 'C' } },
                { id: 'E', label: 'E', initial: { x: 0, y: 0 }, constraint: { kind: 'midpoint', p1: 'A', p2: 'C' } },
                { id: 'F', label: 'F', initial: { x: 0, y: 0 }, constraint: { kind: 'midpoint', p1: 'A', p2: 'B' } },
                { id: 'G', label: 'G', initial: { x: 0, y: 0 }, constraint: { kind: 'centroid', vertices: ['A', 'B', 'C'] }, colorRole: 'rose' },
              ],
              objects: [
                { type: 'polygon', id: 'tri_ABC', vertices: ['A', 'B', 'C'], fillRole: 'primary', fillOpacity: 0.06 },
                { type: 'segment', id: 's_AB', from: 'A', to: 'B', colorRole: 'primary' },
                { type: 'segment', id: 's_AC', from: 'A', to: 'C', colorRole: 'primary' },
                { type: 'segment', id: 's_BC', from: 'B', to: 'C', colorRole: 'primary' },
                { type: 'segment', id: 's_AG', from: 'A', to: 'G', showLength: true, colorRole: 'emerald' },
                { type: 'segment', id: 's_GD', from: 'G', to: 'D', showLength: true, colorRole: 'amber' },
                { type: 'segment', id: 's_BE', from: 'B', to: 'E', style: 'dashed', colorRole: 'muted' },
                { type: 'segment', id: 's_CF', from: 'C', to: 'F', style: 'dashed', colorRole: 'muted' },
                { type: 'angle', id: 'ang_A', points: ['B', 'A', 'C'], showMeasure: true, colorRole: 'primary' },
              ],
            },
          },
          {
            id: '9432-apply',
            kazanimCode: '9.4.3.2',
            phase: 'apply',
            title: 'Uygula: Muhteşem Üçlü Koşulunu Yakala',
            microPromptLatex:
              '$A$ köşesini öyle bir konuma sürükle ki $m(\\widehat{BAC}) = 90^\\circ$ olsun ve $|AD| = |BD| = |DC|$ (muhteşem üçlü) sağlansın.',
            scene: {
              id: 's_9432_app',
              viewBoxWorld: { minX: -5, maxX: 5, minY: -2.6, maxY: 4.5 },
              showGrid: true,
              points: [
                { id: 'A', label: 'A', initial: { x: 0, y: 3.4 }, constraint: { kind: 'free', bounds: { minX: -3.2, maxX: 3.2, minY: 0.5, maxY: 4.0 } }, draggable: true, colorRole: 'amber' },
                { id: 'B', label: 'B', initial: { x: -3.0, y: -1.6 }, constraint: { kind: 'fixed' } },
                { id: 'C', label: 'C', initial: { x: 3.0, y: -1.6 }, constraint: { kind: 'fixed' } },
                { id: 'D', label: 'D', initial: { x: 0, y: -1.6 }, constraint: { kind: 'midpoint', p1: 'B', p2: 'C' } },
              ],
              objects: [
                { type: 'polygon', id: 'tri_ABC', vertices: ['A', 'B', 'C'], fillRole: 'primary', fillOpacity: 0.07 },
                { type: 'segment', id: 's_AB', from: 'A', to: 'B', colorRole: 'primary' },
                { type: 'segment', id: 's_AC', from: 'A', to: 'C', colorRole: 'primary' },
                { type: 'segment', id: 's_BD', from: 'B', to: 'D', showLength: true, tickMarks: 1, colorRole: 'emerald' },
                { type: 'segment', id: 's_DC', from: 'D', to: 'C', showLength: true, tickMarks: 1, colorRole: 'emerald' },
                { type: 'segment', id: 's_AD', from: 'A', to: 'D', showLength: true, style: 'dashed', colorRole: 'amber' },
                { type: 'angle', id: 'ang_A', points: ['B', 'A', 'C'], showMeasure: true, colorRole: 'amber' },
              ],
            },
            question: {
              kind: 'manipulative_target',
              id: 'm_9432_super_triple',
              promptLatex: '$A$ köşesini sürükleyerek $m(\\widehat{BAC}) = 90^\\circ$ (±$2^\\circ$) yap ve $|AD| = 3\\text{ br}$ eşitliğini doğrula.',
              evaluate: (s) => {
                const a = s.angles.ang_A ?? 0;
                const ad = s.lengths.s_AD ?? 0;
                const passed = Math.abs(a - 90) <= 2.2;
                return {
                  passed,
                  feedbackLatex: passed
                    ? `Mükemmel! $m(\\widehat{BAC}) = ${formatTrNumber(a, 1)}^\\circ$ iken $|AD| = ${formatTrNumber(ad, 1)} = |BD| = |DC| = 3\\text{ br}$ oldu.`
                    : `Şu an $m(\\widehat{BAC}) = ${formatTrNumber(a, 1)}^\\circ$ ve $|AD| = ${formatTrNumber(ad, 1)}\\text{ br}$. $|AD| = 3\\text{ br}$ olacak şekilde $A$'yı ${ad > 3 ? 'D noktasına yaklaştır' : 'D noktasından uzaklaştır'}.`,
                };
              },
              hints: [
                { level: 1, highlightIds: ['s_AD', 's_BD', 's_DC'], promptLatex: '$|BD| = |DC| = 3\\text{ br}$. $m(\\widehat{BAC})=90^\\circ$ olması için $|AD|$ de $3\\text{ br}$ olmalıdır.' },
                { level: 2, highlightIds: ['ang_A'], promptLatex: '$A$ noktasını $D$ merkezli $3\\text{ br}$ yarıçaplı çember yayı üzerine (ör. $y = 1{,}4$ civarına) yaklaştır.' },
                { level: 3, highlightIds: ['s_AD', 'ang_A'], promptLatex: 'Dik üçgende hipotenüse ait kenarortay uzunluğu hipotenüsün yarısına eşittir.' },
              ],
            },
          },
          {
            id: '9432-verify',
            kazanimCode: '9.4.3.2',
            phase: 'verify',
            title: 'Doğrula: Ağırlık Merkezi ve Muhteşem Üçlü',
            microPromptLatex: 'Kenarortay özelliklerini kullanarak bilinmeyen uzunluğu hesapla.',
            question: { kind: 'parametric', id: 'p_9432', templateId: 'q_9432_centroid_ratio', defaultSeed: 8 },
          },
        ],
      },
      {
        code: '9.4.3.3',
        title: 'Üçgenin kenar orta dikmelerinin bir noktada kesiştiğini gösterir.',
        shortTitle: 'Kenar Orta Dikmeleri',
        symbolsLatex: '$|OA| = |OB| = |OC|$',
        summary: 'Kenar orta dikmelerinin tek bir noktada (çevrel çember merkezi) kesişmesi ve uç noktalara eşit uzaklık.',
        steps: [
          {
            id: '9433-explore',
            kazanimCode: '9.4.3.3',
            phase: 'explore',
            title: 'Keşfet: Orta Dikmelerin Kesişim Noktası',
            microPromptLatex:
              '$A$ köşesini sürükle. Üç kenar orta dikmesinin kesiştiği $O$ noktasının $A$, $B$ ve $C$ köşelerine olan uzaklıklarının daima eşit kaldığını gözlemle.',
            liveReadouts: [
              { labelLatex: '$|OA| = |OB| = |OC|$', highlightId: 's_OA', compute: (s) => `${formatTrNumber(s.lengths.s_OA ?? 0, 2)} br` },
            ],
            scene: {
              id: 's_9433_exp',
              viewBoxWorld: { minX: -5.5, maxX: 5.5, minY: -3.2, maxY: 4.5 },
              showGrid: true,
              compassRuler: { enabled: true, allowedTools: ['select', 'point', 'ruler_segment', 'compass_circle'] },
              points: [
                { id: 'A', label: 'A', initial: { x: -0.6, y: 3.1 }, constraint: { kind: 'free', bounds: { minX: -3.2, maxX: 3.2, minY: 0.7, maxY: 3.8 } }, draggable: true, colorRole: 'amber' },
                { id: 'B', label: 'B', initial: { x: -3.2, y: -1.6 }, constraint: { kind: 'fixed' } },
                { id: 'C', label: 'C', initial: { x: 3.2, y: -1.6 }, constraint: { kind: 'fixed' } },
                { id: 'O', label: 'O', initial: { x: 0, y: 0 }, constraint: { kind: 'circumcenter', vertices: ['A', 'B', 'C'] }, colorRole: 'rose' },
                { id: 'M1', label: 'M', initial: { x: 0, y: -1.6 }, constraint: { kind: 'midpoint', p1: 'B', p2: 'C' } },
                { id: 'M2', label: 'N', initial: { x: 0, y: 0 }, constraint: { kind: 'midpoint', p1: 'A', p2: 'C' } },
                { id: 'M3', label: 'K', initial: { x: 0, y: 0 }, constraint: { kind: 'midpoint', p1: 'A', p2: 'B' } },
              ],
              objects: [
                { type: 'polygon', id: 'tri_ABC', vertices: ['A', 'B', 'C'], fillRole: 'primary', fillOpacity: 0.06 },
                { type: 'circle', id: 'circ_O', center: 'O', radiusPoint: 'A', style: 'dashed', colorRole: 'emerald' },
                { type: 'segment', id: 's_AB', from: 'A', to: 'B', colorRole: 'primary' },
                { type: 'segment', id: 's_BC', from: 'B', to: 'C', colorRole: 'primary' },
                { type: 'segment', id: 's_AC', from: 'A', to: 'C', colorRole: 'primary' },
                { type: 'segment', id: 's_OM1', from: 'O', to: 'M1', style: 'dashed', colorRole: 'muted' },
                { type: 'segment', id: 's_OM2', from: 'O', to: 'M2', style: 'dashed', colorRole: 'muted' },
                { type: 'segment', id: 's_OM3', from: 'O', to: 'M3', style: 'dashed', colorRole: 'muted' },
                { type: 'segment', id: 's_OA', from: 'O', to: 'A', showLength: true, colorRole: 'amber' },
                { type: 'segment', id: 's_OB', from: 'O', to: 'B', colorRole: 'amber' },
                { type: 'segment', id: 's_OC', from: 'O', to: 'C', colorRole: 'amber' },
              ],
            },
          },
          {
            id: '9433-verify',
            kazanimCode: '9.4.3.3',
            phase: 'verify',
            title: 'Doğrula: Orta Dikme Özelliği',
            microPromptLatex: 'Orta dikme üzerindeki noktanın uç noktalara eşit uzaklık özelliğini uygula.',
            question: { kind: 'parametric', id: 'p_9433', templateId: 'q_9433_perp_bisector', defaultSeed: 19 },
          },
        ],
      },
      {
        code: '9.4.3.4',
        title: 'Üçgenin çeşidine göre yüksekliklerinin kesiştiği noktanın konumunu belirler.',
        shortTitle: 'Yükseklikler ve Diklik Merkezi',
        symbolsLatex: '$h_a,\\; h_b,\\; h_c$',
        summary: 'Dar, dik ve geniş açılı üçgende diklik merkezinin konumu; ikizkenar/eşkenar üçgende dikmeler toplamı.',
        steps: [
          {
            id: '9434-explore',
            kazanimCode: '9.4.3.4',
            phase: 'explore',
            title: 'Keşfet: Diklik Merkezinin (H) Hareketi',
            microPromptLatex:
              '$A$ köşesini sağa-sola sürükleyerek üçgeni **dar açılı**, **dik açılı** ve **geniş açılı** yap. Diklik merkezi $H$ noktasının sırasıyla iç bölgede, dik köşede ve dış bölgede nasıl yer değiştirdiğini izle.',
            liveReadouts: [
              {
                labelLatex: 'Üçgen Türü ve Diklik Merkezi Konumu',
                highlightId: 'tri_ABC',
                compute: (s) => {
                  const A = s.points.A;
                  const B = s.points.B;
                  const C = s.points.C;
                  if (!A || !B || !C) return '-';
                  const t = triangleTypeByAngles(A, B, C, 2.5);
                  if (t === 'dar') return 'Dar Açılı → H İç Bölgede';
                  if (t === 'dik') return 'Dik Açılı → H Dik Köşede';
                  return 'Geniş Açılı → H Dış Bölgede';
                },
              },
            ],
            scene: {
              id: 's_9434_exp',
              viewBoxWorld: { minX: -5.5, maxX: 5.5, minY: -3.5, maxY: 4.8 },
              showGrid: true,
              compassRuler: { enabled: true, allowedTools: ['select', 'point', 'ruler_segment', 'compass_circle'] },
              points: [
                { id: 'A', label: 'A', initial: { x: -0.6, y: 2.8 }, constraint: { kind: 'free', bounds: { minX: -4.2, maxX: 4.2, minY: 0.9, maxY: 3.8 } }, draggable: true, colorRole: 'amber' },
                { id: 'B', label: 'B', initial: { x: -2.4, y: -1.4 }, constraint: { kind: 'fixed' } },
                { id: 'C', label: 'C', initial: { x: 2.4, y: -1.4 }, constraint: { kind: 'fixed' } },
                { id: 'Ha', label: 'D', initial: { x: 0, y: -1.4 }, constraint: { kind: 'foot_of_perpendicular', from: 'A', lineA: 'B', lineB: 'C' } },
                { id: 'Hb', label: 'E', initial: { x: 0, y: 0 }, constraint: { kind: 'foot_of_perpendicular', from: 'B', lineA: 'A', lineB: 'C' } },
                { id: 'H', label: 'H', initial: { x: 0, y: 0 }, constraint: { kind: 'orthocenter', vertices: ['A', 'B', 'C'] }, colorRole: 'rose' },
              ],
              objects: [
                { type: 'polygon', id: 'tri_ABC', vertices: ['A', 'B', 'C'], fillRole: 'primary', fillOpacity: 0.08 },
                { type: 'segment', id: 's_AB', from: 'A', to: 'B', colorRole: 'primary' },
                { type: 'segment', id: 's_BC', from: 'B', to: 'C', colorRole: 'primary' },
                { type: 'segment', id: 's_AC', from: 'A', to: 'C', colorRole: 'primary' },
                { type: 'line', id: 'l_ha', through: ['A', 'Ha'], style: 'dashed', colorRole: 'emerald' },
                { type: 'line', id: 'l_hb', through: ['B', 'Hb'], style: 'dashed', colorRole: 'emerald' },
                { type: 'angle', id: 'ra_a', points: ['A', 'Ha', 'C'], rightAngleSquare: true, colorRole: 'emerald' },
                { type: 'angle', id: 'ang_B', points: ['A', 'B', 'C'], showMeasure: true, colorRole: 'amber' },
              ],
            },
          },
          {
            id: '9434-verify',
            kazanimCode: '9.4.3.4',
            phase: 'verify',
            title: 'Doğrula: Eşkenar Üçgende Dikmeler Toplamı',
            microPromptLatex: 'Eşkenar üçgen içindeki bir noktadan kenarlara indirilen dikmeler toplamı ile yükseklik arasındaki ilişkiyi kullan.',
            question: { kind: 'parametric', id: 'p_9434', templateId: 'q_9434_equilateral_perps', defaultSeed: 23 },
          },
        ],
      },
    ],
  },
  {
    id: '9.4.4',
    grade: 9,
    code: '9.4.4',
    title: 'Dik Üçgen ve Temel Trigonometrik Oranlar',
    hours: 14,
    available: true,
    kazanimCodes: ['9.4.4.1', '9.4.4.2', '9.4.4.3', '9.4.4.4'],
    forbiddenNotes: [
      'Birim çemberde yalnızca 0° ile 180° arası açılar ele alınır (9.4.4.4-a).',
      '11. ve 12. sınıf ileri trigonometri özdeşlikleri bu ünitede yer almaz.',
    ],
    kazanimlar: [
      {
        code: '9.4.4.1',
        title: 'Dik üçgende Pisagor teoremini elde ederek problemler çözer.',
        shortTitle: 'Pisagor Teoremi (Görsel Alan İspatı)',
        symbolsLatex: '$a^2 + b^2 = c^2$',
        summary: 'Kenarlara kurulan kare alanlarıyla Pisagor teoreminin görsel keşfi ve gerçek hayat uygulamaları.',
        steps: [
          {
            id: '9441-explore',
            kazanimCode: '9.4.4.1',
            phase: 'explore',
            title: 'Keşfet: Kenar Karelerinin Alan Dengesi',
            microPromptLatex:
              'Dik kenar uçlarını ($A$ veya $C$) sürükle. Dik kenarlara kurulan mavi ve yeşil karelerin alanları toplamının ($a^2 + b^2$) daima hipotenüs karesinin alanına ($c^2$) eşit kaldığını gör.',
            liveReadouts: [
              { labelLatex: '$a^2 + b^2$', highlightId: 'sq_a', compute: (s) => {
                const a = s.lengths.s_AB ?? 0;
                const b = s.lengths.s_BC ?? 0;
                return `${formatTrNumber(a * a, 1)} + ${formatTrNumber(b * b, 1)} = ${formatTrNumber(a * a + b * b, 1)}`;
              } },
              { labelLatex: '$c^2$ (Hipotenüs Karesi)', highlightId: 'sq_c', compute: (s) => {
                const c = s.lengths.s_AC ?? 0;
                return `${formatTrNumber(c * c, 1)}`;
              } },
            ],
            scene: {
              id: 's_9441_exp',
              viewBoxWorld: { minX: -5.5, maxX: 6.5, minY: -5.0, maxY: 6.2 },
              showGrid: true,
              points: [
                { id: 'B', label: 'B', initial: { x: -1.5, y: -1.2 }, constraint: { kind: 'fixed' } },
                { id: 'A', label: 'A', initial: { x: -1.5, y: 1.8 }, constraint: { kind: 'free', bounds: { minX: -1.5, maxX: -1.5, minY: 0.3, maxY: 2.8 } }, draggable: true, colorRole: 'amber' },
                { id: 'C', label: 'C', initial: { x: 2.5, y: -1.2 }, constraint: { kind: 'horizontal_line', y: -1.2, minX: 0.2, maxX: 3.3 }, draggable: true, colorRole: 'emerald' },
              ],
              objects: [
                { type: 'square_on_segment', id: 'sq_a', from: 'A', to: 'B', side: 'right', label: 'a²', colorRole: 'primary' },
                { type: 'square_on_segment', id: 'sq_b', from: 'B', to: 'C', side: 'right', label: 'b²', colorRole: 'emerald' },
                { type: 'square_on_segment', id: 'sq_c', from: 'C', to: 'A', side: 'right', label: 'c²', colorRole: 'amber' },
                { type: 'polygon', id: 'tri_ABC', vertices: ['A', 'B', 'C'], fillRole: 'primary', fillOpacity: 0.14 },
                { type: 'segment', id: 's_AB', from: 'A', to: 'B', showLength: true, colorRole: 'primary' },
                { type: 'segment', id: 's_BC', from: 'B', to: 'C', showLength: true, colorRole: 'emerald' },
                { type: 'segment', id: 's_AC', from: 'A', to: 'C', showLength: true, colorRole: 'amber' },
                { type: 'angle', id: 'ra_B', points: ['A', 'B', 'C'], rightAngleSquare: true, colorRole: 'primary' },
              ],
            },
            culturalNote: {
              title: 'Pythagoras (Pisagor, M.Ö. 570–495)',
              context: 'MEB 9.4.4.1-c Tarihsel Bağlam',
              summary:
                'Sisam Adası doğumlu Pythagoras ve okulu, dik üçgenin kenarları arasındaki $a^2 + b^2 = c^2$ bağıntısını sistematik ispat geleneğine kavuşturarak geometrinin en temel taşlarından birini oluşturmuştur.',
            },
          },
          {
            id: '9441-verify',
            kazanimCode: '9.4.4.1',
            phase: 'verify',
            title: 'Doğrula: Pisagor ve Gerçek Hayat Uygulaması',
            microPromptLatex: 'Pisagor teoremini kullanarak bilinmeyen kenarı hesapla.',
            question: { kind: 'parametric', id: 'p_9441', templateId: 'q_9441_pythagoras', defaultSeed: 10 },
          },
        ],
      },
      {
        code: '9.4.4.2',
        title: 'Öklid teoremini elde ederek problemler çözer.',
        shortTitle: 'Öklid Teoremi',
        symbolsLatex: '$h^2 = p \\cdot k,\\; b^2 = p \\cdot c$',
        summary: 'Dik üçgende hipotenüse indirilen yükseklik ve ayırdığı parçalar arasındaki bağıntılar (Euclid).',
        steps: [
          {
            id: '9442-explore',
            kazanimCode: '9.4.4.2',
            phase: 'explore',
            title: 'Keşfet: Dik Açıda Yükseklik ve Öklid Dengesi',
            microPromptLatex:
              '$A$ köşesini yarım çember yayı boyunca sürükle ($m(\\widehat{BAC})$ daima $90^\\circ$ kalır!). Yükseklik karesi $h^2$ ile $p \\cdot k$ çarpımının her konumda birbirine eşit kaldığını gözlemle.',
            liveReadouts: [
              { labelLatex: '$h^2 = |AH|^2$', highlightId: 's_AH', compute: (s) => formatTrNumber((s.lengths.s_AH ?? 0) ** 2, 2) },
              { labelLatex: '$p \\cdot k = |BH| \\cdot |HC|$', highlightId: 's_BH', compute: (s) => formatTrNumber((s.lengths.s_BH ?? 0) * (s.lengths.s_HC ?? 0), 2) },
            ],
            scene: {
              id: 's_9442_exp',
              viewBoxWorld: { minX: -5, maxX: 5, minY: -2.4, maxY: 4.5 },
              showGrid: true,
              points: [
                { id: 'O', label: '', initial: { x: 0, y: -1.4 }, constraint: { kind: 'fixed' }, hidden: true },
                { id: 'B', label: 'B', initial: { x: -3.5, y: -1.4 }, constraint: { kind: 'fixed' } },
                { id: 'C', label: 'C', initial: { x: 3.5, y: -1.4 }, constraint: { kind: 'fixed' } },
                { id: 'A', label: 'A', initial: { x: -1.5, y: 1.76 }, constraint: { kind: 'on_circle', center: 'O', radius: 3.5, minDeg: 18, maxDeg: 162 }, draggable: true, colorRole: 'amber' },
                { id: 'H', label: 'H', initial: { x: -1.5, y: -1.4 }, constraint: { kind: 'foot_of_perpendicular', from: 'A', lineA: 'B', lineB: 'C' } },
              ],
              objects: [
                { type: 'circle', id: 'semi_thales', center: 'O', radiusValue: 3.5, semicircleUpper: true, style: 'dashed', colorRole: 'muted' },
                { type: 'polygon', id: 'tri_ABC', vertices: ['A', 'B', 'C'], fillRole: 'primary', fillOpacity: 0.08 },
                { type: 'segment', id: 's_AB', from: 'A', to: 'B', showLength: true, colorRole: 'primary' },
                { type: 'segment', id: 's_AC', from: 'A', to: 'C', showLength: true, colorRole: 'primary' },
                { type: 'segment', id: 's_BH', from: 'B', to: 'H', showLength: true, colorRole: 'emerald' },
                { type: 'segment', id: 's_HC', from: 'H', to: 'C', showLength: true, colorRole: 'emerald' },
                { type: 'segment', id: 's_AH', from: 'A', to: 'H', showLength: true, style: 'dashed', colorRole: 'amber' },
                { type: 'angle', id: 'ra_A', points: ['B', 'A', 'C'], rightAngleSquare: true, colorRole: 'primary' },
                { type: 'angle', id: 'ra_H', points: ['A', 'H', 'C'], rightAngleSquare: true, colorRole: 'amber' },
              ],
            },
            culturalNote: {
              title: 'İskenderiyeli Euclid (Öklid)',
              context: 'MEB 9.4.4.2-b Tarihsel Bağlam',
              summary:
                'Euclid’in 13 ciltlik "Elemanlar" eseri, 2300 yıl boyunca düzlem geometrisinin aksiyomatik temelini oluşturmuş; dik üçgendeki benzerlikten doğan Öklid bağıntılarını kanıtlamıştır.',
            },
          },
          {
            id: '9442-verify',
            kazanimCode: '9.4.4.2',
            phase: 'verify',
            title: 'Doğrula: Öklid Yükseklik Bağıntısı',
            microPromptLatex: '$h^2 = p \\cdot k$ bağıntısını kullanarak yüksekliği hesapla.',
            question: { kind: 'parametric', id: 'p_9442', templateId: 'q_9442_euclid', defaultSeed: 15 },
          },
        ],
      },
      {
        code: '9.4.4.3',
        title: 'Dik üçgende dar açıların trigonometrik oranlarını hesaplar.',
        shortTitle: 'Dar Açıların Trigonometrik Oranları',
        symbolsLatex: '$\\sin x,\\; \\cos x,\\; \\tan x,\\; \\cot x$',
        summary: 'Dik üçgende sin, cos, tan, cot oranları ile 30°, 45° ve 60° özel dik üçgen değerleri.',
        steps: [
          {
            id: '9443-explore',
            kazanimCode: '9.4.4.3',
            phase: 'explore',
            title: 'Keşfet: Açıyı Değiştir, Oranları Gözlemle',
            microPromptLatex:
              '$A$ noktasını düşey kenar boyunca yukarı-aşağı sürükle. $m(\\widehat{ACB})$ açısı $30^\\circ$, $45^\\circ$ ve $60^\\circ$ değerlerine yaklaştıkça $\\sin, \\cos, \\tan, \\cot$ oranlarının nasıl değiştiğini incele.',
            liveReadouts: [
              { labelLatex: '$\\sin(\\widehat{C}) = \\frac{|AB|}{|AC|}$', highlightId: 's_AB', compute: (s) => formatTrNumber((s.lengths.s_AB ?? 0) / Math.max(0.01, s.lengths.s_AC ?? 1), 3) },
              { labelLatex: '$\\cos(\\widehat{C}) = \\frac{|BC|}{|AC|}$', highlightId: 's_BC', compute: (s) => formatTrNumber((s.lengths.s_BC ?? 0) / Math.max(0.01, s.lengths.s_AC ?? 1), 3) },
              { labelLatex: '$\\tan(\\widehat{C}) = \\frac{|AB|}{|BC|}$', highlightId: 'ang_C', compute: (s) => formatTrNumber((s.lengths.s_AB ?? 0) / Math.max(0.01, s.lengths.s_BC ?? 1), 3) },
            ],
            scene: {
              id: 's_9443_exp',
              viewBoxWorld: { minX: -4.5, maxX: 4.5, minY: -2.4, maxY: 5.0 },
              showGrid: true,
              points: [
                { id: 'B', label: 'B', initial: { x: -2.5, y: -1.6 }, constraint: { kind: 'fixed' } },
                { id: 'C', label: 'C', initial: { x: 2.5, y: -1.6 }, constraint: { kind: 'fixed' } },
                { id: 'A', label: 'A', initial: { x: -2.5, y: 1.29 }, constraint: { kind: 'free', bounds: { minX: -2.5, maxX: -2.5, minY: -0.4, maxY: 4.3 } }, draggable: true, colorRole: 'amber' },
              ],
              objects: [
                { type: 'polygon', id: 'tri_ABC', vertices: ['A', 'B', 'C'], fillRole: 'primary', fillOpacity: 0.08 },
                { type: 'segment', id: 's_AB', from: 'A', to: 'B', showLength: true, colorRole: 'amber' },
                { type: 'segment', id: 's_BC', from: 'B', to: 'C', showLength: true, colorRole: 'emerald' },
                { type: 'segment', id: 's_AC', from: 'A', to: 'C', showLength: true, colorRole: 'primary' },
                { type: 'angle', id: 'ra_B', points: ['A', 'B', 'C'], rightAngleSquare: true, colorRole: 'primary' },
                { type: 'angle', id: 'ang_C', points: ['A', 'C', 'B'], showMeasure: true, colorRole: 'emerald' },
              ],
            },
          },
          {
            id: '9443-verify',
            kazanimCode: '9.4.4.3',
            phase: 'verify',
            title: 'Doğrula: 30°–45°–60° Özel Dik Üçgenler',
            microPromptLatex: 'Özel açıların trigonometrik oranlarını kullanarak bilinmeyen kenarı bul.',
            question: { kind: 'parametric', id: 'p_9443', templateId: 'q_9443_trig_special', defaultSeed: 13 },
          },
        ],
      },
      {
        code: '9.4.4.4',
        title: 'Birim çemberi tanımlar ve trigonometrik oranları birim çemberin üzerindeki noktanın koordinatlarıyla ilişkilendirir.',
        shortTitle: 'Birim Çember (0° – 180°)',
        symbolsLatex: '$P(\\cos\\alpha,\\; \\sin\\alpha),\\; 0^\\circ \\le \\alpha \\le 180^\\circ$',
        summary: 'Yalnızca 0° ile 180° arasındaki açıların birim çember üzerindeki koordinatlarla sin, cos, tan, cot ilişkisi.',
        steps: [
          {
            id: '9444-explore',
            kazanimCode: '9.4.4.4',
            phase: 'explore',
            title: 'Keşfet: 0° – 180° Yarım Birim Çember',
            microPromptLatex:
              '$P$ noktasını üst yarım birim çember boyunca ($0^\\circ$ ile $180^\\circ$ arasında) sürükle. Geniş açılarda ($90^\\circ < \\alpha \\le 180^\\circ$) $\\cos\\alpha$ değerinin negatif, $\\sin\\alpha$ değerinin ise pozitif kaldığını gözlemle.',
            liveReadouts: [
              { labelLatex: 'Açı $\\alpha$', highlightId: 'ang_alpha', compute: (s) => `${formatTrNumber(s.unitCircle?.angleDeg ?? 0, 1)}°` },
              { labelLatex: '$\\cos\\alpha$ (x koordinatı)', highlightId: 's_cos', compute: (s) => formatTrNumber(s.unitCircle?.cosVal ?? 0, 3) },
              { labelLatex: '$\\sin\\alpha$ (y koordinatı)', highlightId: 's_sin', compute: (s) => formatTrNumber(s.unitCircle?.sinVal ?? 0, 3) },
            ],
            scene: {
              id: 's_9444_exp',
              viewBoxWorld: { minX: -1.5, maxX: 1.5, minY: -0.45, maxY: 1.45 },
              showAxes: true,
              showGrid: true,
              unitCircleMode: { pointId: 'P', centerId: 'O' },
              points: [
                { id: 'O', label: 'O', initial: { x: 0, y: 0 }, constraint: { kind: 'fixed' } },
                { id: 'X', label: 'A', initial: { x: 1, y: 0 }, constraint: { kind: 'fixed' } },
                { id: 'P', label: 'P', initial: { x: 0.5, y: 0.866 }, constraint: { kind: 'on_circle', center: 'O', radius: 1, minDeg: 0, maxDeg: 180 }, draggable: true, colorRole: 'amber', showCoordinates: true },
                { id: 'Px', label: '', initial: { x: 0.5, y: 0 }, constraint: { kind: 'foot_of_perpendicular', from: 'P', lineA: 'O', lineB: 'X' }, hidden: true },
              ],
              objects: [
                { type: 'circle', id: 'uc_semi', center: 'O', radiusValue: 1, semicircleUpper: true, colorRole: 'primary' },
                { type: 'segment', id: 's_OP', from: 'O', to: 'P', colorRole: 'amber', strokeWidth: 2.5 },
                { type: 'segment', id: 's_cos', from: 'O', to: 'Px', colorRole: 'primary', strokeWidth: 3 },
                { type: 'segment', id: 's_sin', from: 'Px', to: 'P', style: 'dashed', colorRole: 'emerald', strokeWidth: 2.5 },
                { type: 'angle', id: 'ang_alpha', points: ['X', 'O', 'P'], showMeasure: true, colorRole: 'amber' },
              ],
            },
            culturalNote: {
              title: "Ebu'l Vefa ve Gıyaseddin Cemşid",
              context: 'MEB 9.4.4.4-b Tarihsel Bağlam',
              summary:
                "10. yüzyılda Ebu'l Vefa el-Buzcani tanjant ve kotanjant tablolarını sistematikleştirerek birim yarıçap fikrini geliştirmiş; 15. yüzyılda Gıyaseddin Cemşid el-Kâşî sinüs değerlerini son derece yüksek duyarlılıkla hesaplamıştır.",
            },
          },
          {
            id: '9444-verify',
            kazanimCode: '9.4.4.4',
            phase: 'verify',
            title: 'Doğrula: Geniş ve Özel Açılarda Birim Çember',
            microPromptLatex: '$0^\\circ$ ile $180^\\circ$ aralığındaki açının trigonometrik değerini birim çember koordinatından bul.',
            question: { kind: 'parametric', id: 'p_9444', templateId: 'q_9444_unit_circle_0_180', defaultSeed: 4 },
          },
        ],
      },
    ],
  },
  {
    id: '9.4.5',
    grade: 9,
    code: '9.4.5',
    title: 'Üçgenin Alanı',
    hours: 12,
    available: true,
    kazanimCodes: ['9.4.5.1'],
    forbiddenNotes: [
      'Heron alan formülü, u·r ve abc/4R gibi müfredat dışı alan formülleri kullanılmaz (9.4.5.1).',
    ],
    kazanimlar: [
      {
        code: '9.4.5.1',
        title: 'Üçgenin alanı ile ilgili problemler çözer.',
        shortTitle: 'Taban-Yükseklik, İki Kenar-Açı ve Benzerlikte Alan',
        symbolsLatex: '$A(\\widehat{ABC}) = \\frac{a \\cdot h_a}{2} = \\frac{1}{2} b c \\sin A$',
        summary: 'Taban-yükseklik, iki kenar-aradaki açı, ortak taban/yükseklik ve benzer üçgenlerde k² alan oranı.',
        steps: [
          {
            id: '9451-explore',
            kazanimCode: '9.4.5.1',
            phase: 'explore',
            title: 'Keşfet: Paralel Rayda Tepe Kayarken Alan Değişir mi?',
            microPromptLatex:
              '$A$ köşesini $[BC]$ tabanına paralel $d$ doğrusu boyunca sağa ve sola sürükle. Üçgenin kenarları ve açıları değişse de taban ($|BC|$) ve yükseklik ($h_a$) sabit kaldığı için $A(\\widehat{ABC})$ alanının hiç değişmediğini gör.',
            liveReadouts: [
              { labelLatex: 'Taban $|BC|$ ve Yükseklik $h_a$', highlightId: 's_AH', compute: (s) => `${formatTrNumber(s.lengths.s_BC ?? 0, 1)} br · ${formatTrNumber(s.lengths.s_AH ?? 0, 1)} br` },
              { labelLatex: '$A(\\widehat{ABC}) = \\frac{|BC| \\cdot h_a}{2}$', highlightId: 'tri_ABC', compute: (s) => `${formatTrNumber(s.areas.tri_ABC ?? 0, 1)} br²` },
            ],
            scene: {
              id: 's_9451_exp',
              viewBoxWorld: { minX: -5.5, maxX: 5.5, minY: -2.6, maxY: 4.2 },
              showGrid: true,
              points: [
                { id: 'L1', label: '', initial: { x: -5, y: 2.4 }, constraint: { kind: 'fixed' }, hidden: true },
                { id: 'L2', label: '', initial: { x: 5, y: 2.4 }, constraint: { kind: 'fixed' }, hidden: true },
                { id: 'A', label: 'A', initial: { x: -1.0, y: 2.4 }, constraint: { kind: 'horizontal_line', y: 2.4, minX: -4.2, maxX: 4.2 }, draggable: true, colorRole: 'amber' },
                { id: 'B', label: 'B', initial: { x: -3.0, y: -1.6 }, constraint: { kind: 'fixed' } },
                { id: 'C', label: 'C', initial: { x: 3.0, y: -1.6 }, constraint: { kind: 'fixed' } },
                { id: 'H', label: 'H', initial: { x: -1.0, y: -1.6 }, constraint: { kind: 'foot_of_perpendicular', from: 'A', lineA: 'B', lineB: 'C' } },
              ],
              objects: [
                { type: 'line', id: 'l_par', through: ['L1', 'L2'], label: 'd // BC', style: 'dashed', colorRole: 'muted' },
                { type: 'polygon', id: 'tri_ABC', vertices: ['A', 'B', 'C'], showArea: true, fillRole: 'emerald', fillOpacity: 0.12 },
                { type: 'segment', id: 's_AB', from: 'A', to: 'B', colorRole: 'primary' },
                { type: 'segment', id: 's_AC', from: 'A', to: 'C', colorRole: 'primary' },
                { type: 'segment', id: 's_BC', from: 'B', to: 'C', showLength: true, parallelArrows: 1, colorRole: 'primary' },
                { type: 'segment', id: 's_AH', from: 'A', to: 'H', showLength: true, style: 'dashed', colorRole: 'amber' },
                { type: 'angle', id: 'ra_H', points: ['A', 'H', 'C'], rightAngleSquare: true, colorRole: 'amber' },
              ],
            },
          },
          {
            id: '9451-apply',
            kazanimCode: '9.4.5.1',
            phase: 'apply',
            title: 'Uygula: İki Kenar ve Açı ile Alan',
            microPromptLatex: 'İki kenar ve aradaki açı bağıntısını kullanarak üçgenin alanını hesapla.',
            question: { kind: 'parametric', id: 'p_9451_a', templateId: 'q_9451_area_variants', defaultSeed: 3 },
          },
          {
            id: '9451-verify',
            kazanimCode: '9.4.5.1',
            phase: 'verify',
            title: 'Doğrula: Benzerlik ve Alan Paylaşımı',
            microPromptLatex: 'Ortak yükseklik ve benzer üçgenlerde alan oranı ($k^2$) özelliklerini uygula.',
            question: { kind: 'parametric', id: 'p_9451_v', templateId: 'q_9451_area_variants', defaultSeed: 4 },
          },
        ],
      },
    ],
  },
];

void dist;
