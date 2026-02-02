import Database from 'better-sqlite3';
import { join } from 'path';

const dbPath = join(process.cwd(), 'data', 'structure.db');
const db = new Database(dbPath);

console.log("--- TEST INSERT ---");
try {
    const stmt = db.prepare(`
            INSERT OR REPLACE INTO structure_snapshot_history (
                symbol, tf, time, mode, close, high, low,
                HH_price, HL_price, LL_price, LH_price,
                HHc_price, HLc_price, LLc_price, LHc_price,
                event_type, event_note, created_at
            ) VALUES (
                ?, ?, ?, ?, ?, ?, ?,
                ?, ?, ?, ?,
                ?, ?, ?, ?,
                ?, ?, ?
            )
    `);
    stmt.run(
        "TEST", "M1", 12345, "BULL", 1.0, 1.1, 0.9,
        null, null, null, null,
        null, null, null, null,
        null, null, Date.now()
    );

    const rows = db.prepare('SELECT * FROM structure_snapshot_history WHERE symbol = ?').all("TEST");
    console.log("Inserted Rows:", rows.length);
} catch (e) {
    console.error("Insert failed:", e);
}

console.log("--- HISTORY EURUSD ---");
const eur = db.prepare('SELECT count(*) as c FROM structure_snapshot_history WHERE symbol = ?').get("EURUSD");
console.log("EURUSD Rows:", eur);
