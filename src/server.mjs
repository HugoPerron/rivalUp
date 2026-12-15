import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDatabase, uid, seedDemoData, seedFreshData } from './db.mjs';
import {
  BASIC_COLORS,
  PRESTIGE_COLORS,
  TITLES,
  ISLAND_DECOR,
  ISLAND_VARIANTS,
  BUILD_TIERS,
  DOUBLE_DOWN_WEEKLY_TOKENS,
  PROOF_CHALLENGE_WEEKLY_TOKENS,
  LUCKY_JACKPOT_CHANCE,
  formatDateLocal,
  getWeekStart,
  getWeekDates,
  addDays,
  getDateEditability,
  calculatePlayerWeeklyBudget,
  habitAppliesToPlayer,
  isCumulativeWeeklyHabit,
  getWeeklyNumericTotal,
  weeklyTargetHitInWeek,
  getDoubleDownStakes,
  isDoubleDownRevealed,
  getDoubleDownLockInfo,
  pickQuestForWeek,
  scorePlayerWeek,
  resolveWeekMatch,
  computeIslandStats,
  evaluatePlayerPrestige,
  buildHeatmapDays,
} from './scoring.mjs';
import {
  AUTO_SEASONS,
  SEASON_BY_ID,
  MONUMENTS,
  SHARED_DECOR_CATALOG,
  PERSONAL_SEASON_DECOR,
  TRANSPORTS,
  PERSONAL_ZONES,
  AVATAR_BASE_OPTIONS,
  AVATAR_ITEMS,
  AVATAR_ITEM_BY_ID,
  BASE_SHOVELS_PER_DAY,
  TEMP_ISLAND_ADVANCE_DAYS_REQUIRED,
  TEMP_ISLAND_DURATION_HOURS,
  STRETCH_WEEKLY_CAP_PER_HABIT,
  defaultAvatarLoadout,
  getAutoSeasonForWeek,
  getDaysUntilNextSeason,
  getUnlockedTransports,
  getPersonalZoneForLevel,
  computeDuoWorldState,
  computeWeeklyJourneyProgress,
  computeStretchSummary,
  isCheckinStretchHit,
  generateExcavationGrid,
  getRelicQuadrantHint,
} from './game_world.mjs';
import { sendWebPush } from './push.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(ROOT_DIR, 'data');
const UPLOADS_DIR = process.env.UPLOADS_DIR ? path.resolve(process.env.UPLOADS_DIR) : path.join(ROOT_DIR, 'uploads');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const PORT = Number(process.env.PORT || 3456);
const HOST = process.env.HOST || '0.0.0.0';
const DB_PATH = path.join(DATA_DIR, 'rivalup.db');

const db = openDatabase(DB_PATH);
const sseClients = new Set();

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
};

function sendJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function readJsonBody(req, maxBytes = 8 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (!chunks.length) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

function savePhotoDataUrl(dataUrl) {
  if (!dataUrl || typeof dataUrl !== 'string') return '';
  const m = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/);
  if (!m) return '';
  const ext = m[1] === 'jpeg' ? 'jpg' : m[1];
  const buf = Buffer.from(m[2], 'base64');
  if (buf.length > 6 * 1024 * 1024) throw new Error('Image too large (max 6 MB)');
  const fileName = `${uid('proof')}.${ext}`;
  fs.writeFileSync(path.join(UPLOADS_DIR, fileName), buf);
  return `/uploads/${fileName}`;
}

function safeJsonParse(str, fallback) {
  try {
    return JSON.parse(str);
  } catch {
    return fallback;
  }
}

function getActiveBlessing(dw, now = new Date()) {
  const b = safeJsonParse(dw.active_blessing_json, null);
  if (!b || !b.expiresAt) return null;
  if (new Date(b.expiresAt).getTime() <= now.getTime()) return null;
  return b;
}

function grantAvatarUnlock(playerId, itemId) {
  if (!itemId || !AVATAR_ITEM_BY_ID[itemId]) return;
  const row = db.prepare('SELECT avatar_unlocks_json FROM players WHERE id = ?').get(playerId);
  if (!row) return;
  const arr = safeJsonParse(row.avatar_unlocks_json, []);
  if (!arr.includes(itemId)) {
    arr.push(itemId);
    db.prepare('UPDATE players SET avatar_unlocks_json = ? WHERE id = ?').run(JSON.stringify(arr), playerId);
  }
}

function getMatchConfig() {
  let cfg = db.prepare('SELECT * FROM match_config WHERE id = 1').get();
  if (!cfg) {
    seedDemoData(db);
    cfg = db.prepare('SELECT * FROM match_config WHERE id = 1').get();
  }
  return cfg;
}

function getDuoWorld() {
  let dw = db.prepare('SELECT * FROM duo_world WHERE id = 1').get();
  if (!dw) {
    db.prepare('INSERT OR IGNORE INTO duo_world (id) VALUES (1)').run();
    dw = db.prepare('SELECT * FROM duo_world WHERE id = 1').get();
  }
  return dw || {
    id: 1,
    pause_active: 0,
    pause_requested_by: '',
    paused_dates_json: '[]',
    bonus_duo_coins: 0,
    spent_duo_coins: 0,
    bonus_materials: 0,
    spent_materials: 0,
    rare_materials: 0,
    spent_rare_materials: 0,
    spent_keystones: 0,
    active_monument_id: 'm_lighthouse',
    completed_monuments_json: '[]',
    monument_progress_json: '{}',
    shared_owned_decor_json: '["sd_campfire"]',
    shared_placed_decor_json: '[]',
    active_blessing_json: '',
    weekly_duel_winner_id: '',
    weekly_duel_week: '',
    manual_crack_offset: 0,
  };
}

function ensureCurrentWeekRow(now = new Date()) {
  const cfg = getMatchConfig();
  const todayStr = formatDateLocal(now);
  const currentWeek = getWeekStart(todayStr);

  // Record today in paused_dates if Mutual Pause Pact is active
  const dw = getDuoWorld();
  if (dw && dw.pause_active) {
    const paused = safeJsonParse(dw.paused_dates_json, []);
    if (!paused.includes(todayStr)) {
      paused.push(todayStr);
      db.prepare('UPDATE duo_world SET paused_dates_json = ? WHERE id = 1').run(JSON.stringify(paused));
    }
  }

  const row = db.prepare('SELECT * FROM weeks WHERE week_start = ?').get(currentWeek);
  if (!row) {
    const last = db.prepare('SELECT * FROM weeks ORDER BY week_start DESC LIMIT 1').get();
    let seasonNum = cfg.season_num || 1;
    let weekInSeason = last ? last.week_in_season + 1 : 1;
    if (weekInSeason > 4) {
      seasonNum += 1;
      weekInSeason = 1;
      db.prepare('UPDATE match_config SET season_num = ?, season_start_week = ?, transfer_window_open = 1 WHERE id = 1').run(seasonNum, currentWeek);
    }
    db.prepare(`
      INSERT INTO weeks (week_start, season_num, week_in_season, wager, wager_paid, quest_id)
      VALUES (?, ?, ?, 'Loser buys coffee ☕', 0, ?)
    `).run(currentWeek, seasonNum, weekInSeason, pickQuestForWeek(currentWeek).id);
  }
}

function ensureTemporaryIslandSession(now, currentWeek, autoSeason, duoSim, completedMonuments, activeBlessing) {
  const todayStr = formatDateLocal(now);
  let session = db.prepare('SELECT * FROM temp_island_sessions WHERE week_start = ?').get(currentWeek);
  const hasLighthouse = completedMonuments.includes('m_lighthouse');
  const hasBoatyard = completedMonuments.includes('m_boatyard');
  const dailyShovelGrant = BASE_SHOVELS_PER_DAY + (hasBoatyard ? 1 : 0);

  if (!session && hasLighthouse && duoSim.weeklyAdvanceCount >= TEMP_ISLAND_ADVANCE_DAYS_REQUIRED) {
    const grid = generateExcavationGrid(`session-${currentWeek}-${autoSeason.id}`);
    const nowIso = now.toISOString();
    const expiresAt = new Date(now.getTime() + TEMP_ISLAND_DURATION_HOURS * 3600000).toISOString();
    const extraBlessingShovels = activeBlessing?.id === 'bl_hearty_stores' ? 2 : 0;
    const startShovels = dailyShovelGrant + extraBlessingShovels;
    const id = uid('ti');
    db.prepare(`
      INSERT INTO temp_island_sessions (
        id, week_start, season_id, docked_at, expires_at, grid_json,
        shovels_p1, shovels_p2, shovels_last_grant_date, bought_shop_ids_json,
        minigame_p1_score, minigame_p2_score, minigame_settled, blessing_claimed
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, '[]', NULL, NULL, 0, 0)
    `).run(id, currentWeek, autoSeason.id, nowIso, expiresAt, JSON.stringify(grid), startShovels, startShovels, todayStr);
    session = db.prepare('SELECT * FROM temp_island_sessions WHERE id = ?').get(id);
  } else if (session && new Date(session.expires_at).getTime() > now.getTime() && session.shovels_last_grant_date !== todayStr) {
    // Grant new daily shovels while docked
    db.prepare(`
      UPDATE temp_island_sessions
      SET shovels_p1 = shovels_p1 + ?, shovels_p2 = shovels_p2 + ?, shovels_last_grant_date = ?
      WHERE id = ?
    `).run(dailyShovelGrant, dailyShovelGrant, todayStr, session.id);
    session = db.prepare('SELECT * FROM temp_island_sessions WHERE id = ?').get(session.id);
  }

  return session;
}

function ensurePlayersExist() {
  const defaults = [
    ['p1', 'Hugo', 'c_blue', '#3B82F6'],
    ['p2', 'Luis', 'c_orange', '#F97316'],
  ];
  for (const [pid, name, colId, hex] of defaults) {
    const existing = db.prepare('SELECT id FROM players WHERE id = ?').get(pid);
    if (!existing) {
      db.prepare(`
        INSERT OR IGNORE INTO players (id, name, color_id, color, avatar_loadout_json)
        VALUES (?, ?, ?, ?, ?)
      `).run(pid, name, colId, hex, JSON.stringify(defaultAvatarLoadout(pid)));
    }
  }
}

function maskDoubleDownForViewer(dd, viewerId, now) {
  if (!dd) return null;
  const revealed = isDoubleDownRevealed(dd.week_start, now);
  if (!viewerId || dd.player_id === viewerId || revealed) {
    return { ...dd, hidden: false, revealed };
  }
  return {
    id: dd.id,
    player_id: dd.player_id,
    week_start: dd.week_start,
    date_str: dd.date_str,
    created_at: dd.created_at,
    habit_id: null,
    habitTitle: null,
    habitEmoji: null,
    difficulty: null,
    winBonus: null,
    lossPenalty: null,
    status: 'pending',
    delta: 0,
    daysCompleted: 0,
    daysRequired: 7,
    days: [],
    hidden: true,
    revealed: false,
  };
}

