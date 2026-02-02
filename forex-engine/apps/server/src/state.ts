import type { Candle } from "@fe/shared";

export type EngineState = {
    symbol: string;
    tf: string;
    candles: Candle[];
};

export function createState(): EngineState {
    return {
        symbol: "EURUSD",
        tf: "M5",
        candles: []
    };
}
