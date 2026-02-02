import type { Candle } from "@fe/shared";
import type { CandleFeed, FeedHandler, SnapshotHandler } from "./feed.types.js";

function clamp(n: number, min: number, max: number) {
    return Math.max(min, Math.min(max, n));
}

export function createStubFeed(): CandleFeed {
    let timer: NodeJS.Timeout | null = null;
    let last = 1.1000;

    return {
        start(onSnapshot: SnapshotHandler, onCandle: FeedHandler) {
            // 1) Send empty snapshot or small stub history
            onSnapshot([]);

            // 2) create a candle every 2 seconds (fake M5-ish stream)
            timer = setInterval(() => {
                const now = Math.floor(Date.now() / 1000);
                const drift = (Math.random() - 0.5) * 0.0010; // random wiggle
                const open = last;
                const close = clamp(open + drift, 0.5, 2.0);
                const high = Math.max(open, close) + Math.random() * 0.0005;
                const low = Math.min(open, close) - Math.random() * 0.0005;

                const candle: Candle = { time: now, open, high, low, close };
                last = close;
                onCandle(candle);
            }, 2000);
        },
        stop() {
            if (timer) clearInterval(timer);
            timer = null;
        }
    };
}
