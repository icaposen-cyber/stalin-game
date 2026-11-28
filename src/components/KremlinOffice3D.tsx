import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ActiveTab,
  ControlPlatform,
  GulagInmate,
  MissileStrikeVisual,
  NationRegion,
  WorldNPC,
  WorldPickup,
} from '../types/game';
import {
  ColliderBox,
  MovingEntity,
  ResourceTracker,
  buildCharacterMesh,
  buildDetailedCityBuilding,
  buildEnterableBuilding,
  buildGrandPalaceComplex,
  buildSurfaceBunkerComplex,
  buildVehicleMesh,
  createPropagandaSignTexture,
  createRoadAndPlazaTexture,
} from '../utils/cityBuilder3D';
import { buildKremlinPalaceInterior, buildUndergroundBunker } from '../utils/interiors3D';

export type StationTarget =
  | ActiveTab
  | 'NUKE'
  | 'ADVANCE'
  | 'EXIT_OFFICE'
  | 'ENTER_OFFICE'
  | 'ENTER_BUNKER'
  | 'OPEN_TRAVEL'
  | `NPC:${string}`
  | `PICKUP:${string}`
  | null;

interface KremlinOffice3DProps {
  currentLocationId: string;
  regions: NationRegion[];
  worldNpcs: WorldNPC[];
  gulagInmates: GulagInmate[];
  worldPickups: WorldPickup[];
  collectedPickupIds: string[];
  activeStrikes: MissileStrikeVisual[];
  nuclearWarheads: number;
  planProgressPct: number;
  globalTension: number;
  absoluteControl: number;
  onSelectStation: (station: StationTarget) => void;
  focusedStation: ActiveTab | null;
  isModalOpen: boolean;
  controlPlatform: ControlPlatform;
}

interface InteractivePrompt {
  id: string;
  label: string;
  hint: string;
}

