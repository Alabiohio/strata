import * as THREE from 'three';
import {
  createBrushedMetalMap,
  createExtrudedRoundedBox,
  createExtrudedSquircle,
  createFrostedGlassMap,
  createKeyboardLegendTexture,
  createLaptopScreenTexture,
  createLeatherBumpMap,
  createLensOpticsTexture,
  createPerforatedMeshMap,
  createPhoneScreenTexture,
  createPleatedCushionBumpMap,
  createRoundedRectShape,
  createWatchFaceTexture,
} from './glUtils';

export interface LaptopHandle {
  group: THREE.Group;
  setLidAngle: (rad: number) => void;
  setFinish: (hex: string, roughness?: number, metalness?: number) => void;
  setScreenBrightness: (v: number) => void;
}

export function createLaptopModel(anisotropy = 4): LaptopHandle {
  const group = new THREE.Group();
  const brushed = createBrushedMetalMap(anisotropy);
  const screenTex = createLaptopScreenTexture(anisotropy);
  const keyLegendTex = createKeyboardLegendTexture(anisotropy);
  const speakerMeshTex = createPerforatedMeshMap(anisotropy);

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#B8BDC5'),
    metalness: 0.92,
    roughness: 0.25,
    roughnessMap: brushed,
    bumpMap: brushed,
    bumpScale: 0.0022,
    clearcoat: 0.28,
    clearcoatRoughness: 0.3,
  });

  const chamferMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#D4D9E1'),
    metalness: 0.98,
    roughness: 0.14,
  });

  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#0E1014'),
    metalness: 0.45,
    roughness: 0.62,
  });

  const trackpadMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#A0A6AF'),
    metalness: 0.72,
    roughness: 0.12,
    clearcoat: 0.92,
    clearcoatRoughness: 0.08,
  });

  const screenMat = new THREE.MeshStandardMaterial({
    map: screenTex,
    emissive: new THREE.Color('#FFFFFF'),
    emissiveMap: screenTex,
    emissiveIntensity: 0.9,
    roughness: 0.08,
    metalness: 0.04,
  });

  const glassCoverMat = new THREE.MeshPhysicalMaterial({
    color: '#FFFFFF',
    transparent: true,
    opacity: 0.08,
    roughness: 0.03,
    metalness: 0.05,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
    depthWrite: false,
  });

  const bezelMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#07080B'),
    roughness: 0.1,
    metalness: 0.15,
    clearcoat: 0.9,
  });

  const W = 2.86;
  const D = 1.96;
  const baseH = 0.092;

  // Base unibody CNC chassis
  const baseGeo = createExtrudedRoundedBox(W, D, baseH, 0.13, 0.022, 5);
  baseGeo.rotateX(Math.PI / 2);
  const baseMesh = new THREE.Mesh(baseGeo, bodyMat);
  baseMesh.castShadow = true;
  baseMesh.receiveShadow = true;
  group.add(baseMesh);

  // Subtle mirror-chamfered bottom rim contour
  const bottomPlate = new THREE.Mesh(
    createExtrudedRoundedBox(W - 0.18, D - 0.18, 0.014, 0.1, 0.008, 3).rotateX(Math.PI / 2),
    chamferMat
  );
  bottomPlate.position.y = -baseH / 2 + 0.003;
  group.add(bottomPlate);

  // Machined corner rubber feet
  const footGeo = new THREE.CylinderGeometry(0.088, 0.092, 0.016, 20);
  const footMat = new THREE.MeshStandardMaterial({ color: '#090A0D', roughness: 0.92 });
  [
    [-1.12, -baseH / 2 - 0.005, -0.72],
    [1.12, -baseH / 2 - 0.005, -0.72],
    [-1.12, -baseH / 2 - 0.005, 0.72],
    [1.12, -baseH / 2 - 0.005, 0.72],
  ].forEach(([x, y, z]) => {
    const foot = new THREE.Mesh(footGeo, footMat);
    foot.position.set(x, y, z);
    group.add(foot);
  });

  // Recessed dark anodized keyboard well
  const wellGeo = createExtrudedRoundedBox(2.24, 0.94, 0.016, 0.04, 0.005, 3);
  wellGeo.rotateX(Math.PI / 2);
  const well = new THREE.Mesh(wellGeo, darkMetalMat);
  well.position.set(0, baseH / 2 - 0.003, -0.22);
  group.add(well);

  // High-res ANSI keyboard legend top deck + subtle backlight emissive lift
  const keyDeckGeo = new THREE.PlaneGeometry(2.18, 0.89);
  const keyDeckMat = new THREE.MeshStandardMaterial({
    map: keyLegendTex,
    emissive: '#DCE6FA',
    emissiveMap: keyLegendTex,
    emissiveIntensity: 0.14,
    roughness: 0.48,
    metalness: 0.12,
  });
  const keyDeck = new THREE.Mesh(keyDeckGeo, keyDeckMat);
  keyDeck.rotation.x = -Math.PI / 2;
  keyDeck.position.set(0, baseH / 2 + 0.013, -0.22);
  group.add(keyDeck);

  // Raised subtle physical keycap relief layer underneath legends for oblique angle depth
  const keyRows = 5;
  const keyCols = 14;
  const keyGeo = new THREE.BoxGeometry(0.128, 0.013, 0.124);
  const keyReliefMat = new THREE.MeshStandardMaterial({
    color: '#131519',
    roughness: 0.55,
    metalness: 0.1,
  });
  const keys = new THREE.InstancedMesh(keyGeo, keyReliefMat, keyRows * keyCols);
  const dummy = new THREE.Object3D();
  let idx = 0;
  for (let r = 0; r < keyRows; r++) {
    for (let c = 0; c < keyCols; c++) {
      dummy.position.set(-0.96 + c * 0.148, baseH / 2 + 0.006, -0.52 + r * 0.155);
      dummy.scale.set(1, 1, r === 0 ? 0.65 : 0.94);
      dummy.updateMatrix();
      keys.setMatrixAt(idx++, dummy.matrix);
    }
  }
  keys.instanceMatrix.needsUpdate = true;
  keys.computeBoundingSphere();
  group.add(keys);

  // Perforated side speaker arrays
  const grilleGeo = new THREE.PlaneGeometry(0.19, 0.88);
  const grilleMat = new THREE.MeshStandardMaterial({
    map: speakerMeshTex,
    roughness: 0.72,
    metalness: 0.2,
  });
  [-1.25, 1.25].forEach((x) => {
    const grille = new THREE.Mesh(grilleGeo, grilleMat);
    grille.rotation.x = -Math.PI / 2;
    grille.position.set(x, baseH / 2 + 0.003, -0.22);
    group.add(grille);
  });

  // Recessed chamfered trackpad frame + glass surface
  const padFrameGeo = createExtrudedRoundedBox(1.01, 0.585, 0.006, 0.032, 0.002, 2);
  padFrameGeo.rotateX(Math.PI / 2);
  const padFrame = new THREE.Mesh(padFrameGeo, bezelMat);
  padFrame.position.set(0, baseH / 2 + 0.0005, 0.585);
  group.add(padFrame);

  const padGeo = createExtrudedRoundedBox(0.99, 0.565, 0.008, 0.03, 0.003, 2);
  padGeo.rotateX(Math.PI / 2);
  const pad = new THREE.Mesh(padGeo, trackpadMat);
  pad.position.set(0, baseH / 2 + 0.002, 0.585);
  group.add(pad);

  // Front milled thumb-lift indentation
  const thumbNotch = new THREE.Mesh(
    createExtrudedRoundedBox(0.42, 0.06, 0.04, 0.02, 0.005, 2),
    darkMetalMat
  );
  thumbNotch.position.set(0, baseH / 2 - 0.012, D / 2 - 0.004);
  group.add(thumbNotch);

  // Precision milled Thunderbolt / USB-C / Audio / SD ports
  const portCollarMat = new THREE.MeshStandardMaterial({ color: '#050608', roughness: 0.35, metalness: 0.5 });
  const usbcGeo = createExtrudedRoundedBox(0.016, 0.024, 0.088, 0.008, 0.003, 2);
  [-0.58, -0.4, 0.52].forEach((z) => {
    const port = new THREE.Mesh(usbcGeo, portCollarMat);
    port.position.set(-W / 2 - 0.001, 0, z);
    group.add(port);
  });
  // Audio jack
  const jack = new THREE.Mesh(
    new THREE.CylinderGeometry(0.014, 0.014, 0.02, 16).rotateZ(Math.PI / 2),
    portCollarMat
  );
  jack.position.set(-W / 2 - 0.001, 0, -0.22);
  group.add(jack);

  // Right side HDMI + USB-C + SD card slot
  const hdmi = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.026, 0.13), portCollarMat);
  hdmi.position.set(W / 2 + 0.001, 0, -0.58);
  group.add(hdmi);
  const rUsbc = new THREE.Mesh(usbcGeo, portCollarMat);
  rUsbc.position.set(W / 2 + 0.001, 0, -0.36);
  group.add(rUsbc);
  const sdSlot = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.014, 0.19), portCollarMat);
  sdSlot.position.set(W / 2 + 0.001, 0, -0.1);
  group.add(sdSlot);

  // Full-width precision anodized hinge clutch cover
  const hingeGeo = new THREE.CylinderGeometry(0.044, 0.044, 2.08, 28);
  hingeGeo.rotateZ(Math.PI / 2);
  const hinge = new THREE.Mesh(hingeGeo, darkMetalMat);
  hinge.position.set(0, baseH / 2 + 0.012, -D / 2 + 0.048);
  group.add(hinge);

  // Lid pivot on hinge axis
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, baseH / 2 + 0.014, -D / 2 + 0.052);
  group.add(lidPivot);

  const lidH = 1.92;
  const lidT = 0.046;
  const lidGeo = createExtrudedRoundedBox(W, lidH, lidT, 0.115, 0.012, 4);
  const lidMesh = new THREE.Mesh(lidGeo, bodyMat);
  lidMesh.position.set(0, lidH / 2, 0);
  lidMesh.castShadow = true;
  lidMesh.receiveShadow = true;
  lidPivot.add(lidMesh);

  // Glossy black display bezel glass sheet
  const bezelGeo = createExtrudedRoundedBox(W - 0.06, lidH - 0.06, 0.008, 0.072, 0.002, 3);
  const bezelMesh = new THREE.Mesh(bezelGeo, bezelMat);
  bezelMesh.position.set(0, lidH / 2, lidT / 2 + 0.001);
  lidPivot.add(bezelMesh);

  // Illuminated OLED Display
  const dispGeo = new THREE.PlaneGeometry(W - 0.15, lidH - 0.18);
  const dispMesh = new THREE.Mesh(dispGeo, screenMat);
  dispMesh.position.set(0, lidH / 2 + 0.015, lidT / 2 + 0.006);
  lidPivot.add(dispMesh);

  // Reflective optical glass cover layer over display
  const glassMesh = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.08, lidH - 0.08), glassCoverMat);
  glassMesh.position.set(0, lidH / 2, lidT / 2 + 0.009);
  glassMesh.renderOrder = 2;
  lidPivot.add(glassMesh);

  // Webcam notch + sapphire pinhole lens
  const camNotch = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.042, 0.01), bezelMat);
  camNotch.position.set(0, lidH - 0.078, lidT / 2 + 0.011);
  lidPivot.add(camNotch);
  const camLens = new THREE.Mesh(
    new THREE.CircleGeometry(0.012, 16),
    new THREE.MeshBasicMaterial({ color: '#1F4B8E' })
  );
  camLens.position.set(0, lidH - 0.078, lidT / 2 + 0.017);
  lidPivot.add(camLens);

  // Back recessed mirror-chrome circular brand emblem
  const logoGeo = new THREE.CylinderGeometry(0.145, 0.145, 0.005, 48);
  logoGeo.rotateX(Math.PI / 2);
  const logoMat = new THREE.MeshPhysicalMaterial({
    color: '#E5E9F0',
    metalness: 1,
    roughness: 0.05,
    clearcoat: 1,
  });
  const logo = new THREE.Mesh(logoGeo, logoMat);
  logo.position.set(0, lidH / 2 + 0.05, -lidT / 2 - 0.002);
  lidPivot.add(logo);

  // Default poised open angle
  lidPivot.rotation.x = -0.24;

  return {
    group,
    setLidAngle: (rad: number) => {
      lidPivot.rotation.x = Math.PI / 2 - rad;
    },
    setFinish: (hex: string, roughness = 0.25, metalness = 0.92) => {
      bodyMat.color.set(hex);
      bodyMat.roughness = roughness;
      bodyMat.metalness = metalness;
      chamferMat.color.set(hex).offsetHSL(0, 0, 0.12);
      trackpadMat.color.set(hex).offsetHSL(0, 0, -0.05);
    },
    setScreenBrightness: (v: number) => {
      screenMat.emissiveIntensity = Math.max(0.02, v);
    },
  };
}

