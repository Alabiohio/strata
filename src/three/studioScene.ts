import * as THREE from 'three';

export interface MoodyStudioOptions {
  floorY: number;
  scale?: number;
  /** Render as full 360° surround enclosure (for orbitable 3D product inspector) */
  wrap360?: boolean;
  /** Whether a real-time planar Reflector sits under the floor (reduces duplicate floor haze) */
  hasReflector?: boolean;
}

export interface MoodyStudioHandle {
  group: THREE.Group;
  update: (
    time: number,
    settings?: {
      spotIntensity?: number;
      smokeOpacity?: number;
      horizonIntensity?: number;
      tint?: string;
    }
  ) => void;
  dispose: () => void;
}

// Fast tileable 2D value noise (periodic modulo size so UV wrapping has zero seams)
function makePeriodicHash(seed: number, period: number): (x: number, y: number) => number {
  return (x: number, y: number) => {
    const px = ((x % period) + period) % period;
    const py = ((y % period) + period) % period;
    let n = (px * 374761393 + py * 668265263 + seed * 1442695041) | 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  };
}

function periodicNoise(u: number, v: number, freq: number, seed: number): number {
  const hash = makePeriodicHash(seed, freq);
  const x = u * freq;
  const y = v * freq;
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy);
  const b = hash(ix + 1, iy);
  const c = hash(ix, iy + 1);
  const d = hash(ix + 1, iy + 1);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

function periodicFbm(u: number, v: number, baseFreq: number, seed: number): number {
  let sum = 0;
  let amp = 0.52;
  let norm = 0;
  let freq = baseFreq;
  for (let i = 0; i < 4; i++) {
    sum += amp * periodicNoise(u, v, freq, seed + i * 31);
    norm += amp;
    freq *= 2;
    amp *= 0.5;
  }
  return sum / norm;
}

let cachedNoiseTex: THREE.DataTexture | null = null;

/**
 * Generates ONE shared seamless 256×256 RGBA multi-octave FBM noise texture once per session.
 * R, G, B store decorrelated 4-octave FBM channels for fast domain-warped smoke wisps;
 * A stores higher-frequency wispy ripple grain for backdrop/floor sheen.
 * Replaces ~140 per-pixel procedural noise loops with 2–3 instant GPU texture fetches.
 */
function getSharedSmokeNoiseTexture(): THREE.DataTexture {
  if (cachedNoiseTex) return cachedNoiseTex;

  const size = 256;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const idx = (y * size + x) * 4;
      data[idx] = Math.min(255, Math.max(0, Math.round(periodicFbm(u, v, 4, 11) * 255)));
      data[idx + 1] = Math.min(255, Math.max(0, Math.round(periodicFbm(u, v, 4, 73) * 255)));
      data[idx + 2] = Math.min(255, Math.max(0, Math.round(periodicFbm(u, v, 6, 137) * 255)));
      data[idx + 3] = Math.min(255, Math.max(0, Math.round(periodicNoise(u, v, 24, 211) * 255)));
    }
  }

  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.colorSpace = THREE.NoColorSpace;
  tex.userData.shared = true;
  tex.needsUpdate = true;
  cachedNoiseTex = tex;
  return tex;
}

