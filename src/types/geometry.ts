export interface Vec2 {
  x: number;
  y: number;
}

export type PointConstraint =
  | { kind: 'free'; bounds?: { minX: number; maxX: number; minY: number; maxY: number } }
  | { kind: 'fixed' }
  | { kind: 'horizontal_line'; y: number; minX: number; maxX: number }
  | { kind: 'on_segment'; from: string; to: string; t: number; minT?: number; maxT?: number }
  | { kind: 'on_circle'; center: string; radius: number; minDeg?: number; maxDeg?: number }
  | { kind: 'midpoint'; p1: string; p2: string }
  | { kind: 'foot_of_perpendicular'; from: string; lineA: string; lineB: string }
  | { kind: 'centroid'; vertices: [string, string, string] }
  | { kind: 'incenter'; vertices: [string, string, string] }
  | { kind: 'circumcenter'; vertices: [string, string, string] }
  | { kind: 'orthocenter'; vertices: [string, string, string] }
  | { kind: 'angle_bisector_foot'; vertex: string; oppA: string; oppB: string }
  | { kind: 'external_bisector_foot'; vertex: string; oppA: string; oppB: string }
  | { kind: 'thales_parallel'; apex: string; baseA: string; baseB: string; onSide: 'left' | 'right'; ratioFromPoint: string }
  | { kind: 'line_intersection'; a1: string; a2: string; b1: string; b2: string }
  | { kind: 'point_on_ray'; origin: string; through: string; distance: number }
  | { kind: 'scaled_copy'; source: string; origin: string; scaleParam: string; offset: Vec2 }
  | { kind: 'segment_division'; p1: string; p2: string; ratioParam: string }
  | { kind: 'line_normal_foot'; from: string; a: number; b: number; c: number }
  | { kind: 'circle_tangent_point'; center: string; radius: number; externalPoint: string; branch: 'upper' | 'lower' }
  | { kind: 'translated'; source: string; dxParam: string; dyParam: string }
  | { kind: 'rotated_origin'; source: string; angleParam: string }
  | { kind: 'reflected_line'; source: string; a: number; b: number; c: number }
  | { kind: 'reflected_point'; source: string; center: string };

export interface GeoPointDef {
  id: string;
  label: string;
  initial: Vec2;
  constraint: PointConstraint;
  draggable?: boolean;
  hidden?: boolean;
  showCoordinates?: boolean;
  labelOffset?: Vec2;
  colorRole?: 'primary' | 'accent' | 'emerald' | 'amber' | 'rose' | 'muted';
}

export type GeoObjectDef =
  | {
      type: 'segment';
      id: string;
      from: string;
      to: string;
      label?: string;
      showLength?: boolean;
      lengthDecimals?: number;
      tickMarks?: 1 | 2 | 3;
      parallelArrows?: 1 | 2;
      style?: 'solid' | 'dashed' | 'dotted';
      colorRole?: 'primary' | 'accent' | 'emerald' | 'amber' | 'rose' | 'muted';
      strokeWidth?: number;
    }
  | {
      type: 'line';
      id: string;
      through: [string, string];
      label?: string;
      style?: 'solid' | 'dashed';
      colorRole?: 'primary' | 'accent' | 'emerald' | 'amber' | 'rose' | 'muted';
    }
  | {
      type: 'polygon';
      id: string;
      vertices: string[];
      showArea?: boolean;
      fillRole?: 'primary' | 'secondary' | 'emerald' | 'amber' | 'rose';
      fillOpacity?: number;
    }
  | {
      type: 'circle';
      id: string;
      center: string;
      radiusPoint?: string;
      radiusValue?: number;
      semicircleUpper?: boolean;
      style?: 'solid' | 'dashed';
      colorRole?: 'primary' | 'accent' | 'emerald' | 'amber' | 'rose' | 'muted';
    }
  | {
      type: 'angle';
      id: string;
      points: [string, string, string]; // [A, vertex B, C]
      showMeasure?: boolean;
      rightAngleSquare?: boolean;
      arcCount?: 1 | 2;
      radiusPx?: number;
      colorRole?: 'primary' | 'accent' | 'emerald' | 'amber' | 'rose' | 'muted';
    }
  | {
      type: 'square_on_segment';
      id: string;
      from: string;
      to: string;
      side: 'left' | 'right';
      label?: string;
      colorRole?: 'primary' | 'emerald' | 'amber' | 'rose';
    };