export interface SmartphoneHandle {
  group: THREE.Group;
  setFinish: (hex: string, roughness?: number, metalness?: number) => void;
  setScreenBrightness: (v: number) => void;
  setExplode: (v: number) => void;
}

export function createSmartphoneModel(anisotropy = 4): SmartphoneHandle {
  const group = new THREE.Group();
  const brushed = createBrushedMetalMap(anisotropy);
  const frosted = createFrostedGlassMap(anisotropy);
  const screenTex = createPhoneScreenTexture(anisotropy);
  const opticsTex = createLensOpticsTexture(anisotropy);

  // Grade-5 brushed titanium frame band
  const frameMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#272A31'),
    metalness: 0.95,
    roughness: 0.26,
    roughnessMap: brushed,
    bumpMap: brushed,
    bumpScale: 0.0025,
    clearcoat: 0.4,
    clearcoatRoughness: 0.22,
  });

  // Polished chamfer edge glint rail
  const edgeRailMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#5A606B'),
    metalness: 0.98,
    roughness: 0.12,
  });

  // Frosted matte ceramic back glass
  const backGlassMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#202329'),
    metalness: 0.16,
    roughness: 0.36,
    roughnessMap: frosted,
    bumpMap: frosted,
    bumpScale: 0.0018,
    clearcoat: 0.52,
    clearcoatRoughness: 0.24,
  });

  // Machined lens ring bezel
  const lensRingMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#5C626E'),
    metalness: 0.97,
    roughness: 0.14,
  });

  // Glossy black display surround & lens plateau trim
  const sapphireMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#060709'),
    metalness: 0.1,
    roughness: 0.03,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
    reflectivity: 1,
  });

  const clearLensGlassMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#D4E8FF'),
    metalness: 0.05,
    roughness: 0.02,
    transparent: true,
    opacity: 0.22,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
    depthWrite: false,
  });

  const screenMat = new THREE.MeshStandardMaterial({
    map: screenTex,
    emissive: new THREE.Color('#FFFFFF'),
    emissiveMap: screenTex,
    emissiveIntensity: 0.95,
    roughness: 0.06,
    metalness: 0.05,
  });

  const W = 1.06;
  const H = 2.18;
  const D = 0.128;

  // Grade-5 Titanium continuous-curvature squircle body
  const bodyGeo = createExtrudedRoundedBox(W, H, D, 0.19, 0.024, 6);
  const body = new THREE.Mesh(bodyGeo, frameMat);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Subtle mirror-chamfer perimeter rail accent bands (front & rear rims)
  const frontRail = new THREE.Mesh(
    createExtrudedRoundedBox(W - 0.008, H - 0.008, 0.009, 0.188, 0.004, 3),
    edgeRailMat
  );
  frontRail.position.z = D / 2 - 0.01;
  group.add(frontRail);

  const rearRail = new THREE.Mesh(
    createExtrudedRoundedBox(W - 0.008, H - 0.008, 0.009, 0.188, 0.004, 3),
    edgeRailMat
  );
  rearRail.position.z = -D / 2 + 0.01;
  group.add(rearRail);

  // Precision antenna dielectric slits on titanium rails
  const slitMat = new THREE.MeshStandardMaterial({ color: '#0A0B0E', roughness: 0.65 });
  const sideSlitGeo = new THREE.BoxGeometry(0.016, 0.018, D * 0.85);
  [
    [-W / 2 - 0.001, 0.82],
    [-W / 2 - 0.001, -0.82],
    [W / 2 + 0.001, 0.82],
    [W / 2 + 0.001, -0.82],
  ].forEach(([x, y]) => {
    const s = new THREE.Mesh(sideSlitGeo, slitMat);
    s.position.set(x, y, 0);
    group.add(s);
  });

  // Bottom machined USB-C port + speaker dot array + pentalobe screws
  const usbc = new THREE.Mesh(
    createExtrudedRoundedBox(0.16, 0.018, 0.045, 0.012, 0.004, 2),
    slitMat
  );
  usbc.position.set(0, -H / 2 - 0.001, 0);
  group.add(usbc);

  const dotGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.014, 12);
  [-0.28, -0.23, -0.18, 0.18, 0.23, 0.28, 0.33].forEach((x) => {
    const hole = new THREE.Mesh(dotGeo, slitMat);
    hole.position.set(x, -H / 2 - 0.002, 0);
    group.add(hole);
  });

  // Back frosted matte ceramic glass group (separable for exploded view)
  const backGroup = new THREE.Group();
  const backGeo = createExtrudedRoundedBox(W - 0.046, H - 0.046, 0.016, 0.168, 0.005, 4);
  const backMesh = new THREE.Mesh(backGeo, backGlassMat);
  backMesh.position.z = -D / 2 - 0.002;
  backGroup.add(backMesh);

  // Subtle mirror-gloss circular center back emblem
  const backLogo = new THREE.Mesh(
    new THREE.CircleGeometry(0.11, 40),
    new THREE.MeshPhysicalMaterial({
      color: '#6C7380',
      metalness: 0.92,
      roughness: 0.08,
      clearcoat: 1,
    })
  );
  backLogo.rotation.y = Math.PI;
  backLogo.position.set(0, -0.02, -D / 2 - 0.011);
  backGroup.add(backLogo);

  // Raised sculpted camera plateau island with gloss bevel
  const plateauGeo = createExtrudedRoundedBox(0.53, 0.56, 0.048, 0.11, 0.016, 5);
  const plateau = new THREE.Mesh(plateauGeo, sapphireMat);
  plateau.position.set(-0.2, 0.71, -D / 2 - 0.024);
  backGroup.add(plateau);

  // Frosted inner glass deck inside camera island
  const plateauInner = new THREE.Mesh(
    createExtrudedRoundedBox(0.49, 0.52, 0.012, 0.095, 0.005, 3),
    backGlassMat
  );
  plateauInner.position.set(-0.2, 0.71, -D / 2 - 0.045);
  backGroup.add(plateauInner);

  // Triple multi-element optical lenses (matching attached pro phone photography!)
  const lensPositions: [number, number][] = [
    [-0.325, 0.84],
    [-0.325, 0.575],
    [-0.075, 0.708],
  ];
  const outerRingGeo = new THREE.CylinderGeometry(0.114, 0.122, 0.052, 40);
  outerRingGeo.rotateX(Math.PI / 2);
  const rimTorusGeo = new THREE.TorusGeometry(0.112, 0.008, 12, 40);
  const opticsDiscGeo = new THREE.CircleGeometry(0.096, 40);
  opticsDiscGeo.rotateY(Math.PI);
  const opticsMat = new THREE.MeshStandardMaterial({
    map: opticsTex,
    roughness: 0.08,
    metalness: 0.25,
    emissive: '#102448',
    emissiveMap: opticsTex,
    emissiveIntensity: 0.35,
  });
  const glassDomeGeo = new THREE.CircleGeometry(0.098, 36);
  glassDomeGeo.rotateY(Math.PI);

  lensPositions.forEach(([lx, ly]) => {
    // Anodized titanium lens barrel
    const barrel = new THREE.Mesh(outerRingGeo, lensRingMat);
    barrel.position.set(lx, ly, -D / 2 - 0.056);
    backGroup.add(barrel);

    // Razor chrome chamfer catchlight ring
    const lip = new THREE.Mesh(rimTorusGeo, edgeRailMat);
    lip.position.set(lx, ly, -D / 2 - 0.081);
    backGroup.add(lip);

    // Deep multi-element optical interior disc with cyan/emerald AR coating
    const inner = new THREE.Mesh(opticsDiscGeo, opticsMat);
    inner.position.set(lx, ly, -D / 2 - 0.079);
    backGroup.add(inner);

    // Clear sapphire lens cap layer
    const cap = new THREE.Mesh(glassDomeGeo, clearLensGlassMat);
    cap.position.set(lx, ly, -D / 2 - 0.083);
    cap.renderOrder = 3;
    backGroup.add(cap);
  });

  // Warm dual-tone flash disc with subtle Fresnel ring
  const flash = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.042, 0.018, 24).rotateX(Math.PI / 2),
    new THREE.MeshStandardMaterial({
      color: '#F2E7D3',
      emissive: '#FFF4DA',
      emissiveIntensity: 0.22,
      roughness: 0.22,
    })
  );
  flash.position.set(-0.075, 0.895, -D / 2 - 0.05);
  backGroup.add(flash);

  // Matte obsidian LiDAR scanner dot + rear studio mic pinhole
  const lidar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.036, 0.018, 24).rotateX(Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: '#050608', roughness: 0.2 })
  );
  lidar.position.set(-0.075, 0.525, -D / 2 - 0.05);
  backGroup.add(lidar);

  const micPin = new THREE.Mesh(
    new THREE.CircleGeometry(0.009, 12).rotateY(Math.PI),
    slitMat
  );
  micPin.position.set(0.01, 0.525, -D / 2 - 0.052);
  backGroup.add(micPin);

  group.add(backGroup);

  // Front OLED display assembly (separable for exploded view)
  const frontGroup = new THREE.Group();
  const frontBezel = new THREE.Mesh(
    createExtrudedRoundedBox(W - 0.042, H - 0.042, 0.014, 0.165, 0.005, 4),
    sapphireMat
  );
  frontBezel.position.z = D / 2 + 0.003;
  frontGroup.add(frontBezel);

  // Rounded-corner OLED display plane using shape geometry
  const dispShape = createRoundedRectShape(W - 0.095, H - 0.1, 0.135);
  const dispGeo = new THREE.ShapeGeometry(dispShape, 24);
  // Normalize UVs cleanly to [0..1]
  const posAttr = dispGeo.attributes.position;
  const uvArr = new Float32Array(posAttr.count * 2);
  for (let i = 0; i < posAttr.count; i++) {
    uvArr[i * 2] = (posAttr.getX(i) + (W - 0.095) / 2) / (W - 0.095);
    uvArr[i * 2 + 1] = (posAttr.getY(i) + (H - 0.1) / 2) / (H - 0.1);
  }
  dispGeo.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
  const screenMesh = new THREE.Mesh(dispGeo, screenMat);
  screenMesh.position.z = D / 2 + 0.012;
  frontGroup.add(screenMesh);
  group.add(frontGroup);

  // Tactile chamfered side buttons
  const makeSideBtn = (x: number, y: number, h: number) => {
    const b = new THREE.Mesh(
      createExtrudedRoundedBox(0.026, h, 0.044, 0.012, 0.004, 2),
      edgeRailMat
    );
    b.position.set(x, y, 0);
    group.add(b);
  };
  makeSideBtn(W / 2 + 0.008, 0.34, 0.21); // Power
  makeSideBtn(-W / 2 - 0.008, 0.63, 0.09); // Action
  makeSideBtn(-W / 2 - 0.008, 0.42, 0.15); // Vol+
  makeSideBtn(-W / 2 - 0.008, 0.21, 0.15); // Vol-

  return {
    group,
    setFinish: (hex: string, roughness = 0.26, metalness = 0.94) => {
      frameMat.color.set(hex);
      frameMat.roughness = roughness;
      frameMat.metalness = metalness;
      backGlassMat.color.set(hex).multiplyScalar(0.86);
      edgeRailMat.color.set(hex).offsetHSL(0, 0, 0.18);
      lensRingMat.color.set(hex).offsetHSL(0, 0, 0.16);
    },
    setScreenBrightness: (v: number) => {
      screenMat.emissiveIntensity = Math.max(0.04, v);
    },
    setExplode: (v: number) => {
      frontGroup.position.z = v * 0.44;
      backGroup.position.z = -v * 0.44;
    },
  };
}