const COMMON_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// Ultra-fast texture-backed atmospheric studio backdrop (2 cheap fetches instead of FBM loops)
const BACKDROP_FRAGMENT = /* glsl */ `
  uniform sampler2D uNoise;
  uniform float uTime;
  uniform float uIntensity;
  uniform float uMirror;
  uniform vec3 uTint;
  varying vec2 vUv;

  void main() {
    vec2 uv = vec2(uMirror > 0.5 ? 1.0 - vUv.x : vUv.x, vUv.y);

    // Asymmetric moody studio spotlight centered in the upper-left quadrant
    vec2 spotPos = vec2(0.28, 0.52);
    vec2 d = (uv - spotPos) * vec2(1.18, 1.05);
    float d2 = dot(d, d);
    float spotCore = exp(-d2 * 4.4);
    float spotWide = exp(-d2 * 1.65);

    vec4 ns = texture2D(uNoise, uv * vec2(1.15, 0.82) + vec2(uTime * 0.004, -uTime * 0.002));
    float haze = ns.r;
    float micro = ns.a * 0.04;

    float rightFade = 1.0 - smoothstep(0.45, 0.92, uv.x);
    float topFade = 1.0 - smoothstep(0.62, 1.02, uv.y);

    float hy = (uv.y - 0.03) / 0.16;
    float hx = (uv.x - 0.44) / 0.34;
    float horizonGlow = exp(-hy * hy) * exp(-hx * hx);

    vec3 col = vec3(0.006, 0.009, 0.016);
    col = mix(col, vec3(0.048, 0.072, 0.118), spotWide * (0.68 + haze * 0.42) * rightFade);
    col += vec3(0.24, 0.32, 0.46) * spotCore * (0.62 + haze * 0.38) * (0.45 + 0.55 * topFade);
    col += vec3(0.18, 0.23, 0.32) * horizonGlow * (0.42 + haze * 0.25);
    col += micro * spotWide * vec3(0.14, 0.18, 0.26);

    col *= uIntensity * uTint;

    float edgeVignette = smoothstep(0.0, 0.12, uv.x) * (1.0 - smoothstep(0.84, 1.0, uv.x));
    col *= mix(0.28, 1.0, edgeVignette);

    gl_FragColor = vec4(col, 1.0);
  }
`;

// Domain-warped curling smoke plume shader using 3 precomputed FBM texture lookups (~25× faster)
const SMOKE_FRAGMENT = /* glsl */ `
  uniform sampler2D uNoise;
  uniform float uTime;
  uniform float uOpacity;
  uniform float uSide;
  uniform float uSeed;
  uniform float uFlipped;
  uniform vec3 uColorLit;
  uniform vec3 uColorShadow;
  varying vec2 vUv;

  void main() {
    vec2 uv = vUv;
    float t = uTime * 0.012;
    vec2 p = vec2(uv.x * 0.85, uv.y * 0.68) + vec2(uSeed * 0.37, uSeed * 0.19);
    vec2 flow = vec2(uSide * -t * 0.65, -t * 0.82);

    // 3-step domain warp matching multi-octave curling smoke tendrils at near-zero GPU cost
    vec2 q = texture2D(uNoise, p + flow).rg - 0.5;
    vec2 r = texture2D(uNoise, p * 1.45 + q * 0.38 + flow * 0.55 + vec2(0.17, 0.31)).gb - 0.5;
    float n = texture2D(uNoise, p * 1.2 + r * 0.34 + flow * 0.3).b;
    float detail = texture2D(uNoise, p * 2.3 + q * 0.22 - flow * 0.2).r;
    float combined = mix(n, detail, 0.38);

    float wisps = smoothstep(0.26, 0.78, combined);
    float filaments = combined * combined;
    float density = mix(wisps, filaments, 0.48);

    float mask = 0.0;
    if (uSide < -0.5) {
      float diagY = mix(0.92, 0.14, smoothstep(0.0, 0.92, uv.x));
      float dy = (uv.y - diagY * 0.42) / (0.28 + (1.0 - uv.x) * 0.24);
      float vEnv = exp(-dy * dy);
      float by = uv.y / 0.26;
      float basePool = exp(-by * by) * smoothstep(0.0, 0.35, uv.x) * (1.0 - smoothstep(0.68, 0.98, uv.x));
      mask = max(vEnv * (0.45 + 0.55 * (1.0 - uv.x)), basePool * 0.85);
      mask *= (1.0 - smoothstep(0.76, 1.0, uv.x));
    } else if (uSide > 0.5) {
      float mx = (uv.x - 0.48) / 0.38;
      float my = (uv.y - 0.22) / 0.34;
      float ux = (uv.x - 0.62) / 0.22;
      float uy = (uv.y - 0.55) / 0.28;
      float mound = exp(-mx * mx);
      float vEnv = smoothstep(0.0, 0.08, uv.y) * exp(-my * my);
      float upperCurl = exp(-ux * ux) * exp(-uy * uy);
      mask = mound * vEnv + upperCurl * 0.55;
      mask *= smoothstep(0.0, 0.26, uv.x);
    } else {
      float ly = (uv.y - 0.08) / 0.14;
      mask = exp(-ly * ly) * sin(uv.x * 3.14159);
    }

    float edgeFade =
      smoothstep(0.0, 0.10, uv.x) *
      (1.0 - smoothstep(0.90, 1.0, uv.x)) *
      smoothstep(0.0, 0.04, uv.y) *
      (1.0 - smoothstep(0.78, 1.0, uv.y));

    float alpha = density * mask * edgeFade * uOpacity;
    if (uFlipped > 0.5) {
      alpha *= exp(-uv.y * 2.1) * 0.68;
    }

    float litFactor = clamp(
      (1.0 - uv.y * 0.72) * (uSide < -0.5 ? (0.65 + 0.35 * uv.x) : (0.42 + 0.35 * (1.0 - uv.x))) +
      smoothstep(0.50, 0.90, combined) * 0.48,
      0.0,
      1.0
    );
    vec3 col = mix(uColorShadow, uColorLit, litFactor);

    gl_FragColor = vec4(col * alpha, alpha);
  }
`;

