import type { Candle, OverlayPayload } from "@fe/shared";
import type { OverlayPlugin, PluginContext } from "./plugin.types.js";
import { readdir } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

export async function loadPlugins(): Promise<OverlayPlugin[]> {
    const dir = join(process.cwd(), "src", "plugins");
    const files = (await readdir(dir)).filter(f => f.endsWith(".ts"));
    const plugins: OverlayPlugin[] = [];

    for (const f of files) {
        const modUrl = pathToFileURL(join(dir, f)).href;
        const mod = await import(modUrl);
        if (mod?.plugin?.id && typeof mod.plugin.compute === "function") {
            plugins.push(mod.plugin as OverlayPlugin);
        }
    }

    return plugins;
}

export function runPlugins(
    plugins: OverlayPlugin[],
    candles: Candle[],
    ctx: PluginContext
): OverlayPayload {
    const merged: OverlayPayload = { lines: [], markers: [], zones: [] };

    for (const p of plugins) {
        const out = p.compute(candles, ctx);
        if (out?.lines) merged.lines.push(...out.lines);
        if (out?.markers) merged.markers.push(...out.markers);
        if (out?.zones) merged.zones?.push(...out.zones);
    }

    return merged;
}
