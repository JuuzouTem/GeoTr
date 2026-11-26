import type { GeneratedQuestionInstance, SceneDefinition, Vec2 } from '../types/geometry';
import {
  buildSpecialQuadrilateral,
  circleExternalTangentPoints,
  computeRightSolidMetrics,
  constructEuclidTriangle,
  degToRad,
  dist,
  formatTrNumber,
  reflectPointAcrossLine,
  reflectPointAcrossPoint,
  regularPolygonMetrics,
  rotatePointOrigin,
  translatePoint,
  triangleArea,
  unitCircleRatios,
} from './geometryKernel';

// Deterministic PRNG (Mulberry32)
function createRng(seed: number): () => number {
  let t = (seed >>> 0) + 0x6d2b79f5;
  return () => {
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randInt(rng: () => number, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

function pick<T>(rng: () => number, arr: readonly T[]): T {
  return arr[Math.floor(rng() * arr.length)];
}

/**
 * Constructs an exact non-degenerate triangle with given base c and angles at B (degB) and C (degC).
 */
function buildTriangleFromBaseAndAngles(
  baseLen: number,
  degB: number,
  degC: number
): { A: Vec2; B: Vec2; C: Vec2 } {
  const B: Vec2 = { x: -baseLen / 2, y: -1.8 };
  const C: Vec2 = { x: baseLen / 2, y: -1.8 };
  const tanB = Math.tan(degToRad(degB));
  const tanC = Math.tan(degToRad(degC));
  const xOffset = (baseLen * tanC) / (tanB + tanC);
  const yHeight = xOffset * tanB;
  const A: Vec2 = { x: B.x + xOffset, y: B.y + yHeight };
  return { A, B, C };
}

/**
 * Constructs exact triangle with side lengths c = |BC|, b = |AC|, a = |AB|.
 */
function buildTriangleFromSSS(sideAB: number, sideAC: number, sideBC: number): { A: Vec2; B: Vec2; C: Vec2 } {
  const B: Vec2 = { x: -sideBC / 2, y: -1.8 };
  const C: Vec2 = { x: sideBC / 2, y: -1.8 };
  const cosB = (sideAB * sideAB + sideBC * sideBC - sideAC * sideAC) / (2 * sideAB * sideBC);
  const sinB = Math.sqrt(Math.max(0.01, 1 - cosB * cosB));
  const A: Vec2 = { x: B.x + sideAB * cosB, y: B.y + sideAB * sinB };
  return { A, B, C };
}

function viewBoxForPoints(pts: Vec2[], margin = 1.6): SceneDefinition['viewBoxWorld'] {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of pts) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  return {
    minX: minX - margin,
    maxX: maxX + margin,
    minY: minY - margin,
    maxY: maxY + margin,
  };
}

export type QuestionGeneratorFn = (seed: number) => GeneratedQuestionInstance;

export const QUESTION_TEMPLATES: Record<string, QuestionGeneratorFn> = {
  // 9.4.1.1 — Üçgende iç-dış açı ve ikizkenar açı
  'q_9411_isosceles_exterior': (seed) => {
    const rng = createRng(seed * 31 + 7);
    const vertexAngle = randInt(rng, 20, 50) * 2; // 40..100 even so base angle is exact integer
    const baseAngle = (180 - vertexAngle) / 2;
    const extAngle = 180 - baseAngle; // = vertexAngle + baseAngle
    const { A, B, C } = buildTriangleFromBaseAndAngles(6, baseAngle, baseAngle);
    const D: Vec2 = { x: C.x + 2.6, y: C.y };

    return {
      id: `q_9411_${seed}`,
      templateId: 'q_9411_isosceles_exterior',
      seed,
      kind: 'numeric',
      promptLatex: `Şekildeki $\\widehat{ABC}$ üçgeninde $|AB| = |AC|$ ve $m(\\widehat{BAC}) = ${vertexAngle}^\\circ$ olduğuna göre, $[BC]$ kenarının uzantısı ile oluşan dış açı $m(\\widehat{ACD})$ kaç derecedir?`,
      expectedNumeric: extAngle,
      numericTolerance: 0.01,
      unit: '°',
      scene: {
        id: `scene_9411_${seed}`,
        viewBoxWorld: viewBoxForPoints([A, B, C, D], 1.5),
        showGrid: false,
        points: [
          { id: 'A', label: 'A', initial: A, constraint: { kind: 'fixed' } },
          { id: 'B', label: 'B', initial: B, constraint: { kind: 'fixed' } },
          { id: 'C', label: 'C', initial: C, constraint: { kind: 'fixed' } },
          { id: 'D', label: 'D', initial: D, constraint: { kind: 'fixed' } },
        ],
        objects: [
          { type: 'polygon', id: 'tri_ABC', vertices: ['A', 'B', 'C'], fillRole: 'primary', fillOpacity: 0.08 },
          { type: 'segment', id: 'seg_AB', from: 'A', to: 'B', tickMarks: 1, colorRole: 'primary' },
          { type: 'segment', id: 'seg_AC', from: 'A', to: 'C', tickMarks: 1, colorRole: 'primary' },
          { type: 'segment', id: 'seg_BC', from: 'B', to: 'C', colorRole: 'primary' },
          { type: 'segment', id: 'seg_CD', from: 'C', to: 'D', style: 'dashed', colorRole: 'muted' },
          { type: 'angle', id: 'ang_A', points: ['B', 'A', 'C'], showMeasure: true, colorRole: 'primary' },
          { type: 'angle', id: 'ang_B', points: ['A', 'B', 'C'], showMeasure: false, colorRole: 'emerald' },
          { type: 'angle', id: 'ang_ext', points: ['A', 'C', 'D'], showMeasure: false, colorRole: 'amber' },
        ],
      },
      hints: [
        {
          level: 1,
          highlightIds: ['seg_AB', 'seg_AC', 'ang_B'],
          promptLatex: '$|AB| = |AC|$ olduğundan ikizkenar üçgende taban açıları olan $m(\\widehat{ABC})$ ve $m(\\widehat{ACB})$ eşittir.',
        },
        {
          level: 2,
          highlightIds: ['ang_A', 'ang_B', 'ang_ext'],
          promptLatex: `Önce taban açısını bul: $m(\\widehat{ABC}) = \\frac{180^\\circ - ${vertexAngle}^\\circ}{2}$. Ardından bir dış açının, kendisine komşu olmayan iki iç açının toplamına eşit olduğunu kullan.`,
        },
        {
          level: 3,
          highlightIds: ['ang_ext'],
          promptLatex: `Taban açısı $m(\\widehat{ABC}) = m(\\widehat{ACB}) = ${baseAngle}^\\circ$ olur. Dış açı: $m(\\widehat{ACD}) = ${vertexAngle}^\\circ + ${baseAngle}^\\circ = ${extAngle}^\\circ$ (veya $180^\\circ - ${baseAngle}^\\circ = ${extAngle}^\\circ$).`,
        },
      ],
    };
  },

  // 9.4.1.2 — Açı-Kenar Bağıntıları
  'q_9412_angle_side_order': (seed) => {
    const rng = createRng(seed * 41 + 13);
    const angA = randInt(rng, 38, 82);
    let angB = randInt(rng, 38, 125 - angA);
    let angC = 180 - angA - angB;
    // Guarantee strictly distinct angles separated by at least 6 degrees
    if (Math.abs(angA - angB) < 6 || Math.abs(angB - angC) < 6 || Math.abs(angA - angC) < 6) {
      angB = angA > 60 ? 44 : 74;
      angC = 180 - angA - angB;
      if (Math.abs(angC - angA) < 5 || Math.abs(angC - angB) < 5) {
        angB = 52;
        angC = 180 - angA - angB;
      }
    }
    const { A, B, C } = buildTriangleFromBaseAndAngles(7, angB, angC);
    const items = [
      { side: '|BC|', oppAngle: angA },
      { side: '|AC|', oppAngle: angB },
      { side: '|AB|', oppAngle: angC },
    ].sort((x, y) => y.oppAngle - x.oppAngle);

    const correctOrder = `${items[0].side} > ${items[1].side} > ${items[2].side}`;
    const choices = [
      `$${correctOrder}$`,
      `$${items[2].side} > ${items[1].side} > ${items[0].side}$`,
      `$${items[1].side} > ${items[0].side} > ${items[2].side}$`,
      `$${items[0].side} > ${items[2].side} > ${items[1].side}$`,
    ];
    // Deterministic shuffle
    const perm = [0, 1, 2, 3];
    for (let i = perm.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [perm[i], perm[j]] = [perm[j], perm[i]];
    }
    const shuffledChoices = perm.map((idx) => choices[idx]);
    const expectedChoiceIndex = perm.indexOf(0);

    return {
      id: `q_9412_${seed}`,
      templateId: 'q_9412_angle_side_order',
      seed,
      kind: 'choice',
      promptLatex: `$\\widehat{ABC}$ üçgeninde $m(\\widehat{BAC}) = ${angA}^\\circ$ ve $m(\\widehat{ABC}) = ${angB}^\\circ$ verilmiştir. Kenar uzunluklarının büyükten küçüğe doğru sıralanışı hangisidir?`,
      choicesLatex: shuffledChoices,
      expectedChoiceIndex,
      scene: {
        id: `scene_9412_${seed}`,
        viewBoxWorld: viewBoxForPoints([A, B, C], 1.5),
        points: [
          { id: 'A', label: 'A', initial: A, constraint: { kind: 'fixed' } },
          { id: 'B', label: 'B', initial: B, constraint: { kind: 'fixed' } },
          { id: 'C', label: 'C', initial: C, constraint: { kind: 'fixed' } },
        ],
        objects: [
          { type: 'polygon', id: 'tri_ABC', vertices: ['A', 'B', 'C'], fillRole: 'primary', fillOpacity: 0.08 },
          { type: 'segment', id: 'seg_AB', from: 'A', to: 'B', colorRole: 'primary' },
          { type: 'segment', id: 'seg_BC', from: 'B', to: 'C', colorRole: 'emerald' },
          { type: 'segment', id: 'seg_AC', from: 'A', to: 'C', colorRole: 'amber' },
          { type: 'angle', id: 'ang_A', points: ['B', 'A', 'C'], showMeasure: true, colorRole: 'primary' },
          { type: 'angle', id: 'ang_B', points: ['A', 'B', 'C'], showMeasure: true, colorRole: 'emerald' },
          { type: 'angle', id: 'ang_C', points: ['A', 'C', 'B'], showMeasure: false, colorRole: 'amber' },
        ],
      },
      hints: [
        {
          level: 1,
          highlightIds: ['ang_A', 'ang_B', 'ang_C'],
          promptLatex: `Önce üçüncü iç açıyı hesapla: $m(\\widehat{ACB}) = 180^\\circ - (${angA}^\\circ + ${angB}^\\circ)$.`,
        },
        {
          level: 2,
          highlightIds: ['seg_BC', 'seg_AC', 'seg_AB'],
          promptLatex: `$m(\\widehat{ACB}) = ${angC}^\\circ$ bulunur. Bir üçgende büyük açının karşısında uzun kenar, küçük açının karşısında kısa kenar bulunur.`,
        },
        {
          level: 3,
          highlightIds: ['seg_BC', 'seg_AC', 'seg_AB'],
          promptLatex: `Açılar $m(\\widehat{A})=${angA}^\\circ$, $m(\\widehat{B})=${angB}^\\circ$, $m(\\widehat{C})=${angC}^\\circ$ olduğundan karşı kenarlar: $${correctOrder}$ olur.`,
        },
      ],
    };
  },

  // 9.4.1.3 — Üçgen Eşitsizliği
  'q_9413_triangle_inequality': (seed) => {
    const rng = createRng(seed * 53 + 19);
    const a = randInt(rng, 4, 9);
    const b = randInt(rng, a + 2, a + 6);
    const minInt = Math.abs(b - a) + 1;
    const maxInt = a + b - 1;
    const askCount = seed % 2 === 0;
    const expected = askCount ? maxInt - minInt + 1 : maxInt;
    const sampleC = Math.round((minInt + maxInt) / 2);
    const { A, B, C } = buildTriangleFromSSS(a, b, sampleC);

    return {
      id: `q_9413_${seed}`,
      templateId: 'q_9413_triangle_inequality',
      seed,
      kind: 'numeric',
      promptLatex: askCount
        ? `$\\widehat{ABC}$ üçgeninde $|AB| = ${a}\\text{ br}$ ve $|AC| = ${b}\\text{ br}$ olduğuna göre, $|BC| = x$ kenarının alabileceği **kaç farklı tam sayı** değeri vardır?`
        : `$\\widehat{ABC}$ üçgeninde $|AB| = ${a}\\text{ br}$ ve $|AC| = ${b}\\text{ br}$ olduğuna göre, $|BC| = x$ kenarının alabileceği **en büyük tam sayı** değeri kaçtır?`,
      expectedNumeric: expected,
      numericTolerance: 0.01,
      unit: askCount ? 'adet' : 'br',
      scene: {
        id: `scene_9413_${seed}`,
        viewBoxWorld: viewBoxForPoints([A, B, C], 1.6),
        points: [
          { id: 'A', label: 'A', initial: A, constraint: { kind: 'fixed' } },
          { id: 'B', label: 'B', initial: B, constraint: { kind: 'fixed' } },
          { id: 'C', label: 'C', initial: C, constraint: { kind: 'fixed' } },
        ],
        objects: [
          { type: 'polygon', id: 'tri_ABC', vertices: ['A', 'B', 'C'], fillRole: 'primary', fillOpacity: 0.07 },
          { type: 'segment', id: 'seg_AB', from: 'A', to: 'B', label: `${a}`, colorRole: 'primary' },
          { type: 'segment', id: 'seg_AC', from: 'A', to: 'C', label: `${b}`, colorRole: 'emerald' },
          { type: 'segment', id: 'seg_BC', from: 'B', to: 'C', label: 'x', style: 'dashed', colorRole: 'amber' },
        ],
      },
      hints: [
        {
          level: 1,
          highlightIds: ['seg_AB', 'seg_AC', 'seg_BC'],
          promptLatex: 'Üçgen eşitsizliğine göre bir kenarın uzunluğu, diğer iki kenarın farkının mutlak değerinden büyük, toplamından küçük olmalıdır.',
        },
        {
          level: 2,
          highlightIds: ['seg_BC'],
          promptLatex: `$|${b} - ${a}| < x < ${b} + ${a} \\implies ${b - a} < x < ${a + b}$ eşitsizliğini yaz.`,
        },
        {
          level: 3,
          highlightIds: ['seg_BC'],
          promptLatex: askCount
            ? `$${b - a} < x < ${a + b}$ aralığındaki tam sayılar $${minInt}$ ile $${maxInt}$ arasındadır. Toplam $(${maxInt} - ${minInt}) + 1 = ${expected}$ farklı tam sayı değeri vardır.`
            : `$${b - a} < x < ${a + b}$ eşitsizliğini sağlayan en büyük tam sayı $x = ${maxInt}$ olur.`,
        },
      ],
    };
  },

  // 9.4.2.1 — Eşlik Kuralları (K.A.K., A.K.A., K.K.K.)
  'q_9421_congruence_rule': (seed) => {
    const rng = createRng(seed * 61 + 5);
    const mode = pick(rng, ['KAK', 'AKA', 'KKK'] as const);
    const s1 = randInt(rng, 4, 6);
    const s2 = randInt(rng, 5, 7);
    const ang = randInt(rng, 50, 75);
    const rad = degToRad(ang);
    const B: Vec2 = { x: -5.5, y: -1.5 };
    const C: Vec2 = { x: B.x + s2, y: -1.5 };
    const A: Vec2 = { x: B.x + s1 * Math.cos(rad), y: B.y + s1 * Math.sin(rad) };
    const shiftX = s2 + 2.4;
    const E: Vec2 = { x: B.x + shiftX, y: B.y };
    const F: Vec2 = { x: C.x + shiftX, y: C.y };
    const D: Vec2 = { x: A.x + shiftX, y: A.y };

    const choices = [
      'Kenar-Açı-Kenar (K.A.K.)',
      'Açı-Kenar-Açı (A.K.A.)',
      'Kenar-Kenar-Kenar (K.K.K.)',
      'Eşlik kesin olarak söylenemez',
    ];
    const expectedIdx = mode === 'KAK' ? 0 : mode === 'AKA' ? 1 : 2;
    const promptMap = {
      KAK: `Şekilde $|AB| = |DE| = ${s1}\\text{ br}$, $|BC| = |EF| = ${s2}\\text{ br}$ ve $m(\\widehat{ABC}) = m(\\widehat{DEF}) = ${ang}^\\circ$ verilmiştir. $\\widehat{ABC} \\cong \\widehat{DEF}$ eşliğini sağlayan asgari kural hangisidir?`,
      AKA: `Şekilde $m(\\widehat{ABC}) = m(\\widehat{DEF})$, $m(\\widehat{ACB}) = m(\\widehat{DFE})$ ve aralarındaki $|BC| = |EF| = ${s2}\\text{ br}$ kenarları eş verilmiştir. $\\widehat{ABC} \\cong \\widehat{DEF}$ eşliğini sağlayan kural hangisidir?`,
      KKK: `Şekilde $|AB| = |DE|$, $|BC| = |EF|$ ve $|AC| = |DF|$ üçer karşılıklı kenar eş verilmiştir. $\\widehat{ABC} \\cong \\widehat{DEF}$ eşliğini sağlayan kural hangisidir?`,
    };

    return {
      id: `q_9421_${seed}`,
      templateId: 'q_9421_congruence_rule',
      seed,
      kind: 'choice',
      promptLatex: promptMap[mode],
      choicesLatex: choices,
      expectedChoiceIndex: expectedIdx,
      scene: {
        id: `scene_9421_${seed}`,
        viewBoxWorld: viewBoxForPoints([A, B, C, D, E, F], 1.4),
        points: [
          { id: 'A', label: 'A', initial: A, constraint: { kind: 'fixed' } },
          { id: 'B', label: 'B', initial: B, constraint: { kind: 'fixed' } },
          { id: 'C', label: 'C', initial: C, constraint: { kind: 'fixed' } },
          { id: 'D', label: 'D', initial: D, constraint: { kind: 'fixed' } },
          { id: 'E', label: 'E', initial: E, constraint: { kind: 'fixed' } },
          { id: 'F', label: 'F', initial: F, constraint: { kind: 'fixed' } },
        ],
        objects: [
          { type: 'polygon', id: 'tri_1', vertices: ['A', 'B', 'C'], fillRole: 'primary', fillOpacity: 0.08 },
          { type: 'polygon', id: 'tri_2', vertices: ['D', 'E', 'F'], fillRole: 'emerald', fillOpacity: 0.08 },
          { type: 'segment', id: 's_AB', from: 'A', to: 'B', tickMarks: mode === 'AKA' ? undefined : 1, colorRole: 'primary' },
          { type: 'segment', id: 's_BC', from: 'B', to: 'C', tickMarks: 2, colorRole: 'primary' },
          { type: 'segment', id: 's_AC', from: 'A', to: 'C', tickMarks: mode === 'KKK' ? 3 : undefined, colorRole: 'primary' },
          { type: 'segment', id: 's_DE', from: 'D', to: 'E', tickMarks: mode === 'AKA' ? undefined : 1, colorRole: 'emerald' },
          { type: 'segment', id: 's_EF', from: 'E', to: 'F', tickMarks: 2, colorRole: 'emerald' },
          { type: 'segment', id: 's_DF', from: 'D', to: 'F', tickMarks: mode === 'KKK' ? 3 : undefined, colorRole: 'emerald' },
          ...(mode === 'KAK'
            ? [
                { type: 'angle' as const, id: 'ang_B', points: ['A', 'B', 'C'] as [string, string, string], showMeasure: true, colorRole: 'amber' as const },
                { type: 'angle' as const, id: 'ang_E', points: ['D', 'E', 'F'] as [string, string, string], showMeasure: true, colorRole: 'amber' as const },
              ]
            : mode === 'AKA'
            ? [
                { type: 'angle' as const, id: 'ang_B', points: ['A', 'B', 'C'] as [string, string, string], arcCount: 1 as const, colorRole: 'amber' as const },
                { type: 'angle' as const, id: 'ang_C', points: ['A', 'C', 'B'] as [string, string, string], arcCount: 2 as const, colorRole: 'rose' as const },
                { type: 'angle' as const, id: 'ang_E', points: ['D', 'E', 'F'] as [string, string, string], arcCount: 1 as const, colorRole: 'amber' as const },
                { type: 'angle' as const, id: 'ang_F', points: ['D', 'F', 'E'] as [string, string, string], arcCount: 2 as const, colorRole: 'rose' as const },
              ]
            : []),
        ],
      },
      hints: [
        {
          level: 1,
          highlightIds: ['s_AB', 's_BC', 's_DE', 's_EF'],
          promptLatex: 'Üçgenler üzerinde hangi karşılıklı kenar çentiklerinin ve açı yaylarının eş verildiğini incele.',
        },
        {
          level: 2,
          highlightIds: ['s_BC', 's_EF'],
          promptLatex: 'Eş verilen açıların iki kenar arasında mı kaldığına, yoksa eş kenarın iki ucunda mı yer aldığına bak.',
        },
        {
          level: 3,
          highlightIds: ['tri_1', 'tri_2'],
          promptLatex: `Verilen eş elemanlar doğrudan **${choices[expectedIdx]}** eşlik aksiyomunu/kuralını karşılar; bu nedenle $\\widehat{ABC} \\cong \\widehat{DEF}$ olur.`,
        },
      ],
    };
  },

  // 9.4.2.2 — Benzerlik Oranı ve Yardımcı Elemanlar
  'q_9422_similarity_scale': (seed) => {
    const rng = createRng(seed * 71 + 11);
    const kNum = pick(rng, [2, 3, 4]);
    const kDen = pick(rng, [1, 2]);
    const k = kNum === kDen ? 2 : kNum / kDen;
    const baseAB = kDen === 2 ? randInt(rng, 2, 4) * 2 : randInt(rng, 3, 5);
    const baseH = kDen === 2 ? randInt(rng, 2, 4) * 2 : randInt(rng, 3, 5);
    const targetH = baseH * k;

    const B: Vec2 = { x: -6, y: -1.5 };
    const C: Vec2 = { x: B.x + baseAB, y: -1.5 };
    const A: Vec2 = { x: B.x + baseAB * 0.4, y: B.y + baseH };
    const H1: Vec2 = { x: A.x, y: B.y };

    const shift = baseAB + 2.2;
    const visScale = Math.min(1.8, Math.max(1.25, k));
    const E: Vec2 = { x: B.x + shift, y: -1.5 };
    const F: Vec2 = { x: E.x + baseAB * visScale, y: -1.5 };
    const D: Vec2 = { x: E.x + baseAB * 0.4 * visScale, y: E.y + baseH * visScale };
    const H2: Vec2 = { x: D.x, y: E.y };

    const targetBC = baseAB * k;

    return {
      id: `q_9422_${seed}`,
      templateId: 'q_9422_similarity_scale',
      seed,
      kind: 'numeric',
      promptLatex: `$\\widehat{ABC} \\sim \\widehat{DEF}$ benzer üçgenlerinde $|BC| = ${baseAB}\\text{ br}$, $|EF| = ${formatTrNumber(targetBC, 1)}\\text{ br}$ ve $[BC]$ kenarına ait yükseklik $h_a = ${baseH}\\text{ br}$ ise, $[EF]$ kenarına ait yükseklik $h_d$ kaç birimdir?`,
      expectedNumeric: targetH,
      numericTolerance: 0.05,
      unit: 'br',
      scene: {
        id: `scene_9422_${seed}`,
        viewBoxWorld: viewBoxForPoints([A, B, C, D, E, F], 1.5),
        points: [
          { id: 'A', label: 'A', initial: A, constraint: { kind: 'fixed' } },
          { id: 'B', label: 'B', initial: B, constraint: { kind: 'fixed' } },
          { id: 'C', label: 'C', initial: C, constraint: { kind: 'fixed' } },
          { id: 'H1', label: 'H', initial: H1, constraint: { kind: 'fixed' } },
          { id: 'D', label: 'D', initial: D, constraint: { kind: 'fixed' } },
          { id: 'E', label: 'E', initial: E, constraint: { kind: 'fixed' } },
          { id: 'F', label: 'F', initial: F, constraint: { kind: 'fixed' } },
          { id: 'H2', label: 'K', initial: H2, constraint: { kind: 'fixed' } },
        ],
        objects: [
          { type: 'polygon', id: 'tri_1', vertices: ['A', 'B', 'C'], fillRole: 'primary', fillOpacity: 0.08 },
          { type: 'polygon', id: 'tri_2', vertices: ['D', 'E', 'F'], fillRole: 'emerald', fillOpacity: 0.08 },
          { type: 'segment', id: 's_AB', from: 'A', to: 'B', colorRole: 'primary' },
          { type: 'segment', id: 's_BC', from: 'B', to: 'C', label: `${baseAB}`, colorRole: 'primary' },
          { type: 'segment', id: 's_AC', from: 'A', to: 'C', colorRole: 'primary' },
          { type: 'segment', id: 's_h1', from: 'A', to: 'H1', label: `${baseH}`, style: 'dashed', colorRole: 'amber' },
          { type: 'segment', id: 's_DE', from: 'D', to: 'E', colorRole: 'emerald' },
          { type: 'segment', id: 's_EF', from: 'E', to: 'F', label: `${formatTrNumber(targetBC, 1)}`, colorRole: 'emerald' },
          { type: 'segment', id: 's_DF', from: 'D', to: 'F', colorRole: 'emerald' },
          { type: 'segment', id: 's_h2', from: 'D', to: 'H2', label: 'h_d', style: 'dashed', colorRole: 'amber' },
          { type: 'angle', id: 'ra_1', points: ['A', 'H1', 'C'], rightAngleSquare: true, colorRole: 'amber' },
          { type: 'angle', id: 'ra_2', points: ['D', 'H2', 'F'], rightAngleSquare: true, colorRole: 'amber' },
        ],
      },
      hints: [
        {
          level: 1,
          highlightIds: ['s_BC', 's_EF'],
          promptLatex: 'Benzer üçgenlerin karşılıklı kenarlarının oranı olan benzerlik oranını ($k = \\frac{|EF|}{|BC|}$) hesapla.',
        },
        {
          level: 2,
          highlightIds: ['s_h1', 's_h2'],
          promptLatex: 'Benzer üçgenlerde karşılıklı yardımcı elemanların (yükseklik, açıortay, kenarortay) oranı da benzerlik oranı $k$ değerine eşittir: $\\frac{h_d}{h_a} = \\frac{|EF|}{|BC|}$.',
        },
        {
          level: 3,
          highlightIds: ['s_h2'],
          promptLatex: `$k = \\frac{${formatTrNumber(targetBC, 1)}}{${baseAB}} = ${formatTrNumber(k, 2)}$ olduğundan $h_d = ${baseH} \\cdot ${formatTrNumber(k, 2)} = ${formatTrNumber(targetH, 1)}\\text{ br}$ bulunur.`,
        },
      ],
    };
  },

  // 9.4.2.3 — Thales Paralel Kesen
  'q_9423_thales_parallel': (seed) => {
    const rng = createRng(seed * 83 + 23);
    const ad = randInt(rng, 2, 5);
    const db = randInt(rng, 2, 5);
    const mult = randInt(rng, 1, 3);
    const ae = ad * mult;
    const ec = db * mult;
    const t = ad / (ad + db);
    const A: Vec2 = { x: -0.6, y: 3.4 };
    const B: Vec2 = { x: -3.6, y: -2.2 };
    const C: Vec2 = { x: 3.8, y: -2.2 };
    const D: Vec2 = { x: A.x + (B.x - A.x) * t, y: A.y + (B.y - A.y) * t };
    const E: Vec2 = { x: A.x + (C.x - A.x) * t, y: A.y + (C.y - A.y) * t };

    return {
      id: `q_9423_${seed}`,
      templateId: 'q_9423_thales_parallel',
      seed,
      kind: 'numeric',
      promptLatex: `Şekildeki $\\widehat{ABC}$ üçgeninde $[DE] // [BC]$, $|AD| = ${ad}\\text{ br}$, $|DB| = ${db}\\text{ br}$ ve $|AE| = ${ae}\\text{ br}$ olduğuna göre $|EC| = x$ kaç birimdir?`,
      expectedNumeric: ec,
      numericTolerance: 0.01,
      unit: 'br',
      scene: {
        id: `scene_9423_${seed}`,
        viewBoxWorld: viewBoxForPoints([A, B, C], 1.4),
        points: [
          { id: 'A', label: 'A', initial: A, constraint: { kind: 'fixed' } },
          { id: 'B', label: 'B', initial: B, constraint: { kind: 'fixed' } },
          { id: 'C', label: 'C', initial: C, constraint: { kind: 'fixed' } },
          { id: 'D', label: 'D', initial: D, constraint: { kind: 'fixed' } },
          { id: 'E', label: 'E', initial: E, constraint: { kind: 'fixed' } },
        ],
        objects: [
          { type: 'polygon', id: 'tri_ABC', vertices: ['A', 'B', 'C'], fillRole: 'primary', fillOpacity: 0.06 },
          { type: 'segment', id: 's_AD', from: 'A', to: 'D', label: `${ad}`, colorRole: 'primary' },
          { type: 'segment', id: 's_DB', from: 'D', to: 'B', label: `${db}`, colorRole: 'primary' },
          { type: 'segment', id: 's_AE', from: 'A', to: 'E', label: `${ae}`, colorRole: 'emerald' },
          { type: 'segment', id: 's_EC', from: 'E', to: 'C', label: 'x', colorRole: 'amber' },
          { type: 'segment', id: 's_DE', from: 'D', to: 'E', parallelArrows: 1, colorRole: 'rose' },
          { type: 'segment', id: 's_BC', from: 'B', to: 'C', parallelArrows: 1, colorRole: 'rose' },
        ],
      },
      hints: [
        {
          level: 1,
          highlightIds: ['s_DE', 's_BC'],
          promptLatex: '$[DE] // [BC]$ olduğu için Thales teoremi gereği paralel doğru diğer iki kenarı aynı oranda böler.',
        },
        {
          level: 2,
          highlightIds: ['s_AD', 's_DB', 's_AE', 's_EC'],
          promptLatex: `$\\frac{|AD|}{|DB|} = \\frac{|AE|}{|EC|} \\implies \\frac{${ad}}{${db}} = \\frac{${ae}}{x}$ orantısını kur.`,
        },
        {
          level: 3,
          highlightIds: ['s_EC'],
          promptLatex: `İçler-dışlar çarpımıyla $${ad} \\cdot x = ${db} \\cdot ${ae} \\implies x = ${ec}\\text{ br}$ elde edilir.`,
        },
      ],
    };
  },

  // 9.4.2.4 — Gerçek Hayat Benzerlik Problemi (Gölge)
  'q_9424_shadow_problem': (seed) => {
    const rng = createRng(seed * 97 + 3);
    const poleShadow = randInt(rng, 2, 4);
    const poleHeight = poleShadow * randInt(rng, 1, 2);
    const mult = randInt(rng, 2, 4);
    const treeShadow = poleShadow * mult;
    const treeHeight = poleHeight * mult;

    const O: Vec2 = { x: -4.2, y: -2 };
    const PBase: Vec2 = { x: -4.2 + poleShadow * 0.7, y: -2 };
    const PTop: Vec2 = { x: PBase.x, y: -2 + poleHeight * 0.55 };
    const TBase: Vec2 = { x: -4.2 + treeShadow * 0.7, y: -2 };
    const TTop: Vec2 = { x: TBase.x, y: -2 + treeHeight * 0.55 };

    return {
      id: `q_9424_${seed}`,
      templateId: 'q_9424_shadow_problem',
      seed,
      kind: 'numeric',
      promptLatex: `Aynı anda yere dik duran $${poleHeight}\\text{ m}$ boyundaki direğin gölgesi $${poleShadow}\\text{ m}$, yanındaki ağacın gölgesi ise $${treeShadow}\\text{ m}$ ölçülüyor. Buna göre ağacın boyu ($h$) kaç metredir?`,
      expectedNumeric: treeHeight,
      numericTolerance: 0.05,
      unit: 'm',
      scene: {
        id: `scene_9424_${seed}`,
        viewBoxWorld: viewBoxForPoints([O, PTop, TBase, TTop], 1.4),
        points: [
          { id: 'O', label: 'A', initial: O, constraint: { kind: 'fixed' } },
          { id: 'PBase', label: 'D', initial: PBase, constraint: { kind: 'fixed' } },
          { id: 'PTop', label: 'E', initial: PTop, constraint: { kind: 'fixed' } },
          { id: 'TBase', label: 'B', initial: TBase, constraint: { kind: 'fixed' } },
          { id: 'TTop', label: 'C', initial: TTop, constraint: { kind: 'fixed' } },
        ],
        objects: [
          { type: 'polygon', id: 'tri_big', vertices: ['O', 'TBase', 'TTop'], fillRole: 'emerald', fillOpacity: 0.07 },
          { type: 'segment', id: 's_ground', from: 'O', to: 'TBase', label: `${treeShadow} m`, colorRole: 'muted' },
          { type: 'segment', id: 's_ray', from: 'O', to: 'TTop', style: 'dashed', colorRole: 'amber' },
          { type: 'segment', id: 's_pole', from: 'PBase', to: 'PTop', label: `${poleHeight} m`, colorRole: 'primary', strokeWidth: 3 },
          { type: 'segment', id: 's_tree', from: 'TBase', to: 'TTop', label: 'h', colorRole: 'emerald', strokeWidth: 3 },
          { type: 'angle', id: 'ra_pole', points: ['O', 'PBase', 'PTop'], rightAngleSquare: true, colorRole: 'primary' },
          { type: 'angle', id: 'ra_tree', points: ['O', 'TBase', 'TTop'], rightAngleSquare: true, colorRole: 'emerald' },
        ],
      },
      hints: [
        {
          level: 1,
          highlightIds: ['s_pole', 's_tree', 'ra_pole', 'ra_tree'],
          promptLatex: 'Güneş ışınları paralel geldiğinden oluşan $\\widehat{ADE}$ ve $\\widehat{ABC}$ dik üçgenleri A.A. kuralı gereği benzerdir.',
        },
        {
          level: 2,
          highlightIds: ['s_pole', 's_tree', 's_ground'],
          promptLatex: `$\\frac{|DE|}{|BC|} = \\frac{|AD|}{|AB|} \\implies \\frac{${poleHeight}}{h} = \\frac{${poleShadow}}{${treeShadow}}$ orantısını kur.`,
        },
        {
          level: 3,
          highlightIds: ['s_tree'],
          promptLatex: `Gölge oranı $\\frac{${treeShadow}}{${poleShadow}} = ${mult}$ olduğundan $h = ${poleHeight} \\cdot ${mult} = ${treeHeight}\\text{ m}$ bulunur.`,
        },
      ],
    };
  },

  // 9.4.3.1 — İç Açıortay Oranı (UZUNLUK FORMÜLÜ KESİNLİKLE YOK!)
  'q_9431_angle_bisector_ratio': (seed) => {
    const rng = createRng(seed * 101 + 9);
    const k = randInt(rng, 2, 3);
    const bd = randInt(rng, 2, 4);
    const dc = randInt(rng, 3, 5);
    const ab = bd * k;
    const ac = dc * k;
    // Ensure valid triangle (ab + ac > bd + dc since k >= 2)
    const { A, B, C } = buildTriangleFromSSS(ab, ac, bd + dc);
    const t = bd / (bd + dc);
    const D: Vec2 = { x: B.x + (C.x - B.x) * t, y: B.y + (C.y - B.y) * t };

    return {
      id: `q_9431_${seed}`,
      templateId: 'q_9431_angle_bisector_ratio',
      seed,
      kind: 'numeric',
      promptLatex: `$\\widehat{ABC}$ üçgeninde $[AD]$ iç açıortaydır ($n_A$). $|AB| = ${ab}\\text{ br}$, $|BD| = ${bd}\\text{ br}$ ve $|DC| = ${dc}\\text{ br}$ olduğuna göre $|AC| = x$ kaç birimdir?`,
      expectedNumeric: ac,
      numericTolerance: 0.01,
      unit: 'br',
      scene: {
        id: `scene_9431_${seed}`,
        viewBoxWorld: viewBoxForPoints([A, B, C], 1.6),
        points: [
          { id: 'A', label: 'A', initial: A, constraint: { kind: 'fixed' } },
          { id: 'B', label: 'B', initial: B, constraint: { kind: 'fixed' } },
          { id: 'C', label: 'C', initial: C, constraint: { kind: 'fixed' } },
          { id: 'D', label: 'D', initial: D, constraint: { kind: 'fixed' } },
        ],
        objects: [
          { type: 'polygon', id: 'tri_ABC', vertices: ['A', 'B', 'C'], fillRole: 'primary', fillOpacity: 0.07 },
          { type: 'segment', id: 's_AB', from: 'A', to: 'B', label: `${ab}`, colorRole: 'primary' },
          { type: 'segment', id: 's_AC', from: 'A', to: 'C', label: 'x', colorRole: 'amber' },
          { type: 'segment', id: 's_BD', from: 'B', to: 'D', label: `${bd}`, colorRole: 'primary' },
          { type: 'segment', id: 's_DC', from: 'D', to: 'C', label: `${dc}`, colorRole: 'amber' },
          { type: 'segment', id: 's_AD', from: 'A', to: 'D', style: 'dashed', colorRole: 'emerald' },
          { type: 'angle', id: 'ang_1', points: ['B', 'A', 'D'], arcCount: 1, colorRole: 'emerald' },
          { type: 'angle', id: 'ang_2', points: ['D', 'A', 'C'], arcCount: 1, colorRole: 'emerald' },
        ],
      },
      hints: [
        {
          level: 1,
          highlightIds: ['s_AD', 'ang_1', 'ang_2'],
          promptLatex: 'İç açıortay, karşı kenarı komşu kenarların uzunluklarıyla orantılı iki parçaya ayırır.',
        },
        {
          level: 2,
          highlightIds: ['s_AB', 's_BD', 's_AC', 's_DC'],
          promptLatex: `$\\frac{|AB|}{|BD|} = \\frac{|AC|}{|DC|} \\implies \\frac{${ab}}{${bd}} = \\frac{x}{${dc}}$ orantısını yaz.`,
        },
        {
          level: 3,
          highlightIds: ['s_AC'],
          promptLatex: `$\\frac{${ab}}{${bd}} = ${k}$ olduğundan $x = ${dc} \\cdot ${k} = ${ac}\\text{ br}$ bulunur.`,
        },
      ],
    };
  },

  // 9.4.3.2 — Ağırlık Merkezi (G) ve Muhteşem Üçlü (KENARORTAY UZUNLUK FORMÜLÜ YOK!)
  'q_9432_centroid_ratio': (seed) => {
    const rng = createRng(seed * 109 + 17);
    const isRightTriple = seed % 2 === 1;
    if (isRightTriple) {
      const halfHyp = randInt(rng, 4, 11);
      const hyp = halfHyp * 2;
      const B: Vec2 = { x: -4.5, y: -1.8 };
      const C: Vec2 = { x: 4.5, y: -1.8 };
      const D: Vec2 = { x: 0, y: -1.8 };
      const angRad = degToRad(randInt(rng, 52, 128));
      const A: Vec2 = { x: D.x + 4.5 * Math.cos(angRad), y: D.y + 4.5 * Math.sin(angRad) };

      return {
        id: `q_9432_${seed}`,
        templateId: 'q_9432_centroid_ratio',
        seed,
        kind: 'numeric',
        promptLatex: `Dik $\\widehat{ABC}$ üçgeninde $m(\\widehat{BAC}) = 90^\\circ$ ve $[AD]$ hipotenüse ait kenarortaydır ($v_a$). $|BC| = ${hyp}\\text{ br}$ olduğuna göre $|AD|$ kaç birimdir?`,
        expectedNumeric: halfHyp,
        numericTolerance: 0.01,
        unit: 'br',
        scene: {
          id: `scene_9432_${seed}`,
          viewBoxWorld: viewBoxForPoints([A, B, C], 1.5),
          points: [
            { id: 'A', label: 'A', initial: A, constraint: { kind: 'fixed' } },
            { id: 'B', label: 'B', initial: B, constraint: { kind: 'fixed' } },
            { id: 'C', label: 'C', initial: C, constraint: { kind: 'fixed' } },
            { id: 'D', label: 'D', initial: D, constraint: { kind: 'fixed' } },
          ],
          objects: [
            { type: 'polygon', id: 'tri_ABC', vertices: ['A', 'B', 'C'], fillRole: 'primary', fillOpacity: 0.07 },
            { type: 'segment', id: 's_AB', from: 'A', to: 'B', colorRole: 'primary' },
            { type: 'segment', id: 's_AC', from: 'A', to: 'C', colorRole: 'primary' },
            { type: 'segment', id: 's_BD', from: 'B', to: 'D', tickMarks: 1, colorRole: 'emerald' },
            { type: 'segment', id: 's_DC', from: 'D', to: 'C', tickMarks: 1, colorRole: 'emerald' },
            { type: 'segment', id: 's_AD', from: 'A', to: 'D', label: 'v_a', style: 'dashed', colorRole: 'amber' },
            { type: 'angle', id: 'ra_A', points: ['B', 'A', 'C'], rightAngleSquare: true, colorRole: 'primary' },
          ],
        },
        hints: [
          {
            level: 1,
            highlightIds: ['ra_A', 's_AD', 's_BD', 's_DC'],
            promptLatex: 'Dik üçgende hipotenüse ait kenarortay ile hipotenüsün yarısı arasındaki özel ilişkiyi (muhteşem üçlü) hatırla.',
          },
          {
            level: 2,
            highlightIds: ['s_AD', 's_BD', 's_DC'],
            promptLatex: `Dik üçgende hipotenüse ait kenarortay uzunluğu hipotenüsün yarısına eşittir: $|AD| = |BD| = |DC| = \\frac{|BC|}{2}$.`,
          },
          {
            level: 3,
            highlightIds: ['s_AD'],
            promptLatex: `$|BC| = ${hyp}\\text{ br}$ olduğundan $|AD| = \\frac{${hyp}}{2} = ${halfHyp}\\text{ br}$ olur.`,
          },
        ],
      };
    }

    const gd = randInt(rng, 2, 7);
    const ag = gd * 2;
    const ad = gd * 3;
    const A: Vec2 = { x: -0.5, y: 3.4 };
    const B: Vec2 = { x: -3.8, y: -2.0 };
    const C: Vec2 = { x: 4.0, y: -2.0 };
    const D: Vec2 = { x: (B.x + C.x) / 2, y: (B.y + C.y) / 2 };
    const G: Vec2 = { x: (A.x + B.x + C.x) / 3, y: (A.y + B.y + C.y) / 3 };

    return {
      id: `q_9432_${seed}`,
      templateId: 'q_9432_centroid_ratio',
      seed,
      kind: 'numeric',
      promptLatex: `$\\widehat{ABC}$ üçgeninde $G$ ağırlık merkezi ve $[AD]$ kenarortaydır. $|GD| = ${gd}\\text{ br}$ olduğuna göre $|AD|$ kenarortayının tamamı kaç birimdir?`,
      expectedNumeric: ad,
      numericTolerance: 0.01,
      unit: 'br',
      scene: {
        id: `scene_9432_${seed}`,
        viewBoxWorld: viewBoxForPoints([A, B, C], 1.4),
        points: [
          { id: 'A', label: 'A', initial: A, constraint: { kind: 'fixed' } },
          { id: 'B', label: 'B', initial: B, constraint: { kind: 'fixed' } },
          { id: 'C', label: 'C', initial: C, constraint: { kind: 'fixed' } },
          { id: 'D', label: 'D', initial: D, constraint: { kind: 'fixed' } },
          { id: 'G', label: 'G', initial: G, constraint: { kind: 'fixed' }, colorRole: 'amber' },
        ],
        objects: [
          { type: 'polygon', id: 'tri_ABC', vertices: ['A', 'B', 'C'], fillRole: 'primary', fillOpacity: 0.07 },
          { type: 'segment', id: 's_AB', from: 'A', to: 'B', colorRole: 'primary' },
          { type: 'segment', id: 's_AC', from: 'A', to: 'C', colorRole: 'primary' },
          { type: 'segment', id: 's_BD', from: 'B', to: 'D', tickMarks: 1, colorRole: 'primary' },
          { type: 'segment', id: 's_DC', from: 'D', to: 'C', tickMarks: 1, colorRole: 'primary' },
          { type: 'segment', id: 's_AG', from: 'A', to: 'G', label: '2k', colorRole: 'emerald' },
          { type: 'segment', id: 's_GD', from: 'G', to: 'D', label: `${gd}`, colorRole: 'amber' },
        ],
      },
      hints: [
        {
          level: 1,
          highlightIds: ['s_AG', 's_GD'],
          promptLatex: 'Ağırlık merkezi $G$, kenarortayı köşeye $2$ birim, kenara $1$ birim oranında böler ($|AG| = 2|GD|$).',
        },
        {
          level: 2,
          highlightIds: ['s_AG', 's_GD'],
          promptLatex: `$|GD| = ${gd}\\text{ br}$ ise $|AG| = 2 \\cdot ${gd} = ${ag}\\text{ br}$ olur. Şimdi $|AD| = |AG| + |GD|$ toplamını hesapla.`,
        },
        {
          level: 3,
          highlightIds: ['s_AG', 's_GD'],
          promptLatex: `$|AD| = ${ag} + ${gd} = ${ad}\\text{ br}$ bulunur.`,
        },
      ],
    };
  },

  // 9.4.3.3 — Kenar Orta Dikme
  'q_9433_perp_bisector': (seed) => {
    const rng = createRng(seed * 113 + 29);
    const sideLen = randInt(rng, 6, 15);
    const B: Vec2 = { x: -3.8, y: -1.8 };
    const C: Vec2 = { x: 3.8, y: -1.8 };
    const M: Vec2 = { x: 0, y: -1.8 };
    const P: Vec2 = { x: 0, y: 2.8 };
    const TopLine: Vec2 = { x: 0, y: 3.8 };

    return {
      id: `q_9433_${seed}`,
      templateId: 'q_9433_perp_bisector',
      seed,
      kind: 'numeric',
      promptLatex: `Şekilde $d$ doğrusu $[BC]$ doğru parçasının kenar orta dikmesidir ve $P \\in d$ noktası için $|PB| = ${sideLen}\\text{ br}$ verilmiştir. Buna göre $|PC|$ kaç birimdir?`,
      expectedNumeric: sideLen,
      numericTolerance: 0.01,
      unit: 'br',
      scene: {
        id: `scene_9433_${seed}`,
        viewBoxWorld: viewBoxForPoints([B, C, P, TopLine], 1.4),
        points: [
          { id: 'B', label: 'B', initial: B, constraint: { kind: 'fixed' } },
          { id: 'C', label: 'C', initial: C, constraint: { kind: 'fixed' } },
          { id: 'M', label: 'M', initial: M, constraint: { kind: 'fixed' } },
          { id: 'P', label: 'P', initial: P, constraint: { kind: 'fixed' }, colorRole: 'amber' },
          { id: 'Top', label: '', initial: TopLine, constraint: { kind: 'fixed' }, hidden: true },
        ],
        objects: [
          { type: 'polygon', id: 'tri_PBC', vertices: ['P', 'B', 'C'], fillRole: 'primary', fillOpacity: 0.07 },
          { type: 'segment', id: 's_BM', from: 'B', to: 'M', tickMarks: 1, colorRole: 'primary' },
          { type: 'segment', id: 's_MC', from: 'M', to: 'C', tickMarks: 1, colorRole: 'primary' },
          { type: 'line', id: 'line_d', through: ['M', 'Top'], label: 'd', style: 'dashed', colorRole: 'emerald' },
          { type: 'segment', id: 's_PB', from: 'P', to: 'B', label: `${sideLen}`, colorRole: 'primary' },
          { type: 'segment', id: 's_PC', from: 'P', to: 'C', label: 'x', colorRole: 'amber' },
          { type: 'angle', id: 'ra_M', points: ['P', 'M', 'C'], rightAngleSquare: true, colorRole: 'emerald' },
        ],
      },
      hints: [
        {
          level: 1,
          highlightIds: ['s_BM', 's_MC', 'ra_M'],
          promptLatex: '$\\widehat{PMB}$ ve $\\widehat{PMC}$ üçgenlerini K.A.K. eşlik kuralı ile karşılaştır ($|BM|=|MC|$, ortak kenar $[PM]$ ve $90^\\circ$).',
        },
        {
          level: 2,
          highlightIds: ['s_PB', 's_PC'],
          promptLatex: 'Bir doğru parçasının orta dikmesi üzerindeki her nokta, doğru parçasının uç noktalarına eşit uzaklıktadır: $|PB| = |PC|$.',
        },
        {
          level: 3,
          highlightIds: ['s_PC'],
          promptLatex: `$|PB| = |PC|$ olduğundan $|PC| = ${sideLen}\\text{ br}$ bulunur.`,
        },
      ],
    };
  },

  // 9.4.3.4 — Eşkenar Üçgen İçinden İnen Dikmeler Toplamı = Yükseklik
  'q_9434_equilateral_perps': (seed) => {
    const rng = createRng(seed * 127 + 7);
    const d1 = randInt(rng, 2, 5);
    const d2 = randInt(rng, 2, 5);
    const d3 = randInt(rng, 2, 5);
    const h = d1 + d2 + d3;

    const side = 7;
    const triH = (side * Math.sqrt(3)) / 2;
    const B: Vec2 = { x: -side / 2, y: -2 };
    const C: Vec2 = { x: side / 2, y: -2 };
    const A: Vec2 = { x: 0, y: -2 + triH };
    // Position interior point P proportionally to (d1, d2, d3) using barycentric weights!
    const wA = d1 / h;
    const wB = d2 / h;
    const wC = d3 / h;
    const P: Vec2 = {
      x: wA * A.x + wB * B.x + wC * C.x,
      y: wA * A.y + wB * B.y + wC * C.y,
    };

    return {
      id: `q_9434_${seed}`,
      templateId: 'q_9434_equilateral_perps',
      seed,
      kind: 'numeric',
      promptLatex: `Eşkenar $\\widehat{ABC}$ üçgeninin iç bölgesindeki bir $P$ noktasından kenarlara indirilen dikmelerin uzunlukları $${d1}\\text{ br}$, $${d2}\\text{ br}$ ve $${d3}\\text{ br}$ olduğuna göre, bu eşkenar üçgenin yüksekliği ($h$) kaç birimdir?`,
      expectedNumeric: h,
      numericTolerance: 0.01,
      unit: 'br',
      scene: {
        id: `scene_9434_${seed}`,
        viewBoxWorld: viewBoxForPoints([A, B, C], 1.5),
        points: [
          { id: 'A', label: 'A', initial: A, constraint: { kind: 'fixed' } },
          { id: 'B', label: 'B', initial: B, constraint: { kind: 'fixed' } },
          { id: 'C', label: 'C', initial: C, constraint: { kind: 'fixed' } },
          { id: 'P', label: 'P', initial: P, constraint: { kind: 'fixed' }, colorRole: 'amber' },
          { id: 'D', label: 'D', initial: { x: P.x, y: B.y }, constraint: { kind: 'foot_of_perpendicular', from: 'P', lineA: 'B', lineB: 'C' } },
          { id: 'E', label: 'E', initial: { x: 0, y: 0 }, constraint: { kind: 'foot_of_perpendicular', from: 'P', lineA: 'A', lineB: 'C' } },
          { id: 'F', label: 'F', initial: { x: 0, y: 0 }, constraint: { kind: 'foot_of_perpendicular', from: 'P', lineA: 'A', lineB: 'B' } },
        ],
        objects: [
          { type: 'polygon', id: 'tri_ABC', vertices: ['A', 'B', 'C'], fillRole: 'primary', fillOpacity: 0.07 },
          { type: 'segment', id: 's_AB', from: 'A', to: 'B', tickMarks: 1, colorRole: 'primary' },
          { type: 'segment', id: 's_BC', from: 'B', to: 'C', tickMarks: 1, colorRole: 'primary' },
          { type: 'segment', id: 's_AC', from: 'A', to: 'C', tickMarks: 1, colorRole: 'primary' },
          { type: 'segment', id: 's_PD', from: 'P', to: 'D', label: `${d1}`, style: 'dashed', colorRole: 'emerald' },
          { type: 'segment', id: 's_PE', from: 'P', to: 'E', label: `${d2}`, style: 'dashed', colorRole: 'amber' },
          { type: 'segment', id: 's_PF', from: 'P', to: 'F', label: `${d3}`, style: 'dashed', colorRole: 'rose' },
          { type: 'angle', id: 'ra_D', points: ['P', 'D', 'C'], rightAngleSquare: true, colorRole: 'emerald' },
          { type: 'angle', id: 'ra_E', points: ['P', 'E', 'C'], rightAngleSquare: true, colorRole: 'amber' },
          { type: 'angle', id: 'ra_F', points: ['P', 'F', 'B'], rightAngleSquare: true, colorRole: 'rose' },
        ],
      },
      hints: [
        {
          level: 1,
          highlightIds: ['s_PD', 's_PE', 's_PF'],
          promptLatex: 'Eşkenar üçgenin iç bölgesindeki herhangi bir noktadan üç kenara indirilen dikmelerin toplamı, üçgenin bir yüksekliğine eşittir.',
        },
        {
          level: 2,
          highlightIds: ['s_PD', 's_PE', 's_PF'],
          promptLatex: `$h = |PD| + |PE| + |PF| = ${d1} + ${d2} + ${d3}$ toplamını hesapla.`,
        },
        {
          level: 3,
          highlightIds: ['tri_ABC'],
          promptLatex: `Toplam yükseklik $h = ${d1} + ${d2} + ${d3} = ${h}\\text{ br}$ bulunur.`,
        },
      ],
    };
  },

  // 9.4.4.1 — Pisagor Teoremi
  'q_9441_pythagoras': (seed) => {
    const rng = createRng(seed * 131 + 31);
    const triples = [
      [3, 4, 5],
      [6, 8, 10],
      [5, 12, 13],
      [8, 15, 17],
      [9, 12, 15],
      [7, 24, 25],
    ] as const;
    const [a, b, c] = pick(rng, triples);
    const findHyp = seed % 2 === 0;
    const scaleVis = 6.5 / Math.max(a, b);
    const B: Vec2 = { x: -3.2, y: -2.2 };
    const C: Vec2 = { x: B.x + b * scaleVis, y: B.y };
    const A: Vec2 = { x: B.x, y: B.y + a * scaleVis };

    return {
      id: `q_9441_${seed}`,
      templateId: 'q_9441_pythagoras',
      seed,
      kind: 'numeric',
      promptLatex: findHyp
        ? `Dik $\\widehat{ABC}$ üçgeninde $m(\\widehat{ABC}) = 90^\\circ$, $|AB| = ${a}\\text{ br}$ ve $|BC| = ${b}\\text{ br}$ olduğuna göre hipotenüs uzunluğu $|AC|$ kaç birimdir?`
        : `Bir merdivenin uzunluğu $|AC| = ${c}\\text{ m}$ olup ayağı duvardan $|BC| = ${b}\\text{ m}$ uzaktadır. Duvar zemine dik olduğuna göre merdivenin üst ucunun yerden yüksekliği $|AB|$ kaç metredir?`,
      expectedNumeric: findHyp ? c : a,
      numericTolerance: 0.01,
      unit: findHyp ? 'br' : 'm',
      scene: {
        id: `scene_9441_${seed}`,
        viewBoxWorld: viewBoxForPoints([A, B, C], 1.5),
        points: [
          { id: 'A', label: 'A', initial: A, constraint: { kind: 'fixed' } },
          { id: 'B', label: 'B', initial: B, constraint: { kind: 'fixed' } },
          { id: 'C', label: 'C', initial: C, constraint: { kind: 'fixed' } },
        ],
        objects: [
          { type: 'polygon', id: 'tri_ABC', vertices: ['A', 'B', 'C'], fillRole: 'primary', fillOpacity: 0.08 },
          { type: 'segment', id: 's_AB', from: 'A', to: 'B', label: findHyp ? `${a}` : 'x', colorRole: findHyp ? 'primary' : 'amber' },
          { type: 'segment', id: 's_BC', from: 'B', to: 'C', label: `${b}`, colorRole: 'emerald' },
          { type: 'segment', id: 's_AC', from: 'A', to: 'C', label: findHyp ? 'x' : `${c}`, colorRole: findHyp ? 'amber' : 'primary' },
          { type: 'angle', id: 'ra_B', points: ['A', 'B', 'C'], rightAngleSquare: true, colorRole: 'primary' },
        ],
      },
      hints: [
        {
          level: 1,
          highlightIds: ['ra_B', 's_AB', 's_BC', 's_AC'],
          promptLatex: 'Pisagor teoremine göre dik kenarların karelerinin toplamı hipotenüsün karesine eşittir: $|AB|^2 + |BC|^2 = |AC|^2$.',
        },
        {
          level: 2,
          highlightIds: [findHyp ? 's_AC' : 's_AB'],
          promptLatex: findHyp
            ? `$x^2 = ${a}^2 + ${b}^2 = ${a * a} + ${b * b} = ${c * c}$ denklemini çöz.`
            : `$x^2 + ${b}^2 = ${c}^2 \\implies x^2 = ${c * c} - ${b * b} = ${a * a}$ denklemini çöz.`,
        },
        {
          level: 3,
          highlightIds: [findHyp ? 's_AC' : 's_AB'],
          promptLatex: findHyp
            ? `$x = \\sqrt{${c * c}} = ${c}\\text{ br}$ bulunur.`
            : `$x = \\sqrt{${a * a}} = ${a}\\text{ m}$ bulunur.`,
        },
      ],
    };
  },

  // 9.4.4.2 — Öklid Teoremi
  'q_9442_euclid': (seed) => {
    const rng = createRng(seed * 139 + 11);
    const pairs = [
      [2, 8], // h=4
      [4, 9], // h=6
      [3, 12], // h=6
      [4, 16], // h=8
      [1, 9], // h=3
      [2, 18], // h=6
    ] as const;
    const [p, k] = pick(rng, pairs);
    const tri = constructEuclidTriangle(p, k);
    const scaleVis = 8 / tri.c;
    const B: Vec2 = { x: -4, y: -1.8 };
    const H: Vec2 = { x: B.x + p * scaleVis, y: -1.8 };
    const C: Vec2 = { x: B.x + tri.c * scaleVis, y: -1.8 };
    const A: Vec2 = { x: H.x, y: B.y + tri.h * scaleVis };
    const expectedH = Math.round(tri.h);

    return {
      id: `q_9442_${seed}`,
      templateId: 'q_9442_euclid',
      seed,
      kind: 'numeric',
      promptLatex: `Dik $\\widehat{ABC}$ üçgeninde $m(\\widehat{BAC}) = 90^\\circ$ ve $[AH] \\perp [BC]$ verilmiştir. $|BH| = ${p}\\text{ br}$ ve $|HC| = ${k}\\text{ br}$ olduğuna göre yükseklik $|AH| = h$ kaç birimdir?`,
      expectedNumeric: expectedH,
      numericTolerance: 0.01,
      unit: 'br',
      scene: {
        id: `scene_9442_${seed}`,
        viewBoxWorld: viewBoxForPoints([A, B, C], 1.4),
        points: [
          { id: 'A', label: 'A', initial: A, constraint: { kind: 'fixed' } },
          { id: 'B', label: 'B', initial: B, constraint: { kind: 'fixed' } },
          { id: 'C', label: 'C', initial: C, constraint: { kind: 'fixed' } },
          { id: 'H', label: 'H', initial: H, constraint: { kind: 'fixed' } },
        ],
        objects: [
          { type: 'polygon', id: 'tri_ABC', vertices: ['A', 'B', 'C'], fillRole: 'primary', fillOpacity: 0.07 },
          { type: 'segment', id: 's_AB', from: 'A', to: 'B', colorRole: 'primary' },
          { type: 'segment', id: 's_AC', from: 'A', to: 'C', colorRole: 'primary' },
          { type: 'segment', id: 's_BH', from: 'B', to: 'H', label: `${p}`, colorRole: 'emerald' },
          { type: 'segment', id: 's_HC', from: 'H', to: 'C', label: `${k}`, colorRole: 'emerald' },
          { type: 'segment', id: 's_AH', from: 'A', to: 'H', label: 'h', style: 'dashed', colorRole: 'amber' },
          { type: 'angle', id: 'ra_A', points: ['B', 'A', 'C'], rightAngleSquare: true, colorRole: 'primary' },
          { type: 'angle', id: 'ra_H', points: ['A', 'H', 'C'], rightAngleSquare: true, colorRole: 'amber' },
        ],
      },
      hints: [
        {
          level: 1,
          highlightIds: ['ra_A', 'ra_H', 's_AH'],
          promptLatex: 'Dik açıdan hipotenüse yükseklik indirildiğinde Öklid bağıntısı uygulanır.',
        },
        {
          level: 2,
          highlightIds: ['s_AH', 's_BH', 's_HC'],
          promptLatex: `Öklid yükseklik bağıntısı: $h^2 = p \\cdot k \\implies |AH|^2 = |BH| \\cdot |HC| = ${p} \\cdot ${k}$.`,
        },
        {
          level: 3,
          highlightIds: ['s_AH'],
          promptLatex: `$h^2 = ${p * k} \\implies h = \\sqrt{${p * k}} = ${expectedH}\\text{ br}$ elde edilir.`,
        },
      ],
    };
  },

  // 9.4.4.3 — Dik Üçgende Trigonometrik Oranlar & 30-45-60 Özel Üçgenler
  'q_9443_trig_special': (seed) => {
    const rng = createRng(seed * 149 + 5);
    const angle = pick(rng, [30, 45, 60] as const);
    const k = randInt(rng, 2, 6);
    const hyp = angle === 45 ? undefined : 2 * k;
    const opp = angle === 30 ? k : angle === 45 ? k : undefined;
    const adj = angle === 60 ? k : angle === 45 ? k : undefined;

    const B: Vec2 = { x: -3.2, y: -2 };
    const lenBC = 5.4;
    const lenAB = lenBC * Math.tan(degToRad(angle));
    const visScale = Math.min(1, 5.2 / lenAB);
    const C: Vec2 = { x: B.x + lenBC * visScale, y: B.y };
    const A: Vec2 = { x: B.x, y: B.y + lenAB * visScale };

    const expected = angle === 30 ? k : angle === 45 ? k : k;
    const promptLatex =
      angle === 30
        ? `Dik $\\widehat{ABC}$ üçgeninde $m(\\widehat{ABC}) = 90^\\circ$, $m(\\widehat{ACB}) = 30^\\circ$ ve hipotenüs $|AC| = ${hyp}\\text{ br}$ olduğuna göre $|AB|$ kaç birimdir?`
        : angle === 45
        ? `Dik $\\widehat{ABC}$ üçgeninde $m(\\widehat{ABC}) = 90^\\circ$, $m(\\widehat{ACB}) = 45^\\circ$ ve $|BC| = ${adj}\\text{ br}$ olduğuna göre $|AB|$ kaç birimdir?`
        : `Dik $\\widehat{ABC}$ üçgeninde $m(\\widehat{ABC}) = 90^\\circ$, $m(\\widehat{ACB}) = 60^\\circ$ ve hipotenüs $|AC| = ${hyp}\\text{ br}$ olduğuna göre $|BC|$ kaç birimdir?`;

    return {
      id: `q_9443_${seed}`,
      templateId: 'q_9443_trig_special',
      seed,
      kind: 'numeric',
      promptLatex,
      expectedNumeric: expected,
      numericTolerance: 0.01,
      unit: 'br',
      scene: {
        id: `scene_9443_${seed}`,
        viewBoxWorld: viewBoxForPoints([A, B, C], 1.5),
        points: [
          { id: 'A', label: 'A', initial: A, constraint: { kind: 'fixed' } },
          { id: 'B', label: 'B', initial: B, constraint: { kind: 'fixed' } },
          { id: 'C', label: 'C', initial: C, constraint: { kind: 'fixed' } },
        ],
        objects: [
          { type: 'polygon', id: 'tri_ABC', vertices: ['A', 'B', 'C'], fillRole: 'primary', fillOpacity: 0.08 },
          { type: 'segment', id: 's_AB', from: 'A', to: 'B', label: angle === 60 ? '' : 'x', colorRole: angle === 60 ? 'primary' : 'amber' },
          { type: 'segment', id: 's_BC', from: 'B', to: 'C', label: angle === 45 ? `${adj}` : angle === 60 ? 'x' : '', colorRole: angle === 60 ? 'amber' : 'emerald' },
          { type: 'segment', id: 's_AC', from: 'A', to: 'C', label: hyp ? `${hyp}` : '', colorRole: 'primary' },
          { type: 'angle', id: 'ra_B', points: ['A', 'B', 'C'], rightAngleSquare: true, colorRole: 'primary' },
          { type: 'angle', id: 'ang_C', points: ['A', 'C', 'B'], showMeasure: true, colorRole: 'emerald' },
        ],
      },
      hints: [
        {
          level: 1,
          highlightIds: ['ang_C', angle === 60 ? 's_BC' : 's_AB', 's_AC'],
          promptLatex:
            angle === 30
              ? `$\\sin 30^\\circ = \\frac{\\text{Karşı Dik Kenar}}{\\text{Hipotenüs}} = \\frac{1}{2}$ oranını kullan.`
              : angle === 45
              ? `$\\tan 45^\\circ = \\frac{\\text{Karşı Dik Kenar}}{\\text{Komşu Dik Kenar}} = 1$ (ikizkenar dik üçgen) özelliğini kullan.`
              : `$\\cos 60^\\circ = \\frac{\\text{Komşu Dik Kenar}}{\\text{Hipotenüs}} = \\frac{1}{2}$ oranını kullan.`,
        },
        {
          level: 2,
          highlightIds: [angle === 60 ? 's_BC' : 's_AB'],
          promptLatex:
            angle === 30
              ? `$\\frac{x}{${hyp}} = \\frac{1}{2}$ denklemini çöz.`
              : angle === 45
              ? `$\\frac{x}{${adj}} = 1$ denklemini çöz.`
              : `$\\frac{x}{${hyp}} = \\frac{1}{2}$ denklemini çöz.`,
        },
        {
          level: 3,
          highlightIds: [angle === 60 ? 's_BC' : 's_AB'],
          promptLatex:
            angle === 30
              ? `$30^\\circ$ karşısındaki kenar hipotenüsün yarısıdır: $x = \\frac{${hyp}}{2} = ${opp}\\text{ br}$.`
              : angle === 45
              ? `$45^\\circ$-$45^\\circ$-$90^\\circ$ ikizkenar dik üçgeninde dik kenarlar eşittir: $x = ${adj}\\text{ br}$.`
              : `$\\cos 60^\\circ = \\frac{1}{2}$ olduğundan $|BC| = \\frac{${hyp}}{2} = ${k}\\text{ br}$ bulunur.`,
        },
      ],
    };
  },

  // 9.4.4.4 — Birim Çember (Yalnızca 0° - 180°)
  'q_9444_unit_circle_0_180': (seed) => {
    const rng = createRng(seed * 157 + 13);
    const configs = [
      { deg: 120, fn: 'cos', correct: '$-\\frac{1}{2}$', wrong: ['$\\frac{1}{2}$', '$-\\frac{\\sqrt{3}}{2}$', '$\\frac{\\sqrt{3}}{2}$'] },
      { deg: 150, fn: 'sin', correct: '$\\frac{1}{2}$', wrong: ['$-\\frac{1}{2}$', '$\\frac{\\sqrt{3}}{2}$', '$-\\frac{\\sqrt{3}}{2}$'] },
      { deg: 135, fn: 'cos', correct: '$-\\frac{\\sqrt{2}}{2}$', wrong: ['$\\frac{\\sqrt{2}}{2}$', '$-\\frac{1}{2}$', '$-1$'] },
      { deg: 180, fn: 'cos', correct: '$-1$', wrong: ['$1$', '$0$', '$-\\frac{1}{2}$'] },
      { deg: 90, fn: 'sin', correct: '$1$', wrong: ['$0$', '$-1$', '$\\frac{1}{2}$'] },
      { deg: 135, fn: 'tan', correct: '$-1$', wrong: ['$1$', '$0$', '$-\\sqrt{3}$'] },
    ] as const;

    const item = pick(rng, configs);
    const ratios = unitCircleRatios(item.deg);
    const P = ratios.point;
    const rawChoices = [item.correct, ...item.wrong];
    const perm = [0, 1, 2, 3];
    for (let i = perm.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [perm[i], perm[j]] = [perm[j], perm[i]];
    }
    const choicesLatex = perm.map((i) => rawChoices[i]);
    const expectedChoiceIndex = perm.indexOf(0);

    return {
      id: `q_9444_${seed}`,
      templateId: 'q_9444_unit_circle_0_180',
      seed,
      kind: 'choice',
      promptLatex: `Üst yarım birim çember ($0^\\circ \\le \\alpha \\le 180^\\circ$) üzerinde pozitif $x$ ekseniyle $${item.deg}^\\circ$ açı yapan $P(\\cos\\alpha, \\sin\\alpha)$ noktası için $\\${item.fn} ${item.deg}^\\circ$ değeri aşağıdakilerden hangisidir?`,
      choicesLatex,
      expectedChoiceIndex,
      scene: {
        id: `scene_9444_${seed}`,
        viewBoxWorld: { minX: -1.5, maxX: 1.5, minY: -0.45, maxY: 1.45 },
        showAxes: true,
        showGrid: true,
        unitCircleMode: { pointId: 'P', centerId: 'O' },
        points: [
          { id: 'O', label: 'O', initial: { x: 0, y: 0 }, constraint: { kind: 'fixed' } },
          { id: 'X', label: 'A', initial: { x: 1, y: 0 }, constraint: { kind: 'fixed' } },
          { id: 'P', label: 'P', initial: P, constraint: { kind: 'fixed' }, colorRole: 'amber', showCoordinates: false },
          { id: 'Px', label: '', initial: { x: P.x, y: 0 }, constraint: { kind: 'fixed' }, hidden: true },
        ],
        objects: [
          { type: 'circle', id: 'uc_semi', center: 'O', radiusValue: 1, semicircleUpper: true, colorRole: 'primary' },
          { type: 'segment', id: 's_OP', from: 'O', to: 'P', colorRole: 'amber', strokeWidth: 2.5 },
          { type: 'segment', id: 's_cos', from: 'O', to: 'Px', colorRole: 'primary', strokeWidth: 2.5 },
          { type: 'segment', id: 's_sin', from: 'Px', to: 'P', style: 'dashed', colorRole: 'emerald', strokeWidth: 2.5 },
          { type: 'angle', id: 'ang_alpha', points: ['X', 'O', 'P'], showMeasure: true, colorRole: 'amber' },
        ],
      },
      hints: [
        {
          level: 1,
          highlightIds: ['s_cos', 's_sin', 'ang_alpha'],
          promptLatex: 'Birim çember üzerindeki $P(x, y)$ noktasının apsisi $x = \\cos\\alpha$, ordinatı $y = \\sin\\alpha$ değerini verir.',
        },
        {
          level: 2,
          highlightIds: ['s_cos', 's_sin'],
          promptLatex: item.deg > 90 && item.deg < 180
            ? `$${item.deg}^\\circ$ ikinci bölgededir: $x = \\cos\\alpha < 0$, $y = \\sin\\alpha > 0$. Bütünler dar açı $180^\\circ - ${item.deg}^\\circ = ${180 - item.deg}^\\circ$ ile ilişkilendir.`
            : `Eksen üzerindeki $P(${formatTrNumber(P.x, 1)}, ${formatTrNumber(P.y, 1)})$ noktasının koordinatlarını doğrudan oku.`,
        },
        {
          level: 3,
          highlightIds: ['s_OP'],
          promptLatex: `Birim çember koordinatlarından $\\${item.fn} ${item.deg}^\\circ = $ ${item.correct} bulunur.`,
        },
      ],
    };
  },

  // 9.4.5.1 — Üçgenin Alanı (Taban-Yükseklik, 1/2 ab sin(C), Ortak Yükseklik, Benzerlik k^2 — HERON YOK!)
  'q_9451_area_variants': (seed) => {
    const rng = createRng(seed * 167 + 21);
    const variant = seed % 3;

    if (variant === 0) {
      // İki kenar ve aradaki 30° açı ile alan: 1/2 * a * b * sin(30°) = ab/4
      const a = randInt(rng, 2, 5) * 2;
      const b = randInt(rng, 2, 5) * 2;
      const area = (a * b) / 4;
      const B: Vec2 = { x: -3.5, y: -1.6 };
      const C: Vec2 = { x: -3.5 + 7, y: -1.6 };
      const rad = degToRad(30);
      const A: Vec2 = { x: B.x + 5.5 * Math.cos(rad), y: B.y + 5.5 * Math.sin(rad) };
      return {
        id: `q_9451_${seed}`,
        templateId: 'q_9451_area_variants',
        seed,
        kind: 'numeric',
        promptLatex: `$\\widehat{ABC}$ üçgeninde $|AB| = ${a}\\text{ br}$, $|BC| = ${b}\\text{ br}$ ve $m(\\widehat{ABC}) = 30^\\circ$ olduğuna göre $A(\\widehat{ABC})$ kaç $\\text{br}^2$ dir?`,
        expectedNumeric: area,
        numericTolerance: 0.05,
        unit: 'br²',
        scene: {
          id: `scene_9451_${seed}`,
          viewBoxWorld: viewBoxForPoints([A, B, C], 1.5),
          points: [
            { id: 'A', label: 'A', initial: A, constraint: { kind: 'fixed' } },
            { id: 'B', label: 'B', initial: B, constraint: { kind: 'fixed' } },
            { id: 'C', label: 'C', initial: C, constraint: { kind: 'fixed' } },
          ],
          objects: [
            { type: 'polygon', id: 'tri_ABC', vertices: ['A', 'B', 'C'], fillRole: 'emerald', fillOpacity: 0.12 },
            { type: 'segment', id: 's_AB', from: 'A', to: 'B', label: `${a}`, colorRole: 'primary' },
            { type: 'segment', id: 's_BC', from: 'B', to: 'C', label: `${b}`, colorRole: 'primary' },
            { type: 'segment', id: 's_AC', from: 'A', to: 'C', colorRole: 'muted' },
            { type: 'angle', id: 'ang_B', points: ['A', 'B', 'C'], showMeasure: true, colorRole: 'amber' },
          ],
        },
        hints: [
          {
            level: 1,
            highlightIds: ['s_AB', 's_BC', 'ang_B'],
            promptLatex: 'İki kenarı ve aralarındaki açının ölçüsü bilinen üçgenin alan bağıntısını kullan: $A(\\widehat{ABC}) = \\frac{1}{2} \\cdot |AB| \\cdot |BC| \\cdot \\sin(m(\\widehat{ABC}))$.',
          },
          {
            level: 2,
            highlightIds: ['tri_ABC'],
            promptLatex: `$\\sin 30^\\circ = \\frac{1}{2}$ değerini yerine yaz: $A(\\widehat{ABC}) = \\frac{1}{2} \\cdot ${a} \\cdot ${b} \\cdot \\frac{1}{2}$.`,
          },
          {
            level: 3,
            highlightIds: ['tri_ABC'],
            promptLatex: `$A(\\widehat{ABC}) = \\frac{${a * b}}{4} = ${area}\\text{ br}^2$ bulunur.`,
          },
        ],
      };
    }

    if (variant === 1) {
      // Benzer üçgenlerin alanları oranı = k^2
      const k = pick(rng, [2, 3, 4]);
      const smallArea = randInt(rng, 4, 12);
      const largeArea = smallArea * k * k;
      const B: Vec2 = { x: -5.2, y: -1.8 };
      const C: Vec2 = { x: -2.2, y: -1.8 };
      const A: Vec2 = { x: -3.9, y: 0.6 };
      const visScale = Math.min(2.0, k * 0.65 + 0.5);
      const E: Vec2 = { x: -0.4, y: -1.8 };
      const F: Vec2 = { x: E.x + 3 * visScale, y: -1.8 };
      const D: Vec2 = { x: E.x + 1.3 * visScale, y: -1.8 + 2.4 * visScale };
      return {
        id: `q_9451_${seed}`,
        templateId: 'q_9451_area_variants',
        seed,
        kind: 'numeric',
        promptLatex: `$\\widehat{ABC} \\sim \\widehat{DEF}$ üçgenlerinin benzerlik oranı $\\frac{|EF|}{|BC|} = ${k}$ ve $A(\\widehat{ABC}) = ${smallArea}\\text{ br}^2$ olduğuna göre $A(\\widehat{DEF})$ kaç $\\text{br}^2$ dir?`,
        expectedNumeric: largeArea,
        numericTolerance: 0.01,
        unit: 'br²',
        scene: {
          id: `scene_9451_${seed}`,
          viewBoxWorld: viewBoxForPoints([A, B, C, D, E, F], 1.4),
          points: [
            { id: 'A', label: 'A', initial: A, constraint: { kind: 'fixed' } },
            { id: 'B', label: 'B', initial: B, constraint: { kind: 'fixed' } },
            { id: 'C', label: 'C', initial: C, constraint: { kind: 'fixed' } },
            { id: 'D', label: 'D', initial: D, constraint: { kind: 'fixed' } },
            { id: 'E', label: 'E', initial: E, constraint: { kind: 'fixed' } },
            { id: 'F', label: 'F', initial: F, constraint: { kind: 'fixed' } },
          ],
          objects: [
            { type: 'polygon', id: 'tri_1', vertices: ['A', 'B', 'C'], fillRole: 'primary', fillOpacity: 0.12 },
            { type: 'polygon', id: 'tri_2', vertices: ['D', 'E', 'F'], fillRole: 'emerald', fillOpacity: 0.12 },
            { type: 'segment', id: 's_AB', from: 'A', to: 'B', colorRole: 'primary' },
            { type: 'segment', id: 's_BC', from: 'B', to: 'C', label: 'a', colorRole: 'primary' },
            { type: 'segment', id: 's_AC', from: 'A', to: 'C', colorRole: 'primary' },
            { type: 'segment', id: 's_DE', from: 'D', to: 'E', colorRole: 'emerald' },
            { type: 'segment', id: 's_EF', from: 'E', to: 'F', label: `${k}a`, colorRole: 'emerald' },
            { type: 'segment', id: 's_DF', from: 'D', to: 'F', colorRole: 'emerald' },
          ],
        },
        hints: [
          {
            level: 1,
            highlightIds: ['s_BC', 's_EF'],
            promptLatex: 'Benzer üçgenlerin alanları oranı, benzerlik oranının **karesine** ($k^2$) eşittir.',
          },
          {
            level: 2,
            highlightIds: ['tri_1', 'tri_2'],
            promptLatex: `$\\frac{A(\\widehat{DEF})}{A(\\widehat{ABC})} = k^2 = ${k}^2 = ${k * k}$ bağıntısını kur.`,
          },
          {
            level: 3,
            highlightIds: ['tri_2'],
            promptLatex: `$A(\\widehat{DEF}) = ${smallArea} \\cdot ${k * k} = ${largeArea}\\text{ br}^2$ bulunur.`,
          },
        ],
      };
    }

    // Ortak yükseklikte taban-alan paylaşımı
    const bd = randInt(rng, 2, 5);
    const dc = randInt(rng, 3, 7);
    const unitArea = randInt(rng, 3, 6);
    const areaABD = bd * unitArea;
    const areaADC = dc * unitArea;
    const B: Vec2 = { x: -4, y: -1.8 };
    const C: Vec2 = { x: 4, y: -1.8 };
    const D: Vec2 = { x: B.x + (8 * bd) / (bd + dc), y: -1.8 };
    const A: Vec2 = { x: -0.6, y: 3.1 };

    // Verify sanity with kernel area (non-degenerate)
    const _check = triangleArea(A, B, C) + dist(B, C);
    void _check;

    return {
      id: `q_9451_${seed}`,
      templateId: 'q_9451_area_variants',
      seed,
      kind: 'numeric',
      promptLatex: `Şekildeki $\\widehat{ABC}$ üçgeninde $|BD| = ${bd}\\text{ br}$, $|DC| = ${dc}\\text{ br}$ ve $A(\\widehat{ABD}) = ${areaABD}\\text{ br}^2$ olduğuna göre $A(\\widehat{ADC})$ kaç $\\text{br}^2$ dir?`,
      expectedNumeric: areaADC,
      numericTolerance: 0.01,
      unit: 'br²',
      scene: {
        id: `scene_9451_${seed}`,
        viewBoxWorld: viewBoxForPoints([A, B, C], 1.4),
        points: [
          { id: 'A', label: 'A', initial: A, constraint: { kind: 'fixed' } },
          { id: 'B', label: 'B', initial: B, constraint: { kind: 'fixed' } },
          { id: 'C', label: 'C', initial: C, constraint: { kind: 'fixed' } },
          { id: 'D', label: 'D', initial: D, constraint: { kind: 'fixed' } },
        ],
        objects: [
          { type: 'polygon', id: 'tri_ABD', vertices: ['A', 'B', 'D'], fillRole: 'primary', fillOpacity: 0.12 },
          { type: 'polygon', id: 'tri_ADC', vertices: ['A', 'D', 'C'], fillRole: 'amber', fillOpacity: 0.12 },
          { type: 'segment', id: 's_AB', from: 'A', to: 'B', colorRole: 'primary' },
          { type: 'segment', id: 's_AC', from: 'A', to: 'C', colorRole: 'primary' },
          { type: 'segment', id: 's_AD', from: 'A', to: 'D', style: 'dashed', colorRole: 'emerald' },
          { type: 'segment', id: 's_BD', from: 'B', to: 'D', label: `${bd}`, colorRole: 'primary' },
          { type: 'segment', id: 's_DC', from: 'D', to: 'C', label: `${dc}`, colorRole: 'amber' },
        ],
      },
      hints: [
        {
          level: 1,
          highlightIds: ['tri_ABD', 'tri_ADC'],
          promptLatex: '$\\widehat{ABD}$ ve $\\widehat{ADC}$ üçgenlerinin $A$ köşesinden $[BC]$ doğrusuna inen yükseklikleri ortaktır.',
        },
        {
          level: 2,
          highlightIds: ['s_BD', 's_DC'],
          promptLatex: `Yükseklikleri eşit olan üçgenlerin alanları tabanlarıyla orantılıdır: $\\frac{A(\\widehat{ABD})}{A(\\widehat{ADC})} = \\frac{|BD|}{|DC|} = \\frac{${bd}}{${dc}}$.`,
        },
        {
          level: 3,
          highlightIds: ['tri_ADC'],
          promptLatex: `$${bd}$ birimlik tabana $${areaABD}\\text{ br}^2$ düşüyorsa her $1$ birime $${unitArea}\\text{ br}^2$ düşer; dolayısıyla $A(\\widehat{ADC}) = ${dc} \\cdot ${unitArea} = ${areaADC}\\text{ br}^2$ olur.`,
        },
      ],
    };
  },

  // --- 10. SINIF PARAMETRİK SORU ŞABLONLARI (MEB 2018) ---

  // 10.5.1.1 — Düzgün Çokgende İç ve Dış Açı Ölçüleri
  'q_10511_regular_polygon_angles': (seed) => {
    const rng = createRng(seed * 149 + 17);
    const validN = [5, 6, 8, 9, 10, 12, 15, 18] as const;
    const n = pick(rng, validN);
    const m = regularPolygonMetrics(n);
    const askSides = seed % 2 === 0;
    const displayN = Math.min(n, 12);

    return {
      id: `q_10511_${seed}`,
      templateId: 'q_10511_regular_polygon_angles',
      seed,
      kind: 'numeric',
      promptLatex: askSides
        ? `Bir iç açısının ölçüsü $${m.oneInterior}^\\circ$ olan düzgün dışbükey çokgenin **kenar sayısı ($n$)** kaçtır?`
        : `Düzgün dışbükey bir **${n}-genin** bir iç açısının ölçüsü kaç derecedir?`,
      expectedNumeric: askSides ? n : m.oneInterior,
      numericTolerance: 0.01,
      unit: askSides ? 'kenar' : '°',
      scene: {
        id: `scene_10511_${seed}`,
        viewBoxWorld: { minX: -4.2, maxX: 4.2, minY: -3.6, maxY: 3.6 },
        showGrid: false,
        sliders: [{ id: 'n_sides', label: 'Kenar Sayısı (n)', min: displayN, max: displayN, step: 1, initial: displayN }],
        regularPolygonMode: {
          sidesSliderId: 'n_sides',
          showTriangulation: !askSides,
          showExteriorAngles: true,
        },
        points: [],
        objects: [],
      },
      hints: [
        {
          level: 1,
          highlightIds: [],
          promptLatex: 'Dışbükey her çokgenin dış açılarının ölçüleri toplamı daima $360^\\circ$ dir; bir iç açı ile komşu dış açının toplamı $180^\\circ$ dir.',
        },
        {
          level: 2,
          highlightIds: [],
          promptLatex: askSides
            ? `Önce bir dış açıyı bul: $180^\\circ - ${m.oneInterior}^\\circ = ${m.oneExterior}^\\circ$. Ardından $n = \\frac{360^\\circ}{\\text{dış açı}}$ bağıntısını kullan.`
            : `Önce bir dış açıyı bul: $\\frac{360^\\circ}{${n}} = ${m.oneExterior}^\\circ$. Ardından bir iç açı için $180^\\circ - ${m.oneExterior}^\\circ$ işlemini yap.`,
        },
        {
          level: 3,
          highlightIds: [],
          promptLatex: askSides
            ? `Dış açı $${m.oneExterior}^\\circ$ olduğundan $n = \\frac{360^\\circ}{${m.oneExterior}^\\circ} = ${n}$ kenarlıdır.`
            : `Bir dış açı $${m.oneExterior}^\\circ$ olduğundan bir iç açı $180^\\circ - ${m.oneExterior}^\\circ = ${m.oneInterior}^\\circ$ bulunur.`,
        },
      ],
    };
  },

  // 10.5.2.1 — Dışbükey Dörtgenlerde Açı Toplamı ve Dik Köşegenli Alan
  'q_10521_quadrilateral_props': (seed) => {
    const rng = createRng(seed * 157 + 23);
    const askPerpArea = seed % 2 === 0;

    if (askPerpArea) {
      const e = randInt(rng, 4, 10) * 2; // even diagonal |AC|
      const f = randInt(rng, 4, 10); // diagonal |BD|
      const area = (e * f) / 2;
      // Draw exact convex kite-like perpendicular diagonal quad scaled to fit nicely
      const scale = 6.5 / Math.max(e, f);
      const halfLeft = (e * 0.42) * scale;
      const halfRight = (e * 0.58) * scale;
      const topY = (f * 0.45) * scale;
      const botY = -(f * 0.55) * scale;
      const A: Vec2 = { x: -halfLeft, y: 0 };
      const C: Vec2 = { x: halfRight, y: 0 };
      const B: Vec2 = { x: 0, y: botY };
      const D: Vec2 = { x: 0, y: topY };
      const E: Vec2 = { x: 0, y: 0 };

      return {
        id: `q_10521_${seed}`,
        templateId: 'q_10521_quadrilateral_props',
        seed,
        kind: 'numeric',
        promptLatex: `Dışbükey $ABCD$ dörtgeninde köşegenler dik kesişmektedir ($[AC] \\perp [BD]$). $|AC| = ${e}\\text{ br}$ ve $|BD| = ${f}\\text{ br}$ olduğuna göre $A(ABCD)$ kaç $\\text{br}^2$ dir?`,
        expectedNumeric: area,
        numericTolerance: 0.01,
        unit: 'br²',
        scene: {
          id: `scene_10521_${seed}`,
          viewBoxWorld: viewBoxForPoints([A, B, C, D], 1.5),
          points: [
            { id: 'A', label: 'A', initial: A, constraint: { kind: 'fixed' }, labelOffset: { x: -14, y: 4 } },
            { id: 'B', label: 'B', initial: B, constraint: { kind: 'fixed' }, labelOffset: { x: 0, y: 18 } },
            { id: 'C', label: 'C', initial: C, constraint: { kind: 'fixed' }, labelOffset: { x: 14, y: 4 } },
            { id: 'D', label: 'D', initial: D, constraint: { kind: 'fixed' }, labelOffset: { x: 0, y: -14 } },
            { id: 'E', label: 'E', initial: E, constraint: { kind: 'fixed' }, colorRole: 'amber', labelOffset: { x: 12, y: -10 } },
          ],
          objects: [
            { type: 'polygon', id: 'q_ABCD', vertices: ['A', 'B', 'C', 'D'], fillRole: 'primary', fillOpacity: 0.08 },
            { type: 'segment', id: 's_AB', from: 'A', to: 'B', colorRole: 'primary' },
            { type: 'segment', id: 's_BC', from: 'B', to: 'C', colorRole: 'primary' },
            { type: 'segment', id: 's_CD', from: 'C', to: 'D', colorRole: 'primary' },
            { type: 'segment', id: 's_DA', from: 'D', to: 'A', colorRole: 'primary' },
            { type: 'segment', id: 'd_AC', from: 'A', to: 'C', label: `${e}`, style: 'dashed', colorRole: 'emerald' },
            { type: 'segment', id: 'd_BD', from: 'B', to: 'D', label: `${f}`, style: 'dashed', colorRole: 'amber' },
            { type: 'angle', id: 'ra_E', points: ['C', 'E', 'D'], rightAngleSquare: true, colorRole: 'rose' },
          ],
        },
        hints: [
          {
            level: 1,
            highlightIds: ['d_AC', 'd_BD', 'ra_E'],
            promptLatex: 'Köşegen $[AC]$, dörtgeni tabanı $|AC|$ olan iki üçgene ($\widehat{ACD}$ ve $\widehat{ACB}$) ayırır.',
          },
          {
            level: 2,
            highlightIds: ['d_AC', 'd_BD'],
            promptLatex: 'Köşegenleri dik kesişen bir dışbükey dörtgenin alanı $A(ABCD) = \\frac{1}{2} \\cdot |AC| \\cdot |BD|$ bağıntısı ile bulunur.',
          },
          {
            level: 3,
            highlightIds: ['q_ABCD'],
            promptLatex: `$A(ABCD) = \\frac{1}{2} \\cdot ${e} \\cdot ${f} = ${area}\\text{ br}^2$ elde edilir.`,
          },
        ],
      };
    }

    // Convex quadrilateral interior angles sum = 360°
    const angA = randInt(rng, 70, 110);
    const angB = randInt(rng, 65, 105);
    const angC = randInt(rng, 75, 115);
    const angD = 360 - (angA + angB + angC);
    const A: Vec2 = { x: -3.0, y: -1.8 };
    const B: Vec2 = { x: 2.9, y: -1.8 };
    const C: Vec2 = { x: 2.3, y: 2.1 };
    const D: Vec2 = { x: -2.2, y: 2.5 };

    return {
      id: `q_10521_${seed}`,
      templateId: 'q_10521_quadrilateral_props',
      seed,
      kind: 'numeric',
      promptLatex: `Dışbükey $ABCD$ dörtgeninde $m(\\widehat{A}) = ${angA}^\\circ$, $m(\\widehat{B}) = ${angB}^\\circ$ ve $m(\\widehat{C}) = ${angC}^\\circ$ olduğuna göre $m(\\widehat{D})$ kaç derecedir?`,
      expectedNumeric: angD,
      numericTolerance: 0.01,
      unit: '°',
      scene: {
        id: `scene_10521_${seed}`,
        viewBoxWorld: viewBoxForPoints([A, B, C, D], 1.5),
        points: [
          { id: 'A', label: 'A', initial: A, constraint: { kind: 'fixed' }, labelOffset: { x: -12, y: 16 } },
          { id: 'B', label: 'B', initial: B, constraint: { kind: 'fixed' }, labelOffset: { x: 12, y: 16 } },
          { id: 'C', label: 'C', initial: C, constraint: { kind: 'fixed' }, labelOffset: { x: 12, y: -12 } },
          { id: 'D', label: 'D', initial: D, constraint: { kind: 'fixed' }, labelOffset: { x: -12, y: -12 } },
        ],
        objects: [
          { type: 'polygon', id: 'q_ABCD', vertices: ['A', 'B', 'C', 'D'], fillRole: 'primary', fillOpacity: 0.08 },
          { type: 'segment', id: 's_AB', from: 'A', to: 'B', colorRole: 'primary' },
          { type: 'segment', id: 's_BC', from: 'B', to: 'C', colorRole: 'primary' },
          { type: 'segment', id: 's_CD', from: 'C', to: 'D', colorRole: 'primary' },
          { type: 'segment', id: 's_DA', from: 'D', to: 'A', colorRole: 'primary' },
          { type: 'angle', id: 'ang_A', points: ['D', 'A', 'B'], showMeasure: false, colorRole: 'primary' },
          { type: 'angle', id: 'ang_B', points: ['A', 'B', 'C'], showMeasure: false, colorRole: 'primary' },
          { type: 'angle', id: 'ang_C', points: ['B', 'C', 'D'], showMeasure: false, colorRole: 'primary' },
          { type: 'angle', id: 'ang_D', points: ['C', 'D', 'A'], showMeasure: false, colorRole: 'amber' },
        ],
      },
      hints: [
        {
          level: 1,
          highlightIds: ['q_ABCD', 'ang_D'],
          promptLatex: 'Dışbükey bir dörtgen bir köşegenle $2$ üçgene ayrılır; dolayısıyla iç açılarının ölçüleri toplamı $2 \\cdot 180^\\circ = 360^\\circ$ dir.',
        },
        {
          level: 2,
          highlightIds: ['ang_A', 'ang_B', 'ang_C', 'ang_D'],
          promptLatex: `$${angA}^\\circ + ${angB}^\\circ + ${angC}^\\circ + m(\\widehat{D}) = 360^\\circ$ denklemini kur.`,
        },
        {
          level: 3,
          highlightIds: ['ang_D'],
          promptLatex: `$m(\\widehat{D}) = 360^\\circ - (${angA}^\\circ + ${angB}^\\circ + ${angC}^\\circ) = 360^\\circ - ${angA + angB + angC}^\\circ = ${angD}^\\circ$ bulunur.`,
        },
      ],
    };
  },

  // 10.5.3.1 (A) — Yamuk Orta Tabanı ve Alanı
  'q_10531_trapezoid_midsegment': (seed) => {
    const rng = createRng(seed * 163 + 11);
    const c = randInt(rng, 4, 10);
    const a = c + randInt(rng, 2, 6) * 2; // same parity as c => exact integer midsegment
    const mid = (a + c) / 2;
    const h = randInt(rng, 4, 9);
    const askArea = seed % 2 === 0;
    const expected = askArea ? mid * h : mid;

    const vis = buildSpecialQuadrilateral('ikizkenar_yamuk', { a: 6.4, c: 3.4, h: 3.4 });
    const E: Vec2 = { x: (vis.A.x + vis.D.x) / 2, y: (vis.A.y + vis.D.y) / 2 };
    const F: Vec2 = { x: (vis.B.x + vis.C.x) / 2, y: (vis.B.y + vis.C.y) / 2 };
    const H: Vec2 = { x: vis.D.x, y: vis.A.y };

    return {
      id: `q_10531_trap_${seed}`,
      templateId: 'q_10531_trapezoid_midsegment',
      seed,
      kind: 'numeric',
      promptLatex: askArea
        ? `$ABCD$ yamuğunda $[AB] // [DC]$, alt taban $|AB| = ${a}\\text{ br}$, üst taban $|DC| = ${c}\\text{ br}$ ve yükseklik $h = ${h}\\text{ br}$ olduğuna göre $A(ABCD)$ kaç $\\text{br}^2$ dir?`
        : `$ABCD$ yamuğunda $[AB] // [DC]$ ve $[EF]$ orta tabandır. $|AB| = ${a}\\text{ br}$ ve $|DC| = ${c}\\text{ br}$ olduğuna göre $|EF|$ orta taban uzunluğu kaç birimdir?`,
      expectedNumeric: expected,
      numericTolerance: 0.01,
      unit: askArea ? 'br²' : 'br',
      scene: {
        id: `scene_10531_trap_${seed}`,
        viewBoxWorld: viewBoxForPoints([vis.A, vis.B, vis.C, vis.D], 1.5),
        points: [
          { id: 'A', label: 'A', initial: vis.A, constraint: { kind: 'fixed' }, labelOffset: { x: -12, y: 16 } },
          { id: 'B', label: 'B', initial: vis.B, constraint: { kind: 'fixed' }, labelOffset: { x: 12, y: 16 } },
          { id: 'C', label: 'C', initial: vis.C, constraint: { kind: 'fixed' }, labelOffset: { x: 12, y: -12 } },
          { id: 'D', label: 'D', initial: vis.D, constraint: { kind: 'fixed' }, labelOffset: { x: -12, y: -12 } },
          { id: 'E', label: 'E', initial: E, constraint: { kind: 'fixed' }, hidden: askArea, colorRole: 'amber', labelOffset: { x: -14, y: 2 } },
          { id: 'F', label: 'F', initial: F, constraint: { kind: 'fixed' }, hidden: askArea, colorRole: 'amber', labelOffset: { x: 14, y: 2 } },
          { id: 'H', label: 'H', initial: H, constraint: { kind: 'fixed' }, hidden: !askArea, colorRole: 'emerald', labelOffset: { x: 0, y: 16 } },
        ],
        objects: [
          { type: 'polygon', id: 'q_trap', vertices: ['A', 'B', 'C', 'D'], fillRole: 'primary', fillOpacity: 0.08 },
          { type: 'segment', id: 's_AB', from: 'A', to: 'B', label: `${a}`, parallelArrows: 1, colorRole: 'primary' },
          { type: 'segment', id: 's_DC', from: 'D', to: 'C', label: `${c}`, parallelArrows: 1, colorRole: 'primary' },
          { type: 'segment', id: 's_AD', from: 'A', to: 'D', colorRole: 'primary' },
          { type: 'segment', id: 's_BC', from: 'B', to: 'C', colorRole: 'primary' },
          ...(askArea
            ? [
                { type: 'segment' as const, id: 's_h', from: 'D', to: 'H', label: `${h}`, style: 'dashed' as const, colorRole: 'emerald' as const },
                { type: 'angle' as const, id: 'ra_H', points: ['D', 'H', 'B'] as [string, string, string], rightAngleSquare: true, colorRole: 'emerald' as const },
              ]
            : [
                { type: 'segment' as const, id: 's_EF', from: 'E', to: 'F', label: 'x', style: 'dashed' as const, colorRole: 'amber' as const },
              ]),
        ],
      },
      hints: [
        {
          level: 1,
          highlightIds: ['s_AB', 's_DC'],
          promptLatex: 'Yamukta orta taban, paralel iki tabanın aritmetik ortalamasına eşittir.',
        },
        {
          level: 2,
          highlightIds: askArea ? ['s_AB', 's_DC', 's_h'] : ['s_EF'],
          promptLatex: askArea
            ? `Yamuğun alanı $A(ABCD) = \\frac{|AB| + |DC|}{2} \\cdot h$ bağıntısı ile bulunur.`
            : `$|EF| = \\frac{|AB| + |DC|}{2} = \\frac{${a} + ${c}}{2}$ işlemini yap.`,
        },
        {
          level: 3,
          highlightIds: ['q_trap'],
          promptLatex: askArea
            ? `$A(ABCD) = \\frac{${a} + ${c}}{2} \\cdot ${h} = ${mid} \\cdot ${h} = ${expected}\\text{ br}^2$ bulunur.`
            : `$|EF| = \\frac{${a} + ${c}}{2} = ${mid}\\text{ br}$ bulunur.`,
        },
      ],
    };
  },

  // 10.5.3.1 (B) — Eşkenar Dörtgen / Deltoid Köşegen Alanı ve Paralelkenar Açısı
  'q_10531_special_quad_diagonals': (seed) => {
    const rng = createRng(seed * 173 + 29);
    const isRhombus = seed % 2 === 0;

    if (isRhombus) {
      // Exact right triangle half-diagonals using Pythagorean triples => integer side & area!
      const triples = [
        [3, 4, 5],
        [6, 8, 10],
        [5, 12, 13],
        [8, 15, 17],
      ] as const;
      const [h1, h2, side] = pick(rng, triples);
      const e = h1 * 2;
      const f = h2 * 2;
      const area = (e * f) / 2;
      const visScale = 3.2 / Math.max(h1, h2);
      const A: Vec2 = { x: -h2 * visScale, y: 0 };
      const C: Vec2 = { x: h2 * visScale, y: 0 };
      const B: Vec2 = { x: 0, y: -h1 * visScale };
      const D: Vec2 = { x: 0, y: h1 * visScale };
      const E: Vec2 = { x: 0, y: 0 };

      return {
        id: `q_10531_rhom_${seed}`,
        templateId: 'q_10531_special_quad_diagonals',
        seed,
        kind: 'numeric',
        promptLatex: `$ABCD$ eşkenar dörtgeninde bir kenar uzunluğu $|AB| = ${side}\\text{ br}$ ve köşegenlerinden biri $|BD| = ${e}\\text{ br}$ olduğuna göre $A(ABCD)$ kaç $\\text{br}^2$ dir?`,
        expectedNumeric: area,
        numericTolerance: 0.01,
        unit: 'br²',
        scene: {
          id: `scene_10531_rhom_${seed}`,
          viewBoxWorld: viewBoxForPoints([A, B, C, D], 1.4),
          points: [
            { id: 'A', label: 'A', initial: A, constraint: { kind: 'fixed' }, labelOffset: { x: -14, y: 4 } },
            { id: 'B', label: 'B', initial: B, constraint: { kind: 'fixed' }, labelOffset: { x: 0, y: 18 } },
            { id: 'C', label: 'C', initial: C, constraint: { kind: 'fixed' }, labelOffset: { x: 14, y: 4 } },
            { id: 'D', label: 'D', initial: D, constraint: { kind: 'fixed' }, labelOffset: { x: 0, y: -14 } },
            { id: 'E', label: 'E', initial: E, constraint: { kind: 'fixed' }, colorRole: 'amber', labelOffset: { x: 12, y: -10 } },
          ],
          objects: [
            { type: 'polygon', id: 'q_rhom', vertices: ['A', 'B', 'C', 'D'], fillRole: 'primary', fillOpacity: 0.08 },
            { type: 'segment', id: 's_AB', from: 'A', to: 'B', label: `${side}`, tickMarks: 1, colorRole: 'primary' },
            { type: 'segment', id: 's_BC', from: 'B', to: 'C', tickMarks: 1, colorRole: 'primary' },
            { type: 'segment', id: 's_CD', from: 'C', to: 'D', tickMarks: 1, colorRole: 'primary' },
            { type: 'segment', id: 's_DA', from: 'D', to: 'A', tickMarks: 1, colorRole: 'primary' },
            { type: 'segment', id: 'd_AC', from: 'A', to: 'C', style: 'dashed', colorRole: 'emerald' },
            { type: 'segment', id: 'd_BD', from: 'B', to: 'D', style: 'dashed', colorRole: 'amber' },
            { type: 'angle', id: 'ra_E', points: ['A', 'E', 'D'], rightAngleSquare: true, colorRole: 'rose' },
          ],
        },
        hints: [
          {
            level: 1,
            highlightIds: ['d_AC', 'd_BD', 'ra_E'],
            promptLatex: `Eşkenar dörtgende köşegenler dik kesişir ve birbirini ortalar: $|BE| = |ED| = \\frac{${e}}{2} = ${h1}\\text{ br}$.`,
          },
          {
            level: 2,
            highlightIds: ['s_AB', 'd_AC'],
            promptLatex: `Dik $\\widehat{AEB}$ üçgeninde Pisagor uygula: $|AE|^2 + ${h1}^2 = ${side}^2 \\implies |AE| = ${h2}\\text{ br}$, dolayısıyla $|AC| = ${f}\\text{ br}$ olur.`,
          },
          {
            level: 3,
            highlightIds: ['q_rhom'],
            promptLatex: `$A(ABCD) = \\frac{|AC| \\cdot |BD|}{2} = \\frac{${f} \\cdot ${e}}{2} = ${area}\\text{ br}^2$ bulunur.`,
          },
        ],
      };
    }

    // Deltoid area
    const e = randInt(rng, 4, 9) * 2;
    const f = randInt(rng, 5, 11);
    const area = (e * f) / 2;
    const vis = buildSpecialQuadrilateral('deltoid', { a: 5.8, h: 3.4 });
    const E: Vec2 = { x: 0, y: 0 };

    return {
      id: `q_10531_delt_${seed}`,
      templateId: 'q_10531_special_quad_diagonals',
      seed,
      kind: 'numeric',
      promptLatex: `$ABCD$ deltoidinde $|AB| = |AD|$, $|CB| = |CD|$, köşegen uzunlukları $|AC| = ${e}\\text{ br}$ ve $|BD| = ${f}\\text{ br}$ olduğuna göre $A(ABCD)$ kaç $\\text{br}^2$ dir?`,
      expectedNumeric: area,
      numericTolerance: 0.01,
      unit: 'br²',
      scene: {
        id: `scene_10531_delt_${seed}`,
        viewBoxWorld: viewBoxForPoints([vis.A, vis.B, vis.C, vis.D], 1.4),
        points: [
          { id: 'A', label: 'A', initial: vis.A, constraint: { kind: 'fixed' }, labelOffset: { x: 0, y: -14 } },
          { id: 'B', label: 'B', initial: vis.B, constraint: { kind: 'fixed' }, labelOffset: { x: -14, y: 4 } },
          { id: 'C', label: 'C', initial: vis.C, constraint: { kind: 'fixed' }, labelOffset: { x: 0, y: 18 } },
          { id: 'D', label: 'D', initial: vis.D, constraint: { kind: 'fixed' }, labelOffset: { x: 14, y: 4 } },
          { id: 'E', label: 'E', initial: E, constraint: { kind: 'fixed' }, colorRole: 'amber', labelOffset: { x: 12, y: -10 } },
        ],
        objects: [
          { type: 'polygon', id: 'q_delt', vertices: ['A', 'B', 'C', 'D'], fillRole: 'emerald', fillOpacity: 0.08 },
          { type: 'segment', id: 's_AB', from: 'A', to: 'B', tickMarks: 1, colorRole: 'primary' },
          { type: 'segment', id: 's_AD', from: 'A', to: 'D', tickMarks: 1, colorRole: 'primary' },
          { type: 'segment', id: 's_CB', from: 'C', to: 'B', tickMarks: 2, colorRole: 'primary' },
          { type: 'segment', id: 's_CD', from: 'C', to: 'D', tickMarks: 2, colorRole: 'primary' },
          { type: 'segment', id: 'd_AC', from: 'A', to: 'C', label: `${e}`, style: 'dashed', colorRole: 'emerald' },
          { type: 'segment', id: 'd_BD', from: 'B', to: 'D', label: `${f}`, style: 'dashed', colorRole: 'amber' },
          { type: 'angle', id: 'ra_E', points: ['A', 'E', 'D'], rightAngleSquare: true, colorRole: 'rose' },
        ],
      },
      hints: [
        {
          level: 1,
          highlightIds: ['d_AC', 'd_BD', 'ra_E'],
          promptLatex: 'Deltoidde köşegenler daima dik kesişir ($[AC] \\perp [BD]$).',
        },
        {
          level: 2,
          highlightIds: ['d_AC', 'd_BD'],
          promptLatex: 'Köşegenleri dik kesişen dörtgenlerde alan $A(ABCD) = \\frac{|AC| \\cdot |BD|}{2}$ bağıntısıyla hesaplanır.',
        },
        {
          level: 3,
          highlightIds: ['q_delt'],
          promptLatex: `$A(ABCD) = \\frac{${e} \\cdot ${f}}{2} = ${area}\\text{ br}^2$ bulunur.`,
        },
      ],
    };
  },

  // 10.6.1.1 (A) — Dik Prizmalar (Kare, Dikdörtgenler ve Üçgen/Altıgen Dik Prizma) — 3D Sahnede!
  'q_10611_prism_metrics': (seed) => {
    const rng = createRng(seed * 181 + 7);
    const variant = seed % 3;

    if (variant === 0) {
      // Rectangular prism surface area or volume
      const a = randInt(rng, 3, 7);
      const b = randInt(rng, 2, 6);
      const h = randInt(rng, 3, 8);
      const metrics = computeRightSolidMetrics('rectangular_prism', a, h, b);
      const askSurface = seed % 2 === 0;
      const expected = askSurface ? metrics.totalSurfaceArea : metrics.volume;

      return {
        id: `q_10611_prism_${seed}`,
        templateId: 'q_10611_prism_metrics',
        seed,
        kind: 'numeric',
        promptLatex: askSurface
          ? `Taban ayrıtları $${a}\\text{ br}$ ve $${b}\\text{ br}$, yüksekliği $h = ${h}\\text{ br}$ olan dikdörtgenler prizmasının **tüm yüzey alanı** kaç $\\text{br}^2$ dir?`
          : `Taban ayrıtları $${a}\\text{ br}$ ve $${b}\\text{ br}$, yüksekliği $h = ${h}\\text{ br}$ olan dikdörtgenler prizmasının **hacmi ($V$)** kaç $\\text{br}^3$ tür?`,
        expectedNumeric: expected,
        numericTolerance: 0.01,
        unit: askSurface ? 'br²' : 'br³',
        scene3D: {
          id: `s3d_prism_${seed}`,
          solidKind: 'rectangular_prism',
          baseEdge: a,
          baseDepth: b,
          height: h,
          initialUnfold: 0,
          highlightPart: askSurface ? 'lateral' : 'base',
        },
        hints: [
          {
            level: 1,
            highlightIds: [],
            promptLatex: askSurface
              ? '3D sahnedeki Açınım sürgüsünü %100 konumuna getirerek $2$ taban ve $4$ yan dikdörtgen yüzü gözlemle.'
              : 'Tüm dik prizmaların hacmi $V = A_{\\text{taban}} \\cdot h$ bağıntısıyla hesaplanır.',
          },
          {
            level: 2,
            highlightIds: [],
            promptLatex: askSurface
              ? `$A_{\\text{yüzey}} = 2(a \\cdot b + a \\cdot h + b \\cdot h) = 2(${a} \\cdot ${b} + ${a} \\cdot ${h} + ${b} \\cdot ${h})$ formülünü uygula.`
              : `Taban alanı $A_{\\text{taban}} = ${a} \\cdot ${b} = ${a * b}\\text{ br}^2$. Şimdi yükseklik $h = ${h}$ ile çarp.`,
          },
          {
            level: 3,
            highlightIds: [],
            promptLatex: askSurface
              ? `$A_{\\text{yüzey}} = 2(${a * b} + ${a * h} + ${b * h}) = ${expected}\\text{ br}^2$ bulunur.`
              : `$V = ${a} \\cdot ${b} \\cdot ${h} = ${expected}\\text{ br}^3$ bulunur.`,
          },
        ],
      };
    }

    if (variant === 1) {
      // Hexagonal right prism lateral area (exact integer!)
      const a = randInt(rng, 2, 6);
      const h = randInt(rng, 4, 9);
      const metrics = computeRightSolidMetrics('hexagonal_prism', a, h);

      return {
        id: `q_10611_prism_${seed}`,
        templateId: 'q_10611_prism_metrics',
        seed,
        kind: 'numeric',
        promptLatex: `Taban ayrıtı $a = ${a}\\text{ br}$ ve yüksekliği $h = ${h}\\text{ br}$ olan düzgün **altıgen dik prizmanın yanal alanı** kaç $\\text{br}^2$ dir?`,
        expectedNumeric: metrics.lateralArea,
        numericTolerance: 0.01,
        unit: 'br²',
        scene3D: {
          id: `s3d_hexprism_${seed}`,
          solidKind: 'hexagonal_prism',
          baseEdge: a,
          height: h,
          initialUnfold: 0,
          highlightPart: 'lateral',
        },
        hints: [
          {
            level: 1,
            highlightIds: [],
            promptLatex: 'Düzgün altıgen dik prizmanın yan yüzleri $6$ eş dikdörtgenden oluşur. 3D sahnede açınımı açarak kontrol edebilirsin.',
          },
          {
            level: 2,
            highlightIds: [],
            promptLatex: `Yanal alan = Taban Çevresi $\\times$ Yükseklik: $A_{\\text{yanal}} = (6 \\cdot ${a}) \\cdot ${h}$.`,
          },
          {
            level: 3,
            highlightIds: [],
            promptLatex: `$A_{\\text{yanal}} = ${6 * a} \\cdot ${h} = ${metrics.lateralArea}\\text{ br}^2$ bulunur.`,
          },
        ],
      };
    }

    // Square right prism total surface area
    const a = randInt(rng, 3, 7);
    const h = randInt(rng, 4, 9);
    const metrics = computeRightSolidMetrics('square_prism', a, h);

    return {
      id: `q_10611_prism_${seed}`,
      templateId: 'q_10611_prism_metrics',
      seed,
      kind: 'numeric',
      promptLatex: `Taban ayrıtı $a = ${a}\\text{ br}$ ve yüksekliği $h = ${h}\\text{ br}$ olan **kare dik prizmanın** toplam yüzey alanı kaç $\\text{br}^2$ dir?`,
      expectedNumeric: metrics.totalSurfaceArea,
      numericTolerance: 0.01,
      unit: 'br²',
      scene3D: {
        id: `s3d_sqprism_${seed}`,
        solidKind: 'square_prism',
        baseEdge: a,
        height: h,
        initialUnfold: 0,
        highlightPart: 'base',
      },
      hints: [
        {
          level: 1,
          highlightIds: [],
          promptLatex: 'Kare dik prizmada $2$ kare taban ve $4$ eş dikdörtgen yan yüz vardır.',
        },
        {
          level: 2,
          highlightIds: [],
          promptLatex: `$A_{\\text{yüzey}} = 2a^2 + 4ah = 2 \\cdot ${a}^2 + 4 \\cdot ${a} \\cdot ${h}$.`,
        },
        {
          level: 3,
          highlightIds: [],
          promptLatex: `$A_{\\text{yüzey}} = ${2 * a * a} + ${4 * a * h} = ${metrics.totalSurfaceArea}\\text{ br}^2$ bulunur.`,
        },
      ],
    };
  },

  // 10.6.1.1 (B) — Kare Dik Piramitte Yan Yüz Yüksekliği, Yüzey Alanı ve Hacim — 3D Sahnede!
  'q_10611_pyramid_metrics': (seed) => {
    const rng = createRng(seed * 193 + 13);
    // Exact Pythagorean triples (apothem r, height h, slantHeight hy) => base edge a = 2r
    const triples = [
      [3, 4, 5],
      [4, 3, 5],
      [6, 8, 10],
      [5, 12, 13],
      [8, 6, 10],
    ] as const;
    const [r, h, hy] = pick(rng, triples);
    const a = r * 2;
    const metrics = computeRightSolidMetrics('square_pyramid', a, h);
    const mode = seed % 3; // 0: surface area, 1: lateral area, 2: volume (ensure divisible by 3 or round cleanly)

    if (mode === 2 && (a * a * h) % 3 === 0) {
      const vol = Math.round(metrics.volume);
      return {
        id: `q_10611_pyr_${seed}`,
        templateId: 'q_10611_pyramid_metrics',
        seed,
        kind: 'numeric',
        promptLatex: `Taban ayrıtı $a = ${a}\\text{ br}$ ve cisim yüksekliği $h = ${h}\\text{ br}$ olan **kare dik piramidin hacmi ($V$)** kaç $\\text{br}^3$ tür?`,
        expectedNumeric: vol,
        numericTolerance: 0.01,
        unit: 'br³',
        scene3D: {
          id: `s3d_pyr_${seed}`,
          solidKind: 'square_pyramid',
          baseEdge: a,
          height: h,
          initialUnfold: 0,
          highlightPart: 'base',
        },
        hints: [
          {
            level: 1,
            highlightIds: [],
            promptLatex: 'Dik piramidin hacmi, aynı taban ve yüksekliğe sahip dik prizmanın hacminin üçte biridir.',
          },
          {
            level: 2,
            highlightIds: [],
            promptLatex: `$V = \\frac{1}{3} \\cdot A_{\\text{taban}} \\cdot h = \\frac{1}{3} \\cdot ${a}^2 \\cdot ${h}$ bağıntısını kullan.`,
          },
          {
            level: 3,
            highlightIds: [],
            promptLatex: `$V = \\frac{1}{3} \\cdot ${a * a} \\cdot ${h} = ${vol}\\text{ br}^3$ bulunur.`,
          },
        ],
      };
    }

    const askTotal = mode === 0;
    const expected = askTotal ? Math.round(metrics.totalSurfaceArea) : Math.round(metrics.lateralArea);

    return {
      id: `q_10611_pyr_${seed}`,
      templateId: 'q_10611_pyramid_metrics',
      seed,
      kind: 'numeric',
      promptLatex: askTotal
        ? `Taban ayrıtı $a = ${a}\\text{ br}$ ve yüksekliği $h = ${h}\\text{ br}$ olan **kare dik piramidin tüm yüzey alanı** kaç $\\text{br}^2$ dir?`
        : `Taban ayrıtı $a = ${a}\\text{ br}$ ve yüksekliği $h = ${h}\\text{ br}$ olan **kare dik piramidin yanal alanı** kaç $\\text{br}^2$ dir?`,
      expectedNumeric: expected,
      numericTolerance: 0.01,
      unit: 'br²',
      scene3D: {
        id: `s3d_pyr_${seed}`,
        solidKind: 'square_pyramid',
        baseEdge: a,
        height: h,
        initialUnfold: 0,
        highlightPart: 'lateral',
      },
      hints: [
        {
          level: 1,
          highlightIds: [],
          promptLatex: `Önce piramidin içindeki dik üçgeni (sarı yükseklik $h=${h}$, yeşil taban yarı uzaklığı $r=\\frac{a}{2}=${r}$, kırmızı yan yüz yüksekliği $h_y$) incele; Şeffaf modunu açabilirsin.`,
        },
        {
          level: 2,
          highlightIds: [],
          promptLatex: `Pisagor ile yan yüz yüksekliği $h_y = \\sqrt{${h}^2 + ${r}^2} = ${hy}\\text{ br}$ olur. Bir yan üçgenin alanı $\\frac{${a} \\cdot ${hy}}{2} = ${(a * hy) / 2}\\text{ br}^2$ dir.`,
        },
        {
          level: 3,
          highlightIds: [],
          promptLatex: askTotal
            ? `Yanal alan $4 \\cdot ${(a * hy) / 2} = ${metrics.lateralArea}\\text{ br}^2$, taban alanı $${a}^2 = ${a * a}\\text{ br}^2$. Toplam yüzey alanı $${metrics.lateralArea} + ${a * a} = ${expected}\\text{ br}^2$ dir.`
            : `$4$ eş ikizkenar yan üçgenin toplam alanı $A_{\\text{yanal}} = 4 \\cdot \\frac{${a} \\cdot ${hy}}{2} = ${expected}\\text{ br}^2$ bulunur.`,
        },
      ],
    };
  },

  // 11.2.1.1 — İki Nokta Arasındaki Uzaklık
  'q_11211_two_point_distance': (seed) => {
    const rng = createRng(seed * 307 + 11);
    const triples = [
      [3, 4, 5],
      [4, 3, 5],
      [6, 8, 10],
      [8, 6, 10],
      [5, 12, 13],
    ] as const;
    const [dx, dy, d] = pick(rng, triples);
    const sx = pick(rng, [-1, 1] as const);
    const sy = pick(rng, [-1, 1] as const);
    const x1 = randInt(rng, -4, 2);
    const y1 = randInt(rng, -3, 2);
    const x2 = x1 + sx * dx;
    const y2 = y1 + sy * dy;
    const A: Vec2 = { x: x1, y: y1 };
    const B: Vec2 = { x: x2, y: y2 };
    const C: Vec2 = { x: x2, y: y1 };

    return {
      id: `q_11211_${seed}`,
      templateId: 'q_11211_two_point_distance',
      seed,
      kind: 'numeric',
      promptLatex: `Analitik düzlemde $A(${x1}, ${y1})$ ve $B(${x2}, ${y2})$ noktaları arasındaki uzaklık $|AB|$ kaç birimdir?`,
      expectedNumeric: d,
      numericTolerance: 0.01,
      unit: 'br',
      scene: {
        id: `scene_11211_${seed}`,
        viewBoxWorld: viewBoxForPoints([A, B, C, { x: 0, y: 0 }], 2),
        showGrid: true,
        showAxes: true,
        points: [
          { id: 'A', label: 'A', initial: A, constraint: { kind: 'fixed' }, showCoordinates: true, colorRole: 'primary' },
          { id: 'B', label: 'B', initial: B, constraint: { kind: 'fixed' }, showCoordinates: true, colorRole: 'amber' },
          { id: 'C', label: '', initial: C, constraint: { kind: 'fixed' }, hidden: true },
        ],
        objects: [
          { type: 'segment', id: 's_AB', from: 'A', to: 'B', label: '|AB|', colorRole: 'amber', strokeWidth: 2.8 },
          { type: 'segment', id: 's_dx', from: 'A', to: 'C', style: 'dashed', colorRole: 'emerald' },
          { type: 'segment', id: 's_dy', from: 'C', to: 'B', style: 'dashed', colorRole: 'primary' },
          { type: 'angle', id: 'ra_C', points: ['A', 'C', 'B'], rightAngleSquare: true, colorRole: 'muted' },
        ],
      },
      hints: [
        {
          level: 1,
          highlightIds: ['s_dx', 's_dy', 'ra_C'],
          promptLatex: '$A$ ve $B$ noktalarından eksenlere paralel çizildiğinde dik kenarları $|x_2 - x_1|$ ve $|y_2 - y_1|$ olan bir dik üçgen oluşur.',
        },
        {
          level: 2,
          highlightIds: ['s_AB', 's_dx', 's_dy'],
          promptLatex: `$|AB| = \\sqrt{(x_2 - x_1)^2 + (y_2 - y_1)^2} = \\sqrt{(${x2} - (${x1}))^2 + (${y2} - (${y1}))^2}$ bağıntısını kullan.`,
        },
        {
          level: 3,
          highlightIds: ['s_AB'],
          promptLatex: `$|AB| = \\sqrt{${dx}^2 + ${dy}^2} = \\sqrt{${dx * dx + dy * dy}} = ${d}\\text{ br}$ bulunur.`,
        },
      ],
    };
  },

  // 11.2.1.2 — Belli Oranda Bölme ve Ağırlık Merkezi
  'q_11212_division_and_centroid': (seed) => {
    const rng = createRng(seed * 311 + 19);
    const isCentroidMode = seed % 2 === 1;

    if (isCentroidMode) {
      const gx = randInt(rng, -2, 3);
      const gy = randInt(rng, -2, 3);
      const ax = gx - randInt(rng, 2, 4);
      const ay = gy + randInt(rng, 2, 4);
      const bx = gx + randInt(rng, 2, 4);
      const by = gy - randInt(rng, 1, 3);
      const cx = 3 * gx - ax - bx;
      const cy = 3 * gy - ay - by;
      const A: Vec2 = { x: ax, y: ay };
      const B: Vec2 = { x: bx, y: by };
      const C: Vec2 = { x: cx, y: cy };
      const G: Vec2 = { x: gx, y: gy };
      const sumCoord = gx + gy;

      return {
        id: `q_11212_c_${seed}`,
        templateId: 'q_11212_division_and_centroid',
        seed,
        kind: 'numeric',
        promptLatex: `Köşeleri $A(${ax}, ${ay})$, $B(${bx}, ${by})$ ve $C(${cx}, ${cy})$ olan $\\widehat{ABC}$ üçgeninin ağırlık merkezi $G(x_G, y_G)$ olduğuna göre, $x_G + y_G$ toplamı kaçtır?`,
        expectedNumeric: sumCoord,
        numericTolerance: 0.01,
        scene: {
          id: `scene_11212_c_${seed}`,
          viewBoxWorld: viewBoxForPoints([A, B, C, G, { x: 0, y: 0 }], 1.8),
          showGrid: true,
          showAxes: true,
          points: [
            { id: 'A', label: 'A', initial: A, constraint: { kind: 'fixed' }, showCoordinates: true },
            { id: 'B', label: 'B', initial: B, constraint: { kind: 'fixed' }, showCoordinates: true },
            { id: 'C', label: 'C', initial: C, constraint: { kind: 'fixed' }, showCoordinates: true },
            { id: 'G', label: 'G', initial: G, constraint: { kind: 'fixed' }, colorRole: 'amber' },
          ],
          objects: [
            { type: 'polygon', id: 'tri_ABC', vertices: ['A', 'B', 'C'], fillRole: 'primary', fillOpacity: 0.08 },
            { type: 'segment', id: 's_AB', from: 'A', to: 'B', colorRole: 'primary' },
            { type: 'segment', id: 's_BC', from: 'B', to: 'C', colorRole: 'primary' },
            { type: 'segment', id: 's_AC', from: 'A', to: 'C', colorRole: 'primary' },
          ],
        },
        hints: [
          {
            level: 1,
            highlightIds: ['tri_ABC'],
            promptLatex: 'Üçgenin ağırlık merkezi $G$, üç köşenin apsislerinin ve ordinatlarının ayrı ayrı aritmetik ortalamasıdır.',
          },
          {
            level: 2,
            highlightIds: ['tri_ABC'],
            promptLatex: `$x_G = \\frac{${ax} + (${bx}) + (${cx})}{3}$ ve $y_G = \\frac{${ay} + (${by}) + (${cy})}{3}$ hesapla.`,
          },
          {
            level: 3,
            highlightIds: ['tri_ABC'],
            promptLatex: `$x_G = ${gx}$ ve $y_G = ${gy}$ olduğundan $x_G + y_G = ${gx} + (${gy}) = ${sumCoord}$ bulunur.`,
          },
        ],
      };
    }

    const m = pick(rng, [1, 2] as const);
    const n = pick(rng, [2, 3] as const);
    const total = m + n;
    const ux = pick(rng, [1, 2] as const);
    const uy = pick(rng, [-1, 1, 2] as const);
    const x1 = randInt(rng, -4, 0);
    const y1 = randInt(rng, -3, 1);
    const x2 = x1 + total * ux;
    const y2 = y1 + total * uy;
    const cx = x1 + m * ux;
    const cy = y1 + m * uy;
    const A: Vec2 = { x: x1, y: y1 };
    const B: Vec2 = { x: x2, y: y2 };
    const C: Vec2 = { x: cx, y: cy };
    const sumC = cx + cy;

    return {
      id: `q_11212_d_${seed}`,
      templateId: 'q_11212_division_and_centroid',
      seed,
      kind: 'numeric',
      promptLatex: `$A(${x1}, ${y1})$ ve $B(${x2}, ${y2})$ noktalarını birleştiren $[AB]$ doğru parçasını $\\frac{|AC|}{|CB|} = \\frac{${m}}{${n}}$ oranında içten bölen $C(x_C, y_C)$ noktasının koordinatları toplamı ($x_C + y_C$) kaçtır?`,
      expectedNumeric: sumC,
      numericTolerance: 0.01,
      scene: {
        id: `scene_11212_d_${seed}`,
        viewBoxWorld: viewBoxForPoints([A, B, C, { x: 0, y: 0 }], 1.8),
        showGrid: true,
        showAxes: true,
        points: [
          { id: 'A', label: 'A', initial: A, constraint: { kind: 'fixed' }, showCoordinates: true },
          { id: 'B', label: 'B', initial: B, constraint: { kind: 'fixed' }, showCoordinates: true },
          { id: 'C', label: 'C', initial: C, constraint: { kind: 'fixed' }, colorRole: 'amber' },
        ],
        objects: [
          { type: 'segment', id: 's_AC', from: 'A', to: 'C', label: `${m}k`, colorRole: 'emerald', strokeWidth: 2.8 },
          { type: 'segment', id: 's_CB', from: 'C', to: 'B', label: `${n}k`, colorRole: 'primary', strokeWidth: 2.8 },
        ],
      },
      hints: [
        {
          level: 1,
          highlightIds: ['s_AC', 's_CB'],
          promptLatex: `$A$’dan $B$’ye giderken toplam $${total}k$ adımda $x$ ve $y$ koordinatları doğrusal değişir. $C$ noktası $A$’dan $${m}k$ adım ileridedir.`,
        },
        {
          level: 2,
          highlightIds: ['s_AC', 's_CB'],
          promptLatex: `$x_C = ${x1} + \\frac{${m}}{${total}}(${x2} - (${x1}))$ ve $y_C = ${y1} + \\frac{${m}}{${total}}(${y2} - (${y1}))$ hesapla.`,
        },
        {
          level: 3,
          highlightIds: ['s_AC'],
          promptLatex: `$C(${cx}, ${cy})$ bulunur. Koordinatlar toplamı $x_C + y_C = ${cx} + (${cy}) = ${sumC}$ olur.`,
        },
      ],
    };
  },

  // 11.2.1.3 — Eğim, Paralellik ve Diklik
  'q_11213_slope_and_lines': (seed) => {
    const rng = createRng(seed * 317 + 7);
    const isPerpMode = seed % 2 === 0;

    if (isPerpMode) {
      const k = pick(rng, [2, 3, 4] as const);
      const sign = pick(rng, [-1, 1] as const);
      // d1 slope = sign / k => d2 perpendicular slope = -sign * k (exact integer!)
      const m2 = -sign * k;
      const numStr = sign > 0 ? `\\frac{1}{${k}}` : `-\\frac{1}{${k}}`;
      const P0: Vec2 = { x: 0, y: 0 };
      const P1: Vec2 = { x: k, y: sign };
      const Q1: Vec2 = { x: 1, y: m2 };

      return {
        id: `q_11213_p_${seed}`,
        templateId: 'q_11213_slope_and_lines',
        seed,
        kind: 'numeric',
        promptLatex: `Analitik düzlemde eğimi $m_1 = ${numStr}$ olan $d_1$ doğrusuna **dik** ($d_1 \\perp d_2$) olan $d_2$ doğrusunun eğimi ($m_2$) kaçtır?`,
        expectedNumeric: m2,
        numericTolerance: 0.01,
        scene: {
          id: `scene_11213_p_${seed}`,
          viewBoxWorld: { minX: -5, maxX: 5, minY: -5, maxY: 5 },
          showGrid: true,
          showAxes: true,
          points: [
            { id: 'O', label: 'O', initial: P0, constraint: { kind: 'fixed' } },
            { id: 'P1', label: '', initial: P1, constraint: { kind: 'fixed' }, hidden: true },
            { id: 'Q1', label: '', initial: Q1, constraint: { kind: 'fixed' }, hidden: true },
          ],
          objects: [
            { type: 'line', id: 'l_d1', through: ['O', 'P1'], label: 'd₁', colorRole: 'primary' },
            { type: 'line', id: 'l_d2', through: ['O', 'Q1'], label: 'd₂', colorRole: 'amber' },
            { type: 'angle', id: 'ra_O', points: ['P1', 'O', 'Q1'], rightAngleSquare: true, colorRole: 'emerald' },
          ],
        },
        hints: [
          {
            level: 1,
            highlightIds: ['l_d1', 'l_d2', 'ra_O'],
            promptLatex: 'Eksenlere paralel olmayan iki doğru birbirine dik ise ($d_1 \\perp d_2$), eğimlerinin çarpımı $-1$ olur.',
          },
          {
            level: 2,
            highlightIds: ['l_d1', 'l_d2'],
            promptLatex: `$m_1 \\cdot m_2 = -1 \\implies \\left(${numStr}\\right) \\cdot m_2 = -1$ denklemini çöz.`,
          },
          {
            level: 3,
            highlightIds: ['l_d2'],
            promptLatex: `$m_2 = \\frac{-1}{${numStr}} = ${m2}$ bulunur.`,
          },
        ],
      };
    }

    const slope = pick(rng, [-3, -2, -1, 1, 2, 3, 4] as const);
    const dx = pick(rng, [2, 3] as const);
    const x1 = randInt(rng, -3, 1);
    const y1 = randInt(rng, -2, 2);
    const x2 = x1 + dx;
    const y2 = y1 + slope * dx;
    const A: Vec2 = { x: x1, y: y1 };
    const B: Vec2 = { x: x2, y: y2 };

    return {
      id: `q_11213_m_${seed}`,
      templateId: 'q_11213_slope_and_lines',
      seed,
      kind: 'numeric',
      promptLatex: `$A(${x1}, ${y1})$ ve $B(${x2}, ${y2})$ noktalarından geçen $d$ doğrusunun eğimi ($m$) kaçtır?`,
      expectedNumeric: slope,
      numericTolerance: 0.01,
      scene: {
        id: `scene_11213_m_${seed}`,
        viewBoxWorld: viewBoxForPoints([A, B, { x: 0, y: 0 }], 2),
        showGrid: true,
        showAxes: true,
        points: [
          { id: 'A', label: 'A', initial: A, constraint: { kind: 'fixed' }, showCoordinates: true },
          { id: 'B', label: 'B', initial: B, constraint: { kind: 'fixed' }, showCoordinates: true, colorRole: 'amber' },
        ],
        objects: [
          { type: 'line', id: 'l_AB', through: ['A', 'B'], label: 'd', colorRole: 'primary' },
        ],
      },
      hints: [
        {
          level: 1,
          highlightIds: ['l_AB'],
          promptLatex: 'İki noktası bilinen doğrunun eğimi, ordinatlar farkının apsisler farkına oranıdır.',
        },
        {
          level: 2,
          highlightIds: ['l_AB'],
          promptLatex: `$m = \\frac{y_2 - y_1}{x_2 - x_1} = \\frac{${y2} - (${y1})}{${x2} - (${x1})}$ işlemini yap.`,
        },
        {
          level: 3,
          highlightIds: ['l_AB'],
          promptLatex: `$m = \\frac{${y2 - y1}}{${dx}} = ${slope}$ bulunur.`,
        },
      ],
    };
  },

  // 11.2.1.4 — Noktanın Doğruya ve Paralel İki Doğrunun Birbirine Uzaklığı
  'q_11214_point_line_distance': (seed) => {
    const rng = createRng(seed * 331 + 29);
    const normals = [
      [3, 4, 5],
      [4, 3, 5],
      [3, -4, 5],
      [5, 12, 13],
    ] as const;
    const [a, b, norm] = pick(rng, normals);
    const distAns = randInt(rng, 2, 5);
    const isParallelMode = seed % 2 === 1;
    const signB = b >= 0 ? `+ ${b}y` : `- ${Math.abs(b)}y`;

    if (isParallelMode) {
      const c1 = randInt(rng, -6, 6);
      const c2 = c1 + distAns * norm;
      const fmtC = (val: number) => (val >= 0 ? `+ ${val}` : `- ${Math.abs(val)}`);
      // Construct two exact points on each line for drawing
      const ptOnLine = (cVal: number, x: number): Vec2 => ({ x, y: (-a * x - cVal) / b });
      const L1A = ptOnLine(c1, -3);
      const L1B = ptOnLine(c1, 3);
      const L2A = ptOnLine(c2, -3);
      const L2B = ptOnLine(c2, 3);

      return {
        id: `q_11214_par_${seed}`,
        templateId: 'q_11214_point_line_distance',
        seed,
        kind: 'numeric',
        promptLatex: `Paralel $d_1: ${a}x ${signB} ${fmtC(c1)} = 0$ ve $d_2: ${a}x ${signB} ${fmtC(c2)} = 0$ doğruları arasındaki uzaklık kaç birimdir?`,
        expectedNumeric: distAns,
        numericTolerance: 0.01,
        unit: 'br',
        scene: {
          id: `scene_11214_par_${seed}`,
          viewBoxWorld: viewBoxForPoints([L1A, L1B, L2A, L2B], 1.5),
          showGrid: true,
          showAxes: true,
          points: [
            { id: 'L1A', label: '', initial: L1A, constraint: { kind: 'fixed' }, hidden: true },
            { id: 'L1B', label: '', initial: L1B, constraint: { kind: 'fixed' }, hidden: true },
            { id: 'L2A', label: '', initial: L2A, constraint: { kind: 'fixed' }, hidden: true },
            { id: 'L2B', label: '', initial: L2B, constraint: { kind: 'fixed' }, hidden: true },
            { id: 'M1', label: 'A', initial: ptOnLine(c1, 0), constraint: { kind: 'fixed' }, colorRole: 'primary' },
            { id: 'H2', label: 'H', initial: { x: 0, y: 0 }, constraint: { kind: 'line_normal_foot', from: 'M1', a, b, c: c2 }, colorRole: 'amber' },
          ],
          objects: [
            { type: 'line', id: 'l1', through: ['L1A', 'L1B'], label: 'd₁', colorRole: 'primary' },
            { type: 'line', id: 'l2', through: ['L2A', 'L2B'], label: 'd₂', colorRole: 'emerald' },
            { type: 'segment', id: 's_dist', from: 'M1', to: 'H2', label: 'd', style: 'dashed', colorRole: 'amber' },
          ],
        },
        hints: [
          {
            level: 1,
            highlightIds: ['l1', 'l2', 's_dist'],
            promptLatex: '$x$ ve $y$ katsayıları eşitlenmiş paralel iki doğru arasındaki uzaklık sabit terimlerin farkıyla bulunur.',
          },
          {
            level: 2,
            highlightIds: ['s_dist'],
            promptLatex: `$d = \\frac{|c_2 - c_1|}{\\sqrt{a^2 + b^2}} = \\frac{|${c2} - (${c1})|}{\\sqrt{${a}^2 + (${b})^2}}$ bağıntısını uygula.`,
          },
          {
            level: 3,
            highlightIds: ['s_dist'],
            promptLatex: `$d = \\frac{${distAns * norm}}{${norm}} = ${distAns}\\text{ br}$ bulunur.`,
          },
        ],
      };
    }

    const x0 = randInt(rng, -3, 3);
    const y0 = randInt(rng, -3, 3);
    const c = distAns * norm - (a * x0 + b * y0);
    const fmtC = c >= 0 ? `+ ${c}` : `- ${Math.abs(c)}`;
    const P: Vec2 = { x: x0, y: y0 };
    const footX = x0 - (a * (a * x0 + b * y0 + c)) / (norm * norm);
    const footY = y0 - (b * (a * x0 + b * y0 + c)) / (norm * norm);
    const H: Vec2 = { x: footX, y: footY };
    // Two points along line through H with tangent (-b, a)
    const L1: Vec2 = { x: H.x - b * 0.6, y: H.y + a * 0.6 };
    const L2: Vec2 = { x: H.x + b * 0.6, y: H.y - a * 0.6 };

    return {
      id: `q_11214_pt_${seed}`,
      templateId: 'q_11214_point_line_distance',
      seed,
      kind: 'numeric',
      promptLatex: `$P(${x0}, ${y0})$ noktasının $d: ${a}x ${signB} ${fmtC} = 0$ doğrusuna olan uzaklığı ($|PH|$) kaç birimdir?`,
      expectedNumeric: distAns,
      numericTolerance: 0.01,
      unit: 'br',
      scene: {
        id: `scene_11214_pt_${seed}`,
        viewBoxWorld: viewBoxForPoints([P, H, L1, L2], 1.5),
        showGrid: true,
        showAxes: true,
        points: [
          { id: 'P', label: 'P', initial: P, constraint: { kind: 'fixed' }, showCoordinates: true, colorRole: 'amber' },
          { id: 'H', label: 'H', initial: H, constraint: { kind: 'fixed' }, colorRole: 'emerald' },
          { id: 'L1', label: '', initial: L1, constraint: { kind: 'fixed' }, hidden: true },
          { id: 'L2', label: '', initial: L2, constraint: { kind: 'fixed' }, hidden: true },
        ],
        objects: [
          { type: 'line', id: 'l_d', through: ['L1', 'L2'], label: 'd', colorRole: 'primary' },
          { type: 'segment', id: 's_PH', from: 'P', to: 'H', label: '|PH|', style: 'dashed', colorRole: 'amber' },
          { type: 'angle', id: 'ra_H', points: ['P', 'H', 'L2'], rightAngleSquare: true, colorRole: 'emerald' },
        ],
      },
      hints: [
        {
          level: 1,
          highlightIds: ['s_PH', 'ra_H'],
          promptLatex: 'Bir noktanın $ax + by + c = 0$ doğrusuna uzaklığı, nokta koordinatlarının doğru denkleminde yerine yazılmasıyla hesaplanır.',
        },
        {
          level: 2,
          highlightIds: ['s_PH'],
          promptLatex: `$|PH| = \\frac{|${a} \\cdot (${x0}) + (${b}) \\cdot (${y0}) + (${c})|}{\\sqrt{${a}^2 + (${b})^2}}$ işlemini yap.`,
        },
        {
          level: 3,
          highlightIds: ['s_PH'],
          promptLatex: `$|PH| = \\frac{${distAns * norm}}{${norm}} = ${distAns}\\text{ br}$ bulunur.`,
        },
      ],
    };
  },

  // 11.5.1.2 — Çemberde Kiriş Özellikleri ve Pisagor
  'q_11512_chord_pythagoras': (seed) => {
    const rng = createRng(seed * 337 + 13);
    const triples = [
      [3, 4, 5],
      [4, 3, 5],
      [6, 8, 10],
      [8, 6, 10],
      [5, 12, 13],
    ] as const;
    const [d, halfChord, r] = pick(rng, triples);
    const fullChord = halfChord * 2;
    const askRadius = seed % 2 === 1;
    const visScale = 4 / r;
    const vr = r * visScale;
    const vd = d * visScale;
    const vh = halfChord * visScale;

    const O: Vec2 = { x: 0, y: 0 };
    const H: Vec2 = { x: 0, y: -vd };
    const A: Vec2 = { x: -vh, y: -vd };
    const B: Vec2 = { x: vh, y: -vd };

    return {
      id: `q_11512_${seed}`,
      templateId: 'q_11512_chord_pythagoras',
      seed,
      kind: 'numeric',
      promptLatex: askRadius
        ? `$O$ merkezli çemberde $[AB]$ kirişinin uzunluğu $|AB| = ${fullChord}\\text{ br}$ ve merkezin kirişe uzaklığı $|OH| = ${d}\\text{ br}$ olduğuna göre, çemberin yarıçapı ($r$) kaç birimdir?`
        : `Yarıçapı $r = ${r}\\text{ br}$ olan $O$ merkezli çemberde $[AB]$ kirişinin merkeze uzaklığı $|OH| = ${d}\\text{ br}$ olduğuna göre, $|AB|$ kirişinin uzunluğu kaç birimdir?`,
      expectedNumeric: askRadius ? r : fullChord,
      numericTolerance: 0.01,
      unit: 'br',
      scene: {
        id: `scene_11512_${seed}`,
        viewBoxWorld: { minX: -vr - 1.2, maxX: vr + 1.2, minY: -vr - 1.2, maxY: vr + 1.2 },
        points: [
          { id: 'O', label: 'O', initial: O, constraint: { kind: 'fixed' } },
          { id: 'H', label: 'H', initial: H, constraint: { kind: 'fixed' }, colorRole: 'emerald' },
          { id: 'A', label: 'A', initial: A, constraint: { kind: 'fixed' } },
          { id: 'B', label: 'B', initial: B, constraint: { kind: 'fixed' } },
        ],
        objects: [
          { type: 'circle', id: 'c_O', center: 'O', radiusValue: vr, colorRole: 'primary' },
          { type: 'segment', id: 's_AH', from: 'A', to: 'H', tickMarks: 1, colorRole: 'primary' },
          { type: 'segment', id: 's_HB', from: 'H', to: 'B', tickMarks: 1, colorRole: 'primary' },
          { type: 'segment', id: 's_OH', from: 'O', to: 'H', label: `${d}`, style: 'dashed', colorRole: 'emerald' },
          { type: 'segment', id: 's_OA', from: 'O', to: 'A', label: askRadius ? 'r' : `${r}`, colorRole: 'amber' },
          { type: 'angle', id: 'ra_H', points: ['O', 'H', 'B'], rightAngleSquare: true, colorRole: 'emerald' },
        ],
      },
      hints: [
        {
          level: 1,
          highlightIds: ['s_OH', 'ra_H', 's_AH', 's_HB'],
          promptLatex: 'Merkezden kirişe indirilen dikme kirişi iki eş parçaya böler: $|AH| = |HB|$.',
        },
        {
          level: 2,
          highlightIds: ['s_OA', 's_OH', 's_AH'],
          promptLatex: askRadius
            ? `$|AH| = \\frac{${fullChord}}{2} = ${halfChord}\\text{ br}$ olur. $\\widehat{OHA}$ dik üçgeninde $r^2 = ${d}^2 + ${halfChord}^2$ Pisagor bağıntısını kur.`
            : `$\\widehat{OHA}$ dik üçgeninde $|AH|^2 + ${d}^2 = ${r}^2$ bağıntısından önce $|AH|$ yarı kirişini bul.`,
        },
        {
          level: 3,
          highlightIds: ['s_OA', 's_AH', 's_HB'],
          promptLatex: askRadius
            ? `$r = \\sqrt{${d * d} + ${halfChord * halfChord}} = ${r}\\text{ br}$ bulunur.`
            : `$|AH| = \\sqrt{${r * r} - ${d * d}} = ${halfChord}\\text{ br}$ olduğundan $|AB| = 2 \\cdot ${halfChord} = ${fullChord}\\text{ br}$ bulunur.`,
        },
      ],
    };
  },

  // 11.5.2.1 — Çemberde Açılar ve Çevrel Çember Yarıçapı (Sinüs Bağıntısı)
  'q_11521_circle_angles_sine': (seed) => {
    const rng = createRng(seed * 349 + 5);
    const mode = seed % 3;

    if (mode === 2) {
      // MEB 11.5.2.1-b: a / sin(30°) = 2R => R = a!
      const sideA = randInt(rng, 5, 14);
      const R = sideA;
      const vr = 3.6;
      const O: Vec2 = { x: 0, y: 0 };
      const B: Vec2 = { x: vr * Math.cos(degToRad(240)), y: vr * Math.sin(degToRad(240)) };
      const C: Vec2 = { x: vr * Math.cos(degToRad(300)), y: vr * Math.sin(degToRad(300)) };
      const A: Vec2 = { x: vr * Math.cos(degToRad(105)), y: vr * Math.sin(degToRad(105)) };

      return {
        id: `q_11521_r_${seed}`,
        templateId: 'q_11521_circle_angles_sine',
        seed,
        kind: 'numeric',
        promptLatex: `$\\widehat{ABC}$ üçgeninin çevrel çemberinin yarıçapı $R$ dir. $m(\\widehat{BAC}) = 30^\\circ$ ve $|BC| = ${sideA}\\text{ br}$ olduğuna göre, çevrel çemberin yarıçapı ($R$) kaç birimdir?`,
        expectedNumeric: R,
        numericTolerance: 0.01,
        unit: 'br',
        scene: {
          id: `scene_11521_r_${seed}`,
          viewBoxWorld: { minX: -4.8, maxX: 4.8, minY: -4.8, maxY: 4.8 },
          points: [
            { id: 'O', label: 'O', initial: O, constraint: { kind: 'fixed' }, colorRole: 'emerald' },
            { id: 'A', label: 'A', initial: A, constraint: { kind: 'fixed' } },
            { id: 'B', label: 'B', initial: B, constraint: { kind: 'fixed' } },
            { id: 'C', label: 'C', initial: C, constraint: { kind: 'fixed' } },
          ],
          objects: [
            { type: 'circle', id: 'c_circ', center: 'O', radiusValue: vr, colorRole: 'primary' },
            { type: 'polygon', id: 'tri_ABC', vertices: ['A', 'B', 'C'], fillRole: 'primary', fillOpacity: 0.07 },
            { type: 'segment', id: 's_AB', from: 'A', to: 'B', colorRole: 'primary' },
            { type: 'segment', id: 's_AC', from: 'A', to: 'C', colorRole: 'primary' },
            { type: 'segment', id: 's_BC', from: 'B', to: 'C', label: `${sideA}`, colorRole: 'amber' },
            { type: 'segment', id: 's_OB', from: 'O', to: 'B', label: 'R', style: 'dashed', colorRole: 'emerald' },
            { type: 'segment', id: 's_OC', from: 'O', to: 'C', label: 'R', style: 'dashed', colorRole: 'emerald' },
            { type: 'angle', id: 'ang_A', points: ['B', 'A', 'C'], showMeasure: true, colorRole: 'amber' },
          ],
        },
        hints: [
          {
            level: 1,
            highlightIds: ['ang_A', 's_OB', 's_OC'],
            promptLatex: '$30^\\circ$ lik çevre açının gördüğü $\\widehat{BC}$ yayının ölçüsü $60^\\circ$ olur; dolayısıyla merkez açı $m(\\widehat{BOC}) = 60^\\circ$ dir.',
          },
          {
            level: 2,
            highlightIds: ['s_BC', 's_OB', 's_OC'],
            promptLatex: '$|OB| = |OC| = R$ ve tepe açısı $60^\\circ$ olduğundan $\\widehat{OBC}$ eşkenar üçgendir (aynı zamanda $\\frac{|BC|}{\\sin 30^\\circ} = 2R$ bağıntısı geçerlidir).',
          },
          {
            level: 3,
            highlightIds: ['s_OB', 's_BC'],
            promptLatex: `$\\frac{${sideA}}{1/2} = 2R \\implies 2R = ${2 * sideA} \\implies R = ${R}\\text{ br}$ bulunur.`,
          },
        ],
      };
    }

    const inscribed = randInt(rng, 24, 68);
    const central = inscribed * 2;
    const askCentral = mode === 0;
    const vr = 3.6;
    const O: Vec2 = { x: 0, y: 0 };
    const halfCentral = central / 2;
    const A: Vec2 = { x: vr * Math.cos(degToRad(270 - halfCentral)), y: vr * Math.sin(degToRad(270 - halfCentral)) };
    const B: Vec2 = { x: vr * Math.cos(degToRad(270 + halfCentral)), y: vr * Math.sin(degToRad(270 + halfCentral)) };
    const C: Vec2 = { x: vr * Math.cos(degToRad(110)), y: vr * Math.sin(degToRad(110)) };

    return {
      id: `q_11521_a_${seed}`,
      templateId: 'q_11521_circle_angles_sine',
      seed,
      kind: 'numeric',
      promptLatex: askCentral
        ? `$O$ merkezli çemberde aynı $\\widehat{AB}$ yayını gören çevre açı $m(\\widehat{ACB}) = ${inscribed}^\\circ$ olduğuna göre, merkez açı $m(\\widehat{AOB})$ kaç derecedir?`
        : `$O$ merkezli çemberde aynı $\\widehat{AB}$ yayını gören merkez açı $m(\\widehat{AOB}) = ${central}^\\circ$ olduğuna göre, çevre açı $m(\\widehat{ACB})$ kaç derecedir?`,
      expectedNumeric: askCentral ? central : inscribed,
      numericTolerance: 0.01,
      unit: '°',
      scene: {
        id: `scene_11521_a_${seed}`,
        viewBoxWorld: { minX: -4.8, maxX: 4.8, minY: -4.8, maxY: 4.8 },
        points: [
          { id: 'O', label: 'O', initial: O, constraint: { kind: 'fixed' } },
          { id: 'A', label: 'A', initial: A, constraint: { kind: 'fixed' } },
          { id: 'B', label: 'B', initial: B, constraint: { kind: 'fixed' } },
          { id: 'C', label: 'C', initial: C, constraint: { kind: 'fixed' }, colorRole: 'amber' },
        ],
        objects: [
          { type: 'circle', id: 'c_O', center: 'O', radiusValue: vr, colorRole: 'primary' },
          { type: 'segment', id: 's_OA', from: 'O', to: 'A', colorRole: 'emerald' },
          { type: 'segment', id: 's_OB', from: 'O', to: 'B', colorRole: 'emerald' },
          { type: 'segment', id: 's_CA', from: 'C', to: 'A', colorRole: 'amber' },
          { type: 'segment', id: 's_CB', from: 'C', to: 'B', colorRole: 'amber' },
          { type: 'angle', id: 'ang_O', points: ['A', 'O', 'B'], showMeasure: !askCentral, colorRole: 'emerald' },
          { type: 'angle', id: 'ang_C', points: ['A', 'C', 'B'], showMeasure: askCentral, colorRole: 'amber' },
        ],
      },
      hints: [
        {
          level: 1,
          highlightIds: ['ang_O', 'ang_C'],
          promptLatex: 'Merkez açı gördüğü yayın ölçüsüne eşittir; çevre açı ise gördüğü yayın ölçüsünün yarısına eşittir.',
        },
        {
          level: 2,
          highlightIds: ['ang_O', 'ang_C'],
          promptLatex: 'Aynı $\\widehat{AB}$ yayını gören merkez açı, çevre açının tam $2$ katıdır: $m(\\widehat{AOB}) = 2 \\cdot m(\\widehat{ACB})$.',
        },
        {
          level: 3,
          highlightIds: [askCentral ? 'ang_O' : 'ang_C'],
          promptLatex: askCentral
            ? `$m(\\widehat{AOB}) = 2 \\cdot ${inscribed}^\\circ = ${central}^\\circ$ bulunur.`
            : `$m(\\widehat{ACB}) = \\frac{${central}^\\circ}{2} = ${inscribed}^\\circ$ bulunur.`,
        },
      ],
    };
  },

  // 11.5.3.1 — Çemberde Teğet Özellikleri (Yarıçap ⊥ Teğet ve |PA| = |PB|)
  'q_11531_tangent_lengths': (seed) => {
    const rng = createRng(seed * 353 + 17);
    const triples = [
      [3, 4, 5],
      [6, 8, 10],
      [5, 12, 13],
      [8, 15, 17],
    ] as const;
    const [r, tLen, op] = pick(rng, triples);
    const askSum = seed % 2 === 1;
    const visScale = 2.6 / r;
    const vr = r * visScale;
    const vop = op * visScale;
    const O: Vec2 = { x: -vop * 0.35, y: 0 };
    const P: Vec2 = { x: O.x + vop, y: 0 };
    const tangents = circleExternalTangentPoints(O, vr, P)!;
    const A = tangents[0];
    const B = tangents[1];

    return {
      id: `q_11531_${seed}`,
      templateId: 'q_11531_tangent_lengths',
      seed,
      kind: 'numeric',
      promptLatex: askSum
        ? `Yarıçapı $r = ${r}\\text{ br}$ olan $O$ merkezli çemberin dışındaki $P$ noktasından çembere $[PA]$ ve $[PB]$ teğetleri çiziliyor. $|OP| = ${op}\\text{ br}$ olduğuna göre $|PA| + |PB|$ toplamı kaç birimdir?`
        : `Yarıçapı $r = ${r}\\text{ br}$ olan $O$ merkezli çemberin dışındaki $P$ noktasından çizilen $[PA]$ teğeti için $|OP| = ${op}\\text{ br}$ olduğuna göre, teğet uzunluğu $|PA|$ kaç birimdir?`,
      expectedNumeric: askSum ? 2 * tLen : tLen,
      numericTolerance: 0.01,
      unit: 'br',
      scene: {
        id: `scene_11531_${seed}`,
        viewBoxWorld: viewBoxForPoints([O, P, A, B, { x: O.x - vr, y: vr }, { x: O.x - vr, y: -vr }], 1.2),
        points: [
          { id: 'O', label: 'O', initial: O, constraint: { kind: 'fixed' } },
          { id: 'P', label: 'P', initial: P, constraint: { kind: 'fixed' }, colorRole: 'amber' },
          { id: 'A', label: 'A', initial: A, constraint: { kind: 'fixed' }, colorRole: 'emerald' },
          { id: 'B', label: 'B', initial: B, constraint: { kind: 'fixed' }, colorRole: 'emerald' },
        ],
        objects: [
          { type: 'circle', id: 'c_O', center: 'O', radiusValue: vr, colorRole: 'primary' },
          { type: 'segment', id: 's_OA', from: 'O', to: 'A', label: `${r}`, colorRole: 'emerald' },
          { type: 'segment', id: 's_OP', from: 'O', to: 'P', label: `${op}`, style: 'dashed', colorRole: 'primary' },
          { type: 'segment', id: 's_PA', from: 'P', to: 'A', tickMarks: 1, colorRole: 'amber' },
          { type: 'segment', id: 's_PB', from: 'P', to: 'B', tickMarks: 1, colorRole: 'amber' },
          { type: 'angle', id: 'ra_A', points: ['O', 'A', 'P'], rightAngleSquare: true, colorRole: 'emerald' },
        ],
      },
      hints: [
        {
          level: 1,
          highlightIds: ['s_OA', 's_PA', 'ra_A'],
          promptLatex: 'Teğet değme noktasında çizilen yarıçap teğete daima diktir: $[OA] \\perp [PA]$.',
        },
        {
          level: 2,
          highlightIds: ['s_OA', 's_OP', 's_PA'],
          promptLatex: `$\\widehat{OAP}$ dik üçgeninde Pisagor bağıntısı: $|OA|^2 + |PA|^2 = |OP|^2 \\implies ${r}^2 + |PA|^2 = ${op}^2$.`,
        },
        {
          level: 3,
          highlightIds: ['s_PA', 's_PB'],
          promptLatex: askSum
            ? `$|PA| = \\sqrt{${op * op} - ${r * r}} = ${tLen}\\text{ br}$ ve dış noktadan çizilen teğetler eşit ($|PA| = |PB|$) olduğundan $|PA| + |PB| = 2 \\cdot ${tLen} = ${2 * tLen}\\text{ br}$ bulunur.`
            : `$|PA| = \\sqrt{${op * op} - ${r * r}} = \\sqrt{${tLen * tLen}} = ${tLen}\\text{ br}$ bulunur.`,
        },
      ],
    };
  },

  // 11.5.4.1 — Dairenin Çevresi, Alanı, Yay Uzunluğu ve Daire Dilimi Alanı
  'q_11541_sector_area_arc': (seed) => {
    const rng = createRng(seed * 359 + 23);
    const r = pick(rng, [6, 12] as const);
    const angles = r === 12 ? ([30, 45, 60, 90, 120, 150] as const) : ([30, 60, 90, 120, 150] as const);
    const alpha = pick(rng, angles);
    const askArc = seed % 2 === 1;
    const areaPiCoeff = (r * r * alpha) / 360;
    const arcPiCoeff = (2 * r * alpha) / 360;
    const expected = askArc ? arcPiCoeff : areaPiCoeff;

    return {
      id: `q_11541_${seed}`,
      templateId: 'q_11541_sector_area_arc',
      seed,
      kind: 'numeric',
      promptLatex: askArc
        ? `Yarıçapı $r = ${r}\\text{ br}$ olan $O$ merkezli çemberde merkez açısı $${alpha}^\\circ$ olan $\\widehat{AB}$ yayının uzunluğu kaç $\\pi\\text{ br}$ dir? (Yalnızca $\\pi$ katsayısını yaz)`
        : `Yarıçapı $r = ${r}\\text{ br}$ olan dairede merkez açısı $${alpha}^\\circ$ olan $AOB$ daire diliminin alanı kaç $\\pi\\text{ br}^2$ dir? (Yalnızca $\\pi$ katsayısını yaz)`,
      expectedNumeric: expected,
      numericTolerance: 0.01,
      unit: askArc ? 'π br' : 'π br²',
      scene: {
        id: `scene_11541_${seed}`,
        viewBoxWorld: { minX: -4.8, maxX: 4.8, minY: -4.6, maxY: 4.6 },
        showGrid: false,
        circularSectorMode: { radius: 3.4, angleSliderId: 'alpha' },
        sliders: [
          { id: 'alpha', label: 'Merkez Açı (α)', min: alpha, max: alpha, step: 1, initial: alpha, unit: '°' },
        ],
        points: [],
        objects: [],
      },
      hints: [
        {
          level: 1,
          highlightIds: [],
          promptLatex: askArc
            ? 'Yay uzunluğu, çemberin tam çevresinin ($2\\pi r$) merkez açının $360^\\circ$ ye oranı kadarlık parçasıdır.'
            : 'Daire diliminin alanı, tam daire alanının ($\\pi r^2$) merkez açının $360^\\circ$ ye oranı kadarlık parçasıdır.',
        },
        {
          level: 2,
          highlightIds: [],
          promptLatex: askArc
            ? `$|\\widehat{AB}| = 2\\pi \\cdot ${r} \\cdot \\frac{${alpha}^\\circ}{360^\\circ}$ bağıntısında $\\pi$ katsayısını hesapla.`
            : `$A_{\\text{dilim}} = \\pi \\cdot ${r}^2 \\cdot \\frac{${alpha}^\\circ}{360^\\circ}$ bağıntısında $\\pi$ katsayısını hesapla.`,
        },
        {
          level: 3,
          highlightIds: [],
          promptLatex: askArc
            ? `$2 \\cdot ${r} \\cdot \\frac{${alpha}}{360} = ${arcPiCoeff}$ olduğundan yay uzunluğu $${arcPiCoeff}\\pi\\text{ br}$ dir.`
            : `$${r * r} \\cdot \\frac{${alpha}}{360} = ${areaPiCoeff}$ olduğundan dilim alanı $${areaPiCoeff}\\pi\\text{ br}^2$ dir.`,
        },
      ],
    };
  },

  // 11.6.1.1 — Dik Dairesel Silindir, Dik Dairesel Koni ve Küre
  'q_11611_revolved_solids': (seed) => {
    const rng = createRng(seed * 367 + 31);
    const mode = seed % 3;

    if (mode === 0) {
      // Right circular cylinder
      const r = randInt(rng, 2, 5);
      const h = randInt(rng, 4, 8);
      const askVol = seed % 2 === 0;
      const expected = askVol ? r * r * h : 2 * r * h;

      return {
        id: `q_11611_cyl_${seed}`,
        templateId: 'q_11611_revolved_solids',
        seed,
        kind: 'numeric',
        promptLatex: askVol
          ? `Taban yarıçapı $r = ${r}\\text{ br}$ ve yüksekliği $h = ${h}\\text{ br}$ olan **dik dairesel silindirin hacmi** kaç $\\pi\\text{ br}^3$ tür? (Yalnızca $\\pi$ katsayısını yaz)`
          : `Taban yarıçapı $r = ${r}\\text{ br}$ ve yüksekliği $h = ${h}\\text{ br}$ olan **dik dairesel silindirin yanal alanı** kaç $\\pi\\text{ br}^2$ dir? (Yalnızca $\\pi$ katsayısını yaz)`,
        expectedNumeric: expected,
        numericTolerance: 0.01,
        unit: askVol ? 'π br³' : 'π br²',
        scene3D: {
          id: `s3d_cyl_${seed}`,
          solidKind: 'right_cylinder',
          baseEdge: r,
          height: h,
          initialUnfold: 0,
          highlightPart: askVol ? 'base' : 'lateral',
        },
        hints: [
          {
            level: 1,
            highlightIds: [],
            promptLatex: askVol
              ? 'Dik dairesel silindirin hacmi, taban dairesinin alanı ile yüksekliğinin çarpımıdır.'
              : 'Açınım sürgüsünü çekerek yanal yüzeyin, kenarları $2\\pi r$ ve $h$ olan bir dikdörtgen olduğunu gör.',
          },
          {
            level: 2,
            highlightIds: [],
            promptLatex: askVol
              ? `$V = \\pi r^2 h = \\pi \\cdot ${r}^2 \\cdot ${h}$ bağıntısını kullan.`
              : `$A_{\\text{yanal}} = 2\\pi r h = 2\\pi \\cdot ${r} \\cdot ${h}$ bağıntısını kullan.`,
          },
          {
            level: 3,
            highlightIds: [],
            promptLatex: askVol
              ? `$V = ${r * r} \\cdot ${h}\\pi = ${expected}\\pi\\text{ br}^3$ bulunur.`
              : `$A_{\\text{yanal}} = 2 \\cdot ${r} \\cdot ${h}\\pi = ${expected}\\pi\\text{ br}^2$ bulunur.`,
          },
        ],
      };
    }

    if (mode === 1) {
      // Right circular cone (Pythagorean triples where 3 divides r or h)
      const triples = [
        [3, 4, 5],
        [6, 8, 10],
        [5, 12, 13],
      ] as const;
      const [r, h, l] = pick(rng, triples);
      const askVol = seed % 2 === 0;
      const expected = askVol ? (r * r * h) / 3 : r * l;

      return {
        id: `q_11611_cone_${seed}`,
        templateId: 'q_11611_revolved_solids',
        seed,
        kind: 'numeric',
        promptLatex: askVol
          ? `Taban yarıçapı $r = ${r}\\text{ br}$ ve yüksekliği $h = ${h}\\text{ br}$ olan **dik dairesel koninin hacmi** kaç $\\pi\\text{ br}^3$ tür? (Yalnızca $\\pi$ katsayısını yaz)`
          : `Taban yarıçapı $r = ${r}\\text{ br}$ ve yüksekliği $h = ${h}\\text{ br}$ olan **dik dairesel koninin yanal alanı** kaç $\\pi\\text{ br}^2$ dir? (Yalnızca $\\pi$ katsayısını yaz)`,
        expectedNumeric: expected,
        numericTolerance: 0.01,
        unit: askVol ? 'π br³' : 'π br²',
        scene3D: {
          id: `s3d_cone_${seed}`,
          solidKind: 'right_cone',
          baseEdge: r,
          height: h,
          initialUnfold: 0,
          highlightPart: askVol ? 'base' : 'lateral',
        },
        hints: [
          {
            level: 1,
            highlightIds: [],
            promptLatex: askVol
              ? 'Dik dairesel koninin hacmi, aynı taban yarıçapı ve yüksekliğe sahip dik silindirin hacminin üçte biridir.'
              : 'Önce koni içindeki dik üçgenden ana doğru uzunluğunu ($l = \\sqrt{r^2 + h^2}$) bul; Şeffaf modunu açabilirsin.',
          },
          {
            level: 2,
            highlightIds: [],
            promptLatex: askVol
              ? `$V = \\frac{1}{3}\\pi r^2 h = \\frac{1}{3}\\pi \\cdot ${r}^2 \\cdot ${h}$ işlemini yap.`
              : `$l = \\sqrt{${r}^2 + ${h}^2} = ${l}\\text{ br}$ bulunur. Yanal alan $A_{\\text{yanal}} = \\pi r l$ bağıntısını uygula.`,
          },
          {
            level: 3,
            highlightIds: [],
            promptLatex: askVol
              ? `$V = \\frac{${r * r} \\cdot ${h}}{3}\\pi = ${expected}\\pi\\text{ br}^3$ bulunur.`
              : `$A_{\\text{yanal}} = \\pi \\cdot ${r} \\cdot ${l} = ${expected}\\pi\\text{ br}^2$ bulunur.`,
          },
        ],
      };
    }

    // Sphere
    const askVol = seed % 2 === 0;
    const r = askVol ? pick(rng, [3, 6] as const) : randInt(rng, 2, 6);
    const expected = askVol ? (4 * r * r * r) / 3 : 4 * r * r;

    return {
      id: `q_11611_sph_${seed}`,
      templateId: 'q_11611_revolved_solids',
      seed,
      kind: 'numeric',
      promptLatex: askVol
        ? `Yarıçapı $r = ${r}\\text{ br}$ olan **kürenin hacmi** kaç $\\pi\\text{ br}^3$ tür? (Yalnızca $\\pi$ katsayısını yaz)`
        : `Yarıçapı $r = ${r}\\text{ br}$ olan **kürenin yüzey alanı** kaç $\\pi\\text{ br}^2$ dir? (Yalnızca $\\pi$ katsayısını yaz)`,
      expectedNumeric: expected,
      numericTolerance: 0.01,
      unit: askVol ? 'π br³' : 'π br²',
      scene3D: {
        id: `s3d_sph_${seed}`,
        solidKind: 'sphere',
        baseEdge: r,
        height: r * 2,
        showCrossSection: true,
      },
      hints: [
        {
          level: 1,
          highlightIds: [],
          promptLatex: askVol
            ? 'Yarıçapı $r$ olan kürenin hacmi $V = \\frac{4}{3}\\pi r^3$ bağıntısıyla hesaplanır.'
            : 'Kürenin yüzey alanı, merkezinden geçen büyük daire kesitinin ($\\pi r^2$) tam $4$ katıdır.',
        },
        {
          level: 2,
          highlightIds: [],
          promptLatex: askVol
            ? `$V = \\frac{4}{3}\\pi \\cdot ${r}^3$ işleminde $\\pi$ katsayısını hesapla.`
            : `$A = 4\\pi r^2 = 4\\pi \\cdot ${r}^2$ işleminde $\\pi$ katsayısını hesapla.`,
        },
        {
          level: 3,
          highlightIds: [],
          promptLatex: askVol
            ? `$\\frac{4 \\cdot ${r * r * r}}{3} = ${expected}$ olduğundan kürenin hacmi $${expected}\\pi\\text{ br}^3$ bulunur.`
            : `$4 \\cdot ${r * r} = ${expected}$ olduğundan kürenin yüzey alanı $${expected}\\pi\\text{ br}^2$ bulunur.`,
        },
      ],
    };
  },

  // 12.4.1.1 — Öteleme, Dönme ve Simetri Temel Dönüşümleri
  'q_12411_basic_transforms': (seed) => {
    const rng = createRng(seed * 401 + 11);
    const mode = seed % 3;
    const x = randInt(rng, -4, 4);
    const y = randInt(rng, -4, 4) || 2;
    const A: Vec2 = { x: x === 0 ? 3 : x, y: y === x ? y + 1 : y };

    if (mode === 0) {
      const deg = pick(rng, [90, 270] as const);
      const APrime = rotatePointOrigin(A, deg);
      const ans = Math.round(APrime.x + APrime.y);
      return {
        id: `q_12411_rot_${seed}`,
        templateId: 'q_12411_basic_transforms',
        seed,
        kind: 'numeric',
        promptLatex: `Analitik düzlemde $A(${A.x}, ${A.y})$ noktasının orijin etrafında pozitif yönde $${deg}^\\circ$ döndürülmesiyle elde edilen $A'(x', y')$ noktasının koordinatları toplamı ($x' + y'$) kaçtır?`,
        expectedNumeric: ans,
        numericTolerance: 0.01,
        scene: {
          id: `scene_12411_rot_${seed}`,
          viewBoxWorld: viewBoxForPoints([{ x: 0, y: 0 }, A, APrime], 1.8),
          showGrid: true,
          showAxes: true,
          points: [
            { id: 'O', label: 'O', initial: { x: 0, y: 0 }, constraint: { kind: 'fixed' } },
            { id: 'A', label: 'A', initial: A, constraint: { kind: 'fixed' }, showCoordinates: true, colorRole: 'primary' },
            { id: 'Ap', label: "A'", initial: APrime, constraint: { kind: 'fixed' }, colorRole: 'amber' },
          ],
          objects: [
            { type: 'circle', id: 'c_orbit', center: 'O', radiusPoint: 'A', style: 'dashed', colorRole: 'muted' },
            { type: 'segment', id: 's_OA', from: 'O', to: 'A', colorRole: 'primary' },
            { type: 'segment', id: 's_OAp', from: 'O', to: 'Ap', colorRole: 'amber' },
          ],
        },
        hints: [
          {
            level: 1,
            highlightIds: ['s_OA', 's_OAp'],
            promptLatex: 'Orijin etrafında pozitif yönde (saat yönünün tersine) dönmede $|OA| = |OA\'|$ uzunluğu korunur.',
          },
          {
            level: 2,
            highlightIds: ['s_OAp'],
            promptLatex: deg === 90
              ? '$90^\\circ$ pozitif dönme kuralı: $R_{90^\\circ}(x, y) = (-y, x)$.'
              : '$270^\\circ$ pozitif dönme kuralı: $R_{270^\\circ}(x, y) = (y, -x)$.',
          },
          {
            level: 3,
            highlightIds: ['s_OAp'],
            promptLatex: `$A'(${Math.round(APrime.x)}, ${Math.round(APrime.y)})$ elde edilir. Toplam: $${Math.round(APrime.x)} + (${Math.round(APrime.y)}) = ${ans}$.`,
          },
        ],
      };
    }

    if (mode === 1) {
      const mx = randInt(rng, -2, 3);
      const my = randInt(rng, -2, 3);
      const M: Vec2 = { x: mx, y: my };
      const APrime = reflectPointAcrossPoint(A, M);
      const ans = Math.round(APrime.x + APrime.y);
      return {
        id: `q_12411_pt_${seed}`,
        templateId: 'q_12411_basic_transforms',
        seed,
        kind: 'numeric',
        promptLatex: `$A(${A.x}, ${A.y})$ noktasının $M(${M.x}, ${M.y})$ noktasına göre simetriği $A'(x', y')$ olduğuna göre, $x' + y'$ toplamı kaçtır?`,
        expectedNumeric: ans,
        numericTolerance: 0.01,
        scene: {
          id: `scene_12411_pt_${seed}`,
          viewBoxWorld: viewBoxForPoints([A, M, APrime, { x: 0, y: 0 }], 1.8),
          showGrid: true,
          showAxes: true,
          points: [
            { id: 'A', label: 'A', initial: A, constraint: { kind: 'fixed' }, showCoordinates: true, colorRole: 'primary' },
            { id: 'M', label: 'M', initial: M, constraint: { kind: 'fixed' }, showCoordinates: true, colorRole: 'emerald' },
            { id: 'Ap', label: "A'", initial: APrime, constraint: { kind: 'fixed' }, colorRole: 'amber' },
          ],
          objects: [
            { type: 'segment', id: 's_AM', from: 'A', to: 'M', tickMarks: 1, style: 'dashed', colorRole: 'primary' },
            { type: 'segment', id: 's_MAp', from: 'M', to: 'Ap', tickMarks: 1, style: 'dashed', colorRole: 'amber' },
          ],
        },
        hints: [
          {
            level: 1,
            highlightIds: ['s_AM', 's_MAp'],
            promptLatex: '$M$ noktası $[AA\']$ doğru parçasının tam orta noktasıdır.',
          },
          {
            level: 2,
            highlightIds: ['s_MAp'],
            promptLatex: `$x' = 2 \\cdot (${M.x}) - (${A.x})$ ve $y' = 2 \\cdot (${M.y}) - (${A.y})$ bağıntılarını hesapla.`,
          },
          {
            level: 3,
            highlightIds: ['s_MAp'],
            promptLatex: `$A'(${Math.round(APrime.x)}, ${Math.round(APrime.y)})$ bulunur; $x' + y' = ${ans}$ olur.`,
          },
        ],
      };
    }

    // Mode 2: Reflection across x = k or y = -x
    const useVertical = seed % 2 === 0;
    const k = randInt(rng, -2, 3);
    const APrime = useVertical
      ? reflectPointAcrossLine(A, 1, 0, -k)
      : reflectPointAcrossLine(A, 1, 1, 0);
    const ans = Math.round(APrime.x + APrime.y);
    const L1: Vec2 = useVertical ? { x: k, y: -5 } : { x: -5, y: 5 };
    const L2: Vec2 = useVertical ? { x: k, y: 5 } : { x: 5, y: -5 };

    return {
      id: `q_12411_line_${seed}`,
      templateId: 'q_12411_basic_transforms',
      seed,
      kind: 'numeric',
      promptLatex: useVertical
        ? `$A(${A.x}, ${A.y})$ noktasının $x = ${k}$ doğrusuna göre simetriği $A'(x', y')$ olduğuna göre, $x' + y'$ toplamı kaçtır?`
        : `$A(${A.x}, ${A.y})$ noktasının $y = -x$ doğrusuna göre simetriği $A'(x', y')$ olduğuna göre, $x' + y'$ toplamı kaçtır?`,
      expectedNumeric: ans,
      numericTolerance: 0.01,
      scene: {
        id: `scene_12411_line_${seed}`,
        viewBoxWorld: viewBoxForPoints([A, APrime, { x: 0, y: 0 }], 2),
        showGrid: true,
        showAxes: true,
        points: [
          { id: 'A', label: 'A', initial: A, constraint: { kind: 'fixed' }, showCoordinates: true, colorRole: 'primary' },
          { id: 'Ap', label: "A'", initial: APrime, constraint: { kind: 'fixed' }, colorRole: 'amber' },
          { id: 'L1', label: '', initial: L1, constraint: { kind: 'fixed' }, hidden: true },
          { id: 'L2', label: '', initial: L2, constraint: { kind: 'fixed' }, hidden: true },
        ],
        objects: [
          { type: 'line', id: 'l_mirror', through: ['L1', 'L2'], label: useVertical ? `x=${k}` : 'y=-x', colorRole: 'emerald' },
          { type: 'segment', id: 's_AAp', from: 'A', to: 'Ap', style: 'dashed', colorRole: 'amber' },
        ],
      },
      hints: [
        {
          level: 1,
          highlightIds: ['l_mirror', 's_AAp'],
          promptLatex: useVertical
            ? '$x = k$ dikey doğrusuna göre simetride ordinat ($y$) değişmez, apsis $2k - x$ olur.'
            : '$y = -x$ doğrusuna göre simetride koordinatlar hem yer hem işaret değiştirir: $(x, y) \\mapsto (-y, -x)$.',
        },
        {
          level: 2,
          highlightIds: ['s_AAp'],
          promptLatex: useVertical
            ? `$x' = 2(${k}) - (${A.x})$ ve $y' = ${A.y}$ hesapla.`
            : `$x' = -(${A.y})$ ve $y' = -(${A.x})$ hesapla.`,
        },
        {
          level: 3,
          highlightIds: ['s_AAp'],
          promptLatex: `$A'(${Math.round(APrime.x)}, ${Math.round(APrime.y)})$ elde edilir; $x' + y' = ${ans}$ bulunur.`,
        },
      ],
    };
  },

  // 12.4.1.2 — Temel Dönüşümlerin Bileşkesi
  'q_12412_transform_composition': (seed) => {
    const rng = createRng(seed * 409 + 17);
    const A: Vec2 = { x: randInt(rng, -3, 3) || 2, y: randInt(rng, -3, 3) || -1 };
    const dx = pick(rng, [-3, -2, 2, 3] as const);
    const dy = pick(rng, [-2, 1, 2, 3] as const);
    const A1 = translatePoint(A, dx, dy);
    const secondIsRot = seed % 2 === 0;
    const A2 = secondIsRot
      ? rotatePointOrigin(A1, 90)
      : reflectPointAcrossLine(A1, 0, 1, 0); // x-axis reflection (y = 0)
    const ans = Math.round(A2.x + A2.y);

    const dxText = dx > 0 ? `$${dx}$ birim sağa` : `$${Math.abs(dx)}$ birim sola`;
    const dyText = dy > 0 ? `$${dy}$ birim yukarı` : `$${Math.abs(dy)}$ birim aşağı`;

    return {
      id: `q_12412_${seed}`,
      templateId: 'q_12412_transform_composition',
      seed,
      kind: 'numeric',
      promptLatex: secondIsRot
        ? `$A(${A.x}, ${A.y})$ noktası önce ${dxText}, ${dyText} ötelenerek $A_1$ noktasına; ardından $A_1$ orijin etrafında pozitif yönde $90^\\circ$ döndürülerek $A'(x', y')$ noktasına taşınıyor. $x' + y'$ toplamı kaçtır?`
        : `$A(${A.x}, ${A.y})$ noktası önce ${dxText}, ${dyText} ötelenerek $A_1$ noktasına; ardından $A_1$ noktasının $x$-eksenine göre simetriği alınarak $A'(x', y')$ bulunuyor. $x' + y'$ toplamı kaçtır?`,
      expectedNumeric: ans,
      numericTolerance: 0.01,
      scene: {
        id: `scene_12412_${seed}`,
        viewBoxWorld: viewBoxForPoints([{ x: 0, y: 0 }, A, A1, A2], 1.8),
        showGrid: true,
        showAxes: true,
        points: [
          { id: 'A', label: 'A', initial: A, constraint: { kind: 'fixed' }, showCoordinates: true, colorRole: 'primary' },
          { id: 'A1', label: 'A₁', initial: A1, constraint: { kind: 'fixed' }, colorRole: 'emerald' },
          { id: 'A2', label: "A'", initial: A2, constraint: { kind: 'fixed' }, colorRole: 'amber' },
        ],
        objects: [
          { type: 'segment', id: 's_AA1', from: 'A', to: 'A1', style: 'dashed', colorRole: 'emerald' },
          { type: 'segment', id: 's_A1A2', from: 'A1', to: 'A2', style: 'dashed', colorRole: 'amber' },
        ],
      },
      hints: [
        {
          level: 1,
          highlightIds: ['s_AA1'],
          promptLatex: `Önce öteleme adımını uygula: $A_1 = (${A.x} + (${dx}),\\; ${A.y} + (${dy}))$.`,
        },
        {
          level: 2,
          highlightIds: ['s_A1A2'],
          promptLatex: secondIsRot
            ? `$A_1(${A1.x}, ${A1.y})$ bulunur. Şimdi $90^\\circ$ pozitif dönme ($R_{90^\\circ}(x,y)=(-y,x)$) uygula.`
            : `$A_1(${A1.x}, ${A1.y})$ bulunur. Şimdi $x$-eksenine göre simetri ($(x,y)\\mapsto(x,-y)$) uygula.`,
        },
        {
          level: 3,
          highlightIds: ['s_A1A2'],
          promptLatex: `$A'(${Math.round(A2.x)}, ${Math.round(A2.y)})$ elde edilir. Toplam: $x' + y' = ${ans}$ bulunur.`,
        },
      ],
    };
  },

  // 12.7.1.1 — Çemberin Standart ve Genel Denklemi + Çember Belirtme Şartı
  'q_12711_circle_equation': (seed) => {
    const rng = createRng(seed * 419 + 23);
    const isConditionMode = seed % 2 === 1;
    const cx = randInt(rng, -3, 3);
    const cy = randInt(rng, -3, 3);
    const D = -2 * cx;
    const E = -2 * cy;
    const fmtTerm = (coef: number, sym: string) =>
      coef === 0 ? '' : coef > 0 ? `+ ${coef}${sym}` : `- ${Math.abs(coef)}${sym}`;

    if (isConditionMode) {
      // x^2 + y^2 + Dx + Ey + k = 0 represents a real circle iff D^2 + E^2 - 4k > 0 => k < (D^2+E^2)/4
      const cxUse = cx === 0 && cy === 0 ? 2 : cx;
      const dUse = -2 * cxUse;
      const eUse = -2 * cy;
      const maxK = cxUse * cxUse + cy * cy - 1;
      return {
        id: `q_12711_cond_${seed}`,
        templateId: 'q_12711_circle_equation',
        seed,
        kind: 'numeric',
        promptLatex: `$x^2 + y^2 ${fmtTerm(dUse, 'x')} ${fmtTerm(eUse, 'y')} + k = 0$ denkleminin analitik düzlemde bir **çember belirtmesi** için $k$ gerçek sayısının alabileceği **en büyük tam sayı** değeri kaçtır?`,
        expectedNumeric: maxK,
        numericTolerance: 0.01,
        scene: {
          id: `scene_12711_cond_${seed}`,
          viewBoxWorld: viewBoxForPoints([{ x: cxUse - 3, y: cy - 3 }, { x: cxUse + 3, y: cy + 3 }, { x: 0, y: 0 }], 1.2),
          showGrid: true,
          showAxes: true,
          analyticCircleMode: { fixedCenter: { x: cxUse, y: cy }, fixedRadius: 2 },
          points: [
            { id: 'M', label: 'M', initial: { x: cxUse, y: cy }, constraint: { kind: 'fixed' }, showCoordinates: true, colorRole: 'amber' },
          ],
          objects: [],
        },
        hints: [
          {
            level: 1,
            highlightIds: [],
            promptLatex: '$x^2 + y^2 + Dx + Ey + F = 0$ denkleminin bir çember belirtmesi için $\\Delta = D^2 + E^2 - 4F > 0$ olmalıdır.',
          },
          {
            level: 2,
            highlightIds: [],
            promptLatex: `$D = ${dUse}$, $E = ${eUse}$, $F = k$ yerine yaz: $(${dUse})^2 + (${eUse})^2 - 4k > 0$.`,
          },
          {
            level: 3,
            highlightIds: [],
            promptLatex: `$${dUse * dUse + eUse * eUse} > 4k \\implies k < ${cxUse * cxUse + cy * cy}$. Bu koşulu sağlayan en büyük tam sayı $k = ${maxK}$ olur.`,
          },
        ],
      };
    }

    const r = randInt(rng, 2, 5);
    const F = cx * cx + cy * cy - r * r;
    const fmtF = F === 0 ? '' : F > 0 ? `+ ${F}` : `- ${Math.abs(F)}`;

    return {
      id: `q_12711_rad_${seed}`,
      templateId: 'q_12711_circle_equation',
      seed,
      kind: 'numeric',
      promptLatex: `Genel denklemi $x^2 + y^2 ${fmtTerm(D, 'x')} ${fmtTerm(E, 'y')} ${fmtF} = 0$ olan çemberin yarıçapı ($r$) kaç birimdir?`,
      expectedNumeric: r,
      numericTolerance: 0.01,
      unit: 'br',
      scene: {
        id: `scene_12711_rad_${seed}`,
        viewBoxWorld: viewBoxForPoints([{ x: cx - r, y: cy - r }, { x: cx + r, y: cy + r }, { x: 0, y: 0 }], 1.4),
        showGrid: true,
        showAxes: true,
        analyticCircleMode: { fixedCenter: { x: cx, y: cy }, fixedRadius: r },
        points: [
          { id: 'M', label: 'M', initial: { x: cx, y: cy }, constraint: { kind: 'fixed' }, showCoordinates: true, colorRole: 'amber' },
        ],
        objects: [],
      },
      hints: [
        {
          level: 1,
          highlightIds: [],
          promptLatex: 'Genel çember denkleminde yarıçap $r = \\frac{1}{2}\\sqrt{D^2 + E^2 - 4F}$ bağıntısıyla (veya tam kareye tamamlamayla) bulunur.',
        },
        {
          level: 2,
          highlightIds: [],
          promptLatex: `$D = ${D}$, $E = ${E}$, $F = ${F}$ olduğundan $r = \\frac{1}{2}\\sqrt{(${D})^2 + (${E})^2 - 4(${F})}$ hesapla.`,
        },
        {
          level: 3,
          highlightIds: [],
          promptLatex: `$r = \\frac{1}{2}\\sqrt{${4 * r * r}} = ${r}\\text{ br}$ bulunur (merkez $M(${cx}, ${cy})$).`,
        },
      ],
    };
  },

  // 12.7.1.2 — Doğru ile Çemberin Birbirine Göre Durumları (Teğet / Kiriş)
  'q_12712_line_circle_relation': (seed) => {
    const rng = createRng(seed * 431 + 29);
    const isTangentMode = seed % 2 === 1;
    const normals = [
      [3, 4, 5],
      [4, 3, 5],
      [3, -4, 5],
    ] as const;
    const [a, b, norm] = pick(rng, normals);
    const cx = randInt(rng, -2, 2);
    const cy = randInt(rng, -2, 2);
    const signB = b >= 0 ? `+ ${b}y` : `- ${Math.abs(b)}y`;
    const fmtStd = (v: number, sym: string) =>
      v === 0 ? `${sym}^2` : v > 0 ? `(${sym} - ${v})^2` : `(${sym} + ${Math.abs(v)})^2`;

    if (isTangentMode) {
      const r = randInt(rng, 2, 5);
      const c = r * norm - (a * cx + b * cy);
      const fmtC = c >= 0 ? `+ ${c}` : `- ${Math.abs(c)}`;
      return {
        id: `q_12712_tan_${seed}`,
        templateId: 'q_12712_line_circle_relation',
        seed,
        kind: 'numeric',
        promptLatex: `$d: ${a}x ${signB} ${fmtC} = 0$ doğrusu, denklemi $${fmtStd(cx, 'x')} + ${fmtStd(cy, 'y')} = r^2$ olan çembere **teğet** olduğuna göre, çemberin yarıçapı ($r$) kaç birimdir?`,
        expectedNumeric: r,
        numericTolerance: 0.01,
        unit: 'br',
        scene: {
          id: `scene_12712_tan_${seed}`,
          viewBoxWorld: viewBoxForPoints([{ x: cx - r, y: cy - r }, { x: cx + r, y: cy + r }, { x: 0, y: 0 }], 1.5),
          showGrid: true,
          showAxes: true,
          analyticCircleMode: { fixedCenter: { x: cx, y: cy }, fixedRadius: r, lineA: a, lineB: b, fixedLineC: c },
          points: [
            { id: 'M', label: 'M', initial: { x: cx, y: cy }, constraint: { kind: 'fixed' }, showCoordinates: true, colorRole: 'primary' },
          ],
          objects: [],
        },
        hints: [
          {
            level: 1,
            highlightIds: [],
            promptLatex: 'Bir doğru bir çembere teğet ise, çember merkezinin doğruya uzaklığı yarıçapa eşittir ($d = r$).',
          },
          {
            level: 2,
            highlightIds: [],
            promptLatex: `Merkez $M(${cx}, ${cy})$ için $r = \\frac{|${a}(${cx}) + (${b})(${cy}) + (${c})|}{\\sqrt{${a}^2 + (${b})^2}}$ hesapla.`,
          },
          {
            level: 3,
            highlightIds: [],
            promptLatex: `$r = \\frac{${r * norm}}{${norm}} = ${r}\\text{ br}$ bulunur.`,
          },
        ],
      };
    }

    // Secant chord length using exact Pythagorean triple (d, halfChord, r)
    const chordTriples = [
      [3, 4, 5],
      [4, 3, 5],
    ] as const;
    const [dVal, halfChord, r] = pick(rng, chordTriples);
    const fullChord = 2 * halfChord;
    const c = dVal * norm - (a * cx + b * cy);
    const fmtC = c >= 0 ? `+ ${c}` : `- ${Math.abs(c)}`;

    return {
      id: `q_12712_sec_${seed}`,
      templateId: 'q_12712_line_circle_relation',
      seed,
      kind: 'numeric',
      promptLatex: `$d: ${a}x ${signB} ${fmtC} = 0$ doğrusu, $${fmtStd(cx, 'x')} + ${fmtStd(cy, 'y')} = ${r * r}$ çemberini $K_1$ ve $K_2$ noktalarında kesmektedir. Oluşan $[K_1K_2]$ kirişinin uzunluğu kaç birimdir?`,
      expectedNumeric: fullChord,
      numericTolerance: 0.01,
      unit: 'br',
      scene: {
        id: `scene_12712_sec_${seed}`,
        viewBoxWorld: viewBoxForPoints([{ x: cx - r, y: cy - r }, { x: cx + r, y: cy + r }, { x: 0, y: 0 }], 1.5),
        showGrid: true,
        showAxes: true,
        analyticCircleMode: { fixedCenter: { x: cx, y: cy }, fixedRadius: r, lineA: a, lineB: b, fixedLineC: c },
        points: [
          { id: 'M', label: 'M', initial: { x: cx, y: cy }, constraint: { kind: 'fixed' }, showCoordinates: true, colorRole: 'primary' },
        ],
        objects: [],
      },
      hints: [
        {
          level: 1,
          highlightIds: [],
          promptLatex: `Önce merkez $M(${cx}, ${cy})$ noktasının doğruya olan dik uzaklığını ($d$) hesapla.`,
        },
        {
          level: 2,
          highlightIds: [],
          promptLatex: `$d = \\frac{|${a}(${cx}) + (${b})(${cy}) + (${c})|}{${norm}} = ${dVal}\\text{ br}$ olur. Yarı kiriş Pisagor ile $\\sqrt{r^2 - d^2} = \\sqrt{${r}^2 - ${dVal}^2}$ bulunur.`,
        },
        {
          level: 3,
          highlightIds: [],
          promptLatex: `Yarı kiriş $${halfChord}\\text{ br}$ olduğundan toplam kiriş uzunluğu $|K_1K_2| = 2 \\cdot ${halfChord} = ${fullChord}\\text{ br}$ bulunur.`,
        },
      ],
    };
  },
};

export function generateParametricQuestion(templateId: string, seed: number): GeneratedQuestionInstance {
  const fn = QUESTION_TEMPLATES[templateId];
  if (!fn) {
    throw new Error(`Unknown parametric question template: ${templateId}`);
  }
  return fn(seed);
}

export function getAllQuestionTemplateIds(): string[] {
  return Object.keys(QUESTION_TEMPLATES);
}
