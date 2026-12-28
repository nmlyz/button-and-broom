# button-and-broom

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/nmlyz/button-and-broom/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/nmlyz/button-and-broom/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

Button & Broom is a complete curling game for the browser: a full eight-end
match on a pebbled sheet seen from above, with guards, draws, takeouts,
freezes, sweeping that visibly straightens the line, the hammer, blank ends,
extra ends, and a CPU skip that reads the house and simulates its calls
before throwing. Play a match against the CPU at three strengths, share the
sheet with a second player, or practise deliveries on open ice.

- Aim with the mouse along the dotted curling line; the ring marks where the
  stone should come to rest.
- W/S or the wheel sets weight (guard, draw, takeout, peel); A/D picks the
  in-turn or out-turn handle. The stone curls late as it slows.
- Throw with Space, Enter, the THROW button, or a drag back from the hack.
- Hold Space or the mouse to sweep: brooms make the stone run farther and
  straighter, leaving a brush trail on the ice.
- Hog-line and free-guard-zone rules, shot-stone ring, end-by-end scoreboard,
  synthesised granite rumble, broom swish and clacks. No network, no assets:
  every sound and pixel is drawn in code.

## Run it

```sh
python3 -m http.server 8080 --directory game
# then open http://localhost:8080
```

Or open `game/index.html` directly in a desktop browser.

---

<sub>Entered on [make.fun](https://make.fun/bounty/best-curling-game-20261228-2125)</sub>
