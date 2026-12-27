# ⚔️ Aether Strike — Open World FPS

![Three.js](https://img.shields.io/badge/Three.js-r180-black?logo=three.js)
![Vite](https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white)
![Node](https://img.shields.io/badge/Node-%3E%3D18-339933?logo=node.js&logoColor=white)
![WebSocket](https://img.shields.io/badge/Multiplayer-WebSocket%20%2B%20PeerJS-5ce1e6)
![Platform](https://img.shields.io/badge/PC%20%2B%20Mobile-Landscape%20Fullscreen-ffb62e)
![License](https://img.shields.io/badge/License-MIT-green)

**Smooth open-world browser FPS** — no blocky voxels. Sky City above the
clouds, floating islands, village & castle, caves, desert/snow/forest
biomes, giant bosses, a monster pet that evolves, mining & crafting,
loot chests, and **same-world multiplayer** where every player plays in
one shared seeded world.

Built by **Pawan Kumar (Its2Pawan) — Vibe Coder**. All assets are
procedural/original (canvas textures, synthesized audio) — no downloads,
no hotlinked assets.

## ✨ Features

- 🌍 **Open world** — sculpted terrain, reflective lake, river, village
  (enterable houses), castle, lighthouse, windmill, farm, ruins, temple,
  pyramid, jungle temple, boss arena, caves & bunker
- ☁️ **Sky City + floating islands** — portals, jump pads, ziplines,
  grappling hook, waterfalls
- 👾 **Bot waves + bosses** — FSM AI (patrol/chase/attack/flee), giant
  boss every 5 waves with phases, Sky Warden mini-boss
- 🐾 **Monster pet** — Emberfox / Aquapup / Leafkit from spawn, commands,
  XP, evolution trial after 12–15 min exploring, special ability (Q)
- ⛏️ **Mine & craft** — wood/stone/coal/iron/gold/diamond, inventory,
  crafting, block placing, rarity loot chests, sky supply drops
- 🖐️ **First-person hands + rifle** from spawn — fingers, gloves, sleeves,
  reload/ADS/melee animation
- 🌐 **Same-world multiplayer** — host a room code, friends join the exact
  same seeded world; player/pet sync, real chat, shooting tracers.
  Dedicated WebSocket server **or** PeerJS P2P fallback (no server needed)
- 🔊 **Sound** — layered synthesized SFX, composed music (explore/combat/
  boss layers), announcer voice EN / हिन्दी / 日本語 with subtitles
- 📱 **PC + mobile** — landscape fullscreen, auto quality tiers
  (Ultra→Low by FPS/device), touch joystick + buttons, gamepad support

## 🎮 Controls

| Action | PC | Mobile |
|---|---|---|
| Move / Look | WASD / Mouse | Joystick / drag right |
| Fire / ADS | Click / Right-click | FIRE / ADS buttons |
| Sprint / Jump | Shift / Space | Joystick push / JUMP |
| Reload / Melee | R / F | RELOAD button |
| Interact / Craft | E / C | USE button |
| Pet command / Ability | P / Q | PET / ABILITY buttons |
| Grapple | G | USE near anchor |
| Chat | Enter | CHAT button |

## 🚀 Run locally

```bash
npm install
npm run dev        # frontend dev server (Vite) -> http://localhost:5173
npm run build      # production build -> dist/
npm run preview    # preview the build
npm test           # smoke tests
```

Multiplayer server (optional — without it, PeerJS P2P is used):

```bash
npm run build
npm run server     # WebSocket rooms + serves dist/ on PORT (default 8080)
# open the game with ?ws=ws://localhost:8080  (or set VITE_WS_URL at build)
```

## ☁️ Deploy

**Frontend on Vercel** (static): import the repo — `vercel.json` already
sets Vite build + `dist/` output. Set env `VITE_WS_URL=wss://your-server`
if you run the game server.

**Game server** (any Node host / VPS / Docker):

```bash
docker build -t aether-strike .
docker run -p 8080:8080 aether-strike
# health check: GET /health
```

The server also serves the built frontend, so one Docker deploy can host
the whole game + multiplayer. Put it behind HTTPS/WSS (Caddy/Nginx) for
production — browsers require `wss://` from an HTTPS page.

## 🗂️ Architecture

```
index.html          entry shell (menu/HUD markup only)
src/
  main.js           Three.js (npm) + addons, entry
  core.js           boot, helpers, seeded RNG, weapon data
  world.js          renderer, terrain, lake reflection, village/nature
  audio.js          synth SFX, ambience, composed music
  player.js         hands+rifle viewmodel, particles, game state
  bots.js           characters, bot FSM AI
  combat.js         shooting, hero preview, voice lines
  structures.js     sky city, islands, structures, NPCs, boss, quests
  pet.js            monster pet + evolution
  multiplayer.js    PeerJS same-world P2P
  ws-bridge.js      WebSocket server transport (same protocol)
  input.js          keyboard/mouse/touch/gamepad, minimap
  loop.js           main loop
  ui.css            landscape-first HUD/menu
server/index.js     WebSocket rooms relay + static hosting + /health
tests/smoke.test.js structure/protocol smoke tests
```

Game modules were split from the original single-file build and share one
game scope; `vite.config.js` concatenates them in order into a virtual
module at build time (no eval, normal bundled JS out). Migrating parts to
full ESM exports is the next refactor step.

## 📜 License

MIT — see `package.json`. Three.js is MIT (threejs.org). PeerJS is MIT.
