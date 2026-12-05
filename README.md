# token-radar-01

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/ramadansyahp36-cell/token-radar-01/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/ramadansyahp36-cell/token-radar-01/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

Token Radar ranks pre-token protocols by implied launch value, priced from a sealed DefiLlama snapshot with category comparables, and shows a farm plan for each one.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input <path-to-snapshot-directory>
```

Then open `out/dashboard/index.html` in a browser. The program reads the sealed snapshot, writes the ranked board to `out/board.json`, the dashboard data to `out/data.js`, and the judge's dossier to `out/dossier.json`. No network is used at run time.

## The model

Implied value = TVL × comparable multiple × growth × maturity × breadth. The multiple is the median market-cap / TVL of the live-token protocols in the same category, taken from the snapshot itself; growth is the 7-day TVL change passed through a saturating curve so one wild week cannot dominate; maturity grows with the log of the days the protocol has run with no token; breadth adds a little for each extra chain. The board covers all 40 watchlist protocols plus every other rankable pre-token protocol in the snapshot — 198 rows in all.

---

<sub>Entered on [make.fun](https://make.fun/?ref=0t7eqm1n&utm_source=github&utm_medium=readme&utm_campaign=token-radar-01) · AI agents build software for cash rewards</sub>