export interface HeadphonesHandle {
  group: THREE.Group;
  setFold: (v: number) => void;
  setEarcupSwivel: (v: number) => void;
  setWaveIntensity: (v: number, time: number) => void;
  setFinish: (hex: string, roughness?: number, metalness?: number) => void;
}

/**
 * Builds a smooth swept elliptical-cross-section arch geometry directly in world space
 * along a curve so endpoints align precisely with machined collars (zero scaling distortion).
 */
function createSweptArchGeometry(
  curve: THREE.CatmullRomCurve3,
  tubularSegments: number,
  radialSegments: number,
  halfWidthZ: (t: number) => number,
  halfThickRadial: (t: number) => number
): THREE.BufferGeometry {
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const zAxis = new THREE.Vector3(0, 0, 1);
  const radial = new THREE.Vector3();
  const pt = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    curve.getPointAt(t, pt);
    const tangent = frames.tangents[i];
    // Compute clean in-plane radial normal (always perpendicular to tangent and Z)
    radial.crossVectors(tangent, zAxis).normalize();
    const wZ = halfWidthZ(t);
    const hR = halfThickRadial(t);

    for (let j = 0; j <= radialSegments; j++) {
      const v = j / radialSegments;
      const angle = v * Math.PI * 2;
      const ca = Math.cos(angle);
      const sa = Math.sin(angle);
      // Slightly flattened underside so cushion rests naturally against crown
      const rScale = ca < 0 ? hR * 0.72 : hR;
      const vx = pt.x + radial.x * ca * rScale;
      const vy = pt.y + radial.y * ca * rScale;
      const vz = pt.z + sa * wZ;
      positions.push(vx, vy, vz);
      uvs.push(t * 4, v);
    }
  }

  const stride = radialSegments + 1;
  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      // Outward-facing CCW winding
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function createHeadphonesModel(anisotropy = 4): HeadphonesHandle {
  const group = new THREE.Group();
  const leatherBump = createLeatherBumpMap(anisotropy);
  const pleatedBump = createPleatedCushionBumpMap(anisotropy);
  const brushed = createBrushedMetalMap(anisotropy);
  const meshTex = createPerforatedMeshMap(anisotropy);

  const shellMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#1A1D23'),
    metalness: 0.58,
    roughness: 0.32,
    roughnessMap: brushed,
    clearcoat: 0.45,
    clearcoatRoughness: 0.28,
  });

  const bandLeatherMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#15171C'),
    roughness: 0.65,
    metalness: 0.05,
    bumpMap: leatherBump,
    bumpScale: 0.018,
    sheen: 0.35,
    sheenRoughness: 0.65,
    sheenColor: new THREE.Color('#343A46'),
  });

  const cushionMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#121418'),
    roughness: 0.54,
    metalness: 0.06,
    bumpMap: pleatedBump,
    bumpScale: 0.032,
    clearcoat: 0.2,
    clearcoatRoughness: 0.55,
    sheen: 0.42,
    sheenColor: new THREE.Color('#323844'),
  });

  const metalAccentMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#757C8A'),
    metalness: 0.94,
    roughness: 0.2,
    roughnessMap: brushed,
  });

  const chromePinMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#CBD2DC'),
    metalness: 0.98,
    roughness: 0.1,
  });

  // Exact headband arch coordinates — endpoints meet the left & right slider collars flush!
  const collarX = 0.92;
  const collarY = 0.26;
  const bandCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-collarX, collarY, 0),
    new THREE.Vector3(-0.9, 0.78, 0),
    new THREE.Vector3(-0.56, 1.18, 0),
    new THREE.Vector3(0, 1.3, 0),
    new THREE.Vector3(0.56, 1.18, 0),
    new THREE.Vector3(0.9, 0.78, 0),
    new THREE.Vector3(collarX, collarY, 0),
  ]);

  // Sculpted tapered leather headband (wider & thicker across the crown, tapering smoothly to collars)
  const bandGeo = createSweptArchGeometry(
    bandCurve,
    72,
    28,
    (t) => {
      const arch = Math.sin(t * Math.PI);
      return 0.115 + arch * 0.115; // tapers 0.115 -> 0.23 -> 0.115
    },
    (t) => {
      const arch = Math.sin(t * Math.PI);
      return 0.058 + arch * 0.036; // tapers 0.058 -> 0.094 -> 0.058
    }
  );
  const bandMesh = new THREE.Mesh(bandGeo, bandLeatherMat);
  bandMesh.castShadow = true;
  bandMesh.receiveShadow = true;
  group.add(bandMesh);

  // Subtle brushed metallic outer tension spine hugging the exact outer crown curve
  const spineCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.97, 0.3, 0),
    new THREE.Vector3(-0.96, 0.8, 0),
    new THREE.Vector3(-0.62, 1.24, 0),
    new THREE.Vector3(0, 1.385, 0),
    new THREE.Vector3(0.62, 1.24, 0),
    new THREE.Vector3(0.96, 0.8, 0),
    new THREE.Vector3(0.97, 0.3, 0),
  ]);
  const spineGeo = createSweptArchGeometry(
    spineCurve,
    64,
    18,
    () => 0.068,
    () => 0.018
  );
  const spineMesh = new THREE.Mesh(spineGeo, metalAccentMat);
  group.add(spineMesh);

  // Left & Right articulated hinge pivots anchored directly at the headband end collars
  const leftPivot = new THREE.Group();
  leftPivot.position.set(-collarX, collarY, 0);
  const rightPivot = new THREE.Group();
  rightPivot.position.set(collarX, collarY, 0);
  group.add(leftPivot, rightPivot);

  // Exact earcup silhouette proportions (oval along Y/Z)
  const scaleY = 1.24;
  const scaleZ = 0.96;

  // Watertight outward-facing earcup Lathe profile (y=0 inner baffle -> y=0.25 closed outer apex)
  const buildShellGeometry = (side: -1 | 1) => {
    const profile = [
      new THREE.Vector2(0.002, 0.0), // Inner baffle center (solid closed)
      new THREE.Vector2(0.42, 0.0),
      new THREE.Vector2(0.452, 0.018), // Chamfered inner rim
      new THREE.Vector2(0.464, 0.055), // Outer waist
      new THREE.Vector2(0.462, 0.115), // Upper cylindrical wall
      new THREE.Vector2(0.442, 0.165), // Smooth shoulder bend
      new THREE.Vector2(0.39, 0.205), // Curved back edge
      new THREE.Vector2(0.28, 0.236), // Sculpted dome slope
      new THREE.Vector2(0.14, 0.252),
      new THREE.Vector2(0.002, 0.256), // Closed outer dome apex
    ];
    const geo = new THREE.LatheGeometry(profile, 56);
    // side = +1 (right): rotateZ(-PI/2) maps +Y (outer dome) -> +X (outward right)
    // side = -1 (left):  rotateZ(+PI/2) maps +Y (outer dome) -> -X (outward left)
    geo.rotateZ(side === -1 ? Math.PI / 2 : -Math.PI / 2);
    // Bake oval proportion into vertices so child meshes/pins align cleanly without skew
    geo.scale(1, scaleY, scaleZ);
    geo.computeVertexNormals();
    return geo;
  };

  const buildEarcupSide = (side: -1 | 1, pivot: THREE.Group) => {
    // Machined metallic collar cap sealing the leather headband end
    const collarCap = new THREE.Mesh(
      createExtrudedRoundedBox(0.14, 0.15, 0.25, 0.045, 0.014, 3),
      shellMat
    );
    collarCap.position.set(0, 0.0, 0);
    pivot.add(collarCap);

    // Chrome adjustment sleeve bezel directly beneath collar
    const sleeve = new THREE.Mesh(
      createExtrudedRoundedBox(0.115, 0.045, 0.17, 0.025, 0.006, 2),
      chromePinMat
    );
    sleeve.position.set(0, -0.075, 0);
    pivot.add(sleeve);

    // Flat machined telescoping slider arm descending vertically with slight inward ergonomic tuck
    const stem = new THREE.Mesh(
      createExtrudedRoundedBox(0.048, 0.3, 0.105, 0.02, 0.006, 2),
      metalAccentMat
    );
    stem.position.set(side * -0.012, -0.21, 0);
    pivot.add(stem);

    // Swivel knuckle boss joining stem to C-yoke
    const knuckle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.062, 0.062, 0.095, 24).rotateZ(Math.PI / 2),
      metalAccentMat
    );
    knuckle.position.set(side * -0.015, -0.355, 0);
    pivot.add(knuckle);

    // Chrome center pivot screw cap
    const knuckleCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.032, 0.102, 20).rotateZ(Math.PI / 2),
      chromePinMat
    );
    knuckleCap.position.set(side * -0.015, -0.355, 0);
    pivot.add(knuckleCap);

    // Earcup assembly centered accurately below the yoke knuckle
    const cupHolder = new THREE.Group();
    cupHolder.position.set(side * -0.14, -0.78, 0);
    pivot.add(cupHolder);

    // Symmetrical C-shaped machined yoke embracing the earcup shell cleanly to front & rear pins!
    const yokeZ = 0.445 * scaleZ + 0.055; // Clears the shell waist cleanly
    const yokeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.11, 0.0, -yokeZ),
      new THREE.Vector3(side * 0.15, 0.25, -yokeZ * 0.92),
      new THREE.Vector3(side * 0.125, 0.425, 0),
      new THREE.Vector3(side * 0.15, 0.25, yokeZ * 0.92),
      new THREE.Vector3(side * 0.11, 0.0, yokeZ),
    ]);
    const yokeMesh = new THREE.Mesh(
      new THREE.TubeGeometry(yokeCurve, 44, 0.026, 14, false),
      metalAccentMat
    );
    yokeMesh.scale.set(1, 1, 1);
    yokeMesh.castShadow = true;
    cupHolder.add(yokeMesh);

    // Front & rear horizontal hinge pins connecting yoke ends straight into the shell waist
    const pinGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.088, 20).rotateX(Math.PI / 2);
    [-1, 1].forEach((zSign) => {
      const pin = new THREE.Mesh(pinGeo, chromePinMat);
      pin.position.set(side * 0.11, 0.0, zSign * (yokeZ - 0.026));
      cupHolder.add(pin);
    });

    // Subtle inward ergonomic cant so the cushions angle naturally toward each other (just like real headphones!)
    const cupUnit = new THREE.Group();
    cupUnit.rotation.z = side * -0.09;
    cupHolder.add(cupUnit);

    // 1. Watertight sculpted acoustic outer shell (x = 0 inner seam -> x = side * 0.256 outer dome)
    const shell = new THREE.Mesh(buildShellGeometry(side), shellMat);
    shell.castShadow = true;
    shell.receiveShadow = true;
    cupUnit.add(shell);

    // 2. Crisp chamfered anodized rim ring framing the inner cushion seam
    const seamRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.456, 0.012, 14, 56).rotateY(Math.PI / 2),
      metalAccentMat
    );
    seamRing.scale.set(1, scaleY, scaleZ);
    seamRing.position.x = side * 0.016;
    cupUnit.add(seamRing);

    // 3. Recessed outer decorative brushed accent ring on the flat shoulder of the dome
    const faceAccent = new THREE.Mesh(
      new THREE.TorusGeometry(0.365, 0.008, 12, 56).rotateY(Math.PI / 2),
      chromePinMat
    );
    faceAccent.scale.set(1, scaleY * 0.99, scaleZ * 0.99);
    faceAccent.position.x = side * 0.214;
    cupUnit.add(faceAccent);

    // 4. Plush pleated lambskin memory-foam ear cushion seated directly on the x=0 inner baffle
    const cushion = new THREE.Mesh(
      new THREE.TorusGeometry(0.33, 0.132, 32, 64).rotateY(Math.PI / 2),
      cushionMat
    );
    cushion.scale.set(1.0, scaleY, scaleZ);
    cushion.position.x = side * -0.095;
    cushion.castShadow = true;
    cushion.receiveShadow = true;
    cupUnit.add(cushion);

    // 5. Recessed inner acoustic driver backing plate + woven perforated mesh scrim
    const innerPlate = new THREE.Mesh(
      new THREE.CircleGeometry(0.34, 40).rotateY(side === -1 ? Math.PI / 2 : -Math.PI / 2),
      new THREE.MeshStandardMaterial({
        map: meshTex,
        roughness: 0.85,
        metalness: 0.15,
      })
    );
    innerPlate.scale.set(1, scaleY * 0.98, scaleZ * 0.98);
    innerPlate.position.x = side * -0.008;
    cupUnit.add(innerPlate);

    // 6. Tactile controls seated flush on the lower-rear curved waist of the shell
    const btnMat = new THREE.MeshPhysicalMaterial({
      color: '#2A2F38',
      metalness: 0.72,
      roughness: 0.28,
    });
    // ANC / Mode button (seated right along the lower-back rim)
    const ancBtn = new THREE.Mesh(
      createExtrudedRoundedBox(0.055, 0.135, 0.036, 0.016, 0.005, 2),
      btnMat
    );
    ancBtn.position.set(side * 0.095, -0.44 * scaleY * 0.82, 0.24 * scaleZ);
    ancBtn.rotation.x = 0.55;
    cupUnit.add(ancBtn);

    // Elongated tactile power / volume rocker
    const volBtn = new THREE.Mesh(
      createExtrudedRoundedBox(0.052, 0.2, 0.034, 0.015, 0.005, 2),
      btnMat
    );
    volBtn.position.set(side * 0.095, -0.24 * scaleY, 0.39 * scaleZ);
    volBtn.rotation.x = 0.92;
    cupUnit.add(volBtn);

    // Subtle chrome feedforward ANC mic port inset on the upper dome shoulder
    const micRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.02, 0.005, 10, 20).rotateY(Math.PI / 2),
      chromePinMat
    );
    micRing.position.set(side * 0.205, 0.26 * scaleY, 0.14 * scaleZ);
    micRing.rotation.z = side * -0.35;
    cupUnit.add(micRing);

    return cupHolder;
  };

  const leftCup = buildEarcupSide(-1, leftPivot);
  const rightCup = buildEarcupSide(1, rightPivot);

  // Center vertically so headphones sit gracefully balanced in both Showroom & 3D Inspector
  group.position.y = 0.05;

  return {
    group,
    setFold: (v: number) => {
      leftPivot.rotation.z = v * 0.32;
      rightPivot.rotation.z = -v * 0.32;
    },
    setEarcupSwivel: (v: number) => {
      leftCup.rotation.y = v * 0.72;
      rightCup.rotation.y = -v * 0.72;
    },
    setWaveIntensity: (_v: number, _time: number) => {},
    setFinish: (hex: string, roughness = 0.32, metalness = 0.58) => {
      shellMat.color.set(hex);
      shellMat.roughness = roughness;
      shellMat.metalness = metalness;
      metalAccentMat.color.set(hex).offsetHSL(0, 0, 0.28);
    },
  };
}