function buildState(now = new Date(), viewerId = null) {
  ensureCurrentWeekRow(now);
  ensurePlayersExist();
  const cfg = getMatchConfig();
  const dw = getDuoWorld();
  const rawPlayers = db.prepare(`SELECT * FROM players WHERE id IN ('p1', 'p2') ORDER BY id ASC`).all();
  const habits = db.prepare('SELECT * FROM habits WHERE active = 1 ORDER BY owner_id DESC, difficulty DESC, created_at ASC').all();
  const checkins = db.prepare('SELECT * FROM checkins ORDER BY date_str ASC, logged_at ASC').all();
  const doubleDowns = db.prepare('SELECT * FROM double_downs ORDER BY week_start ASC, created_at ASC').all();
  const weeks = db.prepare('SELECT * FROM weeks ORDER BY week_start ASC').all();
  const milestones = db.prepare('SELECT * FROM milestones ORDER BY target_weeks ASC').all();

  const todayStr = formatDateLocal(now);
  const yesterdayStr = addDays(todayStr, -1);
  const currentWeek = getWeekStart(todayStr);
  const nextWeek = addDays(currentWeek, 7);
  const weekDates = getWeekDates(currentWeek);
  const weeksMap = new Map(weeks.map((w) => [w.week_start, w]));
  const currentWeekMeta = weeksMap.get(currentWeek) || weeks[weeks.length - 1];

  // Auto-announce revealed weekly Double Down bets once Monday 12:00 PM lock passes
  if (isDoubleDownRevealed(currentWeek, now)) {
    const currentDDs = doubleDowns.filter((d) => d.week_start === currentWeek);
    if (currentDDs.length > 0) {
      const revealEventId = `f_dd_reveal_${currentWeek}`;
      const existingReveal = db.prepare('SELECT id FROM feed_events WHERE id = ?').get(revealEventId);
      if (!existingReveal) {
        const pNameById = new Map(rawPlayers.map((p) => [p.id, p.name]));
        const hById = new Map(habits.map((h) => [h.id, h]));
        const parts = currentDDs
          .map((d) => {
            const h = hById.get(d.habit_id);
            if (!h) return null;
            const st = getDoubleDownStakes(h.difficulty);
            return `${pNameById.get(d.player_id) || d.player_id}: ${h.emoji || '⚡'} ${h.title} (+${st.winBonus} / ${st.lossPenalty})`;
          })
          .filter(Boolean);
        if (parts.length > 0) {
          db.prepare(`
            INSERT OR IGNORE INTO feed_events (id, type, actor_id, target_id, habit_id, checkin_id, text, photo_url, resolved, created_at)
            VALUES (?, 'system', ?, '', '', '', ?, '', 0, ?)
          `).run(revealEventId, currentDDs[0].player_id, `⚡ Double Down Reveal! ${parts.join(' · ')}`, now.toISOString());
        }
      }
    }
  }

  const feed = db.prepare('SELECT * FROM feed_events ORDER BY created_at DESC LIMIT 80').all();

  const weeklyAutoSeason = getAutoSeasonForWeek(currentWeek);
  const manualSeason = cfg.season_theme && cfg.season_theme !== 'auto' ? SEASON_BY_ID[cfg.season_theme] : null;
  const autoSeason = manualSeason
    ? {
        ...manualSeason,
        nextSeasonId: weeklyAutoSeason.nextSeasonId,
        nextSeasonLabel: weeklyAutoSeason.nextSeasonLabel,
        nextSeasonEmoji: weeklyAutoSeason.nextSeasonEmoji,
      }
    : weeklyAutoSeason;
  const seasonMode = manualSeason ? 'manual' : 'auto';
  const daysUntilNextSeason = getDaysUntilNextSeason(todayStr);

  // Strict Duo World & Bridge State (parsed first so pausedDates apply to Double Down scoring too!)
  const pausedDates = new Set(safeJsonParse(dw.paused_dates_json, []));
  const completedMonuments = safeJsonParse(dw.completed_monuments_json, []);
  const monumentProgress = safeJsonParse(dw.monument_progress_json, {});
  const sharedOwnedDecor = safeJsonParse(dw.shared_owned_decor_json, ['sd_campfire']);
  const sharedPlacedDecor = safeJsonParse(dw.shared_placed_decor_json, []);
  const activeBlessing = getActiveBlessing(dw, now);

  const weeklyHistory = weeks.map((w) => {
    const p1 = scorePlayerWeek({
      playerId: 'p1',
      weekStart: w.week_start,
      habits,
      checkins,
      doubleDowns,
      questId: w.quest_id,
      weeklyBaseBudget: cfg.weekly_base_budget,
      pausedDates,
      now,
    });
    const p2 = scorePlayerWeek({
      playerId: 'p2',
      weekStart: w.week_start,
      habits,
      checkins,
      doubleDowns,
      questId: w.quest_id,
      weeklyBaseBudget: cfg.weekly_base_budget,
      pausedDates,
      now,
    });
    const match = resolveWeekMatch(p1, p2);
    return {
      weekStart: w.week_start,
      seasonNum: w.season_num,
      weekInSeason: w.week_in_season,
      wager: w.wager,
      wagerPaid: Boolean(w.wager_paid),
      questId: w.quest_id,
      isCurrent: w.week_start === currentWeek,
      p1,
      p2,
      match,
    };
  });

  const startDate = weeks[0]?.week_start || cfg.season_start_week || currentWeek;
  const duoSim = computeDuoWorldState({
    habits,
    checkins,
    startDate,
    todayStr,
    currentWeek,
    pausedDates,
    manualCrackOffset: dw.manual_crack_offset || 0,
    completedMonumentIds: completedMonuments,
    activeBlessing,
  });

  const duoBank = {
    duoCoins: Math.max(0, duoSim.earnedCoins + (dw.bonus_duo_coins || 0) - (dw.spent_duo_coins || 0)),
    materials: Math.max(0, duoSim.earnedMaterials + (dw.bonus_materials || 0) - (dw.spent_materials || 0)),
    rareMaterials: Math.max(0, (dw.rare_materials || 0) - (dw.spent_rare_materials || 0)),
    keystones: Math.max(0, duoSim.keystonesEarned - (dw.spent_keystones || 0)),
  };

  // Seasonal Temporary Island (72h expedition)
  const rawTempSession = ensureTemporaryIslandSession(now, currentWeek, autoSeason, duoSim, completedMonuments, activeBlessing);
  let tempIsland = null;
  if (rawTempSession) {
    const msLeft = new Date(rawTempSession.expires_at).getTime() - now.getTime();
    const isActive = msLeft > 0;
    const grid = safeJsonParse(rawTempSession.grid_json, []);
    const dugCount = grid.filter((t) => t.dug).length;
    const seasonObj = SEASON_BY_ID[rawTempSession.season_id] || autoSeason;
    const boughtIds = safeJsonParse(rawTempSession.bought_shop_ids_json, []);
    const hasObservatory = completedMonuments.includes('m_observatory');

    const shopOffers = [
      ...seasonObj.tempIsland.shopItemIds.map((id) => {
        if (AVATAR_ITEM_BY_ID[id]) {
          const item = AVATAR_ITEM_BY_ID[id];
          return { id, kind: 'avatar', name: item.name, emoji: item.emoji, cost: item.cost || 80, bought: boughtIds.includes(id), slot: item.slot };
        }
        const sd = SHARED_DECOR_CATALOG.find((x) => x.id === id);
        if (sd) return { id, kind: 'shared_decor', name: sd.name, emoji: sd.emoji, cost: sd.cost, bought: boughtIds.includes(id), desc: sd.desc };
        const pd = PERSONAL_SEASON_DECOR.find((x) => x.id === id);
        if (pd) return { id, kind: 'personal_decor', name: pd.name, emoji: pd.emoji, cost: pd.cost, bought: boughtIds.includes(id) };
        return null;
      }).filter(Boolean),
      { id: 'pack_rare_mats', kind: 'rare_pack', name: 'Rare Material Crate (+3)', emoji: '🪨', cost: 40, bought: boughtIds.includes('pack_rare_mats') },
    ];

    tempIsland = {
      id: rawTempSession.id,
      weekStart: rawTempSession.week_start,
      seasonId: seasonObj.id,
      meta: seasonObj.tempIsland,
      isActive,
      hoursLeft: Math.max(0, Math.ceil(msLeft / 3600000)),
      expiresAt: rawTempSession.expires_at,
      canBoard: isActive && duoSim.sharedAccessible,
      grid: grid.map((t) => ({
        idx: t.idx,
        r: t.r,
        c: t.c,
        dug: t.dug,
        dugBy: t.dugBy,
        loot: t.dug ? t.loot : null,
        glimmer: t.dug ? t.glimmer : null,
      })),
      dugCount,
      totalTiles: grid.length,
      relicHint: hasObservatory ? getRelicQuadrantHint(grid) : null,
      shovels: { p1: rawTempSession.shovels_p1, p2: rawTempSession.shovels_p2 },
      shopOffers,
      miniGame: {
        ...seasonObj.tempIsland.miniGame,
        p1Score: rawTempSession.minigame_p1_score,
        p2Score: rawTempSession.minigame_p2_score,
        settled: Boolean(rawTempSession.minigame_settled),
        winnerId: rawTempSession.minigame_settled
          ? (rawTempSession.minigame_p1_score > rawTempSession.minigame_p2_score ? 'p1'
            : rawTempSession.minigame_p2_score > rawTempSession.minigame_p1_score ? 'p2' : 'draw')
          : null,
      },
      blessingClaimed: Boolean(rawTempSession.blessing_claimed),
    };
  }

  // Legacy weekly duo flame count preserved for prestige checks & milestones
  let duoBestWeeks = 0;
  let duoRunWeeks = 0;
  for (const w of weeklyHistory) {
    if (w.weekStart >= currentWeek) continue;
    if (w.match.duoFlameEarned) {
      duoRunWeeks += 1;
      duoBestWeeks = Math.max(duoBestWeeks, duoRunWeeks);
    } else {
      duoRunWeeks = 0;
    }
  }
  const duoBestCombined = Math.max(duoBestWeeks, Math.floor(duoSim.bestStreakDays / 7));

  const currentHistoryEntry = weeklyHistory.find((w) => w.weekStart === currentWeek) || weeklyHistory[weeklyHistory.length - 1];
  const scores = { p1: currentHistoryEntry.p1, p2: currentHistoryEntry.p2 };

  const budgets = {
    cap: cfg.weekly_base_budget,
    p1: calculatePlayerWeeklyBudget(habits, 'p1'),
    p2: calculatePlayerWeeklyBudget(habits, 'p2'),
    p1IncludingPending: calculatePlayerWeeklyBudget(habits, 'p1', { includePending: true }),
    p2IncludingPending: calculatePlayerWeeklyBudget(habits, 'p2', { includePending: true }),
  };

  const proofTokensUsed = { p1: 0, p2: 0 };
  for (const f of feed) {
    if (f.type === 'proof_request' && String(f.created_at || '').slice(0, 10) >= currentWeek) {
      if (f.actor_id === 'p1') proofTokensUsed.p1 += 1;
      if (f.actor_id === 'p2') proofTokensUsed.p2 += 1;
    }
  }

  const players = rawPlayers.map((rp) => {
    const chestUnlocks = safeJsonParse(rp.chest_unlocks_json, []);
    const placedDecor = safeJsonParse(rp.placed_decor_json, []);
    const ownedVariants = safeJsonParse(rp.owned_variants_json, ['roof_default', 'bal_default', 'rock_default', 'wat_default']);
    const equippedVariants = safeJsonParse(rp.equipped_variants_json, {
      roof: 'roof_default',
      balloon: 'bal_default',
      rock: 'rock_default',
      water: 'wat_default',
    });

    const prestige = evaluatePlayerPrestige({
      playerId: rp.id,
      weeklyHistory,
      currentWeekStart: currentWeek,
      habits,
      checkins,
      feedEvents: feed,
      duoBestStreak: duoBestCombined,
      chestUnlocks,
    });

    const island = computeIslandStats({
      playerId: rp.id,
      currentWeek,
      seasonStartWeek: cfg.season_start_week,
      habits,
      checkins,
      todayStr,
      yesterdayStr,
    });

    const stretch = computeStretchSummary({ playerId: rp.id, habits, checkins, currentWeek });
    const journey = computeWeeklyJourneyProgress({ playerId: rp.id, weekStart: currentWeek, habits, checkins, activeBlessing });
    const transports = getUnlockedTransports(rp.completed_treks || 0);
    const personalZones = getPersonalZoneForLevel(prestige.metrics.level);

    // Derive Avatar Loadout + Earned Unlocks (very basic starter, 6 extra slots start null)
    const defAv = defaultAvatarLoadout(rp.id);
    const parsedAv = safeJsonParse(rp.avatar_loadout_json, null);
    const rawAvatar = parsedAv && typeof parsedAv === 'object'
      ? { ...defAv, ...parsedAv, base: { ...defAv.base, ...(parsedAv.base || {}) } }
      : defAv;
    const storedAvatarUnlocks = new Set(safeJsonParse(rp.avatar_unlocks_json, []));
    if ((rp.completed_treks || 0) >= 1) storedAvatarUnlocks.add('av_head_cap');
    if (stretch.totalStretchStars >= 3) storedAvatarUnlocks.add('av_flair_stretch_star');
    for (const mId of completedMonuments) {
      const m = MONUMENTS.find((x) => x.id === mId);
      if (m?.duoAvatarUnlockId) storedAvatarUnlocks.add(m.duoAvatarUnlockId);
    }
    if (dw.weekly_duel_week === currentWeek && dw.weekly_duel_winner_id === rp.id) {
      storedAvatarUnlocks.add('av_flair_duel_crown');
    }

    const avatarUnlockedIds = [...storedAvatarUnlocks];
    const colorObj = prestige.colors.find((c) => c.id === rp.color_id && c.unlocked) || prestige.colors[0];
    const titleObj = prestige.titles.find((t) => t.id === rp.title_id && t.unlocked) || prestige.titles[0];

    return {
      id: rp.id,
      name: rp.name,
      colorId: colorObj.id,
      color: colorObj.hex,
      colorGradient: colorObj.gradient,
      colorName: colorObj.name,
      titleId: titleObj.id,
      titleName: titleObj.name,
      titleRarity: titleObj.rarity,
      dewdrops: rp.dewdrops || 0,
      chestKeys: rp.chest_keys || 0,
      lastChestKeyDate: rp.last_chest_key_date || '',
      lastWeeklyChestWeek: rp.last_weekly_chest_week || '',
      placedDecor: placedDecor.filter((id) => prestige.decor.some((d) => d.id === id && d.unlocked)),
      personalSeasonDecor: safeJsonParse(rp.personal_season_decor_json, []),
      ownedVariants,
      equippedVariants,
      approvedSeason: Boolean(rp.approved_season),
      island: { ...island, zones: personalZones },
      prestige,
      stretch,
      journey: {
        ...journey,
        completedTreks: rp.completed_treks || 0,
        summitClaimedThisWeek: rp.summit_claimed_week === currentWeek,
        transports,
      },
      avatar: {
        loadout: rawAvatar,
        unlockedIds: avatarUnlockedIds,
        hasWeeklyDuelCrown: dw.weekly_duel_week === currentWeek && dw.weekly_duel_winner_id === rp.id,
      },
    };
  });

  // 84-day rolling heatmap
  const heatmapEnd = addDays(currentWeek, 6);
  const heatmapStart = addDays(heatmapEnd, -83);
  const heatmap = buildHeatmapDays({
    startDate: heatmapStart,
    endDate: heatmapEnd,
    habits,
    checkins,
    doubleDowns,
    weeksMap,
    weeklyBaseBudget: cfg.weekly_base_budget,
    pausedDates,
    now,
  });

  const subCounts = {
    p1: db.prepare('SELECT COUNT(*) as c FROM push_subscriptions WHERE player_id = ?').get('p1').c,
    p2: db.prepare('SELECT COUNT(*) as c FROM push_subscriptions WHERE player_id = ?').get('p2').c,
  };

  // Enrich Monuments with current paid progress & stage
  const monumentsView = MONUMENTS.map((m) => {
    const completed = completedMonuments.includes(m.id);
    const prog = monumentProgress[m.id] || { materialsPaid: 0, keystonesPaid: 0, rareMaterialsPaid: 0, stageCompleted: 0 };
    const totalNeed = m.materials + m.keystones * 30 + m.rareMaterials * 10;
    const totalPaid = Math.min(m.materials, prog.materialsPaid)
      + Math.min(m.keystones, prog.keystonesPaid) * 30
      + Math.min(m.rareMaterials, prog.rareMaterialsPaid) * 10;
    const pct = completed ? 100 : Math.min(99, Math.round((totalPaid / Math.max(1, totalNeed)) * 100));
    const stageCompleted = completed ? 3 : pct >= 66 ? 2 : pct >= 33 ? 1 : 0;
    return {
      ...m,
      completed,
      isActive: dw.active_monument_id === m.id && !completed,
      materialsPaid: completed ? m.materials : Math.min(m.materials, prog.materialsPaid),
      keystonesPaid: completed ? m.keystones : Math.min(m.keystones, prog.keystonesPaid),
      rareMaterialsPaid: completed ? m.rareMaterials : Math.min(m.rareMaterials, prog.rareMaterialsPaid),
      pct,
      stageCompleted,
    };
  });

  // Apply blind-reveal masking for rival's unrevealed Double Down bets
  const maskScoreDD = (sc) => {
    if (!sc || !sc.doubleDown) return sc;
    const masked = maskDoubleDownForViewer(sc.doubleDown, viewerId, now);
    return {
      ...sc,
      doubleDown: masked,
      doubleDownStatuses: masked ? [masked] : [],
    };
  };
  const maskedDoubleDowns = doubleDowns.map((dd) => maskDoubleDownForViewer(dd, viewerId, now));
  const maskedWeeklyHistory = weeklyHistory.map((w) => ({
    ...w,
    p1: maskScoreDD(w.p1),
    p2: maskScoreDD(w.p2),
  }));
  const maskedScores = {
    p1: maskScoreDD(scores.p1),
    p2: maskScoreDD(scores.p2),
  };

  return {
    config: {
      inviteCode: cfg.invite_code,
      seasonNum: cfg.season_num || 1,
      seasonStartWeek: cfg.season_start_week || currentWeek,
      weeklyBaseBudget: cfg.weekly_base_budget || 40,
      transferWindowOpen: Boolean(cfg.transfer_window_open),
      seasonTheme: manualSeason ? manualSeason.id : 'auto',
      vapidPublicKey: cfg.vapid_public_key || '',
    },
    autoSeason: {
      ...autoSeason,
      mode: seasonMode,
      daysUntilNext: daysUntilNextSeason,
    },
    world: {
      bridge: duoSim,
      bank: duoBank,
      pause: {
        isPaused: Boolean(dw.pause_active),
        requestedBy: dw.pause_requested_by || '',
      },
      sharedIsland: {
        stage: completedMonuments.length,
        activeMonumentId: dw.active_monument_id,
        monuments: monumentsView,
        ownedDecor: sharedOwnedDecor,
        placedDecor: sharedPlacedDecor,
      },
      tempIsland,
      activeBlessing,
      weeklyDuelWinnerId: dw.weekly_duel_week === currentWeek ? dw.weekly_duel_winner_id : '',
    },
    todayStr,
    yesterdayStr,
    currentWeek,
    nextWeek,
    weekDates,
    editability: {
      today: getDateEditability(todayStr, now),
      yesterday: getDateEditability(yesterdayStr, now),
    },
    doubleDownInfo: {
      currentWeek,
      nextWeek,
      currentWeekLock: getDoubleDownLockInfo(currentWeek, now),
      nextWeekLock: getDoubleDownLockInfo(nextWeek, now),
      currentWeekRevealed: isDoubleDownRevealed(currentWeek, now),
      nextWeekRevealed: isDoubleDownRevealed(nextWeek, now),
    },
    players,
    habits,
    checkins,
    doubleDowns: maskedDoubleDowns,
    budgets,
    scores: maskedScores,
    currentWeekMeta: {
      week_start: currentWeekMeta?.week_start || currentWeek,
      season_num: currentWeekMeta?.season_num || cfg.season_num || 1,
      week_in_season: currentWeekMeta?.week_in_season || 1,
      wager: currentWeekMeta?.wager || '',
      wager_paid: Boolean(currentWeekMeta?.wager_paid),
      quest_id: currentWeekMeta?.quest_id || pickQuestForWeek(currentWeek).id,
    },
    weeklyHistory: maskedWeeklyHistory,
    duoFlame: {
      currentStreak: duoSim.streakDays,
      bestStreak: duoSim.bestStreakDays,
      milestones: milestones.map((m) => ({ ...m, claimed: Boolean(m.claimed), unlocked: duoBestCombined >= m.target_weeks })),
    },
    heatmap,
    heatmapRange: { start: heatmapStart, end: heatmapEnd },
    feed: feed.map((f) => ({ ...f, resolved: Boolean(f.resolved) })),
    proofTokensRemaining: {
      p1: Math.max(0, PROOF_CHALLENGE_WEEKLY_TOKENS - proofTokensUsed.p1),
      p2: Math.max(0, PROOF_CHALLENGE_WEEKLY_TOKENS - proofTokensUsed.p2),
    },
    pushSubscribers: subCounts,
    catalog: {
      seasons: AUTO_SEASONS,
      monuments: MONUMENTS,
      sharedDecor: SHARED_DECOR_CATALOG,
      personalSeasonDecor: PERSONAL_SEASON_DECOR,
      transports: TRANSPORTS,
      personalZones: PERSONAL_ZONES,
      avatarBaseOptions: AVATAR_BASE_OPTIONS,
      avatarItems: AVATAR_ITEMS,
      variants: ISLAND_VARIANTS,
      buildTiers: BUILD_TIERS,
      basicColors: BASIC_COLORS,
      prestigeColors: PRESTIGE_COLORS.map(({ check, progress, ...rest }) => rest),
      titles: TITLES.map(({ check, progress, ...rest }) => rest),
      decor: ISLAND_DECOR.map(({ check, progress, ...rest }) => rest),
    },
  };
}

