import { spawn, type ChildProcess } from "node:child_process";
import { join } from "node:path";
import readline from "node:readline";
import type { Candle } from "@fe/shared";
import type { CandleFeed, FeedHandler, SnapshotHandler, ErrorHandler } from "./feed.types.js";

type BridgeMsg =
    | { type: "snapshot"; data: Candle[] }
    | { type: "candle"; data: Candle };

export type Mt5Feed = CandleFeed & {
    getHistory: (symbol: string, tf: string, before: number, count: number) => Promise<Candle[]>;
};

// We wrap create to accept (symbol, tf). If not provided, it falls back to defaults for now,
// but relying on start() to just use what was set at creation time.
export function createMt5Feed(symbol?: string, tf?: string): Mt5Feed {
    let pythonProcess: ChildProcess | null = null;
    let running = false;

    const currentSymbol = symbol || process.env.MT5_SYMBOL || "EURUSD";
    const currentTf = tf || process.env.MT5_TF || "M5";

    return {
        start(onSnapshot: SnapshotHandler, onCandle: FeedHandler, onError?: ErrorHandler) {
            if (running) return;
            running = true;

            const scriptPath = join(process.cwd(), "src", "feed", "mt5_bridge.py");

            console.log(`[mt5] Spawning python: ${scriptPath} for ${currentSymbol} ${currentTf}`);

            const newEnv = { ...process.env, MT5_SYMBOL: currentSymbol, MT5_TF: currentTf };

            pythonProcess = spawn("python", [scriptPath], {
                env: newEnv,
                stdio: ["ignore", "pipe", "inherit"]
            });

            pythonProcess.on("error", (err) => {
                console.error("[mt5] Failed to spawn python process", err);
                onError?.(err);
            });

            if (pythonProcess.stdout) {
                const rl = readline.createInterface({ input: pythonProcess.stdout });

                rl.on("line", (line) => {
                    if (!line.trim()) return;
                    try {
                        const msg = JSON.parse(line) as BridgeMsg;
                        if (msg.type === "snapshot") {
                            onSnapshot(msg.data);
                        } else if (msg.type === "candle") {
                            onCandle(msg.data);
                        }
                    } catch (e) {
                        console.error("[mt5] Parse error:", e);
                    }
                });
            }

            pythonProcess.on("close", (code) => {
                console.log(`[mt5] Python process exited with code ${code}`);
                running = false;
            });
        },

        stop() {
            if (pythonProcess) {
                console.log("[mt5] Stopping feed...");
                pythonProcess.kill();
                pythonProcess = null;
            }
            running = false;
        },

        async getHistory(sym: string, tf: string, before: number, count: number): Promise<Candle[]> {
            // Spawn mt5_history.py one-off
            return new Promise((resolve) => {
                const scriptPath = join(process.cwd(), "src", "feed", "mt5_history.py");
                const env = {
                    ...process.env,
                    MT5_SYMBOL: sym,
                    MT5_TF: tf,
                    MT5_BEFORE: String(before),
                    MT5_COUNT: String(count)
                };

                console.log(`[mt5] Fetching history < ${before} for ${sym} ${tf} (${count} bars)`);
                const p = spawn("python", [scriptPath], { env, stdio: ["ignore", "pipe", "inherit"] });

                let data = "";
                p.stdout.on("data", chunk => data += chunk);

                p.on("close", () => {
                    try {
                        const candles = JSON.parse(data) as Candle[];
                        resolve(candles);
                    } catch (e) {
                        console.error("[mt5] History parse error", e);
                        resolve([]);
                    }
                });

                p.on("error", (e) => {
                    console.error("[mt5] History spawn error", e);
                    resolve([]);
                });
            });
        }
    };
}
