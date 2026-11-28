import * as THREE from 'three';

export interface ColliderBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface MovingEntity {
  group: THREE.Group;
  legs?: [THREE.Object3D, THREE.Object3D];
  arms?: [THREE.Object3D, THREE.Object3D];
  axis: 'x' | 'z';
  min: number;
  max: number;
  speed: number;
  dir: 1 | -1;
  phase: number;
}

export interface ResourceTracker {
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
  trackTex: <T extends THREE.Texture>(t: T) => T;
}

export function createBuildingFacadeTexture(
  wallHex: string,
  trimHex: string,
  litWindowHex: string,
  floors: number,
  cols: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = wallHex;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle stone/brick courses
    ctx.strokeStyle = 'rgba(0,0,0,0.22)';
    ctx.lineWidth = 2;
    for (let y = 0; y < 512; y += 16) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }

    // Horizontal architectural cornice bands
    const floorH = 512 / floors;
    const colW = 512 / cols;

    for (let f = 0; f < floors; f++) {
      const fy = f * floorH;
      ctx.fillStyle = trimHex;
      ctx.fillRect(0, fy, 512, 6);

      // Ground floor arched/tall windows vs upper floors
      for (let c = 0; c < cols; c++) {
        const wx = c * colW + colW * 0.22;
        const wy = fy + floorH * 0.24;
        const ww = colW * 0.56;
        const wh = floorH * 0.54;

        // Window recess frame
        ctx.fillStyle = '#111318';
        ctx.fillRect(wx - 3, wy - 3, ww + 6, wh + 6);

        // Warm lit vs dark unlit windows deterministically
        const isLit = (f * 13 + c * 7 + floors) % 3 !== 0;
        ctx.fillStyle = isLit ? litWindowHex : '#1b2230';
        ctx.fillRect(wx, wy, ww, wh);

        // Window mullions
        ctx.fillStyle = trimHex;
        ctx.fillRect(wx + ww * 0.48, wy, 2, wh);
        ctx.fillRect(wx, wy + wh * 0.48, ww, 2);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createRoadAndPlazaTexture(
  pavingHex: string,
  groutHex: string,
  roadHex: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Base plaza stone
    ctx.fillStyle = groutHex;
    ctx.fillRect(0, 0, 1024, 1024);

    const tile = 32;
    for (let r = 0; r < 32; r++) {
      for (let c = 0; c < 32; c++) {
        ctx.fillStyle = pavingHex;
        ctx.globalAlpha = 0.78 + ((r * 11 + c * 5) % 5) * 0.045;
        ctx.fillRect(c * tile + 2, r * tile + 2, tile - 4, tile - 4);
      }
    }
    ctx.globalAlpha = 1;

    // Wide Grand Boulevard running East-West at center
    ctx.fillStyle = roadHex;
    ctx.fillRect(0, 440, 1024, 144);

    // Sidewalk curbs
    ctx.fillStyle = '#8b8880';
    ctx.fillRect(0, 434, 1024, 8);
    ctx.fillRect(0, 582, 1024, 8);

    // Dashed avenue center markings
    ctx.fillStyle = '#d4a338';
    for (let x = 16; x < 1024; x += 64) {
      ctx.fillRect(x, 510, 34, 5);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createPropagandaSignTexture(title: string, subtitle: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#8f1d1e';
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = '#d4a338';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, 492, 236);

    ctx.fillStyle = '#f3efe6';
    ctx.font = 'bold 38px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, 256, 118);

    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 22px monospace';
    ctx.fillText(subtitle, 256, 174);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds an articulated 6-part pedestrian / guard / worker character grounded at Y=0.
 */
export function buildCharacterMesh(
  tracker: ResourceTracker,
  coatHex: number,
  hatHex: number,
  isOfficer = false
): {
  group: THREE.Group;
  legs: [THREE.Object3D, THREE.Object3D];
  arms: [THREE.Object3D, THREE.Object3D];
} {
  const group = new THREE.Group();
  const coatMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: coatHex, roughness: 0.78 })
  );
  const pantsMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1b1e24, roughness: 0.85 })
  );
  const skinMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd9b99b, roughness: 0.72 })
  );
  const hatMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: hatHex, roughness: 0.65 })
  );

  // Legs pivoted at hip (y=0.78)
  const legGeo = tracker.trackGeo(new THREE.BoxGeometry(0.16, 0.78, 0.18));
  const legL = new THREE.Mesh(legGeo, pantsMat);
  legL.geometry.translate(0, -0.39, 0);
  legL.position.set(-0.11, 0.78, 0);

  const legR = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(0.16, 0.78, 0.18)),
    pantsMat
  );
  legR.geometry.translate(0, -0.39, 0);
  legR.position.set(0.11, 0.78, 0);

  // Coat Torso
  const torso = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(0.46, 0.72, 0.28)),
    coatMat
  );
  torso.position.y = 1.14;
  torso.castShadow = true;

  // Arms pivoted at shoulder (y=1.44)
  const armL = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(0.13, 0.62, 0.15)),
    coatMat
  );
  armL.geometry.translate(0, -0.31, 0);
  armL.position.set(-0.31, 1.44, 0);

  const armR = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(0.13, 0.62, 0.15)),
    coatMat
  );
  armR.geometry.translate(0, -0.31, 0);
  armR.position.set(0.31, 1.44, 0);

  // Head & Hat
  const head = new THREE.Mesh(
    tracker.trackGeo(new THREE.SphereGeometry(0.16, 12, 12)),
    skinMat
  );
  head.position.y = 1.68;

  const hat = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(0.19, 0.2, 0.13, 12)),
    hatMat
  );
  hat.position.y = 1.84;

  group.add(legL, legR, torso, armL, armR, head, hat);

  if (isOfficer) {
    const visor = new THREE.Mesh(
      tracker.trackGeo(new THREE.BoxGeometry(0.24, 0.03, 0.12)),
      pantsMat
    );
    visor.position.set(0, 1.79, 0.14);
    group.add(visor);
  }

  return { group, legs: [legL, legR], arms: [armL, armR] };
}

