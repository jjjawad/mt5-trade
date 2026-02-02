import MetaTrader5 as mt5
import sys
import json
import os
from datetime import datetime

sys.stdout.reconfigure(encoding='utf-8')

# Input via env or args
SYMBOL = os.getenv("MT5_SYMBOL", "EURUSD")
TF_STR = os.getenv("MT5_TF", "M5")
BEFORE_TIME = int(os.getenv("MT5_BEFORE", "0")) # Unix timestamp
COUNT = int(os.getenv("MT5_COUNT", "500"))

TIMEFRAME_MAP = {
    "M1": mt5.TIMEFRAME_M1,
    "M5": mt5.TIMEFRAME_M5,
    "M15": mt5.TIMEFRAME_M15,
    "H1": mt5.TIMEFRAME_H1,
    "H4": mt5.TIMEFRAME_H4,
    "D1": mt5.TIMEFRAME_D1,
}
TIMEFRAME = TIMEFRAME_MAP.get(TF_STR, mt5.TIMEFRAME_M5)

def log(msg):
    sys.stderr.write(f"[mt5_history] {msg}\n")
    sys.stderr.flush()

def main():
    if not mt5.initialize():
        log(f"initialize() failed: {mt5.last_error()}")
        return

    # mt5.copy_rates_from(symbol, timeframe, from_date, count)
    # from_date is datetime or float timestamp.
    # Note: copy_rates_from returns bars with time LESS OR EQUAL to from_date.
    # We want STRICTLY LESS than BEFORE_TIME ideally, but MT5 API is inclusive.
    # We will filter in python or node.
    
    date_from = datetime.fromtimestamp(BEFORE_TIME)
    
    log(f"Fetching {COUNT} bars before {date_from} ({BEFORE_TIME}) for {SYMBOL} {TF_STR}")
    
    rates = mt5.copy_rates_from(SYMBOL, TIMEFRAME, date_from, COUNT)
    
    if rates is None:
        log("Failed to get rates")
        mt5.shutdown()
        print("[]")
        return

    history = []
    for r in rates:
        # Filter: ensure time < BEFORE_TIME
        if int(r['time']) < BEFORE_TIME:
            history.append({
                "time": int(r['time']), 
                "open": float(r['open']), 
                "high": float(r['high']), 
                "low": float(r['low']), 
                "close": float(r['close'])
            })
    
    # Sort ascending
    history.sort(key=lambda x: x["time"])
    
    log(f"Returned {len(history)} bars")
    print(json.dumps(history))
    
    mt5.shutdown()

if __name__ == "__main__":
    main()
