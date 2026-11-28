import * as THREE from 'three';
import {
  ColliderBox,
  ResourceTracker,
  buildCharacterMesh,
  buildWallWithDoors,
  createPropagandaSignTexture,
} from './cityBuilder3D';
import { WorldNPC } from '../types/game';

export interface InteriorBuildResult {
  interiorZones: Array<{
    name: string;
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
  }>;
  spinners: Array<{ obj: THREE.Object3D; axis: 'x' | 'y' | 'z'; speed: number }>;
  animatedNpcs: Array<{ group: THREE.Group; phase: number }>;
}

/**
 * Builds the 5-ROOM WALKABLE KREMLIN PALACE WING (`office` state):
 * 1. Center: Stalin's Command Study (Spawn + Desk + Nuke + Laws + Bell)
 * 2. North: Grand Strategic War Rotunda (Giant Map Table + Brass Globe)
 * 3. West: Supreme Soviet Council Hall (Politburo Benches + Law Podium)
 * 4. East: Gosplan & MVD Radio Gallery (Five-Year Plan Board + Politics + Gulag Manifest)
 * 5. South: Grand Kremlin Foyer (Honor Guards + Kremlin Exit Doors + Bunker-42 Hatch)
 */
export function buildKremlinPalaceInterior(
  tracker: ResourceTracker,
  colliders: ColliderBox[],
  worldGroup: THREE.Group,
  registerInteractable: (id: string, label: string, hint: string, obj: THREE.Object3D) => void,
  options: {
    woodTex: THREE.Texture;
    mapTex: THREE.Texture;
    planTex: THREE.Texture;
    nuclearWarheads: number;
    enablePointLights: boolean;
  }
): {
  result: InteriorBuildResult;
  mapMat: THREE.MeshStandardMaterial;
  planMat: THREE.MeshStandardMaterial;
  nukeLampMat: THREE.MeshStandardMaterial;
} {
  const { trackGeo, trackMat, trackTex } = tracker;
  const { woodTex, mapTex, planTex, nuclearWarheads, enablePointLights } = options;

  const matOak = trackMat(
    new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.48, metalness: 0.08 })
  );
  const matBrass = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd4a338, roughness: 0.22, metalness: 0.9 })
  );
  const matCrimson = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x7c1718, roughness: 0.85, metalness: 0.02 })
  );
  const matSteel = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2b3038, roughness: 0.34, metalness: 0.82 })
  );
  const matWall = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x291f1b, roughness: 0.72, metalness: 0.04 })
  );
  const matFloor = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2a1b14, roughness: 0.52, metalness: 0.05 })
  );
  const matMarble = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xdfd8cb, roughness: 0.42, metalness: 0.1 })
  );

  const wallH = 5.0;
  const wallT = 0.4;

  // Main Floor & Coffered Ceiling across entire 38m x 30m Palace Wing
  const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(38, 30)), matFloor);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  const ceiling = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(38, 30)), matWall);
  ceiling.position.y = wallH;
  ceiling.rotation.x = Math.PI / 2;
  worldGroup.add(floor, ceiling);

  // Crimson Carpet Runners connecting all 5 rooms
  const runnerNS = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 0.025, 25.5)), matCrimson);
  runnerNS.position.set(0, 0.015, 0);
  const runnerEW = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(32.5, 0.025, 2.8)), matCrimson);
  runnerEW.position.set(0, 0.015, 1.5);
  worldGroup.add(runnerNS, runnerEW);

  // --- OUTER WALLS OF THE 5-ROOM PALACE WING ---
  // North boundary (z = -14)
  buildWallWithDoors(
    tracker,
    colliders,
    worldGroup,
    0,
    0,
    'x',
    -14,
    -18,
    18,
    wallH,
    wallT,
    matWall,
    matMarble
  );
  // South boundary (z = +14)
  buildWallWithDoors(
    tracker,
    colliders,
    worldGroup,
    0,
    0,
    'x',
    14,
    -18,
    18,
    wallH,
    wallT,
    matWall,
    matMarble
  );
  // West boundary (x = -18)
  buildWallWithDoors(
    tracker,
    colliders,
    worldGroup,
    0,
    0,
    'z',
    -18,
    -14,
    14,
    wallH,
    wallT,
    matWall,
    matMarble
  );
  // East boundary (x = +18)
  buildWallWithDoors(
    tracker,
    colliders,
    worldGroup,
    0,
    0,
    'z',
    18,
    -14,
    14,
    wallH,
    wallT,
    matWall,
    matMarble
  );

  // --- INTERIOR PARTITION WALLS WITH WIDE 3.6m ARCHED DOORWAYS ---
  // Divider between Center Study & North War Rotunda (z = -3.2)
  buildWallWithDoors(
    tracker,
    colliders,
    worldGroup,
    0,
    0,
    'x',
    -3.2,
    -6.2,
    6.2,
    wallH,
    0.36,
    matWall,
    matMarble,
    [{ center: 0, width: 3.8, height: 3.8 }]
  );
  // Divider between Center Study & South Grand Foyer (z = +6.8)
  buildWallWithDoors(
    tracker,
    colliders,
    worldGroup,
    0,
    0,
    'x',
    6.8,
    -18,
    18,
    wallH,
    0.36,
    matWall,
    matMarble,
    [{ center: 0, width: 3.8, height: 3.8 }]
  );
  // West Wing Wall (x = -6.2, z = -14..+6.8) with open doorway at z = +1.5
  buildWallWithDoors(
    tracker,
    colliders,
    worldGroup,
    0,
    0,
    'z',
    -6.2,
    -14,
    6.8,
    wallH,
    0.36,
    matWall,
    matMarble,
    [{ center: 1.5, width: 3.6, height: 3.8 }]
  );
  // East Wing Wall (x = +6.2, z = -14..+6.8) with open doorway at z = +1.5
  buildWallWithDoors(
    tracker,
    colliders,
    worldGroup,
    0,
    0,
    'z',
    6.2,
    -14,
    6.8,
    wallH,
    0.36,
    matWall,
    matMarble,
    [{ center: 1.5, width: 3.6, height: 3.8 }]
  );

  // =========================================================================
  // ROOM 1 (CENTER): STALIN'S COMMAND STUDY (Spawn at 0, 1.56, 2.35)
  // =========================================================================
  const deskGroup = new THREE.Group();
  deskGroup.position.set(0, 0, 1.55);
  const deskTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.4, 0.09, 1.1)), matOak);
  deskTop.position.y = 0.78;
  deskGroup.add(deskTop);
  [-0.9, 0.9].forEach((px) => {
    const ped = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.5, 0.74, 0.95)), matOak);
    ped.position.set(px, 0.37, 0);
    deskGroup.add(ped);
  });
  const blotter = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.0, 0.015, 0.58)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x163828, roughness: 0.78 }))
  );
  blotter.position.set(0, 0.832, 0.05);
  deskGroup.add(blotter);
  worldGroup.add(deskGroup);

  const nukeGroup = new THREE.Group();
  nukeGroup.position.set(-0.76, 0.825, 1.52);
  nukeGroup.rotation.y = 0.24;
  const nukeChassis = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, 0.09, 0.28)), matSteel);
  nukeChassis.position.y = 0.045;
  const nukeLampMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x991b1b,
      emissive: 0xdc2626,
      emissiveIntensity: nuclearWarheads > 0 ? 1.6 : 0.2,
      roughness: 0.2,
    })
  );
  const nukeLamp = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.028, 12, 12)), nukeLampMat);
  nukeLamp.position.set(0.09, 0.095, -0.05);
  nukeGroup.add(nukeChassis, nukeLamp);
  worldGroup.add(nukeGroup);
  registerInteractable('NUKE', 'Nuclear Launch Console', 'Arm warheads & launch strikes', nukeGroup);

  const lawGroup = new THREE.Group();
  lawGroup.position.set(0.38, 0.835, 1.62);
  lawGroup.rotation.y = -0.18;
  const folio = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 0.028, 0.28)), matCrimson);
  folio.position.y = 0.014;
  const pages = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.32, 0.022, 0.24)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xe8dfd0, roughness: 0.85 }))
  );
  pages.position.y = 0.032;
  lawGroup.add(folio, pages);
  worldGroup.add(lawGroup);
  registerInteractable('LAWS', 'Supreme Soviet Law Folio', 'Enact or repeal state decrees', lawGroup);

  const bellGroup = new THREE.Group();
  bellGroup.position.set(-0.22, 0.835, 1.38);
  const bellDome = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.06, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2)),
    matBrass
  );
  bellDome.position.y = 0.02;
  bellGroup.add(bellDome);
  worldGroup.add(bellGroup);
  registerInteractable('ADVANCE', 'Command Quarter Bell', 'Advance to next quarter', bellGroup);

  // Chandelier in Center Study
  const studyChand = new THREE.Group();
  studyChand.position.set(0, 4.1, 1.5);
  const sRod = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.035, 0.035, 0.9, 10)), matBrass);
  sRod.position.y = 0.45;
  const sRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.65, 0.04, 10, 24)), matBrass);
  sRing.rotation.x = Math.PI / 2;
  studyChand.add(sRod, sRing);
  worldGroup.add(studyChand);

  // =========================================================================
  // ROOM 2 (NORTH): GRAND STRATEGIC WAR ROTUNDA (x: -6..6, z: -14..-3.2)
  // =========================================================================
  const mapTableGroup = new THREE.Group();
  mapTableGroup.position.set(0, 0, -8.5);
  const tableTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.2, 0.12, 2.3)), matOak);
  tableTop.position.y = 0.82;
  const mapMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: mapTex,
      roughness: 0.4,
      emissive: 0x11151d,
      emissiveIntensity: 0.45,
    })
  );
  const mapSurface = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.9, 2.0)), mapMat);
  mapSurface.rotation.x = -Math.PI / 2;
  mapSurface.position.y = 0.885;
  [
    [-1.7, -0.9],
    [1.7, -0.9],
    [-1.7, 0.9],
    [1.7, 0.9],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.07, 0.055, 0.8, 12)), matOak);
    leg.position.set(lx, 0.4, lz);
    mapTableGroup.add(leg);
  });
  mapTableGroup.add(tableTop, mapSurface);
  worldGroup.add(mapTableGroup);
  registerInteractable('MAP', 'Grand Strategic Situation Map', 'Open world war & target map', mapTableGroup);

  // 4 Marble Rotunda Pillars
  [
    [-4.5, -12.0],
    [4.5, -12.0],
    [-4.5, -5.2],
    [4.5, -5.2],
  ].forEach(([cx, cz]) => {
    const col = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.28, 0.34, wallH, 12)),
      matMarble
    );
    col.position.set(cx, wallH / 2, cz);
    worldGroup.add(col);
  });

  // =========================================================================
  // ROOM 3 (WEST): SUPREME SOVIET COUNCIL HALL (x: -18..-6.2, z: -14..+6.8)
  // =========================================================================
  for (let row = 0; row < 3; row++) {
    const bench = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 0.72, 7.6)), matOak);
    bench.position.set(-14.8 + row * 1.9, 0.36, -2.5);
    worldGroup.add(bench);
  }
  const podiumGroup = new THREE.Group();
  podiumGroup.position.set(-9.5, 0, -2.5);
  const podBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.2, 1.15, 2.2)), matOak);
  podBase.position.y = 0.58;
  const podBook = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.5, 0.08, 0.7)), matCrimson);
  podBook.position.y = 1.2;
  podiumGroup.add(podBase, podBook);
  worldGroup.add(podiumGroup);
  registerInteractable('LAWS', 'Supreme Soviet Assembly Podium', 'Enact or repeal state decrees', podiumGroup);

  // =========================================================================
  // ROOM 4 (EAST): GOSPLAN & MVD RADIO GALLERY (x: +6.2..+18, z: -14..+6.8)
  // =========================================================================
  const planGroup = new THREE.Group();
  planGroup.position.set(14.5, 0, -2.0);
  planGroup.rotation.y = -Math.PI / 2;
  const easelFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 1.85, 0.1)), matOak);
  easelFrame.position.set(0, 1.75, 0);
  const planMat = trackMat(new THREE.MeshStandardMaterial({ map: planTex, roughness: 0.65 }));
  const planFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.4, 1.65)), planMat);
  planFace.position.set(0, 1.75, 0.06);
  planGroup.add(easelFrame, planFace);
  worldGroup.add(planGroup);
  registerInteractable('PLAN', 'Gosplan Five-Year Plan Board', 'Adjust sector production quotas', planGroup);

  const politicsGroup = new THREE.Group();
  politicsGroup.position.set(11.5, 0, 3.8);
  const credenza = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1, 0.9, 0.85)), matOak);
  credenza.position.y = 0.45;
  const micStem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.38, 10)), matBrass);
  micStem.position.set(0.3, 1.09, 0);
  const micHead = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.16, 0.08)), matBrass);
  micHead.position.set(0.3, 1.32, 0);
  politicsGroup.add(credenza, micStem, micHead);
  worldGroup.add(politicsGroup);
  registerInteractable('POLITICS', 'MVD Dossiers & Radio Moscow', 'Purges & State Propaganda', politicsGroup);

  const gulagDesk = new THREE.Group();
  gulagDesk.position.set(11.5, 0, -8.8);
  const gdTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 0.88, 1.0)), matSteel);
  gdTop.position.y = 0.44;
  const gdFiles = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.8, 0.14, 0.5)), matCrimson);
  gdFiles.position.y = 0.95;
  gulagDesk.add(gdTop, gdFiles);
  worldGroup.add(gulagDesk);
  registerInteractable('GULAG', 'Kolyma Gulag Deportation Desk', 'Inspect Gulag camp roster & labor', gulagDesk);

  // =========================================================================
  // ROOM 5 (SOUTH): GRAND KREMLIN FOYER & BUNKER ACCESS (z: +6.8..+14)
  // =========================================================================
  // Honor Guards standing in the Grand Foyer
  const animatedNpcs: Array<{ group: THREE.Group; phase: number }> = [];
  [-3.8, 3.8].forEach((gx, idx) => {
    const { group } = buildCharacterMesh(tracker, 0x364532, 0x821719, true);
    group.position.set(gx, 0, 11.2);
    group.rotation.y = idx === 0 ? Math.PI / 3 : -Math.PI / 3;
    worldGroup.add(group);
    animatedNpcs.push({ group, phase: idx * 1.4 });
  });

  // Grand Golden Kremlin Exit Doors (Center South Wall z = 13.75)
  const doorGroup = new THREE.Group();
  doorGroup.position.set(0, 0, 13.72);
  const doorFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.8, 3.5, 0.16)), matBrass);
  doorFrame.position.y = 1.75;
  const doorLeaf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.4, 3.3, 0.18)), matOak);
  doorLeaf.position.y = 1.65;
  const doorSignTex = trackTex(createPropagandaSignTexture('RED SQUARE', 'EXIT TO MOSCOW'));
  const doorSign = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.4, 0.55, 0.08)),
    trackMat(new THREE.MeshStandardMaterial({ map: doorSignTex, emissive: 0x3b1212 }))
  );
  doorSign.position.set(0, 3.85, -0.08);
  doorSign.rotation.y = Math.PI;
  doorGroup.add(doorFrame, doorLeaf, doorSign);
  worldGroup.add(doorGroup);
  registerInteractable(
    'EXIT_OFFICE',
    'Grand Kremlin Exit Doors',
    'Step outside into Red Square & the Open World',
    doorGroup
  );

  // Heavy Steel Bunker-42 Hatch on East Wall of Grand Foyer (x = 12.0, z = 13.65)
  const bunkerHatch = new THREE.Group();
  bunkerHatch.position.set(11.5, 0, 13.65);
  const bhFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 3.3, 0.3)), matSteel);
  bhFrame.position.y = 1.65;
  const bhWheel = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.5, 0.09, 10, 18)),
    matBrass
  );
  bhWheel.position.set(0, 1.65, -0.2);
  const bhSignTex = trackTex(createPropagandaSignTexture('BUNKER-42', 'NUCLEAR SILO STAIRS'));
  const bhSign = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.5, 0.55, 0.08)),
    trackMat(new THREE.MeshStandardMaterial({ map: bhSignTex, emissive: 0x451212 }))
  );
  bhSign.position.set(0, 3.7, -0.1);
  bhSign.rotation.y = Math.PI;
  bunkerHatch.add(bhFrame, bhWheel, bhSign);
  worldGroup.add(bunkerHatch);
  registerInteractable(
    'ENTER_BUNKER',
    'Bunker-42 Blast Stairwell',
    'Descend deep underground into the 5-room Nuclear Bunker',
    bunkerHatch
  );

  if (enablePointLights) {
    [
      [0, 4.3, 1.5],
      [0, 4.3, -8.5],
      [-12, 4.3, -2.5],
      [12, 4.3, -2.5],
      [0, 4.3, 10.5],
    ].forEach(([lx, ly, lz]) => {
      const pl = new THREE.PointLight(0xffcb80, 3.5, 18, 1.5);
      pl.position.set(lx, ly, lz);
      worldGroup.add(pl);
    });
  }

  return {
    result: {
      interiorZones: [
        { name: 'STALIN’S COMMAND STUDY', minX: -6.2, maxX: 6.2, minZ: -3.2, maxZ: 6.8 },
        { name: 'STRATEGIC WAR ROTUNDA', minX: -6.2, maxX: 6.2, minZ: -14, maxZ: -3.2 },
        { name: 'SUPREME SOVIET COUNCIL HALL', minX: -18, maxX: -6.2, minZ: -14, maxZ: 6.8 },
        { name: 'GOSPLAN & MVD RADIO GALLERY', minX: 6.2, maxX: 18, minZ: -14, maxZ: 6.8 },
        { name: 'GRAND KREMLIN FOYER', minX: -18, maxX: 18, minZ: 6.8, maxZ: 14 },
      ],
      spinners: [],
      animatedNpcs,
    },
    mapMat,
    planMat,
    nukeLampMat,
  };
}

