import React, { useMemo, useState } from 'react';
import type { SceneDefinition, SpecialQuadType, Vec2 } from '../types/geometry';
import {
  angleDeg,
  buildSpecialQuadrilateral,
  dist,
  formatTrNumber,
  lineIntersection,
  resolveScene,
} from '../engine/geometryKernel';
import { GeometryStage2D } from './GeometryStage2D';

interface QuadMeta {
  id: SpecialQuadType;
  label: string;
  parent: string;
  summary: string;
  diagonalsNote: string;
}

const QUAD_HIERARCHY: QuadMeta[] = [
  {
    id: 'yamuk',
    label: 'Yamuk',
    parent: 'Dışbükey Dörtgen',
    summary: 'En az bir çift karşılıklı kenarı paraleldir: [AB] // [DC].',
    diagonalsNote: 'Yan kenarların komşu iç açıları toplamı 180° dir.',
  },
  {
    id: 'ikizkenar_yamuk',
    label: 'İkizkenar Yamuk',
    parent: 'Yamuk',
    summary: 'Paralel olmayan kenarları eşittir (|AD| = |BC|); taban açıları eşittir.',
    diagonalsNote: 'Köşegen uzunlukları birbirine eşittir: |AC| = |BD|.',
  },
  {
    id: 'dik_yamuk',
    label: 'Dik Yamuk',
    parent: 'Yamuk',
    summary: 'Yan kenarlardan biri paralel tabanlara diktir (m(A) = m(D) = 90°).',
    diagonalsNote: 'Dik yan kenar aynı zamanda yamuğun yüksekliğidir (h = |AD|).',
  },
  {
    id: 'paralelkenar',
    label: 'Paralelkenar',
    parent: 'Yamuk',
    summary: 'Karşılıklı iki çift kenarı da paralel ve eşittir; karşılıklı açılar eşittir.',
    diagonalsNote: 'Köşegenler birbirini ortalar (|AE| = |EC|, |BE| = |ED|).',
  },
  {
    id: 'eskenar_dortgen',
    label: 'Eşkenar Dörtgen',
    parent: 'Paralelkenar',
    summary: 'Tüm kenarları eşittir; paralelkenarın tüm özelliklerini taşır.',
    diagonalsNote: 'Köşegenler dik kesişir, birbirini ortalar ve açıortaydır.',
  },
  {
    id: 'dikdortgen',
    label: 'Dikdörtgen',
    parent: 'Paralelkenar',
    summary: 'Tüm iç açıları 90° olan paralelkenardır.',
    diagonalsNote: 'Köşegenler eşit uzunlukta olup birbirini ortalar.',
  },
  {
    id: 'kare',
    label: 'Kare',
    parent: 'Eşkenar Dörtgen ∩ Dikdörtgen',
    summary: 'Hem eşkenar dörtgen hem dikdörtgendir: 4 kenar eşit, 4 açı 90°.',
    diagonalsNote: 'Köşegenler eşit, dik kesişir, birbirini ortalar ve 45° açıortaydır.',
  },
  {
    id: 'deltoid',
    label: 'Deltoid',
    parent: 'İki İkizkenar Üçgen',
    summary: 'Tabanları ortak iki ikizkenar üçgenin birleşimidir (|AB|=|AD|, |CB|=|CD|).',
    diagonalsNote: 'Köşegenler dik kesişir; simetri ekseni [AC] diğer köşegen [BD]’yi ortalar.',
  },
];