function broadcastUpdate(reason = 'update') {
  const payload = `event: update\ndata: ${JSON.stringify({ reason, ts: Date.now() })}\n\n`;
  for (const res of sseClients) {
    try {
      res.write(payload);
    } catch {
      sseClients.delete(res);
    }
  }
}

async function notifyPlayerPush(playerId, title, body, tag = 'rivalup') {
  const cfg = db.prepare('SELECT vapid_public_key, vapid_private_key_pem FROM match_config WHERE id = 1').get();
  const subs = db.prepare('SELECT * FROM push_subscriptions WHERE player_id = ?').all(playerId);
  const vapid = { publicKey: cfg.vapid_public_key, privateKeyPem: cfg.vapid_private_key_pem };
  let sent = 0;
  for (const s of subs) {
    try {
      const r = await sendWebPush(s, { title, body, tag }, vapid);
      if (r.ok) sent += 1;
      else if (r.status === 404 || r.status === 410) {
        db.prepare('DELETE FROM push_subscriptions WHERE id = ?').run(s.id);
      }
    } catch {
      // Ignore transient network errors
    }
  }
  return sent;
}

function otherPlayer(pid) {
  return pid === 'p1' ? 'p2' : 'p1';
}

function activateSeasonalBlessing(seasonObj, now = new Date()) {
  const bl = seasonObj.tempIsland.blessing;
  const expiresAt = new Date(now.getTime() + bl.days * 86400000).toISOString();
  db.prepare('UPDATE duo_world SET active_blessing_json = ? WHERE id = 1').run(
    JSON.stringify({ ...bl, seasonId: seasonObj.id, expiresAt })
  );
  // Frost Ward immediately reduces a crack if one exists!
  if (bl.id === 'bl_frost_ward') {
    db.prepare('UPDATE duo_world SET manual_crack_offset = manual_crack_offset - 1 WHERE id = 1').run();
  }
}

