import React, { useEffect, useState } from 'react';
import {
  ActiveTab,
  ControlPlatform,
  Difficulty,
  DispatchChoice,
  GameState,
  LogEntry,
  Mission,
  PlanEvaluationResult,
  PlanSector,
} from './types/game';
import {
  createFiveYearPlan,
  createInitialGameState,
  DISPATCH_EVENTS,
  getPickupsForLocation,
  REPLACEMENT_LOYALISTS,
} from './data/gameData';
import { soundEngine } from './utils/sound';
import { TitleScreen } from './components/TitleScreen';
import { WorldStrategicMap } from './components/WorldStrategicMap';
import { NuclearConsoleModal } from './components/NuclearConsoleModal';
import { SupremeSovietView } from './components/SupremeSovietView';
import { InternalPoliticsView } from './components/InternalPoliticsView';
import { FiveYearPlanView } from './components/FiveYearPlanView';
import { DispatchModal } from './components/DispatchModal';
import { GameOverModal } from './components/GameOverModal';
import { KremlinOffice3D, StationTarget } from './components/KremlinOffice3D';
import { GulagView } from './components/GulagView';
import { TravelModal } from './components/TravelModal';
import { NpcInteractionModal } from './components/NpcInteractionModal';
import { MissionsModal } from './components/MissionsModal';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Crosshair,
  DoorOpen,
  Factory,
  Handshake,
  MapPin,
  Monitor,
  Plane,
  Radiation,
  RotateCcw,
  ShieldAlert,
  Smartphone,
  Target,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';

const clamp = (val: number, min: number, max: number) => Math.max(min, Math.min(max, val));

const ALIGNMENT_TEXT: Record<string, string> = {
  USSR_CORE: 'USSR Core Territory',
  EASTERN_BLOC: 'Eastern Bloc Ally',
  NEUTRAL: 'Non-Aligned / Neutral',
  WESTERN_ALLIANCE: 'Western Alliance',
  AT_WAR: 'Active War Zone',
  NUCLEAR_DEVASTATION: 'Nuclear Wasteland',
};

