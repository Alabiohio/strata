import * as THREE from 'three';

let cachedIsSoftwareGl: boolean | null = null;

export function detectSoftwareWebGL(): boolean {
  if (cachedIsSoftwareGl !== null) return cachedIsSoftwareGl;
  if (typeof document === 'undefined') return true;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) {
      cachedIsSoftwareGl = true;
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cachedIsSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    cachedIsSoftwareGl = false;
  }
  return cachedIsSoftwareGl;
}

/**
 * Generates a dark-cyclorama commercial product photography studio environment
 * with calibrated softbox strips and cool/warm rim cards so brushed titanium,
 * anodized aluminum, sapphire crystal, and dark leather show sharp studio highlights.
 */
export function createStudioEnvironment(renderer: THREE.WebGLRenderer): {
  envMap: THREE.Texture;
  dispose: () => void;
} {
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  pmremGenerator.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color('#040507');

  const makeSoftbox = (
    w: number,
    h: number,
    intensity: number,
    hex: string,
    pos: [number, number, number],
    lookAt: [number, number, number] = [0, 0, 0]
  ) => {
    // Smooth feathered softbox gradient texture for photographic roll-off
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
    grad.addColorStop(0, '#FFFFFF');
    grad.addColorStop(0.55, 'rgba(255,255,255,0.85)');
    grad.addColorStop(0.85, 'rgba(255,255,255,0.22)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(canvas);

    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(hex).multiplyScalar(intensity),
      map: tex,
      transparent: true,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.lookAt(lookAt[0], lookAt[1], lookAt[2]);
    envScene.add(mesh);
    return () => {
      mesh.geometry.dispose();
      mat.dispose();
      tex.dispose();
    };
  };

  const disposers: (() => void)[] = [
    // Crisp overhead linear studio softbox (creates iconic sweeping bevel highlights)
    makeSoftbox(14, 3.2, 4.2, '#FFFFFF', [0, 8.5, 1.5]),
    // Front-right warm key softbox
    makeSoftbox(6.5, 8.5, 3.4, '#FFF2E0', [8.5, 2.5, 6.5]),
    // Left tall cool rim strip
    makeSoftbox(2.4, 11, 5.2, '#C8DFFF', [-8.5, 1.8, -1.5]),
    // Rear razor-thin crown backlight strip
    makeSoftbox(16, 1.6, 4.8, '#DCE8FF', [0, 4.2, -9.5]),
    // Right low specular kicker strip (illuminates chamfered titanium edges)
    makeSoftbox(1.8, 9.5, 4.0, '#E8EEF8', [9.0, 0.2, -4.5]),
    // Gentle lower horizon fill bounce
    makeSoftbox(12, 4.5, 1.15, '#96A6C2', [0, -6.5, 3.0]),
    // Front subtle fill card (keeps dark camera rings & keycaps readable)
    makeSoftbox(7, 5, 1.25, '#D4DCE8', [-2.2, 1.5, 9.8]),
  ];

  // Subtle dark ambient enclosure sphere gradient
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(20, 24, 16),
    new THREE.MeshBasicMaterial({ color: '#0A0D12', side: THREE.BackSide })
  );
  envScene.add(dome);

  const rt = pmremGenerator.fromScene(envScene, 0.025);
  disposers.forEach((d) => d());
  dome.geometry.dispose();
  (dome.material as THREE.Material).dispose();
  pmremGenerator.dispose();

  return {
    envMap: rt.texture,
    dispose: () => rt.dispose(),
  };
}

const _sharedTexCache = new Map<string, THREE.CanvasTexture>();