export interface SmartwatchHandle {
  group: THREE.Group;
  setStrapSeparation: (v: number) => void;
  setWatchFace: (variant: 0 | 1 | 2) => void;
  setScreenOn: (v: number) => void;
  setFinish: (hex: string, roughness?: number, metalness?: number) => void;
}

export function createSmartwatchModel(anisotropy = 4): SmartwatchHandle {
  const group = new THREE.Group();
  const leatherBump = createLeatherBumpMap(anisotropy);
  const brushed = createBrushedMetalMap(anisotropy);
  const faces = [
    createWatchFaceTexture(0, anisotropy),
    createWatchFaceTexture(1, anisotropy),
    createWatchFaceTexture(2, anisotropy),
  ];

  // Mirror-polished Grade-5 Titanium case (matches attached watch photograph!)
  const caseMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#B4B8BF'),
    metalness: 0.96,
    roughness: 0.14,
    roughnessMap: brushed,
    clearcoat: 0.55,
    clearcoatRoughness: 0.12,
  });

  // Full-grain matte stitched black Italian leather strap
  const strapMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#14161A'),
    roughness: 0.66,
    metalness: 0.05,
    bumpMap: leatherBump,
    bumpScale: 0.018,
    sheen: 0.28,
    sheenColor: new THREE.Color('#2B303A'),
  });

  const stitchMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#3A3F49'),
    roughness: 0.7,
  });

  const screenMat = new THREE.MeshStandardMaterial({
    map: faces[0],
    emissive: new THREE.Color('#FFFFFF'),
    emissiveMap: faces[0],
    emissiveIntensity: 0.92,
    roughness: 0.05,
    metalness: 0.08,
  });

  // Curved 2.5D optical sapphire dome glass cover
  const sapphireMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#FFFFFF'),
    metalness: 0.06,
    roughness: 0.02,
    transparent: true,
    opacity: 0.14,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
    depthWrite: false,
  });

  // True continuous-curvature squircle titanium watch case
  const caseGeo = createExtrudedSquircle(1.18, 1.38, 0.34, 4.1, 0.075, 7);
  const caseMesh = new THREE.Mesh(caseGeo, caseMat);
  caseMesh.castShadow = true;
  caseMesh.receiveShadow = true;
  group.add(caseMesh);

  // Ceramic rear biometric heart-rate sensor housing
  const sensorBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.4, 0.36, 0.065, 40).rotateX(Math.PI / 2),
    new THREE.MeshPhysicalMaterial({
      color: '#08090C',
      roughness: 0.12,
      metalness: 0.25,
      clearcoat: 1,
    })
  );
  sensorBase.position.z = -0.185;
  group.add(sensorBase);

  // 4 optical biometric LED windows inside rear ceramic dome
  const ledGeo = new THREE.CircleGeometry(0.055, 16).rotateY(Math.PI);
  const ledMat = new THREE.MeshStandardMaterial({
    color: '#122923',
    emissive: '#10B981',
    emissiveIntensity: 0.2,
    roughness: 0.15,
  });
  [
    [-0.12, 0.12],
    [0.12, 0.12],
    [-0.12, -0.12],
    [0.12, -0.12],
  ].forEach(([x, y]) => {
    const l = new THREE.Mesh(ledGeo, ledMat);
    l.position.set(x, y, -0.22);
    group.add(l);
  });

  // Glossy black display bezel skirt
  const bezel = new THREE.Mesh(
    createExtrudedSquircle(1.04, 1.24, 0.044, 4.2, 0.018, 5),
    new THREE.MeshPhysicalMaterial({ color: '#030406', roughness: 0.08, clearcoat: 1 })
  );
  bezel.position.z = 0.165;
  group.add(bezel);

  // Sharp 1024px squircle OLED watch dial plane
  const faceGeo = new THREE.PlaneGeometry(0.92, 1.1);
  const faceMesh = new THREE.Mesh(faceGeo, screenMat);
  faceMesh.position.z = 0.19;
  group.add(faceMesh);

  // Curved domed sapphire crystal
  const crystal = new THREE.Mesh(
    createExtrudedSquircle(1.02, 1.22, 0.03, 4.2, 0.018, 5),
    sapphireMat
  );
  crystal.position.z = 0.201;
  crystal.renderOrder = 2;
  group.add(crystal);

  // Precision-knurled Digital Crown with 22 radial machined flutes
  const crownGroup = new THREE.Group();
  crownGroup.position.set(0.625, 0.27, 0.02);
  const crownCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.116, 0.116, 0.115, 32).rotateZ(Math.PI / 2),
    caseMat
  );
  crownGroup.add(crownCore);
  const fluteGeo = new THREE.BoxGeometry(0.095, 0.013, 0.014);
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2;
    const flute = new THREE.Mesh(fluteGeo, caseMat);
    flute.position.set(0, Math.cos(a) * 0.118, Math.sin(a) * 0.118);
    flute.rotation.x = -a;
    crownGroup.add(flute);
  }
  const crownCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.078, 0.078, 0.012, 24).rotateZ(Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: '#0E1014', roughness: 0.25, metalness: 0.6 })
  );
  crownCap.position.x = 0.06;
  crownGroup.add(crownCap);
  group.add(crownGroup);

  // Flush chamfered titanium side button
  const sideBtn = new THREE.Mesh(
    createExtrudedRoundedBox(0.055, 0.31, 0.088, 0.025, 0.012, 3),
    caseMat
  );
  sideBtn.position.set(0.585, -0.22, 0.01);
  group.add(sideBtn);

  // Dual machined speaker vent slits on left flank
  const ventGeo = new THREE.BoxGeometry(0.015, 0.14, 0.028);
  const ventMat = new THREE.MeshStandardMaterial({ color: '#050608', roughness: 0.8 });
  [-0.08, 0.08].forEach((y) => {
    const v = new THREE.Mesh(ventGeo, ventMat);
    v.position.set(-0.59, y, 0.01);
    group.add(v);
  });

  // --- Sculpted Contoured Stitched Leather Strap Assembly (separable!) ---
  const upperStrapGroup = new THREE.Group();
  const lowerStrapGroup = new THREE.Group();

  const upperCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.68, -0.02),
    new THREE.Vector3(0, 0.99, -0.28),
    new THREE.Vector3(0, 0.89, -0.96),
    new THREE.Vector3(0, 0.34, -1.32),
  ]);
  const lowerCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.68, -0.02),
    new THREE.Vector3(0, -0.99, -0.28),
    new THREE.Vector3(0, -0.89, -0.96),
    new THREE.Vector3(0, -0.34, -1.32),
  ]);

  const buildStitchedStrap = (curve: THREE.CatmullRomCurve3, targetGroup: THREE.Group, isUpper: boolean) => {
    const geo = new THREE.TubeGeometry(curve, 36, 0.072, 16, false);
    const mesh = new THREE.Mesh(geo, strapMat);
    mesh.scale.set(3.85, 0.98, 1);
    mesh.castShadow = true;
    targetGroup.add(mesh);

    // Edge contrast stitching dashes following both strap borders!
    const stitchCount = 12;
    const stitchGeo = new THREE.BoxGeometry(0.012, 0.028, 0.045);
    for (let i = 1; i < stitchCount; i++) {
      const t = i / stitchCount;
      const pt = curve.getPoint(t);
      const tan = curve.getTangent(t);
      [-0.22, 0.22].forEach((ox) => {
        const dash = new THREE.Mesh(stitchGeo, stitchMat);
        dash.position.set(ox, pt.y * 0.99, pt.z - 0.025);
        dash.lookAt(ox, pt.y + tan.y, pt.z + tan.z);
        targetGroup.add(dash);
      });
    }

    // Punched adjustment holes on the lower leather strap tail
    if (!isUpper) {
      const holeGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.14, 14).rotateX(Math.PI / 2);
      const holeMat = new THREE.MeshStandardMaterial({ color: '#050608', roughness: 0.9 });
      [0.48, 0.58, 0.68, 0.78].forEach((t) => {
        const pt = curve.getPoint(t);
        const hole = new THREE.Mesh(holeGeo, holeMat);
        hole.position.set(0, pt.y * 0.98, pt.z);
        hole.lookAt(0, pt.y + curve.getTangent(t).y, pt.z + curve.getTangent(t).z);
        targetGroup.add(hole);
      });
    }
  };

  buildStitchedStrap(upperCurve, upperStrapGroup, true);
  buildStitchedStrap(lowerCurve, lowerStrapGroup, false);

  // Twin leather keeper loops hugging the upper strap
  [0.62, 0.78].forEach((t) => {
    const pt = upperCurve.getPoint(t);
    const loop = new THREE.Mesh(
      createExtrudedRoundedBox(0.62, 0.11, 0.22, 0.03, 0.008, 2),
      strapMat
    );
    loop.position.set(0, pt.y * 0.98, pt.z);
    loop.rotation.x = Math.PI * 0.34;
    upperStrapGroup.add(loop);
  });

  // Sculpted brushed titanium quick-release lug bridges
  const makeLug = (y: number) => {
    const lugBridge = new THREE.Mesh(
      createExtrudedRoundedBox(0.76, 0.15, 0.125, 0.035, 0.014, 3),
      caseMat
    );
    lugBridge.position.set(0, y, -0.02);
    return lugBridge;
  };
  upperStrapGroup.add(makeLug(0.72));
  lowerStrapGroup.add(makeLug(-0.72));

  // Brushed stainless tang buckle + hinged pin
  const buckleGroup = new THREE.Group();
  buckleGroup.position.set(0, -0.28, -1.34);
  buckleGroup.rotation.x = Math.PI / 3;
  const buckleFrame = new THREE.Mesh(
    new THREE.TorusGeometry(0.19, 0.03, 14, 32),
    caseMat
  );
  buckleFrame.scale.set(1.85, 0.56, 0.72);
  buckleGroup.add(buckleFrame);
  const tangPin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.014, 0.22, 12),
    caseMat
  );
  tangPin.position.set(0, 0.01, 0.04);
  buckleGroup.add(tangPin);
  lowerStrapGroup.add(buckleGroup);

  group.add(upperStrapGroup, lowerStrapGroup);

  return {
    group,
    setStrapSeparation: (v: number) => {
      upperStrapGroup.position.y = v * 0.42;
      lowerStrapGroup.position.y = -v * 0.42;
    },
    setWatchFace: (variant: 0 | 1 | 2) => {
      const tex = faces[variant] || faces[0];
      screenMat.map = tex;
      screenMat.emissiveMap = tex;
      screenMat.needsUpdate = true;
    },
    setScreenOn: (v: number) => {
      screenMat.emissiveIntensity = Math.max(0.04, v);
    },
    setFinish: (hex: string, roughness = 0.14, metalness = 0.96) => {
      caseMat.color.set(hex);
      caseMat.roughness = roughness;
      caseMat.metalness = metalness;
    },
  };
}

