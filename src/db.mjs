import { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import {
  formatDateLocal,
  getWeekStart,
  addDays,
  pickQuestForWeek,
} from './scoring.mjs';
import {
  defaultAvatarLoadout,
  getAutoSeasonForWeek,
  generateExcavationGrid,
  BASE_SHOVELS_PER_DAY,
} from './game_world.mjs';
import { generateVapidKeys } from './push.mjs';

export function uid(prefix = 'id') {
  return `${prefix}_${crypto.randomBytes(6).toString('hex')}`;
}

function addColumnSafe(db, table, colDef) {
  try {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${colDef};`);
  } catch {
    // Column already exists
  }
}

export function openDatabase(dbPath) {
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS match_config (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      invite_code TEXT NOT NULL,
      season_num INTEGER NOT NULL DEFAULT 1,
      season_start_week TEXT NOT NULL,
      weekly_base_budget INTEGER NOT NULL DEFAULT 40,
      transfer_window_open INTEGER NOT NULL DEFAULT 0,
      season_theme TEXT NOT NULL DEFAULT 'auto',
      vapid_public_key TEXT NOT NULL,
      vapid_private_key_pem TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS players (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      color_id TEXT NOT NULL DEFAULT 'c_blue',
      color TEXT NOT NULL,
      title_id TEXT NOT NULL DEFAULT 't_rookie',
      dewdrops INTEGER NOT NULL DEFAULT 0,
      chest_keys INTEGER NOT NULL DEFAULT 0,
      last_chest_key_date TEXT NOT NULL DEFAULT '',
      last_weekly_chest_week TEXT NOT NULL DEFAULT '',
      placed_decor_json TEXT NOT NULL DEFAULT '[]',
      chest_unlocks_json TEXT NOT NULL DEFAULT '[]',
      owned_variants_json TEXT NOT NULL DEFAULT '["roof_default","bal_default","rock_default","wat_default"]',
      equipped_variants_json TEXT NOT NULL DEFAULT '{"roof":"roof_default","balloon":"bal_default","rock":"rock_default","water":"wat_default"}',
      approved_season INTEGER NOT NULL DEFAULT 1,
      avatar_loadout_json TEXT NOT NULL DEFAULT '',
      avatar_unlocks_json TEXT NOT NULL DEFAULT '[]',
      completed_treks INTEGER NOT NULL DEFAULT 0,
      summit_claimed_week TEXT NOT NULL DEFAULT '',
      personal_season_decor_json TEXT NOT NULL DEFAULT '[]'
    );

    CREATE TABLE IF NOT EXISTS habits (
      id TEXT PRIMARY KEY,
      owner_id TEXT NOT NULL,
      title TEXT NOT NULL,
      emoji TEXT NOT NULL DEFAULT '⭐',
      accent TEXT NOT NULL DEFAULT '#3FB8FF',
      kind TEXT NOT NULL DEFAULT 'check',
      cadence TEXT NOT NULL DEFAULT 'daily',
      target_count INTEGER NOT NULL DEFAULT 7,
      target_value REAL NOT NULL DEFAULT 1,
      stretch_value REAL NOT NULL DEFAULT 0,
      unit TEXT NOT NULL DEFAULT '',
      difficulty INTEGER NOT NULL DEFAULT 1,
      active INTEGER NOT NULL DEFAULT 1,
      approval_status TEXT NOT NULL DEFAULT 'approved',
      proposed_by TEXT,
      effective_from TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS checkins (
      id TEXT PRIMARY KEY,
      habit_id TEXT NOT NULL,
      player_id TEXT NOT NULL,
      date_str TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'completed',
      numeric_value REAL,
      note TEXT NOT NULL DEFAULT '',
      photo_url TEXT NOT NULL DEFAULT '',
      logged_at TEXT NOT NULL,
      UNIQUE(habit_id, player_id, date_str)
    );

    CREATE TABLE IF NOT EXISTS double_downs (
      id TEXT PRIMARY KEY,
      habit_id TEXT NOT NULL,
      player_id TEXT NOT NULL,
      week_start TEXT NOT NULL,
      date_str TEXT NOT NULL,
      created_at TEXT NOT NULL,
      UNIQUE(habit_id, player_id, date_str)
    );

    CREATE TABLE IF NOT EXISTS weeks (
      week_start TEXT PRIMARY KEY,
      season_num INTEGER NOT NULL,
      week_in_season INTEGER NOT NULL,
      wager TEXT NOT NULL DEFAULT '',
      wager_paid INTEGER NOT NULL DEFAULT 0,
      quest_id TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS milestones (
      id TEXT PRIMARY KEY,
      target_weeks INTEGER NOT NULL,
      title TEXT NOT NULL,
      reward TEXT NOT NULL,
      claimed INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS feed_events (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      actor_id TEXT NOT NULL,
      target_id TEXT NOT NULL DEFAULT '',
      habit_id TEXT NOT NULL DEFAULT '',
      checkin_id TEXT NOT NULL DEFAULT '',
      text TEXT NOT NULL,
      photo_url TEXT NOT NULL DEFAULT '',
      resolved INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS push_subscriptions (
      id TEXT PRIMARY KEY,
      player_id TEXT NOT NULL,
      endpoint TEXT NOT NULL UNIQUE,
      p256dh TEXT NOT NULL,
      auth TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS duo_world (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      pause_active INTEGER NOT NULL DEFAULT 0,
      pause_requested_by TEXT NOT NULL DEFAULT '',
      paused_dates_json TEXT NOT NULL DEFAULT '[]',
      bonus_duo_coins INTEGER NOT NULL DEFAULT 0,
      spent_duo_coins INTEGER NOT NULL DEFAULT 0,
      bonus_materials INTEGER NOT NULL DEFAULT 0,
      spent_materials INTEGER NOT NULL DEFAULT 0,
      rare_materials INTEGER NOT NULL DEFAULT 0,
      spent_rare_materials INTEGER NOT NULL DEFAULT 0,
      spent_keystones INTEGER NOT NULL DEFAULT 0,
      active_monument_id TEXT NOT NULL DEFAULT 'm_lighthouse',
      completed_monuments_json TEXT NOT NULL DEFAULT '[]',
      monument_progress_json TEXT NOT NULL DEFAULT '{}',
      shared_owned_decor_json TEXT NOT NULL DEFAULT '["sd_campfire"]',
      shared_placed_decor_json TEXT NOT NULL DEFAULT '[]',
      active_blessing_json TEXT NOT NULL DEFAULT '',
      weekly_duel_winner_id TEXT NOT NULL DEFAULT '',
      weekly_duel_week TEXT NOT NULL DEFAULT '',
      manual_crack_offset INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS temp_island_sessions (
      id TEXT PRIMARY KEY,
      week_start TEXT NOT NULL UNIQUE,
      season_id TEXT NOT NULL,
      docked_at TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      grid_json TEXT NOT NULL,
      shovels_p1 INTEGER NOT NULL DEFAULT 2,
      shovels_p2 INTEGER NOT NULL DEFAULT 2,
      shovels_last_grant_date TEXT NOT NULL DEFAULT '',
      bought_shop_ids_json TEXT NOT NULL DEFAULT '[]',
      minigame_p1_score INTEGER,
      minigame_p2_score INTEGER,
      minigame_settled INTEGER NOT NULL DEFAULT 0,
      blessing_claimed INTEGER NOT NULL DEFAULT 0
    );
  `);

  // Safe backwards-compatible migrations for existing v1/v2 SQLite databases
  // match_config
  addColumnSafe(db, 'match_config', "invite_code TEXT NOT NULL DEFAULT ''");
  addColumnSafe(db, 'match_config', 'season_num INTEGER NOT NULL DEFAULT 1');
  addColumnSafe(db, 'match_config', "season_start_week TEXT NOT NULL DEFAULT ''");
  addColumnSafe(db, 'match_config', 'weekly_base_budget INTEGER NOT NULL DEFAULT 40');
  addColumnSafe(db, 'match_config', 'transfer_window_open INTEGER NOT NULL DEFAULT 0');
  addColumnSafe(db, 'match_config', "season_theme TEXT NOT NULL DEFAULT 'auto'");
  addColumnSafe(db, 'match_config', "vapid_public_key TEXT NOT NULL DEFAULT ''");
  addColumnSafe(db, 'match_config', "vapid_private_key_pem TEXT NOT NULL DEFAULT ''");

  // players
  addColumnSafe(db, 'players', "color_id TEXT NOT NULL DEFAULT 'c_blue'");
  addColumnSafe(db, 'players', "color TEXT NOT NULL DEFAULT '#3B82F6'");
  addColumnSafe(db, 'players', "title_id TEXT NOT NULL DEFAULT 't_rookie'");
  addColumnSafe(db, 'players', 'dewdrops INTEGER NOT NULL DEFAULT 0');
  addColumnSafe(db, 'players', 'chest_keys INTEGER NOT NULL DEFAULT 0');
  addColumnSafe(db, 'players', "last_chest_key_date TEXT NOT NULL DEFAULT ''");
  addColumnSafe(db, 'players', "last_weekly_chest_week TEXT NOT NULL DEFAULT ''");
  addColumnSafe(db, 'players', "placed_decor_json TEXT NOT NULL DEFAULT '[]'");
  addColumnSafe(db, 'players', "chest_unlocks_json TEXT NOT NULL DEFAULT '[]'");
  addColumnSafe(db, 'players', `owned_variants_json TEXT NOT NULL DEFAULT '["roof_default","bal_default","rock_default","wat_default"]'`);
  addColumnSafe(db, 'players', `equipped_variants_json TEXT NOT NULL DEFAULT '{"roof":"roof_default","balloon":"bal_default","rock":"rock_default","water":"wat_default"}'`);
  addColumnSafe(db, 'players', 'approved_season INTEGER NOT NULL DEFAULT 1');
  addColumnSafe(db, 'players', "avatar_loadout_json TEXT NOT NULL DEFAULT ''");
  addColumnSafe(db, 'players', "avatar_unlocks_json TEXT NOT NULL DEFAULT '[]'");
  addColumnSafe(db, 'players', 'completed_treks INTEGER NOT NULL DEFAULT 0');
  addColumnSafe(db, 'players', "summit_claimed_week TEXT NOT NULL DEFAULT ''");
  addColumnSafe(db, 'players', "personal_season_decor_json TEXT NOT NULL DEFAULT '[]'");

  // habits
  addColumnSafe(db, 'habits', "owner_id TEXT NOT NULL DEFAULT 'shared'");
  addColumnSafe(db, 'habits', "emoji TEXT NOT NULL DEFAULT '⭐'");
  addColumnSafe(db, 'habits', "accent TEXT NOT NULL DEFAULT '#3FB8FF'");
  addColumnSafe(db, 'habits', "kind TEXT NOT NULL DEFAULT 'check'");
  addColumnSafe(db, 'habits', "cadence TEXT NOT NULL DEFAULT 'daily'");
  addColumnSafe(db, 'habits', 'target_count INTEGER NOT NULL DEFAULT 7');
  addColumnSafe(db, 'habits', 'target_value REAL NOT NULL DEFAULT 1');
  addColumnSafe(db, 'habits', 'stretch_value REAL NOT NULL DEFAULT 0');
  addColumnSafe(db, 'habits', "unit TEXT NOT NULL DEFAULT ''");
  addColumnSafe(db, 'habits', 'difficulty INTEGER NOT NULL DEFAULT 1');
  addColumnSafe(db, 'habits', 'active INTEGER NOT NULL DEFAULT 1');
  addColumnSafe(db, 'habits', "approval_status TEXT NOT NULL DEFAULT 'approved'");
  addColumnSafe(db, 'habits', 'proposed_by TEXT');
  addColumnSafe(db, 'habits', "effective_from TEXT NOT NULL DEFAULT ''");
  addColumnSafe(db, 'habits', "created_at TEXT NOT NULL DEFAULT ''");

  // checkins
  addColumnSafe(db, 'checkins', "status TEXT NOT NULL DEFAULT 'completed'");
  addColumnSafe(db, 'checkins', 'numeric_value REAL');
  addColumnSafe(db, 'checkins', "note TEXT NOT NULL DEFAULT ''");
  addColumnSafe(db, 'checkins', "photo_url TEXT NOT NULL DEFAULT ''");
  addColumnSafe(db, 'checkins', "logged_at TEXT NOT NULL DEFAULT ''");

  // weeks
  addColumnSafe(db, 'weeks', 'season_num INTEGER NOT NULL DEFAULT 1');
  addColumnSafe(db, 'weeks', 'week_in_season INTEGER NOT NULL DEFAULT 1');
  addColumnSafe(db, 'weeks', "wager TEXT NOT NULL DEFAULT ''");
  addColumnSafe(db, 'weeks', 'wager_paid INTEGER NOT NULL DEFAULT 0');
  addColumnSafe(db, 'weeks', "quest_id TEXT NOT NULL DEFAULT 'high_roller'");

  // Rebuild any legacy v1 table that has an old NOT NULL column (without default) that v3 doesn't insert into
  function rebuildIfLegacyNotNull(tableName, expectedCols, createSql) {
    try {
      const info = db.prepare(`PRAGMA table_info(${tableName})`).all();
      const hasLegacyNotNull = info.some((c) => !expectedCols.includes(c.name) && c.notnull && c.dflt_value === null);
      if (!hasLegacyNotNull) return;
      const oldRows = db.prepare(`SELECT * FROM ${tableName}`).all();
      const sharedCols = info.map((c) => c.name).filter((n) => expectedCols.includes(n));
      db.exec(`DROP TABLE ${tableName};`);
      db.exec(createSql);
      if (oldRows.length && sharedCols.length) {
        const placeholders = sharedCols.map(() => '?').join(', ');
        const ins = db.prepare(`INSERT OR IGNORE INTO ${tableName} (${sharedCols.join(', ')}) VALUES (${placeholders})`);
        for (const r of oldRows) {
          ins.run(...sharedCols.map((c) => r[c]));
        }
      }
    } catch {}
  }

  rebuildIfLegacyNotNull(
    'match_config',
    ['id', 'invite_code', 'season_num', 'season_start_week', 'weekly_base_budget', 'transfer_window_open', 'season_theme', 'vapid_public_key', 'vapid_private_key_pem'],
    `CREATE TABLE match_config (id INTEGER PRIMARY KEY CHECK (id = 1), invite_code TEXT NOT NULL DEFAULT '', season_num INTEGER NOT NULL DEFAULT 1, season_start_week TEXT NOT NULL DEFAULT '', weekly_base_budget INTEGER NOT NULL DEFAULT 40, transfer_window_open INTEGER NOT NULL DEFAULT 0, season_theme TEXT NOT NULL DEFAULT 'auto', vapid_public_key TEXT NOT NULL DEFAULT '', vapid_private_key_pem TEXT NOT NULL DEFAULT '');`
  );
  rebuildIfLegacyNotNull(
    'players',
    ['id', 'name', 'color_id', 'color', 'title_id', 'dewdrops', 'chest_keys', 'last_chest_key_date', 'last_weekly_chest_week', 'placed_decor_json', 'chest_unlocks_json', 'owned_variants_json', 'equipped_variants_json', 'approved_season', 'avatar_loadout_json', 'avatar_unlocks_json', 'completed_treks', 'summit_claimed_week', 'personal_season_decor_json'],
    `CREATE TABLE players (id TEXT PRIMARY KEY, name TEXT NOT NULL DEFAULT 'Player', color_id TEXT NOT NULL DEFAULT 'c_blue', color TEXT NOT NULL DEFAULT '#3B82F6', title_id TEXT NOT NULL DEFAULT 't_rookie', dewdrops INTEGER NOT NULL DEFAULT 0, chest_keys INTEGER NOT NULL DEFAULT 0, last_chest_key_date TEXT NOT NULL DEFAULT '', last_weekly_chest_week TEXT NOT NULL DEFAULT '', placed_decor_json TEXT NOT NULL DEFAULT '[]', chest_unlocks_json TEXT NOT NULL DEFAULT '[]', owned_variants_json TEXT NOT NULL DEFAULT '["roof_default","bal_default","rock_default","wat_default"]', equipped_variants_json TEXT NOT NULL DEFAULT '{"roof":"roof_default","balloon":"bal_default","rock":"rock_default","water":"wat_default"}', approved_season INTEGER NOT NULL DEFAULT 1, avatar_loadout_json TEXT NOT NULL DEFAULT '', avatar_unlocks_json TEXT NOT NULL DEFAULT '[]', completed_treks INTEGER NOT NULL DEFAULT 0, summit_claimed_week TEXT NOT NULL DEFAULT '', personal_season_decor_json TEXT NOT NULL DEFAULT '[]');`
  );
  rebuildIfLegacyNotNull(
    'habits',
    ['id', 'owner_id', 'title', 'emoji', 'accent', 'kind', 'cadence', 'target_count', 'target_value', 'stretch_value', 'unit', 'difficulty', 'active', 'approval_status', 'proposed_by', 'effective_from', 'created_at'],
    `CREATE TABLE habits (id TEXT PRIMARY KEY, owner_id TEXT NOT NULL DEFAULT 'shared', title TEXT NOT NULL DEFAULT 'Habit', emoji TEXT NOT NULL DEFAULT '⭐', accent TEXT NOT NULL DEFAULT '#3FB8FF', kind TEXT NOT NULL DEFAULT 'check', cadence TEXT NOT NULL DEFAULT 'daily', target_count INTEGER NOT NULL DEFAULT 7, target_value REAL NOT NULL DEFAULT 1, stretch_value REAL NOT NULL DEFAULT 0, unit TEXT NOT NULL DEFAULT '', difficulty INTEGER NOT NULL DEFAULT 1, active INTEGER NOT NULL DEFAULT 1, approval_status TEXT NOT NULL DEFAULT 'approved', proposed_by TEXT, effective_from TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL DEFAULT '');`
  );
  rebuildIfLegacyNotNull(
    'checkins',
    ['id', 'habit_id', 'player_id', 'date_str', 'status', 'numeric_value', 'note', 'photo_url', 'logged_at'],
    `CREATE TABLE checkins (id TEXT PRIMARY KEY, habit_id TEXT NOT NULL, player_id TEXT NOT NULL, date_str TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'completed', numeric_value REAL, note TEXT NOT NULL DEFAULT '', photo_url TEXT NOT NULL DEFAULT '', logged_at TEXT NOT NULL DEFAULT '', UNIQUE(habit_id, player_id, date_str));`
  );
  rebuildIfLegacyNotNull(
    'weeks',
    ['week_start', 'season_num', 'week_in_season', 'wager', 'wager_paid', 'quest_id'],
    `CREATE TABLE weeks (week_start TEXT PRIMARY KEY, season_num INTEGER NOT NULL DEFAULT 1, week_in_season INTEGER NOT NULL DEFAULT 1, wager TEXT NOT NULL DEFAULT '', wager_paid INTEGER NOT NULL DEFAULT 0, quest_id TEXT NOT NULL DEFAULT 'high_roller');`
  );
  rebuildIfLegacyNotNull(
    'feed_events',
    ['id', 'type', 'actor_id', 'target_id', 'habit_id', 'checkin_id', 'text', 'photo_url', 'resolved', 'created_at'],
    `CREATE TABLE feed_events (id TEXT PRIMARY KEY, type TEXT NOT NULL DEFAULT 'system', actor_id TEXT NOT NULL DEFAULT 'p1', target_id TEXT NOT NULL DEFAULT '', habit_id TEXT NOT NULL DEFAULT '', checkin_id TEXT NOT NULL DEFAULT '', text TEXT NOT NULL DEFAULT '', photo_url TEXT NOT NULL DEFAULT '', resolved INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT '');`
  );

  // milestones (handles legacy v1 tables that used target_days/target_streak NOT NULL instead of target_weeks)
  try {
    const msCols = db.prepare('PRAGMA table_info(milestones)').all();
    const hasLegacyNotNull = msCols.some((c) => !['id', 'target_weeks', 'title', 'reward', 'claimed'].includes(c.name) && c.notnull && c.dflt_value === null);
    if (hasLegacyNotNull) {
      const oldRows = db.prepare('SELECT * FROM milestones').all();
      db.exec('DROP TABLE milestones;');
      db.exec(`
        CREATE TABLE milestones (
          id TEXT PRIMARY KEY,
          target_weeks INTEGER NOT NULL,
          title TEXT NOT NULL,
          reward TEXT NOT NULL,
          claimed INTEGER NOT NULL DEFAULT 0
        );
      `);
      const insMs = db.prepare('INSERT OR IGNORE INTO milestones (id, target_weeks, title, reward, claimed) VALUES (?, ?, ?, ?, ?)');
      for (const r of oldRows) {
        const tw = Number(r.target_weeks || (r.target_days ? Math.max(1, Math.round(r.target_days / 7)) : 2));
        insMs.run(r.id || uid('ms'), tw, r.title || 'Milestone', r.reward || '', r.claimed ? 1 : 0);
      }
    }
  } catch {}
  addColumnSafe(db, 'milestones', 'target_weeks INTEGER NOT NULL DEFAULT 2');
  addColumnSafe(db, 'milestones', "title TEXT NOT NULL DEFAULT ''");
  addColumnSafe(db, 'milestones', "reward TEXT NOT NULL DEFAULT ''");
  addColumnSafe(db, 'milestones', 'claimed INTEGER NOT NULL DEFAULT 0');
  try {
    db.exec('UPDATE milestones SET target_weeks = MAX(1, CAST(ROUND(target_days / 7.0) AS INTEGER)) WHERE target_weeks = 2 AND target_days IS NOT NULL AND target_days > 0;');
  } catch {}

  // feed_events
  addColumnSafe(db, 'feed_events', "target_id TEXT NOT NULL DEFAULT ''");
  addColumnSafe(db, 'feed_events', "habit_id TEXT NOT NULL DEFAULT ''");
  addColumnSafe(db, 'feed_events', "checkin_id TEXT NOT NULL DEFAULT ''");
  addColumnSafe(db, 'feed_events', "text TEXT NOT NULL DEFAULT ''");
  addColumnSafe(db, 'feed_events', "photo_url TEXT NOT NULL DEFAULT ''");
  addColumnSafe(db, 'feed_events', 'resolved INTEGER NOT NULL DEFAULT 0');
  addColumnSafe(db, 'feed_events', "created_at TEXT NOT NULL DEFAULT ''");

  const cfg = db.prepare('SELECT * FROM match_config WHERE id = 1').get();
  if (!cfg) {
    seedDemoData(db);
  } else {
    // Backfill essential match_config fields on migrated legacy DBs
    const currentWeek = getWeekStart(formatDateLocal(new Date()));
    if (!cfg.season_start_week) {
      db.prepare('UPDATE match_config SET season_start_week = ? WHERE id = 1').run(currentWeek);
    }
    if (!cfg.invite_code) {
      db.prepare('UPDATE match_config SET invite_code = ? WHERE id = 1').run(`RIVAL-${crypto.randomBytes(3).toString('hex').toUpperCase()}`);
    }
    if (!cfg.vapid_public_key || !cfg.vapid_private_key_pem) {
      const vapid = generateVapidKeys();
      db.prepare('UPDATE match_config SET vapid_public_key = ?, vapid_private_key_pem = ? WHERE id = 1')
        .run(vapid.publicKey, vapid.privateKeyPem);
    }
    // Ensure duo_world row exists on migrated DBs
    const dw = db.prepare('SELECT id FROM duo_world WHERE id = 1').get();
    if (!dw) {
      db.prepare('INSERT OR IGNORE INTO duo_world (id) VALUES (1)').run();
    }
    // Ensure BOTH p1 and p2 player rows & avatar loadouts exist on migrated DBs
    const defaults = [
      ['p1', 'Hugo', 'c_blue', '#3B82F6'],
      ['p2', 'Luis', 'c_orange', '#F97316'],
    ];
    for (const [pid, defName, defColId, defHex] of defaults) {
      const p = db.prepare('SELECT id, avatar_loadout_json FROM players WHERE id = ?').get(pid);
      if (!p) {
        db.prepare(`
          INSERT OR IGNORE INTO players (id, name, color_id, color, avatar_loadout_json)
          VALUES (?, ?, ?, ?, ?)
        `).run(pid, defName, defColId, defHex, JSON.stringify(defaultAvatarLoadout(pid)));
      } else if (!p.avatar_loadout_json) {
        db.prepare('UPDATE players SET avatar_loadout_json = ? WHERE id = ?')
          .run(JSON.stringify(defaultAvatarLoadout(pid)), pid);
      }
    }
  }

  return db;
}

function clearDynamicTables(db) {
  db.exec(`
    DELETE FROM checkins;
    DELETE FROM double_downs;
    DELETE FROM feed_events;
    DELETE FROM weeks;
    DELETE FROM milestones;
    DELETE FROM habits;
    DELETE FROM temp_island_sessions;
  `);
}

export function seedDemoData(db, now = new Date()) {
  const existingCfg = db.prepare('SELECT invite_code, vapid_public_key, vapid_private_key_pem FROM match_config WHERE id = 1').get();
  const vapid = existingCfg
    ? { publicKey: existingCfg.vapid_public_key, privateKeyPem: existingCfg.vapid_private_key_pem }
    : generateVapidKeys();
  const inviteCode = existingCfg?.invite_code || `RIVAL-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

  const todayStr = formatDateLocal(now);
  const currentWeek = getWeekStart(todayStr);
  const seasonStart = addDays(currentWeek, -21);
  const nowIso = now.toISOString();
  const autoSeason = getAutoSeasonForWeek(currentWeek);

  clearDynamicTables(db);
  db.exec('DELETE FROM players; DELETE FROM match_config; DELETE FROM duo_world;');

  db.prepare(`
    INSERT INTO match_config (id, invite_code, season_num, season_start_week, weekly_base_budget, transfer_window_open, season_theme, vapid_public_key, vapid_private_key_pem)
    VALUES (1, ?, 1, ?, 40, 0, 'auto', ?, ?)
  `).run(inviteCode, seasonStart, vapid.publicKey, vapid.privateKeyPem);

  const defaultOwned = JSON.stringify(['roof_default', 'bal_default', 'rock_default', 'wat_default']);
  const defaultEquipped = JSON.stringify({ roof: 'roof_default', balloon: 'bal_default', rock: 'rock_default', water: 'wat_default' });

  // Demo starts with basic avatars + only the Lighthouse lantern unlocked so all other slots remain empty to unlock!
  const p1Avatar = defaultAvatarLoadout('p1');
  p1Avatar.heldItemId = 'av_held_brass_lantern';
  const p2Avatar = defaultAvatarLoadout('p2');
  p2Avatar.heldItemId = 'av_held_brass_lantern';

  db.prepare(`
    INSERT INTO players (id, name, color_id, color, title_id, dewdrops, chest_keys, last_chest_key_date, placed_decor_json, chest_unlocks_json, owned_variants_json, equipped_variants_json, approved_season, avatar_loadout_json, avatar_unlocks_json, completed_treks, summit_claimed_week, personal_season_decor_json)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, 2, '', '[]')
  `).run(
    'p1',
    'Hugo',
    'c_blue',
    '#3B82F6',
    't_architect',
    85,
    1,
    '',
    JSON.stringify(['d_mailbox', 'd_fountain']),
    JSON.stringify(['d_mailbox', 'd_fountain']),
    defaultOwned,
    defaultEquipped,
    JSON.stringify(p1Avatar),
    JSON.stringify(['av_held_brass_lantern', 'av_head_cap'])
  );

  db.prepare(`
    INSERT INTO players (id, name, color_id, color, title_id, dewdrops, chest_keys, last_chest_key_date, placed_decor_json, chest_unlocks_json, owned_variants_json, equipped_variants_json, approved_season, avatar_loadout_json, avatar_unlocks_json, completed_treks, summit_claimed_week, personal_season_decor_json)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, 2, '', '[]')
  `).run(
    'p2',
    'Luis',
    'c_coral',
    '#F97316',
    't_vibe',
    95,
    1,
    '',
    JSON.stringify(['d_balloon', 'd_mailbox']),
    JSON.stringify(['d_mailbox', 'd_balloon', 't_vibe']),
    defaultOwned,
    defaultEquipped,
    JSON.stringify(p2Avatar),
    JSON.stringify(['av_held_brass_lantern', 'av_head_cap'])
  );

  // Exact 40/40 base points/week for both Hugo (p1) and Luis (p2) + Stretch Targets on countable habits!
  const habits = [
    ['h_shared_gym', 'shared', 'Workout / Gym', '🏋️', '#FF5E7A', 'check', 'weekly', 3, 1, 0, '', 3],
    ['h_shared_steps', 'shared', '10,000 Steps', '👟', '#3FB8FF', 'numeric', 'daily', 7, 10000, 18000, 'steps', 2],
    ['h_p1_study', 'p1', 'Study 20 min', '📚', '#FFB547', 'numeric', 'daily', 7, 20, 60, 'min', 1],
    ['h_p1_scroll', 'p1', 'No Scrolling 10pm+', '📵', '#8C6CFF', 'avoid', 'weekly', 5, 1, 0, '', 2],
    ['h_p2_read', 'p2', 'Read 10 Pages', '📖', '#B15CFF', 'numeric', 'daily', 7, 10, 50, 'pages', 1],
    ['h_p2_sugar', 'p2', 'No Sugary Snacks', '🥗', '#3DCB7A', 'avoid', 'weekly', 5, 1, 0, '', 2],
  ];

  const insHabit = db.prepare(`
    INSERT INTO habits (id, owner_id, title, emoji, accent, kind, cadence, target_count, target_value, stretch_value, unit, difficulty, active, approval_status, proposed_by, effective_from, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 'approved', 'p1', '', ?)
  `);
  for (const h of habits) {
    insHabit.run(...h, nowIso);
  }

  const wagers = [
    'Specialty flat whites ☕',
    'Loser picks Friday lunch 🍜',
    'Dramatic concession voice note 🎤',
    'Post-run smoothies 🥤',
  ];
  const quests = ['clean_sweep', 'shared_dominance', 'hat_trick', 'high_roller'];
  const insWeek = db.prepare(`
    INSERT INTO weeks (week_start, season_num, week_in_season, wager, wager_paid, quest_id)
    VALUES (?, 1, ?, ?, ?, ?)
  `);
  const weekStarts = [];
  for (let i = 0; i < 4; i++) {
    const ws = addDays(seasonStart, i * 7);
    weekStarts.push(ws);
    insWeek.run(ws, i + 1, wagers[i], i < 2 ? 1 : 0, quests[i]);
  }

  const insChk = db.prepare(`
    INSERT INTO checkins (id, habit_id, player_id, date_str, status, numeric_value, note, photo_url, logged_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, '', ?)
  `);
  let seq = 1;
  let lastP1GymCheckinId = '';
  let lastP2StepsCheckinId = '';

  for (let w = 0; w < 4; w++) {
    const ws = weekStarts[w];
    for (let di = 0; di < 7; di++) {
      const ds = addDays(ws, di);
      if (ds > todayStr) continue;
      const ts = `${ds}T18:30:00.000Z`;
      if (ds !== todayStr) {
        if ((w === 0 && [0, 2, 4].includes(di)) || (w === 1 && [0, 3, 5].includes(di)) || (w === 2 && [0, 2, 4].includes(di)) || (w === 3 && [0, 2].includes(di))) {
          const cid = `c_${seq++}`;
          lastP1GymCheckinId = cid;
          insChk.run(cid, 'h_shared_gym', 'p1', ds, 'completed', 1, 'Leg day', ts);
        }
        // Keep last 4 days intact so Demo shows a thriving bridge + docked Temporary Island
        if (!(w === 1 && di === 6) && !(w === 0 && di === 5)) {
          const stepVal = (w === 2 && di === 2) ? 18600 : 10800; // Includes a Stretch hit!
          insChk.run(`c_${seq++}`, 'h_shared_steps', 'p1', ds, 'completed', stepVal, '', ts);
        }
        if (!(w === 1 && di === 4)) {
          const studyVal = (w === 3 && di === 1) ? 65 : 25;
          insChk.run(`c_${seq++}`, 'h_p1_study', 'p1', ds, 'completed', studyVal, '', ts);
        }
        if ([0, 1, 2, 3, 4].includes(di) && !(w === 1 && di === 3)) {
          insChk.run(`c_${seq++}`, 'h_p1_scroll', 'p1', ds, 'completed', 1, '', ts);
        }

        if ((w === 0 && [1, 3, 5].includes(di)) || (w === 1 && [0, 2, 4].includes(di)) || (w === 2 && [1, 3, 5].includes(di)) || (w === 3 && [0, 2].includes(di))) {
          insChk.run(`c_${seq++}`, 'h_shared_gym', 'p2', ds, 'completed', 1, '5k tempo', ts);
        }
        if (!(w === 0 && di === 6) && !(w === 2 && di === 4)) {
          const stepVal2 = (w === 2 && di === 2) ? 19100 : 11300;
          insChk.run(`c_${seq++}`, 'h_shared_steps', 'p2', ds, 'completed', stepVal2, '', ts);
        }
        if (!(w === 0 && di === 3)) {
          insChk.run(`c_${seq++}`, 'h_p2_read', 'p2', ds, 'completed', 15, '', ts);
        }
        if ([0, 1, 2, 3, 5].includes(di) && !(w === 2 && di === 5)) {
          insChk.run(`c_${seq++}`, 'h_p2_sugar', 'p2', ds, 'completed', 1, '', ts);
        }
      } else {
        insChk.run(`c_${seq++}`, 'h_p1_study', 'p1', ds, 'completed', 20, 'Morning flashcards', nowIso);
        const cid2 = `c_${seq++}`;
        lastP2StepsCheckinId = cid2;
        insChk.run(cid2, 'h_shared_steps', 'p2', ds, 'completed', 11420, 'Lunch walk crushed it', nowIso);
        insChk.run(`c_${seq++}`, 'h_p2_read', 'p2', ds, 'completed', 18, 'Two chapters', nowIso);
      }
    }
  }

  // Seed Duo World with Lighthouse complete, Timber Boatyard active, and a live Seasonal Temporary Island!
  db.prepare(`
    INSERT INTO duo_world (
      id, pause_active, pause_requested_by, paused_dates_json,
      bonus_duo_coins, spent_duo_coins, bonus_materials, spent_materials,
      rare_materials, spent_rare_materials, spent_keystones,
      active_monument_id, completed_monuments_json, monument_progress_json,
      shared_owned_decor_json, shared_placed_decor_json,
      active_blessing_json, weekly_duel_winner_id, weekly_duel_week, manual_crack_offset
    ) VALUES (
      1, 0, '', '[]',
      45, 0, 0, 50,
      3, 0, 0,
      'm_boatyard', '["m_lighthouse"]',
      '{"m_lighthouse":{"materialsPaid":50,"keystonesPaid":0,"rareMaterialsPaid":0,"stageCompleted":3},"m_boatyard":{"materialsPaid":45,"keystonesPaid":1,"rareMaterialsPaid":2,"stageCompleted":1}}',
      '["sd_campfire"]',
      '[{"id":"sd_campfire","x":50,"y":62}]',
      '', '', '', 0
    )
  `).run();

  // Seed a live 72h Seasonal Temporary Island for the current week so players can try excavation, shop & mini-game immediately
  const grid = generateExcavationGrid(`demo-${currentWeek}-${autoSeason.id}`);
  const expiresAt = new Date(now.getTime() + 56 * 3600000).toISOString();
  db.prepare(`
    INSERT INTO temp_island_sessions (
      id, week_start, season_id, docked_at, expires_at, grid_json,
      shovels_p1, shovels_p2, shovels_last_grant_date, bought_shop_ids_json,
      minigame_p1_score, minigame_p2_score, minigame_settled, blessing_claimed
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, '[]', NULL, NULL, 0, 0)
  `).run(
    uid('ti'),
    currentWeek,
    autoSeason.id,
    nowIso,
    expiresAt,
    JSON.stringify(grid),
    BASE_SHOVELS_PER_DAY + 1,
    BASE_SHOVELS_PER_DAY + 1,
    todayStr
  );

  const insDD = db.prepare(`
    INSERT INTO double_downs (id, habit_id, player_id, week_start, date_str, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  insDD.run(uid('dd'), 'h_shared_steps', 'p1', weekStarts[0], weekStarts[0], nowIso);
  insDD.run(uid('dd'), 'h_shared_steps', 'p2', weekStarts[1], weekStarts[1], nowIso);
  insDD.run(uid('dd'), 'h_shared_steps', 'p1', weekStarts[2], weekStarts[2], nowIso);

  const insMs = db.prepare(`
    INSERT INTO milestones (id, target_weeks, title, reward, claimed) VALUES (?, ?, ?, ?, ?)
  `);
  insMs.run(uid('ms'), 2, '2-Week Bridge', 'Specialty coffee & pastries together ☕', 1);
  insMs.run(uid('ms'), 4, '4-Week Bridge', 'Celebration dinner on the city 🍽️', 0);
  insMs.run(uid('ms'), 8, '8-Week Bridge', 'Weekend day trip adventure 🏔️', 0);

  const insFeed = db.prepare(`
    INSERT INTO feed_events (id, type, actor_id, target_id, habit_id, checkin_id, text, photo_url, resolved, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, '', ?, ?)
  `);
  const ago = (mins) => new Date(now.getTime() - mins * 60000).toISOString();
  insFeed.run('f_proof_1', 'proof_request', 'p2', 'p1', 'h_shared_gym', lastP1GymCheckinId, "Pics or it didn't happen! Show me that leg-day proof 💪", 0, ago(14));
  insFeed.run('f_chk_2', 'checkin', 'p2', '', 'h_shared_steps', lastP2StepsCheckinId, 'Lunch walk crushed it — 11,420 steps!', 0, ago(42));
  insFeed.run('f_chat_1', 'banter', 'p2', 'p1', '', '', 'Come visit the Shared Island & dig! 😜', 0, ago(48));
  insFeed.run('f_chk_1', 'checkin', 'p1', '', 'h_p1_study', '', 'Morning flashcards done!', 0, ago(115));
}

