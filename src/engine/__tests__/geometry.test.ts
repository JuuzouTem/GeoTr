import { describe, expect, it } from 'vitest';
import {
  analyzeGeneralCircle,
  angleDeg,
  areSlopesPerpendicular,
  buildSpecialQuadrilateral,
  centroid,
  circleExternalTangentPoints,
  circularSectorMetrics,
  circumcenter,
  circumradiusFromTriangle,
  computeRightSolidMetrics,
  constructEuclidTriangle,
  createIsotropicViewport,
  degToRad,
  dist,
  divideSegmentExternal,
  divideSegmentInternal,
  EPSILON,
  footOfPerpendicular,
  footOnAnalyticLine,
  generalCircleFromStandard,
  incenter,
  internalAngleBisectorFoot,
  isConvexPolygon,
  isValidTriangle,
  lineCircleRelation,
  lineIntersection,
  lineSlope,
  midpoint,
  orthocenter,
  parallelLinesDistance,
  pointToAnalyticLineDistance,
  pointToLineDistance,
  polygonInteriorAngles,
  reflectLineAcrossPoint,
  reflectPointAcrossLine,
  reflectPointAcrossPoint,
  regularPolygonMetrics,
  resolveScene,
  rotatePointOrigin,
  translatePoint,
  triangleAngles,
  triangleArea,
  triangleTypeByAngles,
  unitCircleRatios,
} from '../geometryKernel';
import { auditContentEntry, auditCurriculumEntries } from '../mebGuardrail';
import { generateParametricQuestion, getAllQuestionTemplateIds } from '../questionEngine';
import { ALL_UNITS } from '../../data/curriculumMap';

