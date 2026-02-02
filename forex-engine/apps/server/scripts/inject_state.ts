import Database from 'better-sqlite3';
import { join } from 'path';

const dbPath = join(process.cwd(), 'data', 'structure.db');
const db = new Database(dbPath);

console.log("--- INJECT STATE ---");
const info = db.prepare(`
    UPDATE structure_state_current 
    SET HH_price = 1.10000, 
        HL_price = 1.05000, 
        mode = 'BULL',
        last_processed_time = 0
    WHERE symbol = 'EURUSD'
`).run();

console.log("Updated:", info.changes);

console.log("--- CURRENT STATE ---");
console.table(db.prepare('SELECT symbol, mode, last_processed_time, HH_price FROM structure_state_current').all());