interface InteriorZone {
  name: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

interface MovingVehicle {
  group: THREE.Group;
  speed: number;
  dir: 1 | -1;
}

interface SpinnerItem {
  obj: THREE.Object3D;
  axis: 'x' | 'y' | 'z';
  speed: number;
}

interface FloatingPickup {
  id: string;
  group: THREE.Group;
  baseY: number;
  phase: number;
}

interface SkyRocket {
  group: THREE.Group;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

interface ParticleState {
  points: THREE.Points;
  positions: Float32Array;
  velocities: Float32Array;
  mode: 'snow' | 'ember' | 'dust';
}

interface RadarState {
  x: number;
  z: number;
  yaw: number;
}

const _mouse = new THREE.Vector2();
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _euler = new THREE.Euler(0, 0, 0, 'YXZ');

const detectSoftwareWebGL = (): boolean => {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
};

function hitsCollider(x: number, z: number, radius: number, colliders: ColliderBox[]): boolean {
  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    if (
      x + radius > c.minX &&
      x - radius < c.maxX &&
      z + radius > c.minZ &&
      z - radius < c.maxZ
    ) {
      return true;
    }
  }
  return false;
}

function createWoodTexture(baseHex: string, grainHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = grainHex;
    for (let i = 0; i < 90; i++) {
      ctx.globalAlpha = 0.08 + (i % 5) * 0.03;
      ctx.lineWidth = 1 + (i % 3);
      ctx.beginPath();
      const y = (i / 90) * 512;
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(170, y + (i % 2 === 0 ? 1 : -1) * 14, 340, y - 10, 512, y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createMapTableTexture(regions: NationRegion[]): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0F141B';
    ctx.fillRect(0, 0, 1024, 512);

    ctx.strokeStyle = 'rgba(212,163,56,0.12)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= 1024; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 512);
      ctx.stroke();
    }
    for (let y = 0; y <= 512; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(1024, y);
      ctx.stroke();
    }

    ctx.fillStyle = '#252B34';
    ctx.strokeStyle = '#3E4654';
    ctx.lineWidth = 2;

    const polys: Array<Array<[number, number]>> = [
      [
        [65, 120],
        [210, 105],
        [285, 135],
        [270, 195],
        [235, 245],
        [195, 280],
        [145, 275],
        [110, 235],
        [75, 180],
      ],
      [
        [392, 162],
        [418, 158],
        [422, 196],
        [394, 200],
      ],
      [
        [418, 215],
        [442, 175],
        [495, 165],
        [535, 172],
        [535, 242],
        [495, 255],
        [445, 250],
        [415, 240],
      ],
      [
        [532, 140],
        [620, 108],
        [765, 105],
        [895, 128],
        [915, 175],
        [855, 205],
        [775, 212],
        [690, 222],
        [620, 235],
        [540, 232],
      ],
      [
        [535, 245],
        [635, 248],
        [652, 302],
        [585, 322],
        [545, 285],
      ],
      [
        [712, 218],
        [835, 212],
        [865, 245],
        [842, 295],
        [755, 305],
        [718, 265],
      ],
      [
        [885, 228],
        [908, 236],
        [902, 276],
        [882, 272],
      ],
    ];

    polys.forEach((pts) => {
      ctx.beginPath();
      pts.forEach(([x, y], idx) => {
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });

    const moscow = regions.find((r) => r.id === 'moscow');
    regions.forEach((r) => {
      if (moscow && (r.alignment === 'EASTERN_BLOC' || r.alignment === 'AT_WAR')) {
        ctx.strokeStyle = r.alignment === 'AT_WAR' ? '#F59E0B' : 'rgba(200,40,41,0.55)';
        ctx.lineWidth = r.alignment === 'AT_WAR' ? 2.5 : 1.5;
        ctx.beginPath();
        ctx.moveTo(moscow.x, moscow.y);
        ctx.lineTo(r.x, r.y);
        ctx.stroke();
      }
    });

    regions.forEach((r) => {
      const colorMap: Record<string, string> = {
        USSR_CORE: '#C82829',
        EASTERN_BLOC: '#E05A47',
        NEUTRAL: '#9CA3AF',
        WESTERN_ALLIANCE: '#4B7BEC',
        AT_WAR: '#F59E0B',
        NUCLEAR_DEVASTATION: '#7F1D1D',
      };
      ctx.fillStyle = colorMap[r.alignment] ?? '#9CA3AF';
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.id === 'moscow' ? 9 : 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0F141B';
      ctx.lineWidth = 2;
      ctx.stroke();
    });
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPlanBoardTexture(planPct: number, controlPct: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#EAE2D0';
    ctx.fillRect(0, 0, 512, 384);

    ctx.fillStyle = '#C82829';
    ctx.fillRect(0, 0, 512, 54);
    ctx.fillStyle = '#F7F4EC';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('GOSPLAN · FIVE-YEAR PLAN', 24, 36);

    ctx.fillStyle = '#1B1C20';
    ctx.font = 'bold 20px monospace';
    ctx.fillText(`QUOTA FULFILLMENT: ${planPct}%`, 28, 108);

    ctx.fillStyle = '#C8C0AE';
    ctx.fillRect(28, 126, 456, 28);
    ctx.fillStyle = '#C82829';
    ctx.fillRect(28, 126, Math.round((456 * Math.min(100, planPct)) / 100), 28);

    ctx.fillStyle = '#1B1C20';
    ctx.font = 'bold 20px monospace';
    ctx.fillText(`ABSOLUTE CONTROL: ${controlPct}%`, 28, 206);

    ctx.fillStyle = '#C8C0AE';
    ctx.fillRect(28, 224, 456, 28);
    ctx.fillStyle = '#9E7318';
    ctx.fillRect(28, 224, Math.round((456 * Math.min(100, controlPct)) / 100), 28);

    ctx.fillStyle = '#25272C';
    [70, 120, 95, 140].forEach((h, i) => {
      ctx.fillRect(40 + i * 112, 360 - h * 0.65, 68, h * 0.65);
    });
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface CityPalette {
  skyHex: number;
  pavingHex: string;
  groutHex: string;
  roadHex: string;
  wallA: string;
  wallB: string;
  trimHex: string;
  litHex: string;
  palaceTitle: string;
  palaceSub: string;
  propagandaTitle: string;
  propagandaSub: string;
}

function getCityPalette(locId: string, isIrradiated: boolean): CityPalette {
  if (isIrradiated) {
    return {
      skyHex: 0x26180f,
      pavingHex: '#332922',
      groutHex: '#1b1511',
      roadHex: '#201c1a',
      wallA: '#3d332d',
      wallB: '#2d2724',
      trimHex: '#574a40',
      litHex: '#ea580c',
      palaceTitle: 'CRISIS COMMAND PALACE',
      palaceSub: '5-ROOM WAR HQ & BUNKER',
      propagandaTitle: 'FALLOUT WARNING',
      propagandaSub: 'RADIATION ZONE',
    };
  }

  switch (locId) {
    case 'moscow':
      return {
        skyHex: 0x0f1624,
        pavingHex: '#4b4744',
        groutHex: '#292726',
        roadHex: '#1e2128',
        wallA: '#8b3a2e',
        wallB: '#b99c6b',
        trimHex: '#d4a338',
        litHex: '#ffd782',
        palaceTitle: 'GRAND KREMLIN PALACE',
        palaceSub: '5 HALLS · WAR ROOM · SILO',
        propagandaTitle: 'GLORY TO STALIN',
        propagandaSub: 'FIVE-YEAR PLAN TRIUMPH',
      };
    case 'gulag':
      return {
        skyHex: 0x1a2533,
        pavingHex: '#c6d1de',
        groutHex: '#8d9cae',
        roadHex: '#505b68',
        wallA: '#4e3b2e',
        wallB: '#3e4652',
        trimHex: '#7e8896',
        litHex: '#ffbe6b',
        palaceTitle: 'KOLYMA COMMAND HALL',
        palaceSub: '5 WINGS · DETENTION & QUOTA',
        propagandaTitle: 'LABOR REFORM',
        propagandaSub: 'KOLYMA SECTOR IV',
      };
    case 'magnitogorsk':
    case 'arzamas':
      return {
        skyHex: 0x181518,
        pavingHex: '#3d3a3c',
        groutHex: '#222023',
        roadHex: '#1a1b1f',
        wallA: '#5f3730',
        wallB: '#444b54',
        trimHex: '#94866b',
        litHex: '#ffaa55',
        palaceTitle: locId === 'arzamas' ? 'ARZAMAS ATOMIC PALACE' : 'URALS STEEL PALACE',
        palaceSub: '5-ROOM DIRECTORATE',
        propagandaTitle: 'IRON & ATOM',
        propagandaSub: 'SURPASS THE QUOTA',
      };
    case 'usa':
      return {
        skyHex: 0x0f1829,
        pavingHex: '#535862',
        groutHex: '#2c3038',
        roadHex: '#20242c',
        wallA: '#b9b4a8',
        wallB: '#5a6373',
        trimHex: '#dcd7c9',
        litHex: '#ffe39f',
        palaceTitle: 'GRAND CAPITOL PALACE',
        palaceSub: '5 WINGS · WAR ROOM · SENATE',
        propagandaTitle: 'ATLANTIC STANDOFF',
        propagandaSub: 'WASHINGTON SECTOR',
      };
    case 'uk':
      return {
        skyHex: 0x111926,
        pavingHex: '#4c4f57',
        groutHex: '#282a30',
        roadHex: '#1f2228',
        wallA: '#9a8c74',
        wallB: '#565c66',
        trimHex: '#cfc4af',
        litHex: '#ffd889',
        palaceTitle: 'WHITEHALL GRAND PALACE',
        palaceSub: '5 WINGS · IMPERIAL COMMAND',
        propagandaTitle: 'IRON CURTAIN',
        propagandaSub: 'LONDON EMBASSY',
      };
    case 'china':
    case 'korea':
    case 'japan':
      return {
        skyHex: 0x151926,
        pavingHex: '#4f4a49',
        groutHex: '#282628',
        roadHex: '#212228',
        wallA: '#8b2625',
        wallB: '#585b66',
        trimHex: '#d4a338',
        litHex: '#ffd780',
        palaceTitle: 'GREAT EASTERN PALACE',
        palaceSub: '5 HALLS · STRATEGIC COUNCIL',
        propagandaTitle: 'EASTERN SOLIDARITY',
        propagandaSub: 'PACIFIC FRONTIER',
      };
    case 'iran':
    case 'turkey':
      return {
        skyHex: 0x1c1d28,
        pavingHex: '#8d795b',
        groutHex: '#594b37',
        roadHex: '#332f2b',
        wallA: '#b79e79',
        wallB: '#8e7457',
        trimHex: '#d8c5a0',
        litHex: '#ffe099',
        palaceTitle: 'SOUTHERN GRAND PALACE',
        palaceSub: '5 HALLS · COMMAND & OIL',
        propagandaTitle: 'SOUTHERN FRONTIER',
        propagandaSub: 'OIL & STRAITS',
      };
    default:
      return {
        skyHex: 0x121926,
        pavingHex: '#4e5259',
        groutHex: '#2a2d33',
        roadHex: '#20232a',
        wallA: '#7d7367',
        wallB: '#555d69',
        trimHex: '#c2b8a3',
        litHex: '#ffd985',
        palaceTitle: 'CHANCELLERY PALACE',
        palaceSub: '5 HALLS · WAR & SECURITY',
        propagandaTitle: 'IRON FRONTIER',
        propagandaSub: 'WARSAW & ELBE',
      };
  }
}

export const KremlinOffice3D: React.FC<KremlinOffice3DProps> = ({
  currentLocationId,
  regions,
  worldNpcs,
  gulagInmates,
  worldPickups,
  collectedPickupIds,
  activeStrikes,
  nuclearWarheads,
  planProgressPct,
  globalTension,
  absoluteControl,
  onSelectStation,
  focusedStation,
  isModalOpen,
  controlPlatform,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [hoveredPrompt, setHoveredPrompt] = useState<InteractivePrompt | null>(null);
  const [currentBuilding, setCurrentBuilding] = useState<string | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [pointerLocked, setPointerLocked] = useState(false);
  const [radarState, setRadarState] = useState<RadarState>({ x: 0, z: 2.35, yaw: 0 });
  const [autoTouch, setAutoTouch] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia('(pointer: coarse)').matches ||
      navigator.maxTouchPoints > 0 ||
      window.innerWidth < 768
    );
  });

  const isTouchUI =
    controlPlatform === 'MOBILE' ? true : controlPlatform === 'PC' ? false : autoTouch;

  const onSelectRef = useRef(onSelectStation);
  onSelectRef.current = onSelectStation;

  const isModalOpenRef = useRef(isModalOpen);
  isModalOpenRef.current = isModalOpen;

  const isTouchUIRef = useRef(isTouchUI);
  isTouchUIRef.current = isTouchUI;

  const hoveredIdRef = useRef<string | null>(null);
  const joyVecRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const joyPointerIdRef = useRef<number | null>(null);
  const joyCenterRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const joyKnobRef = useRef<HTMLDivElement | null>(null);
  const triggerJumpRef = useRef<() => void>(() => {});
  const triggerInteractRef = useRef<() => void>(() => {});

  const currentLocRef = useRef(currentLocationId);
  currentLocRef.current = currentLocationId;

  const currentBuildingRef = useRef<string | null>(null);

  const stateDataRef = useRef({
    regions,
    worldNpcs,
    gulagInmates,
    worldPickups,
    collectedPickupIds,
    nuclearWarheads,
    planProgressPct,
    globalTension,
    absoluteControl,
  });
  stateDataRef.current = {
    regions,
    worldNpcs,
    gulagInmates,
    worldPickups,
    collectedPickupIds,
    nuclearWarheads,
    planProgressPct,
    globalTension,
    absoluteControl,
  };

  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const worldGroupRef = useRef<THREE.Group | null>(null);
  const raycastMeshesRef = useRef<THREE.Object3D[]>([]);
  const promptsMapRef = useRef<Map<string, InteractivePrompt>>(new Map());
  const animatedNpcsRef = useRef<Array<{ group: THREE.Group; phase: number }>>([]);
  const movingEntitiesRef = useRef<MovingEntity[]>([]);
  const movingVehiclesRef = useRef<MovingVehicle[]>([]);
  const spinnersRef = useRef<SpinnerItem[]>([]);
  const floatingPickupsRef = useRef<FloatingPickup[]>([]);
  const skyRocketsRef = useRef<SkyRocket[]>([]);
  const collidersRef = useRef<ColliderBox[]>([]);
  const interiorZonesRef = useRef<InteriorZone[]>([]);
  const particlesRef = useRef<ParticleState | null>(null);
  const isSoftwareGlRef = useRef(false);
  const spawnedStrikeIdsRef = useRef<Set<string>>(new Set());

  const locResourcesRef = useRef<{
    geos: THREE.BufferGeometry[];
    mats: THREE.Material[];
    texs: THREE.Texture[];
  }>({ geos: [], mats: [], texs: [] });

  const mapMeshMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const planBoardMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const nukeLampMatRef = useRef<THREE.MeshStandardMaterial | null>(null);

  const cameraTargetRef = useRef<{
    pos: THREE.Vector3;
    yaw: number;
    pitch: number;
    active: boolean;
  }>({
    pos: new THREE.Vector3(0, 1.56, 2.35),
    yaw: 0,
    pitch: -0.18,
    active: false,
  });

  const resetPlayerSpawnRef = useRef<(locId: string) => void>(() => {});
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);

  const rebuildWorldLocation = () => {
    const scene = sceneRef.current;
    const renderer = rendererRef.current;
    const worldGroup = worldGroupRef.current;
    if (!scene || !renderer || !worldGroup) return;

    while (worldGroup.children.length > 0) {
      worldGroup.remove(worldGroup.children[0]);
    }
    locResourcesRef.current.geos.forEach((g) => g.dispose());
    locResourcesRef.current.mats.forEach((m) => m.dispose());
    locResourcesRef.current.texs.forEach((t) => t.dispose());
    locResourcesRef.current = { geos: [], mats: [], texs: [] };

    raycastMeshesRef.current = [];
    promptsMapRef.current.clear();
    animatedNpcsRef.current = [];
    movingEntitiesRef.current = [];
    movingVehiclesRef.current = [];
    spinnersRef.current = [];
    floatingPickupsRef.current = [];
    skyRocketsRef.current = [];
    collidersRef.current = [];
    interiorZonesRef.current = [];
    particlesRef.current = null;
    mapMeshMatRef.current = null;
    planBoardMatRef.current = null;
    nukeLampMatRef.current = null;
    currentBuildingRef.current = null;
    setCurrentBuilding(null);

    const tracker: ResourceTracker = {
      trackGeo: <T extends THREE.BufferGeometry>(g: T): T => {
        locResourcesRef.current.geos.push(g);
        return g;
      },
      trackMat: <T extends THREE.Material>(m: T): T => {
        locResourcesRef.current.mats.push(m);
        return m;
      },
      trackTex: <T extends THREE.Texture>(t: T): T => {
        locResourcesRef.current.texs.push(t);
        return t;
      },
    };
    const { trackGeo, trackMat, trackTex } = tracker;

    const registerInteractable = (
      id: string,
      label: string,
      hint: string,
      obj: THREE.Object3D
    ) => {
      promptsMapRef.current.set(id, { id, label, hint });
      obj.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          child.userData.stationId = id;
          raycastMeshesRef.current.push(child);
        }
      });
    };

    const {
      regions: curRegions,
      worldNpcs: curNpcs,
      gulagInmates: curInmates,
      worldPickups: curPickups,
      collectedPickupIds: curCollectedIds,
      nuclearWarheads: curWarheads,
      planProgressPct: curPlanPct,
      absoluteControl: curControl,
    } = stateDataRef.current;

    const locId = currentLocRef.current;
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const usePointLights = !isSoftwareGlRef.current;

    const darkOakTex = trackTex(createWoodTexture('#2e1c14', '#1a0e09'));
    darkOakTex.anisotropy = maxAniso;
    const matOak = trackMat(
      new THREE.MeshStandardMaterial({ map: darkOakTex, roughness: 0.48, metalness: 0.08 })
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

    if (locId === 'office') {
      // --- 5-ROOM WALKABLE KREMLIN PALACE WING ---
      scene.background = new THREE.Color(0x0b0c10);
      scene.fog = new THREE.FogExp2(0x0b0c10, 0.026);

      const mapTex = trackTex(createMapTableTexture(curRegions));
      mapTex.anisotropy = maxAniso;
      const planTex = trackTex(createPlanBoardTexture(curPlanPct, curControl));
      planTex.anisotropy = maxAniso;

      const built = buildKremlinPalaceInterior(
        tracker,
        collidersRef.current,
        worldGroup,
        registerInteractable,
        {
          woodTex: darkOakTex,
          mapTex,
          planTex,
          nuclearWarheads: curWarheads,
          enablePointLights: usePointLights,
        }
      );

      interiorZonesRef.current = built.result.interiorZones;
      spinnersRef.current = built.result.spinners;
      animatedNpcsRef.current = built.result.animatedNpcs;
      mapMeshMatRef.current = built.mapMat;
      planBoardMatRef.current = built.planMat;
      nukeLampMatRef.current = built.nukeLampMat;
    } else if (locId === 'bunker') {
      // --- 5-ROOM DEEP UNDERGROUND NUCLEAR COMMAND BUNKER (OBJECT-42) ---
      scene.background = new THREE.Color(0x0c0f14);
      scene.fog = new THREE.FogExp2(0x0c0f14, 0.024);

      const mapTex = trackTex(createMapTableTexture(curRegions));
      mapTex.anisotropy = maxAniso;
      const planTex = trackTex(createPlanBoardTexture(curPlanPct, curControl));
      planTex.anisotropy = maxAniso;

      const localNpcs = curNpcs.filter((n) => n.locationId === 'bunker' && !n.sentToGulag);
      const built = buildUndergroundBunker(
        tracker,
        collidersRef.current,
        worldGroup,
        registerInteractable,
        {
          mapTex,
          planTex,
          localNpcs,
          nuclearWarheads: curWarheads,
          enablePointLights: usePointLights,
        }
      );

      interiorZonesRef.current = built.interiorZones;
      spinnersRef.current = built.spinners;
      animatedNpcsRef.current = built.animatedNpcs;

      // Subtle cryogenic steam / dust particles inside missile silo bay
      const pCount = isSoftwareGlRef.current ? 100 : 220;
      const positions = new Float32Array(pCount * 3);
      const velocities = new Float32Array(pCount * 3);
      for (let i = 0; i < pCount; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 38;
        positions[i * 3 + 1] = Math.random() * 4.2 + 0.2;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 30;
        velocities[i * 3] = (Math.random() - 0.5) * 0.35;
        velocities[i * 3 + 1] = 0.25 + Math.random() * 0.55;
        velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.35;
      }
      const pGeo = trackGeo(new THREE.BufferGeometry());
      pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const pMat = trackMat(
        new THREE.PointsMaterial({
          color: 0xa7f3d0,
          size: 0.11,
          transparent: true,
          opacity: 0.48,
        })
      );
      const points = new THREE.Points(pGeo, pMat);
      worldGroup.add(points);
      particlesRef.current = { points, positions, velocities, mode: 'ember' };
    } else {
      // --- MASSIVE 260m x 260m LIVELY OPEN-WORLD CITY / ZONE ---
      const regionInfo = curRegions.find((r) => r.id === locId);
      const isIrradiated = Boolean(
        regionInfo &&
          (regionInfo.radiationLevel >= 50 || regionInfo.alignment === 'NUCLEAR_DEVASTATION')
      );

      const pal = getCityPalette(locId, isIrradiated);
      scene.background = new THREE.Color(pal.skyHex);
      scene.fog = new THREE.FogExp2(pal.skyHex, 0.0068);

      const groundTex = trackTex(
        createRoadAndPlazaTexture(pal.pavingHex, pal.groutHex, pal.roadHex)
      );
      groundTex.anisotropy = maxAniso;
      const groundMat = trackMat(
        new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.84, metalness: 0.06 })
      );
      const ground = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(260, 260)), groundMat);
      ground.rotation.x = -Math.PI / 2;
      ground.receiveShadow = true;
      worldGroup.add(ground);

      // Intersecting North-South Southward Avenue & West/East District Paving
      const roadStripMat = trackMat(
        new THREE.MeshStandardMaterial({ color: pal.roadHex, roughness: 0.88 })
      );
      const southAve = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(18, 114)), roadStripMat);
      southAve.rotation.x = -Math.PI / 2;
      southAve.position.set(0, 0.015, 74);
      worldGroup.add(southAve);

      // --- 1) MONUMENTAL 5-ROOM WALK-IN GRAND PALACE COMPLEX (x=0, z=-29) ---
      const palace = buildGrandPalaceComplex(tracker, collidersRef.current, {
        x: 0,
        z: -29,
        wallHex: pal.wallA,
        trimHex: pal.trimHex,
        signTitle: pal.palaceTitle,
        signSubtitle: pal.palaceSub,
        enablePointLights: usePointLights,
      });
      worldGroup.add(palace.group);

      interiorZonesRef.current.push(
        { name: `${pal.palaceTitle} · WAR ROTUNDA`, minX: -6.5, maxX: 6.5, minZ: -42, maxZ: -16 },
        { name: `${pal.palaceTitle} · SUPREME SOVIET HALL`, minX: -17, maxX: -6.5, minZ: -30.5, maxZ: -16 },
        { name: `${pal.palaceTitle} · GOSPLAN & CABINET`, minX: 6.5, maxX: 17, minZ: -30.5, maxZ: -16 },
        { name: `${pal.palaceTitle} · MVD DETENTION WING`, minX: -17, maxX: -6.5, minZ: -42, maxZ: -30.5 },
        { name: `${pal.palaceTitle} · ARMORY & BUNKER HATCH`, minX: 6.5, maxX: 17, minZ: -42, maxZ: -30.5 }
      );

      registerInteractable(
        'MAP',
        'Grand Palace Strategic Map Table',
        'Open world war & target map',
        palace.terminalMap
      );
      registerInteractable(
        'LAWS',
        'Supreme Soviet Assembly Lectern',
        'Enact or repeal state laws',
        palace.terminalLaws
      );
      registerInteractable(
        'PLAN',
        'Gosplan Production Desk',
        'Adjust Five-Year Plan quotas',
        palace.terminalPlan
      );
      registerInteractable(
        'POLITICS',
        'Politburo Radio & Purge Desk',
        'Manage internal purges & propaganda',
        palace.terminalPolitics
      );
      registerInteractable(
        'GULAG',
        'MVD Detention & Gulag Manifest',
        'Inspect deported prisoners & labor',
        palace.terminalGulag
      );
      registerInteractable(
        'NUKE',
        'Palace Strategic Armory Terminal',
        'Arm warheads & authorize nuclear strikes',
        palace.terminalNuke
      );
      registerInteractable(
        'ENTER_BUNKER',
        'Bunker-42 Subterranean Lift',
        'Descend into the 5-room Deep Nuclear Bunker',
        palace.bunkerHatch
      );

      // In Moscow: Private Kremlin Study Doorway inside Back of Central Rotunda
      if (locId === 'moscow') {
        const innerDoor = new THREE.Group();
        innerDoor.position.set(0, 0, -41.4);
        const idFrame = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(2.4, 3.3, 0.18)),
          matBrass
        );
        idFrame.position.y = 1.65;
        const idLeaf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.0, 3.05, 0.2)), matOak);
        idLeaf.position.y = 1.525;
        const idSignTex = trackTex(
          createPropagandaSignTexture('STALIN STUDY', 'ENTER 5-ROOM OFFICE')
        );
        const idSign = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(2.5, 0.55, 0.08)),
          trackMat(new THREE.MeshStandardMaterial({ map: idSignTex, emissive: 0x3b1212 }))
        );
        idSign.position.set(0, 3.65, 0.14);
        innerDoor.add(idFrame, idLeaf, idSign);
        worldGroup.add(innerDoor);
        registerInteractable(
          'ENTER_OFFICE',
          'Kremlin Private Command Wing',
          'Return inside to Stalin’s 5-room Kremlin Palace Wing',
          innerDoor
        );
      }

      // --- 2) WALK-IN REINFORCED CONCRETE MILITARY BUNKER (x=-30, z=-22) ---
      const surfaceBunker = buildSurfaceBunkerComplex(tracker, collidersRef.current, {
        x: -30,
        z: -22,
        enablePointLight: usePointLights,
      });
      worldGroup.add(surfaceBunker.group);
      interiorZonesRef.current.push({
        name: 'OBJEKT-42 MILITARY SURFACE BUNKER',
        minX: -37,
        maxX: -23,
        minZ: -28,
        maxZ: -16,
      });
      spinnersRef.current.push({ obj: surfaceBunker.radarDish, axis: 'y', speed: 0.7 });
      registerInteractable(
        'NUKE',
        'Surface Bunker Strike Console',
        'Arm warheads & launch nuclear strikes',
        surfaceBunker.terminalNuke
      );
      registerInteractable(
        'ENTER_BUNKER',
        'Bunker-42 Blast Lift Door',
        'Enter the 5-room Deep Underground Nuclear Bunker',
        surfaceBunker.bunkerDoor
      );

      // --- 3) WALK-IN PRAVDA & RADIO HALL (South-East x=20, z=22) ---
      const radioHall = buildEnterableBuilding(tracker, collidersRef.current, {
        x: 20,
        z: 22,
        width: 14,
        depth: 12,
        height: 4.8,
        doorFacing: 'back',
        wallHex: pal.wallB,
        trimHex: pal.trimHex,
        signTitle: 'PRAVDA & RADIO',
        signSubtitle: 'PROPAGANDA & DISPATCH',
        interiorKind: 'MINISTRY',
        enablePointLight: usePointLights,
      });
      worldGroup.add(radioHall.group);
      interiorZonesRef.current.push({
        name: 'PRAVDA & STATE RADIO HALL',
        minX: 13,
        maxX: 27,
        minZ: 16,
        maxZ: 28,
      });
      registerInteractable(
        'POLITICS',
        'Radio Moscow Broadcast Desk',
        'Launch propaganda campaigns & purge rivals',
        radioHall.terminalGroup
      );

      const quarterBellStand = new THREE.Group();
      quarterBellStand.position.set(16.0, 0, 24.5);
      const qPed = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.34, 1.0, 12)), matOak);
      qPed.position.y = 0.5;
      const qBell = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.18, 14, 12, 0, Math.PI * 2, 0, Math.PI / 2)),
        matBrass
      );
      qBell.position.y = 1.04;
      quarterBellStand.add(qPed, qBell);
      worldGroup.add(quarterBellStand);
      registerInteractable(
        'ADVANCE',
        'Quarter Dispatch Bell',
        'Advance simulation to next quarter',
        quarterBellStand
      );

      // --- 4) WALK-IN REGIONAL COMBINE / GARRISON ANNEX (North-East x=30, z=-22) ---
      const eastAnnex = buildEnterableBuilding(tracker, collidersRef.current, {
        x: 30,
        z: -22,
        width: 13,
        depth: 12,
        height: 4.8,
        doorFacing: 'front',
        wallHex: pal.wallB,
        trimHex: pal.trimHex,
        signTitle: locId === 'gulag' ? 'TIMBER MILL HQ' : 'STATE COMBINE',
        signSubtitle: 'STEEL & RESOURCE DEPOT',
        interiorKind: 'FACTORY',
        enablePointLight: usePointLights,
      });
      worldGroup.add(eastAnnex.group);
      interiorZonesRef.current.push({
        name: locId === 'gulag' ? 'KOLYMA TIMBER MILL' : 'STATE INDUSTRIAL COMBINE',
        minX: 23.5,
        maxX: 36.5,
        minZ: -28,
        maxZ: -16,
      });
      registerInteractable(
        'PLAN',
        'Regional Combine Quota Desk',
        'Adjust Five-Year Plan sector allocations',
        eastAnnex.terminalGroup
      );

      // --- 5) TIERED STALINIST SKYLINE OR SIBERIAN FOREST ---
      if (locId === 'gulag') {
        const pineMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1b3324, roughness: 0.9 }));
        const snowCapMat = trackMat(
          new THREE.MeshStandardMaterial({ color: 0xdce5f0, roughness: 0.88 })
        );
        for (let i = 0; i < 44; i++) {
          const angle = (i / 44) * Math.PI * 2;
          const dist = 42 + (i % 4) * 5.0;
          const tx = Math.cos(angle) * dist;
          const tz = Math.sin(angle) * dist;
          const tree = new THREE.Group();
          tree.position.set(tx, 0, tz);
          const trunk = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.22, 0.32, 3.0, 8)),
            matOak
          );
          trunk.position.y = 1.5;
          const b1 = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.9, 4.4, 8)), pineMat);
          b1.position.y = 4.2;
          const b2 = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.3, 3.2, 8)), snowCapMat);
          b2.position.y = 6.2;
          tree.add(trunk, b1, b2);
          worldGroup.add(tree);
        }

        const timberMat = trackMat(
          new THREE.MeshStandardMaterial({ color: 0x4b382a, roughness: 0.88 })
        );
        [
          [-38, -36],
          [38, -36],
          [-38, 34],
          [38, 34],
        ].forEach(([wx, wz]) => {
          const tower = new THREE.Group();
          tower.position.set(wx, 0, wz);
          const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.6, 8.6, 1.6)), timberMat);
          post.position.y = 4.3;
          const cabin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.5, 2.2, 3.5)), timberMat);
          cabin.position.y = 9.4;
          const roof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.7, 1.6, 4)), matSteel);
          roof.position.y = 11.3;
          roof.rotation.y = Math.PI / 4;
          tower.add(post, cabin, roof);
          worldGroup.add(tower);
        });

        curInmates.slice(0, 14).forEach((_, idx) => {
          const row = Math.floor(idx / 5);
          const col = idx % 5;
          const { group, legs, arms } = buildCharacterMesh(tracker, 0x4b5563, 0x374151, false);
          group.position.set(-24 + col * 4.0, 0, 19 + row * 3.5);
          worldGroup.add(group);
          animatedNpcsRef.current.push({ group, phase: idx * 1.1 });
          if (idx % 2 === 0) {
            movingEntitiesRef.current.push({
              group,
              legs,
              arms,
              axis: 'x',
              min: -26 + col * 3.2,
              max: -20 + col * 3.2,
              speed: 0.8,
              dir: idx % 4 === 0 ? 1 : -1,
              phase: idx * 0.9,
            });
          }
        });
      } else {
        const urbanBlocks: Array<{
          x: number;
          z: number;
          w: number;
          h: number;
          d: number;
          wall: string;
          floors: number;
          cols: number;
          spire?: boolean;
          tiered?: boolean;
        }> = [
          // Towering Stalinist Seven-Sisters Skyscrapers on skyline corners
          { x: -48, z: -24, w: 12, h: 20, d: 12, wall: pal.wallA, floors: 6, cols: 4, tiered: true },
          { x: 47, z: -24, w: 12, h: 22, d: 12, wall: pal.wallB, floors: 7, cols: 4, tiered: true },
          { x: -46, z: 24, w: 12, h: 19, d: 12, wall: pal.wallB, floors: 6, cols: 4, tiered: true },
          { x: 42, z: 24, w: 12, h: 21, d: 12, wall: pal.wallA, floors: 7, cols: 4, tiered: true },
          // North Skyline behind Palace
          { x: -38, z: -48, w: 14, h: 24, d: 12, wall: pal.wallB, floors: 7, cols: 5, spire: true },
          { x: -20, z: -50, w: 13, h: 21, d: 12, wall: pal.wallA, floors: 6, cols: 4 },
          { x: 20, z: -50, w: 13, h: 22, d: 12, wall: pal.wallB, floors: 6, cols: 4 },
          { x: 38, z: -48, w: 14, h: 26, d: 12, wall: pal.wallA, floors: 8, cols: 5, tiered: true },
          // South Skyline
          { x: -34, z: 45, w: 14, h: 22, d: 12, wall: pal.wallA, floors: 7, cols: 5 },
          { x: -12, z: 45, w: 14, h: 19, d: 12, wall: pal.wallB, floors: 6, cols: 4, spire: true },
          { x: 12, z: 45, w: 14, h: 24, d: 12, wall: pal.wallA, floors: 7, cols: 5, tiered: true },
          { x: 34, z: 45, w: 14, h: 20, d: 12, wall: pal.wallB, floors: 6, cols: 4 },
          // Outer East & West Avenue Ends (260m Mega-Boulevard Horizon)
          { x: -62, z: -42, w: 12, h: 28, d: 12, wall: pal.wallA, floors: 8, cols: 4, tiered: true },
          { x: 62, z: -42, w: 12, h: 29, d: 12, wall: pal.wallB, floors: 8, cols: 4, tiered: true },
          { x: -86, z: -32, w: 14, h: 32, d: 14, wall: pal.wallB, floors: 9, cols: 5, spire: true },
          { x: 86, z: -32, w: 14, h: 34, d: 14, wall: pal.wallA, floors: 9, cols: 5, spire: true },
          { x: -86, z: 46, w: 14, h: 26, d: 14, wall: pal.wallA, floors: 8, cols: 5 },
          { x: 86, z: 46, w: 14, h: 28, d: 14, wall: pal.wallB, floors: 8, cols: 5 },
          { x: -34, z: 76, w: 15, h: 27, d: 14, wall: pal.wallB, floors: 8, cols: 5, tiered: true },
          { x: 34, z: 76, w: 15, h: 29, d: 14, wall: pal.wallA, floors: 8, cols: 5, tiered: true },
          { x: -64, z: 78, w: 14, h: 24, d: 14, wall: pal.wallA, floors: 7, cols: 4 },
          { x: 64, z: 78, w: 14, h: 25, d: 14, wall: pal.wallB, floors: 7, cols: 4 },
        ];

        urbanBlocks.forEach((b) => {
          const mesh = buildDetailedCityBuilding(
            tracker,
            b.w,
            b.h,
            b.d,
            b.wall,
            pal.trimHex,
            pal.litHex,
            b.floors,
            b.cols,
            Boolean(b.spire),
            Boolean(b.tiered)
          );
          mesh.position.set(b.x, 0, b.z);
          worldGroup.add(mesh);
          collidersRef.current.push({
            minX: b.x - b.w / 2 - 0.3,
            maxX: b.x + b.w / 2 + 0.3,
            minZ: b.z - b.d / 2 - 0.3,
            maxZ: b.z + b.d / 2 + 0.3,
          });
        });
      }

      // --- 6) MONUMENTAL REGIONAL LANDMARKS ---
      if (locId === 'moscow') {
        // Towering Kremlin Brick Battlements & Spasskaya Tower rising behind Grand Palace (z=-47)
        const brickMat = trackMat(
          new THREE.MeshStandardMaterial({ color: 0x732320, roughness: 0.85 })
        );
        const wallL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(22, 10, 2.2)), brickMat);
        wallL.position.set(-18, 5, -47);
        const wallR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(22, 10, 2.2)), brickMat);
        wallR.position.set(18, 5, -47);
        const tower = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.4, 22, 6.4)), brickMat);
        tower.position.set(0, 11, -47);
        const spireMat = trackMat(
          new THREE.MeshStandardMaterial({ color: 0x1b4332, roughness: 0.6 })
        );
        const spire = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(3.4, 9.5, 4)), spireMat);
        spire.position.set(0, 26.75, -47);
        spire.rotation.y = Math.PI / 4;
        const starMat = trackMat(
          new THREE.MeshStandardMaterial({
            color: 0xef4444,
            emissive: 0xdc2626,
            emissiveIntensity: 2.4,
          })
        );
        const star = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(1.1, 0)), starMat);
        star.position.set(0, 32.5, -47);
        worldGroup.add(wallL, wallR, tower, spire, star);

        // St. Basil's Onion-Dome Cathedral on South Ceremonial Plaza (x=-22, z=24)
        const domeColors = [0xc82829, 0xd4a338, 0x2563eb, 0x10b981];
        const cathGroup = new THREE.Group();
        cathGroup.position.set(-22, 0, 24);
        const cBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.5, 6.5, 7.5)), brickMat);
        cBase.position.y = 3.25;
        cathGroup.add(cBase);
        [
          [-2.2, -2.2],
          [2.2, -2.2],
          [-2.2, 2.2],
          [2.2, 2.2],
        ].forEach(([dx, dz], idx) => {
          const drum = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(1.1, 1.1, 4.4, 10)),
            brickMat
          );
          drum.position.set(dx, 8.5, dz);
          const domeMat = trackMat(
            new THREE.MeshStandardMaterial({ color: domeColors[idx], roughness: 0.35 })
          );
          const onion = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(1.4, 14, 12)), domeMat);
          onion.position.set(dx, 11.2, dz);
          cathGroup.add(drum, onion);
        });
        worldGroup.add(cathGroup);
        collidersRef.current.push({ minX: -26.2, maxX: -17.8, minZ: 19.8, maxZ: 28.2 });

        // Lenin's Mausoleum on South Plaza (x=-5, z=23)
        const mausoleum = new THREE.Group();
        mausoleum.position.set(-5, 0, 23);
        const step1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.5, 1.7, 5.4)), matCrimson);
        step1.position.y = 0.85;
        const step2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.0, 1.4, 3.8)), matSteel);
        step2.position.y = 2.4;
        mausoleum.add(step1, step2);
        worldGroup.add(mausoleum);
        collidersRef.current.push({ minX: -9.4, maxX: -0.6, minZ: 20.1, maxZ: 25.9 });
      } else if (locId === 'usa') {
        const marbleMat = trackMat(
          new THREE.MeshStandardMaterial({ color: 0xdcdad2, roughness: 0.5 })
        );
        const obelisk = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.8, 1.8, 28, 4)),
          marbleMat
        );
        obelisk.position.set(-14, 14, 24);
        obelisk.rotation.y = Math.PI / 4;
        worldGroup.add(obelisk);
        collidersRef.current.push({ minX: -16.2, maxX: -11.8, minZ: 21.8, maxZ: 26.2 });
      } else if (locId === 'uk') {
        const stoneMat = trackMat(
          new THREE.MeshStandardMaterial({ color: 0x8b7d65, roughness: 0.72 })
        );
        const clockTower = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(4.4, 24, 4.4)),
          stoneMat
        );
        clockTower.position.set(-12, 12, 24);
        const spire = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.8, 6.8, 4)), matSteel);
        spire.position.set(-12, 27.4, 24);
        spire.rotation.y = Math.PI / 4;
        const clockFace = new THREE.Mesh(
          trackGeo(new THREE.CircleGeometry(1.4, 16)),
          trackMat(
            new THREE.MeshStandardMaterial({
              color: 0xfef3c7,
              emissive: 0xfde68a,
              emissiveIntensity: 1.0,
            })
          )
        );
        clockFace.position.set(-12, 19.8, 21.75);
        clockFace.rotation.y = Math.PI;
        worldGroup.add(clockTower, spire, clockFace);
        collidersRef.current.push({ minX: -14.5, maxX: -9.5, minZ: 21.5, maxZ: 26.5 });
      } else if (locId === 'magnitogorsk' || locId === 'arzamas') {
        const furnace = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(2.9, 3.8, 17, 14)),
          matSteel
        );
        furnace.position.set(-15, 8.5, 24);
        const stack = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(1.1, 1.4, 24, 12)),
          matCrimson
        );
        stack.position.set(-6, 12, 24);
        worldGroup.add(furnace, stack);
        collidersRef.current.push({ minX: -18.5, maxX: -11.5, minZ: 20.5, maxZ: 27.5 });
      } else if (locId !== 'gulag') {
        const archMat = trackMat(
          new THREE.MeshStandardMaterial({ color: pal.wallA, roughness: 0.65 })
        );
        const gateL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 8.0, 2.6)), archMat);
        gateL.position.set(-14, 4.0, 23);
        const gateR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 8.0, 2.6)), archMat);
        gateR.position.set(-6, 4.0, 23);
        const lintel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(12.5, 2.5, 2.8)), archMat);
        lintel.position.set(-10, 9.25, 23);
        worldGroup.add(gateL, gateR, lintel);
        collidersRef.current.push({ minX: -15.5, maxX: -12.5, minZ: 21.5, maxZ: 24.5 });
        collidersRef.current.push({ minX: -7.5, maxX: -4.5, minZ: 21.5, maxZ: 24.5 });
      }

      // Sweeping Night Searchlight Beams behind Palace
      if (locId === 'moscow' || locId === 'gulag' || locId === 'usa') {
        const beamMat = trackMat(
          new THREE.MeshBasicMaterial({
            color: 0xfef3c7,
            transparent: true,
            opacity: 0.08,
            depthWrite: false,
          })
        );
        [-22, 22].forEach((bx, idx) => {
          const rig = new THREE.Group();
          rig.position.set(bx, 0.5, -45);
          const cone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(4.5, 42, 12, 1, true)), beamMat);
          cone.position.y = 21;
          cone.rotation.z = idx === 0 ? -0.35 : 0.35;
          rig.add(cone);
          worldGroup.add(rig);
          spinnersRef.current.push({ obj: rig, axis: 'y', speed: idx === 0 ? 0.32 : -0.28 });
        });
      }

      if (isIrradiated) {
        const crater = new THREE.Mesh(
          trackGeo(new THREE.RingGeometry(2.4, 5.2, 22)),
          trackMat(
            new THREE.MeshStandardMaterial({
              color: 0x7c2d12,
              emissive: 0xea580c,
              emissiveIntensity: 1.35,
              roughness: 0.9,
            })
          )
        );
        crater.rotation.x = -Math.PI / 2;
        crater.position.set(-22, 0.04, 18);
        worldGroup.add(crater);
      }

      // --- 7) STREETLAMPS & PROPAGANDA BILLBOARDS ---
      const lampGlobeMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xfef3c7,
          emissive: 0xffcf70,
          emissiveIntensity: 2.0,
        })
      );
      [-44, -30, -14, 14, 30, 44].forEach((lx) => {
        [-11.8, 11.8].forEach((lz) => {
          const pole = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.08, 0.12, 4.5, 8)),
            matSteel
          );
          pole.position.set(lx, 2.25, lz);
          const globe = new THREE.Mesh(
            trackGeo(new THREE.SphereGeometry(0.25, 10, 10)),
            lampGlobeMat
          );
          globe.position.set(lx, 4.65, lz);
          worldGroup.add(pole, globe);
        });
      });

      const billTex = trackTex(
        createPropagandaSignTexture(pal.propagandaTitle, pal.propagandaSub)
      );
      const billMat = trackMat(
        new THREE.MeshStandardMaterial({
          map: billTex,
          emissive: 0x3b1212,
          emissiveIntensity: 0.65,
          roughness: 0.45,
        })
      );
      [
        { x: -32, z: 14.2, ry: 0.28 },
        { x: 35, z: -14.2, ry: -0.25 },
      ].forEach((bb) => {
        const board = new THREE.Group();
        board.position.set(bb.x, 0, bb.z);
        board.rotation.y = bb.ry;
        const postL = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.1, 0.1, 4.2, 8)), matSteel);
        postL.position.set(-1.9, 2.1, 0);
        const postR = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.1, 0.1, 4.2, 8)), matSteel);
        postR.position.set(1.9, 2.1, 0);
        const panel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.6, 2.3, 0.16)), billMat);
        panel.position.set(0, 3.6, 0);
        board.add(postL, postR, panel);
        worldGroup.add(board);
      });

      // --- 8) STATE ARMORED CONVOY ON SOUTH CURB ---
      const convoyGroup = buildVehicleMesh(tracker, 0x111318, false);
      convoyGroup.position.set(-7.5, 0, 14.0);
      convoyGroup.rotation.y = Math.PI / 2;
      worldGroup.add(convoyGroup);
      collidersRef.current.push({ minX: -10.2, maxX: -4.8, minZ: 12.8, maxZ: 15.2 });
      registerInteractable(
        'OPEN_TRAVEL',
        'State Armored Convoy',
        'Travel to any nation, Bunker-42, Gulag, or return to Moscow',
        convoyGroup
      );

      // --- 9) MOVING BOULEVARD TRAFFIC ---
      const vehicleConfigs: Array<{
        x: number;
        z: number;
        dir: 1 | -1;
        speed: number;
        color: number;
        isTruck: boolean;
      }> = [
        { x: -45, z: 5.2, dir: 1, speed: 9.2, color: 0x161922, isTruck: false },
        { x: -8, z: 5.2, dir: 1, speed: 7.4, color: 0x3b4432, isTruck: true },
        { x: 32, z: 5.2, dir: 1, speed: 8.6, color: 0x262b36, isTruck: false },
        { x: 42, z: -5.2, dir: -1, speed: 9.5, color: 0x14171f, isTruck: false },
        { x: -16, z: -5.2, dir: -1, speed: 7.1, color: 0x424a38, isTruck: true },
      ];
      vehicleConfigs.forEach((vc) => {
        const vGroup = buildVehicleMesh(tracker, vc.color, vc.isTruck);
        vGroup.position.set(vc.x, 0, vc.z);
        vGroup.rotation.y = vc.dir === 1 ? Math.PI / 2 : -Math.PI / 2;
        worldGroup.add(vGroup);
        movingVehiclesRef.current.push({ group: vGroup, speed: vc.speed, dir: vc.dir });
      });

      // --- 10) WALKING CITIZENS & PATROLS ---
      const citizenCoats = [0x2a313d, 0x3f3632, 0x334139, 0x1f242d, 0x4b423b];
      for (let i = 0; i < 20; i++) {
        const isOfficer = i % 4 === 0;
        const coat = isOfficer ? 0x364532 : citizenCoats[i % citizenCoats.length];
        const hat = isOfficer ? 0x7c1718 : 0x1e222a;
        const { group, legs, arms } = buildCharacterMesh(tracker, coat, hat, isOfficer);
        const onNorth = i % 2 === 0;
        const zPos = onNorth ? -12.15 : 13.0 + (i % 3) * 0.7;
        const startX = -44 + i * 4.4;
        group.position.set(startX, 0, zPos);
        worldGroup.add(group);
        movingEntitiesRef.current.push({
          group,
          legs,
          arms,
          axis: 'x',
          min: Math.max(-52, startX - 16),
          max: Math.min(52, startX + 16),
          speed: isOfficer ? 2.15 : 1.6 + (i % 3) * 0.25,
          dir: i % 3 === 0 ? -1 : 1,
          phase: i * 0.85,
        });
      }

      // --- 11) INTERACTIVE NAMED WORLD NPCS ---
      const localNpcs = curNpcs.filter((n) => n.locationId === locId && !n.sentToGulag);
      localNpcs.forEach((npc, idx) => {
        const isOfficer = npc.role === 'Officer';
        const coatHex = isOfficer
          ? 0x3b4d36
          : npc.role === 'Dissident' || npc.role === 'Spy'
            ? 0x563932
            : npc.role === 'Diplomat'
              ? 0x1c2536
              : 0x374151;
        const hatHex = isOfficer ? 0x8b1e1e : 0x1b1f27;

        const { group: npcGroup } = buildCharacterMesh(tracker, coatHex, hatHex, isOfficer);
        npcGroup.position.set(npc.x, 0, npc.z);
        npcGroup.lookAt(0, 0, npc.z > 0 ? 0 : 12);
        worldGroup.add(npcGroup);

        animatedNpcsRef.current.push({ group: npcGroup, phase: idx * 1.7 });
        registerInteractable(
          `NPC:${npc.id}`,
          `${npc.name} (${npc.role})`,
          `${npc.title} · Click or press E to interrogate or send to Gulag`,
          npcGroup
        );
      });

      // --- 11B) WEST RED ARMY TANK GARRISON & EAST RAIL FREIGHT YARD ---
      const oliveMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b4932, roughness: 0.72 }));
      const trackSteelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x323842, roughness: 0.38, metalness: 0.85 }));

      // West Tank Yard (x=-74..-62, z=18..36)
      [
        { tx: -74, tz: 28 },
        { tx: -62, tz: 28 },
      ].forEach(({ tx, tz }) => {
        const tank = new THREE.Group();
        tank.position.set(tx, 0, tz);
        const treadL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.9, 0.75, 4.6)), trackSteelMat);
        treadL.position.set(-1.15, 0.375, 0);
        const treadR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.9, 0.75, 4.6)), trackSteelMat);
        treadR.position.set(1.15, 0.375, 0);
        const hull = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1, 0.9, 4.2)), oliveMat);
        hull.position.y = 0.95;
        const turret = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.85, 1.05, 0.75, 12)), oliveMat);
        turret.position.set(0, 1.72, -0.2);
        const barrel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 3.2, 10)), trackSteelMat);
        barrel.rotation.x = Math.PI / 2;
        barrel.position.set(0, 1.75, 1.8);
        tank.add(treadL, treadR, hull, turret, barrel);
        worldGroup.add(tank);
        collidersRef.current.push({ minX: tx - 1.7, maxX: tx + 1.7, minZ: tz - 2.4, maxZ: tz + 2.4 });
      });

      // East Rail Freight Yard (x=+60..+84, z=28)
      const railSleepMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b2a1e, roughness: 0.9 }));
      const railL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(34, 0.12, 0.18)), trackSteelMat);
      railL.position.set(70, 0.06, 27.1);
      const railR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(34, 0.12, 0.18)), trackSteelMat);
      railR.position.set(70, 0.06, 28.9);
      worldGroup.add(railL, railR);
      for (let rx = 54; rx <= 86; rx += 1.6) {
        const tie = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.35, 0.08, 2.5)), railSleepMat);
        tie.position.set(rx, 0.04, 28);
        worldGroup.add(tie);
      }
      // Soviet Locomotive + Boxcar
      const loco = new THREE.Group();
      loco.position.set(64, 0.12, 28);
      const locoBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.2, 2.5, 2.5)), matSteel);
      locoBody.position.y = 1.65;
      const locoCab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.8, 3.2, 2.6)), matCrimson);
      locoCab.position.set(2.2, 2.0, 0);
      const locoStack = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.38, 0.45, 1.1, 10)), matBrass);
      locoStack.position.set(-2.3, 3.3, 0);
      loco.add(locoBody, locoCab, locoStack);
      worldGroup.add(loco);
      collidersRef.current.push({ minX: 60.2, maxX: 67.8, minZ: 26.5, maxZ: 29.5 });

      const boxcar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.8, 2.9, 2.55)), matOak);
      boxcar.position.set(73.5, 1.75, 28);
      worldGroup.add(boxcar);
      collidersRef.current.push({ minX: 69.5, maxX: 77.5, minZ: 26.5, maxZ: 29.5 });

      // --- 12) ATMOSPHERIC PARTICLES ---
      const pCount = isSoftwareGlRef.current ? 160 : 340;
      const positions = new Float32Array(pCount * 3);
      const velocities = new Float32Array(pCount * 3);
      const mode: ParticleState['mode'] =
        locId === 'moscow' || locId === 'gulag'
          ? 'snow'
          : isIrradiated || locId === 'magnitogorsk' || locId === 'arzamas'
            ? 'ember'
            : 'dust';

      for (let i = 0; i < pCount; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 180;
        positions[i * 3 + 1] = Math.random() * 22 + 0.4;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 180;

        if (mode === 'snow') {
          velocities[i * 3] = (Math.random() - 0.5) * 0.8;
          velocities[i * 3 + 1] = -(1.4 + Math.random() * 1.2);
          velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.8;
        } else if (mode === 'ember') {
          velocities[i * 3] = (Math.random() - 0.5) * 1.1;
          velocities[i * 3 + 1] = 0.8 + Math.random() * 1.4;
          velocities[i * 3 + 2] = (Math.random() - 0.5) * 1.1;
        } else {
          velocities[i * 3] = (Math.random() - 0.5) * 0.45;
          velocities[i * 3 + 1] = (Math.random() - 0.5) * 0.25;
          velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.45;
        }
      }

      const pGeo = trackGeo(new THREE.BufferGeometry());
      pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const pMat = trackMat(
        new THREE.PointsMaterial({
          color: mode === 'snow' ? 0xe5eef8 : mode === 'ember' ? 0xfb923c : 0xcbd5e1,
          size: mode === 'snow' ? 0.2 : mode === 'ember' ? 0.16 : 0.12,
          transparent: true,
          opacity: mode === 'dust' ? 0.45 : 0.78,
        })
      );
      const points = new THREE.Points(pGeo, pMat);
      worldGroup.add(points);
      particlesRef.current = { points, positions, velocities, mode };
    }

    // --- 13) INTERACTIVE 3D FIELD PICKUPS / MISSION OBJECTIVES (ALL ZONES) ---
    curPickups.forEach((pk, idx) => {
      if (curCollectedIds.includes(pk.id)) return;
      const pGroup = new THREE.Group();
      pGroup.position.set(pk.x, 0, pk.z);

      const accentHex =
        pk.kind === 'URANIUM'
          ? 0x22c55e
          : pk.kind === 'RADAR'
            ? 0xf59e0b
            : pk.kind === 'BANNER'
              ? 0xef4444
              : 0xfacc15;

      const glowMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: accentHex,
          emissive: accentHex,
          emissiveIntensity: 1.8,
          roughness: 0.25,
          metalness: 0.5,
        })
      );
      const beamMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: accentHex,
          transparent: true,
          opacity: 0.22,
          depthWrite: false,
        })
      );

      // Pedestal Base
      const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.65, 0.78, 0.3, 14)), matSteel);
      base.position.y = 0.15;
      pGroup.add(base);

      // Distinct Pickup Prop
      const propGroup = new THREE.Group();
      propGroup.position.y = 1.05;
      if (pk.kind === 'URANIUM') {
        const cyl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.85, 14)), glowMat);
        const capT = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.12, 14)), matSteel);
        capT.position.y = 0.44;
        const capB = capT.clone();
        capB.position.y = -0.44;
        propGroup.add(cyl, capT, capB);
      } else if (pk.kind === 'RADAR') {
        const consoleBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.75, 0.7, 0.55)), matSteel);
        const dish = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.45, 0.35, 12, 1, true)), glowMat);
        dish.position.y = 0.58;
        dish.rotation.x = Math.PI / 3;
        propGroup.add(consoleBox, dish);
      } else if (pk.kind === 'STEEL') {
        const crate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.85, 0.65, 0.85)), matOak);
        const star = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.28, 0)), glowMat);
        star.position.y = 0.65;
        propGroup.add(crate, star);
      } else if (pk.kind === 'BANNER') {
        const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.06, 2.2, 8)), matBrass);
        pole.position.y = 0.4;
        const flag = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.58, 0.06)), glowMat);
        flag.position.set(0.48, 1.15, 0);
        propGroup.add(pole, flag);
      } else {
        // INTEL briefcase + glowing crystal
        const brief = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.78, 0.48, 0.24)), matOak);
        const clasp = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.82, 0.1, 0.26)), matBrass);
        const beacon = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.24, 0)), glowMat);
        beacon.position.y = 0.55;
        propGroup.add(brief, clasp, beacon);
      }

      pGroup.add(propGroup);

      // Tall Objective Light Pillar
      const pillar = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.16, 0.48, locId === 'office' || locId === 'bunker' ? 3.2 : 13, 12, 1, true)),
        beamMat
      );
      pillar.position.y = locId === 'office' || locId === 'bunker' ? 1.7 : 6.5;
      pGroup.add(pillar);

      worldGroup.add(pGroup);
      floatingPickupsRef.current.push({ id: pk.id, group: propGroup, baseY: 1.05, phase: idx * 1.4 });
      spinnersRef.current.push({ obj: propGroup, axis: 'y', speed: 1.25 });
      registerInteractable(`PICKUP:${pk.id}`, pk.label, `${pk.hint} · Click or E`, pGroup);
    });
  };

  useEffect(() => {
    rebuildWorldLocation();
    resetPlayerSpawnRef.current(currentLocationId);
  }, [currentLocationId, worldNpcs, gulagInmates, regions]);

  // Remove collected pickups smoothly without resetting player spawn
  useEffect(() => {
    const worldGroup = worldGroupRef.current;
    if (!worldGroup) return;
    collectedPickupIds.forEach((cid) => {
      const stationKey = `PICKUP:${cid}`;
      if (!promptsMapRef.current.has(stationKey)) return;
      promptsMapRef.current.delete(stationKey);
      raycastMeshesRef.current = raycastMeshesRef.current.filter(
        (m) => m.userData.stationId !== stationKey
      );
      for (let i = floatingPickupsRef.current.length - 1; i >= 0; i--) {
        const fp = floatingPickupsRef.current[i];
        if (fp.id === cid) {
          fp.group.parent?.parent?.remove(fp.group.parent);
          floatingPickupsRef.current.splice(i, 1);
        }
      }
    });
  }, [collectedPickupIds]);

  // Spawn 3D Sky Missile Streak when a Nuclear Strike launches while outdoors
  useEffect(() => {
    const worldGroup = worldGroupRef.current;
    const loc = currentLocRef.current;
    if (!worldGroup || loc === 'office' || loc === 'bunker') return;
    activeStrikes.forEach((strike) => {
      if (spawnedStrikeIdsRef.current.has(strike.id)) return;
      spawnedStrikeIdsRef.current.add(strike.id);
      const rGroup = new THREE.Group();
      rGroup.position.set(-30, 3, -24);
      const rGeoBody = new THREE.CylinderGeometry(0.45, 0.55, 6.5, 10);
      const rMatBody = new THREE.MeshStandardMaterial({ color: 0xe5e7eb, metalness: 0.7, roughness: 0.3 });
      const rGeoFlame = new THREE.ConeGeometry(0.9, 3.6, 10);
      const rMatFlame = new THREE.MeshBasicMaterial({ color: 0xf97316 });
      locResourcesRef.current.geos.push(rGeoBody, rGeoFlame);
      locResourcesRef.current.mats.push(rMatBody, rMatFlame);
      const body = new THREE.Mesh(rGeoBody, rMatBody);
      const flame = new THREE.Mesh(rGeoFlame, rMatFlame);
      flame.rotation.x = Math.PI;
      flame.position.y = -4.6;
      rGroup.add(body, flame);
      worldGroup.add(rGroup);
      skyRocketsRef.current.push({
        group: rGroup,
        vx: (Math.random() - 0.5) * 6,
        vy: 34,
        vz: -8,
        life: 0,
        maxLife: 3.5,
      });
    });
  }, [activeStrikes]);

  useEffect(() => {
    if (mapMeshMatRef.current) {
      const nextTex = createMapTableTexture(regions);
      mapMeshMatRef.current.map?.dispose();
      mapMeshMatRef.current.map = nextTex;
      mapMeshMatRef.current.needsUpdate = true;
    }
  }, [regions]);

  useEffect(() => {
    if (planBoardMatRef.current) {
      const nextTex = createPlanBoardTexture(planProgressPct, absoluteControl);
      planBoardMatRef.current.map?.dispose();
      planBoardMatRef.current.map = nextTex;
      planBoardMatRef.current.needsUpdate = true;
    }
  }, [planProgressPct, absoluteControl]);

  useEffect(() => {
    if (nukeLampMatRef.current) {
      const armed = nuclearWarheads > 0;
      nukeLampMatRef.current.emissive.setHex(armed ? 0xdc2626 : 0x331111);
      nukeLampMatRef.current.emissiveIntensity = armed ? (globalTension > 70 ? 2.4 : 1.4) : 0.2;
    }
  }, [nuclearWarheads, globalTension]);

  useEffect(() => {
    if (currentLocationId !== 'office' || !cameraRef.current) return;
    // Only snap camera when player is still in the central Command Study
    const cam = cameraRef.current;
    if (Math.abs(cam.position.x) > 5.5 || Math.abs(cam.position.z) > 6.0) return;

    const presets: Record<ActiveTab, { pos: [number, number, number]; yaw: number; pitch: number }> = {
      MAP: { pos: [0, 1.56, 2.35], yaw: 0, pitch: -0.15 },
      LAWS: { pos: [0.35, 1.42, 2.15], yaw: -0.34, pitch: -0.42 },
      POLITICS: { pos: [0, 1.56, 2.35], yaw: -0.8, pitch: -0.1 },
      PLAN: { pos: [0, 1.56, 2.35], yaw: -1.1, pitch: -0.05 },
      GULAG: { pos: [0, 1.56, 2.35], yaw: -0.6, pitch: -0.08 },
    };
    if (focusedStation && presets[focusedStation]) {
      const p = presets[focusedStation];
      cameraTargetRef.current.pos.set(p.pos[0], p.pos[1], p.pos[2]);
      cameraTargetRef.current.yaw = p.yaw;
      cameraTargetRef.current.pitch = p.pitch;
      cameraTargetRef.current.active = true;
    }
  }, [focusedStation, currentLocationId]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    isSoftwareGlRef.current = isSoftwareGl;
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(64, width / height, 0.1, 320);
    camera.position.set(0, 1.56, 2.35);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    rendererRef.current = renderer;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.touchAction = 'none';
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const hemiLight = new THREE.HemisphereLight(0x7e94b8, 0x2b2019, 0.98);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffe4bd, 1.5);
    keyLight.position.set(16, 28, 18);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -42;
    keyLight.shadow.camera.right = 42;
    keyLight.shadow.camera.top = 42;
    keyLight.shadow.camera.bottom = -42;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const worldGroup = new THREE.Group();
    worldGroupRef.current = worldGroup;
    scene.add(worldGroup);

    let yaw = 0;
    let pitch = -0.15;
    let walkPhase = 0;
    let jumpOffset = 0;
    let jumpVel = 0;
    let lastRadarSync = 0;

    resetPlayerSpawnRef.current = (locId: string) => {
      cameraTargetRef.current.active = false;
      if (locId === 'office') {
        camera.position.set(0, 1.56, 2.35);
        yaw = 0;
        pitch = -0.12;
      } else if (locId === 'bunker') {
        camera.position.set(0, 1.65, 13.5);
        yaw = 0;
        pitch = -0.02;
      } else {
        camera.position.set(0, 1.68, 12.8);
        yaw = 0;
        pitch = -0.02;
      }
    };

    rebuildWorldLocation();

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let isDragging = false;
    let lookPointerId: number | null = null;
    let dragDistance = 0;
    let lastX = 0;
    let lastY = 0;
    let lastHoverCheck = 0;
    let lastCenterScan = 0;
    const keys: Record<string, boolean> = {};
    const raycaster = new THREE.Raycaster();

    const updateHoverState = (prompt: InteractivePrompt | null) => {
      const nextId = prompt?.id ?? null;
      if (hoveredIdRef.current !== nextId) {
        hoveredIdRef.current = nextId;
        setHoveredPrompt(prompt);
      }
    };

    const updateMouseNDC = (e: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (isModalOpenRef.current) return;
      if (lookPointerId !== null) return;
      lookPointerId = e.pointerId;
      isDragging = true;
      dragDistance = 0;
      lastX = e.clientX;
      lastY = e.clientY;
      cameraTargetRef.current.active = false;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (isModalOpenRef.current) return;
      if (e.pointerId === joyPointerIdRef.current) return;

      if (document.pointerLockElement === renderer.domElement) {
        yaw -= e.movementX * 0.0022;
        pitch = THREE.MathUtils.clamp(pitch - e.movementY * 0.0022, -1.05, 0.72);
        cameraTargetRef.current.active = false;
      } else if (isDragging && e.pointerId === lookPointerId) {
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        dragDistance += Math.abs(dx) + Math.abs(dy);
        lastX = e.clientX;
        lastY = e.clientY;
        const isTouch = e.pointerType === 'touch';
        const sensX = isTouch ? -0.005 : 0.0036;
        const sensY = isTouch ? -0.0042 : 0.003;
        yaw += dx * sensX;
        pitch = THREE.MathUtils.clamp(pitch + dy * sensY, -1.05, 0.72);
      }

      if (e.pointerType === 'touch') return;

      const now = performance.now();
      if (now - lastHoverCheck < 50) return;
      lastHoverCheck = now;

      if (document.pointerLockElement === renderer.domElement) {
        _mouse.set(0, 0);
      } else {
        updateMouseNDC(e);
      }

      raycaster.setFromCamera(_mouse, camera);
      const hits = raycaster.intersectObjects(raycastMeshesRef.current, false);
      if (hits.length > 0) {
        const stId = String(hits[0].object.userData.stationId ?? '');
        const prompt = promptsMapRef.current.get(stId);
        if (prompt) {
          renderer.domElement.style.cursor = 'pointer';
          updateHoverState(prompt);
          return;
        }
      }
      renderer.domElement.style.cursor = isDragging ? 'grabbing' : 'grab';
      updateHoverState(null);
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!isDragging || e.pointerId !== lookPointerId) return;
      isDragging = false;
      lookPointerId = null;
      if (isModalOpenRef.current) return;

      if (dragDistance < 10) {
        if (document.pointerLockElement === renderer.domElement) {
          _mouse.set(0, 0);
        } else {
          updateMouseNDC(e);
        }
        raycaster.setFromCamera(_mouse, camera);
        const hits = raycaster.intersectObjects(raycastMeshesRef.current, false);
        if (hits.length > 0) {
          const stId = hits[0].object.userData.stationId as StationTarget;
          if (stId) {
            onSelectRef.current(stId);
          }
        }
      }
    };

    triggerJumpRef.current = () => {
      if (!isModalOpenRef.current && jumpOffset <= 0.01) {
        jumpVel = 6.8;
      }
    };

    triggerInteractRef.current = () => {
      if (isModalOpenRef.current) return;
      _mouse.set(0, 0);
      raycaster.setFromCamera(_mouse, camera);
      const hits = raycaster.intersectObjects(raycastMeshesRef.current, false);
      if (hits.length > 0) {
        const stId = hits[0].object.userData.stationId as StationTarget;
        if (stId) onSelectRef.current(stId);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      keys[e.code] = true;
      if (e.code === 'KeyW' || e.code === 'KeyA' || e.code === 'KeyS' || e.code === 'KeyD') {
        cameraTargetRef.current.active = false;
      }
      if (e.code === 'Space' && !isModalOpenRef.current && jumpOffset <= 0.01) {
        e.preventDefault();
        jumpVel = 6.8;
      }
      if (e.code === 'KeyE' && !isModalOpenRef.current) {
        triggerInteractRef.current();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keys[e.code] = false;
    };

    const onPointerLockChange = () => {
      setPointerLocked(document.pointerLockElement === renderer.domElement);
    };

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      setAutoTouch(
        window.matchMedia('(pointer: coarse)').matches ||
          navigator.maxTouchPoints > 0 ||
          window.innerWidth < 768
      );
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    document.addEventListener('pointerlockchange', onPointerLockChange);
    window.addEventListener('resize', onResize);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.elapsedTime;
      const loc = currentLocRef.current;

      // 1. Named NPC subtle idle animation
      for (let i = 0; i < animatedNpcsRef.current.length; i++) {
        const item = animatedNpcsRef.current[i];
        item.group.position.y = Math.abs(Math.sin(elapsed * 2.2 + item.phase)) * 0.03;
      }

      // 2. Ambient walking citizens & uniformed patrols
      for (let i = 0; i < movingEntitiesRef.current.length; i++) {
        const ent = movingEntitiesRef.current[i];
        const step = ent.speed * ent.dir * delta;
        if (ent.axis === 'x') {
          ent.group.position.x += step;
          if (ent.group.position.x >= ent.max) {
            ent.group.position.x = ent.max;
            ent.dir = -1;
          } else if (ent.group.position.x <= ent.min) {
            ent.group.position.x = ent.min;
            ent.dir = 1;
          }
          ent.group.rotation.y = ent.dir === 1 ? Math.PI / 2 : -Math.PI / 2;
        }
        const swing = Math.sin(elapsed * ent.speed * 3.1 + ent.phase) * 0.45;
        if (ent.legs) {
          ent.legs[0].rotation.x = swing;
          ent.legs[1].rotation.x = -swing;
        }
        if (ent.arms) {
          ent.arms[0].rotation.x = -swing * 0.7;
          ent.arms[1].rotation.x = swing * 0.7;
        }
      }

      // 3. Moving traffic across expanded 260m boulevard
      for (let i = 0; i < movingVehiclesRef.current.length; i++) {
        const veh = movingVehiclesRef.current[i];
        veh.group.position.x += veh.speed * veh.dir * delta;
        if (veh.dir === 1 && veh.group.position.x > 108) {
          veh.group.position.x = -108;
        } else if (veh.dir === -1 && veh.group.position.x < -108) {
          veh.group.position.x = 108;
        }
      }

      // 4. Spinners, Floating Pickups & Sky Rockets
      for (let i = 0; i < spinnersRef.current.length; i++) {
        const sp = spinnersRef.current[i];
        sp.obj.rotation[sp.axis] += sp.speed * delta;
      }
      for (let i = 0; i < floatingPickupsRef.current.length; i++) {
        const fp = floatingPickupsRef.current[i];
        fp.group.position.y = fp.baseY + Math.sin(elapsed * 2.6 + fp.phase) * 0.14;
      }
      for (let i = skyRocketsRef.current.length - 1; i >= 0; i--) {
        const rk = skyRocketsRef.current[i];
        rk.life += delta;
        rk.group.position.x += rk.vx * delta;
        rk.group.position.y += rk.vy * delta;
        rk.group.position.z += rk.vz * delta;
        if (rk.life >= rk.maxLife) {
          rk.group.parent?.remove(rk.group);
          skyRocketsRef.current.splice(i, 1);
        }
      }

      // 5. Atmospheric particles update in-place
      const pState = particlesRef.current;
      if (pState) {
        const pos = pState.positions;
        const vel = pState.velocities;
        const len = pos.length;
        for (let i = 0; i < len; i += 3) {
          pos[i] += vel[i] * delta;
          pos[i + 1] += vel[i + 1] * delta;
          pos[i + 2] += vel[i + 2] * delta;
          if (pState.mode === 'snow' && pos[i + 1] < 0.2) {
            pos[i + 1] = 20;
          } else if (pState.mode === 'ember' && pos[i + 1] > (loc === 'bunker' ? 4.3 : 20)) {
            pos[i + 1] = 0.3;
          } else if (pState.mode === 'dust') {
            if (pos[i + 1] < 0.3) pos[i + 1] = 16;
            if (pos[i + 1] > 16) pos[i + 1] = 0.4;
          }
          if (pos[i] > 88) pos[i] = -88;
          if (pos[i] < -88) pos[i] = 88;
        }
        pState.points.geometry.attributes.position.needsUpdate = true;
      }

      // 6. Camera & First-Person Movement with Sliding Wall Collision & Jump across ALL rooms
      if (cameraTargetRef.current.active) {
        camera.position.x = THREE.MathUtils.damp(
          camera.position.x,
          cameraTargetRef.current.pos.x,
          6,
          delta
        );
        camera.position.y = THREE.MathUtils.damp(
          camera.position.y,
          cameraTargetRef.current.pos.y,
          6,
          delta
        );
        camera.position.z = THREE.MathUtils.damp(
          camera.position.z,
          cameraTargetRef.current.pos.z,
          6,
          delta
        );
        yaw = THREE.MathUtils.damp(yaw, cameraTargetRef.current.yaw, 6, delta);
        pitch = THREE.MathUtils.damp(pitch, cameraTargetRef.current.pitch, 6, delta);
        if (camera.position.distanceTo(cameraTargetRef.current.pos) < 0.02) {
          cameraTargetRef.current.active = false;
        }
      } else if (!isModalOpenRef.current) {
        const baseSpeed = loc === 'office' ? 4.8 : loc === 'bunker' ? 5.6 : 7.8;
        const moveSpeed = (keys['ShiftLeft'] ? baseSpeed * 1.65 : baseSpeed) * delta;
        _forward.set(Math.sin(yaw), 0, Math.cos(yaw)).negate().normalize();
        _right.crossVectors(_forward, _up).normalize();

        let dx = 0;
        let dz = 0;
        let moving = false;
        if (keys['KeyW'] || keys['ArrowUp']) {
          dx += _forward.x * moveSpeed;
          dz += _forward.z * moveSpeed;
          moving = true;
        }
        if (keys['KeyS'] || keys['ArrowDown']) {
          dx -= _forward.x * moveSpeed;
          dz -= _forward.z * moveSpeed;
          moving = true;
        }
        if (keys['KeyD'] || keys['ArrowRight']) {
          dx += _right.x * moveSpeed;
          dz += _right.z * moveSpeed;
          moving = true;
        }
        if (keys['KeyA'] || keys['ArrowLeft']) {
          dx -= _right.x * moveSpeed;
          dz -= _right.z * moveSpeed;
          moving = true;
        }

        const jv = joyVecRef.current;
        const jMag = Math.hypot(jv.x, jv.y);
        if (jMag > 0.08) {
          cameraTargetRef.current.active = false;
          const touchSpeed = (jMag > 0.82 ? baseSpeed * 1.55 : baseSpeed) * Math.min(1, jMag) * delta;
          dx += (_right.x * jv.x + _forward.x * jv.y) * touchSpeed;
          dz += (_right.z * jv.x + _forward.z * jv.y) * touchSpeed;
          moving = true;
        }

        const cols = collidersRef.current;
        const minX = loc === 'office' ? -17.5 : loc === 'bunker' ? -21.5 : -102;
        const maxX = loc === 'office' ? 17.5 : loc === 'bunker' ? 21.5 : 102;
        const minZ = loc === 'office' ? -13.5 : loc === 'bunker' ? -17.5 : -102;
        const maxZ = loc === 'office' ? 13.5 : loc === 'bunker' ? 16.5 : 102;

        const nextX = THREE.MathUtils.clamp(camera.position.x + dx, minX, maxX);
        if (!hitsCollider(nextX, camera.position.z, 0.45, cols)) {
          camera.position.x = nextX;
        }
        const nextZ = THREE.MathUtils.clamp(camera.position.z + dz, minZ, maxZ);
        if (!hitsCollider(camera.position.x, nextZ, 0.45, cols)) {
          camera.position.z = nextZ;
        }

        if (jumpOffset > 0 || jumpVel > 0) {
          jumpOffset += jumpVel * delta;
          jumpVel -= 21 * delta;
          if (jumpOffset <= 0) {
            jumpOffset = 0;
            jumpVel = 0;
          }
        }

        if (moving && jumpOffset === 0) walkPhase += delta * 9.5;
        const baseEyeH = loc === 'office' ? 1.56 : loc === 'bunker' ? 1.65 : 1.68;
        camera.position.y =
          baseEyeH + jumpOffset + (moving && jumpOffset === 0 ? Math.sin(walkPhase) * 0.028 : 0);

        let foundZone: string | null = null;
        const zones = interiorZonesRef.current;
        for (let i = 0; i < zones.length; i++) {
          const z = zones[i];
          if (
            camera.position.x >= z.minX &&
            camera.position.x <= z.maxX &&
            camera.position.z >= z.minZ &&
            camera.position.z <= z.maxZ
          ) {
            foundZone = z.name;
            break;
          }
        }
        if (foundZone !== currentBuildingRef.current) {
          currentBuildingRef.current = foundZone;
          setCurrentBuilding(foundZone);
        }

        // Center-reticle target detection for touch & pointer-lock play
        if (
          (isTouchUIRef.current || document.pointerLockElement === renderer.domElement) &&
          elapsed - lastCenterScan > 0.12
        ) {
          lastCenterScan = elapsed;
          _mouse.set(0, 0);
          raycaster.setFromCamera(_mouse, camera);
          const hits = raycaster.intersectObjects(raycastMeshesRef.current, false);
          if (hits.length > 0) {
            const stId = String(hits[0].object.userData.stationId ?? '');
            const prompt = promptsMapRef.current.get(stId) ?? null;
            updateHoverState(prompt);
          } else {
            updateHoverState(null);
          }
        }
      }

      if (elapsed - lastRadarSync > 0.09) {
        lastRadarSync = elapsed;
        setRadarState({ x: camera.position.x, z: camera.position.z, yaw });
      }

      _euler.set(pitch, yaw, 0, 'YXZ');
      camera.quaternion.setFromEuler(_euler);

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      window.removeEventListener('resize', onResize);

      locResourcesRef.current.geos.forEach((g) => g.dispose());
      locResourcesRef.current.mats.forEach((m) => m.dispose());
      locResourcesRef.current.texs.forEach((t) => t.dispose());
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  useEffect(() => {
    if (isModalOpen) {
      joyPointerIdRef.current = null;
      joyVecRef.current = { x: 0, y: 0 };
      if (joyKnobRef.current) {
        joyKnobRef.current.style.transform = 'translate3d(0px, 0px, 0)';
      }
    }
  }, [isModalOpen]);

  const updateJoystickFromEvent = (clientX: number, clientY: number) => {
    const maxR = 40;
    const dx = clientX - joyCenterRef.current.x;
    const dy = clientY - joyCenterRef.current.y;
    const dist = Math.hypot(dx, dy);
    const clamped = dist > maxR ? maxR / dist : 1;
    const cx = dx * clamped;
    const cy = dy * clamped;
    joyVecRef.current = { x: cx / maxR, y: -cy / maxR };
    if (joyKnobRef.current) {
      joyKnobRef.current.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
    }
  };

  const handleJoyPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    joyPointerIdRef.current = e.pointerId;
    joyCenterRef.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    updateJoystickFromEvent(e.clientX, e.clientY);
  };

  const handleJoyPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    updateJoystickFromEvent(e.clientX, e.clientY);
  };

  const handleJoyPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    joyPointerIdRef.current = null;
    joyVecRef.current = { x: 0, y: 0 };
    if (joyKnobRef.current) {
      joyKnobRef.current.style.transform = 'translate3d(0px, 0px, 0)';
    }
  };

  const handleTogglePointerLock = () => {
    const canvas = mountRef.current?.querySelector('canvas');
    if (!canvas) return;
    if (document.pointerLockElement === canvas) {
      document.exitPointerLock();
    } else {
      canvas.requestPointerLock?.();
    }
  };

  const currentLocLabel =
    currentLocationId === 'office'
      ? 'Kremlin 5-Room Palace Wing · Moscow'
      : currentLocationId === 'bunker'
        ? 'Nuclear Command Bunker (Object-42)'
        : currentLocationId === 'gulag'
          ? 'Kolyma Gulag Camp · Siberia'
          : currentLocationId === 'moscow'
            ? 'Red Square & Grand Kremlin · Moscow'
            : `${regions.find((r) => r.id === currentLocationId)?.name ?? currentLocationId}`;

  const radarRange =
    currentLocationId === 'office' ? 22 : currentLocationId === 'bunker' ? 26 : 105;
  const toRadarCoord = (wx: number, wz: number) => ({
    rx: 72 + (wx / radarRange) * 62,
    ry: 72 + (wz / radarRange) * 62,
  });
  const playerRadar = toRadarCoord(radarState.x, radarState.z);
  const headingDeg = (-radarState.yaw * 180) / Math.PI;
  const activePickups = worldPickups.filter((p) => !collectedPickupIds.includes(p.id));
  const localRadarNpcs = worldNpcs.filter(
    (n) => n.locationId === currentLocationId && !n.sentToGulag
  );

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0B0C10]">
      <div ref={mountRef} className="w-full h-full" />

      {/* Center Reticle */}
      {!isModalOpen && (
        <div
          className="pointer-events-none absolute inset-0 flex items-center justify-center"
          aria-hidden="true"
        >
          <div
            className={`w-2 h-2 rounded-full border transition-transform ${
              hoveredPrompt
                ? 'scale-150 border-[#D4A338] bg-[#D4A338]/75'
                : 'border-white/50 bg-transparent'
            }`}
          />
        </div>
      )}

      {/* Location & Active Room/Building Signpost */}
      {!isModalOpen && (
        <div className="pointer-events-none absolute top-[78px] sm:top-16 left-3 sm:left-5 z-10 max-w-[calc(100vw-134px)] sm:max-w-lg truncate px-2.5 sm:px-3.5 py-1 sm:py-1.5 bg-[#121316]/90 border border-white/10 rounded-md text-[10px] sm:text-xs font-mono text-[#D4A338]">
          {currentBuilding
            ? `${currentLocLabel.toUpperCase()} · ${currentBuilding}`
            : currentLocLabel.toUpperCase()}
        </div>
      )}

      {/* Live Tactical Minimap Radar HUD (Compact on mobile, full on desktop) */}
      {!isModalOpen && (
        <div className="pointer-events-none absolute top-[78px] sm:top-16 right-3 sm:right-5 z-10 bg-[#101216]/92 border border-white/15 rounded-lg p-1.5 sm:p-2">
          <svg
            viewBox="0 0 144 144"
            className="block w-[96px] h-[96px] sm:w-[144px] sm:h-[144px]"
          >
            <rect x="0" y="0" width="144" height="144" rx="6" fill="#0B0E14" />
            <circle cx="72" cy="72" r="58" fill="none" stroke="rgba(255,255,255,0.08)" />
            <circle cx="72" cy="72" r="30" fill="none" stroke="rgba(255,255,255,0.06)" />
            <line x1="72" y1="6" x2="72" y2="138" stroke="rgba(255,255,255,0.05)" />
            <line x1="6" y1="72" x2="138" y2="72" stroke="rgba(255,255,255,0.05)" />

            {/* Outdoor Landmarks */}
            {currentLocationId !== 'office' && currentLocationId !== 'bunker' && (
              <g fill="rgba(255,255,255,0.22)" fontSize="7" fontFamily="monospace" textAnchor="middle">
                <rect x="61" y="42" width="22" height="16" fill="rgba(200,40,41,0.25)" stroke="#C82829" strokeWidth="0.8" />
                <text x="72" y="52" fill="#F1EFEA">PALACE</text>
                <rect x="48" y="52" width="10" height="8" fill="rgba(212,163,56,0.2)" />
                <text x="53" y="50">BNK</text>
                <text x="31" y="92">TANKS</text>
                <text x="113" y="92">RAIL</text>
              </g>
            )}

            {/* NPCs */}
            {localRadarNpcs.map((n) => {
              const { rx, ry } = toRadarCoord(n.x, n.z);
              return (
                <circle
                  key={`rad-npc-${n.id}`}
                  cx={rx}
                  cy={ry}
                  r="3"
                  fill={n.role === 'Dissident' || n.role === 'Spy' ? '#EF4444' : '#60A5FA'}
                />
              );
            })}

            {/* Uncollected 3D Objectives */}
            {activePickups.map((p) => {
              const { rx, ry } = toRadarCoord(p.x, p.z);
              return (
                <polygon
                  key={`rad-pk-${p.id}`}
                  points={`${rx},${ry - 4} ${rx + 4},${ry} ${rx},${ry + 4} ${rx - 4},${ry}`}
                  fill="#FACC15"
                  stroke="#101216"
                  strokeWidth="0.8"
                />
              );
            })}

            {/* Player Arrow */}
            <g transform={`translate(${playerRadar.rx}, ${playerRadar.ry}) rotate(${headingDeg})`}>
              <polygon points="0,-6 4.5,5 0,2.5 -4.5,5" fill="#FFFFFF" />
            </g>
          </svg>
          <div className="mt-1 flex items-center justify-between text-[9px] font-mono text-[#9CA3AF] px-0.5">
            <span className="text-[#FACC15]">◆ {activePickups.length} OBJ</span>
            <span>● {localRadarNpcs.length} NPC</span>
          </div>
        </div>
      )}

      {/* Hover Interaction Tooltip */}
      {hoveredPrompt && !isModalOpen && (
        <div className="pointer-events-none absolute top-[210px] sm:top-20 left-1/2 -translate-x-1/2 z-10 max-w-[calc(100vw-24px)] sm:max-w-md px-3.5 sm:px-4 py-2 bg-[#121316]/95 border border-[#D4A338]/55 rounded-md text-center">
          <div className="font-display text-xs sm:text-sm font-semibold text-[#F1EFEA] truncate">
            {hoveredPrompt.label}
          </div>
          <div className="text-[11px] sm:text-xs text-[#D4A338] mt-0.5 line-clamp-1">
            {hoveredPrompt.hint}
          </div>
        </div>
      )}

      {/* Mobile Touch Thumbstick & Action Buttons */}
      {isTouchUI && !isModalOpen && (
        <>
          {/* Left Analog Walk/Sprint Joystick */}
          <div
            onPointerDown={handleJoyPointerDown}
            onPointerMove={handleJoyPointerMove}
            onPointerUp={handleJoyPointerUp}
            onPointerCancel={handleJoyPointerUp}
            className="fixed bottom-24 left-4 z-20 w-28 h-28 rounded-full bg-[#121316]/70 border border-white/25 flex items-center justify-center touch-none select-none"
            aria-label="Move joystick"
          >
            <div className="w-12 h-12 rounded-full border border-white/10 pointer-events-none flex items-center justify-center">
              <div
                ref={joyKnobRef}
                className="w-11 h-11 rounded-full bg-[#D4A338]/85 border border-[#FDE68A]/70 pointer-events-none"
              />
            </div>
          </div>

          {/* Right Touch Actions: Interact + Jump */}
          <div className="fixed bottom-24 right-4 z-20 flex flex-col items-end gap-2.5 select-none">
            <button
              type="button"
              onClick={() => triggerInteractRef.current()}
              className={`min-h-[48px] min-w-[78px] px-4 py-2.5 rounded-full text-xs font-semibold transition-colors cursor-pointer touch-none ${
                hoveredPrompt
                  ? 'bg-[#D4A338] text-[#101216] border border-[#FDE68A]'
                  : 'bg-[#16181E]/85 text-[#D1CFC7] border border-white/20'
              }`}
            >
              {hoveredPrompt ? 'Use / Open' : 'Interact'}
            </button>
            <button
              type="button"
              onClick={() => triggerJumpRef.current()}
              className="w-14 h-14 rounded-full bg-[#1E222B]/85 active:bg-[#2F3542] border border-white/20 text-xs font-semibold text-[#F1EFEA] flex items-center justify-center cursor-pointer touch-none"
            >
              Jump
            </button>
          </div>
        </>
      )}

      {/* Bottom-Left Desktop Controls Help */}
      {!isTouchUI && !isModalOpen && (
        <div className="hidden lg:flex absolute bottom-24 left-5 z-10 items-center gap-3 px-3.5 py-2 bg-[#121316]/90 border border-white/10 rounded-md text-xs text-[#C4C1B8]">
          <span>
            WASD / Shift / Space to walk, sprint &amp; jump · Follow gold beacons · Click or E to interact
          </span>
          <button
            type="button"
            onClick={handleTogglePointerLock}
            className="px-2.5 py-1 bg-[#252832] hover:bg-[#323644] text-[#F1EFEA] font-medium rounded transition-colors cursor-pointer whitespace-nowrap"
          >
            {pointerLocked ? 'Unlock Look (Esc)' : 'Free Look'}
          </button>
        </div>
      )}

      {contextLost && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#121316]/95 text-center p-6">
          <div>
            <div className="font-display text-xl text-[#F1EFEA]">
              Restoring Kremlin Open-World Viewport
            </div>
            <p className="text-xs text-[#9CA3AF] mt-1">
              WebGL context interrupted; reinitializing 3D environment.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