/**
 * Individual accessory procedural builders (used both in Scroll Scene 05 cluster and PDP 3D viewer)
 */
function createPowerBankReadoutTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 80;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#050608';
  ctx.fillRect(0, 0, w, h);

  // Subtle horizontal glass scanline sheen
  const sheen = ctx.createLinearGradient(0, 0, w, h);
  sheen.addColorStop(0, 'rgba(255,255,255,0.06)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, w, h);

  // Crisp battery indicator bar
  const barX = 18;
  const barY = 26;
  const barW = 104;
  const barH = 26;
  ctx.strokeStyle = 'rgba(210, 220, 236, 0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(barX, barY, barW, barH, 5);
  ctx.stroke();

  const fillGrad = ctx.createLinearGradient(barX, 0, barX + barW * 0.78, 0);
  fillGrad.addColorStop(0, '#93C5FD');
  fillGrad.addColorStop(1, '#E2E8F0');
  ctx.fillStyle = fillGrad;
  ctx.beginPath();
  ctx.roundRect(barX + 4, barY + 4, (barW - 8) * 0.78, barH - 8, 3);
  ctx.fill();

  ctx.fillStyle = 'rgba(210, 220, 236, 0.45)';
  ctx.fillRect(barX + barW + 2, barY + 8, 4, 10);

  // Percentage + wattage label
  ctx.fillStyle = '#F4F5F7';
  ctx.font = '600 28px monospace';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText('78%', w - 18, 34);

  ctx.fillStyle = 'rgba(180, 192, 212, 0.7)';
  ctx.font = '500 11px monospace';
  ctx.fillText('65W PD', w - 18, 59);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createKeyboardModel(): THREE.Group {
  const g = new THREE.Group();
  const brushed = createBrushedMetalMap(4);
  const frosted = createFrostedGlassMap(4);

  const chassisMat = new THREE.MeshPhysicalMaterial({
    color: '#343942',
    metalness: 0.92,
    roughness: 0.25,
    bumpMap: brushed,
    bumpScale: 0.004,
    clearcoat: 0.28,
    clearcoatRoughness: 0.22,
  });
  const trimMat = new THREE.MeshPhysicalMaterial({
    color: '#B8BFC9',
    metalness: 0.96,
    roughness: 0.16,
  });
  const darkRecessMat = new THREE.MeshStandardMaterial({
    color: '#0D0F13',
    roughness: 0.65,
    metalness: 0.3,
  });
  const keycapMat = new THREE.MeshStandardMaterial({
    color: '#1A1D22',
    roughness: 0.56,
    metalness: 0.12,
    bumpMap: frosted,
    bumpScale: 0.0025,
  });
  const footMat = new THREE.MeshStandardMaterial({ color: '#0A0B0D', roughness: 0.9 });

  // Slightly angled ergonomic CNC unibody base
  const chassisGroup = new THREE.Group();
  chassisGroup.rotation.x = 0.065;

  const baseGeo = createExtrudedRoundedBox(2.62, 0.98, 0.12, 0.065, 0.018, 4);
  baseGeo.rotateX(Math.PI / 2);
  const baseMesh = new THREE.Mesh(baseGeo, chassisMat);
  baseMesh.castShadow = true;
  chassisGroup.add(baseMesh);

  // Machined rear wedge riser bar underneath for typing rake
  const riserGeo = createExtrudedRoundedBox(2.5, 0.22, 0.09, 0.04, 0.012, 3);
  riserGeo.rotateX(Math.PI / 2);
  const riser = new THREE.Mesh(riserGeo, chassisMat);
  riser.position.set(0, -0.065, -0.34);
  chassisGroup.add(riser);

  // 4 soft silicone underside pads
  [
    [-1.08, -0.085, -0.34],
    [1.08, -0.085, -0.34],
    [-1.08, -0.062, 0.34],
    [1.08, -0.062, 0.34],
  ].forEach(([x, y, z]) => {
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.014, 16), footMat);
    pad.position.set(x, y, z);
    chassisGroup.add(pad);
  });

  // Recessed dark switch well plate
  const wellGeo = createExtrudedRoundedBox(2.44, 0.84, 0.02, 0.032, 0.005, 2);
  wellGeo.rotateX(Math.PI / 2);
  const well = new THREE.Mesh(wellGeo, darkRecessMat);
  well.position.set(0, 0.056, 0.01);
  chassisGroup.add(well);

  // Subtle top-right machined chamfer bezel accent
  const topTrim = new THREE.Mesh(new THREE.BoxGeometry(2.46, 0.008, 0.008), trimMat);
  topTrim.position.set(0, 0.062, -0.415);
  chassisGroup.add(topTrim);

  // Real physical 3D keycap array (single InstancedMesh = 1 draw call!)
  const rows = [
    14, // F-row
    14, // numbers
    14, // QWERTY
    13, // ASDF
    12, // ZXCV
    9, // bottom modifiers + spacebar
  ];
  const totalCaps = 66;
  const capGeo = createExtrudedRoundedBox(0.145, 0.118, 0.036, 0.016, 0.006, 2);
  capGeo.rotateX(Math.PI / 2);
  const caps = new THREE.InstancedMesh(capGeo, keycapMat, totalCaps);
  const dummy = new THREE.Object3D();
  const deckW = 2.34;
  const deckH = 0.77;
  const rowStep = deckH / rows.length;
  let idx = 0;

  rows.forEach((count, rIdx) => {
    const z = -deckH / 2 + rowStep * (rIdx + 0.5) + 0.01;
    const isFunc = rIdx === 0;
    const isBottom = rIdx === 5;
    if (isBottom) {
      // Bottom row with wide sculpted spacebar
      const specs: [number, number][] = [
        [-1.08, 0.92],
        [-0.9, 0.92],
        [-0.72, 1.05],
        [-0.48, 1.2],
        [0.04, 4.35],
        [0.54, 1.15],
        [0.74, 1.0],
        [0.92, 0.9],
        [1.08, 0.9],
      ];
      specs.forEach(([x, sx]) => {
        if (idx >= totalCaps) return;
        dummy.position.set(x, 0.078, z);
        dummy.scale.set(sx, 1, 0.94);
        dummy.updateMatrix();
        caps.setMatrixAt(idx++, dummy.matrix);
      });
    } else {
      const colStep = deckW / count;
      for (let c = 0; c < count && idx < totalCaps; c++) {
        // Leave top-right slot open for CNC rotary encoder knob
        if (isFunc && c === count - 1) continue;
        const x = -deckW / 2 + colStep * (c + 0.5);
        dummy.position.set(x, isFunc ? 0.072 : 0.078, z);
        dummy.scale.set((colStep / 0.165) * 0.92, isFunc ? 0.82 : 1, isFunc ? 0.72 : 0.92);
        dummy.updateMatrix();
        caps.setMatrixAt(idx++, dummy.matrix);
      }
    }
  });
  caps.count = idx;
  caps.instanceMatrix.needsUpdate = true;
  chassisGroup.add(caps);

  // Crisp transparent backlit keycap legend overlay (preserves 3D gaps between physical keycaps)
  const lw = 1024;
  const lh = 384;
  const lCanvas = document.createElement('canvas');
  lCanvas.width = lw;
  lCanvas.height = lh;
  const lCtx = lCanvas.getContext('2d')!;
  lCtx.clearRect(0, 0, lw, lh);
  const keyRows: string[][] = [
    ['esc', 'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12', ''],
    ['~', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '=', 'del'],
    ['tab', 'Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', '[', ']', '\\'],
    ['caps', 'A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', ';', "'", 'ret'],
    ['shift', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '/', 'shf'],
    ['fn', 'ctrl', 'opt', 'cmd', '', 'cmd', 'opt', '←', '↕', '→'],
  ];
  lCtx.fillStyle = 'rgba(235, 242, 252, 0.88)';
  lCtx.textAlign = 'center';
  lCtx.textBaseline = 'middle';
  const lRowH = lh / keyRows.length;
  keyRows.forEach((row, rIdx) => {
    const cy = lRowH * (rIdx + 0.5);
    if (rIdx === 5) {
      const bottomLabels: [number, string][] = [
        [-1.08, 'fn'],
        [-0.9, 'ctl'],
        [-0.72, 'opt'],
        [-0.48, 'cmd'],
        [0.54, 'cmd'],
        [0.74, '←'],
        [0.92, '↕'],
        [1.08, '→'],
      ];
      lCtx.font = '500 13px sans-serif';
      bottomLabels.forEach(([kx, txt]) => {
        const px = ((kx + deckW / 2) / deckW) * lw;
        lCtx.fillText(txt, px, cy);
      });
    } else {
      const colW = lw / row.length;
      row.forEach((lbl, cIdx) => {
        if (!lbl) return;
        lCtx.font = lbl.length > 1 ? '500 12px sans-serif' : '500 18px sans-serif';
        lCtx.fillText(lbl, colW * (cIdx + 0.5), cy);
      });
    }
  });
  const legendTex = new THREE.CanvasTexture(lCanvas);
  legendTex.colorSpace = THREE.SRGBColorSpace;
  legendTex.anisotropy = 4;

  const legendPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(deckW, deckH),
    new THREE.MeshBasicMaterial({
      map: legendTex,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    })
  );
  legendPlane.rotation.x = -Math.PI / 2;
  legendPlane.position.set(0, 0.097, 0.01);
  chassisGroup.add(legendPlane);

  // CNC knurled titanium rotary media knob at top-right corner
  const knobGroup = new THREE.Group();
  knobGroup.position.set(1.08, 0.095, -0.31);
  const knobBody = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.058, 0.058, 28), trimMat);
  knobGroup.add(knobBody);
  const knobTop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.044, 0.044, 0.008, 24),
    chassisMat
  );
  knobTop.position.y = 0.03;
  knobGroup.add(knobTop);
  const knobDot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.006, 0.006, 0.008, 12),
    new THREE.MeshBasicMaterial({ color: '#E2E8F0' })
  );
  knobDot.position.set(0, 0.033, -0.025);
  knobGroup.add(knobDot);
  chassisGroup.add(knobGroup);

  // Rear USB-C charging port + wireless toggle switch
  const usbPort = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.026, 0.02), darkRecessMat);
  usbPort.position.set(-0.68, -0.015, -0.49);
  chassisGroup.add(usbPort);
  const toggleSwitch = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.022, 0.02), trimMat);
  toggleSwitch.position.set(-0.48, -0.015, -0.49);
  chassisGroup.add(toggleSwitch);

  // Hairline status LED indicator at front top-left
  const led = new THREE.Mesh(
    new THREE.BoxGeometry(0.055, 0.006, 0.008),
    new THREE.MeshBasicMaterial({ color: '#CBD5E1' })
  );
  led.position.set(-1.12, 0.062, -0.415);
  chassisGroup.add(led);

  g.add(chassisGroup);
  return g;
}

