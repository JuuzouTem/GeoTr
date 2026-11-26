import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Compass, Grid3X3, MousePointer2, RotateCcw, Ruler, CircleDot, Trash2, Eye, EyeOff } from 'lucide-react';
import type {
  CompassConstructionItem,
  GeoObjectDef,
  ResolvedScene,
  SceneDefinition,
  Vec2,
} from '../types/geometry';
import {
  add,
  angleDeg,
  createIsotropicViewport,
  degToRad,
  dist,
  formatTrNumber,
  midpoint,
  normalize,
  regularPolygonVertices,
  scale,
  squareVerticesOnSegment,
  sub,
} from '../engine/geometryKernel';

interface GeometryStage2DProps {
  scene: SceneDefinition;
  resolved: ResolvedScene;
  userPointOverrides: Record<string, Vec2>;
  sliderValues: Record<string, number>;
  highlightedIds?: string[];
  auxiliaryObjects?: GeoObjectDef[];
  onPointDrag: (pointId: string, worldPos: Vec2) => void;
  onSliderChange: (sliderId: string, value: number) => void;
  onResetScene: () => void;
}

type ToolMode = 'select' | 'point' | 'ruler_segment' | 'compass_circle';

const ROLE_STROKE_LIGHT: Record<string, string> = {
  primary: '#1D4ED8',
  accent: '#2563EB',
  emerald: '#059669',
  amber: '#D97706',
  rose: '#DC2626',
  muted: '#64748B',
};

const ROLE_STROKE_DARK: Record<string, string> = {
  primary: '#38BDF8',
  accent: '#60A5FA',
  emerald: '#34D399',
  amber: '#FBBF24',
  rose: '#FB7185',
  muted: '#94A3B8',
};

