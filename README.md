# Card Night

A multi-game card web app. Players pick a game on the home screen, create or join a room, and bots fill any empty seats.

Games:
- **Guandan** (掼蛋, "throw eggs"): 4/6/8 players, 2 teams. The rules engine and bots in `js/games/guandan/` are copied unchanged from the GUANDAN repo (the Guandan Table site), and `js/games/guandan.js` adapts them to Card Night.
- **Gongzhu** (拱猪, Chase the Pig): 4 players
- **Literature** (Fish): 6 or 8 players, 2 teams
- **Secret Hitler**: 5–10 players, hidden roles, with chat and claim buttons (fan-made, non-commercial; original game CC BY-NC-SA 4.0)

## How it works
- It's a static site (no build step), so it works on GitHub Pages as-is.
- Supabase (the GUANDAN project) stores the rooms in `cg_rooms`, `cg_private`, `cg_hands` and `cg_actions`. Players sign in anonymously.
- **The host's device runs the game.** It handles every action and runs the bots. Each player can only read their own hand, and only the host can read the full game state. If the host closes the page, the game pauses. When they reopen the same link, the game picks up where it stopped.
- **Practice vs bots** runs completely on one device and needs no internet.

## Adding a new game
Create `js/games/<name>.js` with the same shape as `gongzhu.js`: `init`, `act`, `pending`, `bot`, `publicView`, `privateView` and `render`. Then add it to `GAMES` in `js/app.js`.
