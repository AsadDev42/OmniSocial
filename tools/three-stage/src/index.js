import {
  ACESFilmicToneMapping,
  AmbientLight,
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DirectionalLight,
  EdgesGeometry,
  Euler,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  HemisphereLight,
  InstancedMesh,
  LineBasicMaterial,
  LineSegments,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  PerspectiveCamera,
  RingGeometry,
  Scene,
  Shape,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  Vector3,
  WebGLRenderer,
} from 'three';

const WEEK_CARDS = [
  { day: 'MON', status: 'Posted', tone: 'success', channel: 'LinkedIn', dot: '#0a66c2', bars: [0.82, 0.56] },
  { day: 'TUE', status: 'Posted', tone: 'success', channel: 'Instagram', dot: '#d62976', bars: [0.74, 0.64] },
  { day: 'WED', status: 'Ready', tone: 'accent', channel: 'YouTube', dot: '#dc2626', bars: [0.88, 0.48] },
  { day: 'THU', status: 'Review', tone: 'warn', channel: 'TikTok', dot: '#0d9488', bars: [0.78, 0.60] },
  { day: 'FRI', status: 'Ready', tone: 'accent', channel: 'Bluesky', dot: '#0085ff', bars: [0.84, 0.52] },
  { day: 'SAT', status: 'Draft', tone: 'muted', channel: 'Threads', dot: '#52525b', bars: [0.68, 0.44] },
  { day: 'SUN', status: 'Draft', tone: 'muted', channel: 'X', dot: '#27272a', bars: [0.62, 0.50] },
];

function drawRoundedRect(ctx, x, y, w, h, r) {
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

function paintCardTexture(canvas, spec, dark) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  const surface = dark ? '#222228' : '#ffffff';
  const border = dark ? '#3d3d4a' : '#d4d4df';
  const ink = dark ? '#f4f4f8' : '#18181b';
  const muted = dark ? '#a1a1b0' : '#71717a';
  const barBg = dark ? '#363642' : '#e8e8f0';
  const barSoft = dark ? '#2d2d38' : '#f1f1f7';
  const toneColors = {
    accent: { bg: dark ? 'rgba(167,139,250,0.22)' : '#f1ebfe', fg: dark ? '#c4b5fd' : '#5b21b6' },
    success: { bg: dark ? 'rgba(34,197,94,0.20)' : '#e9f9ef', fg: dark ? '#86efac' : '#15803d' },
    warn: { bg: dark ? 'rgba(245,158,11,0.22)' : '#fef5e6', fg: dark ? '#fcd34d' : '#b45309' },
    muted: { bg: dark ? 'rgba(161,161,170,0.18)' : '#f4f4f5', fg: dark ? '#d4d4d8' : '#52525b' },
  };
  const pill = toneColors[spec.tone] || toneColors.muted;
  ctx.clearRect(0, 0, w, h);
  drawRoundedRect(ctx, 4, 4, w - 8, h - 8, 22);
  ctx.fillStyle = surface;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = spec.tone === 'accent' ? (dark ? '#8b5cf6' : '#7c3aed') : border;
  ctx.stroke();
  drawRoundedRect(ctx, 22, 18, w - 44, 7, 4);
  ctx.fillStyle = spec.tone === 'accent' ? (dark ? '#a78bfa' : '#6938dc') : spec.dot;
  ctx.globalAlpha = 0.85;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.font = '700 22px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = ink;
  ctx.textBaseline = 'middle';
  ctx.fillText(spec.day, 24, 54);
  ctx.font = '600 17px system-ui, -apple-system, sans-serif';
  const statusW = Math.max(78, ctx.measureText(spec.status).width + 26);
  const pillX = w - 24 - statusW;
  drawRoundedRect(ctx, pillX, 39, statusW, 30, 15);
  ctx.fillStyle = pill.bg;
  ctx.fill();
  ctx.fillStyle = pill.fg;
  ctx.fillText(spec.status, pillX + 13, 54);
  const maxBarW = w - 48;
  drawRoundedRect(ctx, 24, 86, Math.round(maxBarW * spec.bars[0]), 15, 7);
  ctx.fillStyle = barBg;
  ctx.fill();
  drawRoundedRect(ctx, 24, 111, Math.round(maxBarW * spec.bars[1]), 13, 6);
  ctx.fillStyle = barSoft;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(32, 148, 7, 0, Math.PI * 2);
  ctx.fillStyle = spec.dot;
  ctx.fill();
  ctx.font = '600 16px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = muted;
  ctx.fillText(spec.channel, 48, 149);
}

function createCardTexture(spec, dark) {
  const canvas = document.createElement('canvas');
  canvas.width = 288;
  canvas.height = 180;
  paintCardTexture(canvas, spec, dark);
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 4;
  return { canvas, tex };
}

function createRadialStageGeometry() {
  const verts = [];
  const radii = [1.55, 2.75, 3.95, 5.2];
  const segments = 96;
  for (const r of radii) {
    for (let i = 0; i < segments; i++) {
      const a0 = (i / segments) * Math.PI * 2;
      const a1 = ((i + 1) / segments) * Math.PI * 2;
      verts.push(Math.cos(a0) * r, 0, Math.sin(a0) * r, Math.cos(a1) * r, 0, Math.sin(a1) * r);
    }
  }
  const spokes = 12;
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2;
    verts.push(Math.cos(a) * 1.55, 0, Math.sin(a) * 1.55, Math.cos(a) * 5.2, 0, Math.sin(a) * 5.2);
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(verts, 3));
  return geo;
}