/**
 * Builds the 5-ROOM DEEP UNDERGROUND NUCLEAR COMMAND BUNKER (`bunker` state - Object-42):
 * 1. South: Blast-Door Airlock & Decontamination Tunnel
 * 2. Center: ICBM Nuclear Launch & Radar Control Hall
 * 3. North: 20m R-7 Atomic Missile Silo Chamber
 * 4. West: Politburo Emergency War Cabinet
 * 5. East: Reactor Turbine & Warhead Storage Vault
 */
export function buildUndergroundBunker(
  tracker: ResourceTracker,
  colliders: ColliderBox[],
  worldGroup: THREE.Group,
  registerInteractable: (id: string, label: string, hint: string, obj: THREE.Object3D) => void,
  options: {
    mapTex: THREE.Texture;
    planTex: THREE.Texture;
    localNpcs: WorldNPC[];
    nuclearWarheads: number;
    enablePointLights: boolean;
  }
): InteriorBuildResult {
  const { trackGeo, trackMat, trackTex } = tracker;
  const { mapTex, planTex, localNpcs, nuclearWarheads, enablePointLights } = options;

  const matConcrete = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x3b4048, roughness: 0.88, metalness: 0.08 })
  );
  const matDarkSteel = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e2229, roughness: 0.35, metalness: 0.85 })
  );
  const matHazard = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.55 })
  );
  const matBrass = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd4a338, roughness: 0.25, metalness: 0.88 })
  );
  const matScreenGreen = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x16a34a,
      emissive: 0x22c55e,
      emissiveIntensity: 1.4,
    })
  );
  const matRedGlow = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      emissive: 0xef4444,
      emissiveIntensity: nuclearWarheads > 0 ? 2.2 : 0.8,
    })
  );

  const wallH = 4.6;
  const wallT = 0.55;

  // Floor & Ceiling across 46m x 36m Bunker Complex
  const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(46, 36)), matConcrete);
  floor.rotation.x = -Math.PI / 2;
  const ceiling = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(46, 36)), matDarkSteel);
  ceiling.position.y = wallH;
  ceiling.rotation.x = Math.PI / 2;
  worldGroup.add(floor, ceiling);

  // Overhead Structural Concrete Ribs & Pipe Conduits
  for (let z = -16; z <= 16; z += 4) {
    const beam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(44, 0.38, 0.42)), matDarkSteel);
    beam.position.set(0, wallH - 0.18, z);
    worldGroup.add(beam);
  }

  // Outer Perimeter Concrete Walls (x: -22..+22, z: -18..+17)
  buildWallWithDoors(tracker, colliders, worldGroup, 0, 0, 'x', -18, -22, 22, wallH, wallT, matConcrete, matHazard);
  buildWallWithDoors(tracker, colliders, worldGroup, 0, 0, 'x', 17, -22, 22, wallH, wallT, matConcrete, matHazard);
  buildWallWithDoors(tracker, colliders, worldGroup, 0, 0, 'z', -22, -18, 17, wallH, wallT, matConcrete, matHazard);
  buildWallWithDoors(tracker, colliders, worldGroup, 0, 0, 'z', 22, -18, 17, wallH, wallT, matConcrete, matHazard);

  // Partition: South Airlock <-> Center Launch Hall (z = +8.5, open doorway x=0)
  buildWallWithDoors(tracker, colliders, worldGroup, 0, 0, 'x', 8.5, -22, 22, wallH, 0.48, matConcrete, matHazard, [
    { center: 0, width: 3.8, height: 3.4 },
  ]);
  // Partition: Center Launch Hall <-> North Missile Silo (z = -4.2, open doorway x=0)
  buildWallWithDoors(tracker, colliders, worldGroup, 0, 0, 'x', -4.2, -22, 22, wallH, 0.48, matConcrete, matHazard, [
    { center: 0, width: 4.4, height: 3.6 },
  ]);
  // Partition: West War Cabinet (x = -8.0, z = -4.2..+8.5, open doorway z=+2.0)
  buildWallWithDoors(tracker, colliders, worldGroup, 0, 0, 'z', -8.0, -4.2, 8.5, wallH, 0.45, matConcrete, matHazard, [
    { center: 2.0, width: 3.4, height: 3.4 },
  ]);
  // Partition: East Reactor Vault (x = +8.0, z = -4.2..+8.5, open doorway z=+2.0)
  buildWallWithDoors(tracker, colliders, worldGroup, 0, 0, 'z', 8.0, -4.2, 8.5, wallH, 0.45, matConcrete, matHazard, [
    { center: 2.0, width: 3.4, height: 3.4 },
  ]);

  const spinners: Array<{ obj: THREE.Object3D; axis: 'x' | 'y' | 'z'; speed: number }> = [];
  const animatedNpcs: Array<{ group: THREE.Group; phase: number }> = [];

  // =========================================================================
  // ROOM 1 (SOUTH): BLAST-DOOR AIRLOCK & SURFACE LIFTS (z: +8.5..+17)
  // =========================================================================
  const exitKremlinDoor = new THREE.Group();
  exitKremlinDoor.position.set(-2.6, 0, 16.6);
  const ekSlab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.8, 3.2, 0.35)), matDarkSteel);
  ekSlab.position.y = 1.6;
  const ekWheel = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.55, 0.09, 10, 18)), matBrass);
  ekWheel.position.set(0, 1.6, -0.22);
  const ekSign = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.6, 0.55, 0.08)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: trackTex(createPropagandaSignTexture('KREMLIN LIFT', 'ASCEND TO PALACE')),
        emissive: 0x3b1212,
      })
    )
  );
  ekSign.position.set(0, 3.6, -0.1);
  ekSign.rotation.y = Math.PI;
  exitKremlinDoor.add(ekSlab, ekWheel, ekSign);
  worldGroup.add(exitKremlinDoor);
  registerInteractable(
    'ENTER_OFFICE',
    'Kremlin Surface Lift',
    'Return upstairs to the 5-Room Kremlin Palace',
    exitKremlinDoor
  );

  const convoyLiftDoor = new THREE.Group();
  convoyLiftDoor.position.set(2.6, 0, 16.6);
  const clSlab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.8, 3.2, 0.35)), matDarkSteel);
  clSlab.position.y = 1.6;
  const clSign = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.6, 0.55, 0.08)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: trackTex(createPropagandaSignTexture('WORLD TRAVEL', 'SURFACE CONVOY')),
        emissive: 0x163828,
      })
    )
  );
  clSign.position.set(0, 3.6, -0.1);
  clSign.rotation.y = Math.PI;
  convoyLiftDoor.add(clSlab, clSign);
  worldGroup.add(convoyLiftDoor);
  registerInteractable(
    'OPEN_TRAVEL',
    'Subterranean Convoy Tunnel',
    'Travel to Red Square, Gulag, or foreign capitals',
    convoyLiftDoor
  );

  // =========================================================================
  // ROOM 2 (CENTER): ICBM LAUNCH & RADAR CONTROL HALL (x: -8..+8, z: -4.2..+8.5)
  // =========================================================================
  // Strategic Map Table in Center
  const mapDesk = new THREE.Group();
  mapDesk.position.set(0, 0, 2.2);
  const mBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.8, 0.85, 2.0)), matDarkSteel);
  mBase.position.y = 0.425;
  const mTop = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(3.5, 1.75)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: mapTex,
        emissive: 0x0f172a,
        emissiveIntensity: 0.65,
      })
    )
  );
  mTop.rotation.x = -Math.PI / 2;
  mTop.position.y = 0.86;
  mapDesk.add(mBase, mTop);
  worldGroup.add(mapDesk);
  registerInteractable('MAP', 'Bunker Strategic Target Board', 'Select strike targets & monitor wars', mapDesk);

  // Dual-Key Nuclear Launch Console
  const nukeConsole = new THREE.Group();
  nukeConsole.position.set(4.5, 0, 2.2);
  const ncBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.5, 1.0, 2.8)), matDarkSteel);
  ncBody.position.y = 0.5;
  const ncRadar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.75, 2.2)), matScreenGreen);
  ncRadar.position.set(-0.65, 1.38, 0);
  const ncKey = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.18, 12, 12)), matRedGlow);
  ncKey.position.set(-0.2, 1.12, 0.5);
  nukeConsole.add(ncBody, ncRadar, ncKey);
  worldGroup.add(nukeConsole);
  registerInteractable('NUKE', 'Dual-Key ICBM Launch Console', 'Arm & launch nuclear strikes', nukeConsole);

  // =========================================================================
  // ROOM 3 (NORTH): 20-METER R-7 ATOMIC MISSILE SILO CHAMBER (z: -18..-4.2)
  // =========================================================================
  // Deep Recessed Silo Pit Collar + Safety Railings
  const siloCollar = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(3.8, 0.45, 10, 28)),
    matHazard
  );
  siloCollar.rotation.x = Math.PI / 2;
  siloCollar.position.set(0, 0.15, -11.2);
  worldGroup.add(siloCollar);

  // Giant Towering R-7 Nuclear Rocket inside Silo!
  const missileGroup = new THREE.Group();
  missileGroup.position.set(0, 0, -11.2);
  const rocketCore = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.75, 1.1, 11.5, 16)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.35, metalness: 0.7 }))
  );
  rocketCore.position.y = 2.2;
  const warheadCone = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.75, 2.6, 16)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.4, metalness: 0.5 }))
  );
  warheadCone.position.y = 9.25;
  const redStripe = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.8, 0.8, 0.6, 16)),
    matRedGlow
  );
  redStripe.position.y = 7.4;
  // 4 Booster Pods
  [
    [1.2, 0],
    [-1.2, 0],
    [0, 1.2],
    [0, -1.2],
  ].forEach(([bx, bz]) => {
    const pod = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.32, 0.46, 5.4, 12)),
      matDarkSteel
    );
    pod.position.set(bx, 1.2, bz);
    missileGroup.add(pod);
  });
  missileGroup.add(rocketCore, warheadCone, redStripe);
  worldGroup.add(missileGroup);
  colliders.push({ minX: -2.4, maxX: 2.4, minZ: -13.6, maxZ: -8.8 });
  registerInteractable('NUKE', 'R-7 Intercontinental Nuclear Missile', 'Authorize ballistic launch', missileGroup);

  // =========================================================================
  // ROOM 4 (WEST): POLITBURO EMERGENCY WAR CABINET (x: -22..-8, z: -4.2..+8.5)
  // =========================================================================
  const warTable = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.5, 0.85, 2.2)), matDarkSteel);
  warTable.position.set(-15.0, 0.425, 2.0);
  worldGroup.add(warTable);
  colliders.push({ minX: -18.5, maxX: -11.5, minZ: 0.7, maxZ: 3.3 });

  const warLawsDesk = new THREE.Group();
  warLawsDesk.position.set(-19.5, 0, -1.5);
  const wldBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.4, 0.9, 2.2)), matDarkSteel);
  wldBody.position.y = 0.45;
  const wldBook = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.6, 0.1, 0.8)), matRedGlow);
  wldBook.position.y = 0.95;
  warLawsDesk.add(wldBody, wldBook);
  worldGroup.add(warLawsDesk);
  registerInteractable('LAWS', 'Emergency Martial Law Desk', 'Enact or repeal state laws', warLawsDesk);

  const warPolDesk = new THREE.Group();
  warPolDesk.position.set(-19.5, 0, 5.5);
  const wpdBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.4, 0.9, 2.2)), matDarkSteel);
  wpdBody.position.y = 0.45;
  const wpdRadio = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.6, 0.6, 1.1)), matScreenGreen);
  wpdRadio.position.y = 1.2;
  warPolDesk.add(wpdBody, wpdRadio);
  worldGroup.add(warPolDesk);
  registerInteractable('POLITICS', 'Bunker State Broadcast Radio', 'Manage Politburo & propaganda', warPolDesk);

  const bunkerBell = new THREE.Group();
  bunkerBell.position.set(-15.0, 0.86, 2.0);
  const bbDome = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.18, 14, 12, 0, Math.PI * 2, 0, Math.PI / 2)),
    matBrass
  );
  bbDome.position.y = 0.04;
  bunkerBell.add(bbDome);
  worldGroup.add(bunkerBell);
  registerInteractable('ADVANCE', 'Bunker Quarter Dispatch Bell', 'Advance to next quarter', bunkerBell);

  // =========================================================================
  // ROOM 5 (EAST): REACTOR TURBINE & WARHEAD VAULT (x: +8..+22, z: -4.2..+8.5)
  // =========================================================================
  // Spinning Generator Turbine
  const turbineGroup = new THREE.Group();
  turbineGroup.position.set(16.5, 1.5, -1.2);
  const turbCore = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.1, 1.1, 3.4, 14)), matBrass);
  turbCore.rotation.z = Math.PI / 2;
  turbineGroup.add(turbCore);
  worldGroup.add(turbineGroup);
  spinners.push({ obj: turbineGroup, axis: 'x', speed: 2.2 });
  colliders.push({ minX: 14.5, maxX: 18.5, minZ: -2.6, maxZ: 0.2 });

  const planBoard = new THREE.Group();
  planBoard.position.set(20.8, 0, 2.2);
  planBoard.rotation.y = -Math.PI / 2;
  const pbFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.8, 1.8, 0.14)), matDarkSteel);
  pbFrame.position.y = 1.7;
  const pbFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(2.5, 1.55)),
    trackMat(new THREE.MeshStandardMaterial({ map: planTex, emissive: 0x11151d, emissiveIntensity: 0.35 }))
  );
  pbFace.position.set(0, 1.7, 0.08);
  planBoard.add(pbFrame, pbFace);
  worldGroup.add(planBoard);
  registerInteractable('PLAN', 'Bunker Wartime Gosplan Board', 'Manage Five-Year Plan quotas', planBoard);

  const gulagVaultDesk = new THREE.Group();
  gulagVaultDesk.position.set(14.5, 0, 6.2);
  const gvdBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.4, 0.9, 1.1)), matDarkSteel);
  gvdBody.position.y = 0.45;
  const gvdOrb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.16, 10, 10)), matHazard);
  gvdOrb.position.y = 1.05;
  gulagVaultDesk.add(gvdBody, gvdOrb);
  worldGroup.add(gulagVaultDesk);
  registerInteractable('GULAG', 'Bunker Labor & Gulag Log', 'Inspect Gulag camp workforce', gulagVaultDesk);

  // Named Bunker NPCs
  localNpcs.forEach((npc, idx) => {
    const isOfficer = npc.role === 'Officer';
    const { group } = buildCharacterMesh(
      tracker,
      isOfficer ? 0x364532 : 0x374151,
      isOfficer ? 0x7c1718 : 0x1e222a,
      isOfficer
    );
    group.position.set(npc.x, 0, npc.z);
    group.lookAt(0, 0, 8);
    worldGroup.add(group);
    animatedNpcs.push({ group, phase: idx * 1.5 });
    registerInteractable(
      `NPC:${npc.id}`,
      `${npc.name} (${npc.role})`,
      `${npc.title} · Click or press E to interrogate or send to Gulag`,
      group
    );
  });

  if (enablePointLights) {
    const lightConfigs: Array<[number, number, number, number]> = [
      [0, 4.0, 12.5, 0xfde68a],
      [0, 4.0, 2.2, 0x86efac],
      [0, 4.2, -11.2, 0xf87171],
      [-15, 4.0, 2.0, 0xffcb80],
      [15, 4.0, 2.0, 0xfde68a],
    ];
    lightConfigs.forEach(([lx, ly, lz, hex]) => {
      const pl = new THREE.PointLight(hex, 3.6, 18, 1.5);
      pl.position.set(lx, ly, lz);
      worldGroup.add(pl);
    });
  }

  return {
    interiorZones: [
      { name: 'BUNKER-42 BLAST AIRLOCK', minX: -22, maxX: 22, minZ: 8.5, maxZ: 17 },
      { name: 'ICBM LAUNCH & RADAR CONTROL HALL', minX: -8, maxX: 8, minZ: -4.2, maxZ: 8.5 },
      { name: 'R-7 ATOMIC MISSILE SILO BAY', minX: -22, maxX: 22, minZ: -18, maxZ: -4.2 },
      { name: 'POLITBURO EMERGENCY WAR CABINET', minX: -22, maxX: -8, minZ: -4.2, maxZ: 8.5 },
      { name: 'REACTOR TURBINE & WARHEAD VAULT', minX: 8, maxX: 22, minZ: -4.2, maxZ: 8.5 },
    ],
    spinners,
    animatedNpcs,
  };
}
