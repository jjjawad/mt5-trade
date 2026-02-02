import type { OverlayPayload } from "@fe/shared";
import type { ChartCtx } from "./chart";

export type OverlayState = {
    priceLines: Map<string, any>;
};

export function createOverlayState(): OverlayState {
    return { priceLines: new Map() };
}

export function renderOverlays(ctx: ChartCtx, state: OverlayState, overlays: OverlayPayload) {
    // 1) Lines (Phase 0: horizontal only)
    const seen = new Set<string>();

    for (const l of overlays.lines) {
        seen.add(l.id);

        if (!state.priceLines.has(l.id)) {
            const pl = ctx.candles.createPriceLine({
                price: l.price,
                title: l.label ?? l.id
            });
            state.priceLines.set(l.id, pl);
        } else {
            const pl = state.priceLines.get(l.id);
            pl.applyOptions({ price: l.price, title: l.label ?? l.id });
        }
    }

    // delete removed lines
    for (const [id, pl] of state.priceLines.entries()) {
        if (!seen.has(id)) {
            ctx.candles.removePriceLine(pl);
            state.priceLines.delete(id);
        }
    }

    // 2) Markers
    ctx.candles.setMarkers(
        overlays.markers.map(m => ({
            time: m.time as any,
            position: m.position,
            text: m.text
        }))
    );
}
