import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import {
  createContactShadowTexture,
  createStudioEnvironment,
  detectSoftwareWebGL,
  disposeObject3D,
} from './glUtils';
import { createMoodySmokeStudio } from './studioScene';
import {
  createAccessoriesCluster,
  createHeadphonesModel,
  createLaptopModel,
  createSmartphoneModel,
  createSmartwatchModel,
} from './models';
import { STUDIO_IMAGES } from '../data/products';

export interface ShowroomCanvasProps {
  /** Normalized progress across the showroom storytelling track (0 = Hero, 1 = end of Scene 05) */
  progressRef: React.MutableRefObject<number>;
  /** Overall visibility fade (0 when scrolled past into solid shopping storefront) */
  opacityRef: React.MutableRefObject<number>;
  /** Interactive smartphone color hex synced from Scene 02 swatches */
  phoneColorHex: string;
  /** Interactive smartwatch dial face synced from Scene 04 switcher */
  watchFaceIndex: 0 | 1 | 2;
  /** Interactive laptop finish hex synced from Scene 01 use-case selector */
  laptopColorHex: string;
  /** Whether the user prefers reduced motion */
  reducedMotion: boolean;
}

// Reusable module-scope math helpers (zero GC inside animation loop)
const _targetPos = new THREE.Vector3();
const _targetCam = new THREE.Vector3();
const _lookAt = new THREE.Vector3();
const _rimColor = new THREE.Color();
const _accentLightColor = new THREE.Color();
const _bgDefault = new THREE.Color('#020408');
const _bgAudio = new THREE.Color('#02050B');
const _bgWatch = new THREE.Color('#030509');
const _rimDefault = new THREE.Color('#9EC2F4');
const _rimAudio = new THREE.Color('#88B8FF');
const _rimWatch = new THREE.Color('#DCE4F0');
const _fillDefault = new THREE.Color('#E8EEF8');

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function bandWeight(p: number, start: number, peakStart: number, peakEnd: number, end: number): number {
  return smoothstep(start, peakStart, p) * (1 - smoothstep(peakEnd, end, p));
}