function getCachedTexture(key: string, build: () => THREE.CanvasTexture): THREE.CanvasTexture {
  const existing = _sharedTexCache.get(key);
  if (existing) return existing;
  const tex = build();
  tex.userData.shared = true;
  _sharedTexCache.set(key, tex);
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  return getCachedTexture('contactShadow', () => {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      size * 0.04,
      size / 2,
      size / 2,
      size * 0.48
    );
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.85)');
    grad.addColorStop(0.42, 'rgba(0, 0, 0, 0.42)');
    grad.addColorStop(0.75, 'rgba(0, 0, 0, 0.12)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  });
}

/**
 * Paired brushed metal grain texture for anodized aluminum & Grade-5 titanium.
 */
export function createBrushedMetalMap(anisotropy = 4): THREE.CanvasTexture {
  return getCachedTexture(`brushedMetal_${anisotropy}`, () => {
    const w = 512;
    const h = 512;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#848484';
    ctx.fillRect(0, 0, w, h);

    for (let y = 0; y < h; y++) {
      const base = 118 + Math.sin(y * 0.43) * 7 + Math.sin(y * 1.17) * 4;
      const jitter = (Math.random() - 0.5) * 20;
      const v = Math.max(85, Math.min(180, Math.round(base + jitter)));
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(0, y, w, 1);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    tex.anisotropy = anisotropy;
    tex.colorSpace = THREE.NoColorSpace;
    return tex;
  });
}

/**
 * Bead-blasted frosted micro-grain map for matte ceramic glass backs.
 */
export function createFrostedGlassMap(anisotropy = 4): THREE.CanvasTexture {
  return getCachedTexture(`frostedGlass_${anisotropy}`, () => {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const img = ctx.createImageData(size, size);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 118 + Math.floor((Math.random() - 0.5) * 32);
      img.data[i] = v;
      img.data[i + 1] = v;
      img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 4);
    tex.anisotropy = anisotropy;
    tex.colorSpace = THREE.NoColorSpace;
    return tex;
  });
}

/**
 * Full-grain natural leather bump texture for watch straps & headphone headbands.
 */
export function createLeatherBumpMap(anisotropy = 4): THREE.CanvasTexture {
  return getCachedTexture(`leatherBump_${anisotropy}`, () => {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#6B6B6B';
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 1600; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const rx = 1.2 + Math.random() * 2.2;
      const ry = 1.0 + Math.random() * 1.9;
      const v = 90 + Math.floor(Math.random() * 82);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, Math.random() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = 'rgba(42,42,42,0.28)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 18; i++) {
      ctx.beginPath();
      const x = Math.random() * size;
      const y = Math.random() * size;
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(
        x + (Math.random() - 0.5) * 28,
        y + (Math.random() - 0.5) * 28,
        x + (Math.random() - 0.5) * 56,
        y + (Math.random() - 0.5) * 20
      );
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 3);
    tex.anisotropy = anisotropy;
    tex.colorSpace = THREE.NoColorSpace;
    return tex;
  });
}

/**
 * Radial pleated lambskin ear-cushion texture mimicking soft compressed memory foam folds.
 */
export function createPleatedCushionBumpMap(anisotropy = 4): THREE.CanvasTexture {
  return getCachedTexture(`pleatedCushion_${anisotropy}`, () => {
    const w = 512;
    const h = 256;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#7C7C7C';
    ctx.fillRect(0, 0, w, h);

    for (let x = 0; x < w; x++) {
      const wave =
        Math.sin(x * 0.34) * 18 +
        Math.sin(x * 0.79 + 1.4) * 12 +
        Math.sin(x * 1.65 + 0.6) * 6;
      const v = Math.max(45, Math.min(205, Math.round(126 + wave)));
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, 0, 1, h);
    }

    for (let i = 0; i < 1400; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const v = 100 + Math.floor(Math.random() * 55);
      ctx.fillStyle = `rgba(${v},${v},${v},0.35)`;
      ctx.fillRect(x, y, 2, 2);
    }

    const band = ctx.createLinearGradient(0, 0, 0, h);
    band.addColorStop(0, 'rgba(60,60,60,0.45)');
    band.addColorStop(0.2, 'rgba(130,130,130,0)');
    band.addColorStop(0.8, 'rgba(130,130,130,0)');
    band.addColorStop(1, 'rgba(60,60,60,0.45)');
    ctx.fillStyle = band;
    ctx.fillRect(0, 0, w, h);

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = anisotropy;
    tex.colorSpace = THREE.NoColorSpace;
    return tex;
  });
}

/**
 * Woven perforated acoustic speaker grille texture.
 */
