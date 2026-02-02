import type { Candle, OverlayPayload } from "@fe/shared";

export type PluginContext = {
    symbol: string;
    tf: string;
};

export type OverlayPlugin = {
    id: string;
    compute: (candles: Candle[], ctx: PluginContext) => OverlayPayload;
};
