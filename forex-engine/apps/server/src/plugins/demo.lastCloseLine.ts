import type { OverlayPlugin } from "../overlays/plugin.types.js";

export const plugin: OverlayPlugin = {
    id: "demo.lastCloseLine",
    compute(candles) {
        if (candles.length === 0) return { lines: [], markers: [], zones: [] };
        const last = candles[candles.length - 1];

        return {
            lines: [
                { id: "last-close", kind: "hline", price: last.close, label: "Last Close" }
            ],
            markers: [],
            zones: []
        };
    }
};