/**
 * Builds a detailed multi-part vintage vehicle (limo or truck) grounded at Y=0.
 */
export function buildVehicleMesh(
  tracker: ResourceTracker,
  bodyHex: number,
  isTruck = false
): THREE.Group {
  const group = new THREE.Group();
  const bodyMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.28, metalness: 0.65 })
  );
  const chromeMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd4a338, roughness: 0.22, metalness: 0.9 })
  );
  const tireMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0x111317, roughness: 0.9 })
  );
  const headLightMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xfde68a,
      emissiveIntensity: 2.2,
    })
  );
  const tailLightMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      emissive: 0xef4444,
      emissiveIntensity: 1.6,
    })
  );

  const length = isTruck ? 5.6 : 4.8;
  const chassis = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(1.9, 0.68, length)),
    bodyMat
  );
  chassis.position.y = 0.56;
  chassis.castShadow = true;

  const cabin = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(1.7, isTruck ? 0.95 : 0.6, isTruck ? 1.8 : 2.5)),
    bodyMat
  );
  cabin.position.set(0, isTruck ? 1.35 : 1.18, isTruck ? 1.3 : -0.1);

  if (isTruck) {
    const cargoMat = tracker.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x3b4432, roughness: 0.85 })
    );
    const cargo = new THREE.Mesh(
      tracker.trackGeo(new THREE.BoxGeometry(1.82, 1.15, 3.2)),
      cargoMat
    );
    cargo.position.set(0, 1.45, -1.05);
    group.add(cargo);
  }

  const bumperF = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(1.96, 0.16, 0.16)),
    chromeMat
  );
  bumperF.position.set(0, 0.36, length / 2 + 0.06);

  [-0.65, 0.65].forEach((hx) => {
    const hl = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.11, 8, 8)), headLightMat);
    hl.position.set(hx, 0.64, length / 2 + 0.02);
    const tl = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.09, 8, 8)), tailLightMat);
    tl.position.set(hx, 0.64, -length / 2 - 0.02);
    group.add(hl, tl);
  });

  [
    [-0.95, 1.45],
    [0.95, 1.45],
    [-0.95, -1.45],
    [0.95, -1.45],
  ].forEach(([wx, wz]) => {
    const wheel = new THREE.Mesh(
      tracker.trackGeo(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 14)),
      tireMat
    );
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(wx, 0.34, wz);
    group.add(wheel);
  });

  group.add(chassis, cabin, bumperF);
  return group;
}

/**
 * Builds a multi-story grand exterior building (non-enterable skyline/street block) with lit windows, cornice & roof.
 */
export function buildDetailedCityBuilding(
  tracker: ResourceTracker,
  width: number,
  height: number,
  depth: number,
  wallHex: string,
  trimHex: string,
  litHex: string,
  floors: number,
  cols: number,
  hasSpire = false,
  tiered = false
): THREE.Group {
  const group = new THREE.Group();
  const facadeTex = tracker.trackTex(
    createBuildingFacadeTexture(wallHex, trimHex, litHex, floors, cols)
  );
  const facadeMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      map: facadeTex,
      roughness: 0.72,
      metalness: 0.05,
    })
  );
  const roofMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1c2028, roughness: 0.75 })
  );
  const trimMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: trimHex, roughness: 0.55 })
  );

  // Base plinth
  const plinth = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(width + 0.5, 1.0, depth + 0.5)),
    trimMat
  );
  plinth.position.y = 0.5;

  // Main shaft
  const body = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(width, height, depth)),
    facadeMat
  );
  body.position.y = height / 2 + 1.0;
  body.castShadow = true;
  body.receiveShadow = true;

  // Roof cornice
  const cornice = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(width + 0.65, 0.55, depth + 0.65)),
    trimMat
  );
  cornice.position.y = height + 1.15;

  group.add(plinth, body, cornice);

  if (tiered) {
    // Stalinist "Seven Sisters" stepped upper tier + corner obelisks
    const tierH = height * 0.45;
    const tierBody = new THREE.Mesh(
      tracker.trackGeo(new THREE.BoxGeometry(width * 0.64, tierH, depth * 0.64)),
      facadeMat
    );
    tierBody.position.y = height + 1.2 + tierH / 2;
    const tierCornice = new THREE.Mesh(
      tracker.trackGeo(new THREE.BoxGeometry(width * 0.68, 0.45, depth * 0.68)),
      trimMat
    );
    tierCornice.position.y = height + 1.2 + tierH + 0.2;
    const crown = new THREE.Mesh(
      tracker.trackGeo(new THREE.BoxGeometry(width * 0.38, 2.2, depth * 0.38)),
      roofMat
    );
    crown.position.y = height + 1.2 + tierH + 1.3;
    group.add(tierBody, tierCornice, crown);

    const spire = new THREE.Mesh(
      tracker.trackGeo(new THREE.ConeGeometry(width * 0.14, 6.5, 4)),
      trimMat
    );
    spire.position.y = height + 1.2 + tierH + 5.6;
    spire.rotation.y = Math.PI / 4;
    group.add(spire);
  } else {
    const crown = new THREE.Mesh(
      tracker.trackGeo(new THREE.BoxGeometry(width * 0.76, 1.4, depth * 0.76)),
      roofMat
    );
    crown.position.y = height + 2.05;
    group.add(crown);

    if (hasSpire) {
      const spire = new THREE.Mesh(
        tracker.trackGeo(new THREE.ConeGeometry(width * 0.18, 4.8, 4)),
        trimMat
      );
      spire.position.y = height + 5.0;
      spire.rotation.y = Math.PI / 4;
      group.add(spire);
    }
  }

  return group;
}