export function createPerforatedMeshMap(anisotropy = 4): THREE.CanvasTexture {
  return getCachedTexture(`perforatedMesh_${anisotropy}`, () => {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#24272D';
    ctx.fillRect(0, 0, size, size);

    ctx.fillStyle = '#050608';
    const step = 8;
    for (let y = 0; y < size; y += step) {
      const offset = (y / step) % 2 === 0 ? 0 : step / 2;
      for (let x = -step; x < size + step; x += step) {
        ctx.beginPath();
        ctx.arc(x + offset, y + step / 2, 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(6, 6);
    tex.anisotropy = anisotropy;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  });
}

/**
 * Multi-element optical camera lens glass texture with realistic anti-reflective coating reflections.
 */
export function createLensOpticsTexture(anisotropy = 4): THREE.CanvasTexture {
  return getCachedTexture(`lensOptics_${anisotropy}`, () => {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const cx = size / 2;
    const cy = size / 2;

    ctx.fillStyle = '#050609';
    ctx.fillRect(0, 0, size, size);

    for (let r = 112; r >= 22; r -= 7) {
      ctx.strokeStyle = r % 14 === 0 ? 'rgba(65,72,86,0.5)' : 'rgba(20,24,30,0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    const coat = ctx.createRadialGradient(cx - 18, cy - 16, 4, cx, cy, 78);
    coat.addColorStop(0, 'rgba(56, 189, 248, 0.55)');
    coat.addColorStop(0.32, 'rgba(30, 58, 138, 0.65)');
    coat.addColorStop(0.58, 'rgba(15, 23, 42, 0.92)');
    coat.addColorStop(1, 'rgba(4, 5, 8, 1)');
    ctx.fillStyle = coat;
    ctx.beginPath();
    ctx.arc(cx, cy, 76, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#020305';
    ctx.beginPath();
    ctx.arc(cx, cy, 28, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(210, 232, 255, 0.72)';
    ctx.beginPath();
    ctx.ellipse(cx - 16, cy - 18, 12, 6, -Math.PI / 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(134, 239, 172, 0.45)';
    ctx.beginPath();
    ctx.ellipse(cx + 22, cy + 20, 8, 4, -Math.PI / 4, 0, Math.PI * 2);
    ctx.fill();

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = anisotropy;
    return tex;
  });
}

/**
 * Sharp high-res keyboard keycap legend overlay (ANSI layout with subtle backlit legends).
 */
export function createKeyboardLegendTexture(anisotropy = 8): THREE.CanvasTexture {
  return getCachedTexture(`keyboardLegend_${anisotropy}`, () => {
    const w = 1024;
    const h = 420;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#0B0C0F';
    ctx.fillRect(0, 0, w, h);

    const rows: string[][] = [
      ['esc', 'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12', ''],
      ['~', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '=', 'del'],
      ['tab', 'Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', '[', ']', '\\'],
      ['caps', 'A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', ';', "'", 'return'],
      ['shift', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '/', 'shift'],
      ['fn', 'ctrl', 'opt', 'cmd', '', 'cmd', 'opt', '←', '↕', '→'],
    ];

    const padX = 18;
    const padY = 16;
    const usableW = w - padX * 2;
    const usableH = h - padY * 2;
    const rowH = usableH / rows.length;

    rows.forEach((row, rIdx) => {
      const weights = row.map((k) => {
        if (rIdx === 5 && k === '') return 5.2;
        if (k === 'return' || k === 'shift') return 1.85;
        if (k === 'tab' || k === 'del' || k === 'caps') return 1.45;
        if (k === 'cmd') return 1.25;
        return 1;
      });
      const totalW = weights.reduce((a, b) => a + b, 0);
      let cursorX = padX;
      const y = padY + rIdx * rowH;
      const hScale = rIdx === 0 ? 0.62 : 0.84;
      const ky = y + (rowH - rowH * hScale) / 2;
      const kh = rowH * hScale;

      row.forEach((label, cIdx) => {
        const kw = (weights[cIdx] / totalW) * usableW - 6;
        const kx = cursorX + 3;

        const keyGrad = ctx.createLinearGradient(kx, ky, kx, ky + kh);
        keyGrad.addColorStop(0, '#22252B');
        keyGrad.addColorStop(1, '#14161A');
        ctx.fillStyle = keyGrad;
        ctx.beginPath();
        ctx.roundRect(kx, ky, kw, kh, 6);
        ctx.fill();

        ctx.strokeStyle = 'rgba(255,255,255,0.08)';
        ctx.lineWidth = 1;
        ctx.stroke();

        if (rIdx === 0 && cIdx === row.length - 1) {
          ctx.strokeStyle = 'rgba(255,255,255,0.38)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(kx + kw / 2, ky + kh / 2, Math.min(kw, kh) * 0.28, 0, Math.PI * 2);
          ctx.stroke();
        } else if (label) {
          ctx.fillStyle = 'rgba(240, 244, 250, 0.86)';
          ctx.font = label.length > 1 ? '500 13px sans-serif' : '500 18px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(label, kx + kw / 2, ky + kh / 2);
        }

        cursorX += (weights[cIdx] / totalW) * usableW;
      });
    });

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = anisotropy;
    return tex;
  });
}

/**
 * Generates an editorial abstract bronze/titanium curved screen wallpaper
 * closely echoing the studio laptop hero photography.
 */
export function createLaptopScreenTexture(anisotropy = 8): THREE.CanvasTexture {
  return getCachedTexture(`laptopScreen_${anisotropy}`, () => {
    const w = 1024;
    const h = 640;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;

    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#090A0D');
    bg.addColorStop(0.42, '#1A1614');
    bg.addColorStop(1, '#050608');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const glow = ctx.createRadialGradient(w * 0.44, h * 0.3, 20, w * 0.48, h * 0.4, 460);
    glow.addColorStop(0, 'rgba(206, 146, 86, 0.42)');
    glow.addColorStop(0.55, 'rgba(92, 62, 38, 0.14)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    const drawRibbon = (
      x0: number,
      y0: number,
      cx1: number,
      cy1: number,
      cx2: number,
      cy2: number,
      x1: number,
      y1: number,
      width: number,
      stops: [number, string][]
    ) => {
      const grad = ctx.createLinearGradient(x0, y0, x1, y1);
      stops.forEach(([pos, col]) => grad.addColorStop(pos, col));
      ctx.save();
      ctx.strokeStyle = grad;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.bezierCurveTo(cx1, cy1, cx2, cy2, x1, y1);
      ctx.stroke();
      ctx.restore();
    };

    drawRibbon(110, -50, 460, 220, 240, 470, 620, 710, 195, [
      [0, '#442C19'],
      [0.28, '#D7A06A'],
      [0.52, '#221A15'],
      [0.78, '#F2F4F8'],
      [1, '#0F1014'],
    ]);

    drawRibbon(960, -80, 670, 180, 470, 320, 240, 720, 155, [
      [0, '#0C0E12'],
      [0.26, '#A3AAB6'],
      [0.48, '#FFFFFF'],
      [0.72, '#9C6B3F'],
      [1, '#090A0C'],
    ]);

    drawRibbon(840, 60, 560, 320, 740, 520, 1080, 650, 120, [
      [0, '#1C1713'],
      [0.45, '#DCE1E8'],
      [0.74, '#BA7D47'],
      [1, '#101216'],
    ]);

    drawRibbon(160, 20, 470, 250, 300, 470, 600, 690, 5, [
      [0, 'rgba(255,255,255,0)'],
      [0.42, 'rgba(255,244,230,0.85)'],
      [0.78, 'rgba(255,255,255,0.6)'],
      [1, 'rgba(255,255,255,0)'],
    ]);

    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.fillRect(0, 0, w, 24);
    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    ctx.font = '600 12px sans-serif';
    ctx.fillText('STRATA', 22, 16);
    ctx.font = '400 11px monospace';
    ctx.fillText('09:41', w - 58, 16);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = anisotropy;
    return tex;
  });
}

/**
 * Minimal illuminated OLED smartphone screen texture.
 */
export function createPhoneScreenTexture(anisotropy = 8): THREE.CanvasTexture {
  return getCachedTexture(`phoneScreen_${anisotropy}`, () => {
    const w = 512;
    const h = 1024;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;

    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#05070B');
    bg.addColorStop(0.45, '#111622');
    bg.addColorStop(1, '#040507');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const rad = ctx.createRadialGradient(w * 0.56, h * 0.62, 18, w * 0.5, h * 0.58, 370);
    rad.addColorStop(0, 'rgba(130, 178, 255, 0.42)');
    rad.addColorStop(0.38, 'rgba(199, 204, 212, 0.2)');
    rad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.strokeStyle = 'rgba(235, 240, 248, 0.34)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-40, 720);
    ctx.bezierCurveTo(150, 440, 350, 840, 560, 510);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(96, 165, 250, 0.52)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-40, 775);
    ctx.bezierCurveTo(175, 510, 325, 880, 560, 575);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#010102';
    ctx.beginPath();
    ctx.roundRect(w / 2 - 58, 28, 116, 30, 15);
    ctx.fill();
    ctx.fillStyle = 'rgba(56, 120, 220, 0.5)';
    ctx.beginPath();
    ctx.arc(w / 2 + 34, 43, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '600 17px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('5G', w - 92, 49);
    ctx.fillRect(w - 56, 36, 26, 13);

    ctx.fillStyle = 'rgba(244, 245, 247, 0.72)';
    ctx.font = '500 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Tuesday, December 22', w / 2, 162);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '500 124px sans-serif';
    ctx.fillText('09:41', w / 2, 282);

    const dotY = h - 98;
    [-110, 0, 110].forEach((offset) => {
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.beginPath();
      ctx.roundRect(w / 2 + offset - 32, dotY - 32, 64, 64, 18);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    });

    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    ctx.beginPath();
    ctx.roundRect(w / 2 - 78, h - 24, 156, 5, 3);
    ctx.fill();

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = anisotropy;
    return tex;
  });
}

/**
 * Watch face canvas textures (1024px sharp dials with diagonal sapphire glint hint)
 */
export function createWatchFaceTexture(
  variant: 0 | 1 | 2,
  anisotropy = 8
): THREE.CanvasTexture {
  return getCachedTexture(`watchFace_${variant}_${anisotropy}`, () => {
    const size = 1024;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const cx = size / 2;
    const cy = size / 2;

    ctx.fillStyle = '#030406';
    ctx.fillRect(0, 0, size, size);

    const sheen = ctx.createRadialGradient(cx * 0.72, cy * 0.65, 16, cx, cy, 520);
    sheen.addColorStop(0, 'rgba(255,255,255,0.09)');
    sheen.addColorStop(0.55, 'rgba(255,255,255,0.015)');
    sheen.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, size, size);

    if (variant === 0) {
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
        const major = i % 3 === 0;
        const r1 = major ? 344 : 374;
        const r2 = 426;
        ctx.strokeStyle = major ? 'rgba(245,247,250,0.95)' : 'rgba(210,215,224,0.6)';
        ctx.lineWidth = major ? 8 : 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
        ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
        ctx.stroke();
      }

      ctx.strokeStyle = '#ECEFF4';
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx - 178, cy - 134);
      ctx.stroke();

      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + 258, cy - 172);
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(cx, cy, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#16181E';
      ctx.beginPath();
      ctx.arc(cx, cy, 6, 0, Math.PI * 2);
      ctx.fill();
    } else if (variant === 1) {
      for (let i = 0; i < 60; i++) {
        const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
        const major = i % 5 === 0;
        ctx.strokeStyle = major ? '#F4F5F7' : 'rgba(180,188,198,0.34)';
        ctx.lineWidth = major ? 7 : 3;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * (major ? 372 : 398), cy + Math.sin(a) * (major ? 372 : 398));
        ctx.lineTo(cx + Math.cos(a) * 432, cy + Math.sin(a) * 432);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(96, 165, 250, 0.7)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(cx, cy + 162, 86, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#F4F5F7';
      ctx.font = '500 44px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('72', cx, cy + 170);
      ctx.fillStyle = '#8E96A4';
      ctx.font = '500 24px monospace';
      ctx.fillText('BPM', cx, cy + 208);

      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 12;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx - 144, cy - 144);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + 264, cy - 104);
      ctx.stroke();
      ctx.strokeStyle = '#60A5FA';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cx, cy + 40);
      ctx.lineTo(cx + 58, cy - 332);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#60A5FA';
      ctx.font = '500 44px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('TUE 22 DEC', cx, 260);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '600 264px sans-serif';
      ctx.fillText('09', cx, 530);
      ctx.fillStyle = '#C7CCD4';
      ctx.fillText('41', cx, 764);
      ctx.strokeStyle = 'rgba(96,165,250,0.6)';
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.arc(cx, cy, 412, -Math.PI * 0.75, Math.PI * 0.25);
      ctx.stroke();
    }

    const glint = ctx.createLinearGradient(0, 0, size * 0.65, size * 0.65);
    glint.addColorStop(0, 'rgba(255,255,255,0.06)');
    glint.addColorStop(0.45, 'rgba(255,255,255,0.025)');
    glint.addColorStop(0.46, 'rgba(255,255,255,0)');
    ctx.fillStyle = glint;
    ctx.fillRect(0, 0, size, size);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = anisotropy;
    return tex;
  });
}

export function createRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  const radius = Math.min(r, w / 2, h / 2);
  s.moveTo(x + radius, y);
  s.lineTo(x + w - radius, y);
  s.quadraticCurveTo(x + w, y, x + w, y + radius);
  s.lineTo(x + w, y + h - radius);
  s.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  s.lineTo(x + radius, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - radius);
  s.lineTo(x, y + radius);
  s.quadraticCurveTo(x, y, x + radius, y);
  return s;
}