const server = http.createServer(async (req, res) => {
  try {
    const urlObj = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    const pathname = urlObj.pathname;

    if (req.method === 'GET' && pathname === '/healthz') {
      return sendJson(res, 200, { ok: true, app: 'rivalup-twin-islands', version: '3.0.0' });
    }

    if (req.method === 'GET' && pathname === '/api/events') {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      });
      res.write(`event: connected\ndata: ${JSON.stringify({ ok: true })}\n\n`);
      sseClients.add(res);
      req.on('close', () => sseClients.delete(res));
      return;
    }

    if (req.method === 'GET' && pathname === '/api/state') {
      const viewer = urlObj.searchParams.get('viewer');
      const viewerId = ['p1', 'p2'].includes(viewer) ? viewer : null;
      return sendJson(res, 200, buildState(new Date(), viewerId));
    }

    // ---------- Check-in (with Countable Stretch Goals, Cumulative Weekly & Daily/Weekly Chests) ----------
    if (req.method === 'POST' && pathname === '/api/checkin') {
      const body = await readJsonBody(req);
      const { habitId, playerId, dateStr, status = 'completed', numericValue = 1, note = '', photoDataUrl = '' } = body;
      if (!habitId || !['p1', 'p2'].includes(playerId) || !dateStr) {
        return sendJson(res, 400, { error: 'Missing habitId, playerId, or dateStr' });
      }
      const edit = getDateEditability(dateStr);
      if (!edit.editable) {
        return sendJson(res, 403, { error: `Date locked: ${edit.label}` });
      }
      const habit = db.prepare('SELECT * FROM habits WHERE id = ? AND active = 1').get(habitId);
      if (!habit || !habitAppliesToPlayer(habit, playerId)) {
        return sendJson(res, 404, { error: 'Habit not found for player' });
      }

      const now = new Date();
      const nowIso = now.toISOString();
      const beforeState = buildState(now, playerId);
      const beforePts = beforeState.scores[playerId].totalPoints;
      const photoUrl = savePhotoDataUrl(photoDataUrl);
      const existing = db.prepare('SELECT * FROM checkins WHERE habit_id = ? AND player_id = ? AND date_str = ?').get(habitId, playerId, dateStr);
      const isCumWeekly = isCumulativeWeeklyHabit(habit);
      const checkinWeek = getWeekStart(dateStr);

      let wasStretchBefore = existing ? isCheckinStretchHit(habit, existing) : false;
      let prevCumTotal = 0;
      if (isCumWeekly) {
        const allPrevCheckins = db.prepare('SELECT * FROM checkins WHERE habit_id = ? AND player_id = ?').all(habitId, playerId);
        prevCumTotal = getWeeklyNumericTotal(habitId, playerId, checkinWeek, allPrevCheckins);
        const stretchVal = Number(habit.stretch_value || 0);
        wasStretchBefore = stretchVal > Number(habit.target_value || 0) && prevCumTotal >= stretchVal;
      }

      let effectiveStatus = status;
      const cleanNumeric = Math.max(0, Number(numericValue || 0));
      if (isCumWeekly && status !== 'uncheck') {
        if (cleanNumeric <= 0) {
          effectiveStatus = 'uncheck';
        } else {
          const prevDayVal = existing && (existing.status === 'progress' || existing.status === 'completed')
            ? Math.max(0, Number(existing.numeric_value || 0))
            : 0;
          const projectedTotal = prevCumTotal - prevDayVal + cleanNumeric;
          effectiveStatus = projectedTotal >= Number(habit.target_value || 1) ? 'completed' : 'progress';
        }
      }

      let checkinId = existing?.id || uid('chk');
      if (effectiveStatus === 'uncheck') {
        if (existing) db.prepare('DELETE FROM checkins WHERE id = ?').run(existing.id);
      } else if (existing) {
        db.prepare(`
          UPDATE checkins
          SET status = ?, numeric_value = ?, note = ?, photo_url = CASE WHEN ? != '' THEN ? ELSE photo_url END, logged_at = ?
          WHERE id = ?
        `).run(effectiveStatus, cleanNumeric, note || existing.note, photoUrl, photoUrl, nowIso, existing.id);
      } else {
        db.prepare(`
          INSERT INTO checkins (id, habit_id, player_id, date_str, status, numeric_value, note, photo_url, logged_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(checkinId, habitId, playerId, dateStr, effectiveStatus, cleanNumeric, note || '', photoUrl, nowIso);
      }

      let isStretchNow = false;
      if (isCumWeekly) {
        const allNowCheckins = db.prepare('SELECT * FROM checkins WHERE habit_id = ? AND player_id = ?').all(habitId, playerId);
        const newCumTotal = getWeeklyNumericTotal(habitId, playerId, checkinWeek, allNowCheckins);
        const stretchVal = Number(habit.stretch_value || 0);
        isStretchNow = stretchVal > Number(habit.target_value || 0) && newCumTotal >= stretchVal;
      } else {
        const nowCheckin = effectiveStatus === 'uncheck' ? null : { status: effectiveStatus, numeric_value: cleanNumeric };
        isStretchNow = isCheckinStretchHit(habit, nowCheckin);
      }
      const stretchNewlyHit = !wasStretchBefore && isStretchNow;

      let afterState = buildState(now, playerId);
      const afterPts = afterState.scores[playerId].totalPoints;
      const gain = Math.max(0, afterPts - beforePts);
      let keyEarned = false;
      let weeklyKeyEarned = false;
      let duoStretchBonus = false;
      let needsRebuild = false;

      if ((effectiveStatus === 'completed' || (effectiveStatus === 'progress' && gain > 0)) && (gain > 0 || stretchNewlyHit)) {
        const blessing = afterState.world.activeBlessing;
        const springMult = blessing?.id === 'bl_spring_growth' ? 1.25 : 1.0;
        let dropGain = Math.round(gain * 3 * springMult);

        if (stretchNewlyHit) {
          const meStretch = afterState.players.find((p) => p.id === playerId)?.stretch;
          const usedThisWeek = meStretch?.weeklyStretchBonusesUsedByHabit?.[habit.id] || 0;
          if (usedThisWeek <= STRETCH_WEEKLY_CAP_PER_HABIT) {
            dropGain += 8; // Personal stretch bonus Dewdrops
            // Duo Stretch Bonus only when BOTH players hit stretch on the same countable duo habit!
            if (habit.owner_id === 'shared') {
              const otherChk = db.prepare('SELECT * FROM checkins WHERE habit_id = ? AND player_id = ? AND date_str = ?')
                .get(habitId, otherPlayer(playerId), dateStr);
              if (isCheckinStretchHit(habit, otherChk)) {
                duoStretchBonus = true;
                db.prepare('UPDATE duo_world SET bonus_duo_coins = bonus_duo_coins + 15, bonus_materials = bonus_materials + 8 WHERE id = 1').run();
                if (afterState.world.tempIsland?.isActive) {
                  db.prepare('UPDATE temp_island_sessions SET shovels_p1 = shovels_p1 + 1, shovels_p2 = shovels_p2 + 1 WHERE id = ?')
                    .run(afterState.world.tempIsland.id);
                }
              }
            }
          }
        }

        if (dropGain > 0) {
          db.prepare('UPDATE players SET dewdrops = dewdrops + ? WHERE id = ?').run(dropGain, playerId);
        }

        const meName = db.prepare('SELECT name FROM players WHERE id = ?').get(playerId)?.name || 'Player';
        const stretchTag = stretchNewlyHit ? ' 🌟 STRETCH GOAL!' : '';
        const msg = note
          ? `${note} (+${gain} pts${stretchTag})`
          : habit.kind === 'numeric'
            ? `Logged ${cleanNumeric.toLocaleString()} ${habit.unit} (+${gain} pts${stretchTag})`
            : `Cleared ${habit.title} (+${gain} pts)`;
        db.prepare(`
          INSERT INTO feed_events (id, type, actor_id, target_id, habit_id, checkin_id, text, photo_url, resolved, created_at)
          VALUES (?, 'checkin', ?, '', ?, ?, ?, ?, 0, ?)
        `).run(uid('f'), playerId, habitId, checkinId, msg, photoUrl, nowIso);

        notifyPlayerPush(otherPlayer(playerId), `🌱 ${meName} grew their island!`, `${habit.title} (+${gain} pts${stretchTag})`).catch(() => {});
        needsRebuild = true;
      }

      // Award Daily Chest Key if all player's DAILY habits are cleared today (weekly habits excluded!)
      const todayStr = formatDateLocal(now);
      const currentWeek = getWeekStart(todayStr);
      if (effectiveStatus === 'completed' && dateStr === todayStr && habit.cadence === 'daily') {
        const playerRow = db.prepare('SELECT last_chest_key_date FROM players WHERE id = ?').get(playerId);
        const myDailyHabits = db.prepare(`
          SELECT id FROM habits
          WHERE active = 1 AND approval_status = 'approved' AND cadence = 'daily' AND (owner_id = 'shared' OR owner_id = ?)
        `).all(playerId);
        const clearedDailyToday = db.prepare(`
          SELECT COUNT(DISTINCT c.habit_id) as c
          FROM checkins c
          JOIN habits h ON h.id = c.habit_id
          WHERE c.player_id = ? AND c.date_str = ? AND c.status = 'completed'
            AND h.active = 1 AND h.approval_status = 'approved' AND h.cadence = 'daily'
            AND (h.owner_id = 'shared' OR h.owner_id = ?)
        `).get(playerId, todayStr, playerId).c;
        if (myDailyHabits.length > 0 && clearedDailyToday >= myDailyHabits.length && playerRow?.last_chest_key_date !== todayStr) {
          db.prepare('UPDATE players SET chest_keys = chest_keys + 1, dewdrops = dewdrops + 15, last_chest_key_date = ? WHERE id = ?').run(todayStr, playerId);
          keyEarned = true;
          needsRebuild = true;
        }
      }

      // Award Weekly Chest Key if all player's WEEKLY habits hit their targets for this week
      if ((effectiveStatus === 'completed' || effectiveStatus === 'progress') && habit.cadence === 'weekly' && checkinWeek === currentWeek) {
        const playerRow = db.prepare('SELECT last_weekly_chest_week FROM players WHERE id = ?').get(playerId);
        const myWeeklyHabits = db.prepare(`
          SELECT * FROM habits
          WHERE active = 1 AND approval_status = 'approved' AND cadence = 'weekly' AND (owner_id = 'shared' OR owner_id = ?)
        `).all(playerId);
        if (myWeeklyHabits.length > 0 && playerRow?.last_weekly_chest_week !== currentWeek) {
          const allCheckins = db.prepare('SELECT * FROM checkins WHERE player_id = ?').all(playerId);
          const allWeeklyCleared = myWeeklyHabits.every((wh) => weeklyTargetHitInWeek(wh, playerId, currentWeek, allCheckins));
          if (allWeeklyCleared) {
            db.prepare('UPDATE players SET chest_keys = chest_keys + 1, dewdrops = dewdrops + 15, last_weekly_chest_week = ? WHERE id = ?').run(currentWeek, playerId);
            weeklyKeyEarned = true;
            needsRebuild = true;
          }
        }
      }

      if (needsRebuild) {
        afterState = buildState(now, playerId);
      }

      broadcastUpdate('checkin');
      return sendJson(res, 200, { ok: true, gain, keyEarned, weeklyKeyEarned, stretchHit: stretchNewlyHit, duoStretchBonus, state: afterState });
    }

    // ---------- Mutual Pause Pact ----------
    if (req.method === 'POST' && pathname === '/api/duo/pause') {
      const { playerId, action } = await readJsonBody(req);
      if (!['p1', 'p2'].includes(playerId)) return sendJson(res, 400, { error: 'Invalid playerId' });
      const dw = getDuoWorld();
      const todayStr = formatDateLocal(new Date());

      if (action === 'request') {
        if (dw.pause_active) return sendJson(res, 400, { error: 'Pause Pact is already active' });
        if (dw.pause_requested_by && dw.pause_requested_by !== playerId) {
          // Mutual agreement reached!
          const paused = safeJsonParse(dw.paused_dates_json, []);
          if (!paused.includes(todayStr)) paused.push(todayStr);
          db.prepare(`UPDATE duo_world SET pause_active = 1, pause_requested_by = '', paused_dates_json = ? WHERE id = 1`)
            .run(JSON.stringify(paused));
          db.prepare(`INSERT INTO feed_events (id, type, actor_id, target_id, habit_id, checkin_id, text, photo_url, resolved, created_at) VALUES (?, 'system', ?, '', '', '', '⏸️ Mutual Pause Pact activated — bridge & streak safely frozen!', '', 0, ?)`)
            .run(uid('f'), playerId, new Date().toISOString());
        } else {
          db.prepare('UPDATE duo_world SET pause_requested_by = ? WHERE id = 1').run(playerId);
        }
      } else if (action === 'cancel') {
        db.prepare(`UPDATE duo_world SET pause_requested_by = '' WHERE id = 1`).run();
      } else if (action === 'resume') {
        db.prepare(`UPDATE duo_world SET pause_active = 0, pause_requested_by = '' WHERE id = 1`).run();
        db.prepare(`INSERT INTO feed_events (id, type, actor_id, target_id, habit_id, checkin_id, text, photo_url, resolved, created_at) VALUES (?, 'system', ?, '', '', '', '▶️ Duo Pact resumed — back on the bridge!', '', 0, ?)`)
          .run(uid('f'), playerId, new Date().toISOString());
      }

      broadcastUpdate('pause');
      return sendJson(res, 200, { ok: true, state: buildState() });
    }

    // ---------- Shared Island Monuments (Select & Contribute) ----------
    if (req.method === 'POST' && pathname === '/api/duo/monument') {
      const { playerId, action, monumentId } = await readJsonBody(req);
      if (!['p1', 'p2'].includes(playerId)) return sendJson(res, 400, { error: 'Invalid playerId' });
      const state = buildState();
      if (!state.world.bridge.sharedAccessible) {
        return sendJson(res, 403, { error: state.world.bridge.isComplete ? 'Repair all bridge cracks before accessing the Shared Island!' : 'Finish building the 5-day bridge first!' });
      }

      const dw = getDuoWorld();
      const completed = safeJsonParse(dw.completed_monuments_json, []);
      const progMap = safeJsonParse(dw.monument_progress_json, {});

      if (action === 'select') {
        const m = MONUMENTS.find((x) => x.id === monumentId);
        if (!m || completed.includes(m.id)) return sendJson(res, 400, { error: 'Invalid or already completed Monument' });
        db.prepare('UPDATE duo_world SET active_monument_id = ? WHERE id = 1').run(m.id);
      } else if (action === 'contribute') {
        const targetId = monumentId || dw.active_monument_id;
        const m = MONUMENTS.find((x) => x.id === targetId);
        if (!m || completed.includes(m.id)) return sendJson(res, 400, { error: 'No active Monument to build' });

        const cur = progMap[m.id] || { materialsPaid: 0, keystonesPaid: 0, rareMaterialsPaid: 0, stageCompleted: 0 };
        const bank = state.world.bank;

        const matNeed = Math.max(0, m.materials - cur.materialsPaid);
        const keyNeed = Math.max(0, m.keystones - cur.keystonesPaid);
        const rareNeed = Math.max(0, m.rareMaterials - cur.rareMaterialsPaid);

        const matSpend = Math.min(matNeed, bank.materials);
        const keySpend = Math.min(keyNeed, bank.keystones);
        const rareSpend = Math.min(rareNeed, bank.rareMaterials);

        if (matSpend + keySpend + rareSpend <= 0) {
          return sendJson(res, 400, { error: 'No available Materials, Keystones, or Rare Materials to contribute yet!' });
        }

        cur.materialsPaid += matSpend;
        cur.keystonesPaid += keySpend;
        cur.rareMaterialsPaid += rareSpend;
        progMap[m.id] = cur;

        let justCompleted = false;
        let nextActive = dw.active_monument_id;
        if (cur.materialsPaid >= m.materials && cur.keystonesPaid >= m.keystones && cur.rareMaterialsPaid >= m.rareMaterials) {
          justCompleted = true;
          completed.push(m.id);
          const nextMon = MONUMENTS.find((x) => !completed.includes(x.id));
          nextActive = nextMon ? nextMon.id : '';
          if (m.duoAvatarUnlockId) {
            grantAvatarUnlock('p1', m.duoAvatarUnlockId);
            grantAvatarUnlock('p2', m.duoAvatarUnlockId);
          }
          db.prepare(`INSERT INTO feed_events (id, type, actor_id, target_id, habit_id, checkin_id, text, photo_url, resolved, created_at) VALUES (?, 'system', ?, '', '', '', ?, '', 0, ?)`)
            .run(uid('f'), playerId, `🏛️ Monument completed: ${m.emoji} ${m.name}! Shared Island expanded to ${m.expansionName}!`, new Date().toISOString());
        }

        db.prepare(`
          UPDATE duo_world
          SET spent_materials = spent_materials + ?,
              spent_keystones = spent_keystones + ?,
              spent_rare_materials = spent_rare_materials + ?,
              completed_monuments_json = ?,
              monument_progress_json = ?,
              active_monument_id = ?
          WHERE id = 1
        `).run(matSpend, keySpend, rareSpend, JSON.stringify(completed), JSON.stringify(progMap), nextActive);

        broadcastUpdate('monument');
        return sendJson(res, 200, { ok: true, justCompleted, monument: m, spent: { matSpend, keySpend, rareSpend }, state: buildState() });
      }

      broadcastUpdate('monument');
      return sendJson(res, 200, { ok: true, state: buildState() });
    }

    // ---------- Shared Island Decor (Either Player Can Place / Move) ----------
    if (req.method === 'POST' && pathname === '/api/duo/shared-decor') {
      const { action = 'toggle', decorId, x = 50, y = 55 } = await readJsonBody(req);
      const state = buildState();
      if (!state.world.bridge.sharedAccessible) {
        return sendJson(res, 403, { error: 'Repair bridge cracks before decorating the Shared Island!' });
      }
      const dw = getDuoWorld();
      const owned = safeJsonParse(dw.shared_owned_decor_json, ['sd_campfire']);
      let placed = safeJsonParse(dw.shared_placed_decor_json, []);

      if (!owned.includes(decorId)) return sendJson(res, 403, { error: 'Shared decor not unlocked yet' });

      const cx = Math.max(15, Math.min(85, Math.round(Number(x) || 50)));
      const cy = Math.max(25, Math.min(80, Math.round(Number(y) || 55)));
      const idx = placed.findIndex((p) => p.id === decorId);

      if (action === 'move' && idx >= 0) {
        placed[idx] = { id: decorId, x: cx, y: cy };
      } else if (action === 'toggle') {
        if (idx >= 0) placed = placed.filter((p) => p.id !== decorId);
        else placed.push({ id: decorId, x: cx, y: cy });
      }

      db.prepare('UPDATE duo_world SET shared_placed_decor_json = ? WHERE id = 1').run(JSON.stringify(placed));
      broadcastUpdate('shared_decor');
      return sendJson(res, 200, { ok: true, state: buildState() });
    }

    // ---------- Temporary Island: 5x5 Shared Excavation ----------
    if (req.method === 'POST' && pathname === '/api/temp-island/dig') {
      const { playerId, tileIdx } = await readJsonBody(req);
      if (!['p1', 'p2'].includes(playerId)) return sendJson(res, 400, { error: 'Invalid playerId' });
      const state = buildState();
      if (!state.world.bridge.sharedAccessible) {
        return sendJson(res, 403, { error: 'Repair all bridge cracks to sail to the Temporary Island!' });
      }
      if (!state.world.tempIsland?.isActive) {
        return sendJson(res, 400, { error: 'No Seasonal Temporary Island is currently docked' });
      }

      const sess = db.prepare('SELECT * FROM temp_island_sessions WHERE id = ?').get(state.world.tempIsland.id);
      if (!sess) return sendJson(res, 404, { error: 'Temporary Island session expired' });
      const shovelCol = playerId === 'p1' ? 'shovels_p1' : 'shovels_p2';
      if ((sess[shovelCol] || 0) <= 0) {
        return sendJson(res, 400, { error: 'No shovels left today! Play the 1v1 Mini-Game or check back tomorrow.' });
      }

      const grid = safeJsonParse(sess.grid_json, []);
      const tile = grid.find((t) => t.idx === Number(tileIdx));
      if (!tile || tile.dug) return sendJson(res, 400, { error: 'Tile already dug' });

      tile.dug = true;
      tile.dugBy = playerId;

      const seasonObj = SEASON_BY_ID[sess.season_id] || state.autoSeason;
      let rewardText = 'Empty sand — check the warm/cold glimmer!';
      let rareGain = 0;
      let coinGain = 0;
      let relicItem = null;

      if (tile.loot === 'rare_mat') {
        rareGain = 1;
        rewardText = 'Found +1 Rare Monument Material! 🪨';
      } else if (tile.loot === 'coins') {
        coinGain = 15;
        rewardText = 'Found +15 Duo Coins! 🪙';
      } else if (tile.loot === 'relic') {
        rareGain = 2;
        const compId = seasonObj.tempIsland.relicUnlockId;
        relicItem = AVATAR_ITEM_BY_ID[compId];
        grantAvatarUnlock('p1', compId);
        grantAvatarUnlock('p2', compId);
        rewardText = `SEASONAL RELIC! Unlocked ${relicItem?.emoji || '✨'} ${relicItem?.name || 'Companion'} for both players + 2 Rare Mats!`;
      }

      const dugCount = grid.filter((t) => t.dug).length;
      let blessingJustUnlocked = false;
      let newBlessingClaimed = sess.blessing_claimed;
      if (!sess.blessing_claimed && dugCount >= 10) {
        activateSeasonalBlessing(seasonObj);
        newBlessingClaimed = 1;
        blessingJustUnlocked = true;
      }

      db.prepare(`
        UPDATE temp_island_sessions
        SET grid_json = ?, ${shovelCol} = ${shovelCol} - 1, blessing_claimed = ?
        WHERE id = ?
      `).run(JSON.stringify(grid), newBlessingClaimed, sess.id);

      if (rareGain > 0 || coinGain > 0) {
        db.prepare('UPDATE duo_world SET rare_materials = rare_materials + ?, bonus_duo_coins = bonus_duo_coins + ? WHERE id = 1')
          .run(rareGain, coinGain);
      }

      broadcastUpdate('dig');
      return sendJson(res, 200, { ok: true, tile, rewardText, relicItem, blessingJustUnlocked, state: buildState() });
    }

    // ---------- Temporary Island: Seasonal Limited Shop ----------
    if (req.method === 'POST' && pathname === '/api/temp-island/shop') {
      const { playerId, offerId } = await readJsonBody(req);
      if (!['p1', 'p2'].includes(playerId)) return sendJson(res, 400, { error: 'Invalid playerId' });
      const state = buildState();
      if (!state.world.bridge.sharedAccessible || !state.world.tempIsland?.isActive) {
        return sendJson(res, 403, { error: 'Temporary Island is not accessible right now' });
      }
      const offer = state.world.tempIsland.shopOffers.find((o) => o.id === offerId);
      if (!offer) return sendJson(res, 404, { error: 'Shop item not found' });
      if (offer.bought) return sendJson(res, 400, { error: 'Already purchased this visit!' });
      if (state.world.bank.duoCoins < offer.cost) {
        return sendJson(res, 400, { error: `Need ${offer.cost} Duo Coins (have ${state.world.bank.duoCoins})` });
      }

      const sess = db.prepare('SELECT bought_shop_ids_json FROM temp_island_sessions WHERE id = ?').get(state.world.tempIsland.id);
      if (!sess) return sendJson(res, 404, { error: 'Temporary Island session expired' });
      const bought = safeJsonParse(sess.bought_shop_ids_json, []);
      bought.push(offer.id);
      db.prepare('UPDATE temp_island_sessions SET bought_shop_ids_json = ? WHERE id = ?')
        .run(JSON.stringify(bought), state.world.tempIsland.id);
      db.prepare('UPDATE duo_world SET spent_duo_coins = spent_duo_coins + ? WHERE id = 1').run(offer.cost);

      if (offer.kind === 'avatar') {
        // Duo Coins buy seasonal avatar gear for BOTH players!
        grantAvatarUnlock('p1', offer.id);
        grantAvatarUnlock('p2', offer.id);
      } else if (offer.kind === 'shared_decor') {
        const dw = getDuoWorld();
        const owned = safeJsonParse(dw.shared_owned_decor_json, []);
        const placed = safeJsonParse(dw.shared_placed_decor_json, []);
        if (!owned.includes(offer.id)) owned.push(offer.id);
        if (!placed.some((p) => p.id === offer.id)) placed.push({ id: offer.id, x: 32 + (placed.length * 18) % 44, y: 54 });
        db.prepare('UPDATE duo_world SET shared_owned_decor_json = ?, shared_placed_decor_json = ? WHERE id = 1')
          .run(JSON.stringify(owned), JSON.stringify(placed));
      } else if (offer.kind === 'personal_decor') {
        for (const pid of ['p1', 'p2']) {
          const prow = db.prepare('SELECT personal_season_decor_json FROM players WHERE id = ?').get(pid);
          const arr = safeJsonParse(prow?.personal_season_decor_json, []);
          if (!arr.includes(offer.id)) {
            arr.push(offer.id);
            db.prepare('UPDATE players SET personal_season_decor_json = ? WHERE id = ?').run(JSON.stringify(arr), pid);
          }
        }
      } else if (offer.kind === 'rare_pack') {
        db.prepare('UPDATE duo_world SET rare_materials = rare_materials + 3 WHERE id = 1').run();
      }

      broadcastUpdate('temp_shop');
      return sendJson(res, 200, { ok: true, offer, state: buildState() });
    }

    // ---------- Temporary Island: 1v1 Async Partner Mini-Game ----------
    if (req.method === 'POST' && pathname === '/api/temp-island/minigame') {
      const { playerId, score } = await readJsonBody(req);
      if (!['p1', 'p2'].includes(playerId)) return sendJson(res, 400, { error: 'Invalid playerId' });
      const state = buildState();
      if (!state.world.bridge.sharedAccessible || !state.world.tempIsland?.isActive) {
        return sendJson(res, 403, { error: 'Temporary Island is not accessible right now' });
      }
      const sess = db.prepare('SELECT * FROM temp_island_sessions WHERE id = ?').get(state.world.tempIsland.id);
      if (!sess) return sendJson(res, 404, { error: 'Temporary Island session expired' });
      const col = playerId === 'p1' ? 'minigame_p1_score' : 'minigame_p2_score';
      if (sess[col] !== null && sess[col] !== undefined) {
        return sendJson(res, 400, { error: 'You already submitted your score for this visit!' });
      }

      const cleanScore = Math.max(0, Math.min(999, Math.round(Number(score) || 0)));
      db.prepare(`UPDATE temp_island_sessions SET ${col} = ? WHERE id = ?`).run(cleanScore, sess.id);

      const updated = db.prepare('SELECT * FROM temp_island_sessions WHERE id = ?').get(sess.id);
      let settledNow = false;
      let winnerId = null;

      if (updated.minigame_p1_score !== null && updated.minigame_p2_score !== null && !updated.minigame_settled) {
        settledNow = true;
        const s1 = updated.minigame_p1_score;
        const s2 = updated.minigame_p2_score;
        winnerId = s1 > s2 ? 'p1' : s2 > s1 ? 'p2' : 'draw';

        // Winner +30 Duo Coins & +2 Shovels, Runner-up +15 Duo Coins & +1 Shovel (Draw: +25 each & +2 shovels each)
        const coinBonus = winnerId === 'draw' ? 50 : 45;
        const p1Shovels = winnerId === 'p1' ? 2 : winnerId === 'draw' ? 2 : 1;
        const p2Shovels = winnerId === 'p2' ? 2 : winnerId === 'draw' ? 2 : 1;

        db.prepare(`
          UPDATE temp_island_sessions
          SET minigame_settled = 1, shovels_p1 = shovels_p1 + ?, shovels_p2 = shovels_p2 + ?, blessing_claimed = 1
          WHERE id = ?
        `).run(p1Shovels, p2Shovels, sess.id);

        db.prepare(`
          UPDATE duo_world
          SET bonus_duo_coins = bonus_duo_coins + ?,
              weekly_duel_winner_id = ?,
              weekly_duel_week = ?
          WHERE id = 1
        `).run(coinBonus, winnerId === 'draw' ? '' : winnerId, sess.week_start);

        if (!updated.blessing_claimed) {
          const seasonObj = SEASON_BY_ID[updated.season_id] || state.autoSeason;
          activateSeasonalBlessing(seasonObj);
        }

        const winName = winnerId === 'draw' ? 'Tie duel!' : `${db.prepare('SELECT name FROM players WHERE id = ?').get(winnerId)?.name || 'Winner'} won the weekend duel!`;
        db.prepare(`INSERT INTO feed_events (id, type, actor_id, target_id, habit_id, checkin_id, text, photo_url, resolved, created_at) VALUES (?, 'system', ?, '', '', '', ?, '', 0, ?)`)
          .run(uid('f'), playerId, `🎮 ${state.world.tempIsland.meta.miniGame.name}: ${winName} (${s1}–${s2})`, new Date().toISOString());
      }

      broadcastUpdate('minigame');
      return sendJson(res, 200, { ok: true, score: cleanScore, settledNow, winnerId, state: buildState() });
    }

    // ---------- Avatar Customization (Basic Starter -> Unlockable 6 Slots) ----------
    if (req.method === 'POST' && pathname === '/api/avatar/update') {
      const { playerId, base, equipSlot, itemId, buyDewdropItemId } = await readJsonBody(req);
      if (!['p1', 'p2'].includes(playerId)) return sendJson(res, 400, { error: 'Invalid playerId' });

      const state = buildState();
      const playerView = state.players.find((p) => p.id === playerId);
      const raw = db.prepare('SELECT * FROM players WHERE id = ?').get(playerId);
      const defAv = defaultAvatarLoadout(playerId);
      const parsedAv = safeJsonParse(raw?.avatar_loadout_json, null);
      const loadout = parsedAv && typeof parsedAv === 'object'
        ? { ...defAv, ...parsedAv, base: { ...defAv.base, ...(parsedAv.base || {}) } }
        : defAv;
      const unlocks = safeJsonParse(raw?.avatar_unlocks_json, []);

      if (base && typeof base === 'object') {
        if (AVATAR_BASE_OPTIONS.skinTones.includes(base.skinTone)) loadout.base.skinTone = base.skinTone;
        if (AVATAR_BASE_OPTIONS.hairStyles.some((h) => h.id === base.hairStyle)) loadout.base.hairStyle = base.hairStyle;
        if (AVATAR_BASE_OPTIONS.hairColors.includes(base.hairColor)) loadout.base.hairColor = base.hairColor;
        if (AVATAR_BASE_OPTIONS.expressions.some((e) => e.id === base.expression)) loadout.base.expression = base.expression;
      }

      if (buyDewdropItemId) {
        const item = AVATAR_ITEM_BY_ID[buyDewdropItemId];
        if (!item || item.source !== 'dewdrops') return sendJson(res, 400, { error: 'Item cannot be bought with Dewdrops' });
        if (!unlocks.includes(item.id)) {
          if (raw.dewdrops < item.cost) return sendJson(res, 400, { error: `Need ${item.cost} Dewdrops (have ${raw.dewdrops})` });
          unlocks.push(item.id);
          db.prepare('UPDATE players SET dewdrops = dewdrops - ?, avatar_unlocks_json = ? WHERE id = ?')
            .run(item.cost, JSON.stringify(unlocks), playerId);
        }
        const slotKey = `${item.slot}Id`;
        loadout[slotKey] = item.id;
      }

      if (equipSlot) {
        const slotKey = `${equipSlot}Id`;
        if (!['headwearId', 'outfitId', 'backCapeId', 'heldItemId', 'flairId', 'companionId'].includes(slotKey)) {
          return sendJson(res, 400, { error: 'Invalid avatar slot' });
        }
        if (!itemId) {
          loadout[slotKey] = null;
        } else {
          if (!playerView.avatar.unlockedIds.includes(itemId) && !unlocks.includes(itemId)) {
            return sendJson(res, 403, { error: 'Avatar item is still locked!' });
          }
          loadout[slotKey] = loadout[slotKey] === itemId ? null : itemId;
        }
      }

      db.prepare('UPDATE players SET avatar_loadout_json = ? WHERE id = ?').run(JSON.stringify(loadout), playerId);
      broadcastUpdate('avatar');
      return sendJson(res, 200, { ok: true, state: buildState() });
    }

    // ---------- Weekly Journey Summit Chest Claim (Unlocks Transports!) ----------
    if (req.method === 'POST' && pathname === '/api/journey/claim-summit') {
      const { playerId } = await readJsonBody(req);
      if (!['p1', 'p2'].includes(playerId)) return sendJson(res, 400, { error: 'Invalid playerId' });
      const state = buildState();
      const playerView = state.players.find((p) => p.id === playerId);
      if (!playerView.journey.reachedSummit) {
        return sendJson(res, 400, { error: 'Reach Node 7 on this week\'s Journey Trek first!' });
      }
      if (playerView.journey.summitClaimedThisWeek) {
        return sendJson(res, 400, { error: 'Already claimed this week\'s Summit Chest!' });
      }
      const nextTreks = (playerView.journey.completedTreks || 0) + 1;
      const hasAirship = nextTreks >= 15;
      const dropReward = hasAirship ? 45 : 30;
      db.prepare('UPDATE players SET completed_treks = ?, summit_claimed_week = ?, dewdrops = dewdrops + ? WHERE id = ?')
        .run(nextTreks, state.currentWeek, dropReward, playerId);
      if (nextTreks === 1) grantAvatarUnlock(playerId, 'av_head_cap');
      const newlyUnlockedTransport = TRANSPORTS.find((t) => t.needTreks === nextTreks) || null;

      broadcastUpdate('journey');
      return sendJson(res, 200, { ok: true, dropReward, newlyUnlockedTransport, state: buildState() });
    }

    // ---------- Double Down (Weekly Single Daily Habit Bet, Blind Reveal at Mon 12:00 PM) ----------
    if (req.method === 'POST' && pathname === '/api/double-down') {
      const { habitId = '', playerId, weekStart: rawWeekStart = '', action = 'set' } = await readJsonBody(req);
      if (!['p1', 'p2'].includes(playerId)) {
        return sendJson(res, 400, { error: 'Invalid playerId' });
      }
      const now = new Date();
      const todayStr = formatDateLocal(now);
      const currentWeek = getWeekStart(todayStr);
      const nextWeek = addDays(currentWeek, 7);
      const targetWeek = rawWeekStart || (getDoubleDownLockInfo(currentWeek, now).open ? currentWeek : nextWeek);

      const lockInfo = getDoubleDownLockInfo(targetWeek, now);
      if (!lockInfo.open) {
        return sendJson(res, 403, { error: `Double Down locked: ${lockInfo.label}` });
      }

      const existing = db.prepare('SELECT * FROM double_downs WHERE player_id = ? AND week_start = ?').get(playerId, targetWeek);

      if (action === 'cancel' || (action === 'toggle' && existing && existing.habit_id === habitId)) {
        db.prepare('DELETE FROM double_downs WHERE player_id = ? AND week_start = ?').run(playerId, targetWeek);
        broadcastUpdate('double_down');
        return sendJson(res, 200, { ok: true, action: 'cancelled', weekStart: targetWeek, state: buildState(now, playerId) });
      }

      if (!habitId) {
        return sendJson(res, 400, { error: 'Missing habitId' });
      }
      const habit = db.prepare(`SELECT * FROM habits WHERE id = ? AND active = 1 AND approval_status = 'approved'`).get(habitId);
      if (!habit || !habitAppliesToPlayer(habit, playerId)) {
        return sendJson(res, 404, { error: 'Approved habit not found for player' });
      }
      if (habit.cadence !== 'daily') {
        return sendJson(res, 400, { error: 'Double Down applies to daily habits only (7/7 Mon–Sun).' });
      }

      // During the Monday morning grace window, disallow betting on a habit already completed on Monday
      if (targetWeek === currentWeek && (!existing || existing.habit_id !== habitId)) {
        const alreadyDoneMon = db.prepare(
          `SELECT id FROM checkins WHERE habit_id = ? AND player_id = ? AND date_str = ? AND status = 'completed'`
        ).get(habitId, playerId, currentWeek);
        if (alreadyDoneMon) {
          return sendJson(res, 400, { error: 'Commit your Double Down before completing that habit on Monday!' });
        }
      }

      db.prepare('DELETE FROM double_downs WHERE player_id = ? AND week_start = ?').run(playerId, targetWeek);
      db.prepare(`
        INSERT INTO double_downs (id, habit_id, player_id, week_start, date_str, created_at)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(uid('dd'), habitId, playerId, targetWeek, targetWeek, now.toISOString());

      if (!existing) {
        const meName = db.prepare('SELECT name FROM players WHERE id = ?').get(playerId)?.name || 'Player';
        const wkLabel = targetWeek === currentWeek ? 'this week' : 'next week';
        notifyPlayerPush(
          otherPlayer(playerId),
          `⚡ ${meName} locked in a Double Down!`,
          `Committed for ${wkLabel} — blind reveal at Monday 12:00 PM!`
        ).catch(() => {});
      }

      broadcastUpdate('double_down');
      return sendJson(res, 200, { ok: true, action: 'committed', weekStart: targetWeek, state: buildState(now, playerId) });
    }

    // ---------- Chest (Daily + Weekly Keys) ----------
    if (req.method === 'POST' && pathname === '/api/chest/open') {
      const { playerId } = await readJsonBody(req);
      if (!['p1', 'p2'].includes(playerId)) return sendJson(res, 400, { error: 'Invalid playerId' });
      ensurePlayersExist();

      const player = db.prepare('SELECT * FROM players WHERE id = ?').get(playerId);
      if (!player || (player.chest_keys || 0) <= 0) {
        return sendJson(res, 400, { error: 'Sweep all daily habits in a day (or finish all weekly habits) to earn a Chest Key!' });
      }

      const unlocks = safeJsonParse(player.chest_unlocks_json, []);
      const placed = safeJsonParse(player.placed_decor_json, []);
      const unownedJackpot = !unlocks.includes('d_observatory');
      const regularDecorPool = ISLAND_DECOR.filter((d) => d.source === 'chest' && !unlocks.includes(d.id)).map((d) => ({ ...d, itemKind: 'decor' }));
      const titlePool = TITLES.filter((t) => t.source === 'chest' && !unlocks.includes(t.id)).map((t) => ({ ...t, itemKind: 'title' }));
      const pool = [...regularDecorPool, ...titlePool];

      let reward;
      if (unownedJackpot && Math.random() < LUCKY_JACKPOT_CHANCE) {
        const jp = ISLAND_DECOR.find((d) => d.id === 'd_observatory');
        reward = { ...jp, itemKind: 'decor', isJackpot: true };
      } else if (pool.length > 0) {
        reward = pool[Math.floor(Math.random() * pool.length)];
      } else {
        reward = { id: 'dewdrops_bonus', name: '+25 Dewdrops', rarity: 'rare', itemKind: 'dewdrops', desc: 'All chest items unlocked — bonus Dewdrops to customize your island & avatar!' };
      }

      let dewdropBonus = 0;
      if (reward.itemKind === 'dewdrops') {
        dewdropBonus = 25;
      } else {
        if (!unlocks.includes(reward.id)) unlocks.push(reward.id);
        if (reward.itemKind === 'decor' && !placed.includes(reward.id)) placed.push(reward.id);
      }

      db.prepare(`
        UPDATE players
        SET chest_keys = chest_keys - 1,
            dewdrops = dewdrops + ?,
            chest_unlocks_json = ?,
            placed_decor_json = ?
        WHERE id = ?
      `).run(dewdropBonus, JSON.stringify(unlocks), JSON.stringify(placed), playerId);

      db.prepare(`
        INSERT INTO feed_events (id, type, actor_id, target_id, habit_id, checkin_id, text, photo_url, resolved, created_at)
        VALUES (?, 'chest', ?, '', '', '', ?, '', 0, ?)
      `).run(uid('f'), playerId, `Opened a Daily Chest and found ${reward.name}! 🎉`, new Date().toISOString());

      broadcastUpdate('chest');
      return sendJson(res, 200, { ok: true, reward, state: buildState() });
    }

    // ---------- Studio Equip ----------
    if (req.method === 'POST' && pathname === '/api/studio/equip') {
      const { playerId, kind, itemId, slot } = await readJsonBody(req);
      if (!['p1', 'p2'].includes(playerId)) return sendJson(res, 400, { error: 'Invalid playerId' });

      const currentState = buildState();
      const playerView = currentState.players.find((p) => p.id === playerId);
      const raw = db.prepare('SELECT * FROM players WHERE id = ?').get(playerId);

      if (kind === 'color') {
        const col = playerView.prestige.colors.find((c) => c.id === itemId && c.unlocked);
        if (!col) return sendJson(res, 403, { error: 'Color is locked — earn the achievement first!' });
        db.prepare('UPDATE players SET color_id = ?, color = ? WHERE id = ?').run(col.id, col.hex, playerId);
      } else if (kind === 'title') {
        const tit = playerView.prestige.titles.find((t) => t.id === itemId && t.unlocked);
        if (!tit) return sendJson(res, 403, { error: 'Title is locked — earn the achievement first!' });
        db.prepare('UPDATE players SET title_id = ? WHERE id = ?').run(tit.id, playerId);
      } else if (kind === 'decor') {
        const dec = playerView.prestige.decor.find((d) => d.id === itemId && d.unlocked);
        if (!dec) return sendJson(res, 403, { error: 'Decoration is locked!' });
        const placed = safeJsonParse(raw.placed_decor_json, []);
        const next = placed.includes(itemId) ? placed.filter((x) => x !== itemId) : [...placed, itemId];
        db.prepare('UPDATE players SET placed_decor_json = ? WHERE id = ?').run(JSON.stringify(next), playerId);
      } else if (kind === 'variant') {
        const list = ISLAND_VARIANTS[slot];
        const variant = list?.find((v) => v.id === itemId);
        if (!variant) return sendJson(res, 404, { error: 'Variant not found' });
        const owned = safeJsonParse(raw.owned_variants_json, []);
        const equipped = safeJsonParse(raw.equipped_variants_json, {});
        let newDrops = raw.dewdrops || 0;
        if (!owned.includes(variant.id)) {
          if (newDrops < variant.cost) {
            return sendJson(res, 400, { error: `Need ${variant.cost} Dewdrops (you have ${newDrops})` });
          }
          newDrops -= variant.cost;
          owned.push(variant.id);
        }
        equipped[slot] = variant.id;
        db.prepare('UPDATE players SET dewdrops = ?, owned_variants_json = ?, equipped_variants_json = ? WHERE id = ?')
          .run(newDrops, JSON.stringify(owned), JSON.stringify(equipped), playerId);
      }

      broadcastUpdate('studio');
      return sendJson(res, 200, { ok: true, state: buildState() });
    }

    // ---------- Habits CRUD (with Stretch Target & Strict Mutual Duo Approval + Next-Day Effective) ----------
    if (req.method === 'POST' && pathname === '/api/habits') {
      const body = await readJsonBody(req);
      const {
        action = 'create',
        habitId,
        playerId = 'p1',
        ownerId = 'p1',
        title,
        emoji = '⭐',
        accent = '#3FB8FF',
        kind = 'check',
        cadence = 'daily',
        targetCount = 7,
        targetValue = 1,
        stretchValue = 0,
        unit = '',
        difficulty = 1,
      } = body;
      const cfg = getMatchConfig();
      const todayStr = formatDateLocal(new Date());
      const nextDayStr = addDays(todayStr, 1);
      const nextMondayStr = addDays(getWeekStart(todayStr), 7);

      // Duo (shared) habits ALWAYS require mutual approval and take effect next day/week (anti-cheese!)
      const isDuoHabit = ownerId === 'shared';
      const autoApprove = !isDuoHabit && Boolean(cfg.transfer_window_open);
      const cleanStretch = kind === 'numeric' && Number(stretchValue) > Number(targetValue) ? Number(stretchValue) : 0;

      if (action === 'delete' && habitId) {
        const existing = db.prepare('SELECT * FROM habits WHERE id = ?').get(habitId);
        if (existing?.owner_id === 'shared') {
          db.prepare(`UPDATE habits SET approval_status = 'pending_delete', proposed_by = ? WHERE id = ?`).run(playerId, habitId);
        } else {
          db.prepare('UPDATE habits SET active = 0 WHERE id = ?').run(habitId);
        }
      } else if (action === 'update' && habitId) {
        const approvalStatus = autoApprove ? 'approved' : 'pending';
        const effectiveFrom = isDuoHabit ? (cadence === 'daily' ? nextDayStr : nextMondayStr) : '';
        db.prepare(`
          UPDATE habits
          SET owner_id = ?, title = ?, emoji = ?, accent = ?, kind = ?, cadence = ?, target_count = ?, target_value = ?, stretch_value = ?, unit = ?, difficulty = ?, approval_status = ?, proposed_by = ?, effective_from = ?
          WHERE id = ?
        `).run(ownerId, String(title || '').trim(), emoji, accent, kind, cadence, cadence === 'daily' ? 7 : Number(targetCount || 3), Number(targetValue || 1), cleanStretch, unit || '', Number(difficulty || 1), approvalStatus, playerId, effectiveFrom, habitId);
      } else {
        if (!title || !String(title).trim()) return sendJson(res, 400, { error: 'Habit title is required' });
        const approvalStatus = autoApprove ? 'approved' : 'pending';
        const effectiveFrom = isDuoHabit ? (cadence === 'daily' ? nextDayStr : nextMondayStr) : '';
        db.prepare(`
          INSERT INTO habits (id, owner_id, title, emoji, accent, kind, cadence, target_count, target_value, stretch_value, unit, difficulty, active, approval_status, proposed_by, effective_from, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?)
        `).run(uid('h'), ownerId, String(title).trim(), emoji, accent, kind, cadence, cadence === 'daily' ? 7 : Number(targetCount || 3), Number(targetValue || 1), cleanStretch, unit || '', Number(difficulty || 1), approvalStatus, playerId, effectiveFrom, new Date().toISOString());
      }

      broadcastUpdate('habits');
      return sendJson(res, 200, { ok: true, state: buildState() });
    }

    if (req.method === 'POST' && pathname === '/api/habits/approve') {
      const { habitId, approve = true } = await readJsonBody(req);
      if (!habitId) return sendJson(res, 400, { error: 'Missing habitId' });
      const existing = db.prepare('SELECT * FROM habits WHERE id = ?').get(habitId);
      if (!existing) return sendJson(res, 404, { error: 'Habit not found' });

      if (existing.approval_status === 'pending_delete') {
        if (approve) db.prepare('UPDATE habits SET active = 0 WHERE id = ?').run(habitId);
        else db.prepare(`UPDATE habits SET approval_status = 'approved' WHERE id = ?`).run(habitId);
      } else if (approve) {
        const todayStr = formatDateLocal(new Date());
        const effectiveFrom = existing.owner_id === 'shared'
          ? (existing.cadence === 'daily' ? addDays(todayStr, 1) : addDays(getWeekStart(todayStr), 7))
          : '';
        db.prepare(`UPDATE habits SET approval_status = 'approved', effective_from = ? WHERE id = ?`).run(effectiveFrom, habitId);
      } else {
        db.prepare('UPDATE habits SET active = 0 WHERE id = ?').run(habitId);
      }
      broadcastUpdate('habits');
      return sendJson(res, 200, { ok: true, state: buildState() });
    }

    if (req.method === 'POST' && pathname === '/api/season/transfer') {
      const { transferWindowOpen, weeklyBaseBudget, seasonTheme } = await readJsonBody(req);
      getMatchConfig();
      if (typeof transferWindowOpen === 'boolean') {
        db.prepare('UPDATE match_config SET transfer_window_open = ? WHERE id = 1').run(transferWindowOpen ? 1 : 0);
        if (!transferWindowOpen) {
          // Only auto-approve personal pending habits; duo habits still require partner approval
          db.prepare(`UPDATE habits SET approval_status = 'approved' WHERE active = 1 AND owner_id != 'shared'`).run();
        }
      }
      if (weeklyBaseBudget !== undefined) {
        const cap = Math.max(20, Math.min(60, Number(weeklyBaseBudget) || 40));
        db.prepare('UPDATE match_config SET weekly_base_budget = ? WHERE id = 1').run(cap);
      }
      if (typeof seasonTheme === 'string' && (seasonTheme === 'auto' || SEASON_BY_ID[seasonTheme])) {
        db.prepare('UPDATE match_config SET season_theme = ? WHERE id = 1').run(seasonTheme);
      }
      broadcastUpdate('season');
      return sendJson(res, 200, { ok: true, state: buildState() });
    }

    if (req.method === 'POST' && pathname === '/api/wager') {
      const { weekStart, wager, togglePaid } = await readJsonBody(req);
      ensureCurrentWeekRow();
      const targetWeek = weekStart || getWeekStart(formatDateLocal(new Date()));
      if (typeof wager === 'string') {
        db.prepare('UPDATE weeks SET wager = ? WHERE week_start = ?').run(wager.trim().slice(0, 120), targetWeek);
      }
      if (togglePaid) {
        db.prepare('UPDATE weeks SET wager_paid = CASE WHEN wager_paid = 1 THEN 0 ELSE 1 END WHERE week_start = ?').run(targetWeek);
      }
      broadcastUpdate('wager');
      return sendJson(res, 200, { ok: true, state: buildState() });
    }

    if (req.method === 'POST' && pathname === '/api/milestones') {
      const { action = 'create', milestoneId, targetWeeks, title, reward } = await readJsonBody(req);
      if (action === 'delete' && milestoneId) {
        db.prepare('DELETE FROM milestones WHERE id = ?').run(milestoneId);
      } else if (action === 'toggle' && milestoneId) {
        db.prepare('UPDATE milestones SET claimed = CASE WHEN claimed = 1 THEN 0 ELSE 1 END WHERE id = ?').run(milestoneId);
      } else {
        const tw = Math.max(1, Math.min(52, Number(targetWeeks) || 4));
        if (!reward || !String(reward).trim()) return sendJson(res, 400, { error: 'Milestone reward is required' });
        db.prepare('INSERT INTO milestones (id, target_weeks, title, reward, claimed) VALUES (?, ?, ?, ?, 0)')
          .run(uid('ms'), tw, String(title || `${tw}-Week Bridge`).trim(), String(reward).trim());
      }
      broadcastUpdate('milestones');
      return sendJson(res, 200, { ok: true, state: buildState() });
    }

    if (req.method === 'POST' && pathname === '/api/banter') {
      const { actorId, text, type = 'banter' } = await readJsonBody(req);
      if (!['p1', 'p2'].includes(actorId) || !text || !String(text).trim()) {
        return sendJson(res, 400, { error: 'Missing actorId or text' });
      }
      const clean = String(text).trim().slice(0, 220);
      const targetId = otherPlayer(actorId);
      db.prepare(`
        INSERT INTO feed_events (id, type, actor_id, target_id, habit_id, checkin_id, text, photo_url, resolved, created_at)
        VALUES (?, ?, ?, ?, '', '', ?, '', 0, ?)
      `).run(uid('f'), type, actorId, targetId, clean, new Date().toISOString());

      const actorName = db.prepare('SELECT name FROM players WHERE id = ?').get(actorId)?.name || 'Your rival';
      notifyPlayerPush(targetId, `💬 ${actorName} on RivalUp`, clean).catch(() => {});
      broadcastUpdate('banter');
      return sendJson(res, 200, { ok: true, state: buildState() });
    }

    if (req.method === 'POST' && pathname === '/api/proof/request') {
      const { actorId, checkinId, habitId = '', note = '' } = await readJsonBody(req);
      if (!['p1', 'p2'].includes(actorId)) return sendJson(res, 400, { error: 'Invalid actorId' });
      const currentWeek = getWeekStart(formatDateLocal(new Date()));
      const used = db.prepare(`SELECT COUNT(*) as c FROM feed_events WHERE type = 'proof_request' AND actor_id = ? AND created_at >= ?`).get(actorId, currentWeek).c;
      if (used >= PROOF_CHALLENGE_WEEKLY_TOKENS) {
        return sendJson(res, 400, { error: `All ${PROOF_CHALLENGE_WEEKLY_TOKENS} "Pics or it didn't happen" tokens used this week` });
      }
      const targetId = otherPlayer(actorId);
      const habit = habitId ? db.prepare('SELECT title FROM habits WHERE id = ?').get(habitId) : null;
      const text = note.trim() || `Pics or it didn't happen! Prove ${habit ? habit.title : 'that check-in'} 📸`;
      db.prepare(`
        INSERT INTO feed_events (id, type, actor_id, target_id, habit_id, checkin_id, text, photo_url, resolved, created_at)
        VALUES (?, 'proof_request', ?, ?, ?, ?, ?, '', 0, ?)
      `).run(uid('f'), actorId, targetId, habitId, checkinId || '', text, new Date().toISOString());

      const actorName = db.prepare('SELECT name FROM players WHERE id = ?').get(actorId)?.name || 'Your rival';
      notifyPlayerPush(targetId, `📸 ${actorName} called BS!`, text, 'proof').catch(() => {});
      broadcastUpdate('proof_request');
      return sendJson(res, 200, { ok: true, state: buildState() });
    }

    if (req.method === 'POST' && pathname === '/api/proof/respond') {
      const { eventId, note = '', photoDataUrl = '' } = await readJsonBody(req);
      if (!eventId) return sendJson(res, 400, { error: 'Missing eventId' });
      const ev = db.prepare('SELECT * FROM feed_events WHERE id = ?').get(eventId);
      if (!ev) return sendJson(res, 404, { error: 'Proof challenge not found' });

      const photoUrl = savePhotoDataUrl(photoDataUrl);
      const replyText = note.trim() ? `📸 Receipts verified: ${note.trim()}` : '📸 Proof photo uploaded — receipts verified!';
      db.prepare(`
        UPDATE feed_events
        SET resolved = 1, text = ?, photo_url = CASE WHEN ? != '' THEN ? ELSE photo_url END
        WHERE id = ?
      `).run(replyText, photoUrl, photoUrl, eventId);

      if (ev.checkin_id && (photoUrl || note.trim())) {
        db.prepare(`
          UPDATE checkins
          SET photo_url = CASE WHEN ? != '' THEN ? ELSE photo_url END,
              note = CASE WHEN ? != '' THEN ? ELSE note END
          WHERE id = ?
        `).run(photoUrl, photoUrl, note.trim(), note.trim(), ev.checkin_id);
      }

      const responder = db.prepare('SELECT name FROM players WHERE id = ?').get(ev.target_id)?.name || 'Your rival';
      notifyPlayerPush(ev.actor_id, `✅ ${responder} sent proof!`, replyText, 'proof').catch(() => {});
      broadcastUpdate('proof_respond');
      return sendJson(res, 200, { ok: true, state: buildState() });
    }

    if (req.method === 'POST' && pathname === '/api/settings') {
      const { p1Name, p2Name } = await readJsonBody(req);
      if (p1Name && String(p1Name).trim()) {
        db.prepare('UPDATE players SET name = ? WHERE id = ?').run(String(p1Name).trim().slice(0, 24), 'p1');
      }
      if (p2Name && String(p2Name).trim()) {
        db.prepare('UPDATE players SET name = ? WHERE id = ?').run(String(p2Name).trim().slice(0, 24), 'p2');
      }
      broadcastUpdate('settings');
      return sendJson(res, 200, { ok: true, state: buildState() });
    }

    if (req.method === 'POST' && pathname === '/api/push/subscribe') {
      const { playerId, subscription } = await readJsonBody(req);
      if (!['p1', 'p2'].includes(playerId) || !subscription?.endpoint || !subscription?.keys?.p256dh || !subscription?.keys?.auth) {
        return sendJson(res, 400, { error: 'Invalid push subscription payload' });
      }
      db.prepare(`
        INSERT INTO push_subscriptions (id, player_id, endpoint, p256dh, auth, created_at)
        VALUES (?, ?, ?, ?, ?, ?)
        ON CONFLICT(endpoint) DO UPDATE SET player_id = excluded.player_id, p256dh = excluded.p256dh, auth = excluded.auth
      `).run(uid('sub'), playerId, subscription.endpoint, subscription.keys.p256dh, subscription.keys.auth, new Date().toISOString());
      return sendJson(res, 200, { ok: true, state: buildState() });
    }

    if (req.method === 'POST' && pathname === '/api/push/test') {
      const { playerId } = await readJsonBody(req);
      const sent = await notifyPlayerPush(playerId, '🌱 RivalUp Twin Islands', 'Push notifications are live on your phone!');
      return sendJson(res, 200, { ok: true, sent });
    }

    if (req.method === 'POST' && pathname === '/api/reset-demo') {
      seedDemoData(db);
      broadcastUpdate('reset_demo');
      return sendJson(res, 200, { ok: true, state: buildState() });
    }

    if (req.method === 'POST' && pathname === '/api/clean-day-1') {
      seedFreshData(db);
      broadcastUpdate('clean_day_1');
      return sendJson(res, 200, { ok: true, state: buildState() });
    }

    if (req.method === 'GET' && pathname.startsWith('/uploads/')) {
      const safeName = path.basename(pathname);
      const filePath = path.join(UPLOADS_DIR, safeName);
      if (!fs.existsSync(filePath)) return sendJson(res, 404, { error: 'Not found' });
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      return fs.createReadStream(filePath).pipe(res);
    }

    if (req.method === 'GET') {
      let rel = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
      const filePath = path.resolve(PUBLIC_DIR, rel);
      if (!filePath.startsWith(PUBLIC_DIR) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        const indexPath = path.join(PUBLIC_DIR, 'index.html');
        res.writeHead(200, {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-cache, must-revalidate',
        });
        return fs.createReadStream(indexPath).pipe(res);
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, {
        'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
        'Cache-Control': 'no-cache, must-revalidate',
      });
      return fs.createReadStream(filePath).pipe(res);
    }

    sendJson(res, 404, { error: 'Not found' });
  } catch (err) {
    console.error('[RivalUp Server Error]', err);
    sendJson(res, 500, { error: err?.message || 'Internal server error' });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`RivalUp Twin Islands v3 listening on http://${HOST}:${PORT}`);
});