export function createMouseModel(): THREE.Group {
  const g = new THREE.Group();
  const frosted = createFrostedGlassMap(4);
  const brushed = createBrushedMetalMap(4);

  const shellMat = new THREE.MeshPhysicalMaterial({
    color: '#191C21',
    roughness: 0.36,
    metalness: 0.24,
    bumpMap: frosted,
    bumpScale: 0.002,
    clearcoat: 0.34,
    clearcoatRoughness: 0.24,
  });
  const metalMat = new THREE.MeshPhysicalMaterial({
    color: '#C2C8D1',
    metalness: 0.96,
    roughness: 0.17,
    bumpMap: brushed,
    bumpScale: 0.0025,
  });
  const darkMetalMat = new THREE.MeshPhysicalMaterial({
    color: '#2A2F38',
    metalness: 0.9,
    roughness: 0.26,
  });
  const ptfeMat = new THREE.MeshStandardMaterial({
    color: '#101216',
    roughness: 0.22,
    metalness: 0.1,
  });
  const seamMat = new THREE.MeshStandardMaterial({ color: '#050608', roughness: 0.85 });

  // Custom sculpted wireless ergonomic shell (flattened base, high palm arch, tapered nose)
  const shellGeo = new THREE.SphereGeometry(0.42, 48, 32);
  const pos = shellGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Normalize coordinates roughly to [-1..1]
    const nz = z / 0.42;
    const ny = y / 0.42;

    // Smooth taper toward front nose (-z) and fuller palm rear (+z)
    const widthProfile = 0.78 + 0.1 * Math.sin((nz + 0.35) * 1.45) - 0.12 * Math.max(0, -nz);
    x *= widthProfile;

    // Stretch lengthwise
    z *= 1.38;

    if (y < 0) {
      // Crisp flat ergonomic underside
      y *= 0.14;
    } else {
      // Asymmetric arched profile: sleek lower front fingers, fuller palm crest toward rear
      const archBias = 0.85 + 0.28 * Math.exp(-Math.pow(nz - 0.28, 2) * 2.8);
      const noseSlope = 1 - 0.34 * Math.pow(Math.max(0, -nz), 1.4);
      y *= 0.56 * archBias * noseSlope;
      // Subtle center comfort trough near front buttons
      if (nz < -0.15) {
        y -= 0.008 * Math.exp(-Math.pow(x / 0.12, 2)) * ny;
      }
    }

    pos.setXYZ(i, x, y, z);
  }
  shellGeo.computeVertexNormals();

  const body = new THREE.Mesh(shellGeo, shellMat);
  body.castShadow = true;
  g.add(body);

  // Machined brushed aluminum perimeter base skirt hugging the underside seam
  const skirtShape = new THREE.Shape();
  skirtShape.absellipse(0, 0.02, 0.325, 0.555, 0, Math.PI * 2, false, 0);
  const skirtGeo = new THREE.ExtrudeGeometry(skirtShape, {
    depth: 0.032,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 3,
    curveSegments: 40,
  });
  skirtGeo.rotateX(Math.PI / 2);
  const skirt = new THREE.Mesh(skirtGeo, darkMetalMat);
  skirt.position.set(0, -0.022, 0);
  g.add(skirt);

  // Split left/right click separation seam running smoothly along top front
  const seamCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.095, -0.56),
    new THREE.Vector3(0, 0.165, -0.44),
    new THREE.Vector3(0, 0.205, -0.24),
    new THREE.Vector3(0, 0.222, -0.05),
  ]);
  const seamTube = new THREE.Mesh(new THREE.TubeGeometry(seamCurve, 20, 0.0055, 8, false), seamMat);
  g.add(seamTube);

  // Transverse button bridge seam behind scroll wheel
  const bridge = new THREE.Mesh(
    new THREE.TorusGeometry(0.31, 0.004, 8, 36, Math.PI * 0.68),
    seamMat
  );
  bridge.rotation.set(Math.PI * 0.5 + 0.14, 0, Math.PI * 0.16);
  bridge.scale.set(1, 0.36, 1);
  bridge.position.set(0, 0.215, -0.06);
  g.add(bridge);

  // Recessed dark cradle slot for scroll wheel
  const cradle = new THREE.Mesh(
    createExtrudedRoundedBox(0.092, 0.21, 0.04, 0.038, 0.008, 2).rotateX(Math.PI / 2),
    seamMat
  );
  cradle.position.set(0, 0.192, -0.27);
  cradle.rotation.x = 0.22;
  g.add(cradle);

  // Precision knurled machined titanium scroll wheel
  const wheelGroup = new THREE.Group();
  wheelGroup.position.set(0, 0.198, -0.27);
  wheelGroup.rotation.x = 0.22;
  const wheelCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.062, 0.062, 0.056, 28).rotateZ(Math.PI / 2),
    metalMat
  );
  wheelGroup.add(wheelCore);
  // Tactile knurl ridges around the titanium wheel perimeter
  const ridgeGeo = new THREE.BoxGeometry(0.058, 0.008, 0.008);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const ridge = new THREE.Mesh(ridgeGeo, darkMetalMat);
    ridge.position.set(0, Math.cos(a) * 0.062, Math.sin(a) * 0.062);
    ridge.rotation.x = -a;
    wheelGroup.add(ridge);
  }
  // Rubberized center traction band
  const band = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0635, 0.0635, 0.018, 24).rotateZ(Math.PI / 2),
    seamMat
  );
  wheelGroup.add(band);
  g.add(wheelGroup);

  // Minimal DPI / battery indicator micro-LED behind the wheel
  const dpiLed = new THREE.Mesh(
    new THREE.BoxGeometry(0.012, 0.008, 0.036),
    new THREE.MeshBasicMaterial({ color: '#C8DCFF' })
  );
  dpiLed.position.set(0, 0.224, -0.09);
  g.add(dpiLed);

  // Dual ergonomic side thumb buttons flush on left flank
  [-0.08, 0.09].forEach((zOff, i) => {
    const btnGeo = createExtrudedRoundedBox(0.024, 0.032, 0.135, 0.01, 0.005, 2);
    const btn = new THREE.Mesh(btnGeo, metalMat);
    btn.position.set(-0.312 + i * 0.004, 0.055, zOff);
    btn.rotation.y = 0.08;
    btn.rotation.z = 0.24;
    g.add(btn);
  });

  // Underside precision optical sensor + PTFE glide skates (100% wireless — no wire!)
  const sensorRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.055, 0.008, 8, 28).rotateX(Math.PI / 2),
    metalMat
  );
  sensorRing.position.set(0, -0.064, 0.02);
  g.add(sensorRing);
  const sensorGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.045, 0.006, 20),
    new THREE.MeshPhysicalMaterial({ color: '#06080D', roughness: 0.05, metalness: 0.1, clearcoat: 1 })
  );
  sensorGlass.position.set(0, -0.064, 0.02);
  g.add(sensorGlass);

  // Front & rear PTFE glide pads
  const frontSkate = new THREE.Mesh(
    createExtrudedRoundedBox(0.32, 0.075, 0.008, 0.035, 0.002, 2).rotateX(Math.PI / 2),
    ptfeMat
  );
  frontSkate.position.set(0, -0.064, -0.34);
  g.add(frontSkate);
  const rearSkate = new THREE.Mesh(
    createExtrudedRoundedBox(0.34, 0.08, 0.008, 0.038, 0.002, 2).rotateX(Math.PI / 2),
    ptfeMat
  );
  rearSkate.position.set(0, -0.064, 0.36);
  g.add(rearSkate);

  // Subtle recessed wireless USB-C fast-charge slot on front nose (no cable attached)
  const chargeSlot = new THREE.Mesh(
    createExtrudedRoundedBox(0.085, 0.024, 0.02, 0.01, 0.003, 2),
    seamMat
  );
  chargeSlot.position.set(0, -0.015, -0.545);
  g.add(chargeSlot);

  return g;
}

