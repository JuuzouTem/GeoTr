import type { UnitDef } from '../types/geometry';
import { formatTrNumber } from '../engine/geometryKernel';

export const GRADE_10_UNITS: UnitDef[] = [
  // =========================================================================
  // 10.5.1. ÇOKGENLER (6 Ders Saati)
  // =========================================================================
  {
    id: '10.5.1',
    grade: 10,
    code: '10.5.1',
    title: 'Çokgenler',
    hours: 6,
    available: true,
    kazanimCodes: ['10.5.1.1'],
    forbiddenNotes: [
      'İçbükey çokgenler, çokgen köşegen sayısı özellikleri ve genel çokgen alan problemleri yer almaz (MEB 10.5.1.1).',
    ],
    kazanimlar: [
      {
        code: '10.5.1.1',
        title: 'Çokgen kavramını açıklayarak işlemler yapar.',
        shortTitle: 'Dışbükey ve Düzgün Çokgenlerde Açı Ölçüleri',
        symbolsLatex: '$(n-2)\\cdot 180^\\circ, \\; \\frac{360^\\circ}{n}$',
        summary: 'Dışbükey çokgenlerde iç ve dış açılar toplamı ile düzgün çokgenlerde bir iç ve bir dış açı ölçüsü.',
        steps: [
          {
            id: '10.5.1.1_s1',
            kazanimCode: '10.5.1.1',
            phase: 'explore',
            title: 'Çokgeni Üçgenlere Böl ve İç Açıları Keşfet',
            microPromptLatex:
              'Kenar sayısı sürgüsünü $n=3$’ten $n=12$’ye doğru kaydır. $A_1$ köşesinden çizilen kesikli parçaların dışbükey $n$-geni her zaman kaç üçgene ayırdığını ve dış açıların toplamını incele.',
            scene: {
              id: 'scene_10511_explore',
              viewBoxWorld: { minX: -4.2, maxX: 4.2, minY: -3.6, maxY: 3.6 },
              showGrid: true,
              sliders: [
                { id: 'n_sides', label: 'Kenar Sayısı (n)', min: 3, max: 12, step: 1, initial: 5 },
              ],
              regularPolygonMode: {
                sidesSliderId: 'n_sides',
                showTriangulation: true,
                showExteriorAngles: true,
              },
              points: [],
              objects: [],
            },
            liveReadouts: [
              {
                labelLatex: 'Kenar sayısı ($n$)',
                compute: (s) => `${s.regularPolygon?.n ?? 5}`,
              },
              {
                labelLatex: 'Oluşan üçgen sayısı ($n-2$)',
                compute: (s) => `${s.regularPolygon?.triangleCount ?? 3} üçgen`,
              },
              {
                labelLatex: 'İç açılar toplamı $(n-2)\\cdot 180^\\circ$',
                compute: (s) => `${formatTrNumber(s.regularPolygon?.interiorSum ?? 540, 0)}°`,
              },
              {
                labelLatex: 'Bir iç açı / Bir dış açı',
                compute: (s) =>
                  `${formatTrNumber(s.regularPolygon?.oneInterior ?? 108, 1)}° / ${formatTrNumber(s.regularPolygon?.oneExterior ?? 72, 1)}°`,
              },
              {
                labelLatex: 'Dış açılar toplamı',
                compute: () => '360° (sabit)',
              },
            ],
            question: {
              kind: 'manipulative_target',
              id: 'mq_10511_oct',
              promptLatex: 'Sürgüyü hareket ettirerek bir dış açısı tam $45^\\circ$ olan düzgün çokgeni oluştur.',
              evaluate: (s) => {
                const n = s.regularPolygon?.n ?? 5;
                const ext = s.regularPolygon?.oneExterior ?? 72;
                const passed = n === 8;
                return {
                  passed,
                  feedbackLatex: passed
                    ? 'Harika! $n = 8$ (düzgün sekizgen) için bir dış açı $\\frac{360^\\circ}{8} = 45^\\circ$ ve bir iç açı $135^\\circ$ olur.'
                    : `Şu an $n = ${n}$ ve bir dış açı $${formatTrNumber(ext, 1)}^\\circ$. $360^\\circ / n = 45^\\circ$ olması için kenar sayısını ayarla.`,
                };
              },
              hints: [
                {
                  level: 1,
                  highlightIds: [],
                  promptLatex: 'Düzgün çokgende tüm dış açılar eşittir ve toplamları daima $360^\\circ$ dir.',
                },
                {
                  level: 2,
                  highlightIds: [],
                  promptLatex: '$\\frac{360^\\circ}{n} = 45^\\circ$ eşitliğini sağlayan $n$ değerini bul.',
                },
                {
                  level: 3,
                  highlightIds: [],
                  promptLatex: '$n = \\frac{360}{45} = 8$ olduğundan sürgüyü $n=8$ (düzgün sekizgen) konumuna getir.',
                },
              ],
            },
          },
          {
            id: '10.5.1.1_s2',
            kazanimCode: '10.5.1.1',
            phase: 'verify',
            title: 'Doğrula: Düzgün Çokgende Açı Hesabı',
            microPromptLatex: 'Dışbükey düzgün çokgende dış açılar toplamı $360^\\circ$ özelliğini kullanarak aşağıdaki soruyu çöz.',
            question: {
              kind: 'parametric',
              id: 'pq_10511',
              templateId: 'q_10511_regular_polygon_angles',
              defaultSeed: 101,
            },
          },
        ],
      },
    ],
  },

  // =========================================================================
  // 10.5.2. DÖRTGENLER VE ÖZELLİKLERİ (10 Ders Saati)
  // =========================================================================
  {
    id: '10.5.2',
    grade: 10,
    code: '10.5.2',
    title: 'Dörtgenler ve Özellikleri',
    hours: 10,
    available: true,
    kazanimCodes: ['10.5.2.1'],
    forbiddenNotes: [
      'Dörtgende dışbükey/içbükey ayrımı kavramsal olarak verilir; işlemler yalnızca dışbükey dörtgenlerle sınırlandırılır (MEB 10.5.2.1).',
    ],
    kazanimlar: [
      {
        code: '10.5.2.1',
        title: 'Dörtgenin temel elemanlarını ve özelliklerini açıklayarak problemler çözer.',
        shortTitle: 'Dışbükey Dörtgende Açı, Çevre ve Köşegen Alanı',
        symbolsLatex: '$Ç(ABCD), \\; A(ABCD), \\; [AC] \\perp [BD]$',
        summary: 'Dışbükey/içbükey ayrımı, iç açılar toplamının 360° olması, çevre ve köşegenleri dik kesişen dörtgende alan.',
        steps: [
          {
            id: '10.5.2.1_s1',
            kazanimCode: '10.5.2.1',
            phase: 'explore',
            title: 'Dışbükey ve İçbükey Dörtgen Ayrımı',
            microPromptLatex:
              '$C$ köşesini dörtgenin içine doğru sürükleyerek şeklin nasıl **içbükey** hâle geldiğini gör; ardından tekrar dışbükey konuma getirerek köşegenleri dikleştir ($m(\\widehat{AEB}) = 90^\\circ$).',
            scene: {
              id: 'scene_10521_explore',
              viewBoxWorld: { minX: -5.2, maxX: 5.2, minY: -3.6, maxY: 3.8 },
              showGrid: true,
              quadConvexityPolygonId: 'q_ABCD',
              points: [
                { id: 'A', label: 'A', initial: { x: -3.0, y: -1.6 }, constraint: { kind: 'free', bounds: { minX: -4.5, maxX: -0.5, minY: -2.8, maxY: 0.4 } }, draggable: true, colorRole: 'amber', labelOffset: { x: -12, y: 16 } },
                { id: 'B', label: 'B', initial: { x: 2.8, y: -1.6 }, constraint: { kind: 'free', bounds: { minX: 0.5, maxX: 4.5, minY: -2.8, maxY: 0.4 } }, draggable: true, colorRole: 'amber', labelOffset: { x: 12, y: 16 } },
                { id: 'C', label: 'C', initial: { x: 2.4, y: 2.2 }, constraint: { kind: 'free', bounds: { minX: -2.5, maxX: 4.5, minY: -1.4, maxY: 3.2 } }, draggable: true, colorRole: 'amber', labelOffset: { x: 12, y: -12 } },
                { id: 'D', label: 'D', initial: { x: -2.0, y: 2.4 }, constraint: { kind: 'free', bounds: { minX: -4.5, maxX: 1.5, minY: 0.5, maxY: 3.2 } }, draggable: true, colorRole: 'amber', labelOffset: { x: -12, y: -12 } },
                { id: 'E', label: 'E', initial: { x: 0, y: 0 }, constraint: { kind: 'line_intersection', a1: 'A', a2: 'C', b1: 'B', b2: 'D' }, colorRole: 'emerald', labelOffset: { x: 0, y: -12 } },
              ],
              objects: [
                { type: 'polygon', id: 'q_ABCD', vertices: ['A', 'B', 'C', 'D'], showArea: true, fillRole: 'primary', fillOpacity: 0.08 },
                { type: 'segment', id: 's_AB', from: 'A', to: 'B', showLength: true, colorRole: 'primary' },
                { type: 'segment', id: 's_BC', from: 'B', to: 'C', showLength: true, colorRole: 'primary' },
                { type: 'segment', id: 's_CD', from: 'C', to: 'D', showLength: true, colorRole: 'primary' },
                { type: 'segment', id: 's_DA', from: 'D', to: 'A', showLength: true, colorRole: 'primary' },
                { type: 'segment', id: 'd_AC', from: 'A', to: 'C', style: 'dashed', colorRole: 'emerald' },
                { type: 'segment', id: 'd_BD', from: 'B', to: 'D', style: 'dashed', colorRole: 'amber' },
                { type: 'angle', id: 'ang_E', points: ['A', 'E', 'B'], showMeasure: true, colorRole: 'rose' },
              ],
            },
            liveReadouts: [
              {
                labelLatex: 'Dörtgen Türü',
                highlightId: 'q_ABCD',
                compute: (s) => (s.quadConvexity?.isConvex ? 'Dışbükey (Konveks)' : 'İçbükey (Konkav)'),
              },
              {
                labelLatex: 'İç açılar toplamı',
                compute: (s) => `${formatTrNumber(s.quadConvexity?.angleSum ?? 360, 0)}°`,
              },
              {
                labelLatex: 'Çevre $Ç(ABCD)$',
                highlightId: 'q_ABCD',
                compute: (s) => `${formatTrNumber(s.perimeters.q_ABCD ?? 0, 1)} br`,
              },
              {
                labelLatex: 'Köşegen açısı $m(\\widehat{AEB})$',
                highlightId: 'ang_E',
                compute: (s) => `${formatTrNumber(s.angles.ang_E ?? 0, 1)}°`,
              },
              {
                labelLatex: '$\\frac{1}{2}|AC|\\cdot|BD|\\cdot\\sin\\alpha$',
                highlightId: 'd_AC',
                compute: (s) => {
                  const e = s.lengths.d_AC ?? 0;
                  const f = s.lengths.d_BD ?? 0;
                  const ang = ((s.angles.ang_E ?? 90) * Math.PI) / 180;
                  return `${formatTrNumber(0.5 * e * f * Math.sin(ang), 1)} br²`;
                },
              },
            ],
            question: {
              kind: 'manipulative_target',
              id: 'mq_10521_perp',
              promptLatex: 'Dörtgen **dışbükey** kalacak biçimde köşeleri sürükleyerek köşegenleri dik kesiştir ($88^\\circ \\le m(\\widehat{AEB}) \\le 92^\\circ$).',
              evaluate: (s) => {
                const convex = s.quadConvexity?.isConvex ?? false;
                const ang = s.angles.ang_E ?? 0;
                const passed = convex && Math.abs(ang - 90) <= 2.2;
                return {
                  passed,
                  feedbackLatex: passed
                    ? `Doğru! Dışbükey dörtgende $[AC] \\perp [BD]$ olduğunda $\\sin 90^\\circ = 1$ ve $A(ABCD) = \\frac{1}{2}|AC|\\cdot|BD|$ olur.`
                    : !convex
                    ? 'Şu an şekil içbükey oldu. $C$ köşesini dışarı çekerek dörtgeni dışbükey yap.'
                    : `Köşegen açısı şu an $${formatTrNumber(ang, 1)}^\\circ$. Köşelerden birini kaydırarak $90^\\circ$’ye yaklaştır.`,
                };
              },
              hints: [
                {
                  level: 1,
                  highlightIds: ['d_AC', 'd_BD', 'ang_E'],
                  promptLatex: 'Kesikli iki köşegenin kesiştiği $E$ noktasındaki kırmızı açı ölçüsünü izle.',
                },
                {
                  level: 2,
                  highlightIds: ['ang_E'],
                  promptLatex: '$C$ veya $D$ köşesini yatayda sağa/sola kaydırarak $[AC]$ ile $[BD]$ arasındaki açıyı $90^\\circ$ yap.',
                },
                {
                  level: 3,
                  highlightIds: ['d_AC', 'd_BD'],
                  promptLatex: 'Dörtgen dışbükey iken $m(\\widehat{AEB}) \\approx 90^\\circ$ olduğunda dik açı karesi belirecektir.',
                },
              ],
            },
          },
          {
            id: '10.5.2.1_s2',
            kazanimCode: '10.5.2.1',
            phase: 'verify',
            title: 'Doğrula: Dışbükey Dörtgende Açı ve Alan',
            microPromptLatex: 'Dışbükey dörtgenin iç açılar toplamı ve dik köşegenli alan bağıntısını uygula.',
            question: {
              kind: 'parametric',
              id: 'pq_10521',
              templateId: 'q_10521_quadrilateral_props',
              defaultSeed: 202,
            },
          },
        ],
      },
    ],
  },

  // =========================================================================
  // 10.5.3. ÖZEL DÖRTGENLER (34 Ders Saati)
  // =========================================================================
  {
    id: '10.5.3',
    grade: 10,
    code: '10.5.3',
    title: 'Özel Dörtgenler',
    hours: 34,
    available: true,
    kazanimCodes: ['10.5.3.1'],
    forbiddenNotes: [
      'Özel dörtgenler hiyerarşik ilişki gözetilerek işlenir; origami, tangram ve geleneksel mimari motifleri içerilir (MEB 10.5.3.1).',
    ],
    kazanimlar: [
      {
        code: '10.5.3.1',
        title: 'Özel dörtgenlerin açı, kenar, köşegen ve alan özelliklerini hiyerarşik ilişki gözeterek açıklayarak problemler çözer.',
        shortTitle: 'Özel Dörtgenler Hiyerarşisi ve Motif Uygulamaları',
        symbolsLatex: '$[AB] // [DC], \\; A(ABCD) = \\frac{a+c}{2}\\cdot h, \\; \\frac{e\\cdot f}{2}$',
        summary: 'Yamuk → Paralelkenar → Eşkenar Dörtgen / Dikdörtgen → Kare ve Deltoid hiyerarşisi; origami, tangram ve geleneksel mimari.',
        steps: [
          {
            id: '10.5.3.1_s1',
            kazanimCode: '10.5.3.1',
            phase: 'explore',
            title: 'Özel Dörtgenler Hiyerarşi Makinesi',
            microPromptLatex:
              'Soldaki hiyerarşi şeridinden sırayla **Yamuk → Paralelkenar → Eşkenar Dörtgen / Dikdörtgen → Kare** ve **Deltoid** seçerek her yeni koşulun hangi kenar, açı ve köşegen özelliklerini kazandırdığını incele.',
            specialQuadExplorer: true,
            culturalNote: {
              title: 'Kapsama Hiyerarşisi (MEB 10.5.3.1-a)',
              context: 'Yamuk ⊃ Paralelkenar ⊃ (Eşkenar Dörtgen ∩ Dikdörtgen = Kare)',
              summary:
                'Her kare aynı zamanda bir dikdörtgen ve bir eşkenar dörtgendir; her eşkenar dörtgen ve dikdörtgen bir paralelkenardır; her paralelkenar ise özel bir yamuktur. Bu sayede üst sınıfın tüm özellikleri alt sınıflara doğrudan aktarılır.',
            },
          },
          {
            id: '10.5.3.1_s2',
            kazanimCode: '10.5.3.1',
            phase: 'formalize',
            title: 'Yamukta Orta Taban ve Alan Bağıntısı',
            microPromptLatex:
              'Üst taban uçları $D$ ve $C$’yi yatay paralel ray üzerinde sürükle. Yan kenar orta noktalarını birleştiren orta taban $|EF|$’nin daima $\\frac{|AB|+|DC|}{2}$’ye eşit olduğunu gözlemle.',
            scene: {
              id: 'scene_10531_trapezoid',
              viewBoxWorld: { minX: -5.2, maxX: 5.2, minY: -3.2, maxY: 3.4 },
              showGrid: true,
              points: [
                { id: 'A', label: 'A', initial: { x: -3.5, y: -1.6 }, constraint: { kind: 'fixed' }, labelOffset: { x: -12, y: 16 } },
                { id: 'B', label: 'B', initial: { x: 3.5, y: -1.6 }, constraint: { kind: 'fixed' }, labelOffset: { x: 12, y: 16 } },
                { id: 'D', label: 'D', initial: { x: -2.0, y: 1.6 }, constraint: { kind: 'horizontal_line', y: 1.6, minX: -4.0, maxX: -0.4 }, draggable: true, colorRole: 'amber', labelOffset: { x: -10, y: -12 } },
                { id: 'C', label: 'C', initial: { x: 1.8, y: 1.6 }, constraint: { kind: 'horizontal_line', y: 1.6, minX: 0.4, maxX: 4.0 }, draggable: true, colorRole: 'amber', labelOffset: { x: 10, y: -12 } },
                { id: 'E', label: 'E', initial: { x: 0, y: 0 }, constraint: { kind: 'midpoint', p1: 'A', p2: 'D' }, colorRole: 'emerald', labelOffset: { x: -14, y: 2 } },
                { id: 'F', label: 'F', initial: { x: 0, y: 0 }, constraint: { kind: 'midpoint', p1: 'B', p2: 'C' }, colorRole: 'emerald', labelOffset: { x: 14, y: 2 } },
                { id: 'H', label: 'H', initial: { x: -2.0, y: -1.6 }, constraint: { kind: 'foot_of_perpendicular', from: 'D', lineA: 'A', lineB: 'B' }, colorRole: 'muted', labelOffset: { x: 0, y: 16 } },
              ],
              objects: [
                { type: 'polygon', id: 'q_trap', vertices: ['A', 'B', 'C', 'D'], showArea: true, fillRole: 'primary', fillOpacity: 0.08 },
                { type: 'segment', id: 's_AB', from: 'A', to: 'B', showLength: true, parallelArrows: 1, colorRole: 'primary' },
                { type: 'segment', id: 's_DC', from: 'D', to: 'C', showLength: true, parallelArrows: 1, colorRole: 'primary' },
                { type: 'segment', id: 's_AD', from: 'A', to: 'D', colorRole: 'primary' },
                { type: 'segment', id: 's_BC', from: 'B', to: 'C', colorRole: 'primary' },
                { type: 'segment', id: 's_EF', from: 'E', to: 'F', showLength: true, style: 'dashed', parallelArrows: 1, colorRole: 'emerald' },
                { type: 'segment', id: 's_h', from: 'D', to: 'H', showLength: true, style: 'dotted', colorRole: 'amber' },
                { type: 'angle', id: 'ra_H', points: ['D', 'H', 'B'], rightAngleSquare: true, colorRole: 'amber' },
              ],
            },
            liveReadouts: [
              {
                labelLatex: '$\\frac{|AB| + |DC|}{2}$',
                highlightId: 's_AB',
                compute: (s) => `${formatTrNumber(((s.lengths.s_AB ?? 0) + (s.lengths.s_DC ?? 0)) / 2, 2)} br`,
              },
              {
                labelLatex: 'Orta taban $|EF|$',
                highlightId: 's_EF',
                compute: (s) => `${formatTrNumber(s.lengths.s_EF ?? 0, 2)} br`,
              },
              {
                labelLatex: '$A(ABCD) = |EF| \\cdot h$',
                highlightId: 'q_trap',
                compute: (s) => `${formatTrNumber(s.areas.q_trap ?? 0, 2)} br²`,
              },
            ],
            question: {
              kind: 'manipulative_target',
              id: 'mq_10531_trap_area',
              promptLatex: '$D$ ve $C$ köşelerini sürükleyerek üst tabanı $|DC| = 3\\text{ br}$ yap (alt taban $|AB| = 7\\text{ br}$ iken orta taban $|EF| = 5\\text{ br}$ olsun).',
              evaluate: (s) => {
                const top = s.lengths.s_DC ?? 0;
                const mid = s.lengths.s_EF ?? 0;
                const passed = Math.abs(top - 3) <= 0.25;
                return {
                  passed,
                  feedbackLatex: passed
                    ? `Harika! $|DC| \\approx 3\\text{ br}$ ve $|AB| = 7\\text{ br}$ olduğunda orta taban $|EF| = \\frac{7+3}{2} = ${formatTrNumber(mid, 1)}\\text{ br}$ olur.`
                    : `Şu an $|DC| = ${formatTrNumber(top, 1)}\\text{ br}$ ve $|EF| = ${formatTrNumber(mid, 1)}\\text{ br}$. $|DC|$ uzunluğunu $3\\text{ br}$’ye yaklaştır.`,
                };
              },
              hints: [
                {
                  level: 1,
                  highlightIds: ['s_DC', 's_EF'],
                  promptLatex: '$D$ ve $C$ noktalarını birbirine yaklaştırarak üst taban $|DC|$ değerini küçült.',
                },
                {
                  level: 2,
                  highlightIds: ['s_AB', 's_DC', 's_EF'],
                  promptLatex: '$|AB| = 7\\text{ br}$ sabit olduğu için $|EF| = 5\\text{ br}$ olması $|DC| = 3\\text{ br}$ demektir.',
                },
                {
                  level: 3,
                  highlightIds: ['s_DC'],
                  promptLatex: '$D$’yi yaklaşık $x = -1{,}5$ ve $C$’yi $x = 1{,}5$ hizasına getir.',
                },
              ],
            },
          },
          {
            id: '10.5.3.1_s3',
            kazanimCode: '10.5.3.1',
            phase: 'apply',
            title: 'Tangram, Origami ve Geleneksel Mimari Motifleri',
            microPromptLatex:
              'Bir $ABCD$ karesinin köşegenleri ve kenar orta noktalarıyla elde edilen **Tangram / Origami** katlama ayrışımını incele. $P$ noktasını sürükleyerek kareden elde edilen paralelkenar ve eşkenar dörtgen parçalarının toplam alanının değişmediğini gör.',
            scene: {
              id: 'scene_10531_tangram',
              viewBoxWorld: { minX: -4.2, maxX: 4.2, minY: -3.2, maxY: 3.4 },
              showGrid: true,
              points: [
                { id: 'A', label: 'A', initial: { x: -2.4, y: -2.4 }, constraint: { kind: 'fixed' }, labelOffset: { x: -12, y: 16 } },
                { id: 'B', label: 'B', initial: { x: 2.4, y: -2.4 }, constraint: { kind: 'fixed' }, labelOffset: { x: 12, y: 16 } },
                { id: 'C', label: 'C', initial: { x: 2.4, y: 2.4 }, constraint: { kind: 'fixed' }, labelOffset: { x: 12, y: -12 } },
                { id: 'D', label: 'D', initial: { x: -2.4, y: 2.4 }, constraint: { kind: 'fixed' }, labelOffset: { x: -12, y: -12 } },
                { id: 'O', label: 'O', initial: { x: 0, y: 0 }, constraint: { kind: 'midpoint', p1: 'A', p2: 'C' }, colorRole: 'amber' },
                { id: 'M1', label: 'M', initial: { x: 0, y: -2.4 }, constraint: { kind: 'midpoint', p1: 'A', p2: 'B' }, colorRole: 'emerald' },
                { id: 'M2', label: 'N', initial: { x: 2.4, y: 0 }, constraint: { kind: 'midpoint', p1: 'B', p2: 'C' }, colorRole: 'emerald' },
                { id: 'K', label: 'K', initial: { x: -1.2, y: -1.2 }, constraint: { kind: 'midpoint', p1: 'A', p2: 'O' }, colorRole: 'rose' },
                { id: 'L', label: 'L', initial: { x: 1.2, y: -1.2 }, constraint: { kind: 'midpoint', p1: 'M1', p2: 'M2' }, colorRole: 'rose' },
              ],
              objects: [
                { type: 'polygon', id: 't_big1', vertices: ['A', 'D', 'O'], fillRole: 'primary', fillOpacity: 0.14 },
                { type: 'polygon', id: 't_big2', vertices: ['D', 'C', 'O'], fillRole: 'secondary', fillOpacity: 0.14 },
                { type: 'polygon', id: 't_med', vertices: ['M1', 'B', 'M2'], fillRole: 'amber', fillOpacity: 0.16 },
                { type: 'polygon', id: 't_para', vertices: ['A', 'M1', 'L', 'K'], fillRole: 'emerald', fillOpacity: 0.18 },
                { type: 'polygon', id: 't_sq', vertices: ['O', 'K', 'M1', 'L'], fillRole: 'rose', fillOpacity: 0.16 },
                { type: 'polygon', id: 't_sm1', vertices: ['O', 'L', 'M2'], fillRole: 'amber', fillOpacity: 0.12 },
                { type: 'polygon', id: 't_sm2', vertices: ['O', 'M2', 'C'], fillRole: 'emerald', fillOpacity: 0.12 },
                { type: 'segment', id: 'sq_AB', from: 'A', to: 'B', colorRole: 'primary' },
                { type: 'segment', id: 'sq_BC', from: 'B', to: 'C', colorRole: 'primary' },
                { type: 'segment', id: 'sq_CD', from: 'C', to: 'D', colorRole: 'primary' },
                { type: 'segment', id: 'sq_DA', from: 'D', to: 'A', colorRole: 'primary' },
                { type: 'segment', id: 'fold_AC', from: 'A', to: 'C', style: 'dashed', colorRole: 'amber' },
                { type: 'segment', id: 'fold_DO', from: 'D', to: 'O', style: 'dashed', colorRole: 'amber' },
                { type: 'segment', id: 'fold_M1M2', from: 'M1', to: 'M2', style: 'dashed', colorRole: 'emerald' },
                { type: 'segment', id: 'fold_KM1', from: 'K', to: 'M1', style: 'dashed', colorRole: 'rose' },
                { type: 'segment', id: 'fold_OL', from: 'O', to: 'L', style: 'dashed', colorRole: 'rose' },
              ],
            },
            liveReadouts: [
              {
                labelLatex: 'Büyük Kare Alanı $A(ABCD)$',
                compute: (s) => `${formatTrNumber((s.lengths.sq_AB ?? 4.8) ** 2, 2)} br²`,
              },
              {
                labelLatex: 'Paralelkenar $A(AMLK)$ ($\\frac{1}{8}$)',
                highlightId: 't_para',
                compute: (s) => `${formatTrNumber(s.areas.t_para ?? 0, 2)} br²`,
              },
              {
                labelLatex: 'İç Kare $A(OKML)$ ($\\frac{1}{8}$)',
                highlightId: 't_sq',
                compute: (s) => `${formatTrNumber(s.areas.t_sq ?? 0, 2)} br²`,
              },
            ],
            culturalNote: {
              title: 'Origami, Tangram ve Geleneksel Mimari Motifleri (MEB 10.5.3.1-b)',
              context: 'Anadolu Selçuklu Taş İşçiliği, Çini Geometrisi ve Kâğıt Katlama',
              summary:
                'Selçuklu kümbet ve medrese bezemelerinde kare, eşkenar dörtgen ve deltoid parçalarının açı ve simetri uyumuyla düzlem döşemeleri oluşturulur. Origami katlamaları ve 7 parçalı Tangram karesi de tüm parçaların alanları toplamının ana karenin alanını ($a^2$) koruduğunu somut biçimde gösterir.',
            },
          },
          {
            id: '10.5.3.1_s4',
            kazanimCode: '10.5.3.1',
            phase: 'verify',
            title: 'Doğrula (1/2): Yamuk Orta Taban ve Alan',
            microPromptLatex: 'Yamuğun orta taban ve alan bağıntılarını kullanarak parametrik soruyu çöz.',
            question: {
              kind: 'parametric',
              id: 'pq_10531_trap',
              templateId: 'q_10531_trapezoid_midsegment',
              defaultSeed: 301,
            },
          },
          {
            id: '10.5.3.1_s5',
            kazanimCode: '10.5.3.1',
            phase: 'verify',
            title: 'Doğrula (2/2): Eşkenar Dörtgen ve Deltoid',
            microPromptLatex: 'Köşegenlerin dik kesişme ve ortalama özelliklerini kullanarak alanı hesapla.',
            question: {
              kind: 'parametric',
              id: 'pq_10531_diag',
              templateId: 'q_10531_special_quad_diagonals',
              defaultSeed: 302,
            },
          },
        ],
      },
    ],
  },

  // =========================================================================
  // 10.6.1. KATI CİSİMLER — PRİZMALAR VE PİRAMİTLER (20 Ders Saati)
  // =========================================================================
  {
    id: '10.6.1',
    grade: 10,
    code: '10.6.1',
    title: 'Katı Cisimler (Prizmalar ve Piramitler)',
    hours: 20,
    available: true,
    kazanimCodes: ['10.6.1.1'],
    forbiddenNotes: [
      'Yalnızca üçgen, dörtgen (küp dâhil) ve altıgen dik prizma ile dik piramitler kapsanır; eğik cisimler yer almaz (MEB 10.6.1.1-a).',
    ],
    kazanimlar: [
      {
        code: '10.6.1.1',
        title: 'Dik prizmalar ve dik piramitlerin uzunluk, alan ve hacim bağıntılarını oluşturur.',
        shortTitle: '3D Dik Prizma ve Dik Piramit Açınım, Alan ve Hacim',
        symbolsLatex: '$A_{\\text{yanal}} = Ç_{\\text{taban}}\\cdot h, \\; V_{\\text{prizma}} = A_t\\cdot h, \\; V_{\\text{piramit}} = \\frac{1}{3}A_t\\cdot h$',
        summary: 'Üçgen, dörtgen ve altıgen dik prizma ile dik piramitlerde açınım, yüzey alanı, yan yüz yüksekliği ve hacim.',
        steps: [
          {
            id: '10.6.1.1_s1',
            kazanimCode: '10.6.1.1',
            phase: 'explore',
            title: '3D Dik Prizmalarda Açınım = Yüzey Alanı',
            microPromptLatex:
              '3D sahneyi fare veya parmağınla döndür. Alt kontrol çubuğundan **üçgen, kare, dikdörtgen ve altıgen dik prizma** arasında geçiş yap ve **Açınım** sürgüsünü %100’e çekerek tüm yan yüzlerin açılışını gözlemle.',
            scene3D: {
              id: 'scene3d_10611_prism_explore',
              solidKind: 'hexagonal_prism',
              allowSolidSwitch: true,
              allowedSolids: ['triangular_prism', 'square_prism', 'rectangular_prism', 'hexagonal_prism'],
              baseEdge: 3,
              baseDepth: 2.5,
              height: 4.5,
              initialUnfold: 0,
              allowDimensionSliders: true,
            },
            liveReadouts3D: [
              {
                labelLatex: 'Taban Alanı ($A_{\\text{taban}}$)',
                compute: (m) => `${formatTrNumber(m.baseArea, 2)} br²`,
              },
              {
                labelLatex: 'Yanal Alan ($Ç_{\\text{taban}}\\cdot h$)',
                compute: (m) => `${formatTrNumber(m.lateralArea, 2)} br²`,
              },
              {
                labelLatex: 'Toplam Yüzey Alanı ($2A_t + A_y$)',
                compute: (m) => `${formatTrNumber(m.totalSurfaceArea, 2)} br²`,
              },
              {
                labelLatex: 'Açınım Yüzleri Alan Toplamı',
                compute: (m) =>
                  `${formatTrNumber(m.netFaces.reduce((a, f) => a + f.area, 0), 2)} br² (${m.netFaces.length} yüz)`,
              },
              {
                labelLatex: 'Hacim ($V = A_{\\text{taban}} \\cdot h$)',
                compute: (m) => `${formatTrNumber(m.volume, 2)} br³`,
              },
            ],
            question: {
              kind: 'manipulative_3d_target',
              id: 'mq3d_10611_unfold',
              promptLatex: 'Prizmanın açınımını tamamen görmek için alt paneldeki **Açınım** sürgüsünü en az **%90** konumuna getir.',
              evaluate3D: (m) => {
                const pct = Math.round(m.unfoldProgress * 100);
                const passed = m.unfoldProgress >= 0.9;
                return {
                  passed,
                  feedbackLatex: passed
                    ? `Harika! Açınım %${pct} düzeyinde: ${m.netFaces.length} yüzün alanları toplamı tam olarak toplam yüzey alanına ($${formatTrNumber(m.totalSurfaceArea, 2)}\\text{ br}^2$) eşittir.`
                    : `Açınım şu an %${pct}. Alt kontrol panelindeki Açınım sürgüsünü sağa (%90+) çekerek prizmayı düzleme aç.`,
                };
              },
              hints: [
                {
                  level: 1,
                  highlightIds: [],
                  promptLatex: '3D sahnenin altındaki kontrol çubuğunda "Açınım (Katla / Aç)" sürgüsünü bul.',
                },
                {
                  level: 2,
                  highlightIds: [],
                  promptLatex: 'Sürgüyü %90 veya %100 değerine getirdiğinde üst kapak ve tüm yan dikdörtgenler taban düzlemine yatacaktır.',
                },
                {
                  level: 3,
                  highlightIds: [],
                  promptLatex: 'Sürgüyü en sağa (%100) çek; üstten bakış için "Üstten" kamera düğmesine basabilirsin.',
                },
              ],
            },
          },
          {
            id: '10.6.1.1_s2',
            kazanimCode: '10.6.1.1',
            phase: 'formalize',
            title: '3D Dik Piramitler: Yan Yüz Yüksekliği ve 1/3 Hacim',
            microPromptLatex:
              '**Şeffaf** düğmesine basarak kare dik piramidin içindeki dik üçgeni (sarı cisim yüksekliği $h$, yeşil taban merkez uzaklığı $r$, kırmızı yan yüz yüksekliği $h_y$) incele. **Kesit** düğmesiyle yarı yükseklikteki benzer taban kesitini gör.',
            scene3D: {
              id: 'scene3d_10611_pyramid_explore',
              solidKind: 'square_pyramid',
              allowSolidSwitch: true,
              allowedSolids: ['triangular_pyramid', 'square_pyramid', 'hexagonal_pyramid'],
              baseEdge: 6,
              height: 4,
              initialUnfold: 0,
              allowDimensionSliders: true,
            },
            liveReadouts3D: [
              {
                labelLatex: 'Taban Alanı ($A_{\\text{taban}}$)',
                compute: (m) => `${formatTrNumber(m.baseArea, 2)} br²`,
              },
              {
                labelLatex: 'Yan Yüz Yüksekliği ($h_y = \\sqrt{h^2 + r^2}$)',
                compute: (m) => `${formatTrNumber(m.slantHeight ?? 0, 2)} br`,
              },
              {
                labelLatex: 'Yanal Alan / Toplam Yüzey Alanı',
                compute: (m) => `${formatTrNumber(m.lateralArea, 1)} / ${formatTrNumber(m.totalSurfaceArea, 1)} br²`,
              },
              {
                labelLatex: 'Piramit Hacmi ($V = \\frac{1}{3}A_t \\cdot h$)',
                compute: (m) => `${formatTrNumber(m.volume, 2)} br³`,
              },
              {
                labelLatex: 'Eş Tabanlı Prizma Hacmi ($3V$)',
                compute: (m) => `${formatTrNumber(m.volume * 3, 2)} br³`,
              },
            ],
            question: {
              kind: 'manipulative_3d_target',
              id: 'mq3d_10611_pyr_section',
              promptLatex: 'Piramidi kapalı tutup ($<%10$ açınım) alt panelden **Kesit** düzlemini açarak yarı yükseklikteki tabana paralel kesiti gözlemle.',
              evaluate3D: (m) => {
                const passed = m.crossSectionVisible && m.unfoldProgress <= 0.1;
                return {
                  passed,
                  feedbackLatex: passed
                    ? 'Tebrikler! Tabana paralel kesit, taban çokgeniyle benzerdir; yarı yükseklikte kenar oranı $\\frac{1}{2}$ ve kesit alanı oranı $\\frac{1}{4}$ olur.'
                    : 'Alt panelden "Kesit" düğmesini aktif et ve piramidin kapalı (%0) olduğundan emin ol.',
                };
              },
              hints: [
                {
                  level: 1,
                  highlightIds: [],
                  promptLatex: 'Alt kontrol panelinde "Kesit" yazılı düğmeye tıkla.',
                },
                {
                  level: 2,
                  highlightIds: [],
                  promptLatex: 'Kesit düzlemi, piramit kapalı konumdayken (Açınım %0) yeşil yarı saydam düzlem olarak görünür.',
                },
                {
                  level: 3,
                  highlightIds: [],
                  promptLatex: 'Açınım sürgüsünü %0 yap ve "Kesit" düğmesini etkinleştir.',
                },
              ],
            },
          },
          {
            id: '10.6.1.1_s3',
            kazanimCode: '10.6.1.1',
            phase: 'verify',
            title: 'Doğrula (1/2): Dik Prizmalarda Alan ve Hacim',
            microPromptLatex: '3D modeli dilediğin gibi döndürüp açarak aşağıdaki dik prizma problemini çöz.',
            question: {
              kind: 'parametric',
              id: 'pq_10611_prism',
              templateId: 'q_10611_prism_metrics',
              defaultSeed: 401,
            },
          },
          {
            id: '10.6.1.1_s4',
            kazanimCode: '10.6.1.1',
            phase: 'verify',
            title: 'Doğrula (2/2): Dik Piramitlerde Alan ve Hacim',
            microPromptLatex: 'Kare dik piramitte Pisagor ile yan yüz yüksekliğini ($h_y$) veya $\\frac{1}{3}$ hacim bağıntısını uygula.',
            question: {
              kind: 'parametric',
              id: 'pq_10611_pyr',
              templateId: 'q_10611_pyramid_metrics',
              defaultSeed: 402,
            },
          },
        ],
      },
    ],
  },
];
