# RivalUp — Twin Islands (v2 Full-Stack PWA)

A mobile-first 1v1 gamified habit competition app built for two friends (Hugo & Luis) — combining the calm **Twin Islands Minimal** living-world UI with a zero-dependency Node 24 + SQLite + Server-Sent Events + Web Push backend.

## What's Inside
* **Living Twin Islands (`Islands` tab):** Streak days plant trees (wilting on 0-pt days), Easy habits grow flowers, Medium habits grow bushes, Hard habits upgrade buildings (*Seedling Sign → Tent → Cottage → Windmill → Castle*), missed daily habits sprout weeds, and the **Duo Flame Bridge** adds +2 planks each week both players hit ≥75% base points.
* **Hold-to-Log Rings & Full 40-Pt Scoring Engine (`Growth` tab):** Press-and-hold (`650 ms`) circular rings, partial-progress numeric stepper, noon next-day grace period, Double Down (`2x` win / `-1 pt` locked miss), all 5 rotating Mystery Side-Quests (`+4 pts`), expandable transparent math breakdown, and `Manage Lineup (40/40)` with the **4-Week Season Transfer Window**.
* **Prestige Unlocks, Daily Chests & Dewdrops (`Studio` tab):** Hard merit achievements unlock rare Titles (*No-Excuses Machine*, *Double-Down Degenerate*, *Season Tyrant*, etc.), Prestige Gradients (*Gold Foil*, *Aurora Borealis*, *Obsidian Ember*, *Sakura Prism*), and Mythic Landmarks (*Rainbow Arch*, *Golden Lighthouse*, *Floating Waterfall*). Daily sweeps grant Chest Keys (with a 4% jackpot for *Star Observatory*), and **Dewdrops (`💧`)** customize unlocked roof/balloon/cliff/water variants.
* **Journey, Calendar & Message Board (`Journey` tab):** Winding weekly adventure path, Smash-style Season Rivalry bars, Monthly **Rivalry Bars** + **Solo 12-Week Heatmap** toggle, custom banter (pops up as island speech bubbles), and real **"Pics or it didn't happen"** photo proof challenges (`3/week`).

## Run Locally (Node 24+)

```bash
npm start
```

Open `http://localhost:3456`. Run the automated verification suite anytime with:

```bash
npm test
```

## Push to a Private GitHub Repo & Auto-Deploy to Fly.io

Your GitHub repo can stay **100% private** while deploying to a public `https://...fly.dev` URL for both phones.

1. Unzip `rivalup-twin-islands.zip` on your MacBook and move into the folder:
   ```bash
   cd ~/rivalup-app
   chmod +x setup-github.sh
   ./setup-github.sh
   ```
2. Follow the prompts to push to a new **private** GitHub repo, invite Luis as a collaborator, and optionally set `FLY_API_TOKEN` in GitHub Secrets.
3. From then on, **any push to `main`** by either you or Luis runs `npm test` and deploys a single Fly.io machine in Frankfurt (`fra`) automatically via `.github/workflows/deploy-fly.yml` (~$0.40/mo usage, waived to $0 under Fly.io's under-$5 personal org invoice waiver).

## Install on Both Personal Phones
* **iPhone (Safari):** Open your `https://...fly.dev` link → **Share → Add to Home Screen** → open RivalUp from your Home Screen → tap **⚙️ Settings → Enable Push**.
* **Android (Chrome):** Open the link → **Install App** → tap **⚙️ Settings → Enable Push**.
* Tap **⚙️ Settings → Copy Invite Link** and text it to Luis so his phone opens paired as Player 2, then hit **🧹 Clean Day 1** whenever you're ready to start Season 1 for real.
