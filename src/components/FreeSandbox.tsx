import React, { useMemo, useState } from 'react';
import type { ResolvedSolidMetrics, Scene3DDefinition, SceneDefinition, Vec2 } from '../types/geometry';
import { computeRightSolidMetrics, formatTrNumber, resolveScene, triangleTypeByAngles } from '../engine/geometryKernel';
import { GeometryStage2D } from './GeometryStage2D';
import { GeometryStage3D } from './GeometryStage3D';
import { SpecialQuadExplorer } from './SpecialQuadExplorer';
import { MathText } from './MathText';

type SandboxPreset =
  | 'aux_centers'
  | 'pythagoras'
  | 'unit_circle'
  | 'special_quads'
  | 'solids_3d'
  | 'circle_analytic'
  | 'compass_lab';

const PRESET_LABELS: Record<SandboxPreset, string> = {
  aux_centers: 'Üçgen Merkezleri',
  pythagoras: 'Pisagor Kareleri',
  unit_circle: 'Birim Çember',
  special_quads: 'Özel Dörtgenler',
  solids_3d: '3D Katı Cisimler',
  circle_analytic: 'Çember Analitiği',
  compass_lab: 'Pergel-Cetvel',
};

const SANDBOX_3D_SCENE: Scene3DDefinition = {
  id: 'sandbox_3d_solids',
  solidKind: 'square_pyramid',
  allowSolidSwitch: true,
  baseEdge: 4,
  baseDepth: 3,
  height: 4.5,
  initialUnfold: 0,
  allowDimensionSliders: true,
};