describe('GeometryKernel — Matematiksel Değişmezler (< 1e-6)', () => {
  it('herhangi bir üçgende iç açılar toplamı tam 180 derecedir', () => {
    const triangles = [
      [{ x: 0, y: 0 }, { x: 6, y: 0 }, { x: 2, y: 5 }],
      [{ x: -3.4, y: -1.6 }, { x: 2.4, y: -1.6 }, { x: -0.6, y: 2.8 }],
      [{ x: -4, y: -2 }, { x: 4, y: -2 }, { x: -6, y: 3 }],
    ] as const;

    for (const [A, B, C] of triangles) {
      const [a, b, c] = triangleAngles(A, B, C);
      expect(Math.abs(a + b + c - 180)).toBeLessThan(EPSILON);
    }
  });

  it('üçgen eşitsizliği doğrulaması doğru çalışır', () => {
    expect(isValidTriangle(3, 4, 5)).toBe(true);
    expect(isValidTriangle(3, 4, 7)).toBe(false);
    expect(isValidTriangle(2, 3, 6)).toBe(false);
    expect(isValidTriangle(5, 5, 9.9)).toBe(true);
  });

  it('ağırlık merkezi (G) kenarortayı 2:1 oranında böler ve dik üçgende muhteşem üçlü sağlanır', () => {
    const A = { x: -1.2, y: 4.3 };
    const B = { x: -4, y: -2 };
    const C = { x: 5, y: -2 };
    const G = centroid(A, B, C);
    const D = midpoint(B, C);
    expect(Math.abs(dist(A, G) / dist(G, D) - 2)).toBeLessThan(EPSILON);

    // Muhteşem üçlü: m(BAC) = 90°
    const rB = { x: -5, y: 0 };
    const rC = { x: 5, y: 0 };
    const rA = { x: 3, y: 4 }; // on circle r=5 -> right angle at A
    const rD = midpoint(rB, rC);
    expect(Math.abs(angleDeg(rB, rA, rC) - 90)).toBeLessThan(EPSILON);
    expect(Math.abs(dist(rA, rD) - dist(rB, rD))).toBeLessThan(EPSILON);
    expect(Math.abs(dist(rA, rD) - dist(rC, rD))).toBeLessThan(EPSILON);
  });

  it('iç açıortay oranı ve iç teğet çember merkezinin kollara eşit uzaklığı sağlanır', () => {
    const A = { x: -0.5, y: 3.8 };
    const B = { x: -3.5, y: -1.5 };
    const C = { x: 4.5, y: -1.5 };
    const D = internalAngleBisectorFoot(A, B, C);
    expect(Math.abs(dist(B, D) / dist(D, C) - dist(A, B) / dist(A, C))).toBeLessThan(EPSILON);

    const I = incenter(A, B, C);
    const dAB = pointToLineDistance(I, A, B);
    const dBC = pointToLineDistance(I, B, C);
    const dAC = pointToLineDistance(I, A, C);
    expect(Math.abs(dAB - dBC)).toBeLessThan(EPSILON);
    expect(Math.abs(dBC - dAC)).toBeLessThan(EPSILON);
  });

  it('kenar orta dikme kesişimi (O) tüm köşelere eşit uzaklıktadır ve diklik merkezi (H) konumu doğrudur', () => {
    const A = { x: -0.6, y: 3.1 };
    const B = { x: -3.2, y: -1.6 };
    const C = { x: 3.2, y: -1.6 };
    const O = circumcenter(A, B, C);
    expect(Math.abs(dist(O, A) - dist(O, B))).toBeLessThan(EPSILON);
    expect(Math.abs(dist(O, B) - dist(O, C))).toBeLessThan(EPSILON);

    // Right triangle orthocenter coincides with right vertex
    const rA = { x: 0, y: 4 };
    const rB = { x: 0, y: 0 };
    const rC = { x: 3, y: 0 };
    const H = orthocenter(rA, rB, rC);
    expect(dist(H, rB)).toBeLessThan(EPSILON);
    expect(triangleTypeByAngles(rA, rB, rC)).toBe('dik');
  });

  it('Pisagor ve Öklid bağıntıları < 1e-6 hassasiyetle doğrulanır', () => {
    const tri = constructEuclidTriangle(4, 9);
    expect(Math.abs(tri.h * tri.h - 4 * 9)).toBeLessThan(EPSILON);
    expect(Math.abs(tri.b * tri.b - 4 * tri.c)).toBeLessThan(EPSILON);
    expect(Math.abs(tri.a * tri.a - 9 * tri.c)).toBeLessThan(EPSILON);
    expect(Math.abs(tri.a * tri.a + tri.b * tri.b - tri.c * tri.c)).toBeLessThan(EPSILON);
    expect(Math.abs(angleDeg(tri.B, tri.A, tri.C) - 90)).toBeLessThan(EPSILON);
  });

  it('0°-180° birim çember oranları ve üçgen alanı tutarlıdır', () => {
    const r120 = unitCircleRatios(120);
    expect(Math.abs(r120.cosVal - -0.5)).toBeLessThan(EPSILON);
    expect(Math.abs(r120.sinVal - Math.sqrt(3) / 2)).toBeLessThan(EPSILON);
    expect(unitCircleRatios(90).tanVal).toBeNull();
    expect(unitCircleRatios(180).cosVal).toBe(-1);

    const A = { x: 1.5, y: 4.2 };
    const B = { x: -2.5, y: -1.0 };
    const C = { x: 5.5, y: -1.0 };
    const H = footOfPerpendicular(A, B, C);
    const areaBaseHeight = 0.5 * dist(B, C) * dist(A, H);
    const areaSin = 0.5 * dist(A, B) * dist(B, C) * Math.sin(degToRad(angleDeg(A, B, C)));
    const areaKernel = triangleArea(A, B, C);
    expect(Math.abs(areaBaseHeight - areaKernel)).toBeLessThan(EPSILON);
    expect(Math.abs(areaSin - areaKernel)).toBeLessThan(EPSILON);
  });

  it('İzotropik viewport dönüşümü açıları ve kenar oranlarını piksel düzleminde bozmadan korur', () => {
    const vp = createIsotropicViewport({ minX: -5, maxX: 5, minY: -3, maxY: 4 }, 960, 420, 32);
    const A = { x: 0, y: 0 };
    const B = { x: 4, y: 0 };
    const C = { x: 2, y: 2 * Math.sqrt(3) }; // exact equilateral 60°
    const sA = vp.worldToScreen(A);
    const sB = vp.worldToScreen(B);
    const sC = vp.worldToScreen(C);
    expect(Math.abs(angleDeg(sB, sA, sC) - 60)).toBeLessThan(EPSILON);
    expect(Math.abs(dist(sA, sB) - dist(sA, sC))).toBeLessThan(EPSILON);
  });
  it('10.5.1 — Düzgün dışbükey çokgenlerde iç ve dış açı bağıntıları < 1e-6 doğrulanır', () => {
    for (const n of [3, 4, 5, 6, 8, 9, 10, 12]) {
      const m = regularPolygonMetrics(n);
      expect(Math.abs(m.interiorSum - (n - 2) * 180)).toBeLessThan(EPSILON);
      expect(Math.abs(m.oneInterior + m.oneExterior - 180)).toBeLessThan(EPSILON);
      expect(Math.abs(m.oneExterior * n - 360)).toBeLessThan(EPSILON);
    }
  });

  it('10.5.2 & 10.5.3 — Dörtgen dışbükeylik tespiti ve özel dörtgen hiyerarşi özellikleri doğrudur', () => {
    const convexQuad = [
      { x: -3, y: -2 },
      { x: 3, y: -2 },
      { x: 2, y: 2 },
      { x: -2, y: 2.5 },
    ];
    const concaveQuad = [
      { x: -3, y: -2 },
      { x: 3, y: -2 },
      { x: 0, y: -0.5 }, // indented inward
      { x: 0, y: 3 },
    ];
    expect(isConvexPolygon(convexQuad)).toBe(true);
    expect(isConvexPolygon(concaveQuad)).toBe(false);
    const sumAngles = polygonInteriorAngles(convexQuad).reduce((a, b) => a + b, 0);
    expect(Math.abs(sumAngles - 360)).toBeLessThan(EPSILON);

    // Rhombus: equal sides and perpendicular diagonals
    const rhom = buildSpecialQuadrilateral('eskenar_dortgen', { a: 4, tiltDeg: 62 });
    const s1 = dist(rhom.A, rhom.B);
    const s2 = dist(rhom.B, rhom.C);
    const s3 = dist(rhom.C, rhom.D);
    const s4 = dist(rhom.D, rhom.A);
    expect(Math.abs(s1 - s2)).toBeLessThan(EPSILON);
    expect(Math.abs(s2 - s3)).toBeLessThan(EPSILON);
    expect(Math.abs(s3 - s4)).toBeLessThan(EPSILON);
    const E = lineIntersection(rhom.A, rhom.C, rhom.B, rhom.D)!;
    expect(Math.abs(angleDeg(rhom.A, E, rhom.B) - 90)).toBeLessThan(EPSILON);

    // Square: equal diagonals, perpendicular, right angles
    const sq = buildSpecialQuadrilateral('kare', { a: 4 });
    expect(Math.abs(dist(sq.A, sq.C) - dist(sq.B, sq.D))).toBeLessThan(EPSILON);
    expect(Math.abs(angleDeg(sq.D, sq.A, sq.B) - 90)).toBeLessThan(EPSILON);
  });

  it('10.6.1 — 3D dik prizma ve piramitlerde açınım yüzleri toplam alanı === toplam yüzey alanı ve V_piramit = V_prizma / 3', () => {
    const pairs = [
      ['triangular_prism', 'triangular_pyramid'],
      ['square_prism', 'square_pyramid'],
      ['hexagonal_prism', 'hexagonal_pyramid'],
    ] as const;

    for (const [prismKind, pyrKind] of pairs) {
      const prism = computeRightSolidMetrics(prismKind, 6, 8);
      const pyr = computeRightSolidMetrics(pyrKind, 6, 8);

      // Net face conservation (< 1e-6)
      const prismNetSum = prism.netFaces.reduce((acc, f) => acc + f.area, 0);
      const pyrNetSum = pyr.netFaces.reduce((acc, f) => acc + f.area, 0);
      expect(Math.abs(prismNetSum - prism.totalSurfaceArea)).toBeLessThan(EPSILON);
      expect(Math.abs(pyrNetSum - pyr.totalSurfaceArea)).toBeLessThan(EPSILON);

      // Exact 1/3 volume relation for equal base and height
      expect(Math.abs(pyr.volume * 3 - prism.volume)).toBeLessThan(EPSILON);

      // Slant height Pythagoras invariant: hy^2 = h^2 + r^2
      expect(pyr.slantHeight).not.toBeNull();
      expect(Math.abs(pyr.slantHeight! ** 2 - (pyr.height ** 2 + pyr.apothem ** 2))).toBeLessThan(EPSILON);
    }

    // Rectangular prism space diagonal & net sum
    const box = computeRightSolidMetrics('rectangular_prism', 3, 12, 4);
    expect(Math.abs(box.spaceDiagonal! - 13)).toBeLessThan(EPSILON);
    expect(Math.abs(box.netFaces.reduce((a, f) => a + f.area, 0) - box.totalSurfaceArea)).toBeLessThan(EPSILON);
  });

  it('11.2.1 — Analitik düzlemde oranlı bölme, diklik, nokta-doğru ve paralel doğrular uzaklığı < 1e-6 doğrulanır', () => {
    const A = { x: -2, y: 1 };
    const B = { x: 8, y: 6 };
    const C = divideSegmentInternal(A, B, 2, 3);
    expect(Math.abs(dist(A, C) / dist(C, B) - 2 / 3)).toBeLessThan(EPSILON);

    const E = divideSegmentExternal(A, B, 3, 1);
    expect(Math.abs(dist(A, E) / dist(B, E) - 3)).toBeLessThan(EPSILON);

    const m1 = lineSlope({ x: 0, y: 0 }, { x: 3, y: 1 });
    const m2 = lineSlope({ x: 0, y: 0 }, { x: 1, y: -3 });
    expect(areSlopesPerpendicular(m1, m2)).toBe(true);

    const P = { x: 4, y: 4 };
    const dLine = pointToAnalyticLineDistance(P, 3, 4, -12);
    const foot = footOnAnalyticLine(P, 3, 4, -12);
    expect(Math.abs(dLine - dist(P, foot))).toBeLessThan(EPSILON);
    expect(Math.abs(3 * foot.x + 4 * foot.y - 12)).toBeLessThan(EPSILON);

    expect(Math.abs(parallelLinesDistance(3, 4, -5, 10) - 3)).toBeLessThan(EPSILON);
  });

  it('11.5 — Çemberde dış teğet eşitliği, çevrel çember 2R Sinüs bağıntısı ve Arşimet yakınsaması < 1e-6 doğrulanır', () => {
    const O = { x: -1, y: 0 };
    const P = { x: 4, y: 0 };
    const tangents = circleExternalTangentPoints(O, 3, P);
    expect(tangents).not.toBeNull();
    const [T1, T2] = tangents!;
    expect(Math.abs(dist(P, T1) - 4)).toBeLessThan(EPSILON);
    expect(Math.abs(dist(P, T1) - dist(P, T2))).toBeLessThan(EPSILON);
    expect(Math.abs(angleDeg(O, T1, P) - 90)).toBeLessThan(EPSILON);

    // Law of Sines circumcircle relation: a / sin(A) === 2R
    const triA = { x: -2, y: 3 };
    const triB = { x: -4, y: -1 };
    const triC = { x: 5, y: -1 };
    const R = circumradiusFromTriangle(triA, triB, triC);
    const aSide = dist(triB, triC);
    const angA = angleDeg(triB, triA, triC);
    expect(Math.abs(aSide / Math.sin(degToRad(angA)) - 2 * R)).toBeLessThan(EPSILON);

    // Circular sector + Archimedes inscribed n-gon convergence
    const s90 = circularSectorMetrics(6, 90, 96);
    expect(Math.abs(s90.sectorArea - 9 * Math.PI)).toBeLessThan(EPSILON);
    expect(Math.abs(s90.arcLength - 3 * Math.PI)).toBeLessThan(EPSILON);
    expect(s90.archimedesArea!).toBeLessThan(s90.fullArea);
    expect(s90.archimedesArea! / s90.fullArea).toBeGreaterThan(0.999);
  });

  it('11.6.1 — Silindir, koni ve küre açınım alanı korunumu ve V_koni = V_silindir / 3 doğrulanır', () => {
    const cyl = computeRightSolidMetrics('right_cylinder', 3, 4);
    const cone = computeRightSolidMetrics('right_cone', 3, 4);
    const sph = computeRightSolidMetrics('sphere', 3, 6);

    expect(Math.abs(cyl.netFaces.reduce((a, f) => a + f.area, 0) - cyl.totalSurfaceArea)).toBeLessThan(EPSILON);
    expect(Math.abs(cone.netFaces.reduce((a, f) => a + f.area, 0) - cone.totalSurfaceArea)).toBeLessThan(EPSILON);
    expect(Math.abs(sph.netFaces.reduce((a, f) => a + f.area, 0) - sph.totalSurfaceArea)).toBeLessThan(EPSILON);

    expect(Math.abs(cone.slantHeight! - 5)).toBeLessThan(EPSILON);
    expect(Math.abs(cone.volume * 3 - cyl.volume)).toBeLessThan(EPSILON);
    expect(Math.abs(sph.totalSurfaceArea - 4 * sph.baseArea)).toBeLessThan(EPSILON);
    expect(Math.abs(sph.volume - 36 * Math.PI)).toBeLessThan(EPSILON);
  });

  it('12.4.1 — Öteleme, dönme ve simetri dönüşümleri uzunluk ve geometrik değişmezleri < 1e-6 korur', () => {
    const P = { x: 3, y: -2 };
    const origin = { x: 0, y: 0 };

    // Translation
    const T = translatePoint(P, -4, 5);
    expect(Math.abs(T.x - -1)).toBeLessThan(EPSILON);
    expect(Math.abs(T.y - 3)).toBeLessThan(EPSILON);

    // Rotation around origin preserves distance and exact 90/180/270 mappings
    const R90 = rotatePointOrigin(P, 90);
    expect(Math.abs(R90.x - 2)).toBeLessThan(EPSILON);
    expect(Math.abs(R90.y - 3)).toBeLessThan(EPSILON);
    expect(Math.abs(dist(origin, R90) - dist(origin, P))).toBeLessThan(EPSILON);

    const R180 = rotatePointOrigin(P, 180);
    expect(Math.abs(R180.x - -3)).toBeLessThan(EPSILON);
    expect(Math.abs(R180.y - 2)).toBeLessThan(EPSILON);

    const R270 = rotatePointOrigin(P, 270);
    expect(Math.abs(R270.x - -2)).toBeLessThan(EPSILON);
    expect(Math.abs(R270.y - -3)).toBeLessThan(EPSILON);

    // Point across point: center is exact midpoint
    const M = { x: 1, y: 2 };
    const PsymM = reflectPointAcrossPoint(P, M);
    const mid = midpoint(P, PsymM);
    expect(dist(mid, M)).toBeLessThan(EPSILON);

    // Point across line y = x (x - y = 0) and general line 3x + 4y - 12 = 0
    const PsymYX = reflectPointAcrossLine(P, 1, -1, 0);
    expect(Math.abs(PsymYX.x - P.y)).toBeLessThan(EPSILON);
    expect(Math.abs(PsymYX.y - P.x)).toBeLessThan(EPSILON);

    const PsymGen = reflectPointAcrossLine(P, 3, 4, -12);
    const midGen = midpoint(P, PsymGen);
    expect(Math.abs(3 * midGen.x + 4 * midGen.y - 12)).toBeLessThan(EPSILON);
    expect(Math.abs(pointToAnalyticLineDistance(P, 3, 4, -12) - pointToAnalyticLineDistance(PsymGen, 3, 4, -12))).toBeLessThan(EPSILON);

    // Line across point: parallel line and reflected point lies on reflected line
    const refLine = reflectLineAcrossPoint(2, -3, 6, { x: 1, y: 2 });
    const onOrig = { x: 0, y: 2 }; // 2(0) - 3(2) + 6 = 0
    const onRef = reflectPointAcrossPoint(onOrig, { x: 1, y: 2 });
    expect(Math.abs(refLine.a * onRef.x + refLine.b * onRef.y + refLine.c)).toBeLessThan(EPSILON);
  });

  it('12.7.1 — Çember genel/standart denklem dönüşümü, çember belirtme şartı ve doğru-çember ilişkileri < 1e-6 doğrulanır', () => {
    // Standard <-> General round-trip
    const gen = generalCircleFromStandard(3, -4, 5);
    const analyzed = analyzeGeneralCircle(gen.D, gen.E, gen.F);
    expect(analyzed.kind).toBe('circle');
    expect(Math.abs(analyzed.center.x - 3)).toBeLessThan(EPSILON);
    expect(Math.abs(analyzed.center.y - -4)).toBeLessThan(EPSILON);
    expect(Math.abs(analyzed.radius! - 5)).toBeLessThan(EPSILON);

    // Point & empty circle conditions
    expect(analyzeGeneralCircle(-4, 6, 13).kind).toBe('point');
    expect(analyzeGeneralCircle(-4, 6, 20).kind).toBe('empty');

    // Line-circle secant, tangent, external
    const secant = lineCircleRelation({ x: 0, y: 0 }, 5, 3, 4, -15); // d = 3 < 5 -> chord = 2*sqrt(25-9) = 8
    expect(secant.relation).toBe('secant');
    expect(Math.abs(secant.distance - 3)).toBeLessThan(EPSILON);
    expect(Math.abs(secant.chordLength - 8)).toBeLessThan(EPSILON);
    expect(secant.intersections).toHaveLength(2);
    for (const pt of secant.intersections) {
      expect(Math.abs(pt.x * pt.x + pt.y * pt.y - 25)).toBeLessThan(EPSILON);
      expect(Math.abs(3 * pt.x + 4 * pt.y - 15)).toBeLessThan(EPSILON);
    }

    const tangent = lineCircleRelation({ x: 0, y: 0 }, 5, 3, 4, -25); // d = 5 === r
    expect(tangent.relation).toBe('tangent');
    expect(tangent.intersections).toHaveLength(1);
    expect(Math.abs(tangent.intersections[0].x - 3)).toBeLessThan(EPSILON);
    expect(Math.abs(tangent.intersections[0].y - 4)).toBeLessThan(EPSILON);

    const external = lineCircleRelation({ x: 0, y: 0 }, 5, 3, 4, -35); // d = 7 > 5
    expect(external.relation).toBe('external');
    expect(external.intersections).toHaveLength(0);
    expect(external.chordLength).toBe(0);
  });
});