export const ShowroomCanvas: React.FC<ShowroomCanvasProps> = ({
  progressRef,
  opacityRef,
  phoneColorHex,
  watchFaceIndex,
  laptopColorHex,
  reducedMotion,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [fallbackActive, setFallbackActive] = useState(false);

  // Refs so live React prop updates mutate 3D materials without rebuilding WebGL context
  const stateRef = useRef({
    phoneColorHex,
    watchFaceIndex,
    laptopColorHex,
    reducedMotion,
  });

  useEffect(() => {
    stateRef.current = { phoneColorHex, watchFaceIndex, laptopColorHex, reducedMotion };
  }, [phoneColorHex, watchFaceIndex, laptopColorHex, reducedMotion]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    const isSoftwareGl = detectSoftwareWebGL();
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setFallbackActive(true);
      return;
    }

    const getTargetDpr = () =>
      isSoftwareGl || window.innerWidth < 768 ? 1 : Math.min(window.devicePixelRatio || 1, 1.25);
    const lowTierDevice =
      isSoftwareGl || window.innerWidth < 1024 || (navigator.hardwareConcurrency ?? 8) < 6;

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.24;
    renderer.setPixelRatio(getTargetDpr());
    renderer.shadowMap.enabled = !lowTierDevice;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = !lowTierDevice;
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setFallbackActive(true);
    };
    const onContextRestored = () => {
      setFallbackActive(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored, false);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#020408');
    scene.fog = new THREE.FogExp2('#030509', 0.028);

    const studioEnv = createStudioEnvironment(renderer);
    scene.environment = studioEnv.envMap;
    scene.environmentIntensity = 1.32;

    const camera = new THREE.PerspectiveCamera(
      35,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      60
    );
    camera.position.set(0, 0.35, 8.2);

    // Lighting matched to the moody blue-gray upper-left studio spotlight & deep black right edge
    const hemiLight = new THREE.HemisphereLight('#8CAAD4', '#080B12', 0.58);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#DCE8FA', 2.45);
    keyLight.position.set(-4.6, 6.2, 5.2);
    if (!lowTierDevice) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(512, 512);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 22;
      keyLight.shadow.camera.left = -6;
      keyLight.shadow.camera.right = 6;
      keyLight.shadow.camera.top = 6;
      keyLight.shadow.camera.bottom = -6;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.025;
      keyLight.shadow.radius = 2.5;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#9AC0F4', 2.25);
    rimLight.position.set(-6.0, 3.8, -3.5);
    scene.add(rimLight);

    const kickerLight = new THREE.DirectionalLight('#EEF4FC', 1.65);
    kickerLight.position.set(4.8, 2.2, 2.8);
    scene.add(kickerLight);

    const fillPoint = new THREE.PointLight('#BFD6F5', 1.25, 18, 2);
    fillPoint.position.set(-1.2, -1.2, 4.8);
    scene.add(fillPoint);

    const maxAniso = isSoftwareGl ? 1 : Math.min(4, renderer.capabilities.getMaxAnisotropy());
    const floorY = -1.94;

    // 1. Real-time planar mirror floor reflection (desktop hardware GPUs, multisample off for speed)
    let reflector: Reflector | null = null;
    if (!lowTierDevice) {
      reflector = new Reflector(new THREE.PlaneGeometry(28, 16), {
        clipBias: 0.003,
        textureWidth: 256,
        textureHeight: 256,
        multisample: 0,
        color: 0x708098,
      });
      reflector.rotation.x = -Math.PI / 2;
      reflector.position.set(0, floorY - 0.006, -2.5);
      reflector.renderOrder = -1;
      scene.add(reflector);
    }

    // 2. Full procedural 3D moody blue-gray smoke studio scene (shaders + volumetric FBM plumes + horizon gleam)
    const studioScene = createMoodySmokeStudio({
      floorY,
      scale: 1,
      wrap360: false,
      hasReflector: reflector !== null,
    });
    scene.add(studioScene.group);

    // 3. Soft contact shadow directly underneath main focal exhibition area
    const shadowTex = createContactShadowTexture();
    const contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(7.2, 7.2),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.44,
      })
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = floorY + 0.008;
    scene.add(contactShadow);

    // Build all composite 3D hardware models
    const laptop = createLaptopModel(maxAniso);
    const phone = createSmartphoneModel(maxAniso);
    const headphones = createHeadphonesModel(maxAniso);
    const watch = createSmartwatchModel(maxAniso);
    const accessories = createAccessoriesCluster();
    const accBaseY = accessories.items.map((it) => it.position.y);
    const accBaseRotZ = accessories.items.map((it) => it.rotation.z);

    scene.add(laptop.group);
    scene.add(phone.group);
    scene.add(headphones.group);
    scene.add(watch.group);
    scene.add(accessories.group);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Track smoothed mouse parallax
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    const onPointerMove = (e: PointerEvent) => {
      pointer.tx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      pointer.ty = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(1, container.clientHeight);
      renderer.setPixelRatio(getTargetDpr());
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // Track smoothed state variables
    let smoothP = progressRef.current;
    let lastPhoneColor = '';
    let lastLaptopColor = '';
    let lastWatchFace: -1 | 0 | 1 | 2 = -1;
    let lastCanvasAlpha = -1;
    let frameCount = 0;
    let elapsed = 0;
    let lastTime = performance.now();
    let frameId = 0;
    let disposed = false;

    const onVisibilityChange = () => {
      lastTime = performance.now();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 6);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 6);
    };

    const tick = () => {
      if (disposed) return;

      // Sleep loop cleanly when tab is hidden
      if (document.hidden) {
        frameId = window.setTimeout(tick, 350);
        return;
      }

      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      frameCount += 1;

      const { reducedMotion: rm, phoneColorHex: pc, laptopColorHex: lc, watchFaceIndex: wf } =
        stateRef.current;
      elapsed += rm ? 0 : dt;

      // Sync interactive material customizations seamlessly
      if (pc !== lastPhoneColor) {
        phone.setFinish(pc, 0.28, 0.9);
        lastPhoneColor = pc;
      }
      if (lc !== lastLaptopColor) {
        laptop.setFinish(lc, 0.26, 0.9);
        lastLaptopColor = lc;
      }
      if (wf !== lastWatchFace) {
        watch.setWatchFace(wf);
        lastWatchFace = wf;
      }

      // Smoothly damp scroll progress & mouse parallax
      smoothP = THREE.MathUtils.damp(smoothP, progressRef.current, rm ? 24 : 5.2, dt);
      pointer.x = THREE.MathUtils.damp(pointer.x, rm ? 0 : pointer.tx, 3.8, dt);
      pointer.y = THREE.MathUtils.damp(pointer.y, rm ? 0 : pointer.ty, 3.8, dt);

      const isMobile = window.innerWidth < 900;
      const sideOffset = isMobile ? 0 : 1.08;
      const p = smoothP;

      // Apply canvas opacity fade only when changed (avoid DOM style thrash)
      const canvasAlpha = opacityRef.current;
      if (Math.abs(canvasAlpha - lastCanvasAlpha) > 0.002) {
        renderer.domElement.style.opacity = String(canvasAlpha);
        lastCanvasAlpha = canvasAlpha;
      }

      // Sleep gently when scrolled past showroom into storefront
      if (canvasAlpha < 0.02) {
        frameId = window.setTimeout(tick, 200);
        return;
      }

      // Normalized chapter weights (seamless cross-dissolve flight between scenes)
      const wHero = 1 - smoothstep(0.1, 0.19, p);
      const wLaptop = bandWeight(p, 0.1, 0.19, 0.31, 0.4);
      const wPhone = bandWeight(p, 0.31, 0.4, 0.49, 0.58);
      const wAudio = bandWeight(p, 0.49, 0.58, 0.67, 0.76);
      const wWatch = bandWeight(p, 0.67, 0.76, 0.83, 0.91);
      const wAcc = smoothstep(0.83, 0.91, p);

      // Local scene progress [0..1] for scripted choreography
      const pLaptop = Math.max(0, Math.min(1, (p - 0.12) / 0.25));
      const pPhone = Math.max(0, Math.min(1, (p - 0.32) / 0.23));
      const pAudio = Math.max(0, Math.min(1, (p - 0.51) / 0.22));
      const pWatch = Math.max(0, Math.min(1, (p - 0.69) / 0.2));
      const pAcc = Math.max(0, Math.min(1, (p - 0.84) / 0.16));

      // Subtle breathing float
      const bob = Math.sin(elapsed * 1.1) * 0.07;

      const targetBg = wAudio > 0.4 ? _bgAudio : wWatch > 0.4 ? _bgWatch : _bgDefault;
      (scene.background as THREE.Color).lerp(targetBg, 0.08);
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.copy(scene.background as THREE.Color);
      }

      // Animate the procedural 3D smoke plumes, spotlight pool, and horizon gleam
      studioScene.update(elapsed, {
        spotIntensity: 1.0 + wHero * 0.08 + wAudio * 0.14 - wPhone * 0.06,
        smokeOpacity: 0.95 + wAudio * 0.25 + wHero * 0.06,
        horizonIntensity: 0.96 + wAudio * 0.24 + wWatch * 0.12,
        tint: wAudio > 0.35 ? '#C4DAFF' : wLaptop > 0.35 ? '#E8E3DC' : '#FFFFFF',
      });

      _rimColor.copy(wAudio > 0.35 ? _rimAudio : wWatch > 0.35 ? _rimWatch : _rimDefault);
      rimLight.color.lerp(_rimColor, 0.08);

      if (wPhone > 0.35) _accentLightColor.set(pc);
      else _accentLightColor.copy(_fillDefault);
      fillPoint.color.lerp(_accentLightColor, 0.06);

      // Camera choreography across Hero -> 5 Scroll Scenes
      _targetCam.set(
        pointer.x * 0.45,
        0.35 - pointer.y * 0.28 + wLaptop * 0.35 - wPhone * 0.12 + wAcc * 0.25,
        isMobile
          ? 10.6 - wPhone * 1.4 - wWatch * 1.4 - wAudio * 0.8
          : 7.9 - wLaptop * 1.55 - wPhone * 2.15 - wAudio * 1.9 - wWatch * 2.35 - wAcc * 0.75
      );
      camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetCam.x, 4.5, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetCam.y, 4.5, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetCam.z, 4.5, dt);

      _lookAt.set(
        pointer.x * 0.18 + wLaptop * -0.15 + wPhone * 0.12,
        wHero * 0.12 + wLaptop * 0.25 - wAudio * 0.25 + wWatch * 0.02,
        0
      );
      camera.lookAt(_lookAt);

      // --- 1. LAPTOP (Hero + Scene 01) ---
      const laptopActive = wHero + wLaptop;
      laptop.group.visible = laptopActive > 0.01;
      if (laptop.group.visible) {
        _targetPos.set(
          wHero * 0.0 + wLaptop * sideOffset * 1.05,
          wHero * (0.28 + bob) + wLaptop * (-0.35 + bob * 0.5) - (1 - laptopActive) * 3.5,
          wHero * -0.5 + wLaptop * 0.4 - (1 - laptopActive) * 2.0
        );
        laptop.group.position.copy(_targetPos);
        laptop.group.scale.setScalar(
          (wHero * (isMobile ? 0.72 : 0.92) + wLaptop * (isMobile ? 0.78 : 1.02)) *
            Math.max(0.01, Math.min(1, laptopActive * 1.35))
        );
        const heroLid = 1.65 + Math.sin(elapsed * 0.6) * 0.06;
        const sceneLid = 0.22 + smoothstep(0.0, 0.52, pLaptop) * 1.72;
        laptop.setLidAngle(wHero * heroLid + wLaptop * sceneLid);
        laptop.setScreenBrightness(0.35 + 0.65 * Math.max(wHero, smoothstep(0.18, 0.55, pLaptop)));
        laptop.group.rotation.x = wHero * 0.16 + wLaptop * (0.14 + pLaptop * 0.18);
        laptop.group.rotation.y =
          wHero * (-0.28 + Math.sin(elapsed * 0.35) * 0.14) +
          wLaptop * (-0.65 + pLaptop * 1.15);
        laptop.group.rotation.z = wHero * 0.03 + wLaptop * -0.04;
      }

      // --- 2. SMARTPHONE (Hero + Scene 02) ---
      const phoneActive = wHero + wPhone;
      phone.group.visible = phoneActive > 0.01;
      if (phone.group.visible) {
        _targetPos.set(
          wHero * (isMobile ? -1.45 : -2.65) + wPhone * (-sideOffset * 0.95),
          wHero * (0.18 - bob * 0.8) + wPhone * (bob * 0.5) - (1 - phoneActive) * 2.6,
          wHero * 0.75 + wPhone * 0.6
        );
        phone.group.position.copy(_targetPos);
        phone.group.scale.setScalar(
          (wHero * (isMobile ? 0.56 : 0.78) + wPhone * (isMobile ? 0.92 : 1.08)) *
            Math.max(0.01, Math.min(1, phoneActive * 1.35))
        );
        // 360-degree turn revealing rear camera island first, then illuminated OLED display
        phone.group.rotation.y =
          wHero * (2.6 + elapsed * 0.28) +
          wPhone * (Math.PI * 0.82 + pPhone * Math.PI * 1.42);
        phone.group.rotation.x = wHero * -0.08 + wPhone * (0.06 * Math.sin(pPhone * Math.PI));
        phone.group.rotation.z = wHero * 0.12 + wPhone * -0.08;
        phone.setScreenBrightness(
          0.25 + 0.82 * Math.max(wHero * 0.8, smoothstep(0.32, 0.72, pPhone))
        );
      }

      // --- 3. HEADPHONES (Hero + Scene 03) ---
      const audioActive = wHero + wAudio;
      headphones.group.visible = audioActive > 0.01;
      if (headphones.group.visible) {
        _targetPos.set(
          wHero * (isMobile ? 1.45 : 2.62) + wAudio * (sideOffset * 0.95),
          wHero * (0.28 + bob * 0.9) + wAudio * (0.15 + bob * 0.6) - (1 - audioActive) * 2.5,
          wHero * 0.45 + wAudio * 0.45
        );
        headphones.group.position.copy(_targetPos);
        headphones.group.scale.setScalar(
          (wHero * (isMobile ? 0.55 : 0.74) + wAudio * (isMobile ? 0.86 : 1.05)) *
            Math.max(0.01, Math.min(1, audioActive * 1.35))
        );
        headphones.group.rotation.y =
          wHero * (-0.52 + Math.sin(elapsed * 0.42) * 0.22) +
          wAudio * (-0.85 + pAudio * 1.9);
        headphones.group.rotation.x = wHero * 0.08 + wAudio * 0.12;
        headphones.group.rotation.z = wHero * -0.08 + wAudio * 0.04;
        // Unfold headband & rotate earcups independently on scroll
        headphones.setFold(wAudio * (1 - smoothstep(0.05, 0.55, pAudio)) * 0.65);
        headphones.setEarcupSwivel(
          wHero * 0.1 + wAudio * Math.sin(pAudio * Math.PI * 1.25) * 0.82
        );
        headphones.setWaveIntensity(wAudio, elapsed);
      }

      // --- 4. SMARTWATCH (Hero + Scene 04) ---
      const watchActive = wHero + wWatch;
      watch.group.visible = watchActive > 0.01;
      if (watch.group.visible) {
        _targetPos.set(
          wHero * (isMobile ? -0.95 : -1.45) + wWatch * (-sideOffset * 0.9),
          wHero * (-1.15 + bob * 0.6) + wWatch * (bob * 0.4) - (1 - watchActive) * 2.8,
          wHero * 1.35 + wWatch * 0.85
        );
        watch.group.position.copy(_targetPos);
        watch.group.scale.setScalar(
          (wHero * (isMobile ? 0.42 : 0.58) + wWatch * (isMobile ? 0.92 : 1.08)) *
            Math.max(0.01, Math.min(1, watchActive * 1.35))
        );
        watch.group.rotation.y =
          wHero * (0.45 + Math.sin(elapsed * 0.5) * 0.22) +
          wWatch * (-0.75 + pWatch * 1.25);
        watch.group.rotation.x = wHero * -0.14 + wWatch * (0.08 - pWatch * 0.16);
        watch.group.rotation.z = wHero * -0.18 + wWatch * 0.06;
        // Strap elegantly separates mid-scroll to show machined lugs
        watch.setStrapSeparation(
          wWatch * Math.sin(smoothstep(0.1, 0.9, pWatch) * Math.PI) * 0.95
        );
        watch.setScreenOn(0.32 + 0.72 * Math.max(wHero * 0.75, smoothstep(0.15, 0.55, pWatch)));
      }

      // --- 5. ACCESSORIES CLUSTER (Hero accent + Scene 05) ---
      const accActive = wHero * 0.4 + wAcc;
      accessories.group.visible = accActive > 0.01;
      if (accessories.group.visible) {
        accessories.group.position.set(
          wAcc * (sideOffset * 0.45),
          wHero * -1.4 + wAcc * (0.05 + bob * 0.4) - (1 - Math.min(1, accActive * 1.6)) * 2.4,
          wHero * -1.8 + wAcc * 0.45
        );
        accessories.group.scale.setScalar(
          (wHero * 0.48 + wAcc * (isMobile ? 0.76 : 1.02)) *
            Math.max(0.01, Math.min(1, accActive * 1.6))
        );
        accessories.group.rotation.y = wHero * 0.15 + wAcc * (-0.35 + pAcc * 0.65);
        accessories.items.forEach((it, idx) => {
          it.rotation.z = accBaseRotZ[idx] + Math.sin(elapsed * 0.7 + idx) * 0.025 * (wAcc + 0.2);
          it.position.y = accBaseY[idx] + Math.sin(elapsed * 1.2 + idx * 1.4) * 0.04;
        });
      }

      // Throttle shadow map updates to 15Hz only when hardware is actively animating
      if (!lowTierDevice && frameCount % 4 === 0) {
        renderer.shadowMap.needsUpdate = true;
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      if (reflector) {
        reflector.getRenderTarget().dispose();
      }
      studioScene.dispose();
      disposeObject3D(scene);
      studioEnv.dispose();
      shadowTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [progressRef, opacityRef]);

  return (
    <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-[#07080A]">
      {fallbackActive ? (
        <div className="relative h-full w-full flex items-center justify-center bg-[#07080A]">
          <img
            src={STUDIO_IMAGES.laptop}
            alt="Flagship brushed aluminum hardware studio composition"
            className="w-full h-full object-cover opacity-55"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#07080A] via-[#07080A]/40 to-[#07080A]/75" />
        </div>
      ) : (
        <div ref={mountRef} className="w-full h-full" />
      )}
      {/* Measured ambient edge vignette ensuring crisp headline legibility */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, transparent 30%, rgba(7, 8, 10, 0.58) 100%)',
        }}
      />
    </div>
  );
};
