import Database from 'better-sqlite3';
import { join } from "path";
import { StructureState, StructureSnapshot, StructureEventRow } from './structureTypes.js';

let db: Database.Database;

export function getDB() {
    if (!db) {
        const dbPath = join(process.cwd(), 'data', 'structure.db');
        console.log(`[StructureStore] Opening DB at ${dbPath}`);
        db = new Database(dbPath);
        db.pragma('journal_mode = WAL');
        initTables();
    }
    return db;
}

function initTables() {
    db.exec(`
        CREATE TABLE IF NOT EXISTS structure_state_current (
            symbol TEXT,
            tf TEXT,
            mode TEXT,
            last_processed_time INTEGER,
            HH_price REAL, HL_price REAL, LL_price REAL, LH_price REAL,
            HH_time INTEGER, HL_time INTEGER, LL_time INTEGER, LH_time INTEGER,
            HHc_price REAL, HLc_price REAL, LLc_price REAL, LHc_price REAL,
            HHc_time INTEGER, HLc_time INTEGER, LLc_time INTEGER, LHc_time INTEGER,
            updated_at INTEGER,
            PRIMARY KEY (symbol, tf)
        );

        CREATE TABLE IF NOT EXISTS structure_snapshot_history (
            symbol TEXT,
            tf TEXT,
            time INTEGER,
            mode TEXT,
            close REAL, high REAL, low REAL,
            HH_price REAL, HL_price REAL, LL_price REAL, LH_price REAL,
            HHc_price REAL, HLc_price REAL, LLc_price REAL, LHc_price REAL,
            event_type TEXT,
            event_note TEXT,
            created_at INTEGER,
            PRIMARY KEY (symbol, tf, time)
        );

        CREATE TABLE IF NOT EXISTS structure_events (
            symbol TEXT,
            tf TEXT,
            time INTEGER,
            event_type TEXT,
            level_price REAL,
            level_kind TEXT,
            note TEXT,
            created_at INTEGER
        );
    `);
}

export function saveState(state: StructureState) {
    const stmt = getDB().prepare(`
        INSERT OR REPLACE INTO structure_state_current (
            symbol, tf, mode, last_processed_time,
            HH_price, HL_price, LL_price, LH_price,
            HH_time, HL_time, LL_time, LH_time,
            HHc_price, HLc_price, LLc_price, LHc_price,
            HHc_time, HLc_time, LLc_time, LHc_time,
            updated_at
        ) VALUES (
            @symbol, @tf, @mode, @last_processed_time,
            @HH_price, @HL_price, @LL_price, @LH_price,
            @HH_time, @HL_time, @LL_time, @LH_time,
            @HHc_price, @HLc_price, @LLc_price, @LHc_price,
            @HHc_time, @HLc_time, @LLc_time, @LHc_time,
            @updated_at
        )
    `);
    stmt.run(state);
}

export function saveSnapshot(snap: StructureSnapshot) {
    const stmt = getDB().prepare(`
        INSERT OR REPLACE INTO structure_snapshot_history (
            symbol, tf, time, mode, close, high, low,
            HH_price, HL_price, LL_price, LH_price,
            HHc_price, HLc_price, LLc_price, LHc_price,
            event_type, event_note, created_at
        ) VALUES (
            @symbol, @tf, @time, @mode, @close, @high, @low,
            @HH_price, @HL_price, @LL_price, @LH_price,
            @HHc_price, @HLc_price, @LLc_price, @LHc_price,
            @event_type, @event_note, @created_at
        )
    `);
    stmt.run(snap);
}

export function saveEvent(evt: StructureEventRow) {
    const stmt = getDB().prepare(`
        INSERT INTO structure_events (
            symbol, tf, time, event_type, level_price, level_kind, note, created_at
        ) VALUES (
            @symbol, @tf, @time, @event_type, @level_price, @level_kind, @note, @created_at
        )
    `);
    stmt.run(evt);
}

export function loadState(symbol: string, tf: string): StructureState | undefined {
    const stmt = getDB().prepare('SELECT * FROM structure_state_current WHERE symbol = ? AND tf = ?');
    const row = stmt.get(symbol, tf) as StructureState | undefined;
    return row;
}

export function getHistory(symbol: string, tf: string, limit: number): StructureSnapshot[] {
    const stmt = getDB().prepare(`
        SELECT * FROM structure_snapshot_history 
        WHERE symbol = ? AND tf = ? 
        ORDER BY time DESC 
        LIMIT ?
    `);
    return stmt.all(symbol, tf, limit) as StructureSnapshot[];
}
