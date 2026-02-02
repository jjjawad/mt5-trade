export type Candle = {
    time: number;   // unix seconds
    open: number;
    high: number;
    low: number;
    close: number;
};

export type OverlayLine = {
    id: string;
    kind: "hline";
    price: number;
    label?: string;
};

export type OverlayMarker = {
    id: string;
    time: number; // candle time (unix seconds)
    position: "aboveBar" | "belowBar";
    text: string;
};

export type OverlayPayload = {
    lines: OverlayLine[];
    markers: OverlayMarker[];
    // zones coming Phase 2 (we keep the slot so protocol stays stable)
    zones?: any[];
};

export type WsSnapshotMsg = {
    type: "snapshot";
    symbol: string;
    tf: string;
    candles: Candle[];
};

export type WsCandleMsg = {
    type: "candle";
    symbol: string;
    tf: string;
    candle: Candle;
};

export type WsOverlaysMsg = {
    type: "overlays";
    symbol: string;
    tf: string;
    overlays: OverlayPayload;
};

export type WsSetParamsMsg = {
    type: "set_params";
    symbol: string;
    tf: string;
};

export type WsHistoryRequestMsg = {
    type: "history_request";
    before: number; // unix seconds
    count: number;
};

export type WsMsg = WsSnapshotMsg | WsCandleMsg | WsOverlaysMsg | WsSetParamsMsg | WsHistoryRequestMsg;