export function seedFreshData(db, now = new Date()) {
  const todayStr = formatDateLocal(now);
  const currentWeek = getWeekStart(todayStr);
  const nowIso = now.toISOString();
  const autoSeason = getAutoSeasonForWeek(currentWeek);

  clearDynamicTables(db);

  db.prepare(`
    UPDATE match_config
    SET season_num = 1, season_start_week = ?, transfer_window_open = 1, season_theme = 'auto'
    WHERE id = 1
  `).run(currentWeek);

  const defaultOwned = JSON.stringify(['roof_default', 'bal_default', 'rock_default', 'wat_default']);
  const defaultEquipped = JSON.stringify({ roof: 'roof_default', balloon: 'bal_default', rock: 'rock_default', water: 'wat_default' });

  // Very basic starter avatars — ALL 6 extra slots start completely empty!
  for (const pid of ['p1', 'p2']) {
    db.prepare(`
      UPDATE players
      SET title_id = 't_rookie', dewdrops = 0, chest_keys = 0, last_chest_key_date = '', last_weekly_chest_week = '',
          placed_decor_json = '[]', chest_unlocks_json = '[]',
          owned_variants_json = ?, equipped_variants_json = ?, approved_season = 1,
          avatar_loadout_json = ?, avatar_unlocks_json = '[]',
          completed_treks = 0, summit_claimed_week = '', personal_season_decor_json = '[]'
      WHERE id = ?
    `).run(defaultOwned, defaultEquipped, JSON.stringify(defaultAvatarLoadout(pid)), pid);
  }

  db.prepare(`
    INSERT OR REPLACE INTO duo_world (
      id, pause_active, pause_requested_by, paused_dates_json,
      bonus_duo_coins, spent_duo_coins, bonus_materials, spent_materials,
      rare_materials, spent_rare_materials, spent_keystones,
      active_monument_id, completed_monuments_json, monument_progress_json,
      shared_owned_decor_json, shared_placed_decor_json,
      active_blessing_json, weekly_duel_winner_id, weekly_duel_week, manual_crack_offset
    ) VALUES (
      1, 0, '', '[]',
      0, 0, 0, 0,
      0, 0, 0,
      'm_lighthouse', '[]', '{}',
      '["sd_campfire"]', '[]',
      '', '', '', 0
    )
  `).run();

  const habits = [
    ['h_shared_gym', 'shared', 'Workout / Gym', '🏋️', '#FF5E7A', 'check', 'weekly', 3, 1, 0, '', 3],
    ['h_shared_steps', 'shared', '10,000 Steps', '👟', '#3FB8FF', 'numeric', 'daily', 7, 10000, 18000, 'steps', 2],
    ['h_p1_study', 'p1', 'Study 20 min', '📚', '#FFB547', 'numeric', 'daily', 7, 20, 60, 'min', 1],
    ['h_p1_scroll', 'p1', 'No Scrolling 10pm+', '📵', '#8C6CFF', 'avoid', 'weekly', 5, 1, 0, '', 2],
    ['h_p2_read', 'p2', 'Read 10 Pages', '📖', '#B15CFF', 'numeric', 'daily', 7, 10, 50, 'pages', 1],
    ['h_p2_sugar', 'p2', 'No Sugary Snacks', '🥗', '#3DCB7A', 'avoid', 'weekly', 5, 1, 0, '', 2],
  ];
  const insHabit = db.prepare(`
    INSERT INTO habits (id, owner_id, title, emoji, accent, kind, cadence, target_count, target_value, stretch_value, unit, difficulty, active, approval_status, proposed_by, effective_from, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 'approved', 'p1', '', ?)
  `);
  for (const h of habits) {
    insHabit.run(...h, nowIso);
  }

  db.prepare(`
    INSERT INTO weeks (week_start, season_num, week_in_season, wager, wager_paid, quest_id)
    VALUES (?, 1, 1, 'Loser buys coffee ☕', 0, ?)
  `).run(currentWeek, pickQuestForWeek(currentWeek).id);

  db.prepare(`
    INSERT INTO milestones (id, target_weeks, title, reward, claimed) VALUES (?, 4, '4-Week Bridge', 'Celebration dinner 🍽️', 0)
  `).run(uid('ms'));

  db.prepare(`
    INSERT INTO feed_events (id, type, actor_id, target_id, habit_id, checkin_id, text, photo_url, resolved, created_at)
    VALUES (?, 'system', 'p1', '', '', '', 'Season 1 Day 1 kicked off! Complete duo habits together for 5 days to build your bridge 🌉', '', 0, ?)
  `).run(uid('f'), nowIso);
}