export interface SceneSliderDef {
  id: string;
  label: string;
  min: number;
  max: number;
  step: number;
  initial: number;
  unit?: string;
}

export interface TriangleInequalityWidgetConfig {
  baseLength: number;
  sideASliderId: string;
  sideBSliderId: string;
}

export interface CompassRulerConfig {
  enabled: boolean;
  allowedTools: Array<'select' | 'point' | 'ruler_segment' | 'compass_circle'>;
  instruction?: string;
}

export interface RegularPolygonWidgetConfig {
  sidesSliderId: string;
  showTriangulation?: boolean;
  showExteriorAngles?: boolean;
}

export type SpecialQuadType =
  | 'yamuk'
  | 'ikizkenar_yamuk'
  | 'dik_yamuk'
  | 'paralelkenar'
  | 'eskenar_dortgen'
  | 'dikdortgen'
  | 'kare'
  | 'deltoid';

export type SolidKind =
  | 'triangular_prism'
  | 'square_prism'
  | 'rectangular_prism'
  | 'hexagonal_prism'
  | 'triangular_pyramid'
  | 'square_pyramid'
  | 'hexagonal_pyramid'
  | 'right_cylinder'
  | 'right_cone'
  | 'sphere';

export interface Scene3DDefinition {
  id: string;
  solidKind: SolidKind;
  allowSolidSwitch?: boolean;
  allowedSolids?: SolidKind[];
  baseEdge: number; // a (or radius r for cylinder, cone, sphere)
  baseDepth?: number; // b (used for rectangular_prism)
  height: number; // h
  initialUnfold?: number; // 0..1
  showCrossSection?: boolean;
  allowDimensionSliders?: boolean;
  highlightPart?: 'base' | 'lateral' | 'height' | 'slant' | 'diagonal' | 'none';
}

export interface SolidNetFace {
  id: string;
  label: string;
  kind: 'base' | 'lateral';
  area: number;
}

export interface ResolvedSolidMetrics {
  solidKind: SolidKind;
  baseSides: 0 | 3 | 4 | 6;
  family: 'prism' | 'pyramid' | 'cylinder' | 'cone' | 'sphere';
  baseEdge: number;
  baseDepth: number;
  radius: number | null;
  height: number;
  basePerimeter: number;
  baseArea: number;
  apothem: number;
  slantHeight: number | null; // right pyramids and right cones
  lateralArea: number;
  totalSurfaceArea: number;
  volume: number;
  spaceDiagonal: number | null; // rectangular/square prisms
  netFaces: SolidNetFace[];
  unfoldProgress: number;
  crossSectionVisible: boolean;
}

export interface CircularSectorWidgetConfig {
  radius: number;
  angleSliderId: string;
  archimedesSidesSliderId?: string;
}

export interface AnalyticCircleWidgetConfig {
  centerPointId?: string;
  fixedCenter?: Vec2;
  radiusSliderId?: string;
  fixedRadius?: number;
  lineA?: number;
  lineB?: number;
  lineCSliderId?: string;
  fixedLineC?: number;
}

export interface SceneDefinition {
  id: string;
  viewBoxWorld: { minX: number; maxX: number; minY: number; maxY: number };
  showGrid?: boolean;
  showAxes?: boolean;
  allowDegenerate?: boolean;
  points: GeoPointDef[];
  objects: GeoObjectDef[];
  sliders?: SceneSliderDef[];
  triangleInequalityMode?: TriangleInequalityWidgetConfig;
  regularPolygonMode?: RegularPolygonWidgetConfig;
  circularSectorMode?: CircularSectorWidgetConfig;
  analyticCircleMode?: AnalyticCircleWidgetConfig;
  quadConvexityPolygonId?: string;
  unitCircleMode?: {
    pointId: string;
    centerId: string;
  };
  compassRuler?: CompassRulerConfig;
}