/**
 * True continuous-curvature superellipse (squircle) profile — the secret behind
 * modern luxury smartphones and smartwatches (no harsh straight-to-arc tangent breaks).
 */
export function createSquircleShape(w: number, h: number, n = 4.2, segments = 64): THREE.Shape {
  const shape = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  for (let i = 0; i <= segments; i++) {
    const t = (i / segments) * Math.PI * 2;
    const ct = Math.cos(t);
    const st = Math.sin(t);
    const x = Math.sign(ct) * Math.pow(Math.abs(ct), 2 / n) * hw;
    const y = Math.sign(st) * Math.pow(Math.abs(st), 2 / n) * hh;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

export function createExtrudedRoundedBox(
  w: number,
  h: number,
  d: number,
  r: number,
  bevelSize = 0.015,
  bevelSegments = 4
): THREE.ExtrudeGeometry {
  const shape = createRoundedRectShape(w, h, r);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.005, d - bevelSize * 2),
    bevelEnabled: true,
    bevelThickness: bevelSize,
    bevelSize,
    bevelSegments,
    curveSegments: 20,
  });
  geo.center();
  return geo;
}

export function createExtrudedSquircle(
  w: number,
  h: number,
  d: number,
  n = 4.2,
  bevelSize = 0.04,
  bevelSegments = 6
): THREE.ExtrudeGeometry {
  const shape = createSquircleShape(w, h, n, 72);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.005, d - bevelSize * 2),
    bevelEnabled: true,
    bevelThickness: bevelSize,
    bevelSize,
    bevelSegments,
    curveSegments: 24,
  });
  geo.center();
  return geo;
}

