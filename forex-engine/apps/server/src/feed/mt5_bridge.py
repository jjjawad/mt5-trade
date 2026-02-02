import MetaTrader5 as mt5
import time
import json
import sys
import os
from datetime import datetime

# Flux: ensure stdout is unbuffered so node receives lines immediately
sys.stdout.reconfigure(encoding='utf-8')

SYMBOL = os.getenv("MT5_SYMBOL", "EURUSD")
TIMEFRAME_MAP = {
    "M1": mt5.TIMEFRAME_M1,
    "M5": mt5.TIMEFRAME_M5,
    "M15": mt5.TIMEFRAME_M15,
    "H1": mt5.TIMEFRAME_H1,
    "H4": mt5.TIMEFRAME_H4,
    "D1": mt5.TIMEFRAME_D1,
}
TF_STR = os.getenv("MT5_TF", "M5")
TIMEFRAME = TIMEFRAME_MAP.get(TF_STR, mt5.TIMEFRAME_M5)
HISTORY_BARS = int(os.getenv("MT5_HISTORY", "2000"))
POLL_MS = int(os.getenv("MT5_POLL_MS", "500"))

def log(msg):
    # Log to stderr so it doesn't mess up JSON stdout
    sys.stderr.write(f"[mt5_bridge] {msg}\n")
    sys.stderr.flush()

def main():
    if not mt5.initialize():
        log(f"initialize() failed, error code = {mt5.last_error()}")
        return

    log(f"Connected to MT5 terminal, version: {mt5.version()}")
    
    # Ensure symbol is selected
    if not mt5.symbol_select(SYMBOL, True):
        log(f"Failed to select symbol {SYMBOL}")
        mt5.shutdown()
        return

    # Get initial history
    rates = mt5.copy_rates_from_pos(SYMBOL, TIMEFRAME, 0, HISTORY_BARS)
    if rates is None:
        log("Failed to get rates")
        mt5.shutdown()
        return

    # Send snapshot
    snapshot = []
    for r in rates:
        snapshot.append({
            "time": int(r['time']), # unix seconds
            "open": float(r['open']),
            "high": float(r['high']),
            "low": float(r['low']),
            "close": float(r['close'])
        })
    
    # Sort ascending just in case
    snapshot.sort(key=lambda x: x["time"])
    
    if snapshot:
        first = snapshot[0]["time"]
        last = snapshot[-1]["time"]
        log(f"Sending snapshot: {len(snapshot)} bars. First={first}, Last={last}")
    else:
        log("Warning: Empty snapshot")

    print(json.dumps({"type": "snapshot", "data": snapshot}), flush=True)

    # Poll loop
    last_time = 0
    while True:
        # Get just the last candle
        # We fetch 2 to be safe and take the latest one
        rates = mt5.copy_rates_from_pos(SYMBOL, TIMEFRAME, 0, 1)
        if rates is not None and len(rates) > 0:
            r = rates[0]
            candle = {
                "time": int(r['time']),
                "open": float(r['open']),
                "high": float(r['high']),
                "low": float(r['low']),
                "close": float(r['close'])
            }
            # Always emit current state of the forming candle
            print(json.dumps({"type": "candle", "data": candle}), flush=True)
        
        time.sleep(POLL_MS / 1000.0)

    mt5.shutdown()

if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        mt5.shutdown()
