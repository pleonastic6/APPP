import type { ParkingSnapshot } from '../parking/types.ts';

export interface Settings {
  voiceEnabled: boolean;
  proximityEnabled: boolean;
  favoritesOnly: boolean;
}

export interface ParkingMetadata {
  id: string;
  name: string;
  address: string;
  coordinate: [number, number] | null;
  openingHours: string;
  priceText: string;
  sourceUrl: string;
  coordinateSourceUrl: string | null;
  checkedAt: string;
}

export interface SqlClient {
  execAsync(sql: string): Promise<void>;
  runAsync(sql: string, ...params: (string | number | null)[]): Promise<unknown>;
  getAllAsync<T>(sql: string, ...params: (string | number | null)[]): Promise<T[]>;
  withExclusiveTransactionAsync(task: (transaction: SqlClient) => Promise<void>): Promise<void>;
}

export function createRepository(db: SqlClient) {
  return {
    async initialize(metadata: ParkingMetadata[]): Promise<void> {
      await db.execAsync(`PRAGMA journal_mode = WAL;
        CREATE TABLE IF NOT EXISTS metadata (id TEXT PRIMARY KEY, payload TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS snapshot (id INTEGER PRIMARY KEY CHECK(id=1), payload TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS favorites (id TEXT PRIMARY KEY);
        CREATE TABLE IF NOT EXISTS preferences (id INTEGER PRIMARY KEY CHECK(id=1), payload TEXT NOT NULL);
        PRAGMA user_version = 1;`);
      await db.withExclusiveTransactionAsync(async (tx) => {
        for (const park of metadata) {
          await tx.runAsync('INSERT OR REPLACE INTO metadata(id,payload) VALUES (?,?)', park.id, JSON.stringify(park));
        }
      });
    },
    async saveSnapshot(snapshot: ParkingSnapshot): Promise<void> {
      await db.runAsync('INSERT OR REPLACE INTO snapshot(id,payload) VALUES (1,?)', JSON.stringify(snapshot));
    },
    async getSnapshot(): Promise<ParkingSnapshot | null> {
      const rows = await db.getAllAsync<{payload:string}>('SELECT payload FROM snapshot WHERE id=1');
      if (!rows.length) return null;
      try {
        const value = JSON.parse(rows[0].payload) as ParkingSnapshot;
        if (!Array.isArray(value.carParks) || !value.carParks.every((p) => typeof p.id === 'string' && Array.isArray(p.issues))) return null;
        return value;
      } catch { return null; }
    },
    async setFavorite(id: string, enabled: boolean): Promise<void> {
      if (enabled) await db.runAsync('INSERT OR IGNORE INTO favorites(id) VALUES (?)', id);
      else await db.runAsync('DELETE FROM favorites WHERE id=?', id);
    },
    async getFavorites(): Promise<string[]> {
      return (await db.getAllAsync<{id:string}>('SELECT id FROM favorites ORDER BY id')).map((row) => row.id);
    },
    async saveSettings(settings: Settings): Promise<void> {
      await db.runAsync('INSERT OR REPLACE INTO preferences(id,payload) VALUES(1,?)', JSON.stringify(settings));
    },
    async getSettings(): Promise<Settings> {
      const fallback: Settings = {voiceEnabled:false,proximityEnabled:true,favoritesOnly:false};
      const rows = await db.getAllAsync<{payload:string}>('SELECT payload FROM preferences WHERE id=1');
      if (!rows.length) return fallback;
      try {
        const value = JSON.parse(rows[0].payload) as Settings;
        if (typeof value.voiceEnabled !== 'boolean' || typeof value.proximityEnabled !== 'boolean' || typeof value.favoritesOnly !== 'boolean') return fallback;
        return value;
      } catch { return fallback; }
    },
    async getMetadata(): Promise<ParkingMetadata[]> {
      const rows = await db.getAllAsync<{payload:string}>('SELECT payload FROM metadata ORDER BY CAST(id AS INTEGER)');
      return rows.map((row) => JSON.parse(row.payload) as ParkingMetadata);
    },
  };
}