export const FreeSandbox: React.FC = () => {
  const [preset, setPreset] = useState<SandboxPreset>('aux_centers');
  const [showCentroid, setShowCentroid] = useState(true);
  const [showIncenter, setShowIncenter] = useState(false);
  const [showCircumcenter, setShowCircumcenter] = useState(false);
  const [showOrthocenter, setShowOrthocenter] = useState(false);
  const [pointOverrides, setPointOverrides] = useState<Record<string, Vec2>>({});
  const [sliderValues, setSliderValues] = useState<Record<string, number>>({});
  const [metrics3D, setMetrics3D] = useState<ResolvedSolidMetrics>(() =>
    computeRightSolidMetrics('square_pyramid', 4, 4.5, 3)
  );

  const scene: SceneDefinition = useMemo(() => {
    if (preset === 'pythagoras') {
      return {
        id: 'sandbox_pythagoras',
        viewBoxWorld: { minX: -5.5, maxX: 6.5, minY: -5.0, maxY: 6.2 },
        showGrid: true,
        points: [
          { id: 'B', label: 'B', initial: { x: -1.5, y: -1.2 }, constraint: { kind: 'fixed' } },
          { id: 'A', label: 'A', initial: { x: -1.5, y: 1.8 }, constraint: { kind: 'free', bounds: { minX: -1.5, maxX: -1.5, minY: 0.2, maxY: 3.0 } }, draggable: true, colorRole: 'amber' },
          { id: 'C', label: 'C', initial: { x: 2.5, y: -1.2 }, constraint: { kind: 'horizontal_line', y: -1.2, minX: 0.2, maxX: 3.5 }, draggable: true, colorRole: 'emerald' },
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
      };
    }

    if (preset === 'unit_circle') {
      return {
        id: 'sandbox_unit_circle',
        viewBoxWorld: { minX: -1.5, maxX: 1.5, minY: -0.45, maxY: 1.45 },
        showAxes: true,
        showGrid: true,
        unitCircleMode: { pointId: 'P', centerId: 'O' },
        points: [
          { id: 'O', label: 'O', initial: { x: 0, y: 0 }, constraint: { kind: 'fixed' } },
          { id: 'X', label: 'A', initial: { x: 1, y: 0 }, constraint: { kind: 'fixed' } },
          { id: 'P', label: 'P', initial: { x: 0.707, y: 0.707 }, constraint: { kind: 'on_circle', center: 'O', radius: 1, minDeg: 0, maxDeg: 180 }, draggable: true, colorRole: 'amber', showCoordinates: true },
          { id: 'Px', label: '', initial: { x: 0.707, y: 0 }, constraint: { kind: 'foot_of_perpendicular', from: 'P', lineA: 'O', lineB: 'X' }, hidden: true },
        ],
        objects: [
          { type: 'circle', id: 'uc_semi', center: 'O', radiusValue: 1, semicircleUpper: true, colorRole: 'primary' },
          { type: 'segment', id: 's_OP', from: 'O', to: 'P', colorRole: 'amber', strokeWidth: 2.5 },
          { type: 'segment', id: 's_cos', from: 'O', to: 'Px', colorRole: 'primary', strokeWidth: 3 },
          { type: 'segment', id: 's_sin', from: 'Px', to: 'P', style: 'dashed', colorRole: 'emerald', strokeWidth: 2.5 },
          { type: 'angle', id: 'ang_alpha', points: ['X', 'O', 'P'], showMeasure: true, colorRole: 'amber' },
        ],
      };
    }

    if (preset === 'circle_analytic') {
      return {
        id: 'sandbox_circle_analytic',
        viewBoxWorld: { minX: -7.5, maxX: 7.5, minY: -5.5, maxY: 5.5 },
        showAxes: true,
        showGrid: true,
        sliders: [
          { id: 'r', label: 'Yarıçap r', min: 1.5, max: 4.5, step: 0.5, initial: 3, unit: ' br' },
          { id: 'c', label: 'Doğru sabiti c (3x+4y+c=0)', min: -25, max: 25, step: 1, initial: -10 },
        ],
        analyticCircleMode: {
          centerId: 'M',
          radiusSliderId: 'r',
          defaultRadius: 3,
          lineA: 3,
          lineB: 4,
          lineCSliderId: 'c',
          defaultLineC: -10,
        },
        points: [
          {
            id: 'M',
            label: 'M',
            initial: { x: 0, y: 0 },
            constraint: { kind: 'free', bounds: { minX: -3, maxX: 3, minY: -2.5, maxY: 2.5 } },
            draggable: true,
            colorRole: 'amber',
            showCoordinates: true,
          },
        ],
        objects: [],
      };
    }

    if (preset === 'compass_lab') {
      return {
        id: 'sandbox_compass',
        viewBoxWorld: { minX: -6, maxX: 6, minY: -4, maxY: 4 },
        showGrid: true,
        compassRuler: { enabled: true, allowedTools: ['select', 'point', 'ruler_segment', 'compass_circle'] },
        points: [
          { id: 'A', label: 'A', initial: { x: -2.5, y: 0 }, constraint: { kind: 'free' }, draggable: true, colorRole: 'amber' },
          { id: 'B', label: 'B', initial: { x: 2.5, y: 0 }, constraint: { kind: 'free' }, draggable: true, colorRole: 'amber' },
        ],
        objects: [
          { type: 'segment', id: 's_AB', from: 'A', to: 'B', showLength: true, colorRole: 'primary' },
        ],
      };
    }

    // Default: aux_centers (G, I, O, H live toggleable triangle lab)
    return {
      id: 'sandbox_aux_centers',
      viewBoxWorld: { minX: -5.5, maxX: 5.5, minY: -3.4, maxY: 4.6 },
      showGrid: true,
      compassRuler: { enabled: true, allowedTools: ['select', 'point', 'ruler_segment', 'compass_circle'] },
      points: [
        { id: 'A', label: 'A', initial: { x: -0.7, y: 3.1 }, constraint: { kind: 'free', bounds: { minX: -4.4, maxX: 4.4, minY: 0.4, maxY: 4.1 } }, draggable: true, colorRole: 'amber' },
        { id: 'B', label: 'B', initial: { x: -3.4, y: -1.8 }, constraint: { kind: 'free', bounds: { minX: -4.8, maxX: -0.5, minY: -2.8, maxY: 0.2 } }, draggable: true, colorRole: 'amber' },
        { id: 'C', label: 'C', initial: { x: 3.6, y: -1.8 }, constraint: { kind: 'free', bounds: { minX: 0.5, maxX: 4.8, minY: -2.8, maxY: 0.2 } }, draggable: true, colorRole: 'amber' },
        { id: 'Mbc', label: '', initial: { x: 0, y: 0 }, constraint: { kind: 'midpoint', p1: 'B', p2: 'C' }, hidden: true },
        { id: 'G', label: 'G', initial: { x: 0, y: 0 }, constraint: { kind: 'centroid', vertices: ['A', 'B', 'C'] }, hidden: !showCentroid, colorRole: 'emerald' },
        { id: 'I', label: 'I', initial: { x: 0, y: 0 }, constraint: { kind: 'incenter', vertices: ['A', 'B', 'C'] }, hidden: !showIncenter, colorRole: 'amber' },
        { id: 'O', label: 'O', initial: { x: 0, y: 0 }, constraint: { kind: 'circumcenter', vertices: ['A', 'B', 'C'] }, hidden: !showCircumcenter, colorRole: 'primary' },
        { id: 'H', label: 'H', initial: { x: 0, y: 0 }, constraint: { kind: 'orthocenter', vertices: ['A', 'B', 'C'] }, hidden: !showOrthocenter, colorRole: 'rose' },
      ],
      objects: [
        { type: 'polygon', id: 'tri_ABC', vertices: ['A', 'B', 'C'], showArea: true, fillRole: 'primary', fillOpacity: 0.07 },
        { type: 'segment', id: 's_AB', from: 'A', to: 'B', showLength: true, colorRole: 'primary' },
        { type: 'segment', id: 's_BC', from: 'B', to: 'C', showLength: true, colorRole: 'primary' },
        { type: 'segment', id: 's_AC', from: 'A', to: 'C', showLength: true, colorRole: 'primary' },
        { type: 'angle', id: 'ang_A', points: ['B', 'A', 'C'], showMeasure: true, colorRole: 'primary' },
        { type: 'angle', id: 'ang_B', points: ['A', 'B', 'C'], showMeasure: true, colorRole: 'primary' },
        { type: 'angle', id: 'ang_C', points: ['A', 'C', 'B'], showMeasure: true, colorRole: 'primary' },
        ...(showCentroid ? [{ type: 'segment' as const, id: 's_med', from: 'A', to: 'Mbc', style: 'dashed' as const, colorRole: 'emerald' as const }] : []),
        ...(showCircumcenter ? [{ type: 'circle' as const, id: 'circ_O', center: 'O', radiusPoint: 'A', style: 'dashed' as const, colorRole: 'primary' as const }] : []),
      ],
    };
  }, [preset, showCentroid, showIncenter, showCircumcenter, showOrthocenter]);

  const resolved = useMemo(
    () => resolveScene(scene, pointOverrides, sliderValues),
    [scene, pointOverrides, sliderValues]
  );

  const switchPreset = (next: SandboxPreset) => {
    setPreset(next);
    setPointOverrides({});
    setSliderValues({});
  };

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-6">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
            Serbest 2D & 3D Geometri Laboratuvarı
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Tüm ölçümler gerçek Öklid koordinatlarından anlık hesaplanır.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-x-auto">
          {(Object.keys(PRESET_LABELS) as SandboxPreset[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => switchPreset(key)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                preset === key
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {PRESET_LABELS[key]}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 flex flex-col">
          {preset === 'solids_3d' ? (
            <GeometryStage3D scene3D={SANDBOX_3D_SCENE} onMetricsChange={setMetrics3D} />
          ) : preset === 'special_quads' ? (
            <SpecialQuadExplorer />
          ) : (
            <GeometryStage2D
              scene={scene}
              resolved={resolved}
              userPointOverrides={pointOverrides}
              sliderValues={sliderValues}
              onPointDrag={(id, pos) => setPointOverrides((p) => ({ ...p, [id]: pos }))}
              onSliderChange={(id, val) => setSliderValues((s) => ({ ...s, [id]: val }))}
              onResetScene={() => {
                setPointOverrides({});
                setSliderValues({});
              }}
            />
          )}
        </div>

        <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col gap-5">
          {preset === 'aux_centers' && (
            <>
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50 mb-1">
                  Üçgen Merkezleri Katmanları
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Köşeleri sürükleyerek yardımcı elemanların kesişim noktalarını canlı incele.
                </p>
              </div>
              <div className="flex flex-col gap-2">
                {[
                  { label: 'Ağırlık Merkezi (G — Kenarortaylar)', checked: showCentroid, set: setShowCentroid },
                  { label: 'İç Teğet Çember Merkezi (I — Açıortaylar)', checked: showIncenter, set: setShowIncenter },
                  { label: 'Çevrel Çember Merkezi (O — Orta Dikmeler)', checked: showCircumcenter, set: setShowCircumcenter },
                  { label: 'Diklik Merkezi (H — Yükseklikler)', checked: showOrthocenter, set: setShowOrthocenter },
                ].map((item) => (
                  <label
                    key={item.label}
                    className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50"
                  >
                    <input
                      type="checkbox"
                      checked={item.checked}
                      onChange={(e) => item.set(e.target.checked)}
                      className="rounded accent-blue-700 dark:accent-sky-400"
                    />
                    <span>{item.label}</span>
                  </label>
                ))}
              </div>
              <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg text-xs">
                <div className="flex justify-between px-3.5 py-2.5">
                  <span className="text-slate-500 dark:text-slate-400">Üçgen Türü</span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100 capitalize">
                    {resolved.points.A && resolved.points.B && resolved.points.C
                      ? `${triangleTypeByAngles(resolved.points.A, resolved.points.B, resolved.points.C)} açılı`
                      : '-'}
                  </span>
                </div>
                <div className="flex justify-between px-3.5 py-2.5">
                  <span className="text-slate-500 dark:text-slate-400">
                    <MathText text="$m(\widehat{A}) + m(\widehat{B}) + m(\widehat{C})$" />
                  </span>
                  <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                    {formatTrNumber((resolved.angles.ang_A ?? 0) + (resolved.angles.ang_B ?? 0) + (resolved.angles.ang_C ?? 0), 1)}°
                  </span>
                </div>
                <div className="flex justify-between px-3.5 py-2.5">
                  <span className="text-slate-500 dark:text-slate-400">
                    <MathText text="$A(\widehat{ABC})$" />
                  </span>
                  <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                    {formatTrNumber(resolved.areas.tri_ABC ?? 0, 2)} br²
                  </span>
                </div>
              </div>
            </>
          )}

          {preset === 'pythagoras' && (
            <>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                Pisagor Alan Özdeşliği
              </h2>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                <MathText text="$A$ ve $C$ noktalarını sürükleyerek dik kenar uzunluklarını değiştir. Her konumda $a^2 + b^2 = c^2$ eşitliğini gözlemle." />
              </p>
              <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg text-xs">
                <div className="flex justify-between px-3.5 py-2.5">
                  <span className="text-slate-500 dark:text-slate-400"><MathText text="$a^2 = |AB|^2$" /></span>
                  <span className="font-mono font-semibold tabular-nums">{formatTrNumber((resolved.lengths.s_AB ?? 0) ** 2, 2)}</span>
                </div>
                <div className="flex justify-between px-3.5 py-2.5">
                  <span className="text-slate-500 dark:text-slate-400"><MathText text="$b^2 = |BC|^2$" /></span>
                  <span className="font-mono font-semibold tabular-nums">{formatTrNumber((resolved.lengths.s_BC ?? 0) ** 2, 2)}</span>
                </div>
                <div className="flex justify-between px-3.5 py-2.5">
                  <span className="text-slate-500 dark:text-slate-400"><MathText text="$c^2 = |AC|^2$" /></span>
                  <span className="font-mono font-semibold tabular-nums text-amber-700 dark:text-amber-400">
                    {formatTrNumber((resolved.lengths.s_AC ?? 0) ** 2, 2)}
                  </span>
                </div>
              </div>
            </>
          )}

          {preset === 'unit_circle' && (
            <>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                0° – 180° Birim Çember (MEB 9.4.4.4)
              </h2>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                <MathText text="$P$ noktasını yarım çember yayı üzerinde sürükle. Yalnızca $0^\circ \le \alpha \le 180^\circ$ aralığındaki trigonometrik oranlar canlı hesaplanır." />
              </p>
              <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg text-xs">
                <div className="flex justify-between px-3.5 py-2.5">
                  <span className="text-slate-500 dark:text-slate-400"><MathText text="$\alpha$" /></span>
                  <span className="font-mono font-semibold tabular-nums">{formatTrNumber(resolved.unitCircle?.angleDeg ?? 0, 1)}°</span>
                </div>
                <div className="flex justify-between px-3.5 py-2.5">
                  <span className="text-slate-500 dark:text-slate-400"><MathText text="$\cos\alpha$" /></span>
                  <span className="font-mono font-semibold tabular-nums">{formatTrNumber(resolved.unitCircle?.cosVal ?? 0, 3)}</span>
                </div>
                <div className="flex justify-between px-3.5 py-2.5">
                  <span className="text-slate-500 dark:text-slate-400"><MathText text="$\sin\alpha$" /></span>
                  <span className="font-mono font-semibold tabular-nums">{formatTrNumber(resolved.unitCircle?.sinVal ?? 0, 3)}</span>
                </div>
                <div className="flex justify-between px-3.5 py-2.5">
                  <span className="text-slate-500 dark:text-slate-400"><MathText text="$\tan\alpha$" /></span>
                  <span className="font-mono font-semibold tabular-nums">
                    {resolved.unitCircle?.tanVal === null || resolved.unitCircle?.tanVal === undefined
                      ? 'Tanımsız'
                      : formatTrNumber(resolved.unitCircle.tanVal, 3)}
                  </span>
                </div>
              </div>
            </>
          )}

          {preset === 'special_quads' && (
            <>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                Özel Dörtgenler Hiyerarşisi (MEB 10.5.3)
              </h2>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Yamuktan kareye doğru her özel dörtgenin kenar, açı ve köşegen özelliklerini sürgülerle canlı karşılaştır.
              </p>
              <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                Yamuk → Paralelkenar → Eşkenar Dörtgen / Dikdörtgen → Kare zincirinde her alt sınıf üst sınıfın tüm özelliklerini korur.
              </div>
            </>
          )}

          {preset === 'solids_3d' && (
            <>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                3D Katı Cisimler Laboratuvarı
              </h2>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                MEB 10.6.1 ve 11.6.1 kapsamındaki tüm dik prizma, dik piramit, dik silindir, dik koni ve küre modellerinin açınım, kesit, alan ve hacimlerini incele.
              </p>
              <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg text-xs">
                <div className="flex justify-between px-3.5 py-2.5">
                  <span className="text-slate-500 dark:text-slate-400">
                    {metrics3D.solidKind === 'sphere' ? 'Büyük Daire Kesiti' : 'Taban Alanı'}
                  </span>
                  <span className="font-mono font-semibold tabular-nums">{formatTrNumber(metrics3D.baseArea, 2)} br²</span>
                </div>
                <div className="flex justify-between px-3.5 py-2.5">
                  <span className="text-slate-500 dark:text-slate-400">Yanal Alan</span>
                  <span className="font-mono font-semibold tabular-nums">{formatTrNumber(metrics3D.lateralArea, 2)} br²</span>
                </div>
                <div className="flex justify-between px-3.5 py-2.5">
                  <span className="text-slate-500 dark:text-slate-400">Toplam Yüzey Alanı</span>
                  <span className="font-mono font-semibold tabular-nums text-blue-700 dark:text-sky-400">{formatTrNumber(metrics3D.totalSurfaceArea, 2)} br²</span>
                </div>
                {metrics3D.slantHeight !== null && (
                  <div className="flex justify-between px-3.5 py-2.5">
                    <span className="text-slate-500 dark:text-slate-400">
                      <MathText text={metrics3D.solidKind === 'right_cone' ? 'Ana Doğru ($l$)' : 'Yan Yüz Yüksekliği ($h_y$)'} />
                    </span>
                    <span className="font-mono font-semibold tabular-nums">{formatTrNumber(metrics3D.slantHeight, 2)} br</span>
                  </div>
                )}
                <div className="flex justify-between px-3.5 py-2.5">
                  <span className="text-slate-500 dark:text-slate-400">
                    <MathText text="Hacim ($V$)" />
                  </span>
                  <span className="font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">{formatTrNumber(metrics3D.volume, 2)} br³</span>
                </div>
              </div>
            </>
          )}

          {preset === 'circle_analytic' && resolved.analyticCircle && (
            <>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                Çember ve Doğru Analitiği (MEB 12.7.1)
              </h2>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                <MathText text="$M(a,b)$ merkezini sürükle, $r$ yarıçapı ile $3x + 4y + c = 0$ doğrusunu kaydırarak kesen, teğet ve dışta konumlarını canlı incele." />
              </p>
              <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg text-xs">
                <div className="flex justify-between px-3.5 py-2.5">
                  <span className="text-slate-500 dark:text-slate-400">Merkez & Yarıçap</span>
                  <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                    M({formatTrNumber(resolved.analyticCircle.cx, 1)}; {formatTrNumber(resolved.analyticCircle.cy, 1)}), r={formatTrNumber(resolved.analyticCircle.r, 1)}
                  </span>
                </div>
                {resolved.analyticCircle.line && (
                  <>
                    <div className="flex justify-between px-3.5 py-2.5">
                      <span className="text-slate-500 dark:text-slate-400">Konum</span>
                      <span className="font-semibold text-blue-700 dark:text-sky-400">
                        {resolved.analyticCircle.line.relation === 'secant'
                          ? 'İki Noktada Keser (d < r)'
                          : resolved.analyticCircle.line.relation === 'tangent'
                          ? 'Teğet (d = r)'
                          : 'Kesmez / Dışta (d > r)'}
                      </span>
                    </div>
                    <div className="flex justify-between px-3.5 py-2.5">
                      <span className="text-slate-500 dark:text-slate-400"><MathText text="Merkez-Doğru ($d$)" /></span>
                      <span className="font-mono font-semibold tabular-nums">
                        {formatTrNumber(resolved.analyticCircle.line.distance, 2)} br
                      </span>
                    </div>
                    <div className="flex justify-between px-3.5 py-2.5">
                      <span className="text-slate-500 dark:text-slate-400">Kiriş Uzunluğu</span>
                      <span className="font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                        {formatTrNumber(resolved.analyticCircle.line.chordLength, 2)} br
                      </span>
                    </div>
                  </>
                )}
              </div>
            </>
          )}

          {preset === 'compass_lab' && (
            <>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                Sanal Pergel ve Cetvel İnşası
              </h2>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Üst araç çubuğundan <strong className="font-semibold text-slate-800 dark:text-slate-200">Pergel</strong> aracını seçerek{' '}
                <MathText text="$A$ ve $B$ merkezli eş yarıçaplı iki çember çiz. Çemberlerin kesişim noktalarını" />{' '}
                <strong className="font-semibold text-slate-800 dark:text-slate-200">Cetvel</strong> ile birleştirerek{' '}
                <MathText text="$[AB]$ kenarının orta dikmesini ve eşkenar üçgeni inşa et." />
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