describe('Parametrik Soru Motoru — 200-Seed Fuzz Doğrulaması', () => {
  const templates = getAllQuestionTemplateIds();

  for (const templateId of templates) {
    it(`${templateId}: 200 farklı tohumda geçerli, dejenere olmayan sahne ve cevap üretir`, () => {
      for (let seed = 1; seed <= 200; seed++) {
        const q = generateParametricQuestion(templateId, seed);
        expect(q.hints).toHaveLength(3);
        expect(Boolean(q.scene || q.scene3D)).toBe(true);

        if (q.scene) {
          const resolved = resolveScene(q.scene);
          for (const [ptId, pt] of Object.entries(resolved.points)) {
            expect(Number.isFinite(pt.x), `${templateId} seed=${seed} pt=${ptId}.x`).toBe(true);
            expect(Number.isFinite(pt.y), `${templateId} seed=${seed} pt=${ptId}.y`).toBe(true);
          }
        }

        if (q.scene3D) {
          const m = computeRightSolidMetrics(
            q.scene3D.solidKind,
            q.scene3D.baseEdge,
            q.scene3D.height,
            q.scene3D.baseDepth
          );
          expect([0, 3, 4, 6]).toContain(m.baseSides);
          expect(Number.isFinite(m.volume) && m.volume > 0).toBe(true);
          const netSum = m.netFaces.reduce((acc, f) => acc + f.area, 0);
          expect(Math.abs(netSum - m.totalSurfaceArea)).toBeLessThan(EPSILON);
        }

        if (q.kind === 'numeric') {
          expect(typeof q.expectedNumeric).toBe('number');
          expect(Number.isFinite(q.expectedNumeric!)).toBe(true);
        } else {
          expect(q.choicesLatex).toBeDefined();
          expect(q.choicesLatex!.length).toBeGreaterThanOrEqual(4);
          expect(new Set(q.choicesLatex).size).toBe(q.choicesLatex!.length);
          expect(q.expectedChoiceIndex).toBeGreaterThanOrEqual(0);
          expect(q.expectedChoiceIndex!).toBeLessThan(q.choicesLatex!.length);
        }
      }
    });
  }
});

