// cricketSupercomputerDb.ts — IndexedDB local archive for Vij Supercomputer keyed per town seed (blackout-safe)
import { createEmptyTreasury } from './cricketEconomy';
import type { SupercomputerArchive } from './cricketEconomyTypes';
import type { MatchFormat } from './cricketMatchTypes';

const DB_NAME = 'vij_supercomputer_v1';
const STORE_NAME = 'archives';
const ARCHIVE_VERSION = 2;

export function createEmptyArchive(seed: number): SupercomputerArchive {
  const mkFmt = () => ({ matches: 0, highTeamScore: 0, highPlayerRuns: null, bestBowling: null });
  return {
    seed, version: ARCHIVE_VERSION,
    treasury: createEmptyTreasury(),
    careers: {},
    formatRecords: { T4: mkFmt(), T3: mkFmt(), T5: mkFmt(), T8: mkFmt(), T10: mkFmt() },
    attendanceLog: [],
    injuryLog: [],
    ballArchive: [],
  };
}

function openSupercomputerDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    try {
      if (typeof indexedDB === 'undefined') { resolve(null); return; }
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME, { keyPath: 'seed' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function hydrateArchiveFromIdb(seed: number, target: SupercomputerArchive): Promise<boolean> {
  const db = await openSupercomputerDb();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(seed);
      req.onsuccess = () => {
        const saved = req.result as Partial<SupercomputerArchive> | undefined;
        if (saved && saved.version === ARCHIVE_VERSION) {
          Object.assign(target, saved);
          resolve(true);
        } else resolve(false);
        db.close();
      };
      req.onerror = () => { db.close(); resolve(false); };
    } catch {
      db.close(); resolve(false);
    }
  });
}

export function persistArchiveToIdb(archive: SupercomputerArchive): void {
  void openSupercomputerDb().then((db) => {
    if (!db) return;
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(archive);
      tx.oncomplete = () => db.close();
      tx.onerror = () => db.close();
    } catch {
      db.close();
    }
  });
}

export function recordFormatStats(
  archive: SupercomputerArchive,
  format: MatchFormat,
  teamMaxScore: number,
  topBatter: { player: string; runs: number } | null,
  topBowler: { player: string; wickets: number; runs: number } | null,
): void {
  const rec = (archive.formatRecords[format] ??= { matches: 0, highTeamScore: 0, highPlayerRuns: null, bestBowling: null });
  rec.matches++;
  if (teamMaxScore > rec.highTeamScore) rec.highTeamScore = teamMaxScore;
  if (topBatter && (!rec.highPlayerRuns || topBatter.runs > rec.highPlayerRuns.runs)) {
    rec.highPlayerRuns = topBatter;
  }
  if (topBowler && topBowler.wickets > 0) {
    const prev = rec.bestBowling;
    if (!prev || topBowler.wickets > prev.wickets || (topBowler.wickets === prev.wickets && topBowler.runs < prev.runs)) {
      rec.bestBowling = topBowler;
    }
  }
}

export function appendBallToArchive(
  archive: SupercomputerArchive,
  matchId: string,
  entry: SupercomputerArchive['ballArchive'][number],
): void {
  archive.ballArchive.unshift(entry);
  // Cap in-memory mirror to 480 recent balls so OPPO A54 stays snappy while preserving rich shot/pitch charts
  if (archive.ballArchive.length > 480) archive.ballArchive.length = 480;
  void matchId;
}

export function buildSupercomputerSnapshot(
  powerOnline: boolean,
  records: { matchesPlayed: number; standings: unknown; trophies: string[]; highScore: unknown; bestBowling: unknown },
  archive: SupercomputerArchive,
  audit: { ok: boolean; expectedBalance: number; actualBalance: number },
  coachPlans: unknown,
): Record<string, unknown> {
  if (!powerOnline) {
    return {
      online: false,
      message: 'Vij Supercomputer OFFLINE — GJ Electricity lost. Saved records remain intact.',
      matchesPlayed: records.matchesPlayed,
    };
  }
  return {
    online: true, matchesPlayed: records.matchesPlayed, standings: records.standings, trophies: records.trophies,
    highScore: records.highScore, bestBowling: records.bestBowling,
    treasury: { ...archive.treasury, audit, ledger: archive.treasury.ledger.slice(0, 20) },
    formatRecords: archive.formatRecords, careers: Object.values(archive.careers),
    injuries: archive.injuryLog.slice(0, 12), attendanceLog: archive.attendanceLog.slice(0, 12),
    coachPlans, recentBalls: archive.ballArchive.slice(0, 24),
  };
}