/**
 * Builds a REAL WALK-IN ENTERABLE BUILDING with open doorway, interior floor, ceiling, warm lamp, furniture, and an interactive interior terminal!
 * Doorway always faces +Z or -Z depending on `doorFacing`.
 */
export function buildEnterableBuilding(
  tracker: ResourceTracker,
  colliders: ColliderBox[],
  options: {
    x: number;
    z: number;
    width: number;
    depth: number;
    height: number;
    doorFacing: 'front' | 'back'; // 'front' = +Z, 'back' = -Z
    wallHex: string;
    trimHex: string;
    signTitle: string;
    signSubtitle: string;
    interiorKind: 'MINISTRY' | 'MVD_GULAG' | 'FACTORY';
    enablePointLight?: boolean;
  }
): {
  group: THREE.Group;
  terminalGroup: THREE.Group;
} {
  const {
    x,
    z,
    width,
    depth,
    height,
    doorFacing,
    wallHex,
    trimHex,
    signTitle,
    signSubtitle,
    interiorKind,
    enablePointLight = true,
  } = options;

  const group = new THREE.Group();
  group.position.set(x, 0, z);

  const wallTex = tracker.trackTex(
    createBuildingFacadeTexture(wallHex, trimHex, '#ffcf7d', 2, 4)
  );
  const extMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.74 })
  );
  const intWallMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2d241f, roughness: 0.8 })
  );
  const trimMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: trimHex, roughness: 0.45, metalness: 0.15 })
  );
  const floorMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: interiorKind === 'FACTORY' ? 0x2a2d33 : 0x3a241b,
      roughness: 0.65,
    })
  );
  const brassMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd4a338, roughness: 0.25, metalness: 0.88 })
  );
  const crimsonMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0x7c1718, roughness: 0.85 })
  );

  const wallT = 0.45;
  const doorW = 3.0;
  const doorH = 3.2;
  const sideSegW = (width - doorW) / 2;

  // Interior Floor (slightly raised above plaza so no Z-fighting)
  const intFloor = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(width - 0.1, 0.08, depth - 0.1)),
    floorMat
  );
  intFloor.position.y = 0.04;
  intFloor.receiveShadow = true;
  group.add(intFloor);

  // Crimson carpet runner inside Ministry/MVD
  if (interiorKind !== 'FACTORY') {
    const carpet = new THREE.Mesh(
      tracker.trackGeo(new THREE.BoxGeometry(2.4, 0.02, depth - 1.2)),
      crimsonMat
    );
    carpet.position.y = 0.09;
    group.add(carpet);
  }

  // Roof & Interior Ceiling
  const roof = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(width + 0.6, 0.45, depth + 0.6)),
    trimMat
  );
  roof.position.y = height + 0.22;
  roof.castShadow = true;
  group.add(roof);

  // Second story decorative upper crown so exterior looks grand & tall
  const upperStory = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(width, 3.2, depth)),
    extMat
  );
  upperStory.position.y = height + 2.05;
  const crownRoof = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(width + 0.8, 0.45, depth + 0.8)),
    trimMat
  );
  crownRoof.position.y = height + 3.85;
  group.add(upperStory, crownRoof);

  // Left & Right Side Walls
  const leftWall = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(wallT, height, depth)),
    [intWallMat, extMat, trimMat, trimMat, extMat, extMat]
  );
  leftWall.position.set(-width / 2 + wallT / 2, height / 2, 0);

  const rightWall = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(wallT, height, depth)),
    [extMat, intWallMat, trimMat, trimMat, extMat, extMat]
  );
  rightWall.position.set(width / 2 - wallT / 2, height / 2, 0);
  group.add(leftWall, rightWall);

  // Solid Wall (opposite the doorway)
  const solidZ = doorFacing === 'front' ? -depth / 2 + wallT / 2 : depth / 2 - wallT / 2;
  const solidWall = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(width, height, wallT)),
    extMat
  );
  solidWall.position.set(0, height / 2, solidZ);
  group.add(solidWall);

  // Doorway Wall (Left wing, Right wing, Header lintel above doorway)
  const doorZ = doorFacing === 'front' ? depth / 2 - wallT / 2 : -depth / 2 + wallT / 2;
  const wingL = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(sideSegW, height, wallT)),
    extMat
  );
  wingL.position.set(-width / 2 + sideSegW / 2, height / 2, doorZ);

  const wingR = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(sideSegW, height, wallT)),
    extMat
  );
  wingR.position.set(width / 2 - sideSegW / 2, height / 2, doorZ);

  const lintelH = height - doorH;
  const lintel = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(doorW, lintelH, wallT)),
    trimMat
  );
  lintel.position.set(0, doorH + lintelH / 2, doorZ);

  // Entrance Columns & Illuminated Signboard above open doorway
  const colZ = doorFacing === 'front' ? doorZ + 0.55 : doorZ - 0.55;
  [-doorW / 2 - 0.25, doorW / 2 + 0.25].forEach((cx) => {
    const col = new THREE.Mesh(
      tracker.trackGeo(new THREE.CylinderGeometry(0.22, 0.26, height, 12)),
      trimMat
    );
    col.position.set(cx, height / 2, colZ);
    group.add(col);
  });

  const signTex = tracker.trackTex(createPropagandaSignTexture(signTitle, signSubtitle));
  const signMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      map: signTex,
      emissive: 0x3b1212,
      emissiveIntensity: 0.75,
      roughness: 0.4,
    })
  );
  const signBoard = new THREE.Mesh(tracker.trackGeo(new THREE.BoxGeometry(3.8, 1.0, 0.14)), signMat);
  signBoard.position.set(0, doorH + 0.65, doorFacing === 'front' ? doorZ + 0.35 : doorZ - 0.35);
  if (doorFacing === 'back') signBoard.rotation.y = Math.PI;
  group.add(wingL, wingR, lintel, signBoard);

  // Register Wall Colliders (Leaving the 3.0m doorway completely open!)
  const pad = 0.38;
  // Left & Right walls
  colliders.push({
    minX: x - width / 2 - pad,
    maxX: x - width / 2 + wallT + pad,
    minZ: z - depth / 2 - pad,
    maxZ: z + depth / 2 + pad,
  });
  colliders.push({
    minX: x + width / 2 - wallT - pad,
    maxX: x + width / 2 + pad,
    minZ: z - depth / 2 - pad,
    maxZ: z + depth / 2 + pad,
  });
  // Solid back wall
  colliders.push({
    minX: x - width / 2 - pad,
    maxX: x + width / 2 + pad,
    minZ: z + solidZ - wallT / 2 - pad,
    maxZ: z + solidZ + wallT / 2 + pad,
  });
  // Door wings (with open gap in middle!)
  colliders.push({
    minX: x - width / 2 - pad,
    maxX: x - doorW / 2 + pad * 0.4,
    minZ: z + doorZ - wallT / 2 - pad,
    maxZ: z + doorZ + wallT / 2 + pad,
  });
  colliders.push({
    minX: x + doorW / 2 - pad * 0.4,
    maxX: x + width / 2 + pad,
    minZ: z + doorZ - wallT / 2 - pad,
    maxZ: z + doorZ + wallT / 2 + pad,
  });

  // --- INTERIOR LIGHTING & PROPS ---
  if (enablePointLight) {
    const intLight = new THREE.PointLight(0xffcb80, 3.6, 16, 1.5);
    intLight.position.set(0, height - 0.6, 0);
    group.add(intLight);
  }

  // Interior Interactive Desk / Terminal at far end inside room
  const termZ = doorFacing === 'front' ? -depth / 2 + 2.2 : depth / 2 - 2.2;
  const terminalGroup = new THREE.Group();
  terminalGroup.position.set(0, 0, termZ);

  const desk = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(2.6, 0.82, 1.1)),
    tracker.trackMat(new THREE.MeshStandardMaterial({ color: 0x3b2318, roughness: 0.45 }))
  );
  desk.position.y = 0.45;
  const lampOrb = new THREE.Mesh(
    tracker.trackGeo(new THREE.SphereGeometry(0.14, 12, 12)),
    tracker.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfde68a,
        emissive: 0xf59e0b,
        emissiveIntensity: 1.8,
      })
    )
  );
  lampOrb.position.set(0.8, 1.05, 0);
  const ledger = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(0.75, 0.08, 0.55)),
    interiorKind === 'MVD_GULAG' ? crimsonMat : brassMat
  );
  ledger.position.set(-0.2, 0.9, 0);
  terminalGroup.add(desk, lampOrb, ledger);
  group.add(terminalGroup);

  // Additional Interior Props (Steel Crates / Filing Cabinets / Benches)
  const propMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0x343a44, roughness: 0.5, metalness: 0.5 })
  );
  [-width / 2 + 1.1, width / 2 - 1.1].forEach((px) => {
    const cabinet = new THREE.Mesh(
      tracker.trackGeo(new THREE.BoxGeometry(1.1, 2.1, 0.7)),
      propMat
    );
    cabinet.position.set(px, 1.09, 0);
    group.add(cabinet);
  });

  if (interiorKind === 'MVD_GULAG') {
    // Iron Detention Cell Bars in corner
    for (let b = 0; b < 5; b++) {
      const bar = new THREE.Mesh(
        tracker.trackGeo(new THREE.CylinderGeometry(0.035, 0.035, height - 0.3, 8)),
        propMat
      );
      bar.position.set(-width / 2 + 1.0 + b * 0.45, height / 2, termZ * 0.4);
      group.add(bar);
    }
  }

  return { group, terminalGroup };
}

