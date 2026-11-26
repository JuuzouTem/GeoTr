import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ChevronDown,
  ChevronUp,
  Eye,
  Layers,
  RotateCcw,
} from 'lucide-react';
import type { ResolvedSolidMetrics, Scene3DDefinition, SolidKind } from '../types/geometry';
import { computeRightSolidMetrics, formatTrNumber } from '../engine/geometryKernel';

interface GeometryStage3DProps {
  scene3D: Scene3DDefinition;
  onMetricsChange?: (metrics: ResolvedSolidMetrics) => void;
}

const SOLID_LABELS: Record<SolidKind, string> = {
  triangular_prism: 'Üçgen Dik Prizma',
  square_prism: 'Kare Dik Prizma',
  rectangular_prism: 'Dikdörtgenler Prizması',
  hexagonal_prism: 'Altıgen Dik Prizma',
  triangular_pyramid: 'Üçgen Dik Piramit',
  square_pyramid: 'Kare Dik Piramit',
  hexagonal_pyramid: 'Altıgen Dik Piramit',
  right_cylinder: 'Dik Dairesel Silindir',
  right_cone: 'Dik Dairesel Koni',
  sphere: 'Küre',
};

const ALL_MEB_SOLIDS: SolidKind[] = [
  'triangular_prism',
  'square_prism',
  'rectangular_prism',
  'hexagonal_prism',
  'triangular_pyramid',
  'square_pyramid',
  'hexagonal_pyramid',
  'right_cylinder',
  'right_cone',
  'sphere',
];

function isCurvedSolid(kind: SolidKind): boolean {
  return kind === 'right_cylinder' || kind === 'right_cone' || kind === 'sphere';
}

type CameraPreset = 'iso' | 'top' | 'front';

interface BasePoly2D {
  vertices: Array<{ x: number; z: number }>;
  apothem: number;
  edge0Z: number;
}

function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function buildBasePolygonXZ(solidKind: SolidKind, a: number, b: number): BasePoly2D {
  if (solidKind === 'rectangular_prism') {
    const hw = a / 2;
    const hd = b / 2;
    return {
      vertices: [
        { x: -hw, z: hd },
        { x: hw, z: hd },
        { x: hw, z: -hd },
        { x: -hw, z: -hd },
      ],
      apothem: Math.min(hw, hd),
      edge0Z: hd,
    };
  }
  const n = solidKind.startsWith('triangular_')
    ? 3
    : solidKind.startsWith('hexagonal_')
    ? 6
    : 4;
  const R = a / (2 * Math.sin(Math.PI / n));
  const apothem = R * Math.cos(Math.PI / n);
  const theta0 = Math.PI / 2 + Math.PI / n;
  const vertices: Array<{ x: number; z: number }> = [];
  for (let i = 0; i < n; i++) {
    const theta = theta0 - (i * 2 * Math.PI) / n;
    vertices.push({
      x: R * Math.cos(theta),
      z: R * Math.sin(theta),
    });
  }
  return {
    vertices,
    apothem,
    edge0Z: vertices[0].z,
  };
}

function makeShapeFromXZ(verts: Array<{ x: number; z: number }>): THREE.Shape {
  const shape = new THREE.Shape();
  shape.moveTo(verts[0].x, -verts[0].z);
  for (let i = 1; i < verts.length; i++) {
    shape.lineTo(verts[i].x, -verts[i].z);
  }
  shape.closePath();
  return shape;
}

function makeShapeFromXY(verts: Array<{ x: number; y: number }>): THREE.Shape {
  const shape = new THREE.Shape();
  shape.moveTo(verts[0].x, verts[0].y);
  for (let i = 1; i < verts.length; i++) {
    shape.lineTo(verts[i].x, verts[i].y);
  }
  shape.closePath();
  return shape;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
    grad.addColorStop(0, 'rgba(15, 23, 42, 0.34)');
    grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.12)');
    grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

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

interface HingeBinding {
  pivot: THREE.Group;
  closedAngle: number;
  openAngle: number;
}

const _camTargetPos = new THREE.Vector3();
const _camTargetLook = new THREE.Vector3();