// Razor-sharp horizontal backlit horizon gleam at the floor/wall seam
const HORIZON_FRAGMENT = /* glsl */ `
  uniform float uIntensity;
  uniform vec3 uColor;
  varying vec2 vUv;

  void main() {
    float x = vUv.x;
    float y = (vUv.y - 0.5) * 2.0;

    float xc = (x - 0.47) / 0.13;
    float xw = (x - 0.45) / 0.42;
    float yc = y / 0.032;
    float yh = y / 0.24;

    float hCenter = exp(-xc * xc);
    float hWide = exp(-xw * xw);
    float hEdge = smoothstep(0.0, 0.08, x) * (1.0 - smoothstep(0.92, 1.0, x));

    float coreLine = exp(-yc * yc) * (0.28 * hWide + 1.35 * hCenter);
    float softHalo = exp(-yh * yh) * (0.14 * hWide + 0.36 * hCenter);

    float lum = (coreLine + softHalo) * hEdge * uIntensity;
    vec3 col = mix(uColor, vec3(1.0), clamp(coreLine * 0.75, 0.0, 1.0)) * lum;
    gl_FragColor = vec4(col, clamp(lum, 0.0, 1.0));
  }
`;

// Dark wet-obsidian studio floor sheen with subtle horizontal light ripples on the left-center
const FLOOR_SHEEN_FRAGMENT = /* glsl */ `
  uniform sampler2D uNoise;
  uniform float uTime;
  uniform float uIntensity;
  uniform float uOpacity;
  varying vec2 vUv;

  void main() {
    vec2 uv = vUv;

    float ripNoise = texture2D(uNoise, vec2(uv.x * 1.6, uv.y * 2.8 + uTime * 0.012)).a;
    float sy = (uv.y - 0.86) / 0.24;
    float streaks = smoothstep(0.42, 0.86, ripNoise) * exp(-sy * sy);

    float lx1 = (uv.x - 0.34) / 0.26;
    float lx2 = (uv.x - 0.50) / 0.14;
    float lightZone = exp(-lx1 * lx1) * 0.85 + exp(-lx2 * lx2) * 0.55;

    vec2 centered = (uv - vec2(0.48, 0.62)) * vec2(1.45, 1.35);
    float radialDark = clamp(length(centered), 0.0, 1.0);

    vec3 baseDark = vec3(0.012, 0.018, 0.030);
    vec3 sheenCol = vec3(0.38, 0.48, 0.64) * streaks * lightZone * uIntensity;

    float px = (uv.x - 0.30) / 0.26;
    float py = (1.0 - uv.y) / 0.62;
    float poolRefl = exp(-px * px) * exp(-py * py);
    vec3 col = baseDark + vec3(0.065, 0.095, 0.148) * poolRefl * uIntensity + sheenCol * 0.65;

    float alpha = mix(uOpacity, 0.96, smoothstep(0.45, 1.0, radialDark));
    gl_FragColor = vec4(col, alpha);
  }
`;

