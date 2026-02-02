import { Candle } from "@fe/shared";

export type MarketMode = "BULL" | "BEAR";

export type TriggerEvent =
    | "BOS_UP"
    | "BOS_DOWN"
    | "FLIP_TO_BEAR"
    | "FLIP_TO_BULL"
    | "CONFIRM_BULL"
    | "CONFIRM_BEAR";

export interface StructureState {
    symbol: string;
    tf: string;
    mode: MarketMode;
    last_processed_time: number;

    // Confirmed Structure
    HH_price: number | null;
    HL_price: number | null;
    LL_price: number | null;
    LH_price: number | null;
    HH_time: number | null;
    HL_time: number | null;
    LL_time: number | null;
    LH_time: number | null;

    // Candidates
    HHc_price: number | null;
    HLc_price: number | null;
    LLc_price: number | null;
    LHc_price: number | null;
    HHc_time: number | null;
    HLc_time: number | null;
    LLc_time: number | null;
    LHc_time: number | null;

    updated_at: number;
}

export interface StructureSnapshot {
    symbol: string;
    tf: string;
    time: number;
    mode: MarketMode;
    close: number;
    high: number;
    low: number;

    HH_price: number | null;
    HL_price: number | null;
    LL_price: number | null;
    LH_price: number | null;

    HHc_price: number | null;
    HLc_price: number | null;
    LLc_price: number | null;
    LHc_price: number | null;

    event_type: string | null;
    event_note: string | null;
    created_at: number;
}

export interface StructureEventRow {
    symbol: string;
    tf: string;
    time: number;
    event_type: string;
    level_price: number | null;
    level_kind: string | null;
    note: string | null;
    created_at: number;
}