export const GeometryStage3D: React.FC<GeometryStage3DProps> = ({
  scene3D,
  onMetricsChange,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const isDark = useIsDarkMode();

  const [solidKind, setSolidKind] = useState<SolidKind>(scene3D.solidKind);
  const [baseEdge, setBaseEdge] = useState<number>(scene3D.baseEdge);
  const [baseDepth, setBaseDepth] = useState<number>(scene3D.baseDepth ?? Math.max(2, scene3D.baseEdge - 1));
  const [height, setHeight] = useState<number>(scene3D.height);
  const [unfold, setUnfold] = useState<number>(scene3D.initialUnfold ?? 0);
  const [xray, setXray] = useState<boolean>(false);
  const [showCrossSection, setShowCrossSection] = useState<boolean>(scene3D.showCrossSection ?? false);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);

  // Sync when lesson step changes
  useEffect(() => {
    setSolidKind(scene3D.solidKind);
    setBaseEdge(scene3D.baseEdge);
    setBaseDepth(scene3D.baseDepth ?? Math.max(2, scene3D.baseEdge - 1));
    setHeight(scene3D.height);
    setUnfold(scene3D.initialUnfold ?? 0);
    setShowCrossSection(scene3D.showCrossSection ?? false);
  }, [scene3D.id, scene3D.solidKind, scene3D.baseEdge, scene3D.baseDepth, scene3D.height, scene3D.initialUnfold, scene3D.showCrossSection]);

  const metrics = useMemo(
    () =>
      computeRightSolidMetrics(
        solidKind,
        baseEdge,
        height,
        baseDepth,
        unfold,
        showCrossSection
      ),
    [solidKind, baseEdge, height, baseDepth, unfold, showCrossSection]
  );

  useEffect(() => {
    onMetricsChange?.(metrics);
  }, [metrics, onMetricsChange]);

  // Mutable Three.js scene state ref (never remounts WebGL on React UI state change)
  const engineRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    solidRoot: THREE.Group;
    hinges: HingeBinding[];
    unfoldUpdaters: Array<(u: number) => void>;
    crossSectionMesh: THREE.Group | null;
    internalGuides: THREE.Group | null;
    currentUnfold: number;
    targetUnfold: number;
    camLerpActive: boolean;
    requestRender: () => void;
    disposeSolid: () => void;
    gridHelper: THREE.GridHelper;
  } | null>(null);

  // Keyboard shortcut H to toggle Cinema / Zen HUD
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((c) => !c);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Initialize WebGLRenderer + Scene ONCE
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = Math.max(320, container.clientWidth);
    const heightPx = Math.max(360, container.clientHeight);

    const scene = new THREE.Scene();
    const bgHex = isDark ? 0x0b1220 : 0xf4f6fa;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.Fog(bgHex, 24, 52);

    const camera = new THREE.PerspectiveCamera(40, width / heightPx, 0.1, 120);
    camera.position.set(7.5, 6.2, 8.8);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, heightPx);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // Mandatory studio environment map via RoomEnvironment
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    // 3-Point Warm/Cool Studio Lighting Rig
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x334155, 0.9);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.45);
    keyLight.position.set(8, 13, 9);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.left = -10;
      keyLight.shadow.camera.right = 10;
      keyLight.shadow.camera.top = 10;
      keyLight.shadow.camera.bottom = -10;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.55);
    rimLight.position.set(-9, 6, -8);
    scene.add(rimLight);

    // Ground Studio Grid + Contact Shadow Plane (offset slightly to prevent Z-fighting)
    const gridHelper = new THREE.GridHelper(22, 22, 0x94a3b8, 0xcbd5e1);
    gridHelper.position.y = -0.025;
    const gridMats = Array.isArray(gridHelper.material) ? gridHelper.material : [gridHelper.material];
    gridMats.forEach((m) => {
      m.transparent = true;
      m.opacity = 0.38;
    });
    scene.add(gridHelper);

    const shadowTex = createContactShadowTexture();
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(11, 11),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.5,
      })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -0.015;
    scene.add(shadowPlane);

    const solidRoot = new THREE.Group();
    scene.add(solidRoot);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 4;
    controls.maxDistance = 30;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.target.set(0, 1.4, 0);
    controls.update();

    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame((now) => {
        if (disposed) return;
        renderDirty = false;
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;

        const eng = engineRef.current;
        let stillAnimating = false;

        if (eng) {
          // Smooth exponential damping for hinged net unfolding
          if (Math.abs(eng.currentUnfold - eng.targetUnfold) > 0.0015) {
            eng.currentUnfold = isSoftwareGl
              ? eng.targetUnfold
              : THREE.MathUtils.damp(eng.currentUnfold, eng.targetUnfold, 10, dt);
            for (const h of eng.hinges) {
              h.pivot.rotation.x = THREE.MathUtils.lerp(h.closedAngle, h.openAngle, eng.currentUnfold);
            }
            for (const updater of eng.unfoldUpdaters) {
              updater(eng.currentUnfold);
            }
            if (eng.internalGuides) {
              eng.internalGuides.visible = eng.currentUnfold < 0.25;
            }
            if (eng.crossSectionMesh) {
              eng.crossSectionMesh.visible = eng.crossSectionMesh.userData.enabled && eng.currentUnfold < 0.08;
            }
            stillAnimating = Math.abs(eng.currentUnfold - eng.targetUnfold) > 0.0015;
          }

          // Smooth camera preset transition
          if (eng.camLerpActive) {
            if (isSoftwareGl) {
              camera.position.copy(_camTargetPos);
              controls.target.copy(_camTargetLook);
              eng.camLerpActive = false;
            } else {
              camera.position.x = THREE.MathUtils.damp(camera.position.x, _camTargetPos.x, 7, dt);
              camera.position.y = THREE.MathUtils.damp(camera.position.y, _camTargetPos.y, 7, dt);
              camera.position.z = THREE.MathUtils.damp(camera.position.z, _camTargetPos.z, 7, dt);
              controls.target.x = THREE.MathUtils.damp(controls.target.x, _camTargetLook.x, 7, dt);
              controls.target.y = THREE.MathUtils.damp(controls.target.y, _camTargetLook.y, 7, dt);
              controls.target.z = THREE.MathUtils.damp(controls.target.z, _camTargetLook.z, 7, dt);
              if (
                camera.position.distanceTo(_camTargetPos) < 0.04 &&
                controls.target.distanceTo(_camTargetLook) < 0.04
              ) {
                camera.position.copy(_camTargetPos);
                controls.target.copy(_camTargetLook);
                eng.camLerpActive = false;
              } else {
                stillAnimating = true;
              }
            }
          }
        }

        const damped = controls.update();
        if (damped && !isSoftwareGl) {
          stillAnimating = true;
        }
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (!disposed && (renderDirty || stillAnimating)) {
            requestRender();
          }
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    const onControlStart = () => {
      if (engineRef.current) engineRef.current.camLerpActive = false;
    };
    controls.addEventListener('start', onControlStart);
    controls.addEventListener('change', requestRender);

    const disposeSolid = () => {
      solidRoot.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments || obj instanceof THREE.Line) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      solidRoot.clear();
    };

    engineRef.current = {
      scene,
      camera,
      renderer,
      controls,
      solidRoot,
      hinges: [],
      unfoldUpdaters: [],
      crossSectionMesh: null,
      internalGuides: null,
      currentUnfold: scene3D.initialUnfold ?? 0,
      targetUnfold: scene3D.initialUnfold ?? 0,
      camLerpActive: false,
      requestRender,
      disposeSolid,
      gridHelper,
    };

    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (!rect || rect.width < 40 || rect.height < 40) return;
      camera.aspect = rect.width / rect.height;
      camera.updateProjectionMatrix();
      renderer.setSize(rect.width, rect.height);
      requestRender();
    });
    ro.observe(container);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('change', requestRender);
      controls.dispose();
      disposeSolid();
      shadowPlane.geometry.dispose();
      (shadowPlane.material as THREE.Material).dispose();
      shadowTex.dispose();
      gridHelper.geometry.dispose();
      gridMats.forEach((m) => m.dispose());
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
      engineRef.current = null;
    };
    // Mount WebGL lifecycle strictly once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update theme background/fog/grid cleanly without recreating WebGL
  useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;
    const bgHex = isDark ? 0x0b1220 : 0xf4f6fa;
    eng.scene.background = new THREE.Color(bgHex);
    eng.scene.fog = new THREE.Fog(bgHex, 24, 52);
    eng.requestRender();
  }, [isDark]);

  // Rebuild articulated composite 3D solid group when dimensions/type/xray/crossSection change
  useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;

    eng.disposeSolid();
    eng.hinges = [];
    eng.unfoldUpdaters = [];
    eng.crossSectionMesh = null;
    eng.internalGuides = null;

    // Normalize visual scale so all solids fit comfortably in the studio frame
    const rawSpan = solidKind === 'sphere'
      ? baseEdge * 2
      : isCurvedSolid(solidKind)
      ? Math.max(baseEdge * 2, height)
      : Math.max(baseEdge, baseDepth, height);
    const scaleFactor = rawSpan > 5.5 ? 5.5 / rawSpan : rawSpan < 2.6 ? 2.6 / rawSpan : 1;
    const a = baseEdge * scaleFactor;
    const b = baseDepth * scaleFactor;
    const h = height * scaleFactor;

    const baseOpacity = xray ? 0.34 : 0.9;
    const latOpacity = xray ? 0.26 : 0.86;
    const highlight = scene3D.highlightPart ?? 'none';

    const baseMat = new THREE.MeshStandardMaterial({
      color: highlight === 'base' ? 0xf59e0b : isDark ? 0x0284c7 : 0x1d4ed8,
      roughness: 0.38,
      metalness: 0.12,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: baseOpacity,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });

    const lateralMat = new THREE.MeshStandardMaterial({
      color: highlight === 'lateral' ? 0xf59e0b : isDark ? 0x38bdf8 : 0x3b82f6,
      roughness: 0.56,
      metalness: 0.08,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: latOpacity,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });

    const edgeMat = new THREE.LineBasicMaterial({
      color: isDark ? 0xe2e8f0 : 0x0f172a,
      transparent: true,
      opacity: 0.85,
    });

    const heightMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.35,
      metalness: 0.25,
    });

    const csMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      roughness: 0.4,
      metalness: 0.1,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.48,
    });

    const addFaceWithEdges = (parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material) => {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = !xray;
      mesh.receiveShadow = true;
      parent.add(mesh);

      const edgesGeo = new THREE.EdgesGeometry(geo, 12);
      const lines = new THREE.LineSegments(edgesGeo, edgeMat);
      parent.add(lines);
    };

    const makeCircleRing = (radius: number, segs = 48): THREE.BufferGeometry => {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= segs; i++) {
        const theta = (i / segs) * Math.PI * 2;
        pts.push(new THREE.Vector3(radius * Math.cos(theta), 0, radius * Math.sin(theta)));
      }
      return new THREE.BufferGeometry().setFromPoints(pts);
    };

    if (solidKind === 'right_cylinder') {
      const r = a;
      const segs = 36;

      // 1. Bottom circle disk sitting at y = 0
      const botGeo = new THREE.CircleGeometry(r, segs);
      botGeo.rotateX(-Math.PI / 2);
      const botMesh = new THREE.Mesh(botGeo, baseMat);
      botMesh.receiveShadow = true;
      eng.solidRoot.add(botMesh);
      eng.solidRoot.add(new THREE.Line(makeCircleRing(r, segs), edgeMat));

      // 2. Unrolling lateral sheet + hinged top cap anchored at back tangent (0, 0, -r)
      const wallPivot = new THREE.Group();
      wallPivot.position.set(0, 0, -r);
      eng.solidRoot.add(wallPivot);

      const vertCount = (segs + 1) * 2;
      const sheetPos = new Float32Array(vertCount * 3);
      const sheetIndices: number[] = [];
      for (let i = 0; i < segs; i++) {
        const b0 = i * 2;
        const t0 = i * 2 + 1;
        const b1 = (i + 1) * 2;
        const t1 = (i + 1) * 2 + 1;
        sheetIndices.push(b0, b1, t1, b0, t1, t0);
      }
      const sheetGeo = new THREE.BufferGeometry();
      const posAttr = new THREE.BufferAttribute(sheetPos, 3);
      sheetGeo.setAttribute('position', posAttr);
      sheetGeo.setIndex(sheetIndices);

      const sheetMesh = new THREE.Mesh(sheetGeo, lateralMat);
      sheetMesh.castShadow = !xray;
      sheetMesh.receiveShadow = true;
      wallPivot.add(sheetMesh);

      // Outline border for unrolling sheet (bottom edge, right seam, top edge, left seam)
      const outlineCount = (segs + 1) * 2 + 1;
      const outlinePos = new Float32Array(outlineCount * 3);
      const outlineGeo = new THREE.BufferGeometry();
      const outlineAttr = new THREE.BufferAttribute(outlinePos, 3);
      outlineGeo.setAttribute('position', outlineAttr);
      const sheetOutline = new THREE.Line(outlineGeo, edgeMat);
      wallPivot.add(sheetOutline);

      // Top lid hinged at local (0, h, 0)
      const topCapPivot = new THREE.Group();
      topCapPivot.position.set(0, h, 0);
      wallPivot.add(topCapPivot);

      const topDiskGeo = new THREE.CircleGeometry(r, segs);
      topDiskGeo.translate(0, r, 0);
      const topDiskMesh = new THREE.Mesh(topDiskGeo, baseMat);
      topDiskMesh.castShadow = !xray;
      topDiskMesh.receiveShadow = true;
      topCapPivot.add(topDiskMesh);

      const topRingGeo = makeCircleRing(r, segs);
      topRingGeo.rotateX(Math.PI / 2);
      topRingGeo.translate(0, r, 0);
      topCapPivot.add(new THREE.Line(topRingGeo, edgeMat));

      eng.hinges.push(
        { pivot: wallPivot, closedAngle: 0, openAngle: -Math.PI / 2 },
        { pivot: topCapPivot, closedAngle: Math.PI / 2, openAngle: 0 }
      );

      const circumference = 2 * Math.PI * r;
      eng.unfoldUpdaters.push((u: number) => {
        const k = 1 - u;
        for (let i = 0; i <= segs; i++) {
          const s = (i / segs - 0.5) * circumference;
          let lx = s;
          let lz = 0;
          if (k > 0.0008) {
            const rb = r / k;
            const theta = s / rb;
            lx = rb * Math.sin(theta);
            lz = rb * (1 - Math.cos(theta));
          }
          const bIdx = i * 2 * 3;
          sheetPos[bIdx] = lx;
          sheetPos[bIdx + 1] = 0;
          sheetPos[bIdx + 2] = lz;

          const tIdx = (i * 2 + 1) * 3;
          sheetPos[tIdx] = lx;
          sheetPos[tIdx + 1] = h;
          sheetPos[tIdx + 2] = lz;

          // Bottom rim forward
          const ob = i * 3;
          outlinePos[ob] = lx;
          outlinePos[ob + 1] = 0;
          outlinePos[ob + 2] = lz;

          // Top rim backward
          const ot = (segs + 1 + (segs - i)) * 3;
          outlinePos[ot] = lx;
          outlinePos[ot + 1] = h;
          outlinePos[ot + 2] = lz;
        }
        // Close outline loop back to start
        const last = (outlineCount - 1) * 3;
        outlinePos[last] = outlinePos[0];
        outlinePos[last + 1] = outlinePos[1];
        outlinePos[last + 2] = outlinePos[2];

        posAttr.needsUpdate = true;
        outlineAttr.needsUpdate = true;
        sheetGeo.computeVertexNormals();
      });

      // 3. Internal altitude rod h + base radius rod r
      const guides = new THREE.Group();
      const rodGeo = new THREE.CylinderGeometry(0.035, 0.035, h, 10);
      rodGeo.translate(0, h / 2, 0);
      guides.add(new THREE.Mesh(rodGeo, heightMat));
      const dotGeo = new THREE.SphereGeometry(0.085, 14, 14);
      guides.add(new THREE.Mesh(dotGeo, heightMat));
      const topDot = new THREE.Mesh(dotGeo.clone(), heightMat);
      topDot.position.set(0, h, 0);
      guides.add(topDot);
      guides.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(0, 0.02, 0),
            new THREE.Vector3(r, 0.02, 0),
          ]),
          new THREE.LineBasicMaterial({ color: 0x10b981 })
        )
      );
      eng.solidRoot.add(guides);
      eng.internalGuides = guides;

      // 4. Horizontal cross-section disk at y = h / 2
      const csGroup = new THREE.Group();
      const csGeo = new THREE.CircleGeometry(r, segs);
      csGeo.rotateX(-Math.PI / 2);
      const csMesh = new THREE.Mesh(csGeo, csMat);
      csMesh.position.y = h / 2;
      csGroup.add(csMesh);
      const csRing = new THREE.Line(makeCircleRing(r, segs), new THREE.LineBasicMaterial({ color: 0x059669 }));
      csRing.position.y = h / 2 + 0.005;
      csGroup.add(csRing);
      csGroup.userData.enabled = showCrossSection;
      csGroup.visible = showCrossSection && eng.currentUnfold < 0.08;
      eng.solidRoot.add(csGroup);
      eng.crossSectionMesh = csGroup;
    } else if (solidKind === 'right_cone') {
      const r = a;
      const l = Math.hypot(r, h);
      const alpha0 = Math.asin(Math.min(0.999, r / l));
      const segs = 36;

      // 1. Base circle sitting at y = 0
      const botGeo = new THREE.CircleGeometry(r, segs);
      botGeo.rotateX(-Math.PI / 2);
      const botMesh = new THREE.Mesh(botGeo, baseMat);
      botMesh.receiveShadow = true;
      eng.solidRoot.add(botMesh);
      eng.solidRoot.add(new THREE.Line(makeCircleRing(r, segs), edgeMat));

      // 2. Isometrically unrolling conical lateral surface anchored at (0, 0, -r)
      const conePivot = new THREE.Group();
      conePivot.position.set(0, 0, -r);
      eng.solidRoot.add(conePivot);

      // Vertex 0 = apex; Vertices 1..(segs+1) = rim points
      const conePos = new Float32Array((segs + 2) * 3);
      const coneIndices: number[] = [];
      for (let i = 0; i < segs; i++) {
        coneIndices.push(0, i + 1, i + 2);
      }
      const coneGeo = new THREE.BufferGeometry();
      const posAttr = new THREE.BufferAttribute(conePos, 3);
      coneGeo.setAttribute('position', posAttr);
      coneGeo.setIndex(coneIndices);

      const coneMesh = new THREE.Mesh(coneGeo, lateralMat);
      coneMesh.castShadow = !xray;
      coneMesh.receiveShadow = true;
      conePivot.add(coneMesh);

      // Outline: apex -> rim[0..segs] -> apex
      const outlinePos = new Float32Array((segs + 3) * 3);
      const outlineGeo = new THREE.BufferGeometry();
      const outlineAttr = new THREE.BufferAttribute(outlinePos, 3);
      outlineGeo.setAttribute('position', outlineAttr);
      conePivot.add(new THREE.Line(outlineGeo, edgeMat));

      eng.unfoldUpdaters.push((u: number) => {
        const alpha = THREE.MathUtils.lerp(alpha0, Math.PI / 2, u);
        const sinA = Math.sin(alpha);
        const cosA = Math.cos(alpha);
        const currR = l * sinA;
        const currH = l * cosA;
        const phiSpan = (2 * Math.PI * r) / Math.max(1e-4, currR);

        // Apex shifted so rim center touch point is at local (0, 0, 0)
        conePos[0] = 0;
        conePos[1] = 0;
        conePos[2] = -l;

        outlinePos[0] = 0;
        outlinePos[1] = 0;
        outlinePos[2] = -l;

        for (let i = 0; i <= segs; i++) {
          const phi = (i / segs - 0.5) * phiSpan;
          const cosP = Math.cos(phi);
          const sinP = Math.sin(phi);
          const px = currR * sinP;
          const py = currH * sinA - currR * cosP * cosA;
          const pz = currH * cosA + currR * cosP * sinA - l;

          const idx = (i + 1) * 3;
          conePos[idx] = px;
          conePos[idx + 1] = py;
          conePos[idx + 2] = pz;

          outlinePos[idx] = px;
          outlinePos[idx + 1] = py;
          outlinePos[idx + 2] = pz;
        }
        const closeIdx = (segs + 2) * 3;
        outlinePos[closeIdx] = 0;
        outlinePos[closeIdx + 1] = 0;
        outlinePos[closeIdx + 2] = -l;

        conePivot.rotation.x = (1 - u) * (alpha0 + Math.PI / 2);
        posAttr.needsUpdate = true;
        outlineAttr.needsUpdate = true;
        coneGeo.computeVertexNormals();
      });

      // 3. Internal altitude rod h (amber), radius r (emerald), slant height l (rose)
      const guides = new THREE.Group();
      const rodGeo = new THREE.CylinderGeometry(0.035, 0.035, h, 10);
      rodGeo.translate(0, h / 2, 0);
      guides.add(new THREE.Mesh(rodGeo, heightMat));
      const dotGeo = new THREE.SphereGeometry(0.085, 14, 14);
      guides.add(new THREE.Mesh(dotGeo, heightMat));
      const apexDot = new THREE.Mesh(dotGeo.clone(), heightMat);
      apexDot.position.set(0, h, 0);
      guides.add(apexDot);
      guides.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(0, 0.02, 0),
            new THREE.Vector3(r, 0.02, 0),
          ]),
          new THREE.LineBasicMaterial({ color: 0x10b981 })
        )
      );
      guides.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(r, 0.02, 0),
            new THREE.Vector3(0, h, 0),
          ]),
          new THREE.LineBasicMaterial({ color: 0xe11d48 })
        )
      );
      eng.solidRoot.add(guides);
      eng.internalGuides = guides;

      // 4. Mid-height horizontal cross-section disk (radius r/2)
      const csGroup = new THREE.Group();
      const csGeo = new THREE.CircleGeometry(r / 2, segs);
      csGeo.rotateX(-Math.PI / 2);
      const csMesh = new THREE.Mesh(csGeo, csMat);
      csMesh.position.y = h / 2;
      csGroup.add(csMesh);
      const csRing = new THREE.Line(makeCircleRing(r / 2, segs), new THREE.LineBasicMaterial({ color: 0x059669 }));
      csRing.position.y = h / 2 + 0.005;
      csGroup.add(csRing);
      csGroup.userData.enabled = showCrossSection;
      csGroup.visible = showCrossSection && eng.currentUnfold < 0.08;
      eng.solidRoot.add(csGroup);
      eng.crossSectionMesh = csGroup;
    } else if (solidKind === 'sphere') {
      const r = a;
      const segs = 40;

      // 1. Sphere shell resting flush on y = 0 (center at y = r)
      const sphGroup = new THREE.Group();
      sphGroup.position.set(0, r, 0);
      eng.solidRoot.add(sphGroup);

      const sphGeo = new THREE.SphereGeometry(r, segs, 28);
      const sphMesh = new THREE.Mesh(sphGeo, lateralMat);
      sphMesh.castShadow = !xray;
      sphMesh.receiveShadow = true;
      sphGroup.add(sphMesh);

      // Equator + 2 meridian wireframe rings for crisp 3D depth cues
      sphGroup.add(new THREE.Line(makeCircleRing(r + 0.008, 56), edgeMat));
      const mer1 = makeCircleRing(r + 0.008, 56);
      mer1.rotateX(Math.PI / 2);
      sphGroup.add(new THREE.Line(mer1, edgeMat));
      const mer2 = makeCircleRing(r + 0.008, 56);
      mer2.rotateZ(Math.PI / 2);
      sphGroup.add(new THREE.Line(mer2, edgeMat));

      // 2. Internal center O + radius rod r + vertical diameter
      const guides = new THREE.Group();
      const dotGeo = new THREE.SphereGeometry(0.1, 14, 14);
      const centerDot = new THREE.Mesh(dotGeo, heightMat);
      centerDot.position.set(0, r, 0);
      guides.add(centerDot);
      guides.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(0, r, 0),
            new THREE.Vector3(r, r, 0),
          ]),
          new THREE.LineBasicMaterial({ color: 0x10b981 })
        )
      );
      guides.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(0, 0, 0),
            new THREE.Vector3(0, 2 * r, 0),
          ]),
          new THREE.LineBasicMaterial({ color: 0xf59e0b })
        )
      );
      eng.solidRoot.add(guides);
      eng.internalGuides = guides;

      // 3. Equatorial Great-Circle Cross-Section Disk (A = pi * r^2)
      const csGroup = new THREE.Group();
      const csGeo = new THREE.CircleGeometry(r, 48);
      csGeo.rotateX(-Math.PI / 2);
      const csMesh = new THREE.Mesh(csGeo, csMat);
      csMesh.position.y = r;
      csGroup.add(csMesh);
      const csRing = new THREE.Line(makeCircleRing(r, 56), new THREE.LineBasicMaterial({ color: 0x059669 }));
      csRing.position.y = r + 0.006;
      csGroup.add(csRing);
      csGroup.userData.enabled = showCrossSection;
      csGroup.visible = showCrossSection;
      eng.solidRoot.add(csGroup);
      eng.crossSectionMesh = csGroup;
    } else {
      // Grade 10 Polyhedral Right Prisms & Right Pyramids
      const basePoly = buildBasePolygonXZ(solidKind, a, b);
      const verts = basePoly.vertices;
      const n = verts.length;
      const isPrism = solidKind.endsWith('_prism');

      // 1. Base polygon sitting flush at y = 0
      const baseShape = makeShapeFromXZ(verts);
      const baseGeo = new THREE.ShapeGeometry(baseShape);
      baseGeo.rotateX(-Math.PI / 2);
      addFaceWithEdges(eng.solidRoot, baseGeo, baseMat);

      // 2. Articulated hinged lateral faces (+ top lid attached to face 0 for prisms)
      const slantH = Math.hypot(h, basePoly.apothem);
      const inwardTilt = Math.atan2(basePoly.apothem, h);

      for (let i = 0; i < n; i++) {
        const p0 = verts[i];
        const p1 = verts[(i + 1) % n];
        const dx = p1.x - p0.x;
        const dz = p1.z - p0.z;
        const edgeLen = Math.hypot(dx, dz);
        const ex = dx / edgeLen;
        const ez = dz / edgeLen;
        const mx = (p0.x + p1.x) / 2;
        const mz = (p0.z + p1.z) / 2;

        const hingeFrame = new THREE.Group();
        hingeFrame.position.set(mx, 0, mz);
        hingeFrame.rotation.y = Math.atan2(-ez, ex);
        eng.solidRoot.add(hingeFrame);

        const flapPivot = new THREE.Group();
        hingeFrame.add(flapPivot);

        if (isPrism) {
          const rectShape = makeShapeFromXY([
            { x: -edgeLen / 2, y: 0 },
            { x: edgeLen / 2, y: 0 },
            { x: edgeLen / 2, y: h },
            { x: -edgeLen / 2, y: h },
          ]);
          const rectGeo = new THREE.ShapeGeometry(rectShape);
          addFaceWithEdges(flapPivot, rectGeo, lateralMat);
          eng.hinges.push({ pivot: flapPivot, closedAngle: 0, openAngle: Math.PI / 2 });

          if (i === 0) {
            const topLidPivot = new THREE.Group();
            topLidPivot.position.set(0, h, 0);
            flapPivot.add(topLidPivot);

            const lidVertsXY = verts.map((v) => ({
              x: v.x,
              y: basePoly.edge0Z - v.z,
            }));
            const lidGeo = new THREE.ShapeGeometry(makeShapeFromXY(lidVertsXY));
            addFaceWithEdges(topLidPivot, lidGeo, baseMat);
            eng.hinges.push({
              pivot: topLidPivot,
              closedAngle: -Math.PI / 2,
              openAngle: 0,
            });
          }
        } else {
          const triShape = makeShapeFromXY([
            { x: -edgeLen / 2, y: 0 },
            { x: edgeLen / 2, y: 0 },
            { x: 0, y: slantH },
          ]);
          const triGeo = new THREE.ShapeGeometry(triShape);
          addFaceWithEdges(flapPivot, triGeo, lateralMat);
          eng.hinges.push({
            pivot: flapPivot,
            closedAngle: -inwardTilt,
            openAngle: Math.PI / 2,
          });
        }
      }

      // 3. Internal altitude rod h
      const guides = new THREE.Group();
      const rodGeo = new THREE.CylinderGeometry(0.035, 0.035, h, 10);
      rodGeo.translate(0, h / 2, 0);
      guides.add(new THREE.Mesh(rodGeo, heightMat));

      const dotGeo = new THREE.SphereGeometry(0.085, 14, 14);
      guides.add(new THREE.Mesh(dotGeo, heightMat));
      const topDot = new THREE.Mesh(dotGeo.clone(), heightMat);
      topDot.position.set(0, h, 0);
      guides.add(topDot);

      if (!isPrism) {
        guides.add(
          new THREE.Line(
            new THREE.BufferGeometry().setFromPoints([
              new THREE.Vector3(0, 0.02, 0),
              new THREE.Vector3(0, 0.02, basePoly.edge0Z),
            ]),
            new THREE.LineBasicMaterial({ color: 0x10b981 })
          )
        );
        guides.add(
          new THREE.Line(
            new THREE.BufferGeometry().setFromPoints([
              new THREE.Vector3(0, 0.02, basePoly.edge0Z),
              new THREE.Vector3(0, h, 0),
            ]),
            new THREE.LineBasicMaterial({ color: 0xe11d48 })
          )
        );
      } else if (solidKind === 'square_prism' || solidKind === 'rectangular_prism') {
        guides.add(
          new THREE.Line(
            new THREE.BufferGeometry().setFromPoints([
              new THREE.Vector3(verts[0].x, 0.02, verts[0].z),
              new THREE.Vector3(verts[2].x, h, verts[2].z),
            ]),
            new THREE.LineBasicMaterial({ color: 0xe11d48 })
          )
        );
      }
      eng.solidRoot.add(guides);
      eng.internalGuides = guides;

      // 4. Horizontal Cross-Section Plane at y = h / 2
      const csGroup = new THREE.Group();
      const csScale = isPrism ? 1.0 : 0.5;
      const csVerts = verts.map((v) => ({ x: v.x * csScale, z: v.z * csScale }));
      const csGeo = new THREE.ShapeGeometry(makeShapeFromXZ(csVerts));
      csGeo.rotateX(-Math.PI / 2);
      const csMesh = new THREE.Mesh(csGeo, csMat);
      csMesh.position.y = h / 2;
      csGroup.add(csMesh);

      const csOutline = new THREE.LineSegments(
        new THREE.EdgesGeometry(csGeo, 10),
        new THREE.LineBasicMaterial({ color: 0x059669 })
      );
      csOutline.position.y = h / 2 + 0.005;
      csGroup.add(csOutline);
      csGroup.userData.enabled = showCrossSection;
      csGroup.visible = showCrossSection && eng.currentUnfold < 0.08;
      eng.solidRoot.add(csGroup);
      eng.crossSectionMesh = csGroup;
    }

    // Apply current fold state immediately
    const effectiveUnfold = solidKind === 'sphere' ? 0 : eng.currentUnfold;
    for (const hg of eng.hinges) {
      hg.pivot.rotation.x = THREE.MathUtils.lerp(hg.closedAngle, hg.openAngle, effectiveUnfold);
    }
    for (const updater of eng.unfoldUpdaters) {
      updater(effectiveUnfold);
    }
    if (eng.internalGuides) {
      eng.internalGuides.visible = solidKind === 'sphere' ? true : effectiveUnfold < 0.25;
    }
    eng.requestRender();
  }, [solidKind, baseEdge, baseDepth, height, xray, showCrossSection, isDark, scene3D.highlightPart]);

  // Smoothly animate unfold target
  useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;
    eng.targetUnfold = unfold;
    eng.requestRender();
  }, [unfold]);

  const setCameraPreset = (preset: CameraPreset) => {
    const eng = engineRef.current;
    if (!eng) return;
    if (preset === 'iso') {
      _camTargetPos.set(7.5, 6.2, 8.8);
      _camTargetLook.set(0, 1.4, 0);
    } else if (preset === 'top') {
      _camTargetPos.set(0.01, 13.5, 0.2);
      _camTargetLook.set(0, 0, 0);
    } else {
      _camTargetPos.set(0, 2.8, 10.5);
      _camTargetLook.set(0, 1.6, 0);
    }
    eng.camLerpActive = true;
    eng.requestRender();
  };

  const handleReset = () => {
    setSolidKind(scene3D.solidKind);
    setBaseEdge(scene3D.baseEdge);
    setBaseDepth(scene3D.baseDepth ?? Math.max(2, scene3D.baseEdge - 1));
    setHeight(scene3D.height);
    setUnfold(scene3D.initialUnfold ?? 0);
    setXray(false);
    setShowCrossSection(scene3D.showCrossSection ?? false);
    setCameraPreset('iso');
  };

  const availableSolids = scene3D.allowedSolids ?? ALL_MEB_SOLIDS;

  return (
    <div className="relative flex flex-col h-full min-h-[460px] lg:min-h-[540px] bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
      {/* Minimal Top-Left Spec Header (Zero Viewport Occlusion, No backdrop-filter) */}
      <div className="pointer-events-none absolute top-3 left-3 z-10 flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-800 text-xs">
        <span className="font-semibold text-slate-900 dark:text-slate-100">
          {SOLID_LABELS[solidKind]}
        </span>
        <span className="text-slate-300 dark:text-slate-700">·</span>
        <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400">
          {solidKind === 'sphere' ? `r = ${formatTrNumber(baseEdge, 1)} br` : `Açınım %${Math.round(unfold * 100)}`}
        </span>
      </div>

      {/* Isolated WebGL Canvas Container */}
      <div ref={mountRef} className="w-full h-full flex-1 min-h-[460px] lg:min-h-[540px]" />

      {/* Collapsible Bottom Control Dock (Per Three.js Skill Section 5, solid/rgba only — no backdrop-blur) */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 w-[min(96%,720px)] flex flex-col items-center">
        <button
          type="button"
          onClick={() => setDockCollapsed((c) => !c)}
          className="inline-flex items-center gap-1 px-3 py-1 rounded-t-lg bg-white/95 dark:bg-slate-900/95 border border-b-0 border-slate-200 dark:border-slate-700 text-[11px] font-medium text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white cursor-pointer"
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="w-3.5 h-3.5" />
              Kontrolleri Göster
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5" />
              Kontrolleri Gizle
            </>
          )}
        </button>

        {!dockCollapsed && (
          <div className="w-full p-3 rounded-xl bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-700 shadow-lg flex flex-col gap-2.5">
            {/* Row 1: Solid Switcher (if enabled) + Camera Presets + Toggles */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              {scene3D.allowSolidSwitch ? (
                <select
                  aria-label="Katı cisim türü"
                  value={solidKind}
                  onChange={(e) => setSolidKind(e.target.value as SolidKind)}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-900 dark:text-slate-100 cursor-pointer"
                >
                  {availableSolids.map((sk) => (
                    <option key={sk} value={sk}>
                      {SOLID_LABELS[sk]}
                    </option>
                  ))}
                </select>
              ) : (
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Sürükleyerek döndür · Tekerlekle yakınlaştır
                </span>
              )}

              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={() => setXray((x) => !x)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium border cursor-pointer transition-colors ${
                    xray
                      ? 'bg-blue-50 dark:bg-sky-950/60 border-blue-600 dark:border-sky-400 text-blue-800 dark:text-sky-200'
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <Eye className="w-3 h-3" />
                  Şeffaf
                </button>
                <button
                  type="button"
                  onClick={() => setShowCrossSection((c) => !c)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium border cursor-pointer transition-colors ${
                    showCrossSection
                      ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-600 dark:border-emerald-400 text-emerald-800 dark:text-emerald-200'
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <Layers className="w-3 h-3" />
                  Kesit
                </button>
                <button
                  type="button"
                  onClick={() => setCameraPreset('iso')}
                  className="px-2 py-1 rounded-md text-[11px] font-medium bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                >
                  İzometrik
                </button>
                <button
                  type="button"
                  onClick={() => setCameraPreset('top')}
                  className="px-2 py-1 rounded-md text-[11px] font-medium bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                >
                  Üstten
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  title="Sıfırla"
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                </button>
              </div>
            </div>

            {/* Row 2: Unfolding Net Slider + Optional Dimension Sliders */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
              {solidKind === 'sphere' ? (
                <div className={`text-[11px] font-medium text-slate-600 dark:text-slate-300 ${scene3D.allowDimensionSliders ? '' : 'sm:col-span-3'}`}>
                  Küre yüzeyi düzleme açılamaz · Kesit ile büyük daireyi incele
                </div>
              ) : (
                <div className={`flex flex-col gap-1 ${scene3D.allowDimensionSliders ? '' : 'sm:col-span-3'}`}>
                  <div className="flex justify-between text-[11px]">
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      Açınım (Katla / Aç)
                    </span>
                    <span className="font-mono font-semibold tabular-nums text-blue-700 dark:text-sky-400">
                      %{Math.round(unfold * 100)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={unfold}
                    onChange={(e) => setUnfold(Number(e.target.value))}
                    aria-label="Açınım yüzdesi"
                    className="w-full accent-blue-700 dark:accent-sky-400 h-1.5 bg-slate-200 dark:bg-slate-800 rounded-lg cursor-pointer"
                  />
                </div>
              )}

              {scene3D.allowDimensionSliders && (
                <>
                  <div className={`flex flex-col gap-1 ${solidKind === 'sphere' ? 'sm:col-span-2' : ''}`}>
                    <div className="flex justify-between text-[11px]">
                      <span className="font-medium text-slate-700 dark:text-slate-300">
                        {isCurvedSolid(solidKind) ? 'Yarıçap (r)' : 'Taban Ayrıtı (a)'}
                      </span>
                      <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        {formatTrNumber(baseEdge, 1)} br
                      </span>
                    </div>
                    <input
                      type="range"
                      min={1.5}
                      max={isCurvedSolid(solidKind) ? 6 : 8}
                      step={0.5}
                      value={baseEdge}
                      onChange={(e) => setBaseEdge(Number(e.target.value))}
                      aria-label={isCurvedSolid(solidKind) ? 'Yarıçap' : 'Taban ayrıtı'}
                      className="w-full accent-emerald-600 dark:accent-emerald-400 h-1.5 bg-slate-200 dark:bg-slate-800 rounded-lg cursor-pointer"
                    />
                  </div>
                  {solidKind !== 'sphere' && (
                    <div className="flex flex-col gap-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="font-medium text-slate-700 dark:text-slate-300">Yükseklik (h)</span>
                        <span className="font-mono font-semibold tabular-nums text-amber-700 dark:text-amber-400">
                          {formatTrNumber(height, 1)} br
                        </span>
                      </div>
                      <input
                        type="range"
                        min={2}
                        max={9}
                        step={0.5}
                        value={height}
                        onChange={(e) => setHeight(Number(e.target.value))}
                        aria-label="Yükseklik"
                        className="w-full accent-amber-600 dark:accent-amber-400 h-1.5 bg-slate-200 dark:bg-slate-800 rounded-lg cursor-pointer"
                      />
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
