"""Refresh the demonstration prices and finalized mint metadata with public APIs."""
import json
from datetime import datetime, timezone
from pathlib import Path
from urllib.request import Request, urlopen

MINTS = {
    "JUP": "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN",
    "USDC": "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
}
RPC = "https://api.mainnet-beta.solana.com"
TOKEN = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"


def read(url, body=None):
    request = Request(url, data=json.dumps(body).encode() if body else None,
                      headers={"Content-Type": "application/json", "User-Agent": "TranslationQuote/1.0"})
    with urlopen(request, timeout=15) as response:
        return json.load(response)


def capture():
    params = [list(MINTS.values()), {"encoding": "jsonParsed", "commitment": "finalized"}]
    accounts = read(RPC, {"method": "getMultipleAccounts", "jsonrpc": "2.0", "id": 1, "params": params})["result"]
    assets = []
    for (symbol, mint), account in zip(MINTS.items(), accounts["value"], strict=True):
        parsed = account["data"]["parsed"]
        if account["owner"] != TOKEN or parsed["type"] != "mint" or not parsed["info"]["isInitialized"]:
            raise ValueError(f"Unexpected mainnet mint record for {symbol}")
        price_url = ("https://api.coingecko.com/api/v3/simple/token_price/solana?contract_addresses="
                     + mint + "&vs_currencies=vnd&include_last_updated_at=true")
        row = read(price_url)[mint]
        if row["vnd"] <= 0 or row["last_updated_at"] <= 0:
            raise ValueError(f"Missing VND market observation for {symbol}")
        assets.append(dict(symbol=symbol, mint=mint, decimals=parsed["info"]["decimals"],
                           priceUrl=price_url, samplePrice=str(row["vnd"]), sampleTime=row["last_updated_at"]))
    record = dict(checkedAt=datetime.now(timezone.utc).isoformat(), slot=accounts["context"]["slot"],
                  rpc=RPC, assets=assets)
    target = Path(__file__).with_name("markets.json")
    target.with_suffix(".tmp").write_text(json.dumps(record, indent=2) + "\n", encoding="utf-8")
    target.with_suffix(".tmp").replace(target)
    print("Recorded", [asset["symbol"] for asset in assets], "at finalized slot", record["slot"])


if __name__ == "__main__":
    capture()