/**
 * Procedural honed obsidian basalt / architectural concrete floor PBR maps
 * (albedo + linear roughnessMap + linear bumpMap) for tactile studio realism.
 */
export function createBasaltFloorMaps(anisotropy = 4): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;

  // Albedo canvas
  const aCanvas = document.createElement('canvas');
  aCanvas.width = size;
  aCanvas.height = size;
  const aCtx = aCanvas.getContext('2d')!;
  aCtx.fillStyle = '#12151B';
  aCtx.fillRect(0, 0, size, size);

  // Roughness canvas (lower value = glossier reflection pool)
  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;
  rCtx.fillStyle = '#484848';
  rCtx.fillRect(0, 0, size, size);

  // Bump canvas
  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Soft mineral cloud mottling (tiled across floor for natural stone variation)
  for (let i = 0; i < 36; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 38 + Math.random() * 96;
    const light = Math.random() > 0.48;

    const aGrad = aCtx.createRadialGradient(x, y, 4, x, y, r);
    aGrad.addColorStop(0, light ? 'rgba(34, 40, 50, 0.24)' : 'rgba(8, 10, 14, 0.3)');
    aGrad.addColorStop(1, 'rgba(18, 21, 27, 0)');
    aCtx.fillStyle = aGrad;
    aCtx.fillRect(0, 0, size, size);

    const rGrad = rCtx.createRadialGradient(x, y, 4, x, y, r);
    rGrad.addColorStop(0, light ? 'rgba(36, 36, 36, 0.42)' : 'rgba(116, 116, 116, 0.38)');
    rGrad.addColorStop(1, 'rgba(72, 72, 72, 0)');
    rCtx.fillStyle = rGrad;
    rCtx.fillRect(0, 0, size, size);
  }

  // Fine mineral grain speckles
  for (let i = 0; i < 2000; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const v = 10 + Math.floor(Math.random() * 24);
    aCtx.fillStyle = `rgba(${v},${v + 2},${v + 5},0.35)`;
    aCtx.fillRect(x, y, 1.5, 1.5);

    const bv = 105 + Math.floor(Math.random() * 48);
    bCtx.fillStyle = `rgba(${bv},${bv},${bv},0.45)`;
    bCtx.fillRect(x, y, 1.5, 1.5);
  }

  // Subtle architectural tile expansion seams (very restrained gallery grid)
  aCtx.strokeStyle = 'rgba(4, 5, 7, 0.55)';
  aCtx.lineWidth = 2;
  rCtx.strokeStyle = 'rgba(180, 180, 180, 0.7)';
  rCtx.lineWidth = 2;
  bCtx.strokeStyle = 'rgba(35, 35, 35, 0.85)';
  bCtx.lineWidth = 2;
  [0, size / 2].forEach((pos) => {
    aCtx.beginPath();
    aCtx.moveTo(pos, 0);
    aCtx.lineTo(pos, size);
    aCtx.moveTo(0, pos);
    aCtx.lineTo(size, pos);
    aCtx.stroke();

    rCtx.beginPath();
    rCtx.moveTo(pos, 0);
    rCtx.lineTo(pos, size);
    rCtx.moveTo(0, pos);
    rCtx.lineTo(size, pos);
    rCtx.stroke();

    bCtx.beginPath();
    bCtx.moveTo(pos, 0);
    bCtx.lineTo(pos, size);
    bCtx.moveTo(0, pos);
    bCtx.lineTo(size, pos);
    bCtx.stroke();
  });

  const configure = (canvas: HTMLCanvasElement, isColor: boolean) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(6, 6);
    tex.anisotropy = anisotropy;
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    return tex;
  };

  return {
    map: configure(aCanvas, true),
    roughnessMap: configure(rCanvas, false),
    bumpMap: configure(bCanvas, false),
  };
}

