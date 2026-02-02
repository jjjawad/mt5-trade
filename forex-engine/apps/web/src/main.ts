import type { WsMsg, WsOverlaysMsg, WsSnapshotMsg, WsCandleMsg, WsSetParamsMsg, WsHistoryRequestMsg } from "@fe/shared";
import { initChart, setAllCandles, updateCandle } from "./chart/chart";
import { createOverlayState, renderOverlays } from "./chart/renderOverlays";

// --- Layout ---
const app = document.getElementById("app")!;
const header = document.getElementById("header")!;

// Create Toolbar
const toolbar = document.createElement("div");
toolbar.style.padding = "10px";
toolbar.style.borderBottom = "1px solid #ddd";
toolbar.style.display = "flex";
toolbar.style.gap = "8px";
toolbar.style.alignItems = "center";

const symInput = document.createElement("input");
symInput.value = "EURUSD";
symInput.placeholder = "Symbol";

const applyBtn = document.createElement("button");
applyBtn.textContent = "Apply";

const tfSelect = document.createElement("select");
["M1", "M5", "M15", "H1", "H4", "D1"].forEach(tf => {
    const opt = document.createElement("option");
    opt.value = tf;
    opt.textContent = tf;
    if (tf === "M5") opt.selected = true;
    tfSelect.appendChild(opt);
});

toolbar.appendChild(symInput);
toolbar.appendChild(tfSelect);
toolbar.appendChild(applyBtn);

app.insertBefore(toolbar, header.nextSibling);

// --- Chart ---
const chartEl = document.getElementById("chart")!;
const ctx = initChart(chartEl);
const overlayState = createOverlayState();

const ws = new WebSocket("ws://localhost:8787");

// --- State ---
let earliestTime = Infinity;
let isLoadingHistory = false;

ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data) as WsMsg;

    if (msg.type === "snapshot") {
        const m = msg as WsSnapshotMsg;
        console.log(`[web] Snapshot: ${m.candles.length} bars`);
        setAllCandles(ctx, m.candles);

        if (m.candles.length > 0) {
            earliestTime = m.candles[0].time;
        }
        isLoadingHistory = false;
        return;
    }

    if (msg.type === "candle") {
        const m = msg as WsCandleMsg;
        updateCandle(ctx, m.candle);
        return;
    }

    if (msg.type === "overlays") {
        const m = msg as WsOverlaysMsg;
        renderOverlays(ctx, overlayState, m.overlays);
        return;
    }
};

// --- Controls ---
applyBtn.onclick = () => {
    const symbol = symInput.value.toUpperCase();
    const tf = tfSelect.value;
    console.log(`[web] Set params: ${symbol} ${tf}`);

    // Clear chart momentarily (optional)
    // ctx.candles.setData([]); 

    const msg: WsSetParamsMsg = { type: "set_params", symbol, tf };
    ws.send(JSON.stringify(msg));
};

// --- Scrollback ---
const timeScale = ctx.chart.timeScale();
timeScale.subscribeVisibleLogicalRangeChange((range) => {
    if (!range) return;

    // If we are near the start (logical index < 0 or close to 0)
    // And NOT currently loading
    if (range.from < 10 && !isLoadingHistory && earliestTime !== Infinity) {
        console.log("[web] Near start, fetching history...");
        isLoadingHistory = true;

        const msg: WsHistoryRequestMsg = {
            type: "history_request",
            before: earliestTime,
            count: 2000
        };
        ws.send(JSON.stringify(msg));
    }
});