describe('MEB 2018 Müfredat Dışı Terim ve Sembol Denetleyicisi (Guardrail)', () => {
  it('yasaklı formül ve müfredat dışı terimleri yakalar', () => {
    expect(auditContentEntry('test_heron', 'Heron formülü ile alan hesaplanır.').length).toBeGreaterThan(0);
    expect(auditContentEntry('test_bisector', 'İç açıortay uzunluğu formülü ile bulunur.').length).toBeGreaterThan(0);
    expect(auditContentEntry('test_oblique', 'Eğik prizma hacmi hesaplanır.').length).toBeGreaterThan(0);
    expect(auditContentEntry('test_sym', '\\triangle ABC üçgeni').length).toBeGreaterThan(0);
  });

  it('tüm aktif ders içerikleri ve üretilen sorularda 0 müfredat ihlali bulunur', () => {
    const entries: Array<{ id: string; text: string }> = [];

    for (const unit of ALL_UNITS) {
      if (!unit.available) continue;
      for (const kaz of unit.kazanimlar) {
        entries.push({ id: `${kaz.code}.meta`, text: `${kaz.title} ${kaz.summary} ${kaz.symbolsLatex}` });
        for (const step of kaz.steps) {
          entries.push({
            id: `${step.id}.prompt`,
            text: `${step.title} ${step.microPromptLatex} ${step.culturalNote?.summary ?? ''}`,
          });
          if (step.question?.kind === 'manipulative_target') {
            entries.push({ id: `${step.id}.mq`, text: step.question.promptLatex });
            for (const h of step.question.hints) {
              entries.push({ id: `${step.id}.mh${h.level}`, text: h.promptLatex });
            }
          }
        }
      }
    }

    for (const templateId of getAllQuestionTemplateIds()) {
      for (let seed = 1; seed <= 20; seed++) {
        const q = generateParametricQuestion(templateId, seed);
        entries.push({ id: `${templateId}.s${seed}.p`, text: q.promptLatex });
        for (const h of q.hints) {
          entries.push({ id: `${templateId}.s${seed}.h${h.level}`, text: h.promptLatex });
        }
        if (q.choicesLatex) {
          entries.push({ id: `${templateId}.s${seed}.c`, text: q.choicesLatex.join(' ') });
        }
      }
    }

    const violations = auditCurriculumEntries(entries);
    expect(violations).toEqual([]);
  });

  it('9, 10, 11 ve 12. sınıflardaki tüm 14 resmi MEB 2018 Geometri ünitesi ve 34 kazanım aktiftir', () => {
    expect(ALL_UNITS).toHaveLength(14);
    expect(ALL_UNITS.every((u) => u.available)).toBe(true);
    const totalKazanim = ALL_UNITS.reduce((acc, u) => acc + u.kazanimlar.length, 0);
    expect(totalKazanim).toBe(34);
    for (const grade of [9, 10, 11, 12] as const) {
      expect(ALL_UNITS.some((u) => u.grade === grade)).toBe(true);
    }
  });
});