/**
 * Seamless photographic studio cyclorama backdrop gradient with subtle key-light falloff.
 */
export function createCycloramaTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const vert = ctx.createLinearGradient(0, 0, 0, h);
  vert.addColorStop(0, '#040507');
  vert.addColorStop(0.46, '#0E1219');
  vert.addColorStop(0.76, '#1E2530');
  vert.addColorStop(0.92, '#0D1016');
  vert.addColorStop(1, '#040507');
  ctx.fillStyle = vert;
  ctx.fillRect(0, 0, w, h);

  // Soft overhead studio cone falloff pool
  const pool = ctx.createRadialGradient(w * 0.5, h * 0.56, 30, w * 0.5, h * 0.56, w * 0.44);
  pool.addColorStop(0, 'rgba(130, 152, 188, 0.34)');
  pool.addColorStop(0.45, 'rgba(62, 74, 96, 0.16)');
  pool.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = pool;
  ctx.fillRect(0, 0, w, h);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Feathered organic vapor/mist layer echoing luxury dark-studio atmospheric photography.
 */
export function createStudioMistTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  for (let i = 0; i < 24; i++) {
    const x = 64 + Math.random() * (w - 128);
    const y = 76 + Math.random() * (h - 130);
    const r = 46 + Math.random() * 88;
    const g = ctx.createRadialGradient(x, y, 4, x, y, r);
    const alpha = 0.06 + Math.random() * 0.08;
    g.addColorStop(0, `rgba(186, 206, 232, ${alpha})`);
    g.addColorStop(0.55, `rgba(128, 148, 178, ${alpha * 0.42})`);
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Elongated razor-clean backlit studio horizon line streak.
 */
export function createHorizonGlowTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 64;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  const hGrad = ctx.createLinearGradient(0, 0, w, 0);
  hGrad.addColorStop(0, 'rgba(200,220,255,0)');
  hGrad.addColorStop(0.32, 'rgba(200,220,255,0.22)');
  hGrad.addColorStop(0.5, 'rgba(255,255,255,0.92)');
  hGrad.addColorStop(0.68, 'rgba(200,220,255,0.22)');
  hGrad.addColorStop(1, 'rgba(200,220,255,0)');

  ctx.fillStyle = hGrad;
  ctx.fillRect(0, h / 2 - 2, w, 4);

  const bloom = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w * 0.46);
  bloom.addColorStop(0, 'rgba(210, 228, 255, 0.35)');
  bloom.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = bloom;
  ctx.fillRect(0, 0, w, h);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function disposeObject3D(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((m) => {
        Object.values(m).forEach((val) => {
          if (val && typeof val === 'object' && 'isTexture' in val) {
            const tex = val as THREE.Texture;
            if (!tex.userData?.shared) {
              tex.dispose();
            }
          }
        });
        m.dispose();
      });
    }
  });
}