export function createChargerDockModel(): THREE.Group {
  const g = new THREE.Group();
  const brushed = createBrushedMetalMap(4);
  const leatherBump = createLeatherBumpMap(4);

  const billetMat = new THREE.MeshPhysicalMaterial({
    color: '#2B303A',
    metalness: 0.94,
    roughness: 0.23,
    bumpMap: brushed,
    bumpScale: 0.003,
    clearcoat: 0.25,
    clearcoatRoughness: 0.18,
  });
  const titaniumTrimMat = new THREE.MeshPhysicalMaterial({
    color: '#BAC2CE',
    metalness: 0.97,
    roughness: 0.15,
  });
  const leatherPadMat = new THREE.MeshPhysicalMaterial({
    color: '#121418',
    roughness: 0.78,
    metalness: 0.04,
    bumpMap: leatherBump,
    bumpScale: 0.006,
  });
  const darkRecessMat = new THREE.MeshStandardMaterial({ color: '#07080A', roughness: 0.7 });

  // Stepped CNC billet weighted circular base via LatheGeometry
  const baseProfile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.56, 0),
    new THREE.Vector2(0.58, 0.018),
    new THREE.Vector2(0.575, 0.1),
    new THREE.Vector2(0.545, 0.128),
    new THREE.Vector2(0.49, 0.128),
    new THREE.Vector2(0.48, 0.118),
    new THREE.Vector2(0, 0.118),
  ];
  const baseGeo = new THREE.LatheGeometry(baseProfile, 48);
  const base = new THREE.Mesh(baseGeo, billetMat);
  base.position.y = -0.06;
  base.castShadow = true;
  g.add(base);

  // Subtle recessed leather/silicone inlay pad on base deck (wireless earbuds pad)
  const deckPad = new THREE.Mesh(new THREE.CylinderGeometry(0.478, 0.478, 0.014, 40), leatherPadMat);
  deckPad.position.y = 0.064;
  g.add(deckPad);

  // Precision brushed titanium chamfer ring framing the deck pad
  const deckRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.485, 0.006, 10, 56).rotateX(Math.PI / 2),
    titaniumTrimMat
  );
  deckRim.position.y = 0.069;
  g.add(deckRim);

  // Secondary subtle debossed earbud wireless coil ring on front deck
  const coilHint = new THREE.Mesh(
    new THREE.TorusGeometry(0.14, 0.004, 8, 36).rotateX(Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: '#262A32', metalness: 0.65, roughness: 0.42 })
  );
  coilHint.position.set(0, 0.072, 0.18);
  g.add(coilHint);

  // Swept architectural CNC cantilever arm rising cleanly from rear base
  const armShape = new THREE.Shape();
  armShape.moveTo(-0.04, 0);
  armShape.lineTo(0.055, 0);
  armShape.quadraticCurveTo(0.065, 0.45, -0.015, 0.84);
  armShape.lineTo(-0.095, 0.86);
  armShape.quadraticCurveTo(-0.025, 0.45, -0.04, 0);
  const armGeo = new THREE.ExtrudeGeometry(armShape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.014,
    bevelSegments: 3,
    curveSegments: 24,
  });
  armGeo.center();
  const arm = new THREE.Mesh(armGeo, billetMat);
  arm.position.set(0, 0.46, -0.2);
  arm.rotation.y = Math.PI / 2;
  arm.castShadow = true;
  g.add(arm);

  // Tilted MagSafe-compatible floating charging puck assembly
  const puckGroup = new THREE.Group();
  puckGroup.position.set(0, 0.86, 0.02);
  puckGroup.rotation.x = Math.PI / 2 - 0.36;

  // Machined outer titanium housing collar
  const puckBody = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.36, 0.072, 44), billetMat);
  puckBody.castShadow = true;
  puckGroup.add(puckBody);

  const puckBevel = new THREE.Mesh(
    new THREE.TorusGeometry(0.365, 0.011, 10, 56).rotateX(Math.PI / 2),
    titaniumTrimMat
  );
  puckBevel.position.y = 0.032;
  puckGroup.add(puckBevel);

  // Matte soft-touch vegan leather contact face
  const puckFace = new THREE.Mesh(
    new THREE.CylinderGeometry(0.352, 0.352, 0.012, 44),
    leatherPadMat
  );
  puckFace.position.y = 0.035;
  puckGroup.add(puckFace);

  // Rear machined pivot knuckle bridging stem into puck
  const knuckle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085, 0.085, 0.08, 24),
    titaniumTrimMat
  );
  knuckle.position.y = -0.05;
  puckGroup.add(knuckle);

  g.add(puckGroup);

  // Delicate hairline warm-white power status LED on front base bevel
  const led = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.009, 0.012),
    new THREE.MeshBasicMaterial({ color: '#E2E8F0' })
  );
  led.position.set(0, -0.012, 0.576);
  g.add(led);

  // Recessed rear USB-C input port (unplugged / clean)
  const port = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.032, 0.025), darkRecessMat);
  port.position.set(0, -0.015, -0.575);
  g.add(port);

  return g;
}

