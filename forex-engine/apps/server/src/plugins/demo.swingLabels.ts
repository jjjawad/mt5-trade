import type { OverlayPlugin } from "../overlays/plugin.types.js";

// dumb simple swing marker demo (Phase 1 will replace with real HH/HL logic)
export const plugin: OverlayPlugin = {
    id: "demo.swingLabels",
    compute(candles) {
        const markers = [];
        for (let i = 2; i < candles.length - 2; i++) {
            const c = candles[i];
            const prev1 = candles[i - 1], prev2 = candles[i - 2];
            const next1 = candles[i + 1], next2 = candles[i + 2];

            const isSwingHigh =
                c.high > prev1.high && c.high > prev2.high && c.high > next1.high && c.high > next2.high;

            const isSwingLow =
                c.low < prev1.low && c.low < prev2.low && c.low < next1.low && c.low < next2.low;

            if (isSwingHigh) {
                markers.push({ id: `sh-${c.time}`, time: c.time, position: "aboveBar", text: "SH" });
            }
            if (isSwingLow) {
                markers.push({ id: `sl-${c.time}`, time: c.time, position: "belowBar", text: "SL" });
            }
        }

        return { lines: [], markers, zones: [] };
    }
};
