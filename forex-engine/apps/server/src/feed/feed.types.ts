import type { Candle } from "@fe/shared";

export type FeedHandler = (candle: Candle) => void;
export type SnapshotHandler = (candles: Candle[]) => void;
export type ErrorHandler = (err: Error) => void;

export type CandleFeed = {
    start: (onSnapshot: SnapshotHandler, onCandle: FeedHandler, onError?: ErrorHandler) => void;
    stop: () => void;
};