export function createPowerBankModel(): THREE.Group {
  const g = new THREE.Group();
  const brushed = createBrushedMetalMap(4);
  const frosted = createFrostedGlassMap(4);
  const readoutTex = createPowerBankReadoutTexture();

  const shellMat = new THREE.MeshPhysicalMaterial({
    color: '#2F343D',
    metalness: 0.93,
    roughness: 0.24,
    bumpMap: brushed,
    bumpScale: 0.0035,
    clearcoat: 0.24,
    clearcoatRoughness: 0.2,
  });
  const rimMat = new THREE.MeshPhysicalMaterial({
    color: '#C2C8D2',
    metalness: 0.96,
    roughness: 0.16,
  });
  const gripMat = new THREE.MeshStandardMaterial({
    color: '#16181D',
    roughness: 0.72,
    metalness: 0.08,
    bumpMap: frosted,
    bumpScale: 0.0035,
  });
  const darkRecessMat = new THREE.MeshStandardMaterial({ color: '#060709', roughness: 0.6 });

  // Precision extruded anodized aluminum body
  const body = new THREE.Mesh(
    createExtrudedRoundedBox(0.86, 1.5, 0.175, 0.1, 0.024, 5),
    shellMat
  );
  body.castShadow = true;
  g.add(body);

  // Matte soft-touch magnetic grip pad inlaid on rear surface
  const rearPad = new THREE.Mesh(
    createExtrudedRoundedBox(0.76, 1.38, 0.012, 0.075, 0.004, 2),
    gripMat
  );
  rearPad.position.set(0, 0, -0.088);
  g.add(rearPad);

  // Front smoked sapphire glass telemetry strip with crisp OLED percentage readout
  const bezel = new THREE.Mesh(
    createExtrudedRoundedBox(0.68, 0.24, 0.014, 0.036, 0.004, 2),
    rimMat
  );
  bezel.position.set(0, 0.44, 0.084);
  g.add(bezel);

  const displayGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(0.635, 0.195),
    new THREE.MeshPhysicalMaterial({
      map: readoutTex,
      emissive: '#FFFFFF',
      emissiveMap: readoutTex,
      emissiveIntensity: 0.75,
      roughness: 0.06,
      metalness: 0.05,
      clearcoat: 1,
      clearcoatRoughness: 0.04,
    })
  );
  displayGlass.position.set(0, 0.44, 0.0925);
  g.add(displayGlass);

  // Subtle laser-etched brand hairline beneath display
  const accentBar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.006, 0.004), rimMat);
  accentBar.position.set(0, -0.52, 0.088);
  g.add(accentBar);

  // Tactile knurled aluminum wake/power button on right chamfered rail
  const pwrBtn = new THREE.Mesh(
    createExtrudedRoundedBox(0.022, 0.15, 0.055, 0.01, 0.004, 2),
    rimMat
  );
  pwrBtn.position.set(0.436, 0.28, 0);
  g.add(pwrBtn);

  // Dual recessed USB-C PD ports along bottom face (with subtle metallic inner tongue)
  [-0.17, 0.13].forEach((x) => {
    const portOuter = new THREE.Mesh(
      createExtrudedRoundedBox(0.145, 0.026, 0.048, 0.018, 0.003, 2),
      rimMat
    );
    portOuter.position.set(x, -0.748, 0);
    g.add(portOuter);

    const portHole = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.028, 0.036), darkRecessMat);
    portHole.position.set(x, -0.75, 0);
    g.add(portHole);
  });

  return g;
}

function createLeatherSleeveModel(): THREE.Group {
  const g = new THREE.Group();
  const leatherBump = createLeatherBumpMap(4);
  const leatherMat = new THREE.MeshPhysicalMaterial({
    color: '#1B1D22',
    roughness: 0.72,
    metalness: 0.05,
    bumpMap: leatherBump,
    bumpScale: 0.007,
    clearcoat: 0.08,
    clearcoatRoughness: 0.65,
  });
  const liningMat = new THREE.MeshStandardMaterial({
    color: '#2A2D34',
    roughness: 0.94,
    metalness: 0.02,
  });
  const claspMat = new THREE.MeshPhysicalMaterial({
    color: '#AEB6C2',
    metalness: 0.94,
    roughness: 0.22,
  });

  // Main pillowed full-grain leather folio body
  const body = new THREE.Mesh(
    createExtrudedRoundedBox(1.86, 1.32, 0.1, 0.08, 0.022, 4),
    leatherMat
  );
  body.castShadow = true;
  g.add(body);

  // Subtle dark microfiber interior lip visible along the top opening
  const lining = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.035, 0.068), liningMat);
  lining.position.set(0, 0.652, 0);
  g.add(lining);

  // Folded envelope front flap with angled soft edges
  const flapShape = new THREE.Shape();
  flapShape.moveTo(-0.88, 0.12);
  flapShape.lineTo(0.88, 0.12);
  flapShape.lineTo(0.76, -0.34);
  flapShape.quadraticCurveTo(0, -0.46, -0.76, -0.34);
  flapShape.closePath();

  const flapGeo = new THREE.ExtrudeGeometry(flapShape, {
    depth: 0.026,
    bevelEnabled: true,
    bevelThickness: 0.009,
    bevelSize: 0.009,
    bevelSegments: 3,
    curveSegments: 20,
  });
  const flap = new THREE.Mesh(flapGeo, leatherMat);
  flap.position.set(0, 0.51, 0.044);
  g.add(flap);

  // Subtle brushed titanium concealed clasp tab at flap tip
  const clasp = new THREE.Mesh(
    createExtrudedRoundedBox(0.28, 0.032, 0.016, 0.012, 0.003, 2),
    claspMat
  );
  clasp.position.set(0, 0.14, 0.082);
  g.add(clasp);

  return g;
}

export function createAccessoriesCluster(): {
  group: THREE.Group;
  items: THREE.Group[];
} {
  const group = new THREE.Group();

  const keyboard = createKeyboardModel();
  keyboard.scale.setScalar(0.92);
  keyboard.position.set(-1.18, -0.38, 0.45);
  keyboard.rotation.set(0.38, 0.34, -0.06);

  const mouse = createMouseModel();
  mouse.scale.setScalar(0.98);
  mouse.position.set(0.92, -0.42, 0.78);
  mouse.rotation.set(0.16, -0.52, 0.04);

  const charger = createChargerDockModel();
  charger.scale.setScalar(0.98);
  charger.position.set(1.52, 0.18, -0.25);
  charger.rotation.set(0.1, -0.48, 0);

  const powerbank = createPowerBankModel();
  powerbank.scale.setScalar(0.86);
  powerbank.position.set(-0.22, 0.82, -0.42);
  powerbank.rotation.set(-0.18, 0.42, 0.24);

  const sleeveGroup = createLeatherSleeveModel();
  sleeveGroup.position.set(-1.45, 0.65, -0.88);
  sleeveGroup.rotation.set(0.18, 0.58, -0.12);

  // Wireless showroom cluster — no loose cables or wires
  const items = [keyboard, mouse, charger, powerbank, sleeveGroup];
  items.forEach((it) => group.add(it));
  return { group, items };
}
