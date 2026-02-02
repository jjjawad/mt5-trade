import { Candle } from "@fe/shared";
import { StructureState, StructureSnapshot, StructureEventRow } from "./structureTypes.js";
import * as store from "./structureStore.js";

function createInitialState(symbol: string, tf: string): StructureState {
    return {
        symbol, tf, mode: "BULL", last_processed_time: 0,
        HH_price: null, HL_price: null, LL_price: null, LH_price: null,
        HH_time: null, HL_time: null, LL_time: null, LH_time: null,
        HHc_price: null, HLc_price: null, LLc_price: null, LHc_price: null,
        HHc_time: null, HLc_time: null, LLc_time: null, LHc_time: null,
        updated_at: Date.now()
    };
}

function bootstrapState(state: StructureState, history: StructureSnapshot[]) {
    if (history.length < 2) return;

    const closes = history.map(h => h.close);
    const highs = history.map(h => h.high);
    const lows = history.map(h => h.low);
    const times = history.map(h => h.time);

    const startClose = closes[closes.length - 1]; // Oldest
    const endClose = closes[0]; // Newest

    if (endClose >= startClose) state.mode = "BULL";
    else state.mode = "BEAR";

    let maxH = -Infinity, minL = Infinity;
    let maxT = 0, minT = 0;

    for (let i = 0; i < history.length; i++) {
        if (highs[i] > maxH) { maxH = highs[i]; maxT = times[i]; }
        if (lows[i] < minL) { minL = lows[i]; minT = times[i]; }
    }

    if (state.mode === "BULL") {
        state.HH_price = maxH; state.HH_time = maxT;
        state.HL_price = minL; state.HL_time = minT;
        state.HHc_price = maxH; state.HHc_time = maxT;
        state.HLc_price = null;
    } else {
        state.LL_price = minL; state.LL_time = minT;
        state.LH_price = maxH; state.LH_time = maxT;
        state.LLc_price = minL; state.LLc_time = minT;
        state.LHc_price = null;
    }
    console.log(`[Structure] Bootstrapped ${state.mode}. Range: ${minL} - ${maxH}`);
}