/**
 * Helper to create a wall segment with optional open doorway gaps and matching AABB colliders.
 * `axis = 'x'` means wall spans X at fixed Z; `axis = 'z'` means wall spans Z at fixed X.
 */
export function buildWallWithDoors(
  tracker: ResourceTracker,
  colliders: ColliderBox[],
  parent: THREE.Group,
  originX: number,
  originZ: number,
  axis: 'x' | 'z',
  fixedCoord: number,
  startCoord: number,
  endCoord: number,
  wallHeight: number,
  thickness: number,
  mat: THREE.Material,
  trimMat: THREE.Material,
  doors: Array<{ center: number; width: number; height: number }> = []
) {
  const sorted = [...doors].sort((a, b) => a.center - b.center);
  let cursor = startCoord;
  const pad = 0.32;

  const pushSolidSegment = (s0: number, s1: number) => {
    const len = s1 - s0;
    if (len < 0.08) return;
    const mid = (s0 + s1) / 2;
    if (axis === 'x') {
      const mesh = new THREE.Mesh(
        tracker.trackGeo(new THREE.BoxGeometry(len, wallHeight, thickness)),
        mat
      );
      mesh.position.set(mid, wallHeight / 2, fixedCoord);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parent.add(mesh);
      colliders.push({
        minX: originX + s0 - pad * 0.3,
        maxX: originX + s1 + pad * 0.3,
        minZ: originZ + fixedCoord - thickness / 2 - pad,
        maxZ: originZ + fixedCoord + thickness / 2 + pad,
      });
    } else {
      const mesh = new THREE.Mesh(
        tracker.trackGeo(new THREE.BoxGeometry(thickness, wallHeight, len)),
        mat
      );
      mesh.position.set(fixedCoord, wallHeight / 2, mid);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parent.add(mesh);
      colliders.push({
        minX: originX + fixedCoord - thickness / 2 - pad,
        maxX: originX + fixedCoord + thickness / 2 + pad,
        minZ: originZ + s0 - pad * 0.3,
        maxZ: originZ + s1 + pad * 0.3,
      });
    }
  };

  sorted.forEach((d) => {
    const d0 = d.center - d.width / 2;
    const d1 = d.center + d.width / 2;
    pushSolidSegment(cursor, d0);

    // Lintel over doorway
    const lintelH = wallHeight - d.height;
    if (lintelH > 0.1) {
      if (axis === 'x') {
        const lintel = new THREE.Mesh(
          tracker.trackGeo(new THREE.BoxGeometry(d.width, lintelH, thickness)),
          trimMat
        );
        lintel.position.set(d.center, d.height + lintelH / 2, fixedCoord);
        parent.add(lintel);
      } else {
        const lintel = new THREE.Mesh(
          tracker.trackGeo(new THREE.BoxGeometry(thickness, lintelH, d.width)),
          trimMat
        );
        lintel.position.set(fixedCoord, d.height + lintelH / 2, d.center);
        parent.add(lintel);
      }
    }
    cursor = d1;
  });

  pushSolidSegment(cursor, endCoord);
}

