// headlessCricket.ts — Headless inspection and automated world verification helpers for Cricket Engine 1.0 (v0.7.0)
import { runBuildingGeometryCheck } from './buildingGeometryCheck';
import { CRICKET_HOME_IDS, STADIUM_BOUNDS, STADIUM_CENTER } from './cricketConfig';
import type { TownEngine } from './engine';

export function createHeadlessCricket(engine: TownEngine) {
  const stadium = () => {
    const rt = engine.getStadium();
    if (!rt) return { ok: false, reason: 'Stadium runtime not initialized' };
    const byStand: Record<string, number> = { north: 0, east: 0, south: 0, west: 0 };
    for (const s of rt.seats) byStand[s.stand] = (byStand[s.stand] ?? 0) + 1;
    return {
      ok: true,
      center: STADIUM_CENTER,
      seatCount: rt.seats.length,
      seatsByStand: byStand,
      interactableCount: rt.interactables.length,
      floodlightsOn: rt.floodlightsOn,
      scoreboardOnline: rt.scoreboardState.online,
      scoreboard: { ...rt.scoreboardState },
      playerSeatId: rt.playerSeatId,
      detailVisible: rt.detailGroup.visible,
    };
  };

  const cricketWorldCheck = () => {
    const plan = engine.plan;
    const hq = plan.buildings.find((b) => b.id === 'cricket_hq');
    const hqRooms = hq?.interiorData?.rooms.map((r) => r.name) ?? [];
    const southHomes = plan.buildings.filter((b) => CRICKET_HOME_IDS.has(b.id));
    const totalHomeSlots = plan.buildings
      .filter((b) => b.category === 'home')
      .reduce((acc, b) => acc + b.residentCapacity, 0);
    const rt = engine.getStadium();
    const treesInsideStadium = plan.trees.filter(
      (t) => t.x >= STADIUM_BOUNDS.minX && t.x <= STADIUM_BOUNDS.maxX && t.z >= STADIUM_BOUNDS.minZ && t.z <= STADIUM_BOUNDS.maxZ,
    ).length;
    const geo = runBuildingGeometryCheck(plan);
    const falcons = engine.npcSim.npcs.filter((n) => n.occupation.startsWith('Falcons ')).length;
    const titans = engine.npcSim.npcs.filter((n) => n.occupation.startsWith('Titans ')).length;
    const staffTitles = new Set(['Board Chairman', 'Umpire', 'Head Coach', 'Team Physio', 'Match Analyst', 'Ground Staff', 'Ticket Staff']);
    const staff = engine.npcSim.npcs.filter((n) => staffTitles.has(n.occupation)).length;
    const ok =
      plan.buildings.length === 43 &&
      engine.npcSim.npcs.length === 75 &&
      totalHomeSlots >= 75 &&
      southHomes.length === 9 &&
      hqRooms.length === 11 &&
      (rt?.seats.length ?? 0) === 100 &&
      treesInsideStadium === 0 &&
      falcons === 4 &&
      titans === 4 &&
      staff === 8 &&
      geo.ok;
    return {
      ok,
      buildings: plan.buildings.length,
      southHomes: southHomes.length,
      homeSlots: totalHomeSlots,
      citizens: engine.npcSim.npcs.length,
      falcons, titans, cricketStaff: staff,
      hqRoomsCount: hqRooms.length,
      hqRooms,
      seats: rt?.seats.length ?? 0,
      treesInsideStadium,
      geometryOk: geo.ok,
      geometryIssues: geo.zFightingIssues.length + geo.floorHeightIssues.length + geo.stairCutoutIssues.length + geo.ceilingSealIssues.length,
    };
  };

  const cricket = () => engine.npcSim.cricket.snapshot();
  const cricketFixtures = () => {
    const cal = engine.getDate();
    return { ok: true, fixtures: engine.npcSim.cricket.getFixtures(cal.totalDayIndex, cal.year) };
  };
  const cricketLive = () => {
    const snap = engine.npcSim.cricket.snapshot();
    return { ok: true, liveMatch: snap.liveMatch, onDutyCount: snap.onDutyCount, seatedSpectators: snap.seatedSpectators };
  };
  const cricketRecords = () => engine.npcSim.cricket.getRecordsSnapshot(engine.breakable.powerOnline);
  const skipToMatch = () => {
    const cal = engine.getDate();
    const fx = engine.npcSim.cricket.startLiveNow(cal.totalDayIndex, cal.weekdayIndex, cal.year);
    engine.renderNow();
    return { ok: true, fixture: fx, live: engine.npcSim.cricket.snapshot().liveMatch };
  };
  const simulateMatch = () => {
    const cal = engine.getDate();
    const res = engine.npcSim.cricket.simulateNextMatch(cal.totalDayIndex, cal.weekdayIndex, cal.year);
    engine.renderNow();
    return { ok: true, match: res, state: engine.npcSim.cricket.snapshot() };
  };
  const simulateYear = () => {
    const cal = engine.getDate();
    const res = engine.npcSim.cricket.simulateFullYear(cal.totalDayIndex, cal.year);
    engine.renderNow();
    return res;
  };
  const playBall = (input: { mode: 'bat' | 'bowl'; timing?: number; shotDir?: 'straight' | 'off' | 'leg' | 'loft'; line?: 'off' | 'stumps' | 'leg'; length?: 'yorker' | 'good' | 'short' }) => {
    const ev = engine.npcSim.cricket.playManualBall(input);
    engine.renderNow();
    return { ok: !!ev, event: ev, live: engine.npcSim.cricket.snapshot().liveMatch };
  };

  return { stadium, cricketWorldCheck, cricket, cricketFixtures, cricketLive, cricketRecords, skipToMatch, simulateMatch, simulateYear, playBall };
}