const CHANNEL_PALETTE = [
  { name: 'Instagram', light: '#c71f5a', dark: '#f45d92', note: '2,200-character preview, carousels and reels in Compose; direct delivery requires a verified provider.' },
  { name: 'Facebook Page', light: '#1877f2', dark: '#529bf5', note: '63,206-character preview for page updates; schedule locally or connect a verified provider.' },
  { name: 'Facebook Group', light: '#1877f2', dark: '#529bf5', note: '63,206-character preview; prepare drafts in Compose and publish manually inside the group.' },
  { name: 'LinkedIn Profile', light: '#0a66c2', dark: '#4d9de8', note: '3,000-character preview with profile-specific caption overrides in Compose.' },
  { name: 'LinkedIn Page', light: '#0a66c2', dark: '#4d9de8', note: '3,000-character preview with separate company page caption variants.' },
  { name: 'YouTube', light: '#dc2626', dark: '#f87171', note: '5,000-character description preview plus separate YouTube video title field in Compose.' },
  { name: 'TikTok', light: '#0d9488', dark: '#5eead4', note: '2,200-character caption preview and short-form reel readiness checks.' },
  { name: 'X', light: '#18181b', dark: '#e4e4e7', note: '280 weighted characters using the exact X parser for links and emoji.' },
  { name: 'Threads', light: '#27272a', dark: '#d4d4d8', note: '500-character preview for quick conversational posts and cross-post drafts.' },
  { name: 'Pinterest', light: '#d90429', dark: '#fb7185', note: '500-character pin description preview alongside local media attachments.' },
  { name: 'Snapchat', light: '#ca8a04', dark: '#facc15', note: '250-character caption preview for concise story and spotlight drafts.' },
  { name: 'WhatsApp Business', light: '#16a34a', dark: '#4ade80', note: 'Messaging workflow — use the separate WhatsApp section and companion setup for live replies.' },
  { name: 'Telegram', light: '#0284c7', dark: '#38bdf8', note: '4,096-character channel update preview in Compose and Queue.' },
  { name: 'Discord', light: '#4f46e5', dark: '#818cf8', note: '2,000-character community update preview ready to copy or route via webhook.' },
  { name: 'Reddit', light: '#ea580c', dark: '#fb923c', note: '40,000-character text preview; copy drafts and post manually in each subreddit.' },
  { name: 'Google Business', light: '#2563eb', dark: '#60a5fa', note: '1,500-character local business update preview and schedule tracking.' },
  { name: 'Bluesky', light: '#0085ff', dark: '#60a5fa', note: '300-character preview plus public profile lookup in Competitors.' },
  { name: 'Mastodon', light: '#6364ff', dark: '#a5b4fc', note: '500-character default preview; check your instance limit before publishing.' },
  { name: 'Tumblr', light: '#334155', dark: '#94a3b8', note: '4,096-character post and tag preview stored locally in your queue.' },
];

const MODE_COPY = {
  calendar:
    'Week calendar view: seven scheduled days aligned in one local week, ready to move or reopen.',
  channels:
    '19 channels view: click any channel chip below to spotlight its 3D node and inspect its preview limit.',
  queue:
    'Queue and review view: drafts step cleanly from Draft to Review, Ready, and manual handoff or connected delivery.',
  outreach:
    'Brand outreach view: tracked conversations orbit along Day 3 and Day 7 follow-up cadence rings without auto-sending.',
};

const MODE_CTA = {
  calendar: { label: 'Open Calendar', href: '../index.html#calendar' },
  channels: { label: 'Open Compose', href: '../index.html#composer' },
  queue: { label: 'Open Post Queue', href: '../index.html#queue' },
  outreach: { label: 'Open Outreach', href: '../index.html#outreach' },
};

function readPalette() {
  const rootEl = document.documentElement;
  const dark = rootEl.dataset.theme === 'dark';
  const css = getComputedStyle(rootEl);
  const pick = (prop, fallback) => {
    const val = css.getPropertyValue(prop).trim();
    return val || fallback;
  };
  return {
    dark,
    bg: pick('--color-surface', dark ? '#19191b' : '#ffffff'),
    surfaceRaised: pick('--color-surface-raised', dark ? '#232325' : '#f4f4f5'),
    border: dark ? '#2f2f36' : '#dcdce2',
    grid: dark ? '#363640' : '#e4e4e7',
    accent: dark ? pick('--color-accent', '#a78bfa') : pick('--button-primary-bg', '#6938dc'),
    accentSoft: dark ? '#7c4dff' : '#8b5cf6',
    cardFace: dark ? '#3a3a46' : '#ffffff',
    cardEdge: dark ? '#585868' : '#c4c4cc',
    coreBody: dark ? '#4b4b5c' : '#f8f8fb',
    coreEdge: dark ? '#7a7a90' : '#b8b8c4',
    rail: dark ? '#655499' : '#d5c7f7',
    filament: dark ? '#7365a3' : '#c9bbf2',
  };
}

function createRoundedLShape() {
  const s = new Shape();
  const r = 0.14;
  s.moveTo(-0.56 + r, -0.68);
  s.lineTo(0.56 - r, -0.68);
  s.quadraticCurveTo(0.56, -0.68, 0.56, -0.68 + r);
  s.lineTo(0.56, -0.22 - r);
  s.quadraticCurveTo(0.56, -0.22, 0.56 - r, -0.22);
  s.lineTo(-0.08 + r, -0.22);
  s.quadraticCurveTo(-0.08, -0.22, -0.08, -0.22 + r);
  s.lineTo(-0.08, 0.68 - r);
  s.quadraticCurveTo(-0.08, 0.68, -0.08 - r, 0.68);
  s.lineTo(-0.56 + r, 0.68);
  s.quadraticCurveTo(-0.56, 0.68, -0.56, 0.68 - r);
  s.lineTo(-0.56, -0.68 + r);
  s.quadraticCurveTo(-0.56, -0.68, -0.56 + r, -0.68);
  return s;
}

function createGridGeometry(size, divisions) {
  const step = size / divisions;
  const half = size / 2;
  const verts = [];
  for (let i = 0; i <= divisions; i++) {
    const k = -half + i * step;
    verts.push(-half, 0, k, half, 0, k);
    verts.push(k, 0, -half, k, 0, half);
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(verts, 3));
  return geo;
}

let webglSupportCached;
function canUseWebGL() {
  if (webglSupportCached !== undefined) return webglSupportCached;
  try {
    const test = document.createElement('canvas');
    const gl =
      test.getContext('webgl2', { powerPreference: 'high-performance' }) ||
      test.getContext('webgl');
    webglSupportCached = Boolean(gl);
    if (gl) {
      const loseCtx = gl.getExtension('WEBGL_lose_context');
      if (loseCtx) loseCtx.loseContext();
    }
    return webglSupportCached;
  } catch {
    webglSupportCached = false;
    return false;
  }
}

function disposeObjectTree(rootObj) {
  rootObj.traverse((node) => {
    if (node.geometry) node.geometry.dispose();
    if (node.material) {
      const mats = Array.isArray(node.material) ? node.material : [node.material];
      for (const m of mats) {
        for (const v of Object.values(m)) {
          if (v && typeof v === 'object' && v.isTexture) v.dispose();
        }
        m.dispose();
      }
    }
  });
}