/**
 * Builds a MONUMENTAL 34m x 26m 5-ROOM WALK-IN GRAND PALACE COMPLEX:
 * 1. Central Grand Foyer & War Rotunda (Map Table + Chandeliers)
 * 2. South-West Supreme Soviet Assembly Hall (Benches + Decree Lectern)
 * 3. South-East Gosplan & Politburo Cabinet (Conference Table + Plan & Radio Terminals)
 * 4. North-West MVD Security & Detention Wing (Cell Bars + Gulag Terminal)
 * 5. North-East Strategic Armory & Bunker Access Wing (Nuke Terminal + Bunker Hatch)
 */
export function buildGrandPalaceComplex(
  tracker: ResourceTracker,
  colliders: ColliderBox[],
  options: {
    x: number;
    z: number;
    wallHex: string;
    trimHex: string;
    signTitle: string;
    signSubtitle: string;
    enablePointLights: boolean;
  }
) {
  const { x, z, wallHex, trimHex, signTitle, signSubtitle, enablePointLights } = options;
  const width = 34;
  const depth = 26;
  const height = 5.4;
  const wallT = 0.5;

  const group = new THREE.Group();
  group.position.set(x, 0, z);

  const extTex = tracker.trackTex(createBuildingFacadeTexture(wallHex, trimHex, '#ffcf7d', 2, 8));
  const extMat = tracker.trackMat(new THREE.MeshStandardMaterial({ map: extTex, roughness: 0.7 }));
  const intWallMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0x312520, roughness: 0.78 })
  );
  const trimMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: trimHex, roughness: 0.42, metalness: 0.18 })
  );
  const marbleFloorMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0x3b2c25, roughness: 0.55 })
  );
  const crimsonMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0x821719, roughness: 0.85 })
  );
  const oakMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0x3d2418, roughness: 0.5 })
  );
  const brassMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd4a338, roughness: 0.25, metalness: 0.88 })
  );
  const steelMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2b3038, roughness: 0.35, metalness: 0.8 })
  );

  // Grand Floor Slab & Crimson Carpet Runners
  const floor = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(width, 0.1, depth)),
    marbleFloorMat
  );
  floor.position.y = 0.05;
  floor.receiveShadow = true;
  group.add(floor);

  const centerRunner = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(3.8, 0.025, depth - 2)),
    crimsonMat
  );
  centerRunner.position.set(0, 0.11, 0);
  const crossRunner = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(width - 4, 0.025, 2.8)),
    crimsonMat
  );
  crossRunner.position.set(0, 0.11, 4.0);
  group.add(centerRunner, crossRunner);

  // Roof + Grand Upper Facade + Monumental Central Dome & Spire
  const ceiling = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(width + 0.8, 0.5, depth + 0.8)),
    trimMat
  );
  ceiling.position.y = height + 0.25;
  const upperStory = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(width - 1.2, 4.2, depth - 1.2)),
    extMat
  );
  upperStory.position.y = height + 2.6;
  const upperRoof = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(width + 0.4, 0.55, depth + 0.4)),
    trimMat
  );
  upperRoof.position.y = height + 4.95;
  const domeDrum = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(5.6, 6.2, 3.2, 16)),
    trimMat
  );
  domeDrum.position.set(0, height + 6.7, 0);
  const domeCap = new THREE.Mesh(
    tracker.trackGeo(new THREE.SphereGeometry(5.5, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2)),
    brassMat
  );
  domeCap.position.set(0, height + 8.2, 0);
  const spire = new THREE.Mesh(
    tracker.trackGeo(new THREE.ConeGeometry(0.65, 5.2, 8)),
    brassMat
  );
  spire.position.set(0, height + 15.8, 0);
  group.add(ceiling, upperStory, upperRoof, domeDrum, domeCap, spire);

  // Exterior Colonnade Portico (+Z front facing boulevard)
  const porticoFloor = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(16, 0.08, 3.4)),
    trimMat
  );
  porticoFloor.position.set(0, 0.04, depth / 2 + 1.7);
  const porticoRoof = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(16.4, 0.55, 3.8)),
    trimMat
  );
  porticoRoof.position.set(0, height + 0.25, depth / 2 + 1.7);
  group.add(porticoFloor, porticoRoof);

  [-6.8, -4.4, -2.2, 2.2, 4.4, 6.8].forEach((cx) => {
    const col = new THREE.Mesh(
      tracker.trackGeo(new THREE.CylinderGeometry(0.32, 0.38, height, 12)),
      trimMat
    );
    col.position.set(cx, height / 2, depth / 2 + 3.0);
    group.add(col);
  });

  // Grand Palace Signboard above Front Entrance
  const signTex = tracker.trackTex(createPropagandaSignTexture(signTitle, signSubtitle));
  const signBoard = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(7.2, 1.5, 0.18)),
    tracker.trackMat(
      new THREE.MeshStandardMaterial({
        map: signTex,
        emissive: 0x421212,
        emissiveIntensity: 0.75,
      })
    )
  );
  signBoard.position.set(0, height + 1.4, depth / 2 + 3.35);
  group.add(signBoard);

  // --- OUTER PERIMETER WALLS (Leaving big 4.0m front palace entrance at x=0, z=+13) ---
  buildWallWithDoors(
    tracker,
    colliders,
    group,
    x,
    z,
    'x',
    depth / 2,
    -width / 2,
    width / 2,
    height,
    wallT,
    extMat,
    trimMat,
    [{ center: 0, width: 4.0, height: 3.8 }]
  );
  buildWallWithDoors(
    tracker,
    colliders,
    group,
    x,
    z,
    'x',
    -depth / 2,
    -width / 2,
    width / 2,
    height,
    wallT,
    extMat,
    trimMat
  );
  buildWallWithDoors(
    tracker,
    colliders,
    group,
    x,
    z,
    'z',
    -width / 2,
    -depth / 2,
    depth / 2,
    height,
    wallT,
    extMat,
    trimMat
  );
  buildWallWithDoors(
    tracker,
    colliders,
    group,
    x,
    z,
    'z',
    width / 2,
    -depth / 2,
    depth / 2,
    height,
    wallT,
    extMat,
    trimMat
  );

  // --- INTERIOR PARTITION WALLS DIVIDING INTO 5 WALK-IN ROOMS ---
  // West Wing Divider (x = -6.5) with 2 open arched doorways (z = +4.0 and z = -7.0)
  buildWallWithDoors(
    tracker,
    colliders,
    group,
    x,
    z,
    'z',
    -6.5,
    -depth / 2,
    depth / 2,
    height,
    0.4,
    intWallMat,
    trimMat,
    [
      { center: -7.0, width: 3.4, height: 3.6 },
      { center: 4.0, width: 3.4, height: 3.6 },
    ]
  );
  // East Wing Divider (x = +6.5) with 2 open arched doorways (z = +4.0 and z = -7.0)
  buildWallWithDoors(
    tracker,
    colliders,
    group,
    x,
    z,
    'z',
    6.5,
    -depth / 2,
    depth / 2,
    height,
    0.4,
    intWallMat,
    trimMat,
    [
      { center: -7.0, width: 3.4, height: 3.6 },
      { center: 4.0, width: 3.4, height: 3.6 },
    ]
  );
  // Cross-wing divider on West side (z = -1.5, x = -17..-6.5) connecting SW Assembly & NW MVD
  buildWallWithDoors(
    tracker,
    colliders,
    group,
    x,
    z,
    'x',
    -1.5,
    -width / 2,
    -6.5,
    height,
    0.4,
    intWallMat,
    trimMat,
    [{ center: -11.8, width: 3.2, height: 3.5 }]
  );
  // Cross-wing divider on East side (z = -1.5, x = +6.5..+17) connecting SE Gosplan & NE Armory
  buildWallWithDoors(
    tracker,
    colliders,
    group,
    x,
    z,
    'x',
    -1.5,
    6.5,
    width / 2,
    height,
    0.4,
    intWallMat,
    trimMat,
    [{ center: 11.8, width: 3.2, height: 3.5 }]
  );

  // Room Lights (Disciplined count: 3 well-placed warm lights)
  if (enablePointLights) {
    [
      [0, 4.6, 0],
      [-11.8, 4.6, 2],
      [11.8, 4.6, 2],
    ].forEach(([lx, ly, lz]) => {
      const pl = new THREE.PointLight(0xffcb80, 4.2, 22, 1.4);
      pl.position.set(lx, ly, lz);
      group.add(pl);
    });
  }

  // --- ROOM 1 (CENTER ROTUNDA): STRATEGIC WAR MAP TABLE ---
  const terminalMap = new THREE.Group();
  terminalMap.position.set(0, 0, -2.5);
  const mapBase = new THREE.Mesh(tracker.trackGeo(new THREE.BoxGeometry(4.2, 0.9, 2.4)), oakMat);
  mapBase.position.y = 0.45;
  const mapTop = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(3.8, 0.08, 2.0)),
    tracker.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x162230,
        emissive: 0x1d3557,
        emissiveIntensity: 0.7,
      })
    )
  );
  mapTop.position.y = 0.94;
  const globeOrb = new THREE.Mesh(
    tracker.trackGeo(new THREE.SphereGeometry(0.45, 14, 14)),
    brassMat
  );
  globeOrb.position.set(-1.3, 1.4, 0);
  terminalMap.add(mapBase, mapTop, globeOrb);
  group.add(terminalMap);

  // --- ROOM 2 (SOUTH-WEST): SUPREME SOVIET ASSEMBLY HALL ---
  for (let row = 0; row < 3; row++) {
    const bench = new THREE.Mesh(tracker.trackGeo(new THREE.BoxGeometry(6.5, 0.65, 0.7)), oakMat);
    bench.position.set(-11.8, 0.35, 6.2 + row * 1.9);
    group.add(bench);
  }
  const terminalLaws = new THREE.Group();
  terminalLaws.position.set(-12.0, 0, 1.6);
  const lectern = new THREE.Mesh(tracker.trackGeo(new THREE.BoxGeometry(1.6, 1.15, 0.9)), oakMat);
  lectern.position.y = 0.58;
  const folio = new THREE.Mesh(tracker.trackGeo(new THREE.BoxGeometry(0.75, 0.08, 0.52)), crimsonMat);
  folio.position.y = 1.2;
  terminalLaws.add(lectern, folio);
  group.add(terminalLaws);

  // --- ROOM 3 (SOUTH-EAST): GOSPLAN & POLITBURO WAR CABINET ---
  const confTable = new THREE.Mesh(tracker.trackGeo(new THREE.BoxGeometry(5.2, 0.82, 2.0)), oakMat);
  confTable.position.set(11.8, 0.41, 5.5);
  group.add(confTable);

  const terminalPlan = new THREE.Group();
  terminalPlan.position.set(13.8, 0, 1.8);
  const planDesk = new THREE.Mesh(tracker.trackGeo(new THREE.BoxGeometry(2.2, 0.9, 1.0)), oakMat);
  planDesk.position.y = 0.45;
  const planLamp = new THREE.Mesh(
    tracker.trackGeo(new THREE.SphereGeometry(0.16, 10, 10)),
    tracker.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xfde68a, emissive: 0xf59e0b, emissiveIntensity: 1.8 })
    )
  );
  planLamp.position.set(0.7, 1.06, 0);
  terminalPlan.add(planDesk, planLamp);
  group.add(terminalPlan);

  const terminalPolitics = new THREE.Group();
  terminalPolitics.position.set(9.6, 0, 9.8);
  const polDesk = new THREE.Mesh(tracker.trackGeo(new THREE.BoxGeometry(2.0, 0.88, 0.9)), oakMat);
  polDesk.position.y = 0.44;
  const mic = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(0.05, 0.08, 0.42, 10)),
    brassMat
  );
  mic.position.set(0, 1.08, 0);
  terminalPolitics.add(polDesk, mic);
  group.add(terminalPolitics);

  // --- ROOM 4 (NORTH-WEST): MVD SECURITY & DETENTION CELL ---
  for (let b = 0; b < 7; b++) {
    const bar = new THREE.Mesh(
      tracker.trackGeo(new THREE.CylinderGeometry(0.04, 0.04, height - 0.4, 8)),
      steelMat
    );
    bar.position.set(-15.5 + b * 0.55, height / 2, -6.0);
    group.add(bar);
  }
  const terminalGulag = new THREE.Group();
  terminalGulag.position.set(-10.5, 0, -10.5);
  const mvdDesk = new THREE.Mesh(tracker.trackGeo(new THREE.BoxGeometry(2.4, 0.86, 1.0)), oakMat);
  mvdDesk.position.y = 0.43;
  const mvdLedger = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(0.7, 0.08, 0.5)),
    crimsonMat
  );
  mvdLedger.position.y = 0.9;
  terminalGulag.add(mvdDesk, mvdLedger);
  group.add(terminalGulag);

  // --- ROOM 5 (NORTH-EAST): STRATEGIC ARMORY & BUNKER ACCESS ---
  const terminalNuke = new THREE.Group();
  terminalNuke.position.set(10.5, 0, -10.5);
  const nukeConsole = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(2.2, 0.95, 1.0)),
    steelMat
  );
  nukeConsole.position.y = 0.48;
  const nukeOrb = new THREE.Mesh(
    tracker.trackGeo(new THREE.SphereGeometry(0.18, 12, 12)),
    tracker.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0xef4444, emissiveIntensity: 2.0 })
    )
  );
  nukeOrb.position.set(0, 1.14, 0);
  terminalNuke.add(nukeConsole, nukeOrb);
  group.add(terminalNuke);

  // Armored Bunker Blast Hatch inside North-East Armory
  const bunkerHatch = new THREE.Group();
  bunkerHatch.position.set(14.8, 0, -11.5);
  const bhFrame = new THREE.Mesh(tracker.trackGeo(new THREE.BoxGeometry(2.4, 3.2, 0.35)), steelMat);
  bhFrame.position.y = 1.6;
  const bhDoor = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(1.05, 1.05, 0.42, 16)),
    brassMat
  );
  bhDoor.rotation.x = Math.PI / 2;
  bhDoor.position.y = 1.55;
  const bhSign = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(2.2, 0.52, 0.12)),
    tracker.trackMat(
      new THREE.MeshStandardMaterial({
        map: tracker.trackTex(createPropagandaSignTexture('BUNKER-42', 'SUBTERRANEAN LIFT')),
        emissive: 0x451111,
      })
    )
  );
  bhSign.position.set(0, 3.55, 0.15);
  bunkerHatch.add(bhFrame, bhDoor, bhSign);
  group.add(bunkerHatch);

  return {
    group,
    terminalMap,
    terminalLaws,
    terminalPlan,
    terminalPolitics,
    terminalGulag,
    terminalNuke,
    bunkerHatch,
  };
}

