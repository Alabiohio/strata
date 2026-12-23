import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ChevronDown, ChevronUp, RotateCcw, Layers, Sun } from 'lucide-react';
import { Model3DType } from '../types/store';
import {
  createContactShadowTexture,
  createStudioEnvironment,
  detectSoftwareWebGL,
  disposeObject3D,
} from './glUtils';
import { createMoodySmokeStudio } from './studioScene';
import {
  createChargerDockModel,
  createHeadphonesModel,
  createKeyboardModel,
  createLaptopModel,
  createMouseModel,
  createPowerBankModel,
  createSmartphoneModel,
  createSmartwatchModel,
} from './models';

interface ProductViewer3DProps {
  modelType: Model3DType;
  colorHex: string;
  colorRoughness?: number;
  colorMetalness?: number;
  fallbackImage: string;
  productName: string;
}

type LightPreset = 'studio' | 'dramatic' | 'daylight';

export const ProductViewer3D: React.FC<ProductViewer3DProps> = ({
  modelType,
  colorHex,
  colorRoughness = 0.28,
  colorMetalness = 0.9,
  fallbackImage,
  productName,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [fallback, setFallback] = useState(false);
  const [dockOpen, setDockOpen] = useState(true);
  const [inspectAmount, setInspectAmount] = useState(0);
  const [lightPreset, setLightPreset] = useState<LightPreset>('studio');
  const [watchFace, setWatchFace] = useState<0 | 1 | 2>(0);

  const controlsRef = useRef<OrbitControls | null>(null);
  const camRef = useRef<THREE.PerspectiveCamera | null>(null);
  const requestRenderRef = useRef<() => void>(() => {});
  const propsRef = useRef({
    colorHex,
    colorRoughness,
    colorMetalness,
    inspectAmount,
    lightPreset,
    watchFace,
  });

  useEffect(() => {
    propsRef.current = {
      colorHex,
      colorRoughness,
      colorMetalness,
      inspectAmount,
      lightPreset,
      watchFace,
    };
    requestRenderRef.current();
  }, [colorHex, colorRoughness, colorMetalness, inspectAmount, lightPreset, watchFace]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setFallback(true);
      return;
    }

    const getTargetDpr = () =>
      isSoftwareGl || window.innerWidth < 768 ? 1 : Math.min(window.devicePixelRatio || 1, 1.25);

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.22;
    renderer.setPixelRatio(getTargetDpr());
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = !isSoftwareGl;
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setFallback(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#020408');

    const studioEnv = createStudioEnvironment(renderer);
    scene.environment = studioEnv.envMap;
    scene.environmentIntensity = 1.28;

    const camera = new THREE.PerspectiveCamera(
      33,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      40
    );
    camera.position.set(2.4, 1.35, 4.4);
    camRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = 2.0;
    controls.maxDistance = 8.2;
    controls.maxPolarAngle = Math.PI * 0.485;
    controlsRef.current = controls;

    // Lighting matched to the moody blue-gray upper-left studio spotlight
    const hemi = new THREE.HemisphereLight('#94B4DF', '#0A0D14', 0.72);
    const key = new THREE.DirectionalLight('#E8F0FC', 2.65);
    key.position.set(-4.2, 5.5, 4.5);
    if (!isSoftwareGl) {
      key.castShadow = true;
      key.shadow.mapSize.set(512, 512);
      key.shadow.camera.near = 1;
      key.shadow.camera.far = 16;
      key.shadow.camera.left = -3.8;
      key.shadow.camera.right = 3.8;
      key.shadow.camera.top = 3.8;
      key.shadow.camera.bottom = -3.8;
      key.shadow.bias = -0.0004;
      key.shadow.normalBias = 0.025;
      key.shadow.radius = 2.5;
    }
    const rim = new THREE.DirectionalLight('#90B8F8', 2.25);
    rim.position.set(-4.8, 3.0, -3.5);
    const kicker = new THREE.DirectionalLight('#F0F5FC', 1.6);
    kicker.position.set(4.5, 1.8, 2.2);
    scene.add(hemi, key, rim, kicker);

    const maxAniso = isSoftwareGl ? 1 : Math.min(4, renderer.capabilities.getMaxAnisotropy());
    const floorY = -1.2;

    // Genuine 3D procedural moody blue-gray smoke studio enclosure (orbits in real 3D!)
    const studioScene = createMoodySmokeStudio({
      floorY,
      scale: 0.72,
      wrap360: true,
      hasReflector: false,
    });
    scene.add(studioScene.group);

    // Subtle soft contact shadow grounding floating product above the smoke horizon
    const shadowTex = createContactShadowTexture();
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 4.2),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.48,
      })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = floorY;
    scene.add(shadowPlane);

    // Instantiate requested composite 3D hardware
    let updateFinish: (hex: string, r: number, m: number) => void = () => {};
    let updateInspect: (v: number) => void = () => {};
    let updateFace: (f: 0 | 1 | 2) => void = () => {};
    let root: THREE.Group;

    if (modelType === 'laptop') {
      const h = createLaptopModel(maxAniso);
      root = h.group;
      root.position.y = -0.35;
      root.scale.setScalar(0.95);
      camera.position.set(2.8, 1.8, 4.9);
      updateFinish = h.setFinish;
      updateInspect = (v) => h.setLidAngle(0.15 + (1 - v) * 1.72);
    } else if (modelType === 'smartphone') {
      const h = createSmartphoneModel(maxAniso);
      root = h.group;
      root.scale.setScalar(1.1);
      camera.position.set(-1.9, 0.55, 3.85);
      updateFinish = h.setFinish;
      updateInspect = h.setExplode;
    } else if (modelType === 'headphones') {
      const h = createHeadphonesModel(maxAniso);
      root = h.group;
      root.position.y = 0.08;
      root.scale.setScalar(1.0);
      camera.position.set(2.4, 0.65, 4.0);
      updateFinish = h.setFinish;
      updateInspect = (v) => {
        h.setEarcupSwivel(v * 0.85);
        h.setFold(v * 0.45);
      };
    } else if (modelType === 'smartwatch') {
      const h = createSmartwatchModel(maxAniso);
      root = h.group;
      root.scale.setScalar(1.15);
      camera.position.set(2.1, 0.65, 3.6);
      updateFinish = h.setFinish;
      updateInspect = h.setStrapSeparation;
      updateFace = h.setWatchFace;
    } else if (modelType === 'keyboard') {
      root = createKeyboardModel();
      root.scale.setScalar(1.05);
      camera.position.set(0.8, 2.2, 3.2);
    } else if (modelType === 'mouse') {
      root = createMouseModel();
      root.scale.setScalar(1.85);
      camera.position.set(1.9, 1.1, 2.5);
    } else if (modelType === 'charger') {
      root = createChargerDockModel();
      root.position.y = -0.35;
      root.scale.setScalar(1.45);
      camera.position.set(2.2, 1.1, 3.2);
    } else {
      root = createPowerBankModel();
      root.scale.setScalar(1.25);
      camera.position.set(1.8, 0.7, 3.1);
    }

    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh && !isSoftwareGl) {
        obj.castShadow = true;
      }
    });

    scene.add(root);
    controls.update();

    let renderBusy = false;
    let renderDirty = false;
    let frameId = 0;
    let disposed = false;

    let lastAppliedKey = '';

    const applyDynamicProps = () => {
      const pr = propsRef.current;
      const keyStr = `${pr.colorHex}|${pr.colorRoughness}|${pr.colorMetalness}|${pr.inspectAmount}|${pr.watchFace}|${pr.lightPreset}`;
      if (keyStr === lastAppliedKey) return;
      const inspectChanged = !lastAppliedKey || lastAppliedKey.split('|')[3] !== String(pr.inspectAmount);
      lastAppliedKey = keyStr;

      updateFinish(pr.colorHex, pr.colorRoughness, pr.colorMetalness);
      updateInspect(pr.inspectAmount);
      updateFace(pr.watchFace);
      if (inspectChanged && !isSoftwareGl) {
        renderer.shadowMap.needsUpdate = true;
      }

      if (pr.lightPreset === 'studio') {
        studioScene.update(1.2, {
          spotIntensity: 1.0,
          smokeOpacity: 1.0,
          horizonIntensity: 1.0,
          tint: '#FFFFFF',
        });
        key.color.set('#E8F0FC');
        key.intensity = 2.65;
        rim.color.set('#90B8F8');
        rim.intensity = 2.25;
        kicker.intensity = 1.6;
        hemi.intensity = 0.72;
      } else if (pr.lightPreset === 'dramatic') {
        studioScene.update(1.2, {
          spotIntensity: 0.78,
          smokeOpacity: 0.85,
          horizonIntensity: 1.25,
          tint: '#9AC0FF',
        });
        key.color.set('#C8DCFA');
        key.intensity = 1.6;
        rim.color.set('#6BA8FF');
        rim.intensity = 3.2;
        kicker.intensity = 1.0;
        hemi.intensity = 0.36;
      } else {
        studioScene.update(1.2, {
          spotIntensity: 1.55,
          smokeOpacity: 0.65,
          horizonIntensity: 0.85,
          tint: '#EBF2FC',
        });
        key.color.set('#FFFFFF');
        key.intensity = 3.15;
        rim.color.set('#E6ECF5');
        rim.intensity = 1.45;
        kicker.intensity = 1.55;
        hemi.intensity = 1.25;
      }
    };

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) frameId = window.setTimeout(poll, 5);
        else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        applyDynamicProps();
        controls.update();
        renderer.render(scene, camera);
        const done = () => {
          renderBusy = false;
          if (renderDirty) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    requestRenderRef.current = requestRender;
    controls.addEventListener('change', requestRender);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(1, container.clientHeight);
      renderer.setPixelRatio(getTargetDpr());
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    window.addEventListener('resize', onResize);

    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      controls.removeEventListener('change', requestRender);
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      studioScene.dispose();
      disposeObject3D(scene);
      studioEnv.dispose();
      shadowTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [modelType]);

  const handleResetView = () => {
    setInspectAmount(0);
    if (camRef.current && controlsRef.current) {
      const defaults: Record<Model3DType, [number, number, number]> = {
        laptop: [2.8, 1.8, 4.9],
        smartphone: [-1.9, 0.55, 3.85],
        headphones: [2.4, 0.65, 4.0],
        smartwatch: [2.1, 0.65, 3.6],
        keyboard: [0.8, 2.2, 3.2],
        mouse: [1.9, 1.1, 2.5],
        charger: [2.2, 1.1, 3.2],
        powerbank: [1.8, 0.7, 3.1],
      };
      const [x, y, z] = defaults[modelType];
      camRef.current.position.set(x, y, z);
      controlsRef.current.target.set(0, 0, 0);
      controlsRef.current.update();
      requestRenderRef.current();
    }
  };

  if (fallback) {
    return (
      <div className="relative w-full h-full bg-[#0E1014] flex items-center justify-center overflow-hidden">
        <img
          src={fallbackImage}
          alt={productName}
          className="w-full h-full object-cover"
          referrerPolicy="no-referrer"
        />
        <span className="absolute bottom-4 left-4 rounded-lg text-xs text-[#9AA0AA] bg-[#07080A]/85 px-3 py-1.5 border border-white/10">
          Studio preview image
        </span>
      </div>
    );
  }

  const inspectLabel =
    modelType === 'laptop'
      ? 'Lid angle'
      : modelType === 'smartwatch'
      ? 'Separate strap'
      : modelType === 'headphones'
      ? 'Swivel cups'
      : 'Explode';

  const supportsInspect =
    modelType === 'laptop' ||
    modelType === 'smartphone' ||
    modelType === 'headphones' ||
    modelType === 'smartwatch';

  return (
    <div className="relative w-full h-full bg-[#020408] overflow-hidden select-none">
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Minimal non-obstructing top-left hint */}
      <div className="absolute top-4 left-4 z-10 pointer-events-none text-xs text-[#9AA0AA]">
        Drag to rotate 360° · Scroll to zoom
      </div>

      {/* Collapsible unified bottom control dock (solid rgba surface, no backdrop-blur over WebGL) */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 w-[calc(100%-2rem)] max-w-[600px] flex flex-col items-center">
        <button
          type="button"
          onClick={() => setDockOpen((v) => !v)}
          className="mb-1.5 flex items-center gap-1.5 px-3 py-1 rounded-lg text-[11px] font-medium text-[#C7CCD4] hover:text-white bg-[#0B0D11]/90 border border-white/10 transition-colors whitespace-nowrap cursor-pointer"
          aria-expanded={dockOpen}
        >
          {dockOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          {dockOpen ? 'Hide controls' : 'Show controls'}
        </button>

        {dockOpen && (
          <div className="w-full rounded-xl bg-[#0B0D11]/92 border border-white/10 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
            {supportsInspect && (
              <label className="flex items-center gap-2.5 text-xs text-[#C7CCD4] min-w-[160px] flex-1">
                <Layers className="w-3.5 h-3.5 text-[#9AA0AA] shrink-0" />
                <span className="whitespace-nowrap">{inspectLabel}</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={inspectAmount}
                  onChange={(e) => setInspectAmount(parseFloat(e.target.value))}
                  className="w-full accent-[#60A5FA] h-1 rounded-full bg-white/15 cursor-pointer"
                />
              </label>
            )}

            {modelType === 'smartwatch' && (
              <div className="flex items-center gap-1">
                {(['Minimal', 'Chrono', 'Metric'] as const).map((label, i) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => setWatchFace(i as 0 | 1 | 2)}
                    className={`px-2 py-1 rounded-lg text-[11px] border transition-colors whitespace-nowrap cursor-pointer ${
                      watchFace === i
                        ? 'bg-white text-[#07080A] border-white font-medium'
                        : 'border-white/10 text-[#9AA0AA] hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}

            <div className="flex items-center gap-1.5">
              <Sun className="w-3.5 h-3.5 text-[#9AA0AA]" />
              {(['studio', 'dramatic', 'daylight'] as LightPreset[]).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setLightPreset(preset)}
                  className={`px-2 py-1 rounded-lg text-[11px] capitalize border transition-colors whitespace-nowrap cursor-pointer ${
                    lightPreset === preset
                      ? 'bg-white/15 text-white border-white/30 font-medium'
                      : 'border-transparent text-[#9AA0AA] hover:text-white'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleResetView}
              className="flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] text-[#C7CCD4] hover:text-white border border-white/10 transition-colors whitespace-nowrap cursor-pointer"
              title="Reset camera angle"
            >
              <RotateCcw className="w-3 h-3" />
              Reset
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