export function createMoodySmokeStudio(opts: MoodyStudioOptions): MoodyStudioHandle {
  const { floorY, scale = 1, wrap360 = false, hasReflector = false } = opts;
  const group = new THREE.Group();
  const materials: THREE.ShaderMaterial[] = [];
  const noiseTex = getSharedSmokeNoiseTexture();
  const tintColor = new THREE.Color('#FFFFFF');
  let lastTintHex = '#FFFFFF';

  // 1. Curved Backdrop Studio Wall (or full 360° seamless enclosure for orbitable PDP)
  const backdropMat = new THREE.ShaderMaterial({
    vertexShader: COMMON_VERTEX,
    fragmentShader: BACKDROP_FRAGMENT,
    uniforms: {
      uNoise: { value: noiseTex },
      uTime: { value: 0 },
      uIntensity: { value: 1.0 },
      uMirror: { value: wrap360 ? 1.0 : 0.0 },
      uTint: { value: tintColor },
    },
    side: wrap360 ? THREE.BackSide : THREE.FrontSide,
    depthWrite: false,
    fog: false,
  });
  materials.push(backdropMat);

  if (wrap360) {
    const domeGeo = new THREE.CylinderGeometry(12 * scale, 12 * scale, 10 * scale, 32, 1, true);
    const dome = new THREE.Mesh(domeGeo, backdropMat);
    dome.position.y = floorY + 4.95 * scale;
    dome.rotation.y = 0;
    dome.renderOrder = -2;
    group.add(dome);
  } else {
    const wallW = 28 * scale;
    const wallH = 11.4 * scale;
    const wallGeo = new THREE.PlaneGeometry(wallW, wallH, 16, 1);
    const wp = wallGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < wp.count; i++) {
      const x = wp.getX(i);
      wp.setZ(i, (-(x * x) * 0.008) / scale);
    }
    wallGeo.computeVertexNormals();
    const wall = new THREE.Mesh(wallGeo, backdropMat);
    wall.position.set(0, floorY + wallH * 0.5 - 0.02 * scale, -8.6 * scale);
    wall.renderOrder = -2;
    group.add(wall);
  }

  // 2. Lean volumetric smoke plume planes (3 main layers + 2 mirrored only when no Reflector)
  const smokeMats: THREE.ShaderMaterial[] = [];
  const createPlume = (
    w: number,
    h: number,
    x: number,
    yOffset: number,
    z: number,
    side: number,
    seed: number,
    baseOpacity: number,
    flipped = false
  ) => {
    const mat = new THREE.ShaderMaterial({
      vertexShader: COMMON_VERTEX,
      fragmentShader: SMOKE_FRAGMENT,
      uniforms: {
        uNoise: { value: noiseTex },
        uTime: { value: 0 },
        uOpacity: { value: baseOpacity },
        uSide: { value: side },
        uSeed: { value: seed },
        uFlipped: { value: flipped ? 1.0 : 0.0 },
        uColorLit: { value: new THREE.Color(side < 0 ? '#BCCFE8' : '#8FA6C6') },
        uColorShadow: { value: new THREE.Color(side < 0 ? '#27364F' : '#182233') },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      fog: false,
    });
    mat.userData.baseOpacity = baseOpacity;
    materials.push(mat);
    smokeMats.push(mat);

    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    if (flipped) {
      mesh.scale.y = -1;
      mesh.position.set(x, floorY - h * 0.5 + 0.04 * scale, z);
      mesh.renderOrder = 1;
    } else {
      mesh.position.set(x, floorY + h * 0.5 + yOffset, z);
      mesh.renderOrder = 2;
    }
    group.add(mesh);
    return mesh;
  };

  const zWall = wrap360 ? -6.2 * scale : -7.4 * scale;

  // Left rising diagonal smoke plume bank
  createPlume(12.2 * scale, 5.8 * scale, -4.0 * scale, -0.08 * scale, zWall + 0.65 * scale, -1.0, 1.3, 0.88);
  // Right billowing smoke plume bank
  createPlume(12.0 * scale, 5.2 * scale, 3.7 * scale, -0.08 * scale, zWall + 0.6 * scale, 1.0, 2.8, 0.72);
  // Soft low center-floor vapor ribbon tying left and right banks together
  createPlume(16.0 * scale, 2.2 * scale, 0, -0.08 * scale, zWall + 1.1 * scale, 0.0, 9.2, 0.34);

  // Mirrored floor reflections below floor plane only when Reflector is off (zero duplicate overdraw)
  if (!hasReflector) {
    createPlume(12.2 * scale, 4.6 * scale, -4.0 * scale, 0, zWall + 0.65 * scale, -1.0, 1.3, 0.62, true);
    createPlume(12.0 * scale, 4.2 * scale, 3.7 * scale, 0, zWall + 0.6 * scale, 1.0, 2.8, 0.48, true);
  }

  // 3. Razor-sharp backlit horizon gleam across the studio seam
  const horizonMat = new THREE.ShaderMaterial({
    vertexShader: COMMON_VERTEX,
    fragmentShader: HORIZON_FRAGMENT,
    uniforms: {
      uIntensity: { value: 1.0 },
      uColor: { value: new THREE.Color('#DCE9FC') },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    fog: false,
  });
  materials.push(horizonMat);

  const horizon = new THREE.Mesh(
    new THREE.PlaneGeometry(24 * scale, 1.1 * scale),
    horizonMat
  );
  horizon.position.set(0, floorY + 0.015 * scale, zWall + 0.25 * scale);
  horizon.renderOrder = 3;
  group.add(horizon);

  // 4. Glossy dark wet-obsidian mirror floor sheen with subtle horizontal light ripples
  const floorSheenMat = new THREE.ShaderMaterial({
    vertexShader: COMMON_VERTEX,
    fragmentShader: FLOOR_SHEEN_FRAGMENT,
    uniforms: {
      uNoise: { value: noiseTex },
      uTime: { value: 0 },
      uIntensity: { value: 1.0 },
      uOpacity: { value: hasReflector ? 0.42 : 0.62 },
    },
    transparent: true,
    depthWrite: false,
    fog: false,
  });
  materials.push(floorSheenMat);

  const floorW = wrap360 ? 24 * scale : 30 * scale;
  const floorD = wrap360 ? 24 * scale : 18 * scale;
  const floorSheen = new THREE.Mesh(new THREE.PlaneGeometry(floorW, floorD), floorSheenMat);
  floorSheen.rotation.x = -Math.PI / 2;
  floorSheen.position.set(0, floorY, wrap360 ? 0 : -1.2 * scale);
  floorSheen.renderOrder = 0;
  group.add(floorSheen);

  return {
    group,
    update: (time, settings = {}) => {
      const spot = settings.spotIntensity ?? 1.0;
      const smokeMul = settings.smokeOpacity ?? 1.0;
      const horizonMul = settings.horizonIntensity ?? 1.0;

      backdropMat.uniforms.uTime.value = time;
      backdropMat.uniforms.uIntensity.value = spot;
      if (settings.tint && settings.tint !== lastTintHex) {
        lastTintHex = settings.tint;
        tintColor.set(settings.tint);
      }

      for (const m of smokeMats) {
        m.uniforms.uTime.value = time;
        m.uniforms.uOpacity.value = (m.userData.baseOpacity as number) * smokeMul;
      }

      horizonMat.uniforms.uIntensity.value = horizonMul;
      floorSheenMat.uniforms.uTime.value = time;
      floorSheenMat.uniforms.uIntensity.value = spot;
    },
    dispose: () => {
      group.traverse((child) => {
        const mesh = child as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
      });
      materials.forEach((m) => m.dispose());
    },
  };
}