export interface ResolvedScene {
  points: Record<string, Vec2>;
  sliders: Record<string, number>;
  lengths: Record<string, number>;
  angles: Record<string, number>;
  areas: Record<string, number>;
  perimeters: Record<string, number>;
  quadConvexity?: {
    isConvex: boolean;
    interiorAngles: number[];
    angleSum: number;
    perimeter: number;
  };
  regularPolygon?: {
    n: number;
    vertices: Vec2[];
    interiorSum: number;
    oneInterior: number;
    oneExterior: number;
    exteriorSum: number;
    triangleCount: number;
  };
  circularSector?: {
    radius: number;
    angleDeg: number;
    arcLength: number;
    sectorArea: number;
    fullCircumference: number;
    fullArea: number;
    archimedesSides?: number;
    archimedesArea?: number;
  };
  analyticCircle?: {
    cx: number;
    cy: number;
    r: number;
    D: number;
    E: number;
    F: number;
    discriminant: number;
    line?: {
      a: number;
      b: number;
      c: number;
      distance: number;
      foot: Vec2;
      relation: 'secant' | 'tangent' | 'external';
      intersections: Vec2[];
      chordLength: number;
    };
  };
  triangleInequality?: {
    a: number;
    b: number;
    c: number;
    formsTriangle: boolean;
    leftTip: Vec2;
    rightTip: Vec2;
    intersection?: Vec2;
    minValid: number;
    maxValid: number;
  };
  unitCircle?: {
    angleDeg: number;
    cosVal: number;
    sinVal: number;
    tanVal: number | null;
    cotVal: number | null;
  };
}

export type StepPhase = 'explore' | 'formalize' | 'apply' | 'verify';

export interface VisualHintLayer {
  level: 1 | 2 | 3;
  highlightIds: string[];
  auxiliaryObjects?: GeoObjectDef[];
  promptLatex: string;
}

export interface ManipulativeCheckResult {
  passed: boolean;
  feedbackLatex: string;
  progressText?: string;
}

export interface ManipulativeQuestion {
  kind: 'manipulative_target';
  id: string;
  promptLatex: string;
  evaluate: (scene: ResolvedScene) => ManipulativeCheckResult;
  hints: [VisualHintLayer, VisualHintLayer, VisualHintLayer];
}

export interface Manipulative3DQuestion {
  kind: 'manipulative_3d_target';
  id: string;
  promptLatex: string;
  evaluate3D: (metrics: ResolvedSolidMetrics) => ManipulativeCheckResult;
  hints: [VisualHintLayer, VisualHintLayer, VisualHintLayer];
}

export interface GeneratedQuestionInstance {
  id: string;
  templateId: string;
  seed: number;
  kind: 'numeric' | 'choice';
  promptLatex: string;
  scene?: SceneDefinition;
  scene3D?: Scene3DDefinition;
  expectedNumeric?: number;
  numericTolerance?: number;
  expectedChoiceIndex?: number;
  choicesLatex?: string[];
  unit?: string;
  hints: [VisualHintLayer, VisualHintLayer, VisualHintLayer];
}

export interface ParametricQuestionRef {
  kind: 'parametric';
  id: string;
  templateId: string;
  defaultSeed: number;
}

export type EmbeddedQuestion = ManipulativeQuestion | Manipulative3DQuestion | ParametricQuestionRef;

export interface CulturalNote {
  title: string;
  context: string;
  summary: string;
}

export interface LessonStep {
  id: string;
  kazanimCode: string;
  phase: StepPhase;
  title: string;
  microPromptLatex: string;
  liveReadouts?: Array<{
    labelLatex: string;
    highlightId?: string;
    compute: (scene: ResolvedScene) => string;
  }>;
  liveReadouts3D?: Array<{
    labelLatex: string;
    compute: (metrics: ResolvedSolidMetrics) => string;
  }>;
  scene?: SceneDefinition;
  scene3D?: Scene3DDefinition;
  specialQuadExplorer?: boolean;
  question?: EmbeddedQuestion;
  culturalNote?: CulturalNote;
}

export interface KazanimDef {
  code: string;
  title: string;
  shortTitle: string;
  symbolsLatex: string;
  summary: string;
  steps: LessonStep[];
}

export interface UnitDef {
  id: string;
  grade: 9 | 10 | 11 | 12;
  code: string;
  title: string;
  hours: number;
  available: boolean;
  kazanimCodes: string[];
  kazanimlar: KazanimDef[];
  forbiddenNotes: string[];
  previewSummary?: string;
}

export type MasteryStatus = 'not_started' | 'exploring' | 'practiced' | 'mastered';

export interface KazanimProgress {
  status: MasteryStatus;
  completedStepIds: string[];
  attempts: number;
  hintsUsed: number;
  verifyCorrectCount: number;
  lastVisitedAt: string;
}

export interface UserProgressState {
  version: 1;
  theme: 'light' | 'dark';
  kazanimProgress: Record<string, KazanimProgress>;
}

export interface CompassConstructionItem {
  id: string;
  kind: 'point' | 'segment' | 'circle';
  p1: Vec2;
  p2?: Vec2;
  radius?: number;
}
