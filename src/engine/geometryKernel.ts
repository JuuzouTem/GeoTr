import type {
  GeoPointDef,
  PointConstraint,
  ResolvedScene,
  ResolvedSolidMetrics,
  SceneDefinition,
  SolidKind,
  SolidNetFace,
  SpecialQuadType,
  Vec2,
} from '../types/geometry';

export const EPSILON = 1e-6;

// --- Pure Vector & Euclidean Operations (Single Source of Truth) ---

export function add(a: Vec2, b: Vec2): Vec2 {
  return { x: a.x + b.x, y: a.y + b.y };
}

export function sub(a: Vec2, b: Vec2): Vec2 {
  return { x: a.x - b.x, y: a.y - b.y };
}

export function scale(v: Vec2, s: number): Vec2 {
  return { x: v.x * s, y: v.y * s };
}

export function dot(a: Vec2, b: Vec2): number {
  return a.x * b.x + a.y * b.y;
}

export function cross(a: Vec2, b: Vec2): number {
  return a.x * b.y - a.y * b.x;
}

export function len(v: Vec2): number {
  return Math.hypot(v.x, v.y);
}

export function dist(a: Vec2, b: Vec2): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

export function lerp(a: Vec2, b: Vec2, t: number): Vec2 {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

export function normalize(v: Vec2): Vec2 {
  const l = len(v);
  if (l < EPSILON) return { x: 1, y: 0 };
  return { x: v.x / l, y: v.y / l };
}

export function midpoint(a: Vec2, b: Vec2): Vec2 {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

export function radToDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

export function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

/**
 * Exact interior angle m(ABC) in degrees in [0, 180].
 */
export function angleDeg(a: Vec2, vertex: Vec2, c: Vec2): number {
  const u = sub(a, vertex);
  const v = sub(c, vertex);
  const lu = len(u);
  const lv = len(v);
  if (lu < EPSILON || lv < EPSILON) return 0;
  const cosVal = Math.max(-1, Math.min(1, dot(u, v) / (lu * lv)));
  return radToDeg(Math.acos(cosVal));
}

export function isValidTriangle(a: number, b: number, c: number): boolean {
  return a > EPSILON && b > EPSILON && c > EPSILON && a + b > c + EPSILON && a + c > b + EPSILON && b + c > a + EPSILON;
}

export function triangleAngles(A: Vec2, B: Vec2, C: Vec2): [number, number, number] {
  return [angleDeg(B, A, C), angleDeg(A, B, C), angleDeg(A, C, B)];
}

/**
 * Exact triangle area via cross-product (= 1/2 * base * height = 1/2 * a * b * sin(C)).
 */
export function triangleArea(A: Vec2, B: Vec2, C: Vec2): number {
  return 0.5 * Math.abs(cross(sub(B, A), sub(C, A)));
}

export function polygonArea(vertices: Vec2[]): number {
  if (vertices.length < 3) return 0;
  let sum = 0;
  for (let i = 0; i < vertices.length; i++) {
    const p1 = vertices[i];
    const p2 = vertices[(i + 1) % vertices.length];
    sum += p1.x * p2.y - p2.x * p1.y;
  }
  return Math.abs(sum) / 2;
}

export function polygonSignedArea(vertices: Vec2[]): number {
  if (vertices.length < 3) return 0;
  let sum = 0;
  for (let i = 0; i < vertices.length; i++) {
    const p1 = vertices[i];
    const p2 = vertices[(i + 1) % vertices.length];
    sum += p1.x * p2.y - p2.x * p1.y;
  }
  return sum / 2;
}

export function polygonPerimeter(vertices: Vec2[]): number {
  if (vertices.length < 2) return 0;
  let total = 0;
  for (let i = 0; i < vertices.length; i++) {
    total += dist(vertices[i], vertices[(i + 1) % vertices.length]);
  }
  return total;
}

/**
 * Checks strict convexity of a simple polygon (all cross products share the same sign).
 */
export function isConvexPolygon(vertices: Vec2[]): boolean {
  const n = vertices.length;
  if (n < 3) return false;
  let sign = 0;
  for (let i = 0; i < n; i++) {
    const prev = vertices[(i - 1 + n) % n];
    const curr = vertices[i];
    const next = vertices[(i + 1) % n];
    const z = cross(sub(curr, prev), sub(next, curr));
    if (Math.abs(z) < 1e-4) return false; // collinear/degenerate
    const s = z > 0 ? 1 : -1;
    if (sign === 0) sign = s;
    else if (s !== sign) return false;
  }
  return true;
}

/**
 * Computes true interior angles (in degrees, including reflex > 180° for concave vertices).
 */
export function polygonInteriorAngles(vertices: Vec2[]): number[] {
  const n = vertices.length;
  if (n < 3) return [];
  const ccw = polygonSignedArea(vertices) >= 0;
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    const prev = vertices[(i - 1 + n) % n];
    const curr = vertices[i];
    const next = vertices[(i + 1) % n];
    const small = angleDeg(prev, curr, next);
    const turn = cross(sub(curr, prev), sub(next, curr));
    const isReflex = ccw ? turn < -1e-6 : turn > 1e-6;
    out.push(isReflex ? 360 - small : small);
  }
  return out;
}

/**
 * MEB 10.5.1.1: Regular convex n-gon vertices (CCW) and exact angle metrics.
 */
export function regularPolygonVertices(n: number, radius = 2.6, center: Vec2 = { x: 0, y: 0 }): Vec2[] {
  const safeN = Math.max(3, Math.min(20, Math.round(n)));
  const startAngle = -Math.PI / 2 - Math.PI / safeN; // horizontal flat bottom edge
  const pts: Vec2[] = [];
  for (let i = 0; i < safeN; i++) {
    const theta = startAngle + (i * 2 * Math.PI) / safeN;
    pts.push({
      x: center.x + radius * Math.cos(theta),
      y: center.y + radius * Math.sin(theta),
    });
  }
  return pts;
}

export function regularPolygonMetrics(n: number): {
  n: number;
  interiorSum: number;
  oneInterior: number;
  oneExterior: number;
  exteriorSum: number;
  triangleCount: number;
} {
  const safeN = Math.max(3, Math.round(n));
  const interiorSum = (safeN - 2) * 180;
  return {
    n: safeN,
    interiorSum,
    oneInterior: interiorSum / safeN,
    oneExterior: 360 / safeN,
    exteriorSum: 360,
    triangleCount: safeN - 2,
  };
}

/**
 * MEB 10.5.3.1: Exact coordinates for each special quadrilateral in the official hierarchy.
 */
export function buildSpecialQuadrilateral(
  kind: SpecialQuadType,
  params: { a?: number; c?: number; h?: number; tiltDeg?: number } = {}
): { A: Vec2; B: Vec2; C: Vec2; D: Vec2; area: number; perimeter: number } {
  const a = params.a ?? 6;
  const c = params.c ?? 3.4;
  const h = params.h ?? 3.2;
  const tiltDeg = params.tiltDeg ?? 65;
  const tiltRad = degToRad(Math.max(35, Math.min(89, tiltDeg)));

  let A: Vec2;
  let B: Vec2;
  let C: Vec2;
  let D: Vec2;

  switch (kind) {
    case 'yamuk': {
      A = { x: -a / 2, y: -h / 2 };
      B = { x: a / 2, y: -h / 2 };
      D = { x: -a / 2 + 1.0, y: h / 2 };
      C = { x: D.x + Math.min(c, a - 1.3), y: h / 2 };
      break;
    }
    case 'ikizkenar_yamuk': {
      const top = Math.min(c, a - 0.8);
      A = { x: -a / 2, y: -h / 2 };
      B = { x: a / 2, y: -h / 2 };
      D = { x: -top / 2, y: h / 2 };
      C = { x: top / 2, y: h / 2 };
      break;
    }
    case 'dik_yamuk': {
      const top = Math.min(c, a - 0.8);
      A = { x: -a / 2, y: -h / 2 };
      B = { x: a / 2, y: -h / 2 };
      D = { x: -a / 2, y: h / 2 };
      C = { x: -a / 2 + top, y: h / 2 };
      break;
    }
    case 'paralelkenar': {
      const shift = h / Math.tan(tiltRad);
      const halfSpan = (a + shift) / 2;
      A = { x: -halfSpan, y: -h / 2 };
      B = { x: -halfSpan + a, y: -h / 2 };
      D = { x: A.x + shift, y: h / 2 };
      C = { x: B.x + shift, y: h / 2 };
      break;
    }
    case 'eskenar_dortgen': {
      const side = Math.min(a, 4.6);
      const dx = side * Math.cos(tiltRad);
      const dy = side * Math.sin(tiltRad);
      const halfSpan = (side + dx) / 2;
      A = { x: -halfSpan, y: -dy / 2 };
      B = { x: -halfSpan + side, y: -dy / 2 };
      D = { x: A.x + dx, y: dy / 2 };
      C = { x: B.x + dx, y: dy / 2 };
      break;
    }
    case 'dikdortgen': {
      A = { x: -a / 2, y: -h / 2 };
      B = { x: a / 2, y: -h / 2 };
      C = { x: a / 2, y: h / 2 };
      D = { x: -a / 2, y: h / 2 };
      break;
    }
    case 'kare': {
      const side = Math.min(a, h + 1.2, 4.4);
      A = { x: -side / 2, y: -side / 2 };
      B = { x: side / 2, y: -side / 2 };
      C = { x: side / 2, y: side / 2 };
      D = { x: -side / 2, y: side / 2 };
      break;
    }
    case 'deltoid': {
      const halfW = Math.min(a * 0.42, 2.8);
      const topH = Math.max(1.4, h * 0.52);
      const botH = Math.max(2.0, h * 0.92);
      A = { x: 0, y: topH };
      B = { x: -halfW, y: 0 };
      C = { x: 0, y: -botH };
      D = { x: halfW, y: 0 };
      break;
    }
  }

  const verts = [A, B, C, D];
  return {
    A,
    B,
    C,
    D,
    area: polygonArea(verts),
    perimeter: polygonPerimeter(verts),
  };
}

/**
 * MEB 10.6.1.1 & 11.6.1.1: Exact deterministic metrics for:
 * - Grade 10: strictly 3-, 4- (square/rect/cube), or 6-sided right prisms & right pyramids
 * - Grade 11: right circular cylinder, right circular cone, and sphere (NO oblique solids).
 * Guarantees totalSurfaceArea === sum(netFaces.area) to floating-point precision (< 1e-12).
 */
export function computeRightSolidMetrics(
  solidKind: SolidKind,
  baseEdge: number,
  height: number,
  baseDepth?: number,
  unfoldProgress = 0,
  crossSectionVisible = false
): ResolvedSolidMetrics {
  const a = Math.max(0.5, baseEdge);
  const h = Math.max(0.5, height);
  const b = solidKind === 'rectangular_prism' ? Math.max(0.5, baseDepth ?? a * 0.7) : a;

  if (solidKind === 'right_cylinder' || solidKind === 'right_cone' || solidKind === 'sphere') {
    const r = a;
    if (solidKind === 'right_cylinder') {
      const basePerimeter = 2 * Math.PI * r;
      const baseArea = Math.PI * r * r;
      const lateralArea = basePerimeter * h;
      const totalSurfaceArea = 2 * baseArea + lateralArea;
      const volume = baseArea * h;
      return {
        solidKind,
        baseSides: 0,
        family: 'cylinder',
        baseEdge: r,
        baseDepth: r,
        radius: r,
        height: h,
        basePerimeter,
        baseArea,
        apothem: r,
        slantHeight: null,
        lateralArea,
        totalSurfaceArea,
        volume,
        spaceDiagonal: null,
        netFaces: [
          { id: 'base_bottom', label: 'Alt Taban Dairesi', kind: 'base', area: baseArea },
          { id: 'base_top', label: 'Üst Taban Dairesi', kind: 'base', area: baseArea },
          { id: 'lat_sheet', label: 'Yanal Dikdörtgen (2πr × h)', kind: 'lateral', area: lateralArea },
        ],
        unfoldProgress,
        crossSectionVisible,
      };
    }

    if (solidKind === 'right_cone') {
      const l = Math.hypot(r, h);
      const basePerimeter = 2 * Math.PI * r;
      const baseArea = Math.PI * r * r;
      const lateralArea = Math.PI * r * l;
      const totalSurfaceArea = baseArea + lateralArea;
      const volume = (1 / 3) * baseArea * h;
      return {
        solidKind,
        baseSides: 0,
        family: 'cone',
        baseEdge: r,
        baseDepth: r,
        radius: r,
        height: h,
        basePerimeter,
        baseArea,
        apothem: r,
        slantHeight: l,
        lateralArea,
        totalSurfaceArea,
        volume,
        spaceDiagonal: null,
        netFaces: [
          { id: 'base_bottom', label: 'Taban Dairesi', kind: 'base', area: baseArea },
          { id: 'lat_sector', label: 'Yanal Daire Dilimi (πrl)', kind: 'lateral', area: lateralArea },
        ],
        unfoldProgress,
        crossSectionVisible,
      };
    }

    // Sphere
    const greatCircleArea = Math.PI * r * r;
    const totalSurfaceArea = 4 * Math.PI * r * r;
    const volume = (4 / 3) * Math.PI * r * r * r;
    return {
      solidKind,
      baseSides: 0,
      family: 'sphere',
      baseEdge: r,
      baseDepth: r,
      radius: r,
      height: 2 * r,
      basePerimeter: 2 * Math.PI * r,
      baseArea: greatCircleArea,
      apothem: r,
      slantHeight: null,
      lateralArea: totalSurfaceArea,
      totalSurfaceArea,
      volume,
      spaceDiagonal: 2 * r,
      netFaces: [
        { id: 'sphere_surface', label: 'Küre Yüzeyi (4πr²)', kind: 'lateral', area: totalSurfaceArea },
      ],
      unfoldProgress,
      crossSectionVisible,
    };
  }

  const family: 'prism' | 'pyramid' = solidKind.endsWith('_prism') ? 'prism' : 'pyramid';
  const baseSides: 3 | 4 | 6 = solidKind.startsWith('triangular_')
    ? 3
    : solidKind.startsWith('hexagonal_')
    ? 6
    : 4;

  let basePerimeter = 0;
  let baseArea = 0;
  let apothem = 0;
  let slantHeight: number | null = null;
  let lateralArea = 0;
  let totalSurfaceArea = 0;
  let volume = 0;
  let spaceDiagonal: number | null = null;
  const netFaces: SolidNetFace[] = [];

  if (solidKind === 'rectangular_prism') {
    basePerimeter = 2 * (a + b);
    baseArea = a * b;
    apothem = Math.min(a, b) / 2;
    lateralArea = basePerimeter * h;
    totalSurfaceArea = 2 * baseArea + lateralArea;
    volume = baseArea * h;
    spaceDiagonal = Math.hypot(a, b, h);

    netFaces.push(
      { id: 'base_bottom', label: 'Alt Taban', kind: 'base', area: baseArea },
      { id: 'base_top', label: 'Üst Taban', kind: 'base', area: baseArea },
      { id: 'lat_front', label: 'Ön Yan Yüz', kind: 'lateral', area: a * h },
      { id: 'lat_back', label: 'Arka Yan Yüz', kind: 'lateral', area: a * h },
      { id: 'lat_left', label: 'Sol Yan Yüz', kind: 'lateral', area: b * h },
      { id: 'lat_right', label: 'Sağ Yan Yüz', kind: 'lateral', area: b * h }
    );
  } else {
    // Regular 3-, 4-, or 6-sided base
    basePerimeter = baseSides * a;
    if (baseSides === 3) {
      baseArea = (Math.sqrt(3) / 4) * a * a;
      apothem = (a * Math.sqrt(3)) / 6;
    } else if (baseSides === 4) {
      baseArea = a * a;
      apothem = a / 2;
    } else {
      // 6 equilateral triangles
      baseArea = 6 * ((Math.sqrt(3) / 4) * a * a);
      apothem = (a * Math.sqrt(3)) / 2;
    }

    if (family === 'prism') {
      const oneLatArea = a * h;
      lateralArea = baseSides * oneLatArea;
      totalSurfaceArea = 2 * baseArea + lateralArea;
      volume = baseArea * h;
      if (baseSides === 4) {
        spaceDiagonal = Math.hypot(a, a, h);
      }

      netFaces.push(
        { id: 'base_bottom', label: 'Alt Taban', kind: 'base', area: baseArea },
        { id: 'base_top', label: 'Üst Taban', kind: 'base', area: baseArea }
      );
      for (let i = 0; i < baseSides; i++) {
        netFaces.push({
          id: `lat_${i}`,
          label: `Yan Yüz ${i + 1}`,
          kind: 'lateral',
          area: oneLatArea,
        });
      }
    } else {
      // Right regular pyramid
      slantHeight = Math.hypot(h, apothem);
      const oneTriArea = 0.5 * a * slantHeight;
      lateralArea = baseSides * oneTriArea;
      totalSurfaceArea = baseArea + lateralArea;
      volume = (1 / 3) * baseArea * h;

      netFaces.push({ id: 'base_bottom', label: 'Taban', kind: 'base', area: baseArea });
      for (let i = 0; i < baseSides; i++) {
        netFaces.push({
          id: `lat_${i}`,
          label: `Yan Üçgen ${i + 1}`,
          kind: 'lateral',
          area: oneTriArea,
        });
      }
    }
  }

  return {
    solidKind,
    baseSides,
    family,
    baseEdge: a,
    baseDepth: b,
    radius: null,
    height: h,
    basePerimeter,
    baseArea,
    apothem,
    slantHeight,
    lateralArea,
    totalSurfaceArea,
    volume,
    spaceDiagonal,
    netFaces,
    unfoldProgress,
    crossSectionVisible,
  };
}

// --- Grade 11 Pure Analytic Geometry & Circle Functions (MEB 11.2.1 & 11.5) ---

/**
 * MEB 11.2.1.2: Internal division point dividing [AB] in ratio |AC|/|CB| = m/n.
 */
export function divideSegmentInternal(A: Vec2, B: Vec2, m: number, n: number): Vec2 {
  const denom = m + n;
  if (Math.abs(denom) < EPSILON) return midpoint(A, B);
  return {
    x: (n * A.x + m * B.x) / denom,
    y: (n * A.y + m * B.y) / denom,
  };
}

/**
 * MEB 11.2.1.2: External division point C on ray AB beyond B (m > n) or beyond A (m < n) with |CA|/|CB| = m/n.
 */
export function divideSegmentExternal(A: Vec2, B: Vec2, m: number, n: number): Vec2 {
  const denom = m - n;
  if (Math.abs(denom) < EPSILON) return { ...B };
  return {
    x: (m * B.x - n * A.x) / denom,
    y: (m * B.y - n * A.y) / denom,
  };
}

/**
 * MEB 11.2.1.3: Slope m = (y2 - y1) / (x2 - x1), or null for vertical line.
 */
export function lineSlope(A: Vec2, B: Vec2): number | null {
  const dx = B.x - A.x;
  if (Math.abs(dx) < EPSILON) return null;
  return (B.y - A.y) / dx;
}

export function areSlopesPerpendicular(m1: number | null, m2: number | null, tol = 1e-6): boolean {
  if (m1 === null && m2 !== null) return Math.abs(m2) < tol;
  if (m2 === null && m1 !== null) return Math.abs(m1) < tol;
  if (m1 === null || m2 === null) return false;
  return Math.abs(m1 * m2 + 1) < tol;
}

/**
 * MEB 11.2.1.4: Exact Euclidean distance from P(x0, y0) to line ax + by + c = 0.
 */
export function pointToAnalyticLineDistance(P: Vec2, a: number, b: number, c: number): number {
  const norm = Math.hypot(a, b);
  if (norm < EPSILON) return 0;
  return Math.abs(a * P.x + b * P.y + c) / norm;
}

export function footOnAnalyticLine(P: Vec2, a: number, b: number, c: number): Vec2 {
  const normSq = a * a + b * b;
  if (normSq < EPSILON) return { ...P };
  const factor = (a * P.x + b * P.y + c) / normSq;
  return {
    x: P.x - a * factor,
    y: P.y - b * factor,
  };
}

export function parallelLinesDistance(a: number, b: number, c1: number, c2: number): number {
  const norm = Math.hypot(a, b);
  if (norm < EPSILON) return 0;
  return Math.abs(c1 - c2) / norm;
}

/**
 * MEB 11.5.3.1: Exact tangent touch points T1, T2 from external point P to circle (O, r).
 * Guarantees |PT1| === |PT2| and OT1 ⊥ PT1 (< 1e-6).
 */
export function circleExternalTangentPoints(O: Vec2, r: number, P: Vec2): [Vec2, Vec2] | null {
  const dx = P.x - O.x;
  const dy = P.y - O.y;
  const d = Math.hypot(dx, dy);
  if (d <= r + 1e-4) return null;
  const baseAngle = Math.atan2(dy, dx);
  const alpha = Math.acos(Math.max(-1, Math.min(1, r / d)));
  const t1: Vec2 = {
    x: O.x + r * Math.cos(baseAngle + alpha),
    y: O.y + r * Math.sin(baseAngle + alpha),
  };
  const t2: Vec2 = {
    x: O.x + r * Math.cos(baseAngle - alpha),
    y: O.y + r * Math.sin(baseAngle - alpha),
  };
  return t1.y >= t2.y ? [t1, t2] : [t2, t1];
}

/**
 * MEB 11.5.2.1-b: Circumcircle radius R via Law of Sines (a / sin(A) = 2R).
 */
export function circumradiusFromTriangle(A: Vec2, B: Vec2, C: Vec2): number {
  const O = circumcenter(A, B, C);
  return dist(O, A);
}

/**
 * MEB 11.5.4.1: Circular sector & arc metrics + Archimedes regular n-gon approximation.
 */
export function circularSectorMetrics(radius: number, angleDegrees: number, archimedesSides?: number): {
  radius: number;
  angleDeg: number;
  arcLength: number;
  sectorArea: number;
  fullCircumference: number;
  fullArea: number;
  archimedesSides?: number;
  archimedesArea?: number;
} {
  const r = Math.max(0.1, radius);
  const deg = Math.max(1, Math.min(360, angleDegrees));
  const fullCircumference = 2 * Math.PI * r;
  const fullArea = Math.PI * r * r;
  const frac = deg / 360;
  const archimedesArea = archimedesSides
    ? 0.5 * archimedesSides * r * r * Math.sin((2 * Math.PI) / archimedesSides)
    : undefined;
  return {
    radius: r,
    angleDeg: deg,
    arcLength: frac * fullCircumference,
    sectorArea: frac * fullArea,
    fullCircumference,
    fullArea,
    archimedesSides,
    archimedesArea,
  };
}

// =============================================================================
// GRADE 12 ANALYTIC TRANSFORMATIONS (12.4.1) & ANALYTIC CIRCLE (12.7.1)
// =============================================================================

export function translatePoint(P: Vec2, dx: number, dy: number): Vec2 {
  return { x: P.x + dx, y: P.y + dy };
}

export function rotatePointOrigin(P: Vec2, angleDegrees: number): Vec2 {
  const rad = degToRad(angleDegrees);
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  const rx = P.x * c - P.y * s;
  const ry = P.x * s + P.y * c;
  return {
    x: Math.abs(rx) < 1e-10 ? 0 : rx,
    y: Math.abs(ry) < 1e-10 ? 0 : ry,
  };
}

export function reflectPointAcrossPoint(P: Vec2, M: Vec2): Vec2 {
  return {
    x: 2 * M.x - P.x,
    y: 2 * M.y - P.y,
  };
}

export function reflectPointAcrossLine(P: Vec2, a: number, b: number, c: number): Vec2 {
  const foot = footOnAnalyticLine(P, a, b, c);
  return {
    x: 2 * foot.x - P.x,
    y: 2 * foot.y - P.y,
  };
}

/**
 * MEB 12.4.1.1: Reflection of line ax + by + c = 0 across point M(x0, y0).
 * Result is parallel line ax + by + c' = 0 where c' = -2(a*x0 + b*y0) - c.
 */
export function reflectLineAcrossPoint(a: number, b: number, c: number, M: Vec2): { a: number; b: number; c: number } {
  return {
    a,
    b,
    c: -2 * (a * M.x + b * M.y) - c,
  };
}

export function generalCircleFromStandard(cx: number, cy: number, r: number): { D: number; E: number; F: number } {
  return {
    D: -2 * cx,
    E: -2 * cy,
    F: cx * cx + cy * cy - r * r,
  };
}

/**
 * MEB 12.7.1.1: Analyzes x^2 + y^2 + Dx + Ey + F = 0.
 * delta = D^2 + E^2 - 4F (>0 circle, =0 point, <0 empty set).
 */
export function analyzeGeneralCircle(D: number, E: number, F: number): {
  discriminant: number;
  kind: 'circle' | 'point' | 'empty';
  center: Vec2;
  radius: number | null;
} {
  const discriminant = D * D + E * E - 4 * F;
  const center: Vec2 = { x: -D / 2, y: -E / 2 };
  if (Math.abs(discriminant) < EPSILON) {
    return { discriminant: 0, kind: 'point', center, radius: 0 };
  }
  if (discriminant < 0) {
    return { discriminant, kind: 'empty', center, radius: null };
  }
  return { discriminant, kind: 'circle', center, radius: 0.5 * Math.sqrt(discriminant) };
}

/**
 * MEB 12.7.1.2: Exact analytic line ax + by + c = 0 vs circle (center, r).
 */
export function lineCircleRelation(
  center: Vec2,
  r: number,
  a: number,
  b: number,
  c: number
): {
  distance: number;
  foot: Vec2;
  relation: 'secant' | 'tangent' | 'external';
  intersections: Vec2[];
  chordLength: number;
} {
  const norm = Math.hypot(a, b);
  const foot = footOnAnalyticLine(center, a, b, c);
  const distance = pointToAnalyticLineDistance(center, a, b, c);

  if (Math.abs(distance - r) <= 1e-4) {
    return {
      distance,
      foot,
      relation: 'tangent',
      intersections: [foot],
      chordLength: 0,
    };
  }
  if (distance > r) {
    return {
      distance,
      foot,
      relation: 'external',
      intersections: [],
      chordLength: 0,
    };
  }
  const halfChord = Math.sqrt(Math.max(0, r * r - distance * distance));
  const dir: Vec2 = norm > EPSILON ? { x: -b / norm, y: a / norm } : { x: 1, y: 0 };
  const k1: Vec2 = { x: foot.x + dir.x * halfChord, y: foot.y + dir.y * halfChord };
  const k2: Vec2 = { x: foot.x - dir.x * halfChord, y: foot.y - dir.y * halfChord };
  return {
    distance,
    foot,
    relation: 'secant',
    intersections: [k1, k2],
    chordLength: 2 * halfChord,
  };
}

export function triangleTypeByAngles(A: Vec2, B: Vec2, C: Vec2, rightTolDeg = 0.8): 'dar' | 'dik' | 'geniş' {
  const angles = triangleAngles(A, B, C);
  const maxAngle = Math.max(...angles);
  if (Math.abs(maxAngle - 90) <= rightTolDeg) return 'dik';
  return maxAngle > 90 ? 'geniş' : 'dar';
}

export function footOfPerpendicular(P: Vec2, lineA: Vec2, lineB: Vec2): Vec2 {
  const ab = sub(lineB, lineA);
  const lenSq = dot(ab, ab);
  if (lenSq < EPSILON) return { ...lineA };
  const t = dot(sub(P, lineA), ab) / lenSq;
  return add(lineA, scale(ab, t));
}

export function pointToLineDistance(P: Vec2, lineA: Vec2, lineB: Vec2): number {
  const foot = footOfPerpendicular(P, lineA, lineB);
  return dist(P, foot);
}

export function lineIntersection(a1: Vec2, a2: Vec2, b1: Vec2, b2: Vec2): Vec2 | null {
  const r = sub(a2, a1);
  const s = sub(b2, b1);
  const denom = cross(r, s);
  if (Math.abs(denom) < EPSILON) return null;
  const t = cross(sub(b1, a1), s) / denom;
  return add(a1, scale(r, t));
}

export function centroid(A: Vec2, B: Vec2, C: Vec2): Vec2 {
  return {
    x: (A.x + B.x + C.x) / 3,
    y: (A.y + B.y + C.y) / 3,
  };
}

export function incenter(A: Vec2, B: Vec2, C: Vec2): Vec2 {
  const a = dist(B, C);
  const b = dist(A, C);
  const c = dist(A, B);
  const p = a + b + c;
  if (p < EPSILON) return { ...A };
  return {
    x: (a * A.x + b * B.x + c * C.x) / p,
    y: (a * A.y + b * B.y + c * C.y) / p,
  };
}

export function circumcenter(A: Vec2, B: Vec2, C: Vec2): Vec2 {
  const d = 2 * (A.x * (B.y - C.y) + B.x * (C.y - A.y) + C.x * (A.y - B.y));
  if (Math.abs(d) < EPSILON) return centroid(A, B, C);
  const aSq = A.x * A.x + A.y * A.y;
  const bSq = B.x * B.x + B.y * B.y;
  const cSq = C.x * C.x + C.y * C.y;
  return {
    x: (aSq * (B.y - C.y) + bSq * (C.y - A.y) + cSq * (A.y - B.y)) / d,
    y: (aSq * (C.x - B.x) + bSq * (A.x - C.x) + cSq * (B.x - A.x)) / d,
  };
}

export function orthocenter(A: Vec2, B: Vec2, C: Vec2): Vec2 {
  const footA = footOfPerpendicular(A, B, C);
  const footB = footOfPerpendicular(B, A, C);
  return lineIntersection(A, footA, B, footB) ?? centroid(A, B, C);
}

/**
 * Internal angle bisector foot D on [BC] satisfying |BD|/|DC| = |AB|/|AC|.
 */
export function internalAngleBisectorFoot(A: Vec2, B: Vec2, C: Vec2): Vec2 {
  const c = dist(A, B);
  const b = dist(A, C);
  if (b + c < EPSILON) return midpoint(B, C);
  const t = c / (b + c);
  return lerp(B, C, t);
}

/**
 * External angle bisector foot E on line BC (when |AB| != |AC|).
 */
export function externalAngleBisectorFoot(A: Vec2, B: Vec2, C: Vec2): Vec2 {
  const c = dist(A, B);
  const b = dist(A, C);
  if (Math.abs(c - b) < 0.05) {
    // Nearly isosceles: place far along BC direction safely
    const dir = normalize(sub(C, B));
    return add(C, scale(dir, 5));
  }
  // |EB|/|EC| = c/b => E = (b*B - c*C) / (b - c)
  return {
    x: (b * B.x - c * C.x) / (b - c),
    y: (b * B.y - c * C.y) / (b - c),
  };
}

/**
 * Circle-circle intersection (returns upper intersection first, if any).
 */
export function circleCircleIntersection(c1: Vec2, r1: number, c2: Vec2, r2: number): [Vec2, Vec2] | null {
  const d = dist(c1, c2);
  if (d < EPSILON || d > r1 + r2 + EPSILON || d < Math.abs(r1 - r2) - EPSILON) {
    return null;
  }
  const clampedD = Math.max(EPSILON, d);
  const a = (r1 * r1 - r2 * r2 + clampedD * clampedD) / (2 * clampedD);
  const hSq = Math.max(0, r1 * r1 - a * a);
  const h = Math.sqrt(hSq);
  const xm = c1.x + (a * (c2.x - c1.x)) / clampedD;
  const ym = c1.y + (a * (c2.y - c1.y)) / clampedD;
  const rx = (-(c2.y - c1.y) * h) / clampedD;
  const ry = ((c2.x - c1.x) * h) / clampedD;
  const p1: Vec2 = { x: xm + rx, y: ym + ry };
  const p2: Vec2 = { x: xm - rx, y: ym - ry };
  return p1.y >= p2.y ? [p1, p2] : [p2, p1];
}

/**
 * Constructs an exact right triangle with hypotenuse segments p and k (Euclid theorem).
 * B=(0,0), H=(p,0), C=(p+k,0), A=(p, sqrt(p*k)).
 */
export function constructEuclidTriangle(p: number, k: number): {
  A: Vec2;
  B: Vec2;
  C: Vec2;
  H: Vec2;
  h: number;
  b: number;
  a: number;
  c: number;
} {
  const h = Math.sqrt(p * k);
  const c = p + k;
  const b = Math.sqrt(p * c);
  const a = Math.sqrt(k * c);
  return {
    B: { x: 0, y: 0 },
    H: { x: p, y: 0 },
    C: { x: c, y: 0 },
    A: { x: p, y: h },
    h,
    b,
    a,
    c,
  };
}

/**
 * MEB 9.4.4.4: Unit circle trigonometric ratios strictly for 0° <= theta <= 180°.
 */
export function unitCircleRatios(angleDegrees: number): {
  angleDeg: number;
  point: Vec2;
  cosVal: number;
  sinVal: number;
  tanVal: number | null;
  cotVal: number | null;
} {
  const clamped = Math.max(0, Math.min(180, angleDegrees));
  const rad = degToRad(clamped);
  const rawCos = Math.cos(rad);
  const rawSin = Math.sin(rad);
  const cosVal = Math.abs(rawCos) < 1e-10 ? 0 : rawCos;
  const sinVal = Math.abs(rawSin) < 1e-10 ? 0 : rawSin;
  const tanVal = Math.abs(cosVal) < 1e-9 ? null : sinVal / cosVal;
  const cotVal = Math.abs(sinVal) < 1e-9 ? null : cosVal / sinVal;
  return {
    angleDeg: clamped,
    point: { x: cosVal, y: sinVal },
    cosVal,
    sinVal,
    tanVal,
    cotVal,
  };
}

/**
 * Square erected on segment [P1, P2] on the requested side (used for Pythagoras visual proof).
 */
export function squareVerticesOnSegment(p1: Vec2, p2: Vec2, side: 'left' | 'right'): [Vec2, Vec2, Vec2, Vec2] {
  const v = sub(p2, p1);
  const perpVec: Vec2 = side === 'left' ? { x: -v.y, y: v.x } : { x: v.y, y: -v.x };
  const p3 = add(p2, perpVec);
  const p4 = add(p1, perpVec);
  return [p1, p2, p3, p4];
}

// --- Isotropic World <-> SVG Viewport Transform (Guarantees scaleX === scaleY) ---

export interface ViewportTransform {
  width: number;
  height: number;
  scale: number; // Identical for X and Y
  offsetX: number;
  offsetY: number;
  worldToScreen: (p: Vec2) => Vec2;
  screenToWorld: (p: Vec2) => Vec2;
  worldLengthToScreen: (d: number) => number;
}

export function createIsotropicViewport(
  viewBoxWorld: { minX: number; maxX: number; minY: number; maxY: number },
  svgWidth: number,
  svgHeight: number,
  paddingPx = 36
): ViewportTransform {
  const worldW = Math.max(EPSILON, viewBoxWorld.maxX - viewBoxWorld.minX);
  const worldH = Math.max(EPSILON, viewBoxWorld.maxY - viewBoxWorld.minY);
  const availW = Math.max(10, svgWidth - paddingPx * 2);
  const availH = Math.max(10, svgHeight - paddingPx * 2);
  const uniformScale = Math.min(availW / worldW, availH / worldH);

  const worldCenterX = (viewBoxWorld.minX + viewBoxWorld.maxX) / 2;
  const worldCenterY = (viewBoxWorld.minY + viewBoxWorld.maxY) / 2;
  const offsetX = svgWidth / 2 - worldCenterX * uniformScale;
  const offsetY = svgHeight / 2 + worldCenterY * uniformScale;

  return {
    width: svgWidth,
    height: svgHeight,
    scale: uniformScale,
    offsetX,
    offsetY,
    worldToScreen: (p: Vec2) => ({
      x: offsetX + p.x * uniformScale,
      y: offsetY - p.y * uniformScale,
    }),
    screenToWorld: (p: Vec2) => ({
      x: (p.x - offsetX) / uniformScale,
      y: (offsetY - p.y) / uniformScale,
    }),
    worldLengthToScreen: (d: number) => d * uniformScale,
  };
}

// --- Constraint Solver ---

function clampPoint(p: Vec2, bounds?: { minX: number; maxX: number; minY: number; maxY: number }): Vec2 {
  if (!bounds) return p;
  return {
    x: Math.max(bounds.minX, Math.min(bounds.maxX, p.x)),
    y: Math.max(bounds.minY, Math.min(bounds.maxY, p.y)),
  };
}

function projectOntoSegment(p: Vec2, a: Vec2, b: Vec2, minT = 0.08, maxT = 0.92): Vec2 {
  const ab = sub(b, a);
  const lSq = dot(ab, ab);
  if (lSq < EPSILON) return { ...a };
  const rawT = dot(sub(p, a), ab) / lSq;
  const t = Math.max(minT, Math.min(maxT, rawT));
  return lerp(a, b, t);
}

function projectOntoCircle(p: Vec2, center: Vec2, radius: number, minDeg = 0, maxDeg = 360): Vec2 {
  let deg = radToDeg(Math.atan2(p.y - center.y, p.x - center.x));
  if (deg < 0) deg += 360;
  // Snap cleanly inside [minDeg, maxDeg] when restricting (e.g. 0°..180° upper semicircle)
  if (maxDeg <= 180 && deg > 180) {
    deg = deg > 270 ? minDeg : maxDeg;
  } else {
    deg = Math.max(minDeg, Math.min(maxDeg, deg));
  }
  const rad = degToRad(deg);
  return {
    x: center.x + radius * Math.cos(rad),
    y: center.y + radius * Math.sin(rad),
  };
}

function solveSinglePoint(
  def: GeoPointDef,
  rawPosition: Vec2,
  resolved: Record<string, Vec2>,
  sliders: Record<string, number>,
  viewBoxWorld: SceneDefinition['viewBoxWorld']
): Vec2 {
  const c: PointConstraint = def.constraint;
  switch (c.kind) {
    case 'fixed':
      return { ...def.initial };
    case 'free':
      return clampPoint(rawPosition, c.bounds ?? {
        minX: viewBoxWorld.minX + 0.4,
        maxX: viewBoxWorld.maxX - 0.4,
        minY: viewBoxWorld.minY + 0.4,
        maxY: viewBoxWorld.maxY - 0.4,
      });
    case 'horizontal_line':
      return {
        x: Math.max(c.minX, Math.min(c.maxX, rawPosition.x)),
        y: c.y,
      };
    case 'on_segment': {
      const a = resolved[c.from];
      const b = resolved[c.to];
      if (!a || !b) return rawPosition;
      if (def.draggable) {
        return projectOntoSegment(rawPosition, a, b, c.minT ?? 0.08, c.maxT ?? 0.92);
      }
      return lerp(a, b, c.t);
    }
    case 'on_circle': {
      const center = resolved[c.center];
      if (!center) return rawPosition;
      return projectOntoCircle(rawPosition, center, c.radius, c.minDeg ?? 0, c.maxDeg ?? 360);
    }
    case 'midpoint': {
      const p1 = resolved[c.p1];
      const p2 = resolved[c.p2];
      return p1 && p2 ? midpoint(p1, p2) : rawPosition;
    }
    case 'foot_of_perpendicular': {
      const p = resolved[c.from];
      const a = resolved[c.lineA];
      const b = resolved[c.lineB];
      return p && a && b ? footOfPerpendicular(p, a, b) : rawPosition;
    }
    case 'centroid': {
      const [idA, idB, idC] = c.vertices;
      const A = resolved[idA];
      const B = resolved[idB];
      const C = resolved[idC];
      return A && B && C ? centroid(A, B, C) : rawPosition;
    }
    case 'incenter': {
      const [idA, idB, idC] = c.vertices;
      const A = resolved[idA];
      const B = resolved[idB];
      const C = resolved[idC];
      return A && B && C ? incenter(A, B, C) : rawPosition;
    }
    case 'circumcenter': {
      const [idA, idB, idC] = c.vertices;
      const A = resolved[idA];
      const B = resolved[idB];
      const C = resolved[idC];
      return A && B && C ? circumcenter(A, B, C) : rawPosition;
    }
    case 'orthocenter': {
      const [idA, idB, idC] = c.vertices;
      const A = resolved[idA];
      const B = resolved[idB];
      const C = resolved[idC];
      return A && B && C ? orthocenter(A, B, C) : rawPosition;
    }
    case 'angle_bisector_foot': {
      const A = resolved[c.vertex];
      const B = resolved[c.oppA];
      const C = resolved[c.oppB];
      return A && B && C ? internalAngleBisectorFoot(A, B, C) : rawPosition;
    }
    case 'external_bisector_foot': {
      const A = resolved[c.vertex];
      const B = resolved[c.oppA];
      const C = resolved[c.oppB];
      return A && B && C ? externalAngleBisectorFoot(A, B, C) : rawPosition;
    }
    case 'thales_parallel': {
      const A = resolved[c.apex];
      const B = resolved[c.baseA];
      const C = resolved[c.baseB];
      const ref = resolved[c.ratioFromPoint];
      if (!A || !B || !C || !ref) return rawPosition;
      const ab = sub(B, A);
      const t = dot(sub(ref, A), ab) / Math.max(EPSILON, dot(ab, ab));
      const clampedT = Math.max(0.15, Math.min(0.85, t));
      return c.onSide === 'left' ? lerp(A, B, clampedT) : lerp(A, C, clampedT);
    }
    case 'line_intersection': {
      const a1 = resolved[c.a1];
      const a2 = resolved[c.a2];
      const b1 = resolved[c.b1];
      const b2 = resolved[c.b2];
      if (!a1 || !a2 || !b1 || !b2) return rawPosition;
      return lineIntersection(a1, a2, b1, b2) ?? rawPosition;
    }
    case 'point_on_ray': {
      const O = resolved[c.origin];
      const T = resolved[c.through];
      if (!O || !T) return rawPosition;
      return add(O, scale(normalize(sub(T, O)), c.distance));
    }
    case 'scaled_copy': {
      const src = resolved[c.source];
      const org = resolved[c.origin];
      const k = sliders[c.scaleParam] ?? 1;
      if (!src || !org) return rawPosition;
      const rel = sub(src, org);
      return add(add(org, scale(rel, k)), c.offset);
    }
    case 'segment_division': {
      const a = resolved[c.p1];
      const b = resolved[c.p2];
      const t = sliders[c.ratioParam] ?? 0.5;
      if (!a || !b) return rawPosition;
      return lerp(a, b, t);
    }
    case 'line_normal_foot': {
      const p = resolved[c.from];
      if (!p) return rawPosition;
      return footOnAnalyticLine(p, c.a, c.b, c.c);
    }
    case 'circle_tangent_point': {
      const O = resolved[c.center];
      const P = resolved[c.externalPoint];
      if (!O || !P) return rawPosition;
      const pts = circleExternalTangentPoints(O, c.radius, P);
      if (!pts) return rawPosition;
      return c.branch === 'upper' ? pts[0] : pts[1];
    }
    case 'translated': {
      const src = resolved[c.source];
      if (!src) return rawPosition;
      return translatePoint(src, sliders[c.dxParam] ?? 0, sliders[c.dyParam] ?? 0);
    }
    case 'rotated_origin': {
      const src = resolved[c.source];
      if (!src) return rawPosition;
      return rotatePointOrigin(src, sliders[c.angleParam] ?? 0);
    }
    case 'reflected_line': {
      const src = resolved[c.source];
      if (!src) return rawPosition;
      return reflectPointAcrossLine(src, c.a, c.b, c.c);
    }
    case 'reflected_point': {
      const src = resolved[c.source];
      const ctr = resolved[c.center];
      if (!src || !ctr) return rawPosition;
      return reflectPointAcrossPoint(src, ctr);
    }
    default:
      return rawPosition;
  }
}

export function resolveScene(
  def: SceneDefinition,
  userOverrides: Record<string, Vec2> = {},
  sliderOverrides: Record<string, number> = {}
): ResolvedScene {
  const sliders: Record<string, number> = {};
  for (const s of def.sliders ?? []) {
    sliders[s.id] = sliderOverrides[s.id] ?? s.initial;
  }

  const points: Record<string, Vec2> = {};
  for (const pt of def.points) {
    points[pt.id] = userOverrides[pt.id] ? { ...userOverrides[pt.id] } : { ...pt.initial };
  }

  // Three-pass constraint resolution handles chained transformation compositions deterministically
  for (let pass = 0; pass < 3; pass++) {
    for (const pt of def.points) {
      points[pt.id] = solveSinglePoint(pt, points[pt.id], points, sliders, def.viewBoxWorld);
    }
  }

  const lengths: Record<string, number> = {};
  const angles: Record<string, number> = {};
  const areas: Record<string, number> = {};
  const perimeters: Record<string, number> = {};

  for (const obj of def.objects) {
    if (obj.type === 'segment') {
      const p1 = points[obj.from];
      const p2 = points[obj.to];
      if (p1 && p2) {
        lengths[obj.id] = dist(p1, p2);
      }
    } else if (obj.type === 'angle') {
      const [idA, idV, idC] = obj.points;
      const A = points[idA];
      const V = points[idV];
      const C = points[idC];
      if (A && V && C) {
        angles[obj.id] = angleDeg(A, V, C);
      }
    } else if (obj.type === 'polygon') {
      const verts = obj.vertices.map((id) => points[id]).filter(Boolean);
      if (verts.length >= 3) {
        areas[obj.id] = polygonArea(verts);
        perimeters[obj.id] = polygonPerimeter(verts);
      }
    }
  }

  let quadConvexity: ResolvedScene['quadConvexity'];
  if (def.quadConvexityPolygonId) {
    const poly = def.objects.find(
      (o) => o.type === 'polygon' && o.id === def.quadConvexityPolygonId
    );
    if (poly && poly.type === 'polygon') {
      const verts = poly.vertices.map((id) => points[id]).filter(Boolean);
      if (verts.length >= 4) {
        const interiorAngles = polygonInteriorAngles(verts);
        quadConvexity = {
          isConvex: isConvexPolygon(verts),
          interiorAngles,
          angleSum: interiorAngles.reduce((acc, v) => acc + v, 0),
          perimeter: polygonPerimeter(verts),
        };
      }
    }
  }

  let regularPolygon: ResolvedScene['regularPolygon'];
  if (def.regularPolygonMode) {
    const rawN = sliders[def.regularPolygonMode.sidesSliderId] ?? 6;
    const metrics = regularPolygonMetrics(rawN);
    regularPolygon = {
      ...metrics,
      vertices: regularPolygonVertices(metrics.n, 2.55, { x: 0, y: 0 }),
    };
  }

  let circularSector: ResolvedScene['circularSector'];
  if (def.circularSectorMode) {
    const cfg = def.circularSectorMode;
    const deg = sliders[cfg.angleSliderId] ?? 90;
    const archN = cfg.archimedesSidesSliderId ? sliders[cfg.archimedesSidesSliderId] : undefined;
    circularSector = circularSectorMetrics(cfg.radius, deg, archN);
  }

  let triangleInequality: ResolvedScene['triangleInequality'];
  if (def.triangleInequalityMode) {
    const cfg = def.triangleInequalityMode;
    const c = cfg.baseLength;
    const a = sliders[cfg.sideASliderId] ?? 3;
    const b = sliders[cfg.sideBSliderId] ?? 4;
    const baseLeft: Vec2 = { x: -c / 2, y: -1.2 };
    const baseRight: Vec2 = { x: c / 2, y: -1.2 };
    const inter = circleCircleIntersection(baseLeft, a, baseRight, b);
    const formsTriangle = isValidTriangle(a, b, c) && inter !== null;
    const leftTip = formsTriangle && inter ? inter[0] : { x: baseLeft.x + a * Math.cos(degToRad(26)), y: baseLeft.y + a * Math.sin(degToRad(26)) };
    const rightTip = formsTriangle && inter ? inter[0] : { x: baseRight.x - b * Math.cos(degToRad(26)), y: baseRight.y + b * Math.sin(degToRad(26)) };
    triangleInequality = {
      a,
      b,
      c,
      formsTriangle,
      leftTip,
      rightTip,
      intersection: formsTriangle && inter ? inter[0] : undefined,
      minValid: Math.abs(a - b),
      maxValid: a + b,
    };
  }

  let unitCircle: ResolvedScene['unitCircle'];
  if (def.unitCircleMode) {
    const p = points[def.unitCircleMode.pointId];
    const center = points[def.unitCircleMode.centerId];
    if (p && center) {
      let deg = radToDeg(Math.atan2(p.y - center.y, p.x - center.x));
      if (deg < 0) deg = 0;
      if (deg > 180) deg = 180;
      const ratios = unitCircleRatios(deg);
      unitCircle = {
        angleDeg: ratios.angleDeg,
        cosVal: ratios.cosVal,
        sinVal: ratios.sinVal,
        tanVal: ratios.tanVal,
        cotVal: ratios.cotVal,
      };
    }
  }

  let analyticCircle: ResolvedScene['analyticCircle'];
  if (def.analyticCircleMode) {
    const cfg = def.analyticCircleMode;
    const center = cfg.centerPointId && points[cfg.centerPointId]
      ? points[cfg.centerPointId]
      : cfg.fixedCenter ?? { x: 0, y: 0 };
    const r = cfg.radiusSliderId !== undefined
      ? Math.max(0.2, sliders[cfg.radiusSliderId] ?? 2.5)
      : cfg.fixedRadius ?? 2.5;
    const { D, E, F } = generalCircleFromStandard(center.x, center.y, r);
    const discriminant = D * D + E * E - 4 * F;

    let lineInfo: NonNullable<ResolvedScene['analyticCircle']>['line'];
    if (cfg.lineA !== undefined && cfg.lineB !== undefined) {
      const lineC = cfg.lineCSliderId !== undefined
        ? sliders[cfg.lineCSliderId] ?? 0
        : cfg.fixedLineC ?? 0;
      const rel = lineCircleRelation(center, r, cfg.lineA, cfg.lineB, lineC);
      lineInfo = {
        a: cfg.lineA,
        b: cfg.lineB,
        c: lineC,
        ...rel,
      };
    }

    analyticCircle = {
      cx: center.x,
      cy: center.y,
      r,
      D,
      E,
      F,
      discriminant,
      line: lineInfo,
    };
  }

  return {
    points,
    sliders,
    lengths,
    angles,
    areas,
    perimeters,
    quadConvexity,
    regularPolygon,
    circularSector,
    analyticCircle,
    triangleInequality,
    unitCircle,
  };
}

export function formatTrNumber(val: number, decimals = 1): string {
  const fixed = Math.abs(val) < 1e-9 ? 0 : val;
  const rounded = Number(fixed.toFixed(decimals));
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(decimals).replace('.', ',');
}
