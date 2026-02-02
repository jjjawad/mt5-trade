import { OverlayPlugin } from "../overlays/plugin.types.js";
import { getHistory } from "../structure/structureStore.js";
import { OverlayMarker, OverlayLine } from "@fe/shared";

export const plugin: OverlayPlugin = {
    id: "structure-bos",
    compute: (_candles, ctx) => {
        // Fetch recent history from DB
        const history = getHistory(ctx.symbol, ctx.tf, 2000);
        if (!history.length) return { lines: [], markers: [] };

        const markers: OverlayMarker[] = [];
        const lines: OverlayLine[] = [];

        // Events markers
        for (const snap of history) {
            if (snap.event_type) {
                let position: "aboveBar" | "belowBar" = "aboveBar";
                let text = snap.event_type;

                if (snap.event_type === "BOS_UP" || snap.event_type === "FLIP_TO_BULL" || snap.event_type === "CONFIRM_BULL") {
                    position = "belowBar";
                }

                // Shorten text for display
                if (text === "BOS_UP") text = "BOS";
                if (text === "BOS_DOWN") text = "BOS";
                if (text === "FLIP_TO_BEAR") text = "Flip Bear";
                if (text === "FLIP_TO_BULL") text = "Flip Bull";

                markers.push({
                    id: `evt-${snap.time}`,
                    time: snap.time,
                    position,
                    text
                });
            }
        }

        // Current Levels (Latest snapshot)
        const latest = history[0];
        if (latest) {
            const add = (id: string, price: number | null) => {
                if (price !== null) lines.push({ id, kind: "hline", price, label: id });
            };

            // Show levels relevant to current mode, or all?
            // "Output overlay lines for current key levels: HH, HL, LL, LH... optional candidates"
            // Usually we only care about the active range.
            // But showing all confirmed structure (e.g. LL from previous bear trend) might be distracting if we are Deep in Bull.
            // Let's show active mode structure + candidates.

            if (latest.mode === "BULL") {
                add("HH", latest.HH_price);
                add("HL", latest.HL_price);
                add("HHc", latest.HHc_price);
                add("HLc", latest.HLc_price);

                // Show previous structure? Maybe not.
            } else {
                add("LL", latest.LL_price);
                add("LH", latest.LH_price);
                add("LLc", latest.LLc_price);
                add("LHc", latest.LHc_price);
            }

            // Also add any confirmed levels that might serve as targets?
            // For now, simple set.
        }

        return { lines, markers };
    }
};