export const SpecialQuadExplorer: React.FC = () => {
  const [quadType, setQuadType] = useState<SpecialQuadType>('paralelkenar');
  const [showDiagonals, setShowDiagonals] = useState(true);
  const [sliderValues, setSliderValues] = useState<Record<string, number>>({
    a: 6,
    c: 3.4,
    h: 3.2,
    tilt: 64,
  });

  const meta = QUAD_HIERARCHY.find((q) => q.id === quadType) ?? QUAD_HIERARCHY[0];

  const { scene, quadData } = useMemo(() => {
    const a = sliderValues.a ?? 6;
    const c = sliderValues.c ?? 3.4;
    const h = sliderValues.h ?? 3.2;
    const tilt = sliderValues.tilt ?? 64;
    const data = buildSpecialQuadrilateral(quadType, { a, c, h, tiltDeg: tilt });
    const E: Vec2 = lineIntersection(data.A, data.C, data.B, data.D) ?? { x: 0, y: 0 };

    const isTrapezoidFamily = quadType !== 'deltoid';
    const isParallelogramFamily =
      quadType === 'paralelkenar' ||
      quadType === 'eskenar_dortgen' ||
      quadType === 'dikdortgen' ||
      quadType === 'kare';
    const allSidesEqual = quadType === 'eskenar_dortgen' || quadType === 'kare';
    const allRightAngles = quadType === 'dikdortgen' || quadType === 'kare';
    const perpDiagonals =
      quadType === 'eskenar_dortgen' || quadType === 'kare' || quadType === 'deltoid';

    const sliders: SceneDefinition['sliders'] = [
      { id: 'a', label: quadType === 'kare' || quadType === 'eskenar_dortgen' ? 'Kenar (a)' : 'Alt Taban / Genişlik (a)', min: 3.5, max: 7.5, step: 0.5, initial: 6, unit: 'br' },
    ];
    if (quadType === 'yamuk' || quadType === 'ikizkenar_yamuk' || quadType === 'dik_yamuk') {
      sliders.push({ id: 'c', label: 'Üst Taban (c)', min: 2, max: 5, step: 0.5, initial: 3.4, unit: 'br' });
    }
    if (quadType !== 'kare' && quadType !== 'eskenar_dortgen') {
      sliders.push({ id: 'h', label: 'Yükseklik (h)', min: 2, max: 4.5, step: 0.5, initial: 3.2, unit: 'br' });
    }
    if (quadType === 'paralelkenar' || quadType === 'eskenar_dortgen') {
      sliders.push({ id: 'tilt', label: 'İç Açı (α)', min: 45, max: 88, step: 1, initial: 64, unit: '°' });
    }

    const built: SceneDefinition = {
      id: `special_quad_${quadType}`,
      viewBoxWorld: { minX: -5.4, maxX: 5.4, minY: -3.6, maxY: 3.8 },
      showGrid: true,
      sliders,
      points: [
        { id: 'A', label: 'A', initial: data.A, constraint: { kind: 'fixed' }, labelOffset: { x: -12, y: 16 } },
        { id: 'B', label: 'B', initial: data.B, constraint: { kind: 'fixed' }, labelOffset: { x: 12, y: 16 } },
        { id: 'C', label: 'C', initial: data.C, constraint: { kind: 'fixed' }, labelOffset: { x: 12, y: -12 } },
        { id: 'D', label: 'D', initial: data.D, constraint: { kind: 'fixed' }, labelOffset: { x: -12, y: -12 } },
        { id: 'E', label: 'E', initial: E, constraint: { kind: 'fixed' }, hidden: !showDiagonals, colorRole: 'amber', labelOffset: { x: 0, y: -12 } },
      ],
      objects: [
        { type: 'polygon', id: 'quad_main', vertices: ['A', 'B', 'C', 'D'], showArea: true, fillRole: 'primary', fillOpacity: 0.1 },
        {
          type: 'segment',
          id: 's_AB',
          from: 'A',
          to: 'B',
          showLength: true,
          parallelArrows: isTrapezoidFamily ? 1 : undefined,
          tickMarks: allSidesEqual ? 1 : isParallelogramFamily ? 1 : quadType === 'deltoid' ? 1 : undefined,
          colorRole: 'primary',
        },
        {
          type: 'segment',
          id: 's_BC',
          from: 'B',
          to: 'C',
          showLength: true,
          parallelArrows: isParallelogramFamily ? 2 : undefined,
          tickMarks: allSidesEqual
            ? 1
            : isParallelogramFamily || quadType === 'ikizkenar_yamuk' || quadType === 'deltoid'
            ? 2
            : undefined,
          colorRole: 'primary',
        },
        {
          type: 'segment',
          id: 's_CD',
          from: 'C',
          to: 'D',
          showLength: true,
          parallelArrows: isTrapezoidFamily ? 1 : undefined,
          tickMarks: allSidesEqual ? 1 : isParallelogramFamily ? 1 : quadType === 'deltoid' ? 2 : undefined,
          colorRole: 'primary',
        },
        {
          type: 'segment',
          id: 's_DA',
          from: 'D',
          to: 'A',
          showLength: true,
          parallelArrows: isParallelogramFamily ? 2 : undefined,
          tickMarks: allSidesEqual
            ? 1
            : isParallelogramFamily || quadType === 'ikizkenar_yamuk'
            ? 2
            : quadType === 'deltoid'
            ? 1
            : undefined,
          colorRole: 'primary',
        },
        { type: 'angle', id: 'ang_A', points: ['D', 'A', 'B'], showMeasure: true, rightAngleSquare: allRightAngles || quadType === 'dik_yamuk', colorRole: 'emerald' },
        { type: 'angle', id: 'ang_B', points: ['A', 'B', 'C'], showMeasure: true, rightAngleSquare: allRightAngles, colorRole: 'emerald' },
        { type: 'angle', id: 'ang_C', points: ['B', 'C', 'D'], showMeasure: true, rightAngleSquare: allRightAngles, colorRole: 'emerald' },
        { type: 'angle', id: 'ang_D', points: ['C', 'D', 'A'], showMeasure: true, rightAngleSquare: allRightAngles || quadType === 'dik_yamuk', colorRole: 'emerald' },
        ...(showDiagonals
          ? [
              { type: 'segment' as const, id: 'd_AC', from: 'A', to: 'C', style: 'dashed' as const, colorRole: 'amber' as const },
              { type: 'segment' as const, id: 'd_BD', from: 'B', to: 'D', style: 'dashed' as const, colorRole: 'rose' as const },
              {
                type: 'angle' as const,
                id: 'ang_diag',
                points: ['A', 'E', 'B'] as [string, string, string],
                showMeasure: true,
                rightAngleSquare: perpDiagonals,
                colorRole: 'amber' as const,
              },
            ]
          : []),
      ],
    };

    return { scene: built, quadData: data };
  }, [quadType, showDiagonals, sliderValues]);

  const resolved = useMemo(() => resolveScene(scene, {}, sliderValues), [scene, sliderValues]);

  const diagAC = dist(quadData.A, quadData.C);
  const diagBD = dist(quadData.B, quadData.D);
  const E = lineIntersection(quadData.A, quadData.C, quadData.B, quadData.D);
  const diagAngle = E ? angleDeg(quadData.A, E, quadData.B) : 0;

  return (
    <div className="flex flex-col gap-3 h-full">
      {/* Official MEB Hierarchy Selector Strip */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-medium text-slate-600 dark:text-slate-400">
            MEB Hiyerarşisi · Üst Sınıf: <span className="font-semibold text-slate-900 dark:text-slate-100">{meta.parent}</span>
          </div>
          <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={showDiagonals}
              onChange={(e) => setShowDiagonals(e.target.checked)}
              className="rounded accent-blue-700 dark:accent-sky-400"
            />
            Köşegenleri Göster
          </label>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {QUAD_HIERARCHY.map((q) => (
            <button
              key={q.id}
              type="button"
              onClick={() => setQuadType(q.id)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                quadType === q.id
                  ? 'bg-blue-700 dark:bg-sky-500 text-white dark:text-slate-950'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {q.label}
            </button>
          ))}
        </div>

        <div className="text-xs text-slate-600 dark:text-slate-300 flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
          <span>{meta.summary} {meta.diagonalsNote}</span>
          <span className="font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-400">
            |AC|={formatTrNumber(diagAC, 1)} · |BD|={formatTrNumber(diagBD, 1)} · Kesişim={formatTrNumber(diagAngle, 0)}° · Ç={formatTrNumber(quadData.perimeter, 1)}
          </span>
        </div>
      </div>

      <div className="flex-1">
        <GeometryStage2D
          scene={scene}
          resolved={resolved}
          userPointOverrides={{}}
          sliderValues={sliderValues}
          onPointDrag={() => {}}
          onSliderChange={(id, val) => setSliderValues((prev) => ({ ...prev, [id]: val }))}
          onResetScene={() => setSliderValues({ a: 6, c: 3.4, h: 3.2, tilt: 64 })}
        />
      </div>
    </div>
  );
};