function initHeroBackdrop(canvas) {
  if (!canvas || !canUseWebGL()) return null;
  const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const desktopQuery = window.matchMedia('(min-width: 981px)');
  if (reducedQuery.matches || !desktopQuery.matches) return null;

  const host = canvas.closest('.home-intro') || canvas.parentElement;
  if (!host) return null;

  let renderer;
  try {
    renderer = new WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'default',
    });
  } catch {
    return null;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = SRGBColorSpace;

  const scene = new Scene();
  const camera = new PerspectiveCamera(36, 16 / 9, 0.1, 60);
  camera.position.set(0, 1.35, 9.2);

  const rootGroup = new Group();
  scene.add(rootGroup);

  const pal = readPalette();

  // Keep hero 3D strictly anchored along the lower horizon so headline copy stays 100% unobstructed.
  const gridGeo = createGridGeometry(22, 18);
  const gridMat = new LineBasicMaterial({
    color: new Color(pal.grid),
    transparent: true,
    opacity: pal.dark ? 0.24 : 0.34,
  });
  const grid = new LineSegments(gridGeo, gridMat);
  grid.position.set(0, -2.42, -3.2);
  grid.rotation.x = 0.06;
  rootGroup.add(grid);

  const arcGeo = new TorusGeometry(3.4, 0.012, 8, 96, Math.PI * 0.72);
  const arcMat = new MeshStandardMaterial({
    color: new Color(pal.accent),
    roughness: 0.4,
    metalness: 0.1,
    transparent: true,
    opacity: pal.dark ? 0.22 : 0.15,
  });

  const ambient = new AmbientLight(0xffffff, 1.15);
  scene.add(ambient);

  const lowerArc = new Mesh(arcGeo, arcMat);
  lowerArc.position.set(3.8, -2.3, -4.4);
  lowerArc.rotation.set(Math.PI * 0.44, -0.2, 0.35);
  rootGroup.add(lowerArc);

  const dotCount = 12;
  const dotGeo = new SphereGeometry(0.032, 10, 8);
  const dotMat = new MeshStandardMaterial({
    color: new Color(pal.accent),
    roughness: 0.35,
    metalness: 0.1,
    transparent: true,
    opacity: pal.dark ? 0.36 : 0.28,
  });
  const dots = new InstancedMesh(dotGeo, dotMat, dotCount);
  const dotDummy = new Object3D();
  const dotSeeds = Array.from({ length: dotCount }, (_, i) => ({
    x: ((i % 6) - 2.5) * 2.1 + (i % 2 === 0 ? -0.35 : 0.4),
    y: -1.95 - (i % 3) * 0.26,
    z: -2.6 - (i % 4) * 0.55,
    phase: i * 0.73,
  }));
  rootGroup.add(dots);

  let width = 0;
  let height = 0;
  let inView = true;
  let disposed = false;
  let rafId = 0;
  let elapsed = 0;
  let lastMs = performance.now();
  let targetPx = 0;
  let targetPy = 0;
  let curPx = 0;
  let curPy = 0;

  function resize() {
    if (disposed || !desktopQuery.matches) return;
    const rect = host.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    if (w === width && h === height) return;
    width = w;
    height = h;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  function applyTheme() {
    if (disposed) return;
    const p = readPalette();
    gridMat.color.set(p.grid);
    gridMat.opacity = p.dark ? 0.24 : 0.34;
    arcMat.color.set(p.accent);
    arcMat.opacity = p.dark ? 0.22 : 0.15;
    dotMat.color.set(p.accent);
    dotMat.opacity = p.dark ? 0.36 : 0.28;
  }

  function renderFrame(dt) {
    elapsed += dt;
    curPx = MathUtils.damp(curPx, targetPx, 3.0, dt);
    curPy = MathUtils.damp(curPy, targetPy, 3.0, dt);

    rootGroup.rotation.y = curPx * 0.08;
    rootGroup.rotation.x = curPy * 0.04;
    lowerArc.rotation.z = 0.35 + Math.sin(elapsed * 0.35) * 0.12;

    for (let i = 0; i < dotCount; i++) {
      const s = dotSeeds[i];
      dotDummy.position.set(
        s.x + Math.cos(elapsed * 0.3 + s.phase) * 0.12,
        s.y + Math.sin(elapsed * 0.5 + s.phase) * 0.09,
        s.z
      );
      const scale = 0.85 + 0.22 * Math.sin(elapsed * 1.0 + s.phase);
      dotDummy.scale.setScalar(scale);
      dotDummy.updateMatrix();
      dots.setMatrixAt(i, dotDummy.matrix);
    }
    dots.instanceMatrix.needsUpdate = true;

    renderer.render(scene, camera);
  }

  function loop(now) {
    if (disposed || !inView || document.hidden || reducedQuery.matches || !desktopQuery.matches) {
      rafId = 0;
      return;
    }
    const dt = Math.min((now - lastMs) / 1000, 0.05);
    lastMs = now;
    renderFrame(dt);
    rafId = window.requestAnimationFrame(loop);
  }

  function kick() {
    if (disposed || rafId || !inView || document.hidden || reducedQuery.matches || !desktopQuery.matches) return;
    lastMs = performance.now();
    rafId = window.requestAnimationFrame(loop);
  }

  function onPointerMove(e) {
    const rect = host.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    targetPx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    targetPy = ((e.clientY - rect.top) / rect.height) * 2 - 1;
  }

  function onPointerLeave() {
    targetPx = 0;
    targetPy = 0;
  }

  let resizeRaf = 0;
  const scheduleResize = () => {
    if (disposed || resizeRaf) return;
    resizeRaf = window.requestAnimationFrame(() => {
      resizeRaf = 0;
      resize();
    });
  };
  const ro = new ResizeObserver(scheduleResize);
  ro.observe(host);

  const io = new IntersectionObserver(
    (entries) => {
      inView = entries.some((entry) => entry.isIntersecting);
      if (inView) kick();
    },
    { threshold: 0.02 }
  );
  io.observe(host);

  const mo = new MutationObserver(applyTheme);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  const onVisibility = () => {
    if (!document.hidden && inView) kick();
  };
  const onQueryChange = () => {
    if (reducedQuery.matches || !desktopQuery.matches) {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      canvas.hidden = true;
    } else {
      canvas.hidden = false;
      resize();
      kick();
    }
  };
  const onContextLost = (e) => {
    e.preventDefault();
    cleanup();
  };

  host.addEventListener('pointermove', onPointerMove, { passive: true });
  host.addEventListener('pointerleave', onPointerLeave, { passive: true });
  document.addEventListener('visibilitychange', onVisibility);
  if (reducedQuery.addEventListener) reducedQuery.addEventListener('change', onQueryChange);
  if (desktopQuery.addEventListener) desktopQuery.addEventListener('change', onQueryChange);
  canvas.addEventListener('webglcontextlost', onContextLost);

  function cleanup() {
    if (disposed) return;
    disposed = true;
    if (rafId) window.cancelAnimationFrame(rafId);
    if (resizeRaf) window.cancelAnimationFrame(resizeRaf);
    ro.disconnect();
    io.disconnect();
    mo.disconnect();
    host.removeEventListener('pointermove', onPointerMove);
    host.removeEventListener('pointerleave', onPointerLeave);
    document.removeEventListener('visibilitychange', onVisibility);
    if (reducedQuery.removeEventListener) reducedQuery.removeEventListener('change', onQueryChange);
    if (desktopQuery.removeEventListener) desktopQuery.removeEventListener('change', onQueryChange);
    canvas.removeEventListener('webglcontextlost', onContextLost);
    window.removeEventListener('pagehide', onPageHide);
    window.removeEventListener('pageshow', onPageShow);
    disposeObjectTree(scene);
    renderer.dispose();
  }

  function onPageHide(e) {
    if (e && e.persisted) {
      if (rafId) { window.cancelAnimationFrame(rafId); rafId = 0; }
      return;
    }
    cleanup();
  }
  function onPageShow(e) {
    if (e && e.persisted && !disposed && inView) {
      scheduleResize();
      kick();
    }
  }

  window.addEventListener('pagehide', onPageHide);
  window.addEventListener('pageshow', onPageShow);
  resize();
  applyTheme();
  canvas.dataset.ready = 'true';
  renderFrame(0.016);
  kick();
  return { cleanup };
}

function initStudioStage(root) {
  if (!root || !canUseWebGL()) return null;

  const viewport = root.querySelector('.studio-3d-viewport');
  const canvas = root.querySelector('#studio-3d-canvas');
  const toggleBtn = root.querySelector('#studio-3d-toggle');
  const statusEl = root.querySelector('#studio-3d-status');
  const ctaEl = root.querySelector('#studio-3d-cta');
  const modeButtons = Array.from(root.querySelectorAll('[data-stage-mode]'));
  const channelButtons = Array.from(root.querySelectorAll('[data-stage-channel]'));
  if (!viewport || !canvas) return null;

  let renderer;
  try {
    renderer = new WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
  } catch {
    return null;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;

  const scene = new Scene();
  const camera = new PerspectiveCamera(36, 16 / 10, 0.1, 80);
  const cameraTarget = new Vector3(0, 0.05, 0);
  const cameraLookCur = new Vector3(0, 0.05, 0);
  camera.position.set(0, 2.3, 8.8);
  camera.lookAt(cameraTarget);

  const pal = readPalette();

  const hemi = new HemisphereLight(0xffffff, pal.dark ? 0x3b3b4d : 0xdce0eb, pal.dark ? 1.45 : 1.35);
  scene.add(hemi);

  const keyLight = new DirectionalLight(0xffffff, pal.dark ? 1.9 : 1.55);
  keyLight.position.set(5.5, 8.2, 6.2);
  scene.add(keyLight);

  const fillLight = new DirectionalLight(0xeef0ff, pal.dark ? 0.95 : 0.35);
  fillLight.position.set(-4.5, 2.8, 5.5);
  scene.add(fillLight);

  const rimLight = new DirectionalLight(new Color(pal.accent), pal.dark ? 1.35 : 0.65);
  rimLight.position.set(-6.0, 3.4, -4.5);
  scene.add(rimLight);

  const world = new Group();
  scene.add(world);

  const floorGeo = createRadialStageGeometry();
  const floorMat = new LineBasicMaterial({
    color: new Color(pal.grid),
    transparent: true,
    opacity: pal.dark ? 0.42 : 0.62,
  });
  const floorGrid = new LineSegments(floorGeo, floorMat);
  floorGrid.position.y = -1.62;
  world.add(floorGrid);

  const pedestalHaloGeo = new RingGeometry(0.95, 1.52, 64);
  const pedestalHaloMat = new MeshStandardMaterial({
    color: new Color(pal.accent),
    roughness: 0.6,
    metalness: 0.05,
    transparent: true,
    opacity: pal.dark ? 0.16 : 0.09,
    side: 2,
  });
  const pedestalHalo = new Mesh(pedestalHaloGeo, pedestalHaloMat);
  pedestalHalo.rotation.x = -Math.PI / 2;
  pedestalHalo.position.y = -1.60;
  world.add(pedestalHalo);

  const coreGroup = new Group();
  world.add(coreGroup);

  const lShape = createRoundedLShape();
  const lGeo = new ExtrudeGeometry(lShape, {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.055,
    bevelSegments: 4,
    curveSegments: 10,
  });
  lGeo.center();

  const coreMat = new MeshStandardMaterial({
    color: new Color(pal.coreBody),
    roughness: 0.32,
    metalness: 0.08,
  });
  const coreMesh = new Mesh(lGeo, coreMat);
  coreGroup.add(coreMesh);

  const coreEdgeGeo = new EdgesGeometry(lGeo, 24);
  const coreEdgeMat = new LineBasicMaterial({
    color: new Color(pal.coreEdge),
    transparent: true,
    opacity: pal.dark ? 0.5 : 0.65,
  });
  const coreWire = new LineSegments(coreEdgeGeo, coreEdgeMat);
  coreGroup.add(coreWire);

  const orbGeo = new SphereGeometry(0.24, 28, 20);
  const orbMat = new MeshStandardMaterial({
    color: new Color(pal.accent),
    roughness: 0.22,
    metalness: 0.14,
  });
  const orbMesh = new Mesh(orbGeo, orbMat);
  orbMesh.position.set(0.32, 0.36, 0.06);
  coreGroup.add(orbMesh);

  const innerRailGeo = new TorusGeometry(2.45, 0.015, 10, 96);
  const outerRailGeo = new TorusGeometry(3.45, 0.012, 10, 112);
  const railMat = new MeshStandardMaterial({
    color: new Color(pal.rail),
    roughness: 0.45,
    metalness: 0.1,
    transparent: true,
    opacity: pal.dark ? 0.65 : 0.85,
  });
  const innerRailEuler = new Euler(Math.PI / 2 - 0.22, 0.16, 0);
  const outerRailEuler = new Euler(Math.PI / 2 + 0.18, -0.2, 0);
  const innerRail = new Mesh(innerRailGeo, railMat);
  innerRail.rotation.copy(innerRailEuler);
  world.add(innerRail);

  const outerRail = new Mesh(outerRailGeo, railMat);
  outerRail.rotation.copy(outerRailEuler);
  world.add(outerRail);

  const CARD_COUNT = WEEK_CARDS.length;
  const cardGeo = new BoxGeometry(0.98, 0.62, 0.044);
  const cardSideMat = new MeshStandardMaterial({
    color: new Color(pal.cardEdge),
    roughness: 0.32,
    metalness: 0.1,
  });
  const cardEntries = WEEK_CARDS.map((spec) => {
    const { canvas: texCanvas, tex } = createCardTexture(spec, pal.dark);
    const faceMat = new MeshStandardMaterial({
      map: tex,
      roughness: 0.34,
      metalness: 0.04,
    });
    const mesh = new Mesh(cardGeo, [
      cardSideMat, cardSideMat, cardSideMat, cardSideMat, faceMat, faceMat,
    ]);
    world.add(mesh);
    return { spec, texCanvas, tex, faceMat, mesh };
  });

  const CHANNEL_COUNT = CHANNEL_PALETTE.length;
  const nodeGeo = new CylinderGeometry(0.145, 0.145, 0.056, 24);
  nodeGeo.rotateX(Math.PI / 2);
  const nodeMat = new MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.24,
    metalness: 0.16,
  });
  const channelNodes = new InstancedMesh(nodeGeo, nodeMat, CHANNEL_COUNT);
  world.add(channelNodes);

  // Spotlight halo framing a selected channel satellite node.
  const haloGeo = new TorusGeometry(0.32, 0.022, 12, 48);
  const haloMat = new MeshStandardMaterial({
    color: new Color(pal.accent),
    roughness: 0.2,
    metalness: 0.15,
    transparent: true,
    opacity: 0.92,
  });
  const selectedHalo = new Mesh(haloGeo, haloMat);
  selectedHalo.visible = false;
  world.add(selectedHalo);

  const filamentPositions = new Float32Array(CHANNEL_COUNT * 2 * 3);
  const filamentGeo = new BufferGeometry();
  const filamentAttr = new Float32BufferAttribute(filamentPositions, 3);
  filamentGeo.setAttribute('position', filamentAttr);
  const filamentMat = new LineBasicMaterial({
    color: new Color(pal.filament),
    transparent: true,
    opacity: pal.dark ? 0.38 : 0.52,
  });
  const filaments = new LineSegments(filamentGeo, filamentMat);
  world.add(filaments);

  const BEAD_COUNT = 12;
  const beadGeo = new SphereGeometry(0.052, 12, 10);
  const beadMat = new MeshStandardMaterial({
    color: new Color(pal.accent),
    roughness: 0.2,
    metalness: 0.15,
  });
  const beads = new InstancedMesh(beadGeo, beadMat, BEAD_COUNT);
  world.add(beads);

  const cardCurPos = Array.from({ length: CARD_COUNT }, () => new Vector3());
  const cardCurRot = Array.from({ length: CARD_COUNT }, () => new Vector3());
  const cardTargetPos = Array.from({ length: CARD_COUNT }, () => new Vector3());
  const cardTargetRot = Array.from({ length: CARD_COUNT }, () => new Vector3());

  const nodeCurPos = Array.from({ length: CHANNEL_COUNT }, () => new Vector3());
  const nodeTargetPos = Array.from({ length: CHANNEL_COUNT }, () => new Vector3());

  const scratchDummy = new Object3D();
  const scratchColor = new Color();
  const camTargetPos = new Vector3(0, 2.3, 8.8);
  const beadPos = new Vector3();

  let currentMode = 'calendar';
  let selectedChannel = -1;
  const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let paused = reducedQuery.matches;
  let inView = true;
  let disposed = false;
  let rafId = 0;
  let elapsed = 0;
  let lastMs = performance.now();
  let width = 0;
  let height = 0;

  let dragging = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let dragStartYaw = 0;
  let dragStartPitch = 0;
  let targetYaw = 0.22;
  let targetPitch = 0.1;
  let curYaw = 0.22;
  let curPitch = 0.1;

  function computeTargets(mode, t) {
    if (mode === 'calendar') {
      camTargetPos.set(0, 2.35, 8.9);
      for (let i = 0; i < CARD_COUNT; i++) {
        const u = i - 3;
        const angle = u * 0.26;
        const radius = 3.25;
        const isFocal = i === 2 || i === 4;
        cardTargetPos[i].set(
          Math.sin(angle) * radius,
          -0.25 + (isFocal ? 0.34 : 0) + Math.sin(t * 1.1 + i * 0.7) * 0.06,
          Math.cos(angle) * radius - 1.55
        );
        cardTargetRot[i].set(-0.14, -angle * 0.72, 0);
      }
      for (let i = 0; i < CHANNEL_COUNT; i++) {
        const theta = (i / CHANNEL_COUNT) * Math.PI * 2 + t * 0.16;
        const ringR = i % 2 === 0 ? 3.55 : 2.55;
        const tilt = i % 2 === 0 ? 0.2 : -0.22;
        nodeTargetPos[i].set(
          Math.cos(theta) * ringR,
          Math.sin(theta) * ringR * Math.sin(tilt) + 0.55,
          Math.sin(theta) * ringR * Math.cos(tilt) - 0.55
        );
      }
    } else if (mode === 'channels') {
      camTargetPos.set(0, 1.85, 9.35);
      for (let i = 0; i < CARD_COUNT; i++) {
        const a = (i / CARD_COUNT) * Math.PI * 2 + t * 0.18;
        cardTargetPos[i].set(
          Math.cos(a) * 2.25,
          Math.sin(a * 2) * 0.42,
          Math.sin(a) * 2.25
        );
        cardTargetRot[i].set(0.08, -a + Math.PI / 2, 0);
      }
      for (let i = 0; i < CHANNEL_COUNT; i++) {
        const phi = Math.acos(1 - (2 * (i + 0.5)) / CHANNEL_COUNT);
        const theta = Math.PI * (1 + Math.sqrt(5)) * i + t * 0.22;
        const r = 3.55;
        nodeTargetPos[i].set(
          r * Math.sin(phi) * Math.cos(theta),
          r * Math.cos(phi) * 0.58 + 0.12,
          r * Math.sin(phi) * Math.sin(theta)
        );
      }
    } else if (mode === 'queue') {
      camTargetPos.set(0.7, 2.2, 8.95);
      for (let i = 0; i < CARD_COUNT; i++) {
        const step = i - 3;
        cardTargetPos[i].set(
          step * 0.88,
          step * 0.24 - 0.12 + Math.sin(t * 1.15 + i * 0.5) * 0.05,
          -Math.abs(step) * 0.32 + 1.15
        );
        cardTargetRot[i].set(-0.1, -0.22, 0);
      }
      for (let i = 0; i < CHANNEL_COUNT; i++) {
        const lane = i % 3;
        const theta = (i / CHANNEL_COUNT) * Math.PI * 2 - t * 0.2;
        const r = 2.4 + lane * 0.62;
        nodeTargetPos[i].set(
          Math.cos(theta) * r,
          (lane - 1) * 0.65 + Math.sin(t + i) * 0.08,
          Math.sin(theta) * r - 0.8
        );
      }
    } else {
      camTargetPos.set(-0.35, 2.65, 8.85);
      for (let i = 0; i < CARD_COUNT; i++) {
        const inner = i < 3;
        const idx = inner ? i : i - 3;
        const count = inner ? 3 : 4;
        const a = (idx / count) * Math.PI * 2 + (inner ? t * 0.22 : -t * 0.14);
        const r = inner ? 2.15 : 3.35;
        cardTargetPos[i].set(
          Math.cos(a) * r,
          inner ? 0.28 : -0.35,
          Math.sin(a) * r
        );
        cardTargetRot[i].set(-0.16, -a + Math.PI / 2, 0);
      }
      for (let i = 0; i < CHANNEL_COUNT; i++) {
        const outer = i >= 8;
        const r = outer ? 3.55 : 2.35;
        const a = (i / (outer ? 11 : 8)) * Math.PI * 2 + (outer ? -t * 0.15 : t * 0.24);
        nodeTargetPos[i].set(
          Math.cos(a) * r,
          (outer ? -0.58 : 0.62) + Math.sin(t * 1.2 + i) * 0.06,
          Math.sin(a) * r
        );
      }
    }
  }

  function syncChannelColors(isDark) {
    for (let i = 0; i < CHANNEL_COUNT; i++) {
      const hex = isDark ? CHANNEL_PALETTE[i].dark : CHANNEL_PALETTE[i].light;
      scratchColor.set(hex);
      channelNodes.setColorAt(i, scratchColor);
    }
    if (channelNodes.instanceColor) channelNodes.instanceColor.needsUpdate = true;
    if (selectedChannel >= 0 && selectedChannel < CHANNEL_COUNT) {
      const activeHex = isDark
        ? CHANNEL_PALETTE[selectedChannel].dark
        : CHANNEL_PALETTE[selectedChannel].light;
      haloMat.color.set(activeHex);
    }
  }

  function applyTheme() {
    if (disposed) return;
    const p = readPalette();
    hemi.intensity = p.dark ? 1.45 : 1.35;
    hemi.groundColor.set(p.dark ? 0x3b3b4d : 0xdce0eb);
    keyLight.intensity = p.dark ? 1.9 : 1.55;
    fillLight.intensity = p.dark ? 0.95 : 0.35;
    rimLight.color.set(p.accent);
    rimLight.intensity = p.dark ? 1.35 : 0.65;
    floorMat.color.set(p.grid);
    floorMat.opacity = p.dark ? 0.48 : 0.62;
    pedestalHaloMat.color.set(p.accent);
    pedestalHaloMat.opacity = p.dark ? 0.18 : 0.09;
    coreMat.color.set(p.coreBody);
    coreEdgeMat.color.set(p.coreEdge);
    coreEdgeMat.opacity = p.dark ? 0.75 : 0.65;
    orbMat.color.set(p.accent);
    railMat.color.set(p.rail);
    cardSideMat.color.set(p.cardEdge);
    for (const entry of cardEntries) {
      paintCardTexture(entry.texCanvas, entry.spec, p.dark);
      entry.tex.needsUpdate = true;
    }
    beadMat.color.set(p.accent);
    haloMat.color.set(p.accent);
    filamentMat.color.set(p.filament);
    filamentMat.opacity = p.dark ? 0.55 : 0.52;
    syncChannelColors(p.dark);
    if (paused) renderSingleFrame(0);
  }

  function updatePauseButton() {
    if (!toggleBtn) return;
    toggleBtn.setAttribute('aria-pressed', String(paused));
    toggleBtn.textContent = paused ? 'Play 3D motion' : 'Pause 3D motion';
    toggleBtn.setAttribute(
      'aria-label',
      paused ? 'Play 3D workflow animation' : 'Pause 3D workflow animation'
    );
  }

  function syncModeCta(mode) {
    if (!ctaEl || !MODE_CTA[mode]) return;
    const spec = MODE_CTA[mode];
    ctaEl.setAttribute('href', spec.href);
    const labelSpan = ctaEl.querySelector('.studio-3d-cta-label');
    if (labelSpan) labelSpan.textContent = spec.label;
    else ctaEl.textContent = spec.label;
  }

  function highlightChannel(index) {
    const next = typeof index === 'number' && index >= 0 && index < CHANNEL_COUNT
      ? (selectedChannel === index ? -1 : index)
      : -1;
    selectedChannel = next;
    for (const btn of channelButtons) {
      const idx = Number(btn.dataset.stageChannel);
      btn.setAttribute('aria-pressed', String(idx === selectedChannel));
    }
    const isDark = document.documentElement.dataset.theme === 'dark';
    if (selectedChannel >= 0) {
      const ch = CHANNEL_PALETTE[selectedChannel];
      selectedHalo.visible = true;
      haloMat.color.set(isDark ? ch.dark : ch.light);
      if (statusEl) {
        statusEl.textContent = `${ch.name}: ${ch.note}`;
      }
      if (ctaEl) {
        const href = ch.name === 'WhatsApp Business' ? '../index.html#whatsapp' : '../index.html#composer';
        const label = ch.name === 'WhatsApp Business' ? 'Open WhatsApp' : `Preview ${ch.name}`;
        ctaEl.setAttribute('href', ch.name === 'WhatsApp Business' ? href : `./?preview=${encodeURIComponent(ch.name === 'X' ? 'X (Twitter)' : ch.name === 'Telegram' ? 'Telegram Channel' : ch.name === 'Google Business' ? 'Google Business Profile' : ch.name)}#try-form`);
        const labelSpan = ctaEl.querySelector('.studio-3d-cta-label');
        if (labelSpan) labelSpan.textContent = label;
        else ctaEl.textContent = label;
      }
    } else {
      selectedHalo.visible = false;
      if (statusEl) statusEl.textContent = MODE_COPY[currentMode];
      syncModeCta(currentMode);
    }
    if (paused) renderSingleFrame(0);
  }

  function setMode(nextMode, snapImmediate) {
    if (!MODE_COPY[nextMode]) return;
    currentMode = nextMode;
    selectedChannel = -1;
    selectedHalo.visible = false;
    for (const btn of channelButtons) {
      btn.setAttribute('aria-pressed', 'false');
    }
    for (const btn of modeButtons) {
      const on = btn.dataset.stageMode === nextMode;
      btn.setAttribute('aria-pressed', String(on));
    }
    if (statusEl) {
      statusEl.textContent = MODE_COPY[nextMode];
    }
    syncModeCta(nextMode);
    if (snapImmediate || paused) {
      computeTargets(currentMode, elapsed);
      for (let i = 0; i < CARD_COUNT; i++) {
        cardCurPos[i].copy(cardTargetPos[i]);
        cardCurRot[i].copy(cardTargetRot[i]);
      }
      for (let i = 0; i < CHANNEL_COUNT; i++) {
        nodeCurPos[i].copy(nodeTargetPos[i]);
      }
      camera.position.copy(camTargetPos);
      cameraLookCur.copy(cameraTarget);
      camera.lookAt(cameraLookCur);
      renderSingleFrame(0);
    }
  }

  function renderSingleFrame(dt) {
    const step = dt > 0 ? dt : 0;
    elapsed += step;

    computeTargets(currentMode, elapsed);

    const dampFactor = step > 0 ? 5.2 : 100;
    curYaw = step > 0 ? MathUtils.damp(curYaw, targetYaw, 5.5, step) : targetYaw;
    curPitch = step > 0 ? MathUtils.damp(curPitch, targetPitch, 5.5, step) : targetPitch;

    const autoSway = paused ? 0 : Math.sin(elapsed * 0.32) * 0.14;
    world.rotation.y = curYaw + autoSway;
    world.rotation.x = curPitch;

    camera.position.x = step > 0 ? MathUtils.damp(camera.position.x, camTargetPos.x, 4.2, step) : camTargetPos.x;
    camera.position.y = step > 0 ? MathUtils.damp(camera.position.y, camTargetPos.y, 4.2, step) : camTargetPos.y;
    camera.position.z = step > 0 ? MathUtils.damp(camera.position.z, camTargetPos.z, 4.2, step) : camTargetPos.z;

    if (selectedChannel >= 0 && selectedChannel < CHANNEL_COUNT) {
      const focusNode = nodeCurPos[selectedChannel];
      const aimX = MathUtils.clamp(focusNode.x * 0.22, -0.75, 0.75);
      const aimY = MathUtils.clamp(focusNode.y * 0.22 + 0.05, -0.45, 0.65);
      cameraLookCur.x = step > 0 ? MathUtils.damp(cameraLookCur.x, aimX, 5.0, step) : aimX;
      cameraLookCur.y = step > 0 ? MathUtils.damp(cameraLookCur.y, aimY, 5.0, step) : aimY;
      cameraLookCur.z = 0;
    } else {
      cameraLookCur.x = step > 0 ? MathUtils.damp(cameraLookCur.x, cameraTarget.x, 5.0, step) : cameraTarget.x;
      cameraLookCur.y = step > 0 ? MathUtils.damp(cameraLookCur.y, cameraTarget.y, 5.0, step) : cameraTarget.y;
      cameraLookCur.z = 0;
    }
    camera.lookAt(cameraLookCur);

    coreGroup.position.y = Math.sin(elapsed * 1.1) * 0.08;
    coreGroup.rotation.y = Math.sin(elapsed * 0.55) * 0.24;
    orbMesh.position.y = 0.36 + Math.sin(elapsed * 1.8) * 0.055;

    innerRail.rotation.z = elapsed * 0.18;
    outerRail.rotation.z = -elapsed * 0.12;

    for (let i = 0; i < CARD_COUNT; i++) {
      if (step > 0) {
        cardCurPos[i].x = MathUtils.damp(cardCurPos[i].x, cardTargetPos[i].x, dampFactor, step);
        cardCurPos[i].y = MathUtils.damp(cardCurPos[i].y, cardTargetPos[i].y, dampFactor, step);
        cardCurPos[i].z = MathUtils.damp(cardCurPos[i].z, cardTargetPos[i].z, dampFactor, step);
        cardCurRot[i].x = MathUtils.damp(cardCurRot[i].x, cardTargetRot[i].x, dampFactor, step);
        cardCurRot[i].y = MathUtils.damp(cardCurRot[i].y, cardTargetRot[i].y, dampFactor, step);
        cardCurRot[i].z = MathUtils.damp(cardCurRot[i].z, cardTargetRot[i].z, dampFactor, step);
      } else {
        cardCurPos[i].copy(cardTargetPos[i]);
        cardCurRot[i].copy(cardTargetRot[i]);
      }

      const cardMesh = cardEntries[i].mesh;
      cardMesh.position.copy(cardCurPos[i]);
      cardMesh.rotation.set(cardCurRot[i].x, cardCurRot[i].y, cardCurRot[i].z);
    }

    const posArr = filamentAttr.array;
    for (let i = 0; i < CHANNEL_COUNT; i++) {
      if (step > 0) {
        nodeCurPos[i].x = MathUtils.damp(nodeCurPos[i].x, nodeTargetPos[i].x, dampFactor, step);
        nodeCurPos[i].y = MathUtils.damp(nodeCurPos[i].y, nodeTargetPos[i].y, dampFactor, step);
        nodeCurPos[i].z = MathUtils.damp(nodeCurPos[i].z, nodeTargetPos[i].z, dampFactor, step);
      } else {
        nodeCurPos[i].copy(nodeTargetPos[i]);
      }
      scratchDummy.position.copy(nodeCurPos[i]);
      scratchDummy.rotation.set(elapsed * 0.4 + i, elapsed * 0.35 + i, 0);
      let scale = currentMode === 'channels' ? 1.15 : 0.92;
      if (selectedChannel >= 0) {
        scale = i === selectedChannel ? 1.72 + Math.sin(elapsed * 3.5) * 0.12 : 0.72;
      }
      scratchDummy.scale.setScalar(scale);
      scratchDummy.updateMatrix();
      channelNodes.setMatrixAt(i, scratchDummy.matrix);

      const base = i * 6;
      posArr[base] = 0;
      posArr[base + 1] = coreGroup.position.y;
      posArr[base + 2] = 0;
      posArr[base + 3] = nodeCurPos[i].x;
      posArr[base + 4] = nodeCurPos[i].y;
      posArr[base + 5] = nodeCurPos[i].z;
    }
    channelNodes.instanceMatrix.needsUpdate = true;
    filamentAttr.needsUpdate = true;

    if (selectedChannel >= 0 && selectedChannel < CHANNEL_COUNT) {
      selectedHalo.visible = true;
      selectedHalo.position.copy(nodeCurPos[selectedChannel]);
      selectedHalo.rotation.set(elapsed * 1.1, elapsed * 1.4, 0);
    } else {
      selectedHalo.visible = false;
    }

    for (let i = 0; i < BEAD_COUNT; i++) {
      const outer = i >= 6;
      const r = outer ? 3.45 : 2.45;
      const speed = outer ? -0.42 : 0.62;
      const a = ((i % 6) / 6) * Math.PI * 2 + elapsed * speed;
      beadPos
        .set(Math.cos(a) * r, Math.sin(a) * r, 0)
        .applyEuler(outer ? outerRailEuler : innerRailEuler);
      scratchDummy.position.copy(beadPos);
      scratchDummy.rotation.set(0, 0, 0);
      scratchDummy.scale.setScalar(1);
      scratchDummy.updateMatrix();
      beads.setMatrixAt(i, scratchDummy.matrix);
    }
    beads.instanceMatrix.needsUpdate = true;

    renderer.render(scene, camera);
  }

  function loop(now) {
    if (disposed || paused || !inView || document.hidden) {
      rafId = 0;
      return;
    }
    const dt = Math.min((now - lastMs) / 1000, 0.05);
    lastMs = now;
    renderSingleFrame(dt);
    rafId = window.requestAnimationFrame(loop);
  }

  function kick() {
    if (disposed || rafId || paused || !inView || document.hidden) return;
    lastMs = performance.now();
    rafId = window.requestAnimationFrame(loop);
  }

  function resize() {
    if (disposed) return;
    const rect = viewport.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    if (w === width && h === height) return;
    width = w;
    height = h;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderSingleFrame(0);
  }

  function onPointerDown(e) {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    dragging = true;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    dragStartYaw = targetYaw;
    dragStartPitch = targetPitch;
    viewport.classList.add('is-dragging');
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {}
  }

  function onPointerMove(e) {
    if (!dragging) return;
    const dx = e.clientX - dragStartX;
    const dy = e.clientY - dragStartY;
    targetYaw = MathUtils.clamp(dragStartYaw + dx * 0.0065, -0.95, 0.95);
    targetPitch = MathUtils.clamp(dragStartPitch + dy * 0.004, -0.34, 0.36);
    if (paused) renderSingleFrame(0);
  }

  function onPointerUp(e) {
    if (!dragging) return;
    dragging = false;
    viewport.classList.remove('is-dragging');
    try {
      if (canvas.hasPointerCapture && canvas.hasPointerCapture(e.pointerId)) {
        canvas.releasePointerCapture(e.pointerId);
      }
    } catch {}
  }

  const onModeClicks = modeButtons.map((btn) => {
    const fn = () => setMode(btn.dataset.stageMode, false);
    btn.addEventListener('click', fn);
    return { btn, fn };
  });

  const onChannelClicks = channelButtons.map((btn) => {
    const fn = () => highlightChannel(Number(btn.dataset.stageChannel));
    btn.addEventListener('click', fn);
    return { btn, fn };
  });

  const onToggle = () => {
    paused = !paused;
    updatePauseButton();
    if (paused && rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
      renderSingleFrame(0);
    } else if (!paused) {
      kick();
    }
  };
  if (toggleBtn) toggleBtn.addEventListener('click', onToggle);

  let resizeRaf = 0;
  const scheduleResize = () => {
    if (disposed || resizeRaf) return;
    resizeRaf = window.requestAnimationFrame(() => {
      resizeRaf = 0;
      resize();
    });
  };
  const ro = new ResizeObserver(scheduleResize);
  ro.observe(viewport);

  const io = new IntersectionObserver(
    (entries) => {
      inView = entries.some((entry) => entry.isIntersecting);
      if (inView && !paused) kick();
    },
    { threshold: 0.05 }
  );
  io.observe(root);

  const mo = new MutationObserver(applyTheme);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  const onVisibility = () => {
    if (!document.hidden && inView && !paused) kick();
  };
  const onReducedChange = () => {
    if (reducedQuery.matches) {
      paused = true;
      updatePauseButton();
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      renderSingleFrame(0);
    }
  };
  const onContextLost = (e) => {
    e.preventDefault();
    delete root.dataset.webglReady;
    cleanup();
  };

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);
  document.addEventListener('visibilitychange', onVisibility);
  if (reducedQuery.addEventListener) reducedQuery.addEventListener('change', onReducedChange);
  canvas.addEventListener('webglcontextlost', onContextLost);

  function cleanup() {
    if (disposed) return;
    disposed = true;
    if (rafId) window.cancelAnimationFrame(rafId);
    if (resizeRaf) window.cancelAnimationFrame(resizeRaf);
    ro.disconnect();
    io.disconnect();
    mo.disconnect();
    for (const { btn, fn } of onModeClicks) btn.removeEventListener('click', fn);
    for (const { btn, fn } of onChannelClicks) btn.removeEventListener('click', fn);
    if (toggleBtn) toggleBtn.removeEventListener('click', onToggle);
    canvas.removeEventListener('pointerdown', onPointerDown);
    canvas.removeEventListener('pointermove', onPointerMove);
    canvas.removeEventListener('pointerup', onPointerUp);
    canvas.removeEventListener('pointercancel', onPointerUp);
    document.removeEventListener('visibilitychange', onVisibility);
    if (reducedQuery.removeEventListener) reducedQuery.removeEventListener('change', onReducedChange);
    canvas.removeEventListener('webglcontextlost', onContextLost);
    window.removeEventListener('pagehide', onPageHide);
    window.removeEventListener('pageshow', onPageShow);
    disposeObjectTree(scene);
    renderer.dispose();
  }

  function onPageHide(e) {
    if (e && e.persisted) {
      if (rafId) { window.cancelAnimationFrame(rafId); rafId = 0; }
      return;
    }
    cleanup();
  }
  function onPageShow(e) {
    if (e && e.persisted && !disposed) {
      scheduleResize();
      if (inView && !paused) kick();
    }
  }

  window.addEventListener('pagehide', onPageHide);
  window.addEventListener('pageshow', onPageShow);

  applyTheme();
  updatePauseButton();
  setMode('calendar', true);
  resize();
  root.dataset.webglReady = 'true';
  renderSingleFrame(0);
  if (!paused) kick();

  return {
    setMode,
    highlightChannel,
    cleanup,
    getState: () => ({
      mode: currentMode,
      selectedChannel,
      paused,
      calls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
    }),
  };
}

function mountAll() {
  const heroCanvas = document.getElementById('hero-3d-canvas');
  const stageRoot = document.getElementById('studio-3d');
  const hero = initHeroBackdrop(heroCanvas);
  const stage = initStudioStage(stageRoot);
  window.OmniThreeStage.instance = { hero, stage };
  return { hero, stage };
}

window.OmniThreeStage = { version: '1.1.0', mountAll, instance: null };

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', mountAll, { once: true });
} else {
  mountAll();
}