export function App() {
  const [gameState, setGameState] = useState<GameState>(() =>
    createInitialGameState('STANDARD')
  );
  const [muted, setMuted] = useState(false);
  const [nukeTargetId, setNukeTargetId] = useState<string | null>(null);
  const [openPanel, setOpenPanel] = useState<ActiveTab | null>(null);
  const [focusedStation, setFocusedStation] = useState<ActiveTab | null>('MAP');
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [travelModalOpen, setTravelModalOpen] = useState(false);
  const [missionsModalOpen, setMissionsModalOpen] = useState(false);
  const [activeNpcId, setActiveNpcId] = useState<string | null>(null);
  const [controlPlatform, setControlPlatform] = useState<ControlPlatform>('AUTO');

  // Clean up expired missile strike animations after 2 seconds
  useEffect(() => {
    if (gameState.activeStrikes.length === 0) return;
    const timer = setTimeout(() => {
      setGameState((prev) => ({
        ...prev,
        activeStrikes: prev.activeStrikes.filter((s) => Date.now() - s.startedAt < 1800),
      }));
    }, 1850);
    return () => clearTimeout(timer);
  }, [gameState.activeStrikes]);

  const makeLog = (
    year: number,
    quarter: number,
    category: LogEntry['category'],
    message: string
  ): LogEntry => ({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    quarterLabel: `Q${quarter} ${year}`,
    category,
    message,
  });

  const applyMissionProgress = (
    state: GameState,
    matchType: Mission['type'],
    amount = 1
  ): GameState => {
    let anyCompleted = false;
    let ctrlGain = 0;
    let resGain = 0;
    let capGain = 0;
    let planGain = 0;
    let nukeGain = 0;
    const completionLogs: LogEntry[] = [];

    const nextMissions = state.missions.map((m) => {
      if (m.completed || m.type !== matchType) return m;
      const nextProg = Math.min(m.goalCount, m.progress + amount);
      const justFinished = nextProg >= m.goalCount;
      if (justFinished) {
        anyCompleted = true;
        ctrlGain += m.rewardControl;
        resGain += m.rewardResources;
        capGain += m.rewardCapital;
        planGain += m.rewardPlanBoost;
        nukeGain += m.rewardWarheads;
        completionLogs.push(
          makeLog(
            state.year,
            state.quarter,
            'Mission',
            `OPERATION COMPLETE: "${m.title}"! Kremlin awarded +${m.rewardResources} Resources, +${m.rewardControl}% Control${m.rewardWarheads > 0 ? `, +${m.rewardWarheads} Warhead` : ''}.`
          )
        );
      }
      return {
        ...m,
        progress: nextProg,
        completed: justFinished,
      };
    });

    if (!anyCompleted && completionLogs.length === 0 && nextMissions.every((m, idx) => m === state.missions[idx])) {
      return state;
    }

    if (anyCompleted) {
      soundEngine.playPlanSuccess();
    }

    const updatedSectors =
      planGain > 0
        ? state.activePlan.sectors.map((s) => ({
            ...s,
            currentOutput: s.currentOutput + Math.round(planGain / 4),
          }))
        : state.activePlan.sectors;

    return {
      ...state,
      missions: nextMissions,
      absoluteControl: clamp(state.absoluteControl + ctrlGain, 0, 100),
      stateResources: state.stateResources + resGain,
      politicalCapital: clamp(state.politicalCapital + capGain, 0, 140),
      nuclearWarheads: state.nuclearWarheads + nukeGain,
      activePlan:
        planGain > 0
          ? {
              ...state.activePlan,
              totalAchieved: state.activePlan.totalAchieved + planGain,
              sectors: updatedSectors,
            }
          : state.activePlan,
      logs: [...completionLogs, ...state.logs].slice(0, 40),
    };
  };

  const handleStartGame = (difficulty: Difficulty, platform: ControlPlatform) => {
    soundEngine.playStamp();
    setControlPlatform(platform);
    const fresh = createInitialGameState(difficulty);
    setGameState({ ...fresh, phase: 'PLAYING' });
  };

  const handleResetToTitle = () => {
    soundEngine.playClick();
    setNukeTargetId(null);
    setOpenPanel(null);
    setTravelModalOpen(false);
    setMissionsModalOpen(false);
    setActiveNpcId(null);
    setGameState(createInitialGameState('STANDARD'));
  };

  const handleToggleMute = () => {
    const nextMuted = soundEngine.toggleMute();
    setMuted(nextMuted);
  };

  const handleSetTab = (tab: ActiveTab) => {
    soundEngine.playClick();
    setFocusedStation(tab);
    setOpenPanel(tab);
    setGameState((prev) => ({ ...prev, activeTab: tab }));
  };

  const handleTravel = (locationId: string) => {
    soundEngine.playStamp();
    setTravelModalOpen(false);
    setMissionsModalOpen(false);
    setOpenPanel(null);
    setActiveNpcId(null);
    setGameState((prev) => {
      const reg = prev.regions.find((r) => r.id === locationId);
      const locTitle =
        locationId === 'office'
          ? 'Kremlin Command Palace'
          : locationId === 'bunker'
            ? 'Nuclear Command Bunker (Object-42)'
            : locationId === 'gulag'
              ? 'Kolyma Gulag Camp, Siberia'
              : reg
                ? `${reg.name} (${reg.capital})`
                : locationId;
      const newLog = makeLog(
        prev.year,
        prev.quarter,
        'Travel',
        `Stalin’s state convoy arrived at ${locTitle}.`
      );
      return applyMissionProgress(
        {
          ...prev,
          currentLocationId: locationId,
          selectedRegionId: reg ? reg.id : prev.selectedRegionId,
          logs: [newLog, ...prev.logs].slice(0, 40),
        },
        'VISIT_LOCATION',
        1
      );
    });
  };

  const handleSendNpcToGulag = (npcId: string) => {
    soundEngine.playPurgeGavel();
    setActiveNpcId(null);
    setGameState((prev) => {
      const npc = prev.worldNpcs.find((n) => n.id === npcId);
      if (!npc || npc.sentToGulag) return prev;
      const isForeignProfile = npc.role === 'Diplomat' || npc.role === 'Officer';
      const originLabel =
        prev.regions.find((r) => r.id === npc.locationId)?.name ?? npc.locationId;
      const newInmate = {
        id: `inmate-${npc.id}-${Date.now()}`,
        name: npc.name,
        title: npc.title,
        origin: originLabel,
        quarterSent: `Q${prev.quarter} ${prev.year}`,
      };
      const newLog = makeLog(
        prev.year,
        prev.quarter,
        'Gulag',
        `ARREST & DEPORTATION: ${npc.name} (${npc.title}) sent from ${originLabel} to Kolyma Gulag (+6 Plan Output/qtr, +5% Control).`
      );
      return applyMissionProgress(
        {
          ...prev,
          absoluteControl: clamp(prev.absoluteControl + 5, 0, 100),
          politicalCapital: clamp(prev.politicalCapital + 10, 0, 140),
          publicMorale: clamp(prev.publicMorale - (isForeignProfile ? 1 : 3), 0, 100),
          globalTension: clamp(prev.globalTension + (isForeignProfile ? 10 : 1), 0, 100),
          purgesExecuted: prev.purgesExecuted + 1,
          worldNpcs: prev.worldNpcs.map((n) =>
            n.id === npcId ? { ...n, sentToGulag: true } : n
          ),
          gulagInmates: [newInmate, ...prev.gulagInmates],
          logs: [newLog, ...prev.logs].slice(0, 40),
        },
        'ARREST_TARGET',
        1
      );
    });
  };

  const handleExtractNpcTribute = (npcId: string) => {
    soundEngine.playStamp();
    setActiveNpcId(null);
    setGameState((prev) => {
      const npc = prev.worldNpcs.find((n) => n.id === npcId);
      if (!npc) return prev;
      const updatedSectors = prev.activePlan.sectors.map((s) => ({
        ...s,
        currentOutput: s.currentOutput + 5,
      }));
      const newLog = makeLog(
        prev.year,
        prev.quarter,
        'Plan',
        `Direct Kremlin inspection with ${npc.name}: extracted +20 State Resources and +20 Plan Output.`
      );
      return {
        ...prev,
        stateResources: prev.stateResources + 20,
        publicMorale: clamp(prev.publicMorale - 2, 0, 100),
        activePlan: {
          ...prev.activePlan,
          totalAchieved: prev.activePlan.totalAchieved + 20,
          sectors: updatedSectors,
        },
        logs: [newLog, ...prev.logs].slice(0, 40),
      };
    });
  };

  const handleCollectWorldPickup = (pickupId: string) => {
    soundEngine.playStamp();
    setGameState((prev) => {
      if (prev.collectedPickupIds.includes(pickupId)) return prev;
      const pickup = getPickupsForLocation(prev.currentLocationId).find(
        (p) => p.id === pickupId
      );
      if (!pickup) return prev;

      let capitalDelta = 0;
      let resourceDelta = 20;
      let controlDelta = 0;
      let moraleDelta = 0;
      let planBoost = 0;
      let warheadProgressDelta = 0;
      let missionMatch: Mission['type'] = 'COLLECT_INTEL';
      let updatedRegions = prev.regions;

      if (pickup.kind === 'INTEL') {
        capitalDelta = 15;
        missionMatch = 'COLLECT_INTEL';
      } else if (pickup.kind === 'URANIUM') {
        warheadProgressDelta = 40;
        resourceDelta = 15;
        missionMatch = 'COLLECT_INTEL';
      } else if (pickup.kind === 'RADAR') {
        controlDelta = 4;
        resourceDelta = 25;
        missionMatch = 'SABOTAGE_RADAR';
        updatedRegions = prev.regions.map((r) =>
          r.id === prev.currentLocationId
            ? { ...r, militaryStrength: Math.max(10, r.militaryStrength - 10) }
            : r
        );
      } else if (pickup.kind === 'STEEL') {
        planBoost = 40;
        resourceDelta = 25;
        missionMatch = 'BOOST_PLAN';
      } else if (pickup.kind === 'BANNER') {
        controlDelta = 4;
        moraleDelta = 4;
        resourceDelta = 15;
        missionMatch = 'BOOST_PLAN';
      }

      const rawWhProg = prev.warheadBuildProgress + warheadProgressDelta;
      const extraWarheads = Math.floor(rawWhProg / 100);
      const nextWhProg = rawWhProg % 100;

      const updatedSectors =
        planBoost > 0
          ? prev.activePlan.sectors.map((s) => ({
              ...s,
              currentOutput: s.currentOutput + Math.round(planBoost / 4),
            }))
          : prev.activePlan.sectors;

      const newLog = makeLog(
        prev.year,
        prev.quarter,
        'Mission',
        `FIELD OBJECTIVE: Secured "${pickup.label}" (${pickup.hint}).`
      );

      return applyMissionProgress(
        {
          ...prev,
          collectedPickupIds: [...prev.collectedPickupIds, pickupId],
          politicalCapital: clamp(prev.politicalCapital + capitalDelta, 0, 140),
          stateResources: prev.stateResources + resourceDelta,
          absoluteControl: clamp(prev.absoluteControl + controlDelta, 0, 100),
          publicMorale: clamp(prev.publicMorale + moraleDelta, 0, 100),
          nuclearWarheads: prev.nuclearWarheads + extraWarheads,
          warheadBuildProgress: nextWhProg,
          regions: updatedRegions,
          activePlan:
            planBoost > 0
              ? {
                  ...prev.activePlan,
                  totalAchieved: prev.activePlan.totalAchieved + planBoost,
                  sectors: updatedSectors,
                }
              : prev.activePlan,
          logs: [newLog, ...prev.logs].slice(0, 40),
        },
        missionMatch,
        1
      );
    });
  };

  const handleSelectStation3D = (station: StationTarget) => {
    if (!station) return;
    if (station === 'ADVANCE') {
      handleAdvanceQuarter();
      return;
    }
    if (station === 'EXIT_OFFICE') {
      handleTravel('moscow');
      return;
    }
    if (station === 'ENTER_OFFICE') {
      handleTravel('office');
      return;
    }
    if (station === 'ENTER_BUNKER') {
      handleTravel('bunker');
      return;
    }
    if (station === 'OPEN_TRAVEL') {
      soundEngine.playClick();
      setTravelModalOpen(true);
      return;
    }
    if (station.startsWith('NPC:')) {
      soundEngine.playClick();
      setActiveNpcId(station.slice(4));
      return;
    }
    if (station.startsWith('PICKUP:')) {
      handleCollectWorldPickup(station.slice(7));
      return;
    }
    if (station === 'NUKE') {
      soundEngine.playClick();
      setFocusedStation('MAP');
      setOpenPanel('MAP');
      setGameState((prev) => ({ ...prev, activeTab: 'MAP' }));
      return;
    }
    handleSetTab(station as ActiveTab);
  };

  const handleSelectRegion = (regionId: string) => {
    soundEngine.playClick();
    setGameState((prev) => ({ ...prev, selectedRegionId: regionId }));
  };

  // Enact or Repeal Law
  const handleToggleLaw = (lawId: string) => {
    setGameState((prev) => {
      const targetLaw = prev.laws.find((l) => l.id === lawId);
      if (!targetLaw) return prev;

      if (!targetLaw.enacted && prev.politicalCapital < targetLaw.costCapital) {
        return prev;
      }

      soundEngine.playStamp();
      const nextEnacted = !targetLaw.enacted;
      const nextCapital = nextEnacted
        ? prev.politicalCapital - targetLaw.costCapital
        : prev.politicalCapital;

      const militaryDelta = nextEnacted
        ? targetLaw.effects.militaryMod
        : -Math.round(targetLaw.effects.militaryMod * 0.5);

      const newLog = makeLog(
        prev.year,
        prev.quarter,
        'Law',
        nextEnacted
          ? `Supreme Soviet enacted "${targetLaw.title}".`
          : `Decree "${targetLaw.title}" repealed by Kremlin order.`
      );

      return {
        ...prev,
        politicalCapital: nextCapital,
        redArmyReadiness: clamp(prev.redArmyReadiness + militaryDelta, 0, 100),
        laws: prev.laws.map((l) =>
          l.id === lawId ? { ...l, enacted: nextEnacted } : l
        ),
        logs: [newLog, ...prev.logs].slice(0, 40),
      };
    });
  };

  // Purge Specific Official (or Send to Siberian Gulag)
  const handlePurgeOfficial = (officialId: string, sendToGulag = false) => {
    setGameState((prev) => {
      const official = prev.officials.find((o) => o.id === officialId);
      if (!official || official.purged || prev.politicalCapital < 18) return prev;

      soundEngine.playPurgeGavel();
      const replacement = REPLACEMENT_LOYALISTS[official.department];
      const newLog = makeLog(
        prev.year,
        prev.quarter,
        sendToGulag ? 'Gulag' : 'Purge',
        sendToGulag
          ? `Sent ${official.name} (${official.role}) to Kolyma Gulag! Installed ${replacement.name}. +9% Control, +6 Plan Output/qtr.`
          : `Purged ${official.name} (${official.role}). Installed compliant loyalist ${replacement.name}. +9% Absolute Control.`
      );

      const nextInmates = sendToGulag
        ? [
            {
              id: `inmate-pol-${official.id}-${Date.now()}`,
              name: official.name,
              title: official.role,
              origin: 'Kremlin Politburo',
              quarterSent: `Q${prev.quarter} ${prev.year}`,
            },
            ...prev.gulagInmates,
          ]
        : prev.gulagInmates;

      return {
        ...prev,
        politicalCapital: prev.politicalCapital - 18,
        absoluteControl: clamp(prev.absoluteControl + 9, 0, 100),
        publicMorale: clamp(prev.publicMorale - 4, 0, 100),
        purgesExecuted: prev.purgesExecuted + 1,
        gulagInmates: nextInmates,
        officials: prev.officials.map((o) =>
          o.id === officialId
            ? {
                ...o,
                name: replacement.name,
                role: replacement.role,
                biography: replacement.biography,
                loyalty: 92,
                ambition: 24,
                competence: Math.max(48, o.competence - 26),
                purged: true,
                bonusLabel: 'Compliant replacement · Reduced departmental efficiency',
              }
            : o
        ),
        logs: [newLog, ...prev.logs].slice(0, 40),
      };
    });
  };

  // General Apparatus Purge
  const handleGeneralPurge = () => {
    setGameState((prev) => {
      if (prev.politicalCapital < 25) return prev;
      soundEngine.playPurgeGavel();

      const newLog = makeLog(
        prev.year,
        prev.quarter,
        'Purge',
        'Executed sweeping Kremlin apparatus purge. Politburo ambition suppressed across all ministries (+11% Control, -6% Morale).'
      );

      return {
        ...prev,
        politicalCapital: prev.politicalCapital - 25,
        absoluteControl: clamp(prev.absoluteControl + 11, 0, 100),
        publicMorale: clamp(prev.publicMorale - 6, 0, 100),
        purgesExecuted: prev.purgesExecuted + 1,
        officials: prev.officials.map((o) => ({
          ...o,
          loyalty: clamp(o.loyalty + 18, 0, 100),
          ambition: clamp(o.ambition - 16, 10, 100),
        })),
        logs: [newLog, ...prev.logs].slice(0, 40),
      };
    });
  };

  // Launch State Propaganda Campaign
  const handleLaunchCampaign = (campaignId: string) => {
    setGameState((prev) => {
      const camp = prev.campaigns.find((c) => c.id === campaignId);
      if (!camp || camp.activeRemaining > 0 || prev.stateResources < camp.costResources) {
        return prev;
      }

      soundEngine.playStamp();
      const newLog = makeLog(
        prev.year,
        prev.quarter,
        'Propaganda',
        `Launched "${camp.title}" via ${camp.outlet} for ${camp.durationQuarters} quarters.`
      );

      return {
        ...prev,
        stateResources: prev.stateResources - camp.costResources,
        campaigns: prev.campaigns.map((c) =>
          c.id === campaignId ? { ...c, activeRemaining: c.durationQuarters } : c
        ),
        logs: [newLog, ...prev.logs].slice(0, 40),
      };
    });
  };

  // Shift Five-Year Plan Sector Allocations (always sums to 100)
  const handleShiftAllocation = (sectorId: PlanSector['id'], delta: number) => {
    soundEngine.playClick();
    setGameState((prev) => {
      const sectors = prev.activePlan.sectors.map((s) => ({ ...s }));
      const target = sectors.find((s) => s.id === sectorId);
      if (!target) return prev;

      const nextVal = target.allocation + delta;
      if (nextVal < 10 || nextVal > 60) return prev;

      // Find donor/recipient sector with room to adjust oppositely
      const candidates = sectors
        .filter((s) => s.id !== sectorId)
        .sort((a, b) => (delta > 0 ? b.allocation - a.allocation : a.allocation - b.allocation));

      const partner = candidates.find((c) =>
        delta > 0 ? c.allocation - delta >= 10 : c.allocation - delta <= 60
      );
      if (!partner) return prev;

      target.allocation = nextVal;
      partner.allocation -= delta;

      return {
        ...prev,
        activePlan: {
          ...prev.activePlan,
          sectors,
        },
      };
    });
  };

  // Emergency Stakhanovite Drive
  const handleTriggerStakhanoviteDrive = () => {
    setGameState((prev) => {
      if (prev.stateResources < 40) return prev;
      soundEngine.playStamp();

      const boostPerSector = 24;
      const updatedSectors = prev.activePlan.sectors.map((s) => ({
        ...s,
        currentOutput: s.currentOutput + boostPerSector,
      }));
      const totalBoost = boostPerSector * updatedSectors.length;

      const newLog = makeLog(
        prev.year,
        prev.quarter,
        'Plan',
        `Emergency Stakhanovite Quota Drive ordered (+${totalBoost} total Five-Year Plan output).`
      );

      return applyMissionProgress(
        {
          ...prev,
          stateResources: prev.stateResources - 40,
          publicMorale: clamp(prev.publicMorale - 3, 0, 100),
          activePlan: {
            ...prev.activePlan,
            totalAchieved: prev.activePlan.totalAchieved + totalBoost,
            sectors: updatedSectors,
          },
          logs: [newLog, ...prev.logs].slice(0, 40),
        },
        'BOOST_PLAN',
        1
      );
    });
  };

  // Launch Nuclear Strike from Modal
  const handleConfirmNuclearStrike = () => {
    if (!nukeTargetId) return;

    soundEngine.playLaunchKlaxon();
    setTimeout(() => soundEngine.playDetonation(), 450);

    setGameState((prev) => {
      if (prev.nuclearWarheads <= 0) return prev;
      const target = prev.regions.find((r) => r.id === nukeTargetId);
      const moscow = prev.regions.find((r) => r.id === 'moscow');
      if (!target || !moscow) return prev;

      const wasAtWar = target.alignment === 'AT_WAR';
      const nextRadiation = clamp(target.radiationLevel + 55, 0, 100);
      const devastated = nextRadiation >= 85 || target.militaryStrength <= 35;

      const canRetaliate =
        target.hasNuclearArsenal &&
        prev.year >= target.nuclearReadyYear &&
        target.radiationLevel < 60;

      const retaliationControlLoss = canRetaliate ? 12 : 0;
      const retaliationResourceLoss = canRetaliate ? 45 : 0;
      const retaliationMoraleLoss = canRetaliate ? 10 : 3;

      const nextLogs: LogEntry[] = [
        makeLog(
          prev.year,
          prev.quarter,
          'Nuclear',
          `NUCLEAR STRIKE: Ballistic warhead detonated over ${target.capital} (${target.name}). Full-scale war declared!`
        ),
      ];

      if (canRetaliate) {
        nextLogs.unshift(
          makeLog(
            prev.year,
            prev.quarter,
            'War',
            `RETALIATION: ${target.name} launched counter-strike bombers against Soviet frontier (-12% Control, -45 Resources).`
          )
        );
      }

      const nextControl = clamp(prev.absoluteControl + 4 - retaliationControlLoss, 0, 100);
      const nextMorale = clamp(prev.publicMorale - retaliationMoraleLoss, 0, 100);

      const strikeVisual = {
        id: `strike-${Date.now()}`,
        fromX: moscow.x,
        fromY: moscow.y,
        toX: target.x,
        toY: target.y,
        targetName: target.name,
        startedAt: Date.now(),
      };

      const updatedRegions = prev.regions.map((r) => {
        if (r.id !== target.id) return r;
        return {
          ...r,
          alignment: devastated ? ('NUCLEAR_DEVASTATION' as const) : ('AT_WAR' as const),
          militaryStrength: clamp(r.militaryStrength - 52, 8, 100),
          radiationLevel: nextRadiation,
          warProgress: clamp(r.warProgress + 45, 0, 100),
        };
      });

      const collapsed = nextControl <= 15;

      return applyMissionProgress(
        {
          ...prev,
          nuclearWarheads: prev.nuclearWarheads - 1,
          nukesLaunched: prev.nukesLaunched + 1,
          warsStarted: wasAtWar ? prev.warsStarted : prev.warsStarted + 1,
          globalTension: clamp(prev.globalTension + 24, 0, 100),
          absoluteControl: nextControl,
          publicMorale: nextMorale,
          stateResources: Math.max(0, prev.stateResources - retaliationResourceLoss),
          regions: updatedRegions,
          activeStrikes: [...prev.activeStrikes, strikeVisual],
          logs: [...nextLogs, ...prev.logs].slice(0, 40),
          phase: collapsed ? 'GAME_OVER' : prev.phase,
          victory: false,
          gameOverReason: collapsed
            ? 'Retaliatory nuclear devastation shattered Kremlin infrastructure and ended Soviet central authority.'
            : prev.gameOverReason,
        },
        'NUKE_STRIKE',
        1
      );
    });

    setNukeTargetId(null);
  };

  // Conventional Red Army Operation / Invasion
  const handleDeployRedArmy = (regionId: string) => {
    setGameState((prev) => {
      if (prev.stateResources < 35) return prev;
      const target = prev.regions.find((r) => r.id === regionId);
      if (!target || target.alignment === 'USSR_CORE') return prev;

      soundEngine.playStamp();
      const wasAtWar = target.alignment === 'AT_WAR';
      const armyAdvantage = Math.max(18, Math.round((prev.redArmyReadiness - target.militaryStrength * 0.45) * 0.6));
      const nextWarProgress = clamp(target.warProgress + armyAdvantage, 0, 100);
      const conquered = nextWarProgress >= 100;

      const newLog = makeLog(
        prev.year,
        prev.quarter,
        'War',
        conquered
          ? `Red Army armored divisions secured ${target.name}. Territory integrated into the Eastern Bloc (+${target.industrialSpoils} Resources, +7% Control).`
          : `Red Army offensive launched against ${target.name} (Campaign progress: ${nextWarProgress}%).`
      );

      return applyMissionProgress(
        {
          ...prev,
          stateResources:
            prev.stateResources - 35 + (conquered ? target.industrialSpoils : 0),
          absoluteControl: clamp(prev.absoluteControl + (conquered ? 7 : 1), 0, 100),
          globalTension: clamp(prev.globalTension + (wasAtWar ? 4 : 11), 0, 100),
          warsStarted: wasAtWar ? prev.warsStarted : prev.warsStarted + 1,
          regions: prev.regions.map((r) =>
            r.id === regionId
              ? {
                  ...r,
                  alignment: conquered ? 'EASTERN_BLOC' : 'AT_WAR',
                  warProgress: conquered ? 0 : nextWarProgress,
                  militaryStrength: clamp(r.militaryStrength - 18, 15, 100),
                }
              : r
          ),
          logs: [newLog, ...prev.logs].slice(0, 40),
        },
        'NUKE_STRIKE',
        1
      );
    });
  };

  // KGB Covert Coup / Sabotage Operation
  const handleKgbOperation = (regionId: string) => {
    setGameState((prev) => {
      if (prev.politicalCapital < 22) return prev;
      const target = prev.regions.find((r) => r.id === regionId);
      if (!target || target.alignment === 'USSR_CORE' || target.alignment === 'EASTERN_BLOC') {
        return prev;
      }

      soundEngine.playPurgeGavel();
      const coupSucceeded = target.alignment === 'NEUTRAL' || target.militaryStrength <= 48;
      const newLog = makeLog(
        prev.year,
        prev.quarter,
        'Purge',
        coupSucceeded
          ? `KGB COUP: Pro-Soviet committee seized power in ${target.capital}! ${target.name} joined the Eastern Bloc (+5% Control, +30 Resources).`
          : `KGB SABOTAGE: Agents crippled defenses in ${target.name} (-28 Garrison, +25 Resources).`
      );

      return {
        ...prev,
        politicalCapital: prev.politicalCapital - 22,
        stateResources: prev.stateResources + (coupSucceeded ? 30 : 25),
        absoluteControl: clamp(prev.absoluteControl + (coupSucceeded ? 5 : 2), 0, 100),
        globalTension: clamp(prev.globalTension + 7, 0, 100),
        regions: prev.regions.map((r) =>
          r.id === regionId
            ? {
                ...r,
                alignment: coupSucceeded ? 'EASTERN_BLOC' : r.alignment,
                militaryStrength: Math.max(12, r.militaryStrength - 28),
                warProgress: r.alignment === 'AT_WAR' ? clamp(r.warProgress + 30, 0, 100) : r.warProgress,
              }
            : r
        ),
        logs: [newLog, ...prev.logs].slice(0, 40),
      };
    });
  };

  // Diplomatic Coercion / Alliance Stabilization
  const handleDiplomaticPressure = (regionId: string) => {
    setGameState((prev) => {
      if (prev.politicalCapital < 18) return prev;
      const target = prev.regions.find((r) => r.id === regionId);
      if (!target || target.alignment === 'USSR_CORE') return prev;

      soundEngine.playClick();
      const aligned = target.alignment === 'NEUTRAL';
      const newLog = makeLog(
        prev.year,
        prev.quarter,
        'Dispatch',
        aligned
          ? `Kremlin diplomats brought ${target.name} into the Soviet Economic Sphere.`
          : `Applied diplomatic pressure on ${target.name} (+25 State Resources, -5 Tension).`
      );

      return {
        ...prev,
        politicalCapital: prev.politicalCapital - 18,
        stateResources: prev.stateResources + 25,
        globalTension: clamp(prev.globalTension - 5, 0, 100),
        regions: prev.regions.map((r) =>
          r.id === regionId && aligned ? { ...r, alignment: 'EASTERN_BLOC' } : r
        ),
        logs: [newLog, ...prev.logs].slice(0, 40),
      };
    });
  };

  // Domestic Core Action: Rush Atomic Warhead Assembly
  const handleBuildWarhead = () => {
    setGameState((prev) => {
      if (prev.stateResources < 55) return prev;
      soundEngine.playStamp();

      const nextProgress = prev.warheadBuildProgress + 50;
      const built = nextProgress >= 100;
      const newLog = makeLog(
        prev.year,
        prev.quarter,
        'Nuclear',
        built
          ? 'Arzamas-16 completed a new operational atomic warhead (+1 Warhead).'
          : 'Allocated emergency plutonium & enrichment funding to Arzamas-16 (+50% warhead assembly).'
      );

      return {
        ...prev,
        stateResources: prev.stateResources - 55,
        nuclearWarheads: prev.nuclearWarheads + (built ? 1 : 0),
        warheadBuildProgress: built ? nextProgress - 100 : nextProgress,
        logs: [newLog, ...prev.logs].slice(0, 40),
      };
    });
  };

  // Advance One Quarter (Core Turn Simulation)
  const handleAdvanceQuarter = () => {
    soundEngine.playClick();

    setGameState((prev) => {
      if (prev.activeDispatch || prev.planEvaluation || prev.phase !== 'PLAYING') {
        return prev;
      }

      const nextQuarterRaw = prev.quarter + 1;
      const nextQuarter = (nextQuarterRaw > 4 ? 1 : nextQuarterRaw) as 1 | 2 | 3 | 4;
      const nextYear = nextQuarterRaw > 4 ? prev.year + 1 : prev.year;
      const nextTurn = prev.turnCount + 1;

      const quarterLogs: LogEntry[] = [];

      // 1. Law Modifiers
      let lawPlanMod = 0;
      let lawMoraleMod = 0;
      let lawControlMod = 0;
      let lawWarheadMod = 0;
      prev.laws.forEach((l) => {
        if (!l.enacted) return;
        lawPlanMod += l.effects.planOutputMod;
        lawMoraleMod += l.effects.moralePerQuarter;
        lawControlMod += l.effects.controlPerQuarter;
        lawWarheadMod += l.effects.warheadProgressMod;
      });

      // 2. Active Propaganda Modifiers
      let propMoraleMod = 0;
      let propControlMod = 0;
      let propPlanPct = 0;
      const nextCampaigns = prev.campaigns.map((c) => {
        if (c.activeRemaining <= 0) return c;
        propMoraleMod += c.moralePerQuarter;
        propControlMod += c.controlPerQuarter;
        propPlanPct += c.planBonusPercent;
        return { ...c, activeRemaining: c.activeRemaining - 1 };
      });

      // 3. Politburo Officials & Plot Risk
      let officialPlanBonus = 0;
      let officialCapitalBonus = 2;
      let officialWarheadBonus = 0;
      let officialMoraleBonus = 0;
      let plotControlLoss = 0;
      let plotPlanPenalty = 0;

      const updatedOfficials = prev.officials.map((o) => {
        if (!o.purged) {
          if (o.department === 'Industry') officialPlanBonus += Math.round(o.competence * 0.16);
          if (o.department === 'Foreign Affairs') officialCapitalBonus += 4;
          if (o.department === 'Security') officialWarheadBonus += 10;
          if (o.department === 'Ideology') officialMoraleBonus += 2;

          // Ambition creeps up slightly in Hardline or when Control dips
          const ambitionGain = prev.difficulty === 'HARDLINE' ? 2 : 1;
          const nextAmbition = clamp(o.ambition + ambitionGain, 0, 100);
          const nextLoyalty = clamp(
            o.loyalty + (prev.absoluteControl >= 65 ? 0 : -2),
            0,
            100
          );

          if (nextAmbition - nextLoyalty >= 24 && Math.random() < 0.45) {
            plotControlLoss += 5;
            plotPlanPenalty += 22;
            quarterLogs.push(
              makeLog(
                nextYear,
                nextQuarter,
                'Purge',
                `INTERNAL SABOTAGE: ${o.name}'s faction undermined Kremlin directives (-5% Control, -22 Plan Output).`
              )
            );
          }

          return { ...o, ambition: nextAmbition, loyalty: nextLoyalty };
        } else {
          // Purged replacement loyalist provides modest base support
          if (o.department === 'Industry') officialPlanBonus += 5;
          if (o.department === 'Foreign Affairs') officialCapitalBonus += 2;
          return o;
        }
      });

      // 4. Five-Year Plan Sector Production
      const moraleEfficiency =
        prev.publicMorale >= 50 ? 1 : Math.max(0.62, (prev.publicMorale + 35) / 100);
      const propagandaMultiplier = 1 + propPlanPct / 100;

      let totalQuarterOutput = 0;
      let atomicSectorGain = 0;
      let grainMoraleBuffer = 0;
      let steelResourceGain = 0;

      const gulagSectorBonus = Math.round((prev.gulagInmates.length * 6) / 4);
      const gulagResourceGain = prev.gulagInmates.length * 4;

      const nextSectors = prev.activePlan.sectors.map((s) => {
        const shareFactor = s.allocation / 25;
        const rawOut =
          (s.quarterlyBase * shareFactor + lawPlanMod * 0.25 + officialPlanBonus * 0.25) *
          moraleEfficiency *
          propagandaMultiplier;
        const sectorOut = Math.max(
          6,
          Math.round(rawOut - plotPlanPenalty * 0.25 + gulagSectorBonus)
        );
        totalQuarterOutput += sectorOut;

        if (s.id === 'atomic') atomicSectorGain = Math.round(s.allocation * 0.65);
        if (s.id === 'grain') grainMoraleBuffer = s.allocation >= 25 ? 2 : s.allocation < 15 ? -2 : 0;
        if (s.id === 'steel' || s.id === 'rail') steelResourceGain += Math.round(s.allocation * 0.65);

        return {
          ...s,
          currentOutput: s.currentOutput + sectorOut,
        };
      });

      const nextPlanTotal = prev.activePlan.totalAchieved + totalQuarterOutput;
      const nextQuartersElapsed = prev.activePlan.quartersElapsed + 1;

      // 5. Warhead Assembly Progression
      const nextWarheadProgRaw =
        prev.warheadBuildProgress + atomicSectorGain + lawWarheadMod + officialWarheadBonus;
      const newWarheads = Math.floor(nextWarheadProgRaw / 100);
      const nextWarheadProg = nextWarheadProgRaw % 100;
      if (newWarheads > 0) {
        quarterLogs.push(
          makeLog(
            nextYear,
            nextQuarter,
            'Nuclear',
            `Arzamas-16 delivered ${newWarheads} new strategic warhead${newWarheads > 1 ? 's' : ''} to Moscow.`
          )
        );
      }

      // 6. Active Wars Resolution
      let warResourceDrain = 0;
      let warMoraleDrain = 0;
      let warControlDelta = 0;
      const nextRegions = prev.regions.map((r) => {
        if (r.alignment !== 'AT_WAR') return r;
        warResourceDrain += 12;
        warMoraleDrain += 2;
        const push = Math.max(10, Math.round((prev.redArmyReadiness - r.militaryStrength * 0.5) * 0.35));
        const nextProg = clamp(r.warProgress + push, 0, 100);
        if (nextProg >= 100) {
          warControlDelta += 6;
          quarterLogs.push(
            makeLog(
              nextYear,
              nextQuarter,
              'War',
              `VICTORY: ${r.name} capitulated to Red Army forces (+6% Absolute Control).`
            )
          );
          return {
            ...r,
            alignment: 'EASTERN_BLOC' as const,
            warProgress: 0,
          };
        }
        return { ...r, warProgress: nextProg };
      });

      // 7. Totals Update
      const nextResources = Math.max(
        0,
        prev.stateResources + 28 + steelResourceGain + gulagResourceGain - warResourceDrain
      );
      const nextCapital = clamp(prev.politicalCapital + 8 + officialCapitalBonus, 0, 120);
      const nextMorale = clamp(
        prev.publicMorale +
          lawMoraleMod +
          propMoraleMod +
          officialMoraleBonus +
          grainMoraleBuffer -
          warMoraleDrain,
        0,
        100
      );
      const nextControl = clamp(
        prev.absoluteControl +
          lawControlMod +
          propControlMod +
          warControlDelta -
          plotControlLoss -
          (nextMorale < 30 ? 4 : 0),
        0,
        100
      );

      // 8. Check Five-Year Plan Completion / Deadline
      const planReachedTarget = nextPlanTotal >= prev.activePlan.totalTarget;
      const planDeadlineHit = nextQuartersElapsed >= prev.activePlan.quartersTotal;
      let planEval: PlanEvaluationResult | null = null;
      let nextCompletedPlans = prev.completedPlans;
      let nextFailedPlans = prev.failedPlans;
      let evaluatedControl = nextControl;
      let evaluatedResources = nextResources;
      let evaluatedCapital = nextCapital;

      if (planReachedTarget || planDeadlineHit) {
        const succeeded = nextPlanTotal >= prev.activePlan.totalTarget;
        if (succeeded) {
          soundEngine.playPlanSuccess();
          nextCompletedPlans += 1;
          const ctrlGain = 14;
          evaluatedControl = clamp(nextControl + ctrlGain, 0, 100);
          evaluatedResources += 65;
          evaluatedCapital += 22;
          planEval = {
            planNumber: prev.activePlan.planNumber,
            planTitle: prev.activePlan.title,
            achieved: nextPlanTotal,
            target: prev.activePlan.totalTarget,
            succeeded: true,
            controlDelta: ctrlGain,
            summary:
              'Heavy industry, rail networks, and state combines exceeded Gosplan quotas. Your absolute authority across the USSR is cemented.',
          };
          quarterLogs.push(
            makeLog(
              nextYear,
              nextQuarter,
              'Plan',
              `PLAN ${prev.activePlan.planNumber} FULFILLED (${nextPlanTotal}/${prev.activePlan.totalTarget}). +14% Absolute Control.`
            )
          );
        } else {
          soundEngine.playPurgeGavel();
          nextFailedPlans += 1;
          const ctrlLoss = -22;
          evaluatedControl = clamp(nextControl + ctrlLoss, 0, 100);
          planEval = {
            planNumber: prev.activePlan.planNumber,
            planTitle: prev.activePlan.title,
            achieved: nextPlanTotal,
            target: prev.activePlan.totalTarget,
            succeeded: false,
            controlDelta: ctrlLoss,
            summary:
              'Factories missed critical Five-Year Plan targets. Factions inside the Politburo question Kremlin leadership (-22% Absolute Control).',
          };
          quarterLogs.push(
            makeLog(
              nextYear,
              nextQuarter,
              'Plan',
              `PLAN ${prev.activePlan.planNumber} FAILED (${nextPlanTotal}/${prev.activePlan.totalTarget}). -22% Absolute Control.`
            )
          );
        }
      }

      // 9. Check Victory / Defeat
      let nextPhase: GameState['phase'] = prev.phase;
      let victory = false;
      let gameOverReason = '';

      if (evaluatedControl <= 15) {
        nextPhase = 'GAME_OVER';
        victory = false;
        gameOverReason =
          'Absolute Control collapsed below critical threshold. A coalition of Politburo rivals and Red Army marshals seized the Kremlin.';
      } else if (nextMorale <= 5) {
        nextPhase = 'GAME_OVER';
        victory = false;
        gameOverReason =
          'Widespread industrial strikes and republic-wide unrest paralyzed the Soviet state.';
      } else if (nextCompletedPlans >= 3 && !planEval) {
        nextPhase = 'GAME_OVER';
        victory = true;
        gameOverReason =
          'All three Five-Year Plans succeeded under iron Kremlin discipline. The USSR stands unchallenged as an atomic superpower.';
      }

      // 10. Trigger Periodic Kremlin Dispatch (if no plan modal & still playing)
      let nextDispatch = null;
      let nextUsedDispatches = prev.usedDispatchIds;
      if (!planEval && nextPhase === 'PLAYING' && nextTurn % 3 === 0) {
        const available = DISPATCH_EVENTS.filter((d) => !prev.usedDispatchIds.includes(d.id));
        const pool = available.length > 0 ? available : DISPATCH_EVENTS;
        const chosen = pool[nextTurn % pool.length];
        nextDispatch = chosen;
        nextUsedDispatches = available.length > 0 ? [...prev.usedDispatchIds, chosen.id] : [chosen.id];
      }

      return {
        ...prev,
        phase: nextPhase,
        victory,
        gameOverReason,
        year: nextYear,
        quarter: nextQuarter,
        turnCount: nextTurn,
        absoluteControl: evaluatedControl,
        publicMorale: nextMorale,
        stateResources: evaluatedResources,
        politicalCapital: evaluatedCapital,
        nuclearWarheads: prev.nuclearWarheads + newWarheads,
        warheadBuildProgress: nextWarheadProg,
        regions: nextRegions,
        officials: updatedOfficials,
        campaigns: nextCampaigns,
        activePlan: {
          ...prev.activePlan,
          quartersElapsed: nextQuartersElapsed,
          totalAchieved: nextPlanTotal,
          sectors: nextSectors,
        },
        completedPlans: nextCompletedPlans,
        failedPlans: nextFailedPlans,
        planEvaluation: planEval,
        activeDispatch: nextDispatch,
        usedDispatchIds: nextUsedDispatches,
        logs: [...quarterLogs, ...prev.logs].slice(0, 40),
      };
    });
  };

  // Acknowledge Five-Year Plan Evaluation -> Roll next plan or finish game
  const handleAcknowledgePlan = () => {
    soundEngine.playStamp();
    setGameState((prev) => {
      if (!prev.planEvaluation) return prev;
      if (prev.completedPlans >= 3) {
        return {
          ...prev,
          planEvaluation: null,
          phase: 'GAME_OVER',
          victory: true,
          gameOverReason:
            'All three Five-Year Plans fulfilled! Under your iron leadership from Moscow, the USSR achieved industrial mastery and absolute political control.',
        };
      }
      if (prev.absoluteControl <= 15) {
        return {
          ...prev,
          planEvaluation: null,
          phase: 'GAME_OVER',
          victory: false,
          gameOverReason:
            'Failure of the Five-Year Plan eroded Kremlin authority beyond recovery.',
        };
      }

      const nextPlanNum = prev.activePlan.planNumber + 1;
      const nextPlan = createFiveYearPlan(nextPlanNum);
      return {
        ...prev,
        planEvaluation: null,
        activePlan: nextPlan,
        logs: [
          makeLog(
            prev.year,
            prev.quarter,
            'Plan',
            `Inaugurated ${nextPlan.title} (Target: ${nextPlan.totalTarget} units).`
          ),
          ...prev.logs,
        ].slice(0, 40),
      };
    });
  };

  // Resolve Dispatch Decision
  const handleSelectDispatchChoice = (choice: DispatchChoice) => {
    soundEngine.playStamp();
    setGameState((prev) => {
      if (!prev.activeDispatch) return prev;
      const eff = choice.effects;
      const planBoost = eff.planBoost ?? 0;

      const updatedSectors =
        planBoost !== 0
          ? prev.activePlan.sectors.map((s) => ({
              ...s,
              currentOutput: s.currentOutput + Math.round(planBoost / 4),
            }))
          : prev.activePlan.sectors;

      const newLog = makeLog(
        prev.year,
        prev.quarter,
        'Dispatch',
        `${prev.activeDispatch.title}: "${choice.label}".`
      );

      const nextControl = clamp(prev.absoluteControl + (eff.control ?? 0), 0, 100);
      const collapsed = nextControl <= 15;

      return {
        ...prev,
        activeDispatch: null,
        absoluteControl: nextControl,
        publicMorale: clamp(prev.publicMorale + (eff.morale ?? 0), 0, 100),
        stateResources: Math.max(0, prev.stateResources + (eff.resources ?? 0)),
        politicalCapital: clamp(prev.politicalCapital + (eff.capital ?? 0), 0, 120),
        redArmyReadiness: clamp(prev.redArmyReadiness + (eff.military ?? 0), 0, 100),
        nuclearWarheads: Math.max(0, prev.nuclearWarheads + (eff.warheads ?? 0)),
        globalTension: clamp(prev.globalTension + (eff.tension ?? 0), 0, 100),
        activePlan: {
          ...prev.activePlan,
          totalAchieved: prev.activePlan.totalAchieved + planBoost,
          sectors: updatedSectors,
        },
        logs: [newLog, ...prev.logs].slice(0, 40),
        phase: collapsed ? 'GAME_OVER' : prev.phase,
        victory: false,
        gameOverReason: collapsed
          ? 'Accumulated political crises toppled Kremlin control.'
          : prev.gameOverReason,
      };
    });
  };

  if (gameState.phase === 'TITLE_MENU') {
    return (
      <TitleScreen
        controlPlatform={controlPlatform}
        onSelectPlatform={setControlPlatform}
        onStartGame={handleStartGame}
      />
    );
  }

  if (gameState.phase === 'GAME_OVER') {
    return <GameOverModal gameState={gameState} onPlayAgain={handleResetToTitle} />;
  }

  const selectedRegion =
    gameState.regions.find((r) => r.id === gameState.selectedRegionId) ?? gameState.regions[0];
  const nukeTargetRegion =
    nukeTargetId ? gameState.regions.find((r) => r.id === nukeTargetId) ?? null : null;

  const planPct = Math.min(
    100,
    Math.round((gameState.activePlan.totalAchieved / gameState.activePlan.totalTarget) * 100)
  );
  const controlStatus =
    gameState.absoluteControl >= 65
      ? 'Absolute'
      : gameState.absoluteControl >= 35
        ? 'Strained'
        : 'Critical';

  const activeNpc = activeNpcId
    ? gameState.worldNpcs.find((n) => n.id === activeNpcId) ?? null
    : null;

  const activeMissions = gameState.missions.filter((m) => !m.completed);
  const completedMissionsCount = gameState.missions.length - activeMissions.length;
  const primaryMission = activeMissions[0] ?? null;
  const currentLocationPickups = getPickupsForLocation(gameState.currentLocationId);

  const isModalOpen = Boolean(
    openPanel ||
      nukeTargetRegion ||
      gameState.activeDispatch ||
      gameState.planEvaluation ||
      travelModalOpen ||
      missionsModalOpen ||
      activeNpc
  );

  return (
    <div className="relative h-dvh w-screen overflow-hidden bg-[#0B0C10] text-[#F1EFEA]">
      {/* Full-Viewport First-Person 3D Open-World Kremlin & Foreign Nations */}
      <KremlinOffice3D
        currentLocationId={gameState.currentLocationId}
        regions={gameState.regions}
        worldNpcs={gameState.worldNpcs}
        gulagInmates={gameState.gulagInmates}
        worldPickups={currentLocationPickups}
        collectedPickupIds={gameState.collectedPickupIds}
        activeStrikes={gameState.activeStrikes}
        nuclearWarheads={gameState.nuclearWarheads}
        planProgressPct={planPct}
        globalTension={gameState.globalTension}
        absoluteControl={gameState.absoluteControl}
        onSelectStation={handleSelectStation3D}
        focusedStation={focusedStation}
        isModalOpen={isModalOpen}
        controlPlatform={controlPlatform}
      />

      {/* Compact Top-Left Active Operation Tracker */}
      {!isModalOpen && primaryMission && (
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            setMissionsModalOpen(true);
          }}
          className="absolute top-[110px] sm:top-26 left-3 sm:left-5 z-10 max-w-[calc(100vw-134px)] sm:max-w-xs text-left px-2.5 sm:px-3.5 py-2 sm:py-2.5 bg-[#121316]/90 hover:bg-[#191C22]/95 border border-[#D4A338]/40 rounded-md transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2 sm:gap-3 text-[10px] sm:text-[11px] font-mono text-[#D4A338]">
            <span className="flex items-center gap-1.5 font-semibold truncate">
              <Target className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{primaryMission.title.toUpperCase()}</span>
            </span>
            <span className="shrink-0 tabular-nums">
              {primaryMission.progress}/{primaryMission.goalCount}
            </span>
          </div>
          <p className="text-[11px] sm:text-xs text-[#D1CFC7] mt-0.5 sm:mt-1 leading-snug line-clamp-2">
            {primaryMission.description}
          </p>
        </button>
      )}

      {/* Minimal Top Status Bar (Solid translucent dark surface, zero backdrop-blur) */}
      <header className="absolute top-0 left-0 right-0 z-20 bg-[#121316]/92 border-b border-white/10">
        <div className="max-w-[1440px] mx-auto px-3 sm:px-5 py-1.5 sm:py-2.5 flex items-center justify-between gap-3 sm:gap-6">
          <div className="flex items-center gap-2.5 sm:gap-4 min-w-0">
            <span className="font-display text-base sm:text-lg font-bold tracking-tight text-[#F1EFEA] whitespace-nowrap truncate">
              Kremlin Command
            </span>
            <span className="text-[11px] sm:text-xs font-mono text-[#D4A338] tabular-nums whitespace-nowrap">
              Q{gameState.quarter} {gameState.year}
              <span className="hidden sm:inline">
                {' '}
                · Plan {gameState.activePlan.planNumber} ({gameState.completedPlans}/3)
              </span>
            </span>
          </div>

          <div className="hidden lg:flex items-center gap-5 text-xs font-mono tabular-nums">
            <div>
              <span className="text-[#9CA3AF]">CONTROL </span>
              <span
                className={`font-semibold ${
                  gameState.absoluteControl <= 30 ? 'text-[#C82829]' : 'text-[#F1EFEA]'
                }`}
              >
                {gameState.absoluteControl}% · {controlStatus}
              </span>
            </div>
            <div>
              <span className="text-[#9CA3AF]">PLAN </span>
              <span className="text-[#D4A338] font-semibold">{planPct}%</span>
            </div>
            <div>
              <span className="text-[#9CA3AF]">MORALE </span>
              <span
                className={`font-semibold ${
                  gameState.publicMorale < 35 ? 'text-[#F59E0B]' : 'text-[#F1EFEA]'
                }`}
              >
                {gameState.publicMorale}%
              </span>
            </div>
            <div>
              <span className="text-[#9CA3AF]">WARHEADS </span>
              <span className="text-[#C82829] font-semibold">{gameState.nuclearWarheads}</span>
            </div>
            <div>
              <span className="text-[#9CA3AF]">RESOURCES </span>
              <span className="text-[#F1EFEA] font-semibold">{gameState.stateResources}</span>
            </div>
            <div>
              <span className="text-[#9CA3AF]">CAPITAL </span>
              <span className="text-[#F1EFEA] font-semibold">{gameState.politicalCapital}</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setControlPlatform((prev) => {
                  if (prev === 'MOBILE') return 'PC';
                  if (prev === 'PC') return 'MOBILE';
                  const autoMobile =
                    typeof window !== 'undefined' &&
                    (window.matchMedia('(pointer: coarse)').matches ||
                      navigator.maxTouchPoints > 0 ||
                      window.innerWidth < 768);
                  return autoMobile ? 'PC' : 'MOBILE';
                });
              }}
              aria-label="Switch PC or Mobile controls"
              title={
                controlPlatform === 'MOBILE'
                  ? 'Controls: Mobile Touch (click to switch to PC)'
                  : controlPlatform === 'PC'
                    ? 'Controls: PC Mouse & Keys (click to switch to Mobile)'
                    : 'Controls: Auto (click to toggle PC / Mobile)'
              }
              className="px-2 sm:px-2.5 py-2 text-[11px] font-mono text-[#D1CFC7] hover:text-white bg-[#1A1C22] border border-white/10 rounded transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              {controlPlatform === 'MOBILE' ? (
                <>
                  <Smartphone className="w-3.5 h-3.5 text-[#D4A338]" />
                  <span className="hidden sm:inline">Mobile</span>
                </>
              ) : controlPlatform === 'PC' ? (
                <>
                  <Monitor className="w-3.5 h-3.5 text-[#93C5FD]" />
                  <span className="hidden sm:inline">PC</span>
                </>
              ) : (
                <>
                  <Monitor className="w-3.5 h-3.5 text-[#9CA3AF]" />
                  <span className="hidden sm:inline">Auto</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleToggleMute}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              className="p-2 text-[#9CA3AF] hover:text-white bg-[#1A1C22] border border-white/10 rounded transition-colors cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={handleResetToTitle}
              aria-label="Restart simulation"
              className="p-2 text-[#9CA3AF] hover:text-white bg-[#1A1C22] border border-white/10 rounded transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Compact Mobile / Tablet KPI Strip */}
        <div className="lg:hidden px-3 pb-1.5 flex items-center gap-3.5 overflow-x-auto no-scrollbar text-[11px] font-mono tabular-nums border-t border-white/5 pt-1">
          <span className="whitespace-nowrap shrink-0">
            <span className="text-[#9CA3AF]">CTRL </span>
            <span
              className={`font-semibold ${
                gameState.absoluteControl <= 30 ? 'text-[#C82829]' : 'text-[#F1EFEA]'
              }`}
            >
              {gameState.absoluteControl}%
            </span>
          </span>
          <span className="whitespace-nowrap shrink-0">
            <span className="text-[#9CA3AF]">PLAN </span>
            <span className="text-[#D4A338] font-semibold">
              {planPct}% ({gameState.completedPlans}/3)
            </span>
          </span>
          <span className="whitespace-nowrap shrink-0">
            <span className="text-[#9CA3AF]">MORALE </span>
            <span
              className={`font-semibold ${
                gameState.publicMorale < 35 ? 'text-[#F59E0B]' : 'text-[#F1EFEA]'
              }`}
            >
              {gameState.publicMorale}%
            </span>
          </span>
          <span className="whitespace-nowrap shrink-0">
            <span className="text-[#9CA3AF]">NUKES </span>
            <span className="text-[#C82829] font-semibold">{gameState.nuclearWarheads}</span>
          </span>
          <span className="whitespace-nowrap shrink-0">
            <span className="text-[#9CA3AF]">RES </span>
            <span className="text-[#F1EFEA] font-semibold">{gameState.stateResources}</span>
          </span>
          <span className="whitespace-nowrap shrink-0">
            <span className="text-[#9CA3AF]">CAP </span>
            <span className="text-[#F1EFEA] font-semibold">{gameState.politicalCapital}</span>
          </span>
        </div>
      </header>

      {/* Collapsible Unified Bottom Command Dock */}
      <div
        className={`fixed left-1/2 -translate-x-1/2 z-20 transition-transform duration-200 max-w-[min(940px,96vw)] w-full sm:w-max ${
          dockCollapsed ? 'bottom-0 translate-y-[calc(100%-34px)]' : 'bottom-2 sm:bottom-5 translate-y-0'
        }`}
      >
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => setDockCollapsed((v) => !v)}
            className="flex items-center gap-1.5 px-3 py-1 bg-[#16181E] border border-b-0 border-white/15 rounded-t-md text-xs font-medium text-[#C4C1B8] hover:text-white cursor-pointer"
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                Show Controls
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5" />
                Hide Controls
              </>
            )}
          </button>
        </div>

        <div className="flex flex-nowrap sm:flex-wrap items-center justify-start sm:justify-center gap-1.5 sm:gap-2 p-1.5 sm:p-2.5 bg-[#16181E]/95 border border-white/15 rounded-lg overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() =>
              handleTravel(gameState.currentLocationId === 'office' ? 'moscow' : 'office')
            }
            className="px-3 sm:px-3.5 py-2.5 sm:py-2 text-xs font-semibold bg-[#222834] hover:bg-[#2F3748] text-[#FDE68A] border border-[#D4A338]/40 rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer"
          >
            <DoorOpen className="w-3.5 h-3.5" />
            {gameState.currentLocationId === 'office' ? 'Step Outside' : 'Kremlin Palace'}
          </button>

          <button
            type="button"
            onClick={() =>
              handleTravel(gameState.currentLocationId === 'bunker' ? 'moscow' : 'bunker')
            }
            className="px-3 sm:px-3.5 py-2.5 sm:py-2 text-xs font-semibold bg-[#2A1A1C] hover:bg-[#3C2225] text-[#FCA5A5] border border-[#C82829]/45 rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer"
          >
            <Radiation className="w-3.5 h-3.5" />
            {gameState.currentLocationId === 'bunker' ? 'Exit Bunker' : 'Nuclear Bunker'}
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setTravelModalOpen(true);
            }}
            className="px-3 sm:px-3.5 py-2.5 sm:py-2 text-xs font-semibold bg-[#1E2028] hover:bg-[#272A34] text-[#93C5FD] border border-white/15 rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer"
          >
            <Plane className="w-3.5 h-3.5" />
            Travel World
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setMissionsModalOpen(true);
            }}
            className="px-3 sm:px-3.5 py-2.5 sm:py-2 text-xs font-semibold bg-[#221F16] hover:bg-[#312C1D] text-[#FDE68A] border border-[#D4A338]/40 rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer"
          >
            <Target className="w-3.5 h-3.5" />
            Missions ({completedMissionsCount}/{gameState.missions.length})
          </button>

          {(
            [
              { id: 'MAP', label: 'Situation Map' },
              { id: 'LAWS', label: 'Laws' },
              { id: 'POLITICS', label: 'Purges & Media' },
              { id: 'PLAN', label: '5-Year Plan' },
              { id: 'GULAG', label: `Gulag (${gameState.gulagInmates.length})` },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSetTab(item.id)}
              className={`px-3 py-2.5 sm:py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                openPanel === item.id
                  ? 'bg-[#2C303A] text-white border border-[#D4A338]/60'
                  : 'bg-[#1E2028] hover:bg-[#272A34] text-[#D1CFC7] border border-white/10'
              }`}
            >
              {item.label}
            </button>
          ))}

          <button
            type="button"
            disabled={gameState.nuclearWarheads <= 0}
            onClick={() => {
              soundEngine.playClick();
              setOpenPanel('MAP');
              const target =
                selectedRegion.alignment === 'USSR_CORE'
                  ? gameState.regions.find((r) => r.id === 'usa') ?? selectedRegion
                  : selectedRegion;
              setGameState((prev) => ({ ...prev, selectedRegionId: target.id }));
              setNukeTargetId(target.id);
            }}
            className={`px-3 py-2.5 sm:py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
              gameState.nuclearWarheads > 0
                ? 'bg-[#2E181A] hover:bg-[#461E21] text-[#FCA5A5] border border-[#C82829]/50 cursor-pointer'
                : 'bg-[#1D2026] text-[#6B7280] cursor-not-allowed'
            }`}
          >
            <Radiation className="w-3.5 h-3.5" />
            Nuke
          </button>

          <button
            type="button"
            onClick={handleAdvanceQuarter}
            className="px-3.5 sm:px-4 py-2.5 sm:py-2 bg-[#C82829] hover:bg-[#B02021] text-white text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Advance Quarter
          </button>
        </div>
      </div>

      {/* Station Command Drawer Overlay (Opens when interacting with 3D desk props or Dock) */}
      {openPanel && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center p-2 sm:p-6 bg-black/75"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-[1320px] max-h-[92dvh] sm:max-h-[88vh] bg-[#15171C] border border-white/15 rounded-lg flex flex-col overflow-hidden">
            <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 sm:gap-4 px-3 sm:px-6 py-2.5 sm:py-3.5 border-b border-white/10 bg-[#121316] shrink-0">
              <div className="flex items-center gap-3 sm:gap-4 overflow-x-auto no-scrollbar w-full sm:w-auto">
                {(
                  [
                    { id: 'MAP', label: 'Situation Map' },
                    { id: 'LAWS', label: 'Laws & Decrees' },
                    { id: 'POLITICS', label: 'Purges & Propaganda' },
                    { id: 'PLAN', label: 'Five-Year Plan' },
                    { id: 'GULAG', label: `Gulag (${gameState.gulagInmates.length})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => handleSetTab(tab.id)}
                    className={`py-1.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 border-b-2 cursor-pointer ${
                      openPanel === tab.id
                        ? 'text-[#F1EFEA] border-[#C82829]'
                        : 'text-[#9CA3AF] border-transparent hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-end gap-2 sm:gap-3 shrink-0 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={handleAdvanceQuarter}
                  className="px-3 sm:px-3.5 py-2 sm:py-1.5 bg-[#C82829] hover:bg-[#B02021] text-white text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer"
                >
                  Advance Quarter
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setOpenPanel(null);
                  }}
                  className="px-3 py-2 sm:py-1.5 bg-[#23262E] hover:bg-[#2E323D] text-[#E5E7EB] text-xs font-medium rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span className="sm:hidden">Close</span>
                  <span className="hidden sm:inline">Return to Office</span>
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3 sm:p-6">
              {openPanel === 'MAP' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  <div className="lg:col-span-8 space-y-6">
                    <WorldStrategicMap
                      regions={gameState.regions}
                      selectedRegionId={gameState.selectedRegionId}
                      onSelectRegion={handleSelectRegion}
                      activeStrikes={gameState.activeStrikes}
                      missionTargetIds={activeMissions.map((m) => m.targetLocationId)}
                    />

                    <div className="bg-[#17191E] border border-white/10 rounded-lg p-5">
                      <div className="flex items-center justify-between pb-3 border-b border-white/10">
                        <h3 className="font-display text-base font-semibold text-[#F1EFEA]">
                          Kremlin Intelligence Ledger
                        </h3>
                        <span className="text-xs font-mono text-[#9CA3AF]">
                          MOSCOW COMMAND LOG
                        </span>
                      </div>
                      <div className="mt-3 max-h-48 overflow-y-auto space-y-2.5 pr-1">
                        {gameState.logs.map((entry) => (
                          <div
                            key={entry.id}
                            className="flex items-start gap-3 text-xs leading-relaxed pb-2 border-b border-white/5 last:border-0"
                          >
                            <span className="font-mono text-[#D4A338] shrink-0 tabular-nums">
                              {entry.quarterLabel}
                            </span>
                            <span className="font-mono text-[#9CA3AF] shrink-0">
                              {entry.category}
                            </span>
                            <span className="text-[#D1CFC7]">{entry.message}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="lg:col-span-4 bg-[#17191E] border border-white/10 rounded-lg p-6 space-y-5">
                    <div className="pb-4 border-b border-white/10">
                      <div className="flex items-center justify-between gap-2 text-xs font-mono text-[#D4A338] mb-1">
                        <span>{selectedRegion.blocLabel.toUpperCase()}</span>
                        <span>{selectedRegion.capital}</span>
                      </div>
                      <h2 className="font-display text-2xl font-bold text-[#F1EFEA]">
                        {selectedRegion.name}
                      </h2>
                      <div className="text-xs font-mono text-[#9CA3AF] mt-1">
                        Status: {ALIGNMENT_TEXT[selectedRegion.alignment]}
                      </div>
                    </div>

                    <p className="text-sm text-[#C4C1B8] leading-relaxed">
                      {selectedRegion.description}
                    </p>

                    <div className="grid grid-cols-2 gap-3 p-3.5 bg-[#121316] border border-white/10 rounded-md text-xs font-mono tabular-nums">
                      <div>
                        <div className="text-[#9CA3AF]">GARRISON</div>
                        <div className="text-[#F1EFEA] font-semibold mt-0.5">
                          {selectedRegion.militaryStrength} / 100
                        </div>
                      </div>
                      <div>
                        <div className="text-[#9CA3AF]">FALLOUT</div>
                        <div
                          className={`font-semibold mt-0.5 ${
                            selectedRegion.radiationLevel > 0 ? 'text-[#F59E0B]' : 'text-[#F1EFEA]'
                          }`}
                        >
                          {selectedRegion.radiationLevel}%
                        </div>
                      </div>
                      <div>
                        <div className="text-[#9CA3AF]">ATOMIC STATUS</div>
                        <div className="text-[#F1EFEA] font-semibold mt-0.5">
                          {selectedRegion.hasNuclearArsenal &&
                          gameState.year >= selectedRegion.nuclearReadyYear
                            ? 'Nuclear Armed'
                            : 'Conventional'}
                        </div>
                      </div>
                      <div>
                        <div className="text-[#9CA3AF]">SPOILS VALUE</div>
                        <div className="text-[#D4A338] font-semibold mt-0.5">
                          {selectedRegion.industrialSpoils} Resources
                        </div>
                      </div>
                    </div>

                    {selectedRegion.alignment === 'AT_WAR' && (
                      <div className="p-3.5 bg-[#1E1914] border border-[#F59E0B]/40 rounded-md space-y-2">
                        <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                          <span className="text-[#F59E0B] font-semibold">
                            WAR CAMPAIGN PROGRESS
                          </span>
                          <span className="text-[#F1EFEA]">{selectedRegion.warProgress}%</span>
                        </div>
                        <div className="w-full h-2 bg-[#121316] rounded overflow-hidden">
                          <div
                            className="h-full bg-[#F59E0B] transition-all duration-300"
                            style={{ width: `${selectedRegion.warProgress}%` }}
                          />
                        </div>
                      </div>
                    )}

                    <div className="space-y-3 pt-2">
                      {selectedRegion.alignment !== 'USSR_CORE' ? (
                        <>
                          <button
                            type="button"
                            disabled={gameState.nuclearWarheads <= 0}
                            onClick={() => {
                              soundEngine.playClick();
                              setNukeTargetId(selectedRegion.id);
                            }}
                            className={`w-full py-3 px-4 text-sm font-semibold rounded-md transition-colors flex items-center justify-center gap-2 whitespace-nowrap ${
                              gameState.nuclearWarheads > 0
                                ? 'bg-[#C82829] hover:bg-[#B02021] text-white cursor-pointer'
                                : 'bg-[#252830] text-[#6B7280] cursor-not-allowed'
                            }`}
                          >
                            <Radiation className="w-4 h-4" />
                            Launch Nuclear Strike (1 Warhead)
                          </button>

                          <button
                            type="button"
                            disabled={
                              gameState.stateResources < 35 ||
                              selectedRegion.alignment === 'EASTERN_BLOC'
                            }
                            onClick={() => handleDeployRedArmy(selectedRegion.id)}
                            className={`w-full py-2.5 px-4 text-xs font-semibold rounded-md transition-colors flex items-center justify-center gap-2 whitespace-nowrap ${
                              gameState.stateResources >= 35 &&
                              selectedRegion.alignment !== 'EASTERN_BLOC'
                                ? 'bg-[#252932] hover:bg-[#313642] text-[#F1EFEA] border border-white/15 cursor-pointer'
                                : 'bg-[#1D2026] text-[#6B7280] cursor-not-allowed'
                            }`}
                          >
                            <Crosshair className="w-4 h-4" />
                            {selectedRegion.alignment === 'AT_WAR'
                              ? 'Reinforce Offensive (35 Resources)'
                              : 'Deploy Red Army (35 Resources)'}
                          </button>

                          <button
                            type="button"
                            disabled={
                              gameState.politicalCapital < 22 ||
                              selectedRegion.alignment === 'EASTERN_BLOC'
                            }
                            onClick={() => handleKgbOperation(selectedRegion.id)}
                            className={`w-full py-2.5 px-4 text-xs font-semibold rounded-md transition-colors flex items-center justify-center gap-2 whitespace-nowrap ${
                              gameState.politicalCapital >= 22 &&
                              selectedRegion.alignment !== 'EASTERN_BLOC'
                                ? 'bg-[#261D2E] hover:bg-[#342640] text-[#E9D5FF] border border-[#A855F7]/35 cursor-pointer'
                                : 'bg-[#1D2026] text-[#6B7280] cursor-not-allowed'
                            }`}
                          >
                            <ShieldAlert className="w-4 h-4" />
                            KGB Coup / Sabotage (22 Capital)
                          </button>

                          <button
                            type="button"
                            disabled={gameState.politicalCapital < 18}
                            onClick={() => handleDiplomaticPressure(selectedRegion.id)}
                            className={`w-full py-2.5 px-4 text-xs font-semibold rounded-md transition-colors flex items-center justify-center gap-2 whitespace-nowrap ${
                              gameState.politicalCapital >= 18
                                ? 'bg-[#1E2128] hover:bg-[#292D36] text-[#D4A338] border border-[#D4A338]/30 cursor-pointer'
                                : 'bg-[#1D2026] text-[#6B7280] cursor-not-allowed'
                            }`}
                          >
                            <Handshake className="w-4 h-4" />
                            Diplomatic Coercion (18 Capital)
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            disabled={gameState.stateResources < 55}
                            onClick={handleBuildWarhead}
                            className={`w-full py-3 px-4 text-sm font-semibold rounded-md transition-colors flex items-center justify-center gap-2 whitespace-nowrap ${
                              gameState.stateResources >= 55
                                ? 'bg-[#C82829] hover:bg-[#B02021] text-white cursor-pointer'
                                : 'bg-[#252830] text-[#6B7280] cursor-not-allowed'
                            }`}
                          >
                            <AlertTriangle className="w-4 h-4" />
                            Assemble Nuclear Warhead (55 Resources)
                          </button>

                          <button
                            type="button"
                            onClick={() => handleSetTab('PLAN')}
                            className="w-full py-2.5 px-4 text-xs font-semibold bg-[#252932] hover:bg-[#313642] text-[#F1EFEA] border border-white/15 rounded-md transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                          >
                            <Factory className="w-4 h-4" />
                            Open Five-Year Plan Center
                          </button>
                        </>
                      )}

                      <button
                        type="button"
                        onClick={() => handleTravel(selectedRegion.id)}
                        className="w-full py-2.5 px-4 text-xs font-semibold bg-[#1B222C] hover:bg-[#242F3D] text-[#93C5FD] border border-[#60A5FA]/35 rounded-md transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                      >
                        <MapPin className="w-4 h-4" />
                        Travel Here in First-Person 3D
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {openPanel === 'LAWS' && (
                <SupremeSovietView
                  laws={gameState.laws}
                  politicalCapital={gameState.politicalCapital}
                  onToggleLaw={handleToggleLaw}
                />
              )}

              {openPanel === 'POLITICS' && (
                <InternalPoliticsView
                  officials={gameState.officials}
                  campaigns={gameState.campaigns}
                  politicalCapital={gameState.politicalCapital}
                  stateResources={gameState.stateResources}
                  onPurgeOfficial={handlePurgeOfficial}
                  onGeneralPurge={handleGeneralPurge}
                  onLaunchCampaign={handleLaunchCampaign}
                />
              )}

              {openPanel === 'PLAN' && (
                <FiveYearPlanView
                  plan={gameState.activePlan}
                  stateResources={gameState.stateResources}
                  publicMorale={gameState.publicMorale}
                  onShiftAllocation={handleShiftAllocation}
                  onTriggerStakhanoviteDrive={handleTriggerStakhanoviteDrive}
                />
              )}

              {openPanel === 'GULAG' && (
                <GulagView
                  inmates={gameState.gulagInmates}
                  onVisitGulag3D={() => handleTravel('gulag')}
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Open-World Modals */}
      {travelModalOpen && (
        <TravelModal
          currentLocationId={gameState.currentLocationId}
          regions={gameState.regions}
          worldNpcs={gameState.worldNpcs}
          onTravel={handleTravel}
          onClose={() => setTravelModalOpen(false)}
        />
      )}

      {missionsModalOpen && (
        <MissionsModal
          missions={gameState.missions}
          regions={gameState.regions}
          currentLocationId={gameState.currentLocationId}
          onTravelToTarget={handleTravel}
          onClose={() => setMissionsModalOpen(false)}
        />
      )}

      {activeNpc && (
        <NpcInteractionModal
          npc={activeNpc}
          locationName={
            gameState.regions.find((r) => r.id === activeNpc.locationId)?.name ??
            activeNpc.locationId
          }
          onSendToGulag={handleSendNpcToGulag}
          onExtractTribute={handleExtractNpcTribute}
          onClose={() => setActiveNpcId(null)}
        />
      )}

      {/* Modals */}
      {nukeTargetRegion && (
        <NuclearConsoleModal
          target={nukeTargetRegion}
          availableWarheads={gameState.nuclearWarheads}
          year={gameState.year}
          onConfirmLaunch={handleConfirmNuclearStrike}
          onCancel={() => setNukeTargetId(null)}
        />
      )}

      <DispatchModal
        dispatch={gameState.activeDispatch}
        planEvaluation={gameState.planEvaluation}
        onSelectChoice={handleSelectDispatchChoice}
        onAcknowledgePlan={handleAcknowledgePlan}
      />
    </div>
  );
}

export default App;