/**
 * Builds an outdoor WALK-IN REINFORCED CONCRETE MILITARY BUNKER (Object-42 Surface Access)
 */
export function buildSurfaceBunkerComplex(
  tracker: ResourceTracker,
  colliders: ColliderBox[],
  options: { x: number; z: number; enablePointLight: boolean }
) {
  const { x, z, enablePointLight } = options;
  const width = 14;
  const depth = 12;
  const height = 4.2;
  const wallT = 0.75;

  const group = new THREE.Group();
  group.position.set(x, 0, z);

  const concreteMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0x464b52, roughness: 0.9, metalness: 0.08 })
  );
  const steelMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0x242830, roughness: 0.38, metalness: 0.85 })
  );
  const hazardMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.6 })
  );

  // Floor & Heavy Concrete Roof Slab
  const floor = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(width, 0.12, depth)),
    concreteMat
  );
  floor.position.y = 0.06;
  const roof = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(width + 1.2, 0.9, depth + 1.2)),
    concreteMat
  );
  roof.position.y = height + 0.45;
  group.add(floor, roof);

  // Sloped Armored Bastion Trim + Roof Radar Dish + Red Beacon
  const radarDish = new THREE.Group();
  radarDish.position.set(-3.0, height + 1.0, 0);
  const mast = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(0.18, 0.25, 2.2, 10)),
    steelMat
  );
  mast.position.y = 1.1;
  const dish = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(1.5, 0.4, 0.6, 14)),
    steelMat
  );
  dish.position.set(0, 2.4, 0);
  dish.rotation.x = Math.PI / 3;
  radarDish.add(mast, dish);
  group.add(radarDish);

  const beacon = new THREE.Mesh(
    tracker.trackGeo(new THREE.SphereGeometry(0.32, 12, 12)),
    tracker.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: 0xdc2626,
        emissiveIntensity: 2.5,
      })
    )
  );
  beacon.position.set(3.5, height + 1.2, 3.0);
  group.add(beacon);

  // Sign above Blast Entrance
  const signTex = tracker.trackTex(
    createPropagandaSignTexture('BUNKER OBJEKT-42', 'ATOMIC SILO ACCESS')
  );
  const signBoard = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(4.4, 1.05, 0.16)),
    tracker.trackMat(new THREE.MeshStandardMaterial({ map: signTex, emissive: 0x451212 }))
  );
  signBoard.position.set(0, height - 0.15, depth / 2 + 0.5);
  group.add(signBoard);

  // Concrete Perimeter Walls with Open 3.4m Blast Doorway on +Z
  buildWallWithDoors(
    tracker,
    colliders,
    group,
    x,
    z,
    'x',
    depth / 2,
    -width / 2,
    width / 2,
    height,
    wallT,
    concreteMat,
    hazardMat,
    [{ center: 0, width: 3.4, height: 3.1 }]
  );
  buildWallWithDoors(
    tracker,
    colliders,
    group,
    x,
    z,
    'x',
    -depth / 2,
    -width / 2,
    width / 2,
    height,
    wallT,
    concreteMat,
    hazardMat
  );
  buildWallWithDoors(
    tracker,
    colliders,
    group,
    x,
    z,
    'z',
    -width / 2,
    -depth / 2,
    depth / 2,
    height,
    wallT,
    concreteMat,
    hazardMat
  );
  buildWallWithDoors(
    tracker,
    colliders,
    group,
    x,
    z,
    'z',
    width / 2,
    -depth / 2,
    depth / 2,
    height,
    wallT,
    concreteMat,
    hazardMat
  );

  if (enablePointLight) {
    const light = new THREE.PointLight(0x86efac, 3.2, 16, 1.5);
    light.position.set(0, height - 0.5, 0);
    group.add(light);
  }

  // Interior Nuclear Console & Deep Bunker Steel Blast Door
  const terminalNuke = new THREE.Group();
  terminalNuke.position.set(-3.2, 0, -2.5);
  const box = new THREE.Mesh(tracker.trackGeo(new THREE.BoxGeometry(2.0, 0.95, 0.95)), steelMat);
  box.position.y = 0.48;
  const screen = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(1.5, 0.55, 0.1)),
    tracker.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x16a34a,
        emissive: 0x22c55e,
        emissiveIntensity: 1.5,
      })
    )
  );
  screen.position.set(0, 1.25, 0);
  terminalNuke.add(box, screen);
  group.add(terminalNuke);

  const bunkerDoor = new THREE.Group();
  bunkerDoor.position.set(2.5, 0, -depth / 2 + 0.7);
  const doorSlab = new THREE.Mesh(tracker.trackGeo(new THREE.BoxGeometry(2.6, 3.1, 0.4)), steelMat);
  doorSlab.position.y = 1.55;
  const wheel = new THREE.Mesh(
    tracker.trackGeo(new THREE.TorusGeometry(0.45, 0.08, 10, 18)),
    hazardMat
  );
  wheel.position.set(0, 1.55, 0.25);
  bunkerDoor.add(doorSlab, wheel);
  group.add(bunkerDoor);

  return { group, radarDish, terminalNuke, bunkerDoor };
}

