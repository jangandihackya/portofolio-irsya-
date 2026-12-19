import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ArrowUpRight, Layers, RotateCcw } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { playClick, playOpen, playTab } from '../utils/sound';

interface HeroStudio3DProps {
  theme: 'light' | 'dark';
  onSelectProject?: (projectId: string) => void;
  audioEnergyRef?: React.MutableRefObject<number>;
}

interface PlateMeta {
  id: string;
  title: string;
  subtitle: string;
  accentHex: string;
}

const PLATE_ITEMS: PlateMeta[] = [
  {
    id: 'aman-qr',
    title: 'Aman QR',
    subtitle: 'Keamanan Tautan & Anti-Hoaks',
    accentHex: '#10b981',
  },
  {
    id: 'nusakala',
    title: 'Nusakala',
    subtitle: 'Action-Puzzle 3D Nusantara',
    accentHex: '#f59e0b',
  },
  {
    id: 'clipforge-ai',
    title: 'ClipForge AI',
    subtitle: 'Editor Klip Video Otomatis',
    accentHex: '#3b82f6',
  },
  {
    id: 'kasirloka',
    title: 'KasirLoka',
    subtitle: 'Dasbor Kasir & Stok Real-Time',
    accentHex: '#0d9488',
  },
];

// Pre-allocated math helpers (zero GC inside animation loop)
const _colorTarget = new THREE.Color();
const _hemiSkyTarget = new THREE.Color();
const _hemiGroundTarget = new THREE.Color();
const _pointerNdc = new THREE.Vector2();
const _dummy = new THREE.Object3D();

let cachedIsSoftwareGl: boolean | null = null;

function detectSoftwareGl(): boolean {
  if (cachedIsSoftwareGl !== null) return cachedIsSoftwareGl;
  try {
    const probe = document.createElement('canvas');
    probe.width = 1;
    probe.height = 1;
    const gl = probe.getContext('webgl2');
    if (!gl) {
      cachedIsSoftwareGl = true;
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    cachedIsSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return cachedIsSoftwareGl;
  } catch {
    cachedIsSoftwareGl = true;
    return true;
  }
}

function createRoundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const s = new THREE.Shape();
  const x = -width / 2;
  const y = -height / 2;
  s.moveTo(x + radius, y);
  s.lineTo(x + width - radius, y);
  s.quadraticCurveTo(x + width, y, x + width, y + radius);
  s.lineTo(x + width, y + height - radius);
  s.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  s.lineTo(x + radius, y + height);
  s.quadraticCurveTo(x, y + height, x, y + height - radius);
  s.lineTo(x, y + radius);
  s.quadraticCurveTo(x, y, x + radius, y);
  return s;
}

function drawRoundedBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function createProjectPlateTexture(
  projectId: string,
  isDark: boolean,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 680;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    // Rich card base
    ctx.fillStyle = isDark ? '#151519' : '#fafaf8';
    ctx.fillRect(0, 0, 1024, 680);

    // Subtle hairline inner frame
    ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(24,24,27,0.08)';
    ctx.lineWidth = 4;
    drawRoundedBox(ctx, 28, 28, 968, 624, 34);
    ctx.stroke();

    const textPrimary = isDark ? '#f4f4f5' : '#18181b';
    const textMuted = isDark ? '#a1a1aa' : '#52525b';
    const surfaceSubtle = isDark ? '#1f1f25' : '#efefec';

    if (projectId === 'clipforge-ai') {
      const accent = '#3b82f6';
      // Header bar
      ctx.fillStyle = accent;
      drawRoundedBox(ctx, 68, 68, 128, 36, 10);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '600 20px sans-serif';
      ctx.fillText('AI & VIDEO', 84, 93);

      ctx.fillStyle = textMuted;
      ctx.font = '500 24px sans-serif';
      ctx.fillText('9:16  ·  1:1  ·  16:9', 748, 94);

      // Title
      ctx.fillStyle = textPrimary;
      ctx.font = '700 68px Georgia, serif';
      ctx.fillText('ClipForge AI', 68, 188);

      ctx.fillStyle = textMuted;
      ctx.font = '400 28px sans-serif';
      ctx.fillText('Ubah video panjang menjadi klip siap unggah', 68, 236);

      // Timeline preview panel
      ctx.fillStyle = surfaceSubtle;
      drawRoundedBox(ctx, 68, 288, 888, 284, 24);
      ctx.fill();

      // Audio waveform bars
      const bars = 38;
      for (let i = 0; i < bars; i++) {
        const amp = 28 + Math.abs(Math.sin(i * 0.55) * 86 + Math.cos(i * 1.15) * 38);
        const bx = 104 + i * 21.5;
        const active = i >= 12 && i <= 24;
        ctx.fillStyle = active ? accent : isDark ? 'rgba(161,161,170,0.3)' : 'rgba(82,82,91,0.22)';
        drawRoundedBox(ctx, bx, 430 - amp / 2, 11, amp, 5);
        ctx.fill();
      }

      // Highlighted clip bracket
      ctx.strokeStyle = accent;
      ctx.lineWidth = 5;
      drawRoundedBox(ctx, 354, 326, 286, 208, 16);
      ctx.stroke();

      // Playhead line
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(496, 314, 4, 232);
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(498, 314, 10, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = textMuted;
      ctx.font = '500 22px sans-serif';
      ctx.fillText('Klik untuk buka detail & simulasi  ↗', 68, 616);
    } else if (projectId === 'nusakala') {
      const accent = '#f59e0b';
      // Header pill
      ctx.fillStyle = 'rgba(245,158,11,0.18)';
      drawRoundedBox(ctx, 68, 68, 198, 36, 10);
      ctx.fill();
      ctx.fillStyle = accent;
      ctx.font = '600 20px sans-serif';
      ctx.fillText('GAME & BUDAYA', 84, 93);

      ctx.fillStyle = textMuted;
      ctx.font = '500 24px sans-serif';
      ctx.fillText('Interaktif · 2025', 770, 94);

      // Title
      ctx.fillStyle = textPrimary;
      ctx.font = '700 68px Georgia, serif';
      ctx.fillText('Nusakala', 68, 188);

      ctx.fillStyle = textMuted;
      ctx.font = '400 28px sans-serif';
      ctx.fillText('Petualangan aksi & teka-teki 3D · 9 wilayah', 68, 236);

      // Stylized stepped monument silhouette (Borobudur/candi geometry)
      ctx.fillStyle = surfaceSubtle;
      drawRoundedBox(ctx, 68, 288, 888, 284, 24);
      ctx.fill();

      // Warm horizon sun
      const sunGrad = ctx.createRadialGradient(730, 390, 12, 730, 390, 110);
      sunGrad.addColorStop(0, 'rgba(245,158,11,0.85)');
      sunGrad.addColorStop(1, 'rgba(245,158,11,0)');
      ctx.fillStyle = sunGrad;
      ctx.beginPath();
      ctx.arc(730, 390, 110, 0, Math.PI * 2);
      ctx.fill();

      // Layered temple terraces
      ctx.fillStyle = isDark ? '#2d261e' : '#dcd3c2';
      ctx.fillRect(190, 514, 420, 30);
      ctx.fillStyle = isDark ? '#3a3024' : '#cfc2aa';
      ctx.fillRect(240, 480, 320, 34);
      ctx.fillStyle = isDark ? '#4a3c2b' : '#c0af92';
      ctx.fillRect(295, 444, 210, 36);
      ctx.fillStyle = accent;
      ctx.fillRect(348, 412, 104, 32);
      ctx.beginPath();
      ctx.moveTo(400, 346);
      ctx.lineTo(432, 412);
      ctx.lineTo(368, 412);
      ctx.closePath();
      ctx.fill();

      // Geometric accent lines
      ctx.strokeStyle = 'rgba(245,158,11,0.45)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(116, 546);
      ctx.lineTo(908, 546);
      ctx.stroke();

      ctx.fillStyle = textMuted;
      ctx.font = '500 22px sans-serif';
      ctx.fillText('Klik untuk buka detail & simulasi  ↗', 68, 616);
    } else if (projectId === 'aman-qr') {
      const accent = '#10b981';
      // Header pill
      ctx.fillStyle = 'rgba(16,185,129,0.18)';
      drawRoundedBox(ctx, 68, 68, 198, 36, 10);
      ctx.fill();
      ctx.fillStyle = accent;
      ctx.font = '600 20px sans-serif';
      ctx.fillText('KEAMANAN WEB', 84, 93);

      ctx.fillStyle = textMuted;
      ctx.font = '500 24px sans-serif';
      ctx.fillText('Parser URL', 824, 94);

      // Title
      ctx.fillStyle = textPrimary;
      ctx.font = '700 68px Georgia, serif';
      ctx.fillText('Aman QR', 68, 188);

      ctx.fillStyle = textMuted;
      ctx.font = '400 28px sans-serif';
      ctx.fillText('Periksa keaslian tautan di balik kode QR', 68, 236);

      // Scanner panel
      ctx.fillStyle = surfaceSubtle;
      drawRoundedBox(ctx, 68, 288, 888, 284, 24);
      ctx.fill();

      // Stylized QR matrix on left
      const qrX = 128;
      const qrY = 330;
      const cell = 24;
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const isFinder = (r < 3 && c < 3) || (r < 3 && c >= 5) || (r >= 5 && c < 3);
          const isDot = (r * 7 + c * 3) % 3 === 0;
          if (isFinder || isDot) {
            ctx.fillStyle = isFinder ? accent : isDark ? '#e4e4e7' : '#27272a';
            ctx.fillRect(qrX + c * cell, qrY + r * cell, cell - 4, cell - 4);
          }
        }
      }

      // Scanning line
      ctx.fillStyle = accent;
      ctx.fillRect(114, 422, 218, 5);

      // Verification status card on right
      ctx.fillStyle = isDark ? '#182420' : '#e6f6ef';
      drawRoundedBox(ctx, 396, 336, 512, 188, 20);
      ctx.fill();
      ctx.strokeStyle = 'rgba(16,185,129,0.5)';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = accent;
      ctx.font = '700 32px sans-serif';
      ctx.fillText('✓  Tautan Terverifikasi', 438, 408);

      ctx.fillStyle = textMuted;
      ctx.font = '400 24px monospace';
      ctx.fillText('Protokol HTTPS · Domain jelas', 438, 464);

      ctx.fillStyle = textMuted;
      ctx.font = '500 22px sans-serif';
      ctx.fillText('Klik untuk buka detail & simulasi  ↗', 68, 616);
    } else {
      const accent = '#0d9488';
      // Header pill
      ctx.fillStyle = 'rgba(13,148,136,0.18)';
      drawRoundedBox(ctx, 68, 68, 232, 36, 10);
      ctx.fill();
      ctx.fillStyle = accent;
      ctx.font = '600 20px sans-serif';
      ctx.fillText('DASHBOARD & SAAS', 84, 93);

      ctx.fillStyle = textMuted;
      ctx.font = '500 24px sans-serif';
      ctx.fillText('POS · Multi-Cabang', 738, 94);

      // Title
      ctx.fillStyle = textPrimary;
      ctx.font = '700 68px Georgia, serif';
      ctx.fillText('KasirLoka', 68, 188);

      ctx.fillStyle = textMuted;
      ctx.font = '400 28px sans-serif';
      ctx.fillText('Dasbor kasir & kendali stok real-time', 68, 236);

      // POS Analytics preview panel
      ctx.fillStyle = surfaceSubtle;
      drawRoundedBox(ctx, 68, 288, 888, 284, 24);
      ctx.fill();

      // KPI Mini Cards
      const kpis = [
        { label: 'OMZET 7 HARI', val: 'Rp 14,8 jt', col: accent },
        { label: 'TRANSAKSI', val: '168 Order', col: textPrimary },
        { label: 'STOK MENIPIS', val: '2 SKU', col: '#f59e0b' },
      ];
      kpis.forEach((kpi, idx) => {
        const kx = 104 + idx * 276;
        ctx.fillStyle = isDark ? '#16161b' : '#ffffff';
        drawRoundedBox(ctx, kx, 318, 252, 104, 16);
        ctx.fill();
        ctx.fillStyle = textMuted;
        ctx.font = '600 17px sans-serif';
        ctx.fillText(kpi.label, kx + 20, 352);
        ctx.fillStyle = kpi.col;
        ctx.font = '700 30px sans-serif';
        ctx.fillText(kpi.val, kx + 20, 396);
      });

      // Live Inventory Progress Bars
      const stockBars = [
        { name: 'Kopi Gula Aren', pct: 0.78, warn: false },
        { name: 'Matcha Oat Latte', pct: 0.32, warn: true },
        { name: 'Croissant Mentega', pct: 0.62, warn: false },
      ];
      stockBars.forEach((bar, idx) => {
        const by = 452 + idx * 38;
        ctx.fillStyle = textMuted;
        ctx.font = '500 20px sans-serif';
        ctx.fillText(bar.name, 104, by + 18);

        ctx.fillStyle = isDark ? '#27272f' : '#e4e4e7';
        drawRoundedBox(ctx, 360, by, 544, 20, 10);
        ctx.fill();

        ctx.fillStyle = bar.warn ? '#f59e0b' : accent;
        drawRoundedBox(ctx, 360, by, Math.round(544 * bar.pct), 20, 10);
        ctx.fill();
      });

      ctx.fillStyle = textMuted;
      ctx.font = '500 22px sans-serif';
      ctx.fillText('Klik untuk buka detail & simulasi  ↗', 68, 616);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

function createPlinthBadgeTexture(isDark: boolean, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = isDark ? '#1b1b20' : '#e8e8e4';
    ctx.fillRect(0, 0, 512, 128);
    ctx.fillStyle = isDark ? '#e4e4e7' : '#18181b';
    ctx.font = '600 32px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('IRSYA WAHYUDI', 256, 58);
    ctx.fillStyle = isDark ? '#60a5fa' : '#2563eb';
    ctx.font = '500 20px sans-serif';
    ctx.fillText('WEB DEVELOPER · KARYA PILIHAN', 256, 94);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 22, 128, 128, 122);
    grad.addColorStop(0, 'rgba(0,0,0,0.48)');
    grad.addColorStop(0.55, 'rgba(0,0,0,0.16)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export function HeroStudio3D({ theme, onSelectProject, audioEnergyRef }: HeroStudio3DProps) {
  const { t } = useLanguage();
  const mountRef = useRef<HTMLDivElement | null>(null);
  const themeRef = useRef<'light' | 'dark'>(theme);
  const explodedRef = useRef(true);
  const resetSignalRef = useRef(0);
  const audioEnergyPropRef = useRef(audioEnergyRef);
  const onSelectRef = useRef(onSelectProject);

  const [isExploded, setIsExploded] = useState(true);
  const [hoveredProject, setHoveredProject] = useState<PlateMeta | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  useEffect(() => {
    explodedRef.current = isExploded;
  }, [isExploded]);

  useEffect(() => {
    onSelectRef.current = onSelectProject;
  }, [onSelectProject]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();

    const scene = new THREE.Scene();
    const initialBg = themeRef.current === 'dark' ? 0x111114 : 0xf2f1ee;
    scene.background = new THREE.Color(initialBg);
    scene.fog = new THREE.Fog(initialBg, 8.5, 18);

    const width = container.clientWidth || 480;
    const height = container.clientHeight || 380;

    const camera = new THREE.PerspectiveCamera(35, width / height, 0.1, 40);
    camera.position.set(0, 0.52, 6.95);
    camera.lookAt(0, 0.08, 0);

    let renderer: THREE.WebGLRenderer;
    let envTarget: THREE.WebGLRenderTarget;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
      renderer.setSize(width, height);
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFShadowMap;
      container.appendChild(renderer.domElement);

      // Studio environment reflection
      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
      scene.environment = envTarget.texture;
      roomEnv.dispose();
      pmremGenerator.dispose();
    } catch {
      setWebglUnavailable(true);
      return;
    }

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

    // Warm/cool 3-point lighting rig
    const hemiLight = new THREE.HemisphereLight(
      themeRef.current === 'dark' ? 0xcbd5e1 : 0xffffff,
      themeRef.current === 'dark' ? 0x18181b : 0xd6d3d1,
      themeRef.current === 'dark' ? 0.95 : 1.15,
    );
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff4e6, 2.2);
    keyLight.position.set(4.8, 6.4, 5.2);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.left = -3.8;
      keyLight.shadow.camera.right = 3.8;
      keyLight.shadow.camera.top = 3.8;
      keyLight.shadow.camera.bottom = -3.8;
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 16;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x60a5fa, 1.45);
    rimLight.position.set(-4.5, 2.4, -3.2);
    scene.add(rimLight);

    // Disposable tracking
    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const textures: THREE.Texture[] = [];

    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      geometries.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      materials.push(m);
      return m;
    };
    const trackTex = <T extends THREE.Texture>(t: T): T => {
      textures.push(t);
      return t;
    };

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // Materials
    const plinthMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: themeRef.current === 'dark' ? 0x1e1e23 : 0xe4e3df,
        roughness: 0.68,
        metalness: 0.16,
      }),
    );

    const metalTrimMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: themeRef.current === 'dark' ? 0xd4d4d8 : 0x52525b,
        roughness: 0.24,
        metalness: 0.9,
        clearcoat: 0.35,
      }),
    );

    const cardFrameMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: themeRef.current === 'dark' ? 0x26262c : 0xd9d8d3,
        roughness: 0.45,
        metalness: 0.35,
      }),
    );

    const badgeDarkTex = trackTex(createPlinthBadgeTexture(true, maxAnisotropy));
    const badgeLightTex = trackTex(createPlinthBadgeTexture(false, maxAnisotropy));
    const badgeMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: themeRef.current === 'dark' ? badgeDarkTex : badgeLightTex,
        roughness: 0.45,
        metalness: 0.12,
      }),
    );

    // Contact shadow plane
    const shadowTex = trackTex(createContactShadowTexture());
    const shadowPlane = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(5.8, 5.8)),
      trackMat(
        new THREE.MeshBasicMaterial({
          map: shadowTex,
          transparent: true,
          opacity: themeRef.current === 'dark' ? 0.52 : 0.28,
          depthWrite: false,
        }),
      ),
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -1.52;
    rootGroup.add(shadowPlane);

    // Sculpted beveled studio plinth
    const baseShape = createRoundedRectShape(3.8, 2.0, 0.26);
    const baseGeo = trackGeo(
      new THREE.ExtrudeGeometry(baseShape, {
        depth: 0.28,
        bevelEnabled: true,
        bevelThickness: 0.055,
        bevelSize: 0.055,
        bevelSegments: 4,
      }),
    );
    baseGeo.rotateX(-Math.PI / 2);
    const plinth = new THREE.Mesh(baseGeo, plinthMat);
    plinth.position.y = -1.46;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    rootGroup.add(plinth);

    // Front identity nameplate on plinth
    const badgePlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.75, 0.42)), badgeMat);
    badgePlane.position.set(0, -1.24, 1.058);
    rootGroup.add(badgePlane);

    // Subtle metallic pedestal spine behind cards
    const spineGeo = trackGeo(new THREE.CylinderGeometry(0.05, 0.075, 1.9, 20));
    const spine = new THREE.Mesh(spineGeo, metalTrimMat);
    spine.position.set(0, -0.3, -0.68);
    rootGroup.add(spine);

    // 4 real interactive project card plates
    const cardShape = createRoundedRectShape(2.36, 1.56, 0.13);
    const cardBodyGeo = trackGeo(
      new THREE.ExtrudeGeometry(cardShape, {
        depth: 0.058,
        bevelEnabled: true,
        bevelThickness: 0.016,
        bevelSize: 0.016,
        bevelSegments: 3,
      }),
    );
    cardBodyGeo.center();

    const cardFaceGeo = trackGeo(new THREE.PlaneGeometry(2.26, 1.48));

    const hitMeshes: THREE.Object3D[] = [];
    const cardGroups: THREE.Group[] = [];
    const accentMats: THREE.MeshStandardMaterial[] = [];
    const frontMats: THREE.MeshStandardMaterial[] = [];
    const darkTexList: THREE.CanvasTexture[] = [];
    const lightTexList: THREE.CanvasTexture[] = [];

    PLATE_ITEMS.forEach((meta, idx) => {
      const darkTex = trackTex(createProjectPlateTexture(meta.id, true, maxAnisotropy));
      const lightTex = trackTex(createProjectPlateTexture(meta.id, false, maxAnisotropy));
      darkTexList.push(darkTex);
      lightTexList.push(lightTex);

      const frontMat = trackMat(
        new THREE.MeshStandardMaterial({
          map: themeRef.current === 'dark' ? darkTex : lightTex,
          roughness: 0.34,
          metalness: 0.08,
        }),
      );
      frontMats.push(frontMat);

      const accentMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: new THREE.Color(meta.accentHex),
          emissive: new THREE.Color(meta.accentHex),
          emissiveIntensity: 0.25,
          roughness: 0.25,
          metalness: 0.72,
        }),
      );
      accentMats.push(accentMat);

      const g = new THREE.Group();
      // Start low on mount for smooth entrance rise
      g.position.set((idx - 1.5) * 0.16, -0.8 + idx * 0.1, (idx - 1.5) * 0.15);
      g.userData = { projectId: meta.id, index: idx };

      const body = new THREE.Mesh(cardBodyGeo, cardFrameMat);
      body.castShadow = true;
      body.receiveShadow = true;
      body.userData = { projectId: meta.id, index: idx };
      g.add(body);

      const frontFace = new THREE.Mesh(cardFaceGeo, frontMat);
      frontFace.position.z = 0.047;
      frontFace.userData = { projectId: meta.id, index: idx };
      g.add(frontFace);

      const backFace = new THREE.Mesh(cardFaceGeo, frontMat);
      backFace.position.z = -0.047;
      backFace.rotation.y = Math.PI;
      backFace.userData = { projectId: meta.id, index: idx };
      g.add(backFace);

      // Top luminous accent rail
      const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.02, 0.03, 0.034)), accentMat);
      rail.position.set(0, 0.81, 0.018);
      g.add(rail);

      rootGroup.add(g);
      cardGroups.push(g);
      hitMeshes.push(body, frontFace, backFace);
    });

    // Subtle instanced ambient depth nodes (parallax sparkle)
    const dustCount = 28;
    const dustGeo = trackGeo(new THREE.SphereGeometry(0.022, 8, 8));
    const dustMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: themeRef.current === 'dark' ? 0x93c5fd : 0x3b82f6,
        transparent: true,
        opacity: 0.45,
      }),
    );
    const dustInst = new THREE.InstancedMesh(dustGeo, dustMat, dustCount);
    const dustSeeds = Array.from({ length: dustCount }, (_, i) => ({
      x: Math.sin(i * 2.13) * 3.1,
      y: Math.cos(i * 1.67) * 1.65 + 0.1,
      z: Math.sin(i * 3.41) * 2.4 - 0.6,
      speed: 0.5 + (i % 5) * 0.18,
      scale: 0.65 + (i % 4) * 0.25,
    }));
    dustSeeds.forEach((s, i) => {
      _dummy.position.set(s.x, s.y, s.z);
      _dummy.scale.setScalar(s.scale);
      _dummy.updateMatrix();
      dustInst.setMatrixAt(i, _dummy.matrix);
    });
    dustInst.instanceMatrix.needsUpdate = true;
    dustInst.computeBoundingSphere();
    scene.add(dustInst);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Raycaster & pointer state
    const raycaster = new THREE.Raycaster();
    let pointerX = 0;
    let pointerY = 0;
    let hoveredIndex = -1;
    let isDragging = false;
    let dragDistance = 0;
    let lastDragX = 0;
    let lastDragY = 0;
    let dragRotY = -0.18;
    let dragRotX = 0.08;
    let velY = 0;
    let velX = 0;
    let lastResetSignal = resetSignalRef.current;

    const updateHover = (clientX: number, clientY: number) => {
      const rect = container.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      _pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_pointerNdc, camera);
      const hits = raycaster.intersectObjects(hitMeshes, false);
      const nextIdx = hits.length > 0 ? (hits[0].object.userData.index as number) : -1;
      if (nextIdx !== hoveredIndex) {
        hoveredIndex = nextIdx;
        setHoveredProject(nextIdx >= 0 ? PLATE_ITEMS[nextIdx] : null);
        container.style.cursor = nextIdx >= 0 ? 'pointer' : isDragging ? 'grabbing' : 'grab';
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      pointerX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      pointerY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;

      if (isDragging) {
        const dx = e.clientX - lastDragX;
        const dy = e.clientY - lastDragY;
        dragDistance += Math.abs(dx) + Math.abs(dy);
        dragRotY += dx * 0.008;
        dragRotX = THREE.MathUtils.clamp(dragRotX + dy * 0.0055, -0.45, 0.55);
        velY = dx * 0.0018;
        velX = dy * 0.0011;
        lastDragX = e.clientX;
        lastDragY = e.clientY;
      } else {
        updateHover(e.clientX, e.clientY);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      dragDistance = 0;
      lastDragX = e.clientX;
      lastDragY = e.clientY;
      container.setPointerCapture?.(e.pointerId);
    };

    const onPointerUp = (e: PointerEvent) => {
      const wasClick = dragDistance < 8;
      isDragging = false;
      container.releasePointerCapture?.(e.pointerId);
      if (wasClick) {
        updateHover(e.clientX, e.clientY);
        if (hoveredIndex >= 0 && onSelectRef.current) {
          playOpen();
          onSelectRef.current(PLATE_ITEMS[hoveredIndex].id);
        }
      }
    };

    const onPointerLeave = () => {
      pointerX = 0;
      pointerY = 0;
      isDragging = false;
      hoveredIndex = -1;
      setHoveredProject(null);
      container.style.cursor = 'grab';
    };

    container.addEventListener('pointermove', onPointerMove);
    container.addEventListener('pointerdown', onPointerDown);
    container.addEventListener('pointerup', onPointerUp);
    container.addEventListener('pointercancel', onPointerUp);
    container.addEventListener('pointerleave', onPointerLeave);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(1, Math.floor(entry.contentRect.width));
      const h = Math.max(1, Math.floor(entry.contentRect.height));
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    let appliedTheme = themeRef.current;
    const timer = new THREE.Timer();
    timer.connect(document);
    let frameId = 0;
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync?.(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (sync && state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync?.(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    // Fan-out target layouts for stacked vs showcase mode (4 project plates)
    const stackedPositions = [
      { x: 0, y: 0.05, z: -0.46, rx: -0.06, ry: 0.0, rz: 0.0 },
      { x: 0, y: 0.12, z: -0.15, rx: -0.04, ry: 0.0, rz: 0.0 },
      { x: 0, y: 0.19, z: 0.16, rx: -0.02, ry: 0.0, rz: 0.0 },
      { x: 0, y: 0.26, z: 0.46, rx: 0.0, ry: 0.0, rz: 0.0 },
    ];
    const showcasePositions = [
      { x: -1.62, y: 0.02, z: -0.76, rx: -0.05, ry: 0.3, rz: -0.025 },
      { x: -0.54, y: 0.28, z: -0.14, rx: -0.02, ry: 0.12, rz: -0.01 },
      { x: 0.56, y: 0.22, z: 0.22, rx: 0.01, ry: -0.1, rz: 0.01 },
      { x: 1.62, y: 0.04, z: 0.66, rx: 0.03, ry: -0.28, rz: 0.025 },
    ];

    function tick() {
      if (disposed) return;

      timer.update();
      const delta = Math.min(timer.getDelta(), 0.05);
      const elapsed = timer.getElapsed();

      if (resetSignalRef.current !== lastResetSignal) {
        lastResetSignal = resetSignalRef.current;
        dragRotY = -0.18;
        dragRotX = 0.08;
        velX = 0;
        velY = 0;
      }

      const isDark = themeRef.current === 'dark';
      if (themeRef.current !== appliedTheme) {
        appliedTheme = themeRef.current;
        frontMats.forEach((m, i) => {
          m.map = isDark ? darkTexList[i] : lightTexList[i];
          m.needsUpdate = true;
        });
        badgeMat.map = isDark ? badgeDarkTex : badgeLightTex;
        badgeMat.needsUpdate = true;
        plinthMat.color.setHex(isDark ? 0x1e1e23 : 0xe4e3df);
        metalTrimMat.color.setHex(isDark ? 0xd4d4d8 : 0x52525b);
        cardFrameMat.color.setHex(isDark ? 0x26262c : 0xd9d8d3);
        dustMat.color.setHex(isDark ? 0x93c5fd : 0x3b82f6);
        (shadowPlane.material as THREE.MeshBasicMaterial).opacity = isDark ? 0.52 : 0.28;
      }

      _colorTarget.setHex(isDark ? 0x111114 : 0xf2f1ee);
      if (scene.background instanceof THREE.Color) {
        scene.background.lerp(_colorTarget, 1 - Math.exp(-8 * delta));
      }
      if (scene.fog instanceof THREE.Fog) {
        scene.fog.color.lerp(_colorTarget, 1 - Math.exp(-8 * delta));
      }
      _hemiSkyTarget.setHex(isDark ? 0xcbd5e1 : 0xffffff);
      _hemiGroundTarget.setHex(isDark ? 0x18181b : 0xd6d3d1);
      hemiLight.color.lerp(_hemiSkyTarget, 1 - Math.exp(-6 * delta));
      hemiLight.groundColor.lerp(_hemiGroundTarget, 1 - Math.exp(-6 * delta));

      if (!isDragging) {
        dragRotY += velY;
        dragRotX = THREE.MathUtils.clamp(dragRotX + velX, -0.45, 0.55);
        velY *= Math.exp(-5 * delta);
        velX *= Math.exp(-5 * delta);
      }

      // Gentle ambient sway when idle
      const idleSway = Math.sin(elapsed * 0.65) * 0.06;
      const targetRotY = dragRotY + pointerX * 0.2 + idleSway;
      const targetRotX = THREE.MathUtils.clamp(dragRotX + pointerY * 0.12, -0.45, 0.55);

      rootGroup.rotation.y = THREE.MathUtils.damp(rootGroup.rotation.y, targetRotY, 5.5, delta);
      rootGroup.rotation.x = THREE.MathUtils.damp(rootGroup.rotation.x, targetRotX, 5.5, delta);

      // Read live gamelan Web Audio energy (0..1) with zero React re-renders
      const audioEnergy = audioEnergyPropRef.current?.current ?? 0;
      rimLight.intensity = THREE.MathUtils.damp(
        rimLight.intensity,
        1.45 + audioEnergy * 2.1,
        9,
        delta,
      );

      // Animate 3 project showcase cards smoothly
      const fanOut = explodedRef.current;
      cardGroups.forEach((g, idx) => {
        const baseTarget = fanOut ? showcasePositions[idx] : stackedPositions[idx];
        const isHovered = hoveredIndex === idx;
        const floatOffset =
          Math.sin(elapsed * 1.25 + idx * 1.15) * 0.045 + audioEnergy * 0.055;

        const tx = baseTarget.x;
        const ty = baseTarget.y + floatOffset + (isHovered ? 0.16 : 0);
        const tz = baseTarget.z + (isHovered ? 0.48 : 0);

        g.position.x = THREE.MathUtils.damp(g.position.x, tx, 6.2, delta);
        g.position.y = THREE.MathUtils.damp(g.position.y, ty, 6.2, delta);
        g.position.z = THREE.MathUtils.damp(g.position.z, tz, 6.8, delta);

        g.rotation.x = THREE.MathUtils.damp(
          g.rotation.x,
          isHovered ? 0 : baseTarget.rx,
          6.5,
          delta,
        );
        g.rotation.y = THREE.MathUtils.damp(
          g.rotation.y,
          isHovered ? 0 : baseTarget.ry,
          6.5,
          delta,
        );
        g.rotation.z = THREE.MathUtils.damp(
          g.rotation.z,
          isHovered ? 0 : baseTarget.rz,
          6.5,
          delta,
        );

        const targetScale = isHovered ? 1.07 : hoveredIndex >= 0 ? 0.96 : 1;
        g.scale.setScalar(THREE.MathUtils.damp(g.scale.x, targetScale, 7.5, delta));

        accentMats[idx].emissiveIntensity = THREE.MathUtils.damp(
          accentMats[idx].emissiveIntensity,
          isHovered ? 0.95 : 0.22 + audioEnergy * 0.68,
          8,
          delta,
        );
      });

      // Gently drift ambient depth dust nodes (reactive to gamelan energy)
      dustMat.opacity = THREE.MathUtils.damp(dustMat.opacity, 0.42 + audioEnergy * 0.42, 8, delta);
      for (let i = 0; i < dustCount; i++) {
        const s = dustSeeds[i];
        _dummy.position.set(
          s.x + Math.sin(elapsed * 0.4 * s.speed + i) * 0.12,
          s.y + Math.cos(elapsed * 0.55 * s.speed + i) * (0.16 + audioEnergy * 0.18),
          s.z,
        );
        _dummy.scale.setScalar(s.scale * (1 + audioEnergy * 0.65));
        _dummy.updateMatrix();
        dustInst.setMatrixAt(i, _dummy.matrix);
      }
      dustInst.instanceMatrix.needsUpdate = true;

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver.disconnect();
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerdown', onPointerDown);
      container.removeEventListener('pointerup', onPointerUp);
      container.removeEventListener('pointercancel', onPointerUp);
      container.removeEventListener('pointerleave', onPointerLeave);

      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      envTarget.dispose();
      timer.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (webglUnavailable) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-[var(--bg-surface)] p-6 text-center">
        <p className="text-sm font-medium text-[var(--text-primary)]">
          {t('Pratinjau 3D tidak tersedia di peramban ini', '3D preview is unavailable in this browser')}
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          {PLATE_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectProject?.(item.id)}
              className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)] cursor-pointer"
            >
              {item.title}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full select-none">
      {/* Dedicated WebGL canvas container */}
      <div
        ref={mountRef}
        aria-label="Galeri proyek 3D interaktif: arahkan kursor untuk menyorot dan klik kartu untuk membuka detail proyek"
        className="h-full w-full cursor-grab active:cursor-grabbing"
      />

      {/* Active hover project badge (top-right, solid rgba surface — no backdrop-filter over WebGL) */}
      {hoveredProject && (
        <div
          className={`pointer-events-none absolute right-3 top-3 z-20 flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs shadow-md transition-opacity ${
            theme === 'dark'
              ? 'border-white/14 bg-[rgba(24,24,27,0.92)] text-zinc-100'
              : 'border-zinc-900/12 bg-[rgba(255,255,255,0.94)] text-zinc-900'
          }`}
        >
          <span
            aria-hidden="true"
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: hoveredProject.accentHex }}
          />
          <span className="font-semibold">{hoveredProject.title}</span>
          <span className={theme === 'dark' ? 'text-zinc-400' : 'text-zinc-500'}>
            {t('· Klik untuk buka', '· Click to open')}
          </span>
          <ArrowUpRight className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.75} />
        </div>
      )}

      {/* Compact bottom control dock */}
      <div
        className={`absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1.5 rounded-xl border px-2 py-1.5 shadow-md ${
          theme === 'dark'
            ? 'border-white/12 bg-[rgba(24,24,27,0.9)] text-zinc-100'
            : 'border-zinc-900/10 bg-[rgba(255,255,255,0.92)] text-zinc-900'
        }`}
      >
        <button
          type="button"
          onClick={() => {
            playTab();
            setIsExploded((prev) => !prev);
          }}
          aria-pressed={isExploded}
          className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
            isExploded
              ? 'bg-[var(--accent)] text-white'
              : theme === 'dark'
                ? 'hover:bg-white/10 text-zinc-200'
                : 'hover:bg-zinc-900/6 text-zinc-700'
          }`}
        >
          <Layers className="h-3.5 w-3.5" strokeWidth={1.75} />
          {isExploded ? t('Mode Tumpuk', 'Stack View') : t('Bentangkan Karya', 'Fan Out')}
        </button>

        <span
          aria-hidden="true"
          className={`h-4 w-px ${theme === 'dark' ? 'bg-white/15' : 'bg-zinc-900/12'}`}
        />

        <button
          type="button"
          onClick={() => {
            playClick();
            resetSignalRef.current += 1;
          }}
          aria-label={t('Reset sudut pandang 3D', 'Reset 3D camera angle')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
            theme === 'dark'
              ? 'hover:bg-white/10 text-zinc-200'
              : 'hover:bg-zinc-900/6 text-zinc-700'
          }`}
        >
          <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
          Reset
        </button>
      </div>
    </div>
  );
}