function useIsDarkMode(): boolean {
  const [dark, setDark] = useState(() =>
    typeof document !== 'undefined' ? document.documentElement.classList.contains('dark') : false
  );
  useEffect(() => {
    const observer = new MutationObserver(() => {
      setDark(document.documentElement.classList.contains('dark'));
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);
  return dark;
}

export const GeometryStage2D: React.FC<GeometryStage2DProps> = ({
  scene,
  resolved,
  sliderValues,
  highlightedIds = [],
  auxiliaryObjects = [],
  onPointDrag,
  onSliderChange,
  onResetScene,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState({ width: 720, height: 480 });
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [showGrid, setShowGrid] = useState(scene.showGrid ?? true);
  const [showMeasurements, setShowMeasurements] = useState(true);
  const [activeTool, setActiveTool] = useState<ToolMode>('select');
  const [constructions, setConstructions] = useState<CompassConstructionItem[]>([]);
  const [pendingStart, setPendingStart] = useState<Vec2 | null>(null);
  const [pointerWorld, setPointerWorld] = useState<Vec2 | null>(null);
  const isDark = useIsDarkMode();

  useEffect(() => {
    setShowGrid(scene.showGrid ?? true);
    setActiveTool('select');
    setConstructions([]);
    setPendingStart(null);
  }, [scene.id, scene.showGrid]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect && rect.width > 80 && rect.height > 80) {
        setSize({ width: Math.round(rect.width), height: Math.round(rect.height) });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const vp = useMemo(
    () => createIsotropicViewport(scene.viewBoxWorld, size.width, size.height, 42),
    [scene.viewBoxWorld, size.width, size.height]
  );

  const palette = isDark ? ROLE_STROKE_DARK : ROLE_STROKE_LIGHT;
  const highlightSet = useMemo(() => new Set(highlightedIds), [highlightedIds]);
  const allObjects = useMemo(
    () => [...scene.objects, ...auxiliaryObjects],
    [scene.objects, auxiliaryObjects]
  );

  const getWorldFromEvent = (e: React.PointerEvent<SVGSVGElement | SVGGElement>): Vec2 => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const rect = svg.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * size.width;
    const py = ((e.clientY - rect.top) / rect.height) * size.height;
    return vp.screenToWorld({ x: px, y: py });
  };

  // Snap to nearby existing scene or construction point when using compass/ruler
  const snapWorldPoint = (raw: Vec2): Vec2 => {
    const snapRadiusWorld = 18 / vp.scale;
    for (const pt of scene.points) {
      if (pt.hidden) continue;
      const p = resolved.points[pt.id];
      if (p && dist(p, raw) < snapRadiusWorld) return { ...p };
    }
    for (const item of constructions) {
      if (dist(item.p1, raw) < snapRadiusWorld) return { ...item.p1 };
      if (item.p2 && dist(item.p2, raw) < snapRadiusWorld) return { ...item.p2 };
    }
    return raw;
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const raw = getWorldFromEvent(e);
    if (draggingId) {
      onPointDrag(draggingId, raw);
      return;
    }
    if (activeTool !== 'select') {
      setPointerWorld(snapWorldPoint(raw));
    }
  };

  const handleSvgPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (draggingId) {
      setDraggingId(null);
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Already released
      }
    }
  };

  const handleSvgClick = (e: React.PointerEvent<SVGSVGElement>) => {
    if (activeTool === 'select' || draggingId) return;
    const snapped = snapWorldPoint(getWorldFromEvent(e));

    if (activeTool === 'point') {
      setConstructions((prev) => [
        ...prev,
        { id: `c_${Date.now()}_${prev.length}`, kind: 'point', p1: snapped },
      ]);
      return;
    }

    if (!pendingStart) {
      setPendingStart(snapped);
      return;
    }

    if (activeTool === 'ruler_segment') {
      if (dist(pendingStart, snapped) > 0.1) {
        setConstructions((prev) => [
          ...prev,
          { id: `c_${Date.now()}_${prev.length}`, kind: 'segment', p1: pendingStart, p2: snapped },
        ]);
      }
      setPendingStart(null);
    } else if (activeTool === 'compass_circle') {
      const r = dist(pendingStart, snapped);
      if (r > 0.1) {
        setConstructions((prev) => [
          ...prev,
          { id: `c_${Date.now()}_${prev.length}`, kind: 'circle', p1: pendingStart, radius: r },
        ]);
      }
      setPendingStart(null);
    }
  };

  const gridLines = useMemo(() => {
    if (!showGrid) return { xs: [] as number[], ys: [] as number[] };
    const spanX = scene.viewBoxWorld.maxX - scene.viewBoxWorld.minX;
    const step = spanX <= 4 ? 0.5 : 1;
    const minX = Math.floor(scene.viewBoxWorld.minX / step) * step;
    const maxX = Math.ceil(scene.viewBoxWorld.maxX / step) * step;
    const minY = Math.floor(scene.viewBoxWorld.minY / step) * step;
    const maxY = Math.ceil(scene.viewBoxWorld.maxY / step) * step;
    const xs: number[] = [];
    const ys: number[] = [];
    for (let x = minX; x <= maxX + 1e-6; x += step) xs.push(Number(x.toFixed(2)));
    for (let y = minY; y <= maxY + 1e-6; y += step) ys.push(Number(y.toFixed(2)));
    return { xs, ys };
  }, [showGrid, scene.viewBoxWorld]);

  const renderObject = (obj: GeoObjectDef) => {
    const isHl = highlightSet.has(obj.id);
    const role = 'colorRole' in obj ? obj.colorRole : undefined;
    const baseColor = palette[role ?? 'primary'] ?? palette.primary;
    const stroke = isHl ? (isDark ? '#FDE047' : '#EA580C') : baseColor;

    if (obj.type === 'polygon') {
      const pts = obj.vertices.map((id) => resolved.points[id]).filter(Boolean);
      if (pts.length < 3) return null;
      const screenPts = pts.map((p) => vp.worldToScreen(p));
      const d = screenPts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
      const fillColor = palette[obj.fillRole ?? 'primary'] ?? palette.primary;
      const cx = screenPts.reduce((acc, p) => acc + p.x, 0) / screenPts.length;
      const cy = screenPts.reduce((acc, p) => acc + p.y, 0) / screenPts.length;
      const areaVal = resolved.areas[obj.id];

      return (
        <g key={obj.id}>
          <polygon
            points={d}
            fill={fillColor}
            fillOpacity={isHl ? 0.26 : obj.fillOpacity ?? 0.08}
            stroke={isHl ? stroke : 'none'}
            strokeWidth={isHl ? 2 : 0}
          />
          {obj.showArea && showMeasurements && areaVal !== undefined && (
            <text
              x={cx}
              y={cy}
              textAnchor="middle"
              dominantBaseline="middle"
              className="font-mono text-[12px] font-semibold fill-slate-800 dark:fill-slate-100 select-none pointer-events-none"
            >
              Alan = {formatTrNumber(areaVal, 1)} br²
            </text>
          )}
        </g>
      );
    }

    if (obj.type === 'square_on_segment') {
      const p1 = resolved.points[obj.from];
      const p2 = resolved.points[obj.to];
      if (!p1 || !p2) return null;
      const verts = squareVerticesOnSegment(p1, p2, obj.side);
      const sVerts = verts.map((v) => vp.worldToScreen(v));
      const ptsStr = sVerts.map((v) => `${v.x.toFixed(1)},${v.y.toFixed(1)}`).join(' ');
      const cx = sVerts.reduce((acc, v) => acc + v.x, 0) / 4;
      const cy = sVerts.reduce((acc, v) => acc + v.y, 0) / 4;
      const sideLen = dist(p1, p2);
      const area = sideLen * sideLen;
      return (
        <g key={obj.id}>
          <polygon
            points={ptsStr}
            fill={baseColor}
            fillOpacity={isHl ? 0.28 : 0.14}
            stroke={stroke}
            strokeWidth={isHl ? 2.5 : 1.5}
          />
          {showMeasurements && (
            <text
              x={cx}
              y={cy}
              textAnchor="middle"
              dominantBaseline="middle"
              className="font-mono text-[12px] font-semibold select-none pointer-events-none"
              fill={stroke}
            >
              {obj.label ? `${obj.label} = ` : ''}
              {formatTrNumber(area, 1)}
            </text>
          )}
        </g>
      );
    }

    if (obj.type === 'circle') {
      const c = resolved.points[obj.center];
      if (!c) return null;
      const rWorld =
        obj.radiusPoint && resolved.points[obj.radiusPoint]
          ? dist(c, resolved.points[obj.radiusPoint])
          : obj.radiusValue ?? 1;
      const sc = vp.worldToScreen(c);
      const rPx = vp.worldLengthToScreen(rWorld);
      const dash = obj.style === 'dashed' ? '6 5' : undefined;

      if (obj.semicircleUpper) {
        const leftX = sc.x - rPx;
        const rightX = sc.x + rPx;
        const pathD = `M ${rightX.toFixed(1)} ${sc.y.toFixed(1)} A ${rPx.toFixed(1)} ${rPx.toFixed(1)} 0 0 0 ${leftX.toFixed(1)} ${sc.y.toFixed(1)}`;
        return (
          <path
            key={obj.id}
            d={pathD}
            fill="none"
            stroke={stroke}
            strokeWidth={isHl ? 3 : 2}
            strokeDasharray={dash}
          />
        );
      }

      return (
        <circle
          key={obj.id}
          cx={sc.x}
          cy={sc.y}
          r={rPx}
          fill="none"
          stroke={stroke}
          strokeWidth={isHl ? 3 : 1.75}
          strokeDasharray={dash}
        />
      );
    }

    if (obj.type === 'line') {
      const p1 = resolved.points[obj.through[0]];
      const p2 = resolved.points[obj.through[1]];
      if (!p1 || !p2) return null;
      const dir = normalize(sub(p2, p1));
      const extA = add(p1, scale(dir, -30));
      const extB = add(p1, scale(dir, 30));
      const sA = vp.worldToScreen(extA);
      const sB = vp.worldToScreen(extB);
      const labelPos = vp.worldToScreen(add(p2, scale(dir, 0.5)));
      return (
        <g key={obj.id}>
          <line
            x1={sA.x}
            y1={sA.y}
            x2={sB.x}
            y2={sB.y}
            stroke={stroke}
            strokeWidth={isHl ? 3 : 1.5}
            strokeDasharray={obj.style === 'dashed' ? '6 5' : undefined}
          />
          {obj.label && (
            <text
              x={labelPos.x}
              y={labelPos.y - 8}
              className="font-mono text-[11px] font-medium fill-slate-600 dark:fill-slate-300 select-none pointer-events-none"
            >
              {obj.label}
            </text>
          )}
        </g>
      );
    }

    if (obj.type === 'segment') {
      const p1 = resolved.points[obj.from];
      const p2 = resolved.points[obj.to];
      if (!p1 || !p2) return null;
      const s1 = vp.worldToScreen(p1);
      const s2 = vp.worldToScreen(p2);
      const midS = midpoint(s1, s2);
      const segVec = sub(s2, s1);
      const segLenPx = Math.hypot(segVec.x, segVec.y);
      const unitDir = segLenPx > 1 ? { x: segVec.x / segLenPx, y: segVec.y / segLenPx } : { x: 1, y: 0 };
      const normal = { x: -unitDir.y, y: unitDir.x };
      const dash = obj.style === 'dashed' ? '6 5' : obj.style === 'dotted' ? '2 4' : undefined;
      const lengthVal = resolved.lengths[obj.id];
      const displayLabel = obj.label
        ? obj.label
        : obj.showLength && showMeasurements && lengthVal !== undefined
        ? formatTrNumber(lengthVal, obj.lengthDecimals ?? 1)
        : null;

      return (
        <g key={obj.id}>
          {isHl && (
            <line
              x1={s1.x}
              y1={s1.y}
              x2={s2.x}
              y2={s2.y}
              stroke={stroke}
              strokeOpacity={0.28}
              strokeWidth={9}
              strokeLinecap="round"
            />
          )}
          <line
            x1={s1.x}
            y1={s1.y}
            x2={s2.x}
            y2={s2.y}
            stroke={stroke}
            strokeWidth={isHl ? 3.2 : obj.strokeWidth ?? 2.2}
            strokeDasharray={dash}
            strokeLinecap="round"
          />
          {obj.tickMarks &&
            Array.from({ length: obj.tickMarks }).map((_, idx) => {
              const offset = (idx - (obj.tickMarks! - 1) / 2) * 5;
              const cx = midS.x + unitDir.x * offset;
              const cy = midS.y + unitDir.y * offset;
              return (
                <line
                  key={idx}
                  x1={cx - normal.x * 5.5}
                  y1={cy - normal.y * 5.5}
                  x2={cx + normal.x * 5.5}
                  y2={cy + normal.y * 5.5}
                  stroke={stroke}
                  strokeWidth={1.8}
                />
              );
            })}
          {obj.parallelArrows &&
            Array.from({ length: obj.parallelArrows }).map((_, idx) => {
              const offset = (idx - (obj.parallelArrows! - 1) / 2) * 7;
              const tipX = midS.x + unitDir.x * (offset + 4);
              const tipY = midS.y + unitDir.y * (offset + 4);
              const backX = midS.x + unitDir.x * (offset - 4);
              const backY = midS.y + unitDir.y * (offset - 4);
              return (
                <polyline
                  key={idx}
                  points={`${backX + normal.x * 4.5},${backY + normal.y * 4.5} ${tipX},${tipY} ${backX - normal.x * 4.5},${backY - normal.y * 4.5}`}
                  fill="none"
                  stroke={stroke}
                  strokeWidth={1.8}
                />
              );
            })}
          {displayLabel && (
            <g transform={`translate(${midS.x + normal.x * 16}, ${midS.y + normal.y * 16})`}>
              <rect
                x={-20}
                y={-10}
                width={40}
                height={20}
                rx={4}
                className="fill-white/90 dark:fill-slate-900/90"
              />
              <text
                x={0}
                y={1}
                textAnchor="middle"
                dominantBaseline="middle"
                className="font-mono text-[11px] font-semibold tabular-nums select-none pointer-events-none"
                fill={isHl ? stroke : isDark ? '#E2E8F0' : '#1E293B'}
              >
                {displayLabel}
              </text>
            </g>
          )}
        </g>
      );
    }

    if (obj.type === 'angle') {
      const [idA, idV, idC] = obj.points;
      const A = resolved.points[idA];
      const V = resolved.points[idV];
      const C = resolved.points[idC];
      if (!A || !V || !C) return null;
      const sA = vp.worldToScreen(A);
      const sV = vp.worldToScreen(V);
      const sC = vp.worldToScreen(C);
      const deg = resolved.angles[obj.id] ?? angleDeg(A, V, C);
      const u = normalize(sub(sA, sV));
      const v = normalize(sub(sC, sV));

      if (obj.rightAngleSquare || Math.abs(deg - 90) < 0.7) {
        const sq = 13;
        const p1 = add(sV, scale(u, sq));
        const p2 = add(p1, scale(v, sq));
        const p3 = add(sV, scale(v, sq));
        return (
          <g key={obj.id}>
            <polyline
              points={`${p1.x},${p1.y} ${p2.x},${p2.y} ${p3.x},${p3.y}`}
              fill={stroke}
              fillOpacity={isHl ? 0.25 : 0.1}
              stroke={stroke}
              strokeWidth={isHl ? 2.4 : 1.7}
            />
            {obj.showMeasure && showMeasurements && (
              <text
                x={sV.x + (u.x + v.x) * 20}
                y={sV.y + (u.y + v.y) * 20}
                textAnchor="middle"
                dominantBaseline="middle"
                className="font-mono text-[11px] font-semibold tabular-nums select-none pointer-events-none"
                fill={stroke}
              >
                90°
              </text>
            )}
          </g>
        );
      }

      const r = obj.radiusPx ?? 26;
      const a1 = Math.atan2(u.y, u.x);
      const a2 = Math.atan2(v.y, v.x);
      let diff = a2 - a1;
      while (diff > Math.PI) diff -= 2 * Math.PI;
      while (diff < -Math.PI) diff += 2 * Math.PI;
      const sweep = diff >= 0 ? 1 : 0;
      const startPt = { x: sV.x + r * Math.cos(a1), y: sV.y + r * Math.sin(a1) };
      const endPt = { x: sV.x + r * Math.cos(a2), y: sV.y + r * Math.sin(a2) };
      const midAng = a1 + diff / 2;
      const labelPt = { x: sV.x + (r + 17) * Math.cos(midAng), y: sV.y + (r + 17) * Math.sin(midAng) };
      const arcPath = `M ${startPt.x.toFixed(1)} ${startPt.y.toFixed(1)} A ${r} ${r} 0 0 ${sweep} ${endPt.x.toFixed(1)} ${endPt.y.toFixed(1)}`;
      const sectorPath = `M ${sV.x.toFixed(1)} ${sV.y.toFixed(1)} L ${startPt.x.toFixed(1)} ${startPt.y.toFixed(1)} A ${r} ${r} 0 0 ${sweep} ${endPt.x.toFixed(1)} ${endPt.y.toFixed(1)} Z`;

      return (
        <g key={obj.id}>
          <path d={sectorPath} fill={stroke} fillOpacity={isHl ? 0.28 : 0.12} />
          <path d={arcPath} fill="none" stroke={stroke} strokeWidth={isHl ? 2.6 : 1.75} />
          {obj.arcCount === 2 && (
            <path
              d={`M ${(sV.x + (r - 5) * Math.cos(a1)).toFixed(1)} ${(sV.y + (r - 5) * Math.sin(a1)).toFixed(1)} A ${r - 5} ${r - 5} 0 0 ${sweep} ${(sV.x + (r - 5) * Math.cos(a2)).toFixed(1)} ${(sV.y + (r - 5) * Math.sin(a2)).toFixed(1)}`}
              fill="none"
              stroke={stroke}
              strokeWidth={1.4}
            />
          )}
          {obj.showMeasure && showMeasurements && (
            <text
              x={labelPt.x}
              y={labelPt.y}
              textAnchor="middle"
              dominantBaseline="middle"
              className="font-mono text-[11px] font-semibold tabular-nums select-none pointer-events-none"
              fill={stroke}
            >
              {formatTrNumber(deg, 0)}°
            </text>
          )}
        </g>
      );
    }

    return null;
  };

  // Triangle Inequality Physical Rod Visualizer
  const renderTriangleInequalityWidget = () => {
    const ti = resolved.triangleInequality;
    if (!ti) return null;
    const baseLeft = vp.worldToScreen({ x: -ti.c / 2, y: -1.2 });
    const baseRight = vp.worldToScreen({ x: ti.c / 2, y: -1.2 });
    const leftTip = vp.worldToScreen(ti.leftTip);
    const rightTip = vp.worldToScreen(ti.rightTip);
    const rA = vp.worldLengthToScreen(ti.a);
    const rB = vp.worldLengthToScreen(ti.b);

    return (
      <g>
        {/* Dashed compass arcs showing reach of rods a and b */}
        <circle
          cx={baseLeft.x}
          cy={baseLeft.y}
          r={rA}
          fill="none"
          stroke={palette.amber}
          strokeOpacity={0.35}
          strokeWidth={1.3}
          strokeDasharray="5 5"
        />
        <circle
          cx={baseRight.x}
          cy={baseRight.y}
          r={rB}
          fill="none"
          stroke={palette.emerald}
          strokeOpacity={0.35}
          strokeWidth={1.3}
          strokeDasharray="5 5"
        />
        {ti.formsTriangle && ti.intersection && (
          <polygon
            points={`${baseLeft.x},${baseLeft.y} ${baseRight.x},${baseRight.y} ${leftTip.x},${leftTip.y}`}
            fill={palette.emerald}
            fillOpacity={0.12}
          />
        )}
        {/* Base rod c */}
        <line
          x1={baseLeft.x}
          y1={baseLeft.y}
          x2={baseRight.x}
          y2={baseRight.y}
          stroke={palette.primary}
          strokeWidth={4}
          strokeLinecap="round"
        />
        <text
          x={(baseLeft.x + baseRight.x) / 2}
          y={baseLeft.y + 22}
          textAnchor="middle"
          className="font-mono text-[12px] font-semibold fill-slate-700 dark:fill-slate-200 select-none"
        >
          Taban c = {formatTrNumber(ti.c, 1)} br
        </text>
        {/* Left hinged rod a */}
        <line
          x1={baseLeft.x}
          y1={baseLeft.y}
          x2={leftTip.x}
          y2={leftTip.y}
          stroke={palette.amber}
          strokeWidth={4}
          strokeLinecap="round"
        />
        <text
          x={(baseLeft.x + leftTip.x) / 2 - 14}
          y={(baseLeft.y + leftTip.y) / 2 - 10}
          textAnchor="middle"
          className="font-mono text-[12px] font-semibold select-none"
          fill={palette.amber}
        >
          a = {formatTrNumber(ti.a, 1)}
        </text>
        {/* Right hinged rod b */}
        <line
          x1={baseRight.x}
          y1={baseRight.y}
          x2={rightTip.x}
          y2={rightTip.y}
          stroke={palette.emerald}
          strokeWidth={4}
          strokeLinecap="round"
        />
        <text
          x={(baseRight.x + rightTip.x) / 2 + 14}
          y={(baseRight.y + rightTip.y) / 2 - 10}
          textAnchor="middle"
          className="font-mono text-[12px] font-semibold select-none"
          fill={palette.emerald}
        >
          b = {formatTrNumber(ti.b, 1)}
        </text>
        {/* Joints */}
        <circle cx={baseLeft.x} cy={baseLeft.y} r={5.5} fill={palette.primary} />
        <circle cx={baseRight.x} cy={baseRight.y} r={5.5} fill={palette.primary} />
        <circle cx={leftTip.x} cy={leftTip.y} r={5.5} fill={ti.formsTriangle ? palette.emerald : palette.rose} />
        {!ti.formsTriangle && <circle cx={rightTip.x} cy={rightTip.y} r={5.5} fill={palette.rose} />}
      </g>
    );
  };

  // Regular n-gon Dynamic Triangulation & Exterior Angle Visualizer (MEB 10.5.1.1)
  const renderRegularPolygonWidget = () => {
    const rp = resolved.regularPolygon;
    const cfg = scene.regularPolygonMode;
    if (!rp || !cfg) return null;
    const sVerts = rp.vertices.map((v) => vp.worldToScreen(v));
    const n = sVerts.length;
    if (n < 3) return null;
    const ptsStr = sVerts.map((v) => `${v.x.toFixed(1)},${v.y.toFixed(1)}`).join(' ');

    return (
      <g>
        {/* Fan triangulation from vertex A_1 proving interior sum = (n-2) * 180° */}
        {cfg.showTriangulation &&
          Array.from({ length: n - 2 }).map((_, idx) => {
            const p0 = sVerts[0];
            const p1 = sVerts[idx + 1];
            const p2 = sVerts[idx + 2];
            const cx = (p0.x + p1.x + p2.x) / 3;
            const cy = (p0.y + p1.y + p2.y) / 3;
            return (
              <g key={`tri_fan_${idx}`}>
                <polygon
                  points={`${p0.x.toFixed(1)},${p0.y.toFixed(1)} ${p1.x.toFixed(1)},${p1.y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`}
                  fill={idx % 2 === 0 ? palette.primary : palette.emerald}
                  fillOpacity={0.11}
                />
                {showMeasurements && n <= 10 && (
                  <text
                    x={cx}
                    y={cy}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    className="font-mono text-[10px] font-semibold fill-slate-600 dark:fill-slate-300 select-none pointer-events-none"
                  >
                    180°
                  </text>
                )}
              </g>
            );
          })}

        {/* Main polygon outline */}
        <polygon
          points={ptsStr}
          fill={cfg.showTriangulation ? 'none' : palette.primary}
          fillOpacity={0.09}
          stroke={palette.primary}
          strokeWidth={2.4}
        />

        {/* Triangulation diagonals from A_1 */}
        {cfg.showTriangulation &&
          Array.from({ length: Math.max(0, n - 3) }).map((_, idx) => {
            const p0 = sVerts[0];
            const pk = sVerts[idx + 2];
            return (
              <line
                key={`diag_fan_${idx}`}
                x1={p0.x}
                y1={p0.y}
                x2={pk.x}
                y2={pk.y}
                stroke={palette.emerald}
                strokeWidth={1.6}
                strokeDasharray="5 4"
              />
            );
          })}

        {/* Exterior angle rays (at every vertex showing constant 360° sum) */}
        {cfg.showExteriorAngles &&
          sVerts.map((curr, idx) => {
            const prev = sVerts[(idx - 1 + n) % n];
            const next = sVerts[(idx + 1) % n];
            const dir = normalize(sub(curr, prev));
            const rayEnd = add(curr, scale(dir, 46));
            const nextDir = normalize(sub(next, curr));
            const r = 18;
            const a1 = Math.atan2(dir.y, dir.x);
            const a2 = Math.atan2(nextDir.y, nextDir.x);
            let diff = a2 - a1;
            while (diff > Math.PI) diff -= 2 * Math.PI;
            while (diff < -Math.PI) diff += 2 * Math.PI;
            const sweep = diff >= 0 ? 1 : 0;
            const start = { x: curr.x + r * Math.cos(a1), y: curr.y + r * Math.sin(a1) };
            const end = { x: curr.x + r * Math.cos(a2), y: curr.y + r * Math.sin(a2) };
            const midA = a1 + diff / 2;
            const lbl = { x: curr.x + (r + 16) * Math.cos(midA), y: curr.y + (r + 16) * Math.sin(midA) };

            return (
              <g key={`ext_${idx}`}>
                <line
                  x1={curr.x}
                  y1={curr.y}
                  x2={rayEnd.x}
                  y2={rayEnd.y}
                  stroke={palette.amber}
                  strokeWidth={1.5}
                  strokeDasharray="4 3"
                />
                <path
                  d={`M ${start.x.toFixed(1)} ${start.y.toFixed(1)} A ${r} ${r} 0 0 ${sweep} ${end.x.toFixed(1)} ${end.y.toFixed(1)}`}
                  fill="none"
                  stroke={palette.amber}
                  strokeWidth={1.8}
                />
                {idx === 1 && showMeasurements && (
                  <text
                    x={lbl.x}
                    y={lbl.y}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    className="font-mono text-[11px] font-semibold select-none pointer-events-none"
                    fill={palette.amber}
                  >
                    {formatTrNumber(rp.oneExterior, 1)}°
                  </text>
                )}
              </g>
            );
          })}

        {/* Vertices */}
        {sVerts.map((pt, idx) => (
          <g key={`rp_v_${idx}`} transform={`translate(${pt.x}, ${pt.y})`}>
            <circle r={4} fill={isDark ? '#0F172A' : '#FFFFFF'} stroke={palette.primary} strokeWidth={2} />
            {n <= 10 && (
              <text
                x={0}
                y={-11}
                textAnchor="middle"
                className="font-display text-[11px] font-bold fill-slate-800 dark:fill-slate-100 select-none pointer-events-none"
              >
                A{idx + 1}
              </text>
            )}
          </g>
        ))}

        {/* Center readout */}
        {showMeasurements && (
          <text
            x={vp.worldToScreen({ x: 0, y: 0 }).x}
            y={vp.worldToScreen({ x: 0, y: 0 }).y}
            textAnchor="middle"
            dominantBaseline="middle"
            className="font-mono text-[12px] font-semibold fill-slate-900 dark:fill-slate-100 select-none pointer-events-none"
          >
            Düzgün {rp.n}-gen · İç={formatTrNumber(rp.oneInterior, 1)}°
          </text>
        )}
      </g>
    );
  };

  // Circular Sector, Arc Length & Archimedes Inscribed Polygon Convergence Lab (MEB 11.5.4.1)
  const renderCircularSectorWidget = () => {
    const cs = resolved.circularSector;
    if (!cs) return null;
    const O = vp.worldToScreen({ x: 0, y: 0 });
    const rPx = vp.worldLengthToScreen(cs.radius);
    const rad = degToRad(cs.angleDeg);
    const pA = vp.worldToScreen({ x: cs.radius, y: 0 });
    const pB = vp.worldToScreen({ x: cs.radius * Math.cos(rad), y: cs.radius * Math.sin(rad) });
    const largeArc = cs.angleDeg > 180 ? 1 : 0;
    const isFull = cs.angleDeg >= 359.5;
    const midRad = rad / 2;
    const arcMid = vp.worldToScreen({
      x: (cs.radius + 0.42) * Math.cos(midRad),
      y: (cs.radius + 0.42) * Math.sin(midRad),
    });
    const angLabel = vp.worldToScreen({
      x: Math.min(cs.radius * 0.45, 1.2) * Math.cos(midRad),
      y: Math.min(cs.radius * 0.45, 1.2) * Math.sin(midRad),
    });

    const archVerts = cs.archimedesSides
      ? regularPolygonVertices(cs.archimedesSides, cs.radius).map((v) => vp.worldToScreen(v))
      : null;

    return (
      <g>
        {/* Reference full circle */}
        <circle
          cx={O.x}
          cy={O.y}
          r={rPx}
          fill={palette.primary}
          fillOpacity={0.04}
          stroke={palette.muted}
          strokeWidth={1.6}
          strokeDasharray="5 4"
        />

        {/* Optional Archimedes inscribed regular n-gon */}
        {archVerts && (
          <polygon
            points={archVerts.map((v) => `${v.x.toFixed(1)},${v.y.toFixed(1)}`).join(' ')}
            fill={palette.emerald}
            fillOpacity={0.14}
            stroke={palette.emerald}
            strokeWidth={1.8}
          />
        )}

        {/* Shaded sector + highlighted arc */}
        {isFull ? (
          <circle
            cx={O.x}
            cy={O.y}
            r={rPx}
            fill={palette.amber}
            fillOpacity={0.18}
            stroke={palette.amber}
            strokeWidth={3}
          />
        ) : (
          <>
            <path
              d={`M ${O.x.toFixed(1)} ${O.y.toFixed(1)} L ${pA.x.toFixed(1)} ${pA.y.toFixed(1)} A ${rPx.toFixed(1)} ${rPx.toFixed(1)} 0 ${largeArc} 0 ${pB.x.toFixed(1)} ${pB.y.toFixed(1)} Z`}
              fill={palette.amber}
              fillOpacity={0.18}
            />
            <path
              d={`M ${pA.x.toFixed(1)} ${pA.y.toFixed(1)} A ${rPx.toFixed(1)} ${rPx.toFixed(1)} 0 ${largeArc} 0 ${pB.x.toFixed(1)} ${pB.y.toFixed(1)}`}
              fill="none"
              stroke={palette.amber}
              strokeWidth={3.4}
              strokeLinecap="round"
            />
            <line x1={O.x} y1={O.y} x2={pA.x} y2={pA.y} stroke={palette.primary} strokeWidth={2.2} />
            <line x1={O.x} y1={O.y} x2={pB.x} y2={pB.y} stroke={palette.primary} strokeWidth={2.2} />
          </>
        )}

        {/* Center and boundary markers */}
        <circle cx={O.x} cy={O.y} r={4.5} fill={palette.primary} />
        <text x={O.x - 12} y={O.y + 15} className="font-display text-[12px] font-bold fill-slate-800 dark:fill-slate-100 select-none">
          O
        </text>
        {!isFull && (
          <>
            <circle cx={pA.x} cy={pA.y} r={4.5} fill={palette.amber} />
            <text x={pA.x + 12} y={pA.y + 4} className="font-display text-[12px] font-bold fill-slate-800 dark:fill-slate-100 select-none">
              A
            </text>
            <circle cx={pB.x} cy={pB.y} r={4.5} fill={palette.amber} />
            <text x={pB.x + 10} y={pB.y - 8} className="font-display text-[12px] font-bold fill-slate-800 dark:fill-slate-100 select-none">
              B
            </text>
          </>
        )}

        {showMeasurements && (
          <>
            <text
              x={angLabel.x}
              y={angLabel.y}
              textAnchor="middle"
              dominantBaseline="middle"
              className="font-mono text-[12px] font-semibold select-none pointer-events-none"
              fill={palette.amber}
            >
              {formatTrNumber(cs.angleDeg, 0)}°
            </text>
            {!isFull && (
              <text
                x={arcMid.x}
                y={arcMid.y}
                textAnchor="middle"
                dominantBaseline="middle"
                className="font-mono text-[11px] font-semibold select-none pointer-events-none"
                fill={palette.amber}
              >
                Yay ≈ {formatTrNumber(cs.arcLength, 2)}
              </text>
            )}
          </>
        )}
      </g>
    );
  };

  // Analytic Circle & Line-Circle Intersection Lab (MEB 12.7.1)
  const renderAnalyticCircleWidget = () => {
    const ac = resolved.analyticCircle;
    if (!ac) return null;
    const center = { x: ac.cx, y: ac.cy };
    const sM = vp.worldToScreen(center);
    const rPx = vp.worldLengthToScreen(ac.r);
    const sRadEnd = vp.worldToScreen({ x: ac.cx + ac.r, y: ac.cy });

    const line = ac.line;
    let lineEl: React.ReactNode = null;
    if (line) {
      const norm = Math.hypot(line.a, line.b) || 1;
      const dir = { x: -line.b / norm, y: line.a / norm };
      const pA = vp.worldToScreen(add(line.foot, scale(dir, -25)));
      const pB = vp.worldToScreen(add(line.foot, scale(dir, 25)));
      const sH = vp.worldToScreen(line.foot);
      const midMH = midpoint(sM, sH);
      const relColor =
        line.relation === 'tangent'
          ? palette.emerald
          : line.relation === 'secant'
          ? palette.amber
          : palette.rose;

      lineEl = (
        <g>
          <line x1={pA.x} y1={pA.y} x2={pB.x} y2={pB.y} stroke={relColor} strokeWidth={2.2} />
          <line
            x1={sM.x}
            y1={sM.y}
            x2={sH.x}
            y2={sH.y}
            stroke={palette.emerald}
            strokeWidth={1.8}
            strokeDasharray="5 4"
          />
          {showMeasurements && (
            <text
              x={midMH.x + 14}
              y={midMH.y - 6}
              className="font-mono text-[11px] font-semibold select-none pointer-events-none"
              fill={palette.emerald}
            >
              d={formatTrNumber(line.distance, 2)}
            </text>
          )}
          {line.intersections.length === 2 && (() => {
            const sk1 = vp.worldToScreen(line.intersections[0]);
            const sk2 = vp.worldToScreen(line.intersections[1]);
            return (
              <line
                x1={sk1.x}
                y1={sk1.y}
                x2={sk2.x}
                y2={sk2.y}
                stroke={palette.amber}
                strokeWidth={3.2}
              />
            );
          })()}
          {line.intersections.map((pt, idx) => {
            const sp = vp.worldToScreen(pt);
            return (
              <g key={`ac_int_${idx}`} transform={`translate(${sp.x}, ${sp.y})`}>
                <circle r={5.5} fill={relColor} stroke={isDark ? '#0F172A' : '#FFFFFF'} strokeWidth={2} />
                <text
                  x={10}
                  y={-8}
                  className="font-display text-[11px] font-bold fill-slate-800 dark:fill-slate-100 select-none pointer-events-none"
                >
                  {line.relation === 'tangent' ? 'T' : `K${idx + 1}`}
                </text>
              </g>
            );
          })}
          <circle cx={sH.x} cy={sH.y} r={3.5} fill={palette.emerald} />
        </g>
      );
    }

    return (
      <g>
        <circle
          cx={sM.x}
          cy={sM.y}
          r={rPx}
          fill={palette.primary}
          fillOpacity={0.07}
          stroke={palette.primary}
          strokeWidth={2.4}
        />
        <line
          x1={sM.x}
          y1={sM.y}
          x2={sRadEnd.x}
          y2={sRadEnd.y}
          stroke={palette.primary}
          strokeWidth={1.6}
          strokeDasharray="4 3"
        />
        {showMeasurements && (
          <text
            x={(sM.x + sRadEnd.x) / 2}
            y={sM.y - 8}
            textAnchor="middle"
            className="font-mono text-[11px] font-semibold select-none pointer-events-none"
            fill={palette.primary}
          >
            r={formatTrNumber(ac.r, 1)}
          </text>
        )}
        {lineEl}
      </g>
    );
  };

  return (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
      {/* Compact Stage Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60">
        <div className="flex items-center gap-1.5">
          {scene.compassRuler?.enabled ? (
            <div className="flex items-center gap-1 p-0.5 bg-slate-200/70 dark:bg-slate-800 rounded-lg">
              <button
                type="button"
                onClick={() => { setActiveTool('select'); setPendingStart(null); }}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                  activeTool === 'select'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <MousePointer2 className="w-3.5 h-3.5" />
                Seç
              </button>
              <button
                type="button"
                onClick={() => { setActiveTool('point'); setPendingStart(null); }}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                  activeTool === 'point'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <CircleDot className="w-3.5 h-3.5" />
                Nokta
              </button>
              <button
                type="button"
                onClick={() => { setActiveTool('ruler_segment'); setPendingStart(null); }}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                  activeTool === 'ruler_segment'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Ruler className="w-3.5 h-3.5" />
                Cetvel
              </button>
              <button
                type="button"
                onClick={() => { setActiveTool('compass_circle'); setPendingStart(null); }}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                  activeTool === 'compass_circle'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Compass className="w-3.5 h-3.5" />
                Pergel
              </button>
              {constructions.length > 0 && (
                <button
                  type="button"
                  onClick={() => { setConstructions([]); setPendingStart(null); }}
                  title="Pergel-cetvel çizimlerini temizle"
                  className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 whitespace-nowrap"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Temizle
                </button>
              )}
            </div>
          ) : (
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Dinamik 2D Geometri Sahnesi · 1:1 Gerçek Ölçek
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowGrid((g) => !g)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 whitespace-nowrap transition-colors"
          >
            <Grid3X3 className="w-3.5 h-3.5" />
            Izgara
          </button>
          <button
            type="button"
            onClick={() => setShowMeasurements((m) => !m)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 whitespace-nowrap transition-colors"
          >
            {showMeasurements ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            Ölçüler
          </button>
          <button
            type="button"
            onClick={() => {
              setConstructions([]);
              setPendingStart(null);
              onResetScene();
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 whitespace-nowrap transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Sıfırla
          </button>
        </div>
      </div>

      {/* Main Interactive SVG Canvas */}
      <div ref={containerRef} className="relative flex-1 min-h-[360px] lg:min-h-[440px] w-full select-none">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${size.width} ${size.height}`}
          className={`w-full h-full touch-none block ${
            activeTool === 'select' ? 'cursor-default' : 'cursor-crosshair'
          }`}
          onPointerMove={handleSvgPointerMove}
          onPointerUp={handleSvgPointerUp}
          onPointerDown={handleSvgClick}
        >
          {/* Coordinate Grid */}
          {showGrid && (
            <g className="pointer-events-none">
              {gridLines.xs.map((x) => {
                const sx = vp.worldToScreen({ x, y: 0 }).x;
                return (
                  <line
                    key={`gx_${x}`}
                    x1={sx}
                    y1={0}
                    x2={sx}
                    y2={size.height}
                    stroke={isDark ? '#1E293B' : '#E2E8F0'}
                    strokeWidth={x === 0 && scene.showAxes ? 1.5 : 1}
                  />
                );
              })}
              {gridLines.ys.map((y) => {
                const sy = vp.worldToScreen({ x: 0, y }).y;
                return (
                  <line
                    key={`gy_${y}`}
                    x1={0}
                    y1={sy}
                    x2={size.width}
                    y2={sy}
                    stroke={isDark ? '#1E293B' : '#E2E8F0'}
                    strokeWidth={y === 0 && scene.showAxes ? 1.5 : 1}
                  />
                );
              })}
            </g>
          )}

          {/* Coordinate Axes (Unit Circle & Analytic Modes) */}
          {scene.showAxes && (() => {
            const origin = vp.worldToScreen({ x: 0, y: 0 });
            return (
              <g className="pointer-events-none">
                <line x1={12} y1={origin.y} x2={size.width - 12} y2={origin.y} stroke={isDark ? '#64748B' : '#94A3B8'} strokeWidth={1.5} />
                <line x1={origin.x} y1={12} x2={origin.x} y2={size.height - 12} stroke={isDark ? '#64748B' : '#94A3B8'} strokeWidth={1.5} />
                <text x={size.width - 18} y={origin.y - 8} className="font-mono text-[11px] fill-slate-500 dark:fill-slate-400">x</text>
                <text x={origin.x + 8} y={22} className="font-mono text-[11px] fill-slate-500 dark:fill-slate-400">y</text>
              </g>
            );
          })()}

          {/* Scene Geometric Objects */}
          {allObjects.map(renderObject)}

          {/* Triangle Inequality Rod Lab */}
          {renderTriangleInequalityWidget()}

          {/* Regular Polygon Dynamic Lab */}
          {renderRegularPolygonWidget()}

          {/* Circular Sector & Archimedes Convergence Lab */}
          {renderCircularSectorWidget()}

          {/* Analytic Circle & Line-Circle Lab */}
          {renderAnalyticCircleWidget()}

          {/* User Compass & Straightedge Constructions */}
          <g className="pointer-events-none">
            {constructions.map((item) => {
              const s1 = vp.worldToScreen(item.p1);
              if (item.kind === 'point') {
                return <circle key={item.id} cx={s1.x} cy={s1.y} r={4} fill={palette.rose} />;
              }
              if (item.kind === 'segment' && item.p2) {
                const s2 = vp.worldToScreen(item.p2);
                return (
                  <line
                    key={item.id}
                    x1={s1.x}
                    y1={s1.y}
                    x2={s2.x}
                    y2={s2.y}
                    stroke={palette.rose}
                    strokeWidth={1.6}
                    strokeDasharray="4 4"
                  />
                );
              }
              if (item.kind === 'circle' && item.radius) {
                return (
                  <circle
                    key={item.id}
                    cx={s1.x}
                    cy={s1.y}
                    r={vp.worldLengthToScreen(item.radius)}
                    fill="none"
                    stroke={palette.rose}
                    strokeWidth={1.4}
                    strokeDasharray="4 4"
                  />
                );
              }
              return null;
            })}

            {/* Live Preview for Compass/Ruler */}
            {pendingStart && pointerWorld && activeTool === 'ruler_segment' && (() => {
              const s1 = vp.worldToScreen(pendingStart);
              const s2 = vp.worldToScreen(pointerWorld);
              return <line x1={s1.x} y1={s1.y} x2={s2.x} y2={s2.y} stroke={palette.rose} strokeWidth={1.5} strokeDasharray="3 3" />;
            })()}
            {pendingStart && pointerWorld && activeTool === 'compass_circle' && (() => {
              const s1 = vp.worldToScreen(pendingStart);
              const r = vp.worldLengthToScreen(dist(pendingStart, pointerWorld));
              return <circle cx={s1.x} cy={s1.y} r={r} fill="none" stroke={palette.rose} strokeWidth={1.4} strokeDasharray="3 3" />;
            })()}
          </g>

          {/* Points & Draggable Handles */}
          {scene.points.map((pt) => {
            if (pt.hidden) return null;
            const worldPos = resolved.points[pt.id];
            if (!worldPos) return null;
            const sp = vp.worldToScreen(worldPos);
            const color = palette[pt.colorRole ?? (pt.draggable ? 'amber' : 'primary')];
            const isActiveDrag = draggingId === pt.id;
            const offset = pt.labelOffset ?? { x: 0, y: -14 };

            return (
              <g
                key={pt.id}
                transform={`translate(${sp.x}, ${sp.y})`}
                className={pt.draggable && activeTool === 'select' ? 'cursor-grab active:cursor-grabbing' : ''}
                onPointerDown={(e) => {
                  if (!pt.draggable || activeTool !== 'select') return;
                  e.stopPropagation();
                  setDraggingId(pt.id);
                  svgRef.current?.setPointerCapture(e.pointerId);
                }}
              >
                {/* Invisible 44px accessible touch hit area */}
                {pt.draggable && <circle r={22} fill="transparent" />}
                {pt.draggable && (
                  <circle
                    r={isActiveDrag ? 13 : 10}
                    fill={color}
                    fillOpacity={isActiveDrag ? 0.25 : 0.14}
                  />
                )}
                <circle
                  r={pt.draggable ? 6 : 4.5}
                  fill={pt.draggable ? color : isDark ? '#0F172A' : '#FFFFFF'}
                  stroke={color}
                  strokeWidth={2.2}
                />
                {pt.label && (
                  <text
                    x={offset.x}
                    y={offset.y}
                    textAnchor="middle"
                    className="font-display text-[13px] font-bold fill-slate-900 dark:fill-slate-100 select-none pointer-events-none"
                  >
                    {pt.label}
                    {pt.showCoordinates &&
                      ` (${formatTrNumber(worldPos.x, 2)}; ${formatTrNumber(worldPos.y, 2)})`}
                  </text>
                )}
              </g>
            );
          })}
        </svg>

        {resolved.quadConvexity && !resolved.quadConvexity.isConvex && (
          <div className="absolute bottom-3 left-3 px-3 py-1.5 rounded-lg bg-rose-700/95 text-white text-xs font-medium pointer-events-none">
            İçbükey dörtgen oluştu (180°’den büyük iç açı) · İşlemler dışbükey dörtgende yapılır.
          </div>
        )}

        {activeTool !== 'select' && (
          <div className="absolute bottom-3 left-3 px-3 py-1.5 rounded-lg bg-slate-900/90 dark:bg-slate-800/95 text-white text-xs font-medium pointer-events-none">
            {activeTool === 'point'
              ? 'Nokta koymak için sahneye tıkla.'
              : activeTool === 'ruler_segment'
              ? pendingStart
                ? 'İkinci ucu seçerek doğru parçasını tamamla.'
                : 'Cetvel için başlangıç noktasını seç.'
              : pendingStart
              ? 'Yarıçap noktasını seçerek çemberi tamamla.'
              : 'Pergel merkezini seç.'}
          </div>
        )}
      </div>

      {/* Parameter Sliders Bar (when present on scene) */}
      {scene.sliders && scene.sliders.length > 0 && (
        <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {scene.sliders.map((sl) => {
            const val = sliderValues[sl.id] ?? sl.initial;
            const isLocked = sl.min === sl.max;
            return (
              <div key={sl.id} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">{sl.label}</span>
                  <span className="font-mono font-semibold tabular-nums text-blue-700 dark:text-sky-400">
                    {formatTrNumber(val, sl.step < 1 ? 1 : 0)}
                    {sl.unit ? ` ${sl.unit}` : ''}
                  </span>
                </div>
                <input
                  type="range"
                  min={sl.min}
                  max={sl.max}
                  step={sl.step}
                  value={val}
                  disabled={isLocked}
                  onChange={(e) => onSliderChange(sl.id, Number(e.target.value))}
                  className="w-full accent-blue-700 dark:accent-sky-400 h-2 bg-slate-200 dark:bg-slate-800 rounded-lg cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
