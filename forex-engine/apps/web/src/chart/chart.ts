import { createChart, type IChartApi, type ISeriesApi } from "lightweight-charts";
import type { Candle } from "@fe/shared";

export type ChartCtx = {
    chart: IChartApi;
    candles: ISeriesApi<"Candlestick">;
};

export function initChart(container: HTMLElement): ChartCtx {
    const chart = createChart(container, {
        autoSize: true,
        layout: { background: { type: "solid", color: "white" }, textColor: "#111" },
        grid: { vertLines: { visible: true }, horzLines: { visible: true } },
        crosshair: { mode: 1 }
    });

    const candles = chart.addCandlestickSeries();
    return { chart, candles };
}

export function setAllCandles(ctx: ChartCtx, data: Candle[]) {
    ctx.candles.setData(data.map(c => ({
        time: c.time as any,
        open: c.open, high: c.high, low: c.low, close: c.close
    })));
}

export function updateCandle(ctx: ChartCtx, c: Candle) {
    ctx.candles.update({
        time: c.time as any,
        open: c.open, high: c.high, low: c.low, close: c.close
    });
}