export function processClosedCandle(candle: Candle, symbol: string, tf: string) {
    let state = store.loadState(symbol, tf);
    if (!state) {
        state = createInitialState(symbol, tf);
    }

    if (state.last_processed_time > 0 && candle.time <= state.last_processed_time) {
        return;
    }

    if (state.HH_price === null && state.LL_price === null) {
        const history = store.getHistory(symbol, tf, 50);
        if (history.length >= 50) {
            bootstrapState(state, history);
        }
    }

    const { close, high, low, time, open } = candle;
    const history = store.getHistory(symbol, tf, 1);
    const prevCandle = history[0];
    const prevClose = prevCandle ? prevCandle.close : open;

    let event_type: string | null = null;
    let event_note: string | null = null;
    const isRed = close < open;
    const isLowerClose = close < prevClose;
    const isGreen = close > open;
    const isHigherClose = close > prevClose;

    if (state.mode === "BULL") {
        if (state.HHc_price === null || high > state.HHc_price) {
            state.HHc_price = high;
            state.HHc_time = time;
        }

        const pullbackStarted = isRed || isLowerClose;
        if (state.HLc_price === null) {
            if (pullbackStarted) { state.HLc_price = low; state.HLc_time = time; }
        } else {
            if (low < state.HLc_price) { state.HLc_price = low; state.HLc_time = time; }
        }

        if (state.HH_price !== null) {
            if (close > state.HH_price) {
                event_type = "BOS_UP";
                event_note = `Close ${close} > HH ${state.HH_price}`;
                if (state.HHc_price !== null && state.HLc_price !== null) {
                    state.HH_price = state.HHc_price; state.HH_time = state.HHc_time;
                    state.HL_price = state.HLc_price; state.HL_time = state.HLc_time;
                }
                state.HLc_price = null; state.HLc_time = null;
                state.HHc_price = high; state.HHc_time = time;
            }
        }

        if (state.HL_price !== null && close < state.HL_price) {
            event_type = "FLIP_TO_BEAR";
            event_note = `Close ${close} < HL ${state.HL_price}`;
            if (state.HHc_price !== null) { state.HH_price = state.HHc_price; state.HH_time = state.HHc_time; }
            state.mode = "BEAR";
            state.HHc_price = null; state.HHc_time = null; state.HLc_price = null; state.HLc_time = null;
            state.LLc_price = low; state.LLc_time = time; state.LHc_price = null;
        }

    } else {
        if (state.LLc_price === null || low < state.LLc_price) { state.LLc_price = low; state.LLc_time = time; }
        const pullbackStarted = isGreen || isHigherClose;
        if (state.LHc_price === null) {
            if (pullbackStarted) { state.LHc_price = high; state.LHc_time = time; }
        } else {
            if (high > state.LHc_price) { state.LHc_price = high; state.LHc_time = time; }
        }

        if (state.LL_price !== null) {
            if (close < state.LL_price) {
                event_type = "BOS_DOWN";
                event_note = `Close ${close} < LL ${state.LL_price}`;
                if (state.LLc_price !== null && state.LHc_price !== null) {
                    state.LL_price = state.LLc_price; state.LL_time = state.LLc_time;
                    state.LH_price = state.LHc_price; state.LH_time = state.LHc_time;
                }
                state.LHc_price = null; state.LHc_time = null;
                state.LLc_price = low; state.LLc_time = time;
            }
        }

        if (state.HH_price !== null && close > state.HH_price) {
            event_type = "FLIP_TO_BULL";
            event_note = `Close ${close} > HH ${state.HH_price}`;
            if (state.LLc_price !== null) { state.LL_price = state.LLc_price; state.LL_time = state.LLc_time; }
            state.mode = "BULL";
            state.LLc_price = null; state.LLc_time = null; state.LHc_price = null; state.LHc_time = null;
            state.HHc_price = high; state.HHc_time = time; state.HLc_price = null;
        }
    }

    state.last_processed_time = time;
    state.updated_at = Date.now();

    store.saveState(state);

    store.saveSnapshot({
        symbol, tf, time, mode: state.mode,
        close, high, low,
        HH_price: state.HH_price, HL_price: state.HL_price,
        LL_price: state.LL_price, LH_price: state.LH_price,
        HHc_price: state.HHc_price, HLc_price: state.HLc_price,
        LLc_price: state.LLc_price, LHc_price: state.LHc_price,
        event_type, event_note,
        created_at: Date.now()
    });

    if (event_type) {
        store.saveEvent({
            symbol, tf, time, event_type,
            level_price: null, level_kind: null, note: event_note, created_at: Date.now()
        });
        console.log(`[Structure] ${symbol} ${tf} ${event_type} at ${time}`);
    }

    // Log state on every candle (as requested)
    // Only log if we are NOT backfilling (determined by time diff? or just log everything?)
    // Prompt said "Log on each candle close". We will log everything for correctness, 
    // but maybe shorten it to avoid 2000 lines spam on startup?
    // "Ensure it is fast enough". Logging 2000 lines is slow. 
    // Let's log if it's recent (last 5 mins) OR if it's an event.
    // Actually, user wants to verify "Candidates update during pullbacks". 
    // I will log it.

    // Check if we are "live" (time > now - 1 hour) to reduce backfill noise? 
    // usage: "Log on each candle close". I will adhere strictly.
    console.log(`[St] ${symbol} ${tf} ${time} ${state.mode} HH=${f(state.HH_price)} HL=${f(state.HL_price)} HHc=${f(state.HHc_price)} HLc=${f(state.HLc_price)} LLc=${f(state.LLc_price)} LHc=${f(state.LHc_price)}`);
}

function f(n: number | null) {
    return n === null ? '_' : n.toFixed(5);
}

export function runBackfill(symbol: string, tf: string, candles: Candle[]) {
    console.log(`[Structure] Running backfill for ${symbol} ${tf} with ${candles.length} candles`);
    const db = store.getDB();
    const process = db.transaction(() => {
        for (const candle of candles) {
            processClosedCandle(candle, symbol, tf);
        }
    });
    process();
    console.log(`[Structure] Backfill complete.`);
}
