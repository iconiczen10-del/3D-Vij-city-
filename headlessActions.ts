// headlessActions.ts — enter(), exit(), openDoor(), closeDoor(), and switchLight() for window.game
import { GROUND_FLOOR_Y } from './buildingMetrics';
import type { TownEngine } from './engine';
import { findContainingBuilding, getActiveRoom } from './floorHeight';
import { findBuildingByQuery } from './headlessChecks';

export function createHeadlessActions(
  engine: TownEngine,
  walkTo: (target: string | { x: number; z: number }) => Record<string, unknown>,
) {
  const openDoor = (target?: string, open = true) => {
    const p = engine.player;
    const rt = engine.interior;
    let id = target;
    if (target) {
      const b = findBuildingByQuery(engine.plan.buildings, target);
      if (b && !rt.doorById.has(target)) id = `${b.id}_door_front`;
    }
    const found = id ? rt.doorById.get(id) ?? null : rt.nearestDoor(p.x, p.z, p.floor, 5.0);
    if (!found) return { ok: false, reason: `Door not found: ${target ?? 'nearest'}` };
    rt.setDoorOpen(found.data.id, open, true);
    engine.renderNow();
    return { ok: true, doorId: found.data.id, label: found.data.label, isOpen: found.data.isOpen };
  };

  const enter = (buildingQuery: string) => {
    const b = findBuildingByQuery(engine.plan.buildings, buildingQuery);
    if (!b || !b.interiorData) return { ok: false, reason: `Unknown building: ${buildingQuery}` };
    const p = engine.player;
    const walkRes = walkTo(b.id);
    if (!walkRes.ok && Math.hypot(p.x - b.door.approachX, p.z - b.door.approachZ) > 3.5) {
      return { ok: false, reason: 'Could not reach front door', walk: walkRes };
    }
    const doorId = `${b.id}_door_front`;
    engine.interior.setDoorOpen(doorId, true, true);
    // Step straight inside past the threshold into the entry room
    p.x = b.door.x - b.door.normalX * 1.45;
    p.z = b.door.z - b.door.normalZ * 1.45;
    p.y = GROUND_FLOOR_Y;
    p.floor = 0;
    p.yaw = Math.atan2(b.door.normalX, b.door.normalZ);
    p.pitch = -0.02;
    engine.renderNow();
    const rm = getActiveRoom(b, p.x, p.z, 0);
    return {
      ok: true,
      buildingId: b.id,
      buildingName: b.name,
      doorOpen: true,
      floor: 0,
      room: rm ? rm.name : b.interiorData.rooms[0]?.name ?? 'Entry',
      roomId: rm ? rm.id : b.interiorData.rooms[0]?.id ?? null,
      position: { x: Number(p.x.toFixed(2)), y: p.y, z: Number(p.z.toFixed(2)) },
    };
  };

  const exit = () => {
    const p = engine.player;
    const b = findContainingBuilding(engine.plan, p.x, p.z);
    if (!b) return { ok: false, reason: 'Not inside any building' };
    engine.interior.setDoorOpen(`${b.id}_door_front`, true, true);
    p.x = b.door.approachX;
    p.z = b.door.approachZ;
    p.y = 0;
    p.floor = 0;
    p.yaw = Math.atan2(-b.door.normalX, -b.door.normalZ);
    p.pitch = -0.02;
    engine.renderNow();
    return { ok: true, buildingId: b.id, position: { x: Number(p.x.toFixed(2)), y: 0, z: Number(p.z.toFixed(2)) } };
  };

  const switchLight = (roomQuery?: string, state?: boolean) => {
    const p = engine.player;
    const rt = engine.interior;
    let targetId = roomQuery;
    if (roomQuery && !rt.switchById.has(roomQuery)) {
      const b = findContainingBuilding(engine.plan, p.x, p.z);
      const match = b?.interiorData?.rooms.find((r) => r.name.toLowerCase().includes(roomQuery.toLowerCase()));
      targetId = match?.id;
    } else if (!roomQuery) {
      const b = findContainingBuilding(engine.plan, p.x, p.z);
      const rm = getActiveRoom(b, p.x, p.z, p.floor);
      targetId = rm?.id;
    }
    const sw = rt.toggleLight(targetId, p.x, p.z, p.floor, state);
    if (!sw) return { ok: false, reason: `Light switch not found: ${roomQuery ?? 'current room'}` };
    engine.renderNow();
    return { ok: true, roomId: sw.data.id, roomName: sw.data.name, lightOn: sw.data.lightOn };
  };

  return { openDoor, closeDoor: (t?: string) => openDoor(t, false), enter, exit, switchLight };
}
