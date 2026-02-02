import { WebSocketServer } from "ws";
import type { WsMsg, WsSetParamsMsg, WsHistoryRequestMsg } from "@fe/shared";
import { createState } from "./state.js";
import { createStubFeed } from "./feed/stub.feed.js";
import { createMt5Feed, type Mt5Feed } from "./feed/mt5.feed.js";
import { loadPlugins, runPlugins } from "./overlays/overlayEngine.js";
import type { CandleFeed } from "./feed/feed.types.js";
import { processClosedCandle, runBackfill } from "./structure/structureEngine.js";

const PORT = 8787;
const FEED_PROVIDER = process.env.FEED_PROVIDER || "mt5";

async function main() {
    const state = createState();
    const wss = new WebSocketServer({ port: PORT });

    let activeFeed: CandleFeed | null = null;
    const plugins = await loadPlugins();

    console.log(`[server] loaded plugins: ${plugins.map(p => p.id).join(", ") || "(none)"}`);
    console.log(`[server] using feed provider: ${FEED_PROVIDER}`);

    function broadcast(msg: WsMsg) {
        const raw = JSON.stringify(msg);
        for (const client of wss.clients) {
            if (client.readyState === client.OPEN) client.send(raw);
        }
    }

    function startFeed(symbol: string, tf: string) {
        // Stop existing
        if (activeFeed) {
            activeFeed.stop();
            activeFeed = null;
        }

        // Update state defaults
        state.symbol = symbol;
        state.tf = tf;
        state.candles = []; // Reset history until snapshot arrives

        const feed = FEED_PROVIDER === "mt5" ? createMt5Feed(symbol, tf) : createStubFeed();
        activeFeed = feed;


        feed.start(
            (snapshot) => {
                state.candles = snapshot;
                console.log(`[server] Snapshot: ${snapshot.length} bars. First=${snapshot[0]?.time}, Last=${snapshot[snapshot.length - 1]?.time}`);

                // Backfill structure history (idempotent)
                // We assume the LAST candle in snapshot is forming, so we backfill up to length-1
                if (snapshot.length > 1) {
                    runBackfill(state.symbol, state.tf, snapshot.slice(0, -1));
                }

                // Broadcast new snapshot to ALL clients
                broadcast({
                    type: "snapshot",
                    symbol: state.symbol,
                    tf: state.tf,
                    candles: state.candles
                });
            },
            (candle) => {
                const last = state.candles[state.candles.length - 1];

                if (last && candle.time === last.time) {
                    // Update existing candle (forming)
                    state.candles[state.candles.length - 1] = candle;
                } else {
                    // New candle time!
                    // Process previous candle as CLOSED
                    if (last) {
                        processClosedCandle(last, state.symbol, state.tf);
                    }

                    state.candles.push(candle);
                    // Cap at 5000 in memory
                    if (state.candles.length > 5000) state.candles.shift();
                }

                broadcast({ type: "candle", symbol: state.symbol, tf: state.tf, candle });

                // Recompute overlays
                const overlays = runPlugins(plugins, state.candles, { symbol: state.symbol, tf: state.tf });
                broadcast({ type: "overlays", symbol: state.symbol, tf: state.tf, overlays });
            },
            (err) => {
                console.error("[server] Feed error:", err);
            }
        );
    }

    // Initial start
    startFeed(state.symbol, state.tf);

    wss.on("connection", (ws) => {
        // If we have data, send it immediately
        if (state.candles.length > 0) {
            ws.send(JSON.stringify({
                type: "snapshot",
                symbol: state.symbol,
                tf: state.tf,
                candles: state.candles
            }));
        }

        ws.on("message", async (data) => {
            try {
                const raw = data.toString();
                const msg = JSON.parse(raw) as WsMsg;

                if (msg.type === "set_params") {
                    const p = msg as WsSetParamsMsg;
                    console.log(`[server] Switching to ${p.symbol} ${p.tf}`);
                    startFeed(p.symbol, p.tf);
                }

                if (msg.type === "history_request") {
                    const req = msg as WsHistoryRequestMsg;
                    console.log(`[server] History req: < ${req.before}, count=${req.count}`);

                    if (FEED_PROVIDER === "mt5") {
                        // We can cast activeFeed if we know it's MT5, or better create a fresh instance/helper
                        // But our createMt5Feed supports getHistory static-ish
                        const tempFeed = createMt5Feed();
                        const history = await tempFeed.getHistory(state.symbol, state.tf, req.before, req.count);

                        if (history.length > 0) {
                            console.log(`[server] Backfill received ${history.length} bars`);
                            // Merge: active history should be older, so prepend
                            // Filter duplicates
                            const existingTimes = new Set(state.candles.map(c => c.time));
                            const newCandles = history.filter(c => !existingTimes.has(c.time));

                            if (newCandles.length > 0) {
                                state.candles = [...newCandles, ...state.candles];
                                state.candles.sort((a, b) => a.time - b.time);

                                // Broadcast full update (simplest way to ensure consistency)
                                broadcast({
                                    type: "snapshot",
                                    symbol: state.symbol,
                                    tf: state.tf,
                                    candles: state.candles
                                });
                            }
                        }
                    }
                }

            } catch (e) {
                console.error("Msg error", e);
            }
        });
    });

    console.log(`[server] ws://localhost:${PORT} running`);
}

main().catch((e) => {
    console.error(e);
    process.exit(1);
});
