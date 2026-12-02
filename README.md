# Aftermint
**CoinGecko Long Tail · Analytics, Data & Media**

**Do Solana launch pools keep trading a week and a month after creation?** Aftermint turns timestamped CoinGecko on-chain records into an auditable, address-level report. Compare two venues at three USD activity thresholds; inspect the original markets, filter and sort the ledger, and export the underlying observations. This is informational only: no wallet, signatures, trades, paid services or API keys.

[Open the public Netlify study](https://aftermint-solana.netlify.app/). No login needed.

## Run locally

Requires Node.js 22+ for tests/collection and Python 3 for the local server. No dependencies to install.

```sh
python3 -m http.server 8765 --directory public
# Open http://localhost:8765
node --test
# Optional: repeat the collection from CoinGecko (within supported history)
node scripts/collect.mjs 2026-10-31
```

Netlify publishes `public/` directly using `netlify.toml`; there is no backend, client key, database or credentials. The app always labels the committed, versioned data as a **snapshot**, not a live feed. Use the committed JSON to reproduce the published figures exactly; a future re-collection may differ as CoinGecko's index changes. The case study uses a fixed UTC date that had already matured past both checkpoints when collected.

## How CoinGecko API is used

The keyless collector uses the official [CoinGecko public MCP](https://mcp.api.coingecko.com/) for two On-Chain API methods. [Megafilter](https://docs.coingecko.com/reference/pools-megafilter) finds indexed pools by Solana network, venue and pool creation age; [pool daily OHLCV](https://docs.coingecko.com/reference/pool-ohlcv-contract-address) supplies address-level USD swap-volume candles. Each queried venue, parameter, checked page count, collection timestamp and retained observation is published in [the snapshot](public/data.json), plus an individual GeckoTerminal link in every row. The UI labels its on-chain data [Powered by CoinGecko API](https://www.coingecko.com/en/api/). Nothing in the dashboard is fabricated or filled by an LLM.

## How Solana is used

All records are pools on **Solana mainnet** from Pump.fun and Raydium LaunchLab, identified by pool contract address rather than by mutable ticker. Base and quote token IDs remain in the snapshot. Superteam judges can open each pool on GeckoTerminal to audit the venue and market. This application uses public Solana on-chain data only: there is no wallet, program deployment, transaction or payment.

## Interpretation and limitations

- The cohort is up to 12 address-unique indexed pools per venue for **2026-10-31 UTC**, newest first within that day. No minimum volume or USD reserves filter was supplied. This is **not** a census, random sample, or estimate of all token launches. The provider may omit unindexed pools; early-in-the-day launches may be undersampled by the cutoff. Two pools can include the same token; this is a **pool report**, not token-level survival.
- D+1 means the first full UTC day after the creation date. D+7 and D+30 are the seventh and thirtieth subsequent full UTC days, not rolling windows. The creation-day partial candle is kept in the raw snapshot but is not shown in the ledger.
- Activity means USD swap volume at or above the selected threshold in that single day. The denominator for each checkpoint is **only recorded volume**, with unavailable observations counted separately. A zero is accepted only when returned in a candle; a missing candle or failed upstream response remains unknown. The collector requests empty intervals so the provider can report zero under its own documented method; missing before coverage or after last provider data is not imputed.
- Swap volume is not liquidity or evidence of organic demand. A quiet pool may have migrated; it does not prove that the asset ceased trading. The report does not determine investment suitability, quality, market cap or historic reserves. Different observation counts at the two checkpoints can change group-level comparisons.

## Screenshots

![Desktop study and coverage](screenshots/analysis.png)
![Pool-level evidence](screenshots/ledger.png)
![Mobile study](screenshots/mobile.png)
