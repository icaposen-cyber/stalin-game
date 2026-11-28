export type GamePhase = 'TITLE_MENU' | 'PLAYING' | 'GAME_OVER';

export type ActiveTab = 'MAP' | 'LAWS' | 'POLITICS' | 'PLAN' | 'GULAG';

export type Difficulty = 'STANDARD' | 'HARDLINE';

export type ControlPlatform = 'AUTO' | 'PC' | 'MOBILE';

export type RegionAlignment =
  | 'USSR_CORE'
  | 'EASTERN_BLOC'
  | 'NEUTRAL'
  | 'WESTERN_ALLIANCE'
  | 'AT_WAR'
  | 'NUCLEAR_DEVASTATION';

export interface NationRegion {
  id: string;
  name: string;
  capital: string;
  blocLabel: string;
  x: number; // SVG map X (0 - 1000)
  y: number; // SVG map Y (0 - 520)
  alignment: RegionAlignment;
  militaryStrength: number; // 0 - 100
  hasNuclearArsenal: boolean;
  nuclearReadyYear: number;
  industrialSpoils: number;
  radiationLevel: number; // 0 - 100
  warProgress: number; // 0 - 100 when AT_WAR
  description: string;
}

export interface WorldNPC {
  id: string;
  name: string;
  title: string;
  locationId: string;
  role: 'Dissident' | 'Worker' | 'Officer' | 'Diplomat' | 'Spy' | 'Prisoner';
  x: number;
  z: number;
  sentToGulag: boolean;
  dialogue: string;
}

export interface GulagInmate {
  id: string;
  name: string;
  title: string;
  origin: string;
  quarterSent: string;
}

export type LawCategory = 'Economic' | 'Security' | 'Military';

export interface LawDecree {
  id: string;
  title: string;
  category: LawCategory;
  summary: string;
  costCapital: number;
  enacted: boolean;
  effects: {
    planOutputMod: number;
    moralePerQuarter: number;
    controlPerQuarter: number;
    militaryMod: number;
    warheadProgressMod: number;
  };
  effectsText: string;
}

export interface Official {
  id: string;
  name: string;
  role: string;
  department: 'Security' | 'Red Army' | 'Industry' | 'Foreign Affairs' | 'Ideology';
  loyalty: number; // 0 - 100
  ambition: number; // 0 - 100
  competence: number; // 0 - 100
  purged: boolean;
  biography: string;
  bonusLabel: string;
}

export interface PropagandaCampaign {
  id: string;
  title: string;
  outlet: 'Pravda' | 'Radio Moscow' | 'TASS' | 'State Film';
  summary: string;
  costResources: number;
  durationQuarters: number;
  activeRemaining: number;
  moralePerQuarter: number;
  controlPerQuarter: number;
  planBonusPercent: number;
  effectsText: string;
}

export interface PlanSector {
  id: 'steel' | 'rail' | 'atomic' | 'grain';
  name: string;
  allocation: number; // Percentage summing to 100
  currentOutput: number;
  targetOutput: number;
  quarterlyBase: number;
}

export interface FiveYearPlan {
  planNumber: number;
  title: string;
  startYear: number;
  endYear: number;
  quartersTotal: number;
  quartersElapsed: number;
  totalTarget: number;
  totalAchieved: number;
  sectors: PlanSector[];
}

export interface DispatchChoice {
  label: string;
  summary: string;
  effects: {
    control?: number;
    morale?: number;
    resources?: number;
    capital?: number;
    military?: number;
    planBoost?: number;
    warheads?: number;
    tension?: number;
  };
}

export interface DispatchEvent {
  id: string;
  title: string;
  source: string;
  body: string;
  choices: DispatchChoice[];
}

export interface MissileStrikeVisual {
  id: string;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  targetName: string;
  startedAt: number;
}

export interface LogEntry {
  id: string;
  quarterLabel: string;
  category:
    | 'Nuclear'
    | 'Law'
    | 'Purge'
    | 'Propaganda'
    | 'Plan'
    | 'War'
    | 'Dispatch'
    | 'Gulag'
    | 'Travel'
    | 'Mission';
  message: string;
}

export interface Mission {
  id: string;
  title: string;
  description: string;
  targetLocationId: string;
  type: 'COLLECT_INTEL' | 'ARREST_TARGET' | 'SABOTAGE_RADAR' | 'NUKE_STRIKE' | 'BOOST_PLAN' | 'VISIT_LOCATION';
  goalCount: number;
  progress: number;
  rewardControl: number;
  rewardResources: number;
  rewardCapital: number;
  rewardPlanBoost: number;
  rewardWarheads: number;
  completed: boolean;
}

export interface WorldPickup {
  id: string;
  locationId: string;
  kind: 'INTEL' | 'URANIUM' | 'RADAR' | 'STEEL' | 'BANNER';
  label: string;
  hint: string;
  x: number;
  z: number;
}

export interface PlanEvaluationResult {
  planNumber: number;
  planTitle: string;
  achieved: number;
  target: number;
  succeeded: boolean;
  controlDelta: number;
  summary: string;
}

export interface GameState {
  phase: GamePhase;
  difficulty: Difficulty;
  activeTab: ActiveTab;
  currentLocationId: string; // 'office' | 'bunker' | 'gulag' | region.id
  year: number;
  quarter: 1 | 2 | 3 | 4;
  turnCount: number;
  absoluteControl: number; // 0 - 100
  publicMorale: number; // 0 - 100
  redArmyReadiness: number; // 0 - 100
  stateResources: number;
  politicalCapital: number;
  nuclearWarheads: number;
  warheadBuildProgress: number; // 0 - 100
  globalTension: number; // 0 - 100
  regions: NationRegion[];
  selectedRegionId: string;
  worldNpcs: WorldNPC[];
  gulagInmates: GulagInmate[];
  missions: Mission[];
  collectedPickupIds: string[];
  laws: LawDecree[];
  officials: Official[];
  campaigns: PropagandaCampaign[];
  activePlan: FiveYearPlan;
  completedPlans: number;
  failedPlans: number;
  nukesLaunched: number;
  warsStarted: number;
  purgesExecuted: number;
  activeDispatch: DispatchEvent | null;
  usedDispatchIds: string[];
  planEvaluation: PlanEvaluationResult | null;
  activeStrikes: MissileStrikeVisual[];
  logs: LogEntry[];
  gameOverReason: string;
  victory: boolean;
}
