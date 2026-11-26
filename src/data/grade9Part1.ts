import type { UnitDef } from '../types/geometry';
import { angleDeg, dist, formatTrNumber } from '../engine/geometryKernel';

export const GRADE_9_UNITS_PART_1: UnitDef[] = [
  {
    id: '9.4.1',
    grade: 9,
    code: '9.4.1',
    title: 'Üçgenlerde Temel Kavramlar',
    hours: 10,
    available: true,
    kazanimCodes: ['9.4.1.1', '9.4.1.2', '9.4.1.3'],
    forbiddenNotes: [
      'Açıortaylarla ilgili ileri ezber açı formülleri yerine yalnızca iç ve dış açı temel özellikleri işlenir.',
    ],
    kazanimlar: [
      {
        code: '9.4.1.1',
        title: 'Üçgende açı özellikleri ile ilgili işlemler yapar.',
        shortTitle: 'Doğruda ve Üçgende Açılar',
        symbolsLatex: '$\\widehat{ABC},\\; m(\\widehat{ABC}),\\; [AB],\\; |AB|$',
        summary: 'Paralel iki doğru ve kesen ilişkisi, üçgende iç/dış açı toplamları, ikizkenar ve eşkenar üçgen açıları.',
        steps: [
          {
            id: '9411-explore',
            kazanimCode: '9.4.1.1',
            phase: 'explore',
            title: 'Keşfet: Üçgende İç ve Dış Açı İlişkisi',
            microPromptLatex:
              'Köşelerden $A$ noktasını sürükle ve iç açıların toplamı ile $C$ köşesindeki dış açı $m(\\widehat{ACD})$ arasındaki değişmeyen ilişkiyi gözlemle.',
            liveReadouts: [
              {
                labelLatex: '$m(\\widehat{BAC}) + m(\\widehat{ABC}) + m(\\widehat{ACB})$',
                highlightId: 'tri_ABC',
                compute: (s) => {
                  const sum = (s.angles.ang_A ?? 0) + (s.angles.ang_B ?? 0) + (s.angles.ang_C ?? 0);
                  return `${formatTrNumber(sum, 1)}°`;
                },
              },
              {
                labelLatex: '$m(\\widehat{BAC}) + m(\\widehat{ABC})$',
                highlightId: 'ang_A',
                compute: (s) => `${formatTrNumber((s.angles.ang_A ?? 0) + (s.angles.ang_B ?? 0), 1)}°`,
              },
              {
                labelLatex: 'Dış Açı $m(\\widehat{ACD})$',
                highlightId: 'ang_ext',
                compute: (s) => `${formatTrNumber(s.angles.ang_ext ?? 0, 1)}°`,
              },
            ],
            scene: {
              id: 's_9411_exp',
              viewBoxWorld: { minX: -5, maxX: 6.5, minY: -3, maxY: 4.5 },
              showGrid: true,
              points: [
                { id: 'A', label: 'A', initial: { x: -0.6, y: 2.8 }, constraint: { kind: 'free', bounds: { minX: -3.5, maxX: 3.5, minY: 0.6, maxY: 3.8 } }, draggable: true, colorRole: 'amber' },
                { id: 'B', label: 'B', initial: { x: -3.4, y: -1.6 }, constraint: { kind: 'fixed' } },
                { id: 'C', label: 'C', initial: { x: 2.4, y: -1.6 }, constraint: { kind: 'fixed' } },
                { id: 'D', label: 'D', initial: { x: 5.2, y: -1.6 }, constraint: { kind: 'fixed' } },
              ],
              objects: [
                { type: 'polygon', id: 'tri_ABC', vertices: ['A', 'B', 'C'], fillRole: 'primary', fillOpacity: 0.08 },
                { type: 'segment', id: 'seg_AB', from: 'A', to: 'B', colorRole: 'primary' },
                { type: 'segment', id: 'seg_AC', from: 'A', to: 'C', colorRole: 'primary' },
                { type: 'segment', id: 'seg_BC', from: 'B', to: 'C', colorRole: 'primary' },
                { type: 'segment', id: 'seg_CD', from: 'C', to: 'D', style: 'dashed', colorRole: 'muted' },
                { type: 'angle', id: 'ang_A', points: ['B', 'A', 'C'], showMeasure: true, colorRole: 'primary' },
                { type: 'angle', id: 'ang_B', points: ['A', 'B', 'C'], showMeasure: true, colorRole: 'emerald' },
                { type: 'angle', id: 'ang_C', points: ['A', 'C', 'B'], showMeasure: true, colorRole: 'muted' },
                { type: 'angle', id: 'ang_ext', points: ['A', 'C', 'D'], showMeasure: true, colorRole: 'amber' },
              ],
            },
            culturalNote: {
              title: 'Mustafa Kemal Atatürk ve Geometri Terimleri',
              context: 'MEB 9.4.1.1-a Tarihsel Bağlam',
              summary:
                'Mustafa Kemal Atatürk 1936–1937 kışında yazdığı Geometri kitabıyla üçgen (müselles), açı (zaviye), kenar (dıl), ikizkenar, eşkenar, dikey ve yatay gibi bugün kullandığımız Türkçe geometri terimlerini bilim dilimize kazandırmıştır.',
            },
          },
          {
            id: '9411-formalize',
            kazanimCode: '9.4.1.1',
            phase: 'formalize',
            title: 'Kavra: İkizkenar ve Eşkenar Üçgende Açı',
            microPromptLatex:
              'Bir üçgende iç açılar toplamı $180^\\circ$, bir dış açının ölçüsü kendisine komşu olmayan iki iç açının toplamına eşittir. $A$ noktasını yatay çizgide değil dikey eksende sürükleyerek $|AB|=|AC|$ ikizkenar üçgeninde taban açılarının daima eşit kaldığını gör.',
            liveReadouts: [
              { labelLatex: '$|AB|$ ve $|AC|$', highlightId: 'seg_AB', compute: (s) => `${formatTrNumber(s.lengths.seg_AB ?? 0, 1)} br = ${formatTrNumber(s.lengths.seg_AC ?? 0, 1)} br` },
              { labelLatex: 'Taban Açıları $m(\\widehat{ABC}) = m(\\widehat{ACB})$', highlightId: 'ang_B', compute: (s) => `${formatTrNumber(s.angles.ang_B ?? 0, 1)}°` },
            ],
            scene: {
              id: 's_9411_form',
              viewBoxWorld: { minX: -5, maxX: 5, minY: -2.6, maxY: 4.6 },
              showGrid: true,
              points: [
                { id: 'A', label: 'A', initial: { x: 0, y: 2.8 }, constraint: { kind: 'free', bounds: { minX: 0, maxX: 0, minY: 0.4, maxY: 4.1 } }, draggable: true, colorRole: 'amber' },
                { id: 'B', label: 'B', initial: { x: -3, y: -1.6 }, constraint: { kind: 'fixed' } },
                { id: 'C', label: 'C', initial: { x: 3, y: -1.6 }, constraint: { kind: 'fixed' } },
              ],
              objects: [
                { type: 'polygon', id: 'tri_ABC', vertices: ['A', 'B', 'C'], fillRole: 'emerald', fillOpacity: 0.08 },
                { type: 'segment', id: 'seg_AB', from: 'A', to: 'B', tickMarks: 1, showLength: true, colorRole: 'primary' },
                { type: 'segment', id: 'seg_AC', from: 'A', to: 'C', tickMarks: 1, showLength: true, colorRole: 'primary' },
                { type: 'segment', id: 'seg_BC', from: 'B', to: 'C', showLength: true, colorRole: 'muted' },
                { type: 'angle', id: 'ang_A', points: ['B', 'A', 'C'], showMeasure: true, colorRole: 'amber' },
                { type: 'angle', id: 'ang_B', points: ['A', 'B', 'C'], showMeasure: true, colorRole: 'emerald' },
                { type: 'angle', id: 'ang_C', points: ['A', 'C', 'B'], showMeasure: true, colorRole: 'emerald' },
              ],
            },
          },
          {
            id: '9411-apply',
            kazanimCode: '9.4.1.1',
            phase: 'apply',
            title: 'Uygula: Eşkenar Üçgen İnşa Et',
            microPromptLatex:
              '$A$ köşesini düşey eksen boyunca öyle bir konuma sürükle ki tüm iç açılar $60^\\circ$ olsun ve eşkenar üçgen oluşsun.',
            scene: {
              id: 's_9411_app',
              viewBoxWorld: { minX: -5, maxX: 5, minY: -2.6, maxY: 4.8 },
              showGrid: true,
              points: [
                { id: 'A', label: 'A', initial: { x: 0, y: 1.0 }, constraint: { kind: 'free', bounds: { minX: 0, maxX: 0, minY: 0.4, maxY: 4.2 } }, draggable: true, colorRole: 'amber' },
                { id: 'B', label: 'B', initial: { x: -2.5, y: -1.5 }, constraint: { kind: 'fixed' } },
                { id: 'C', label: 'C', initial: { x: 2.5, y: -1.5 }, constraint: { kind: 'fixed' } },
              ],
              objects: [
                { type: 'polygon', id: 'tri_ABC', vertices: ['A', 'B', 'C'], fillRole: 'primary', fillOpacity: 0.08 },
                { type: 'segment', id: 'seg_AB', from: 'A', to: 'B', showLength: true, colorRole: 'primary' },
                { type: 'segment', id: 'seg_AC', from: 'A', to: 'C', showLength: true, colorRole: 'primary' },
                { type: 'segment', id: 'seg_BC', from: 'B', to: 'C', showLength: true, colorRole: 'emerald' },
                { type: 'angle', id: 'ang_A', points: ['B', 'A', 'C'], showMeasure: true, colorRole: 'amber' },
                { type: 'angle', id: 'ang_B', points: ['A', 'B', 'C'], showMeasure: true, colorRole: 'emerald' },
                { type: 'angle', id: 'ang_C', points: ['A', 'C', 'B'], showMeasure: true, colorRole: 'emerald' },
              ],
            },
            question: {
              kind: 'manipulative_target',
              id: 'm_9411_equilateral',
              promptLatex: '$A$ noktasını sürükleyerek $m(\\widehat{BAC}) = 60^\\circ$ (±$2^\\circ$) olan bir **eşkenar üçgen** oluştur.',
              evaluate: (s) => {
                const a = s.angles.ang_A ?? 0;
                const passed = Math.abs(a - 60) <= 2;
                return {
                  passed,
                  feedbackLatex: passed
                    ? `Harika! Tüm iç açılar $60^\\circ$ ve tüm kenarlar $|AB|=|BC|=|AC|=5\\text{ br}$ oldu.`
                    : `Şu an $m(\\widehat{BAC}) = ${formatTrNumber(a, 1)}^\\circ$. $A$ noktasını ${a > 60 ? 'yukarı' : 'aşağı'} doğru sürükle.`,
                };
              },
              hints: [
                { level: 1, highlightIds: ['ang_A', 'seg_BC'], promptLatex: 'Eşkenar üçgende tüm kenarlar $|BC| = 5\\text{ br}$ uzunluğuna eşit olmalıdır.' },
                { level: 2, highlightIds: ['seg_AB', 'seg_AC'], promptLatex: '$A$ noktasını yukarı çekerek $m(\\widehat{BAC})$ açısını küçült ve $60^\\circ$ civarına getir.' },
                { level: 3, highlightIds: ['ang_A', 'ang_B', 'ang_C'], promptLatex: '$|AB| = |AC| = 5\\text{ br}$ olduğunda her üç açı da $60^\\circ$ olur.' },
              ],
            },
          },
          {
            id: '9411-verify',
            kazanimCode: '9.4.1.1',
            phase: 'verify',
            title: 'Doğrula: İkizkenar ve Dış Açı Uygulaması',
            microPromptLatex: 'Öğrendiğin iç-dış açı ve ikizkenar özelliklerini deterministik soru üzerinde uygula.',
            question: { kind: 'parametric', id: 'p_9411', templateId: 'q_9411_isosceles_exterior', defaultSeed: 11 },
          },
        ],
      },
      {
        code: '9.4.1.2',
        title: 'Üçgenin kenar uzunlukları ile bu kenarların karşılarındaki açıların ölçülerini ilişkilendirir.',
        shortTitle: 'Açı-Kenar Bağıntıları',
        symbolsLatex: '$m(\\widehat{A}) > m(\\widehat{B}) \\iff |BC| > |AC|$',
        summary: 'Bir üçgende en uzun kenarın karşısında en büyük açı, en kısa kenarın karşısında en küçük açı bulunur.',
        steps: [
          {
            id: '9412-explore',
            kazanimCode: '9.4.1.2',
            phase: 'explore',
            title: 'Keşfet: Açıyı Büyüt, Karşı Kenarı İzle',
            microPromptLatex:
              '$A$ köşesini sağa ve sola sürükle. Hangi açı en büyükse onun karşısındaki kenarın daima en uzun olduğunu gözlemle.',
            liveReadouts: [
              { labelLatex: '$m(\\widehat{A})$ karşısı $|BC|$', highlightId: 'seg_BC', compute: (s) => `${formatTrNumber(s.angles.ang_A ?? 0, 1)}° → ${formatTrNumber(s.lengths.seg_BC ?? 0, 1)} br` },
              { labelLatex: '$m(\\widehat{B})$ karşısı $|AC|$', highlightId: 'seg_AC', compute: (s) => `${formatTrNumber(s.angles.ang_B ?? 0, 1)}° → ${formatTrNumber(s.lengths.seg_AC ?? 0, 1)} br` },
              { labelLatex: '$m(\\widehat{C})$ karşısı $|AB|$', highlightId: 'seg_AB', compute: (s) => `${formatTrNumber(s.angles.ang_C ?? 0, 1)}° → ${formatTrNumber(s.lengths.seg_AB ?? 0, 1)} br` },
            ],
            scene: {
              id: 's_9412_exp',
              viewBoxWorld: { minX: -5, maxX: 5, minY: -2.6, maxY: 4.4 },
              showGrid: true,
              points: [
                { id: 'A', label: 'A', initial: { x: -1.4, y: 2.6 }, constraint: { kind: 'free', bounds: { minX: -4.0, maxX: 4.0, minY: 0.6, maxY: 3.8 } }, draggable: true, colorRole: 'amber' },
                { id: 'B', label: 'B', initial: { x: -3.2, y: -1.6 }, constraint: { kind: 'fixed' } },
                { id: 'C', label: 'C', initial: { x: 3.2, y: -1.6 }, constraint: { kind: 'fixed' } },
              ],
              objects: [
                { type: 'polygon', id: 'tri_ABC', vertices: ['A', 'B', 'C'], fillRole: 'primary', fillOpacity: 0.08 },
                { type: 'segment', id: 'seg_AB', from: 'A', to: 'B', showLength: true, colorRole: 'primary' },
                { type: 'segment', id: 'seg_AC', from: 'A', to: 'C', showLength: true, colorRole: 'emerald' },
                { type: 'segment', id: 'seg_BC', from: 'B', to: 'C', showLength: true, colorRole: 'amber' },
                { type: 'angle', id: 'ang_A', points: ['B', 'A', 'C'], showMeasure: true, colorRole: 'amber' },
                { type: 'angle', id: 'ang_B', points: ['A', 'B', 'C'], showMeasure: true, colorRole: 'emerald' },
                { type: 'angle', id: 'ang_C', points: ['A', 'C', 'B'], showMeasure: true, colorRole: 'primary' },
              ],
            },
          },
          {
            id: '9412-apply',
            kazanimCode: '9.4.1.2',
            phase: 'apply',
            title: 'Uygula: En Uzun Kenarı Değiştir',
            microPromptLatex: '$A$ köşesini öyle bir yere taşı ki $|AB|$ kenarı üçgenin **kesin olarak en uzun kenarı** olsun.',
            scene: {
              id: 's_9412_app',
              viewBoxWorld: { minX: -5, maxX: 5, minY: -2.6, maxY: 4.4 },
              showGrid: true,
              points: [
                { id: 'A', label: 'A', initial: { x: -1.5, y: 2.4 }, constraint: { kind: 'free', bounds: { minX: -4.2, maxX: 4.2, minY: 0.4, maxY: 3.9 } }, draggable: true, colorRole: 'amber' },
                { id: 'B', label: 'B', initial: { x: -2.5, y: -1.6 }, constraint: { kind: 'fixed' } },
                { id: 'C', label: 'C', initial: { x: 2.5, y: -1.6 }, constraint: { kind: 'fixed' } },
              ],
              objects: [
                { type: 'polygon', id: 'tri_ABC', vertices: ['A', 'B', 'C'], fillRole: 'primary', fillOpacity: 0.08 },
                { type: 'segment', id: 'seg_AB', from: 'A', to: 'B', showLength: true, colorRole: 'rose' },
                { type: 'segment', id: 'seg_AC', from: 'A', to: 'C', showLength: true, colorRole: 'emerald' },
                { type: 'segment', id: 'seg_BC', from: 'B', to: 'C', showLength: true, colorRole: 'primary' },
                { type: 'angle', id: 'ang_C', points: ['A', 'C', 'B'], showMeasure: true, colorRole: 'rose' },
              ],
            },
            question: {
              kind: 'manipulative_target',
              id: 'm_9412_longest_ab',
              promptLatex: '$A$ köşesini sürükleyerek $|AB|$ kenarını en uzun kenar ($|AB| > |BC|$ ve $|AB| > |AC|$) yap.',
              evaluate: (s) => {
                const ab = s.lengths.seg_AB ?? 0;
                const ac = s.lengths.seg_AC ?? 0;
                const bc = s.lengths.seg_BC ?? 0;
                const passed = ab > bc + 0.3 && ab > ac + 0.3;
                return {
                  passed,
                  feedbackLatex: passed
                    ? `Doğru! $m(\\widehat{ACB}) = ${formatTrNumber(s.angles.ang_C ?? 0, 1)}^\\circ$ en büyük açı olduğundan karşısındaki $|AB| = ${formatTrNumber(ab, 1)}\\text{ br}$ en uzun kenar oldu.`
                    : `Şu an $|AB| = ${formatTrNumber(ab, 1)}$, $|BC| = ${formatTrNumber(bc, 1)}$, $|AC| = ${formatTrNumber(ac, 1)}$. $m(\\widehat{ACB})$ açısını genişletmek için $A$'yı sağa doğru taşı.`,
                };
              },
              hints: [
                { level: 1, highlightIds: ['seg_AB', 'ang_C'], promptLatex: '$|AB|$ kenarının karşısındaki açı $m(\\widehat{ACB})$ dir.' },
                { level: 2, highlightIds: ['ang_C'], promptLatex: '$m(\\widehat{ACB})$ açısını $90^\\circ$ üzerine çıkarmak için $A$ noktasını $C$ köşesinin sağına doğru sürükle.' },
                { level: 3, highlightIds: ['seg_AB', 'ang_C'], promptLatex: 'Geniş açının karşısındaki kenar daima üçgenin en uzun kenarıdır.' },
              ],
            },
          },
          {
            id: '9412-verify',
            kazanimCode: '9.4.1.2',
            phase: 'verify',
            title: 'Doğrula: Kenar Sıralaması',
            microPromptLatex: 'Verilen iki iç açıdan üçüncüyü bul ve kenarları büyükten küçüğe sırala.',
            question: { kind: 'parametric', id: 'p_9412', templateId: 'q_9412_angle_side_order', defaultSeed: 14 },
          },
        ],
      },
      {
        code: '9.4.1.3',
        title: 'Uzunlukları verilen üç doğru parçasının hangi durumlarda üçgen oluşturduğunu değerlendirir.',
        shortTitle: 'Üçgen Eşitsizliği',
        symbolsLatex: '$|b - c| < a < b + c$',
        summary: 'Üç doğru parçasının üçgen oluşturabilmesi için her kenar diğer ikisinin farkından büyük, toplamından küçük olmalıdır.',
        steps: [
          {
            id: '9413-explore',
            kazanimCode: '9.4.1.3',
            phase: 'explore',
            title: 'Keşfet: Çubuklar Ne Zaman Kapanır?',
            microPromptLatex:
              'Taban çubuğu $|BC| = 7\\text{ br}$ sabit. $a$ ve $b$ çubuklarının uzunluklarını kaydırarak hangi değerlerde uçların birleşip üçgen oluşturduğunu test et.',
            liveReadouts: [
              { labelLatex: '$a + b$ ile $c = 7$ karşılaştırması', compute: (s) => {
                const ti = s.triangleInequality;
                if (!ti) return '-';
                return `${formatTrNumber(ti.a + ti.b, 1)} ${ti.a + ti.b > ti.c ? '>' : '≤'} ${ti.c}`;
              } },
              { labelLatex: 'Üçgen Durumu', compute: (s) => (s.triangleInequality?.formsTriangle ? 'Üçgen Oluşur' : 'Kapanmıyor (Üçgen Oluşmaz)') },
            ],
            scene: {
              id: 's_9413_exp',
              viewBoxWorld: { minX: -6, maxX: 6, minY: -2.8, maxY: 4.8 },
              showGrid: true,
              allowDegenerate: true,
              sliders: [
                { id: 'sideA', label: 'Sol Çubuk (a)', min: 1, max: 9, step: 0.5, initial: 2.5, unit: 'br' },
                { id: 'sideB', label: 'Sağ Çubuk (b)', min: 1, max: 9, step: 0.5, initial: 3.5, unit: 'br' },
              ],
              triangleInequalityMode: { baseLength: 7, sideASliderId: 'sideA', sideBSliderId: 'sideB' },
              points: [],
              objects: [],
            },
          },
          {
            id: '9413-apply',
            kazanimCode: '9.4.1.3',
            phase: 'apply',
            title: 'Uygula: Üçgeni Kapat',
            microPromptLatex:
              'Taban $c = 7\\text{ br}$ ve $a = 3\\text{ br}$ iken $b$ kaydırıcısını üçgen oluşturacak en küçük tam sayı değerine ayarla.',
            scene: {
              id: 's_9413_app',
              viewBoxWorld: { minX: -6, maxX: 6, minY: -2.8, maxY: 4.8 },
              showGrid: true,
              allowDegenerate: true,
              sliders: [
                { id: 'sideA', label: 'Sol Çubuk (a = 3 sabit)', min: 3, max: 3, step: 1, initial: 3, unit: 'br' },
                { id: 'sideB', label: 'Sağ Çubuk (b)', min: 1, max: 10, step: 1, initial: 3, unit: 'br' },
              ],
              triangleInequalityMode: { baseLength: 7, sideASliderId: 'sideA', sideBSliderId: 'sideB' },
              points: [],
              objects: [],
            },
            question: {
              kind: 'manipulative_target',
              id: 'm_9413_close_rod',
              promptLatex: '$a = 3\\text{ br}$ ve $c = 7\\text{ br}$ iken, $b$ kaydırıcısını üçgen oluşturabilen **en küçük tam sayı** değerine getir.',
              evaluate: (s) => {
                const b = s.sliders.sideB ?? 0;
                const passed = b === 5;
                return {
                  passed,
                  feedbackLatex: passed
                    ? 'Tebrikler! $|7 - 3| < b < 7 + 3 \\implies 4 < b < 10$ olduğundan en küçük tam sayı $b = 5\\text{ br}$ dir.'
                    : b <= 4
                    ? `$b = ${b}$ için $3 + ${b} = ${3 + b} \\le 7$, çubuklar havada kavuşamıyor!`
                    : `$b = ${b}$ üçgen oluşturur ancak daha küçük bir tam sayı mümkün ($4 < b$).`,
                };
              },
              hints: [
                { level: 1, highlightIds: [], promptLatex: 'İki kenarın toplamı üçüncü kenardan kesinlikle büyük olmalıdır: $3 + b > 7$.' },
                { level: 2, highlightIds: [], promptLatex: '$3 + b > 7 \\implies b > 4$ eşitsizliğini sağlayan en küçük tam sayıyı dene.' },
                { level: 3, highlightIds: [], promptLatex: '$b = 4$ iken çubuklar düz çizgi üzerinde yapışır (üçgen olmaz); en küçük tam sayı $b = 5\\text{ br}$ dir.' },
              ],
            },
          },
          {
            id: '9413-verify',
            kazanimCode: '9.4.1.3',
            phase: 'verify',
            title: 'Doğrula: Üçüncü Kenar Aralığı',
            microPromptLatex: 'İki kenarı verilen üçgende üçüncü kenarın alabileceği değerleri hesapla.',
            question: { kind: 'parametric', id: 'p_9413', templateId: 'q_9413_triangle_inequality', defaultSeed: 22 },
          },
        ],
      },
    ],
  },
  {
    id: '9.4.2',
    grade: 9,
    code: '9.4.2',
    title: 'Üçgenlerde Eşlik ve Benzerlik',
    hours: 20,
    available: true,
    kazanimCodes: ['9.4.2.1', '9.4.2.2', '9.4.2.3', '9.4.2.4'],
    forbiddenNotes: [
      'Menelaus ve Ceva gibi müfredat dışı ileri oran teoremlerine girilmez.',
    ],
    kazanimlar: [
      {
        code: '9.4.2.1',
        title: 'İki üçgenin eş olması için gerekli olan asgari koşulları değerlendirir.',
        shortTitle: 'Üçgenlerde Eşlik (K.A.K., A.K.A., K.K.K.)',
        symbolsLatex: '$\\widehat{ABC} \\cong \\widehat{DEF}$',
        summary: 'Eş üçgenlerin karşılıklı kenar, açı ve yardımcı elemanlarının eşliği ile asgari eşlik koşulları.',
        steps: [
          {
            id: '9421-explore',
            kazanimCode: '9.4.2.1',
            phase: 'explore',
            title: 'Keşfet: Eşlik Koşulları ve Yardımcı Elemanlar',
            microPromptLatex:
              'Soldaki $\\widehat{ABC}$ üçgeninin $A$ köşesini sürükle. Eş $\\widehat{DEF}$ kopyasında tüm kenarlar, açılar ve yüksekliklerin birebir eş kaldığını gözlemle.',
            liveReadouts: [
              { labelLatex: '$|AB| = |DE|$', highlightId: 's_AB', compute: (s) => `${formatTrNumber(s.lengths.s_AB ?? 0, 1)} br` },
              { labelLatex: '$h_a = h_d$', highlightId: 's_h1', compute: (s) => `${formatTrNumber(s.lengths.s_h1 ?? 0, 1)} br = ${formatTrNumber(s.lengths.s_h2 ?? 0, 1)} br` },
            ],
            scene: {
              id: 's_9421_exp',
              viewBoxWorld: { minX: -6.5, maxX: 6.5, minY: -2.6, maxY: 4.2 },
              showGrid: true,
              sliders: [{ id: 'k', label: 'Ölçek (Eşlikte k = 1)', min: 1, max: 1, step: 0.1, initial: 1 }],
              points: [
                { id: 'A', label: 'A', initial: { x: -4.2, y: 2.2 }, constraint: { kind: 'free', bounds: { minX: -5.5, maxX: -1.5, minY: 0.5, maxY: 3.4 } }, draggable: true, colorRole: 'amber' },
                { id: 'B', label: 'B', initial: { x: -5.5, y: -1.6 }, constraint: { kind: 'fixed' } },
                { id: 'C', label: 'C', initial: { x: -1.3, y: -1.6 }, constraint: { kind: 'fixed' } },
                { id: 'H1', label: 'H', initial: { x: -4.2, y: -1.6 }, constraint: { kind: 'foot_of_perpendicular', from: 'A', lineA: 'B', lineB: 'C' } },
                { id: 'D', label: 'D', initial: { x: 1.8, y: 2.2 }, constraint: { kind: 'scaled_copy', source: 'A', origin: 'B', scaleParam: 'k', offset: { x: 6.5, y: 0 } } },
                { id: 'E', label: 'E', initial: { x: 1.0, y: -1.6 }, constraint: { kind: 'fixed' } },
                { id: 'F', label: 'F', initial: { x: 5.2, y: -1.6 }, constraint: { kind: 'fixed' } },
                { id: 'H2', label: 'K', initial: { x: 1.8, y: -1.6 }, constraint: { kind: 'foot_of_perpendicular', from: 'D', lineA: 'E', lineB: 'F' } },
              ],
              objects: [
                { type: 'polygon', id: 'tri_1', vertices: ['A', 'B', 'C'], fillRole: 'primary', fillOpacity: 0.08 },
                { type: 'polygon', id: 'tri_2', vertices: ['D', 'E', 'F'], fillRole: 'emerald', fillOpacity: 0.08 },
                { type: 'segment', id: 's_AB', from: 'A', to: 'B', tickMarks: 1, colorRole: 'primary' },
                { type: 'segment', id: 's_BC', from: 'B', to: 'C', tickMarks: 2, colorRole: 'primary' },
                { type: 'segment', id: 's_AC', from: 'A', to: 'C', tickMarks: 3, colorRole: 'primary' },
                { type: 'segment', id: 's_h1', from: 'A', to: 'H1', style: 'dashed', colorRole: 'amber' },
                { type: 'segment', id: 's_DE', from: 'D', to: 'E', tickMarks: 1, colorRole: 'emerald' },
                { type: 'segment', id: 's_EF', from: 'E', to: 'F', tickMarks: 2, colorRole: 'emerald' },
                { type: 'segment', id: 's_DF', from: 'D', to: 'F', tickMarks: 3, colorRole: 'emerald' },
                { type: 'segment', id: 's_h2', from: 'D', to: 'H2', style: 'dashed', colorRole: 'amber' },
                { type: 'angle', id: 'ra_1', points: ['A', 'H1', 'C'], rightAngleSquare: true, colorRole: 'amber' },
                { type: 'angle', id: 'ra_2', points: ['D', 'H2', 'F'], rightAngleSquare: true, colorRole: 'amber' },
              ],
            },
          },
          {
            id: '9421-verify',
            kazanimCode: '9.4.2.1',
            phase: 'verify',
            title: 'Doğrula: Eşlik Kuralını Belirle',
            microPromptLatex: 'Verilen eş elemanların hangi asgari eşlik kuralını sağladığını belirle.',
            question: { kind: 'parametric', id: 'p_9421', templateId: 'q_9421_congruence_rule', defaultSeed: 5 },
          },
        ],
      },
      {
        code: '9.4.2.2',
        title: 'İki üçgenin benzer olması için gerekli olan asgari koşulları değerlendirir.',
        shortTitle: 'Benzerlik Kuralları ve Benzerlik Oranı',
        symbolsLatex: '$\\widehat{ABC} \\sim \\widehat{DEF},\\; k$',
        summary: 'K.A.K., K.K.K., A.A. benzerlik kuralları, eşlik-benzerlik ilişkisi ($k=1$) ve yardımcı elemanların oranı.',
        steps: [
          {
            id: '9422-explore',
            kazanimCode: '9.4.2.2',
            phase: 'explore',
            title: 'Keşfet: Benzerlik Oranı (k) ve Eşlik İlişkisi',
            microPromptLatex:
              'Benzerlik oranı $k$ kaydırıcısını değiştir. Açılar hiç değişmezken kenarların ve yüksekliklerin aynı $k$ katsayısıyla ölçeklendiğini, $k=1$ olduğunda eşlik oluştuğunu gözlemle.',
            liveReadouts: [
              { labelLatex: 'Benzerlik Oranı $k = \\frac{|EF|}{|BC|}$', compute: (s) => formatTrNumber(s.sliders.k ?? 1, 2) },
              { labelLatex: 'Yükseklik Oranı $\\frac{h_d}{h_a}$', highlightId: 's_h2', compute: (s) => formatTrNumber((s.lengths.s_h2 ?? 1) / Math.max(0.01, s.lengths.s_h1 ?? 1), 2) },
              { labelLatex: 'Durum', compute: (s) => (Math.abs((s.sliders.k ?? 1) - 1) < 0.01 ? 'Eş Üçgenler (k = 1)' : 'Benzer Üçgenler') },
            ],
            scene: {
              id: 's_9422_exp',
              viewBoxWorld: { minX: -6.5, maxX: 8.2, minY: -2.8, maxY: 5.0 },
              showGrid: true,
              sliders: [{ id: 'k', label: 'Benzerlik Oranı (k)', min: 0.6, max: 1.8, step: 0.1, initial: 1.4 }],
              points: [
                { id: 'A', label: 'A', initial: { x: -4.2, y: 1.4 }, constraint: { kind: 'fixed' } },
                { id: 'B', label: 'B', initial: { x: -5.4, y: -1.6 }, constraint: { kind: 'fixed' } },
                { id: 'C', label: 'C', initial: { x: -2.2, y: -1.6 }, constraint: { kind: 'fixed' } },
                { id: 'H1', label: 'H', initial: { x: -4.2, y: -1.6 }, constraint: { kind: 'foot_of_perpendicular', from: 'A', lineA: 'B', lineB: 'C' } },
                { id: 'D', label: 'D', initial: { x: 0, y: 0 }, constraint: { kind: 'scaled_copy', source: 'A', origin: 'B', scaleParam: 'k', offset: { x: 5.6, y: 0 } } },
                { id: 'E', label: 'E', initial: { x: 0.2, y: -1.6 }, constraint: { kind: 'fixed' } },
                { id: 'F', label: 'F', initial: { x: 0, y: 0 }, constraint: { kind: 'scaled_copy', source: 'C', origin: 'B', scaleParam: 'k', offset: { x: 5.6, y: 0 } } },
                { id: 'H2', label: 'K', initial: { x: 0, y: 0 }, constraint: { kind: 'foot_of_perpendicular', from: 'D', lineA: 'E', lineB: 'F' } },
              ],
              objects: [
                { type: 'polygon', id: 'tri_1', vertices: ['A', 'B', 'C'], fillRole: 'primary', fillOpacity: 0.08 },
                { type: 'polygon', id: 'tri_2', vertices: ['D', 'E', 'F'], fillRole: 'emerald', fillOpacity: 0.08 },
                { type: 'segment', id: 's_AB', from: 'A', to: 'B', showLength: true, colorRole: 'primary' },
                { type: 'segment', id: 's_BC', from: 'B', to: 'C', showLength: true, colorRole: 'primary' },
                { type: 'segment', id: 's_AC', from: 'A', to: 'C', colorRole: 'primary' },
                { type: 'segment', id: 's_h1', from: 'A', to: 'H1', style: 'dashed', showLength: true, colorRole: 'amber' },
                { type: 'segment', id: 's_DE', from: 'D', to: 'E', showLength: true, colorRole: 'emerald' },
                { type: 'segment', id: 's_EF', from: 'E', to: 'F', showLength: true, colorRole: 'emerald' },
                { type: 'segment', id: 's_DF', from: 'D', to: 'F', colorRole: 'emerald' },
                { type: 'segment', id: 's_h2', from: 'D', to: 'H2', style: 'dashed', showLength: true, colorRole: 'amber' },
                { type: 'angle', id: 'ang_B', points: ['A', 'B', 'C'], showMeasure: true, colorRole: 'primary' },
                { type: 'angle', id: 'ang_E', points: ['D', 'E', 'F'], showMeasure: true, colorRole: 'emerald' },
              ],
            },
          },
          {
            id: '9422-verify',
            kazanimCode: '9.4.2.2',
            phase: 'verify',
            title: 'Doğrula: Benzer Üçgenlerde Yardımcı Elemanlar',
            microPromptLatex: 'Benzerlik oranını kullanarak karşılıklı yüksekliği hesapla.',
            question: { kind: 'parametric', id: 'p_9422', templateId: 'q_9422_similarity_scale', defaultSeed: 9 },
          },
        ],
      },
      {
        code: '9.4.2.3',
        title: 'Üçgenin bir kenarına paralel ve diğer iki kenarı kesecek şekilde çizilen doğrunun ayırdığı doğru parçaları arasındaki ilişkiyi kurar.',
        shortTitle: 'Thales Teoremi ve Paralel Kesen',
        symbolsLatex: '$[DE] // [BC] \\implies \\frac{|AD|}{|DB|} = \\frac{|AE|}{|EC|}$',
        summary: 'Bir kenara paralel doğrunun diğer iki kenar üzerinde ayırdığı parçaların orantılılığı (Thales).',
        steps: [
          {
            id: '9423-explore',
            kazanimCode: '9.4.2.3',
            phase: 'explore',
            title: 'Keşfet: Paralel Doğruyu Yukarı-Aşağı Kaydır',
            microPromptLatex:
              '$D$ noktasını $[AB]$ kenarı boyunca sürükle. $[DE] // [BC]$ korunduğu sürece sol ve sağdaki bölünme oranlarının daima eşit kaldığını gör.',
            liveReadouts: [
              { labelLatex: '$\\frac{|AD|}{|DB|}$', highlightId: 's_AD', compute: (s) => formatTrNumber((s.lengths.s_AD ?? 0) / Math.max(0.01, s.lengths.s_DB ?? 1), 2) },
              { labelLatex: '$\\frac{|AE|}{|EC|}$', highlightId: 's_AE', compute: (s) => formatTrNumber((s.lengths.s_AE ?? 0) / Math.max(0.01, s.lengths.s_EC ?? 1), 2) },
            ],
            scene: {
              id: 's_9423_exp',
              viewBoxWorld: { minX: -4.8, maxX: 4.8, minY: -2.8, maxY: 4.2 },
              showGrid: true,
              points: [
                { id: 'A', label: 'A', initial: { x: -0.5, y: 3.3 }, constraint: { kind: 'fixed' } },
                { id: 'B', label: 'B', initial: { x: -3.6, y: -2.0 }, constraint: { kind: 'fixed' } },
                { id: 'C', label: 'C', initial: { x: 3.8, y: -2.0 }, constraint: { kind: 'fixed' } },
                { id: 'D', label: 'D', initial: { x: -2.0, y: 0.7 }, constraint: { kind: 'on_segment', from: 'A', to: 'B', t: 0.5, minT: 0.2, maxT: 0.8 }, draggable: true, colorRole: 'amber' },
                { id: 'E', label: 'E', initial: { x: 1.6, y: 0.7 }, constraint: { kind: 'thales_parallel', apex: 'A', baseA: 'B', baseB: 'C', onSide: 'right', ratioFromPoint: 'D' } },
              ],
              objects: [
                { type: 'polygon', id: 'tri_ABC', vertices: ['A', 'B', 'C'], fillRole: 'primary', fillOpacity: 0.06 },
                { type: 'segment', id: 's_AD', from: 'A', to: 'D', showLength: true, colorRole: 'primary' },
                { type: 'segment', id: 's_DB', from: 'D', to: 'B', showLength: true, colorRole: 'muted' },
                { type: 'segment', id: 's_AE', from: 'A', to: 'E', showLength: true, colorRole: 'emerald' },
                { type: 'segment', id: 's_EC', from: 'E', to: 'C', showLength: true, colorRole: 'muted' },
                { type: 'segment', id: 's_DE', from: 'D', to: 'E', parallelArrows: 1, colorRole: 'amber' },
                { type: 'segment', id: 's_BC', from: 'B', to: 'C', parallelArrows: 1, colorRole: 'amber' },
              ],
            },
            culturalNote: {
              title: 'Miletli Thales (M.Ö. 624–546)',
              context: 'MEB 9.4.2.3 Tarihsel Bağlam',
              summary:
                'Anadolu’nun batısındaki Milet kentinde yaşayan Thales, güneş ışınlarının paralelliği ve benzer üçgenler yardımıyla Mısır piramitlerinin yüksekliğini gölge uzunluklarından hesaplayarak tümdengelimli geometrinin öncüsü olmuştur.',
            },
          },
          {
            id: '9423-verify',
            kazanimCode: '9.4.2.3',
            phase: 'verify',
            title: 'Doğrula: Thales Orantısı',
            microPromptLatex: 'Paralel doğrunun ayırdığı bilinmeyen parça uzunluğunu hesapla.',
            question: { kind: 'parametric', id: 'p_9423', templateId: 'q_9423_thales_parallel', defaultSeed: 17 },
          },
        ],
      },
      {
        code: '9.4.2.4',
        title: 'Üçgenlerin benzerliği ile ilgili problemler çözer.',
        shortTitle: 'Gerçek Hayat Benzerlik Problemleri',
        symbolsLatex: '$\\widehat{ADE} \\sim \\widehat{ABC}$',
        summary: 'Gölge uzunlukları, ölçekli haritalar ve erişilemeyen yüksekliklerin benzerlik yardımıyla modellenmesi.',
        steps: [
          {
            id: '9424-apply',
            kazanimCode: '9.4.2.4',
            phase: 'apply',
            title: 'Uygula: Gölge ile Yükseklik Ölçümü',
            microPromptLatex: 'Aynı anda paralel gelen güneş ışınlarının oluşturduğu benzer dik üçgenleri incele ve ağacın boyunu hesapla.',
            question: { kind: 'parametric', id: 'p_9424_a', templateId: 'q_9424_shadow_problem', defaultSeed: 6 },
          },
          {
            id: '9424-verify',
            kazanimCode: '9.4.2.4',
            phase: 'verify',
            title: 'Doğrula: Yeni Gölge Senaryosu',
            microPromptLatex: 'Farklı ölçülerle gerçek hayat benzerlik modelini tekrar doğrula.',
            question: { kind: 'parametric', id: 'p_9424_v', templateId: 'q_9424_shadow_problem', defaultSeed: 33 },
          },
        ],
      },
    ],
  },
];

// Export helper check to ensure no unused imports
void angleDeg;
void dist;
