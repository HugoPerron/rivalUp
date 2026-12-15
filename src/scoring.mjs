/**
 * RivalUp Twin Islands — Pure Scoring, Rules, Living Island, Prestige Achievements & Heatmap Engine.
 * Zero external dependencies. Deterministic, transparent, and shared between server & tests.
 */

export const DIFFICULTY_POINTS = { 1: 1, 2: 2, 3: 3 };
export const DIFFICULTY_LABELS = { 1: 'Easy', 2: 'Medium', 3: 'Hard' };

export const SHARED_BONUS_POINTS = 1;
export const HOT_STREAK_BONUS_POINTS = 1;
export const HOT_STREAK_MIN_DAYS = 3;
export const DOUBLE_DOWN_WIN_MULT = 4;
export const DOUBLE_DOWN_LOSS_MULT = -2;
export const DOUBLE_DOWN_WEEKLY_TOKENS = 1;
export const PROOF_CHALLENGE_WEEKLY_TOKENS = 3;
export const SIDE_QUEST_BONUS_POINTS = 4;
export const DUO_FLAME_THRESHOLD_RATIO = 0.75;
export const GRACE_PERIOD_NOON_HOUR = 12;
export const LUCKY_JACKPOT_CHANCE = 0.04;

export const MYSTERY_QUESTS = [
  {
    id: 'clean_sweep',
    title: 'Clean Sweep',
    emoji: '🧹',
    description: 'Complete 100% of your daily habits on any single day this week.',
    bonus: SIDE_QUEST_BONUS_POINTS,
  },
  {
    id: 'shared_dominance',
    title: 'Head-to-Head Hero',
    emoji: '⚔️',
    description: 'Log at least 4 shared habit check-ins across the week.',
    bonus: SIDE_QUEST_BONUS_POINTS,
  },
  {
    id: 'hat_trick',
    title: 'Double Flame',
    emoji: '🔥',
    description: 'Reach a 3+ day streak on at least 2 different habits this week.',
    bonus: SIDE_QUEST_BONUS_POINTS,
  },
  {
    id: 'high_roller',
    title: 'High Roller',
    emoji: '🎲',
    description: 'Commit to a weekly Double Down bet and hit all 7 days.',
    bonus: SIDE_QUEST_BONUS_POINTS,
  },
  {
    id: 'weekend_warrior',
    title: 'Weekend Warrior',
    emoji: '🛡️',
    description: 'Score at least 8 base points across Saturday and Sunday.',
    bonus: SIDE_QUEST_BONUS_POINTS,
  },
];

export const BUILD_TIERS = [
  { name: 'Seedling Sign', need: 0 },
  { name: 'Camp Tent', need: 1 },
  { name: 'Cottage', need: 4 },
  { name: 'Windmill', need: 8 },
  { name: 'Castle', need: 13 },
];

export const BASIC_COLORS = [
  { id: 'c_blue', name: 'Ocean Blue', hex: '#3B82F6', gradient: null, rarity: 'common', source: 'free' },
  { id: 'c_coral', name: 'Sunset Coral', hex: '#F97316', gradient: null, rarity: 'common', source: 'free' },
  { id: 'c_teal', name: 'Lagoon Teal', hex: '#0F8B8D', gradient: null, rarity: 'common', source: 'free' },
  { id: 'c_rose', name: 'Berry Rose', hex: '#EC4899', gradient: null, rarity: 'common', source: 'free' },
  { id: 'c_violet', name: 'Grape Violet', hex: '#7C3AED', gradient: null, rarity: 'common', source: 'free' },
  { id: 'c_emerald', name: 'Forest Mint', hex: '#10B981', gradient: null, rarity: 'common', source: 'free' },
  { id: 'c_amber', name: 'Golden Sun', hex: '#D97706', gradient: null, rarity: 'common', source: 'free' },
];

export const PRESTIGE_COLORS = [
  {
    id: 'p_gold',
    name: 'Gold Foil',
    hex: '#D97706',
    gradient: 'linear-gradient(135deg,#F59E0B,#FDE047,#B45309)',
    rarity: 'epic',
    source: 'merit',
    reqLabel: 'Win 2+ weekly crowns',
    check: (m) => m.weeksWon >= 2,
    progress: (m) => ({ cur: Math.min(m.weeksWon, 2), target: 2 }),
  },
  {
    id: 'p_aurora',
    name: 'Aurora Borealis',
    hex: '#0EA5E9',
    gradient: 'linear-gradient(135deg,#06B6D4,#6366F1,#A855F7)',
    rarity: 'mythic',
    source: 'merit',
    reqLabel: 'Reach a 14-day active streak',
    check: (m) => m.bestStreak >= 14,
    progress: (m) => ({ cur: Math.min(m.bestStreak, 14), target: 14 }),
  },
  {
    id: 'p_obsidian',
    name: 'Obsidian Ember',
    hex: '#1E293B',
    gradient: 'linear-gradient(135deg,#0F172A,#991B1B,#F97316)',
    rarity: 'epic',
    source: 'merit',
    reqLabel: 'Land 3 Double Down bets',
    check: (m) => m.doubleDownsWon >= 3,
    progress: (m) => ({ cur: Math.min(m.doubleDownsWon, 3), target: 3 }),
  },
  {
    id: 'p_sakura',
    name: 'Sakura Prism',
    hex: '#DB2777',
    gradient: 'linear-gradient(135deg,#F472B6,#C084FC,#38BDF8)',
    rarity: 'mythic',
    source: 'merit',
    reqLabel: 'Reach a 4-week Duo Bridge streak',
    check: (m) => m.duoBestStreak >= 4,
    progress: (m) => ({ cur: Math.min(m.duoBestStreak, 4), target: 4 }),
  },
];

export const TITLES = [
  { id: 't_rookie', name: 'Day-One Rookie', rarity: 'common', source: 'free', reqLabel: 'Starter title', check: () => true },
  { id: 't_neighbor', name: 'Island Neighbor', rarity: 'common', source: 'free', reqLabel: 'Starter title', check: () => true },
  { id: 't_vibe', name: 'Chief Vibes Officer', rarity: 'rare', source: 'chest', reqLabel: 'Daily Chest drop' },
  { id: 't_ghost', name: 'Midnight Grinder', rarity: 'epic', source: 'chest', reqLabel: 'Rare Daily Chest drop' },
  {
    id: 't_weedfree',
    name: 'Weed-Free Legend',
    rarity: 'rare',
    source: 'merit',
    reqLabel: 'Finish a completed week with 0 missed daily habits',
    check: (m) => m.cleanWeeks >= 1,
    progress: (m) => ({ cur: Math.min(m.cleanWeeks, 1), target: 1 }),
  },
  {
    id: 't_menace',
    name: 'Certified Menace',
    rarity: 'rare',
    source: 'merit',
    reqLabel: 'Win a weekly match by 10+ points',
    check: (m) => m.maxWinMargin >= 10,
    progress: (m) => ({ cur: Math.min(m.maxWinMargin, 10), target: 10 }),
  },
  {
    id: 't_ironwill',
    name: 'Iron Will',
    rarity: 'rare',
    source: 'merit',
    reqLabel: 'Hold strong on 10+ Avoid habits',
    check: (m) => m.avoidHeld >= 10,
    progress: (m) => ({ cur: Math.min(m.avoidHeld, 10), target: 10 }),
  },
  {
    id: 't_receipts',
    name: 'Receipt Collector',
    rarity: 'rare',
    source: 'merit',
    reqLabel: 'Verify 3+ proof challenges',
    check: (m) => m.proofsVerified >= 3,
    progress: (m) => ({ cur: Math.min(m.proofsVerified, 3), target: 3 }),
  },
  {
    id: 't_architect',
    name: 'Bridge Architect',
    rarity: 'epic',
    source: 'merit',
    reqLabel: 'Hit a 3-week Duo Flame Bridge streak',
    check: (m) => m.duoBestStreak >= 3,
    progress: (m) => ({ cur: Math.min(m.duoBestStreak, 3), target: 3 }),
  },
  {
    id: 't_degenerate',
    name: 'Double-Down Degenerate',
    rarity: 'epic',
    source: 'merit',
    reqLabel: 'Win 3 Double Down bets',
    check: (m) => m.doubleDownsWon >= 3,
    progress: (m) => ({ cur: Math.min(m.doubleDownsWon, 3), target: 3 }),
  },
  {
    id: 't_machine',
    name: 'No-Excuses Machine',
    rarity: 'mythic',
    source: 'merit',
    reqLabel: 'Reach a 14-day active streak',
    check: (m) => m.bestStreak >= 14,
    progress: (m) => ({ cur: Math.min(m.bestStreak, 14), target: 14 }),
  },
  {
    id: 't_tyrant',
    name: 'Season Tyrant',
    rarity: 'mythic',
    source: 'merit',
    reqLabel: 'Win 3+ weekly crowns',
    check: (m) => m.weeksWon >= 3,
    progress: (m) => ({ cur: Math.min(m.weeksWon, 3), target: 3 }),
  },
];

export const ISLAND_DECOR = [
  { id: 'd_mailbox', name: 'Mailbox', rarity: 'common', source: 'chest', desc: 'Letters & banter from your rival.' },
  { id: 'd_lantern', name: 'Campfire Lantern', rarity: 'common', source: 'chest', desc: 'Warm glow along your island path.' },
  { id: 'd_balloon', name: 'Hot-Air Balloon', rarity: 'rare', source: 'chest', desc: 'Floats lazily above your island.' },
  { id: 'd_fountain', name: 'Wishing Fountain', rarity: 'epic', source: 'chest', desc: 'Sparkling stone centerpiece.' },
  { id: 'd_sakura_arch', name: 'Blossom Arch', rarity: 'epic', source: 'chest', desc: 'Petal-covered island gateway.' },
  { id: 'd_observatory', name: 'Star Observatory', rarity: 'mythic', source: 'jackpot', desc: 'Ultra-rare 4% Daily Chest jackpot!' },
  {
    id: 'd_rainbow',
    name: 'Rainbow Arch',
    rarity: 'mythic',
    source: 'merit',
    desc: 'Spans your entire sky.',
    reqLabel: '4-week Duo Flame Bridge streak',
    check: (m) => m.duoBestStreak >= 4,
    progress: (m) => ({ cur: Math.min(m.duoBestStreak, 4), target: 4 }),
  },
  {
    id: 'd_lighthouse',
    name: 'Golden Lighthouse',
    rarity: 'mythic',
    source: 'merit',
    desc: 'Shines a rotating golden beam.',
    reqLabel: 'Win 3+ weekly crowns',
    check: (m) => m.weeksWon >= 3,
    progress: (m) => ({ cur: Math.min(m.weeksWon, 3), target: 3 }),
  },
  {
    id: 'd_waterfall',
    name: 'Floating Waterfall',
    rarity: 'mythic',
    source: 'merit',
    desc: 'Cascades off the edge of your island.',
    reqLabel: '14-day active streak',
    check: (m) => m.bestStreak >= 14,
    progress: (m) => ({ cur: Math.min(m.bestStreak, 14), target: 14 }),
  },
];

export const ISLAND_VARIANTS = {
  roof: [
    { id: 'roof_default', name: 'Signature Color', cost: 0, value: null },
    { id: 'roof_terracotta', name: 'Terracotta', cost: 35, value: '#E07A5F' },
    { id: 'roof_sage', name: 'Sage Slate', cost: 35, value: '#4D9078' },
    { id: 'roof_midnight', name: 'Midnight Navy', cost: 55, value: '#1E3A5F' },
    { id: 'roof_gold', name: 'Gilded Gold', cost: 110, value: '#EAB308' },
  ],
  balloon: [
    { id: 'bal_default', name: 'Coral & Gold', cost: 0, value: ['#F4849F', '#FBD98C'] },
    { id: 'bal_mint', name: 'Mint & Sky', cost: 30, value: ['#34D399', '#93C5FD'] },
    { id: 'bal_lavender', name: 'Lavender Dream', cost: 30, value: ['#A78BFA', '#F9A8D4'] },
    { id: 'bal_fire', name: 'Ember Blaze', cost: 50, value: ['#EF4444', '#FBBF24'] },
  ],
  rock: [
    { id: 'rock_default', name: 'Warm Sandstone', cost: 0, value: ['#B48B6B', '#9F7759'] },
    { id: 'rock_slate', name: 'Nordic Slate', cost: 45, value: ['#94A3B8', '#64748B'] },
    { id: 'rock_quartz', name: 'Rose Quartz', cost: 65, value: ['#D6A2AD', '#B37A88'] },
    { id: 'rock_obsidian', name: 'Volcanic Basalt', cost: 90, value: ['#475569', '#1E293B'] },
  ],
  water: [
    { id: 'wat_default', name: 'Sky Crystal', cost: 0, value: '#9EDCF5' },
    { id: 'wat_lagoon', name: 'Lagoon Teal', cost: 35, value: '#5EEAD4' },
    { id: 'wat_starlight', name: 'Starlight Gold', cost: 75, value: '#FDE68A' },
  ],
};

// ---------- Date Helpers (YYYY-MM-DD in local time) ----------

export function formatDateLocal(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateLocal(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d, 12, 0, 0, 0);
}

export function addDays(dateStr, delta) {
  const d = parseDateLocal(dateStr);
  d.setDate(d.getDate() + delta);
  return formatDateLocal(d);
}

export function getWeekStart(dateStr) {
  const d = parseDateLocal(dateStr);
  const day = d.getDay();
  const offset = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + offset);
  return formatDateLocal(d);
}

export function getWeekDates(weekStart) {
  return Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
}

export function getDateEditability(dateStr, now = new Date()) {
  const todayStr = formatDateLocal(now);
  const yesterdayStr = addDays(todayStr, -1);

  if (dateStr === todayStr) {
    return { editable: true, reason: 'open_today', label: 'Open today' };
  }
  if (dateStr === yesterdayStr) {
    if (now.getHours() < GRACE_PERIOD_NOON_HOUR) {
      return { editable: true, reason: 'grace_period', label: 'Open until 12:00 PM' };
    }
    return { editable: false, reason: 'locked_noon', label: 'Locked at 12:00 PM' };
  }
  if (dateStr > todayStr) {
    return { editable: false, reason: 'future', label: 'Upcoming day' };
  }
  return { editable: false, reason: 'locked_past', label: 'Locked' };
}

export function habitAppliesToPlayer(habit, playerId) {
  return habit.owner_id === 'shared' || habit.owner_id === playerId;
}

export const WEEKLY_STREAK_BONUS_POINTS = 3;

// Every habit is worth difficulty x 7 per week when fully completed, regardless of cadence.
export function habitWeeklyBudget(habit) {
  const pts = DIFFICULTY_POINTS[habit.difficulty] || 1;
  return pts * 7;
}

// Weekly habit session payout (50/50 model):
// - Half the weekly value (difficulty x 7) is spread across sessions, rounded to the nearest 0.5.
// - The session that hits the target absorbs any rounding leftover AND earns the other half as a
//   completion bonus, so a full week is always exactly difficulty x 7.
// - Sessions beyond the target pay 0.
const roundHalf = (v) => Math.round(v * 2) / 2;
export function weeklySessionPoints(habit, sessionNumber) {
  const total = habitWeeklyBudget(habit);
  const target = Math.max(1, Number(habit.target_count || 1));
  if (sessionNumber < 1 || sessionNumber > target) return 0;
  const pool = total / 2;
  let per = roundHalf(pool / target);
  if (per * (target - 1) > pool) per = Math.floor((pool / target) * 2) / 2;
  if (sessionNumber < target) return per;
  return pool - per * (target - 1) + (total - pool);
}

// Daily countable habits (and cumulative weekly countable habits) earn half their points at >= 50%.
export const PARTIAL_CREDIT_RATIO = 0.5;

// A weekly numeric habit with target_count === 1 accumulates numeric_value across all days of the week
// (e.g., "Polish 30 minutes / week" -> 10 min Tue + 20 min Thu = 30/30 complete).
export function isCumulativeWeeklyHabit(habit) {
  return Boolean(
    habit &&
    habit.cadence === 'weekly' &&
    habit.kind === 'numeric' &&
    Math.max(1, Number(habit.target_count || 1)) === 1
  );
}

export function getWeeklyNumericTotal(habitId, playerId, weekStart, checkins) {
  const dates = new Set(getWeekDates(weekStart));
  let total = 0;
  for (const c of checkins) {
    if (
      c.habit_id === habitId &&
      c.player_id === playerId &&
      (c.status === 'progress' || c.status === 'completed') &&
      dates.has(c.date_str)
    ) {
      total += Math.max(0, Number(c.numeric_value || 0));
    }
  }
  return total;
}

export function weeklyTargetHitInWeek(habit, playerId, weekStart, checkins) {
  if (isCumulativeWeeklyHabit(habit)) {
    const targetVal = Math.max(1, Number(habit.target_value || 1));
    return getWeeklyNumericTotal(habit.id, playerId, weekStart, checkins) >= targetVal;
  }
  const dates = new Set(getWeekDates(weekStart));
  const target = Math.max(1, Number(habit.target_count || 1));
  let count = 0;
  for (const c of checkins) {
    if (c.habit_id === habit.id && c.player_id === playerId && c.status === 'completed' && dates.has(c.date_str)) count += 1;
  }
  return count >= target;
}

export function getDoubleDownStakes(difficulty) {
  const diffPts = DIFFICULTY_POINTS[difficulty] || 1;
  return {
    winBonus: diffPts * DOUBLE_DOWN_WIN_MULT,
    lossPenalty: diffPts * DOUBLE_DOWN_LOSS_MULT,
  };
}

export function isDoubleDownRevealed(weekStart, now = new Date()) {
  const todayStr = formatDateLocal(now);
  if (todayStr > weekStart) return true;
  if (todayStr === weekStart && now.getHours() >= GRACE_PERIOD_NOON_HOUR) return true;
  return false;
}

export function getDoubleDownLockInfo(targetWeekStart, now = new Date()) {
  const todayStr = formatDateLocal(now);
  const currentWeek = getWeekStart(todayStr);
  const nextWeek = addDays(currentWeek, 7);
  if (targetWeekStart === currentWeek) {
    if (todayStr === currentWeek && now.getHours() < GRACE_PERIOD_NOON_HOUR) {
      return { open: true, reason: 'monday_grace', label: 'Open until Mon 12:00 PM' };
    }
    return { open: false, reason: 'locked', label: 'Locked for this week' };
  }
  if (targetWeekStart === nextWeek) {
    return { open: true, reason: 'advance_commit', label: 'Open until Mon 12:00 PM' };
  }
  if (targetWeekStart > nextWeek) {
    return { open: false, reason: 'too_far', label: 'Opens next week' };
  }
  return { open: false, reason: 'past', label: 'Week already locked' };
}

export function calculatePlayerWeeklyBudget(habits, playerId, { includePending = false } = {}) {
  return habits
    .filter((h) => h.active && habitAppliesToPlayer(h, playerId) && (includePending || h.approval_status === 'approved'))
    .reduce((sum, h) => sum + habitWeeklyBudget(h), 0);
}

export function computeConsecutiveStreak(habitId, playerId, dateStr, completedSet) {
  let streak = 0;
  let cursor = dateStr;
  while (completedSet.has(`${habitId}|${playerId}|${cursor}`)) {
    streak += 1;
    cursor = addDays(cursor, -1);
    if (streak > 365) break;
  }
  return streak;
}

export function getQuestById(questId) {
  return MYSTERY_QUESTS.find((q) => q.id === questId) || MYSTERY_QUESTS[0];
}

export function pickQuestForWeek(weekStart) {
  const hash = weekStart.split('').reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 7);
  return MYSTERY_QUESTS[Math.abs(hash) % MYSTERY_QUESTS.length];
}

export function scorePlayerWeek({
  playerId,
  weekStart,
  habits,
  checkins,
  doubleDowns,
  questId,
  weeklyBaseBudget = 40,
  pausedDates = new Set(),
  now = new Date(),
}) {
  const weekDates = getWeekDates(weekStart);
  const weekDateSet = new Set(weekDates);
  const todayStr = formatDateLocal(now);
  const pausedSet = pausedDates instanceof Set ? pausedDates : new Set(pausedDates || []);

  const playerHabits = habits.filter(
    (h) => h.active && habitAppliesToPlayer(h, playerId) && h.approval_status === 'approved'
  );
  const habitById = new Map(playerHabits.map((h) => [h.id, h]));

  const completedSet = new Set();
  for (const c of checkins) {
    if (c.player_id === playerId && c.status === 'completed') {
      completedSet.add(`${c.habit_id}|${playerId}|${c.date_str}`);
    }
  }

  const weekCheckins = checkins
    .filter((c) => c.player_id === playerId && weekDateSet.has(c.date_str) && habitById.has(c.habit_id))
    .sort((a, b) => a.date_str.localeCompare(b.date_str));

  const weekDD = (doubleDowns || []).find((d) => d.player_id === playerId && d.week_start === weekStart) || null;

  const weeklyCompletionCounts = new Map();
  const weeklyNumericTotals = new Map();
  const weeklyStretchCounts = new Map();
  const perDay = {};
  for (const d of weekDates) {
    perDay[d] = {
      date: d,
      basePoints: 0,
      sharedBonus: 0,
      streakBonus: 0,
      stretchBonus: 0,
      doubleDownDelta: 0,
      totalPoints: 0,
      completedCount: 0,
      items: [],
    };
  }

  let basePoints = 0;
  let sharedBonus = 0;
  let streakBonus = 0;
  let stretchBonus = 0;
  let doubleDownDelta = 0;
  let sharedHabitsCompleted = 0;
  let doubleDownsWon = 0;
  let doubleDownsLost = 0;
  const habitsWith3DayStreakThisWeek = new Set();

  for (const c of weekCheckins) {
    const habit = habitById.get(c.habit_id);
    if (!habit) continue;

    // Cumulative weekly countable habit (e.g., "Polish 30 min / week", target_count === 1):
    // Sums daily numeric logs across the week. Earns 50% of weekly value at >= 50% and the rest at 100%.
    if (isCumulativeWeeklyHabit(habit)) {
      if (c.status !== 'progress' && c.status !== 'completed') continue;
      const loggedVal = Math.max(0, Number(c.numeric_value || 0));
      if (loggedVal <= 0) continue;

      const targetVal = Math.max(1, Number(habit.target_value || 1));
      const halfTarget = targetVal * PARTIAL_CREDIT_RATIO;
      const stretchVal = Number(habit.stretch_value || 0);
      const totalBudget = habitWeeklyBudget(habit);
      const halfPts = roundHalf(totalBudget / 2);
      const finishPts = totalBudget - halfPts;
      const isShared = habit.owner_id === 'shared';

      const prevTotal = weeklyNumericTotals.get(habit.id) || 0;
      const newTotal = prevTotal + loggedVal;
      weeklyNumericTotals.set(habit.id, newTotal);

      let earnedBase = 0;
      let earnedShared = 0;
      let earnedStreak = 0;
      let earnedStretch = 0;
      let stretchHit = false;
      const crossedHalf = prevTotal < halfTarget && newTotal >= halfTarget;
      const crossedFull = prevTotal < targetVal && newTotal >= targetVal;

      if (crossedHalf) earnedBase += halfPts;
      if (crossedFull) {
        earnedBase += finishPts;
        if (isShared) {
          earnedShared = SHARED_BONUS_POINTS;
          sharedHabitsCompleted += 1;
        }
        if (weeklyTargetHitInWeek(habit, playerId, addDays(weekStart, -7), checkins)) {
          earnedStreak = WEEKLY_STREAK_BONUS_POINTS;
        }
      }
      if (stretchVal > targetVal && prevTotal < stretchVal && newTotal >= stretchVal) {
        stretchHit = true;
        earnedStretch = 1;
      }

      const dayBucket = perDay[c.date_str];
      const earnedTotal = earnedBase + earnedShared + earnedStreak + earnedStretch;
      basePoints += earnedBase;
      sharedBonus += earnedShared;
      streakBonus += earnedStreak;
      stretchBonus += earnedStretch;

      dayBucket.basePoints += earnedBase;
      dayBucket.sharedBonus += earnedShared;
      dayBucket.streakBonus += earnedStreak;
      dayBucket.stretchBonus += earnedStretch;
      dayBucket.totalPoints += earnedTotal;
      if (crossedFull) dayBucket.completedCount += 1;

      if (earnedTotal > 0) {
        dayBucket.items.push({
          habitId: habit.id,
          title: crossedFull ? habit.title : `${habit.title} (½)`,
          kind: habit.kind,
          isShared,
          difficulty: habit.difficulty,
          basePoints: earnedBase,
          sharedBonus: earnedShared,
          streakBonus: earnedStreak,
          stretchBonus: earnedStretch,
          stretchHit,
          doubleDownDelta: 0,
          totalPoints: earnedTotal,
          streakLen: crossedFull ? 1 : 0,
          withinWeeklyCap: true,
          partial: !crossedFull,
          numericValue: loggedVal,
          weeklyTotal: newTotal,
          note: c.note,
          photoUrl: c.photo_url,
          checkinId: c.id,
        });
      }
      continue;
    }

    // Partial credit: daily countable habit logged at >= 50% of its goal earns half the points.
    if (
      c.status === 'progress' &&
      habit.kind === 'numeric' &&
      habit.cadence !== 'weekly' &&
      Number(c.numeric_value || 0) >= Number(habit.target_value || 1) * PARTIAL_CREDIT_RATIO
    ) {
      const partialPts = (DIFFICULTY_POINTS[habit.difficulty] || 1) * PARTIAL_CREDIT_RATIO;
      const bucket = perDay[c.date_str];
      basePoints += partialPts;
      bucket.basePoints += partialPts;
      bucket.totalPoints += partialPts;
      bucket.items.push({
        habitId: habit.id,
        title: `${habit.title} (½)`,
        kind: habit.kind,
        isShared: habit.owner_id === 'shared',
        difficulty: habit.difficulty,
        basePoints: partialPts,
        sharedBonus: 0,
        streakBonus: 0,
        stretchBonus: 0,
        stretchHit: false,
        doubleDownDelta: 0,
        totalPoints: partialPts,
        streakLen: 0,
        withinWeeklyCap: true,
        partial: true,
        numericValue: c.numeric_value,
        note: c.note,
        photoUrl: c.photo_url,
        checkinId: c.id,
      });
      continue;
    }
    if (c.status !== 'completed') continue;

    const diffPts = DIFFICULTY_POINTS[habit.difficulty] || 1;
    const isShared = habit.owner_id === 'shared';
    const dayBucket = perDay[c.date_str];

    let earnedBase = 0;
    let earnedShared = 0;
    let earnedStreak = 0;
    let earnedStretch = 0;
    let streakLen = 0;
    let withinWeeklyCap = true;
    let stretchHit = false;

    if (habit.cadence === 'weekly') {
      const prevCount = weeklyCompletionCounts.get(habit.id) || 0;
      const newCount = prevCount + 1;
      weeklyCompletionCounts.set(habit.id, newCount);
      const target = Math.max(1, Number(habit.target_count || 1));
      withinWeeklyCap = newCount <= target;
      if (withinWeeklyCap) {
        earnedBase = weeklySessionPoints(habit, newCount);
        if (isShared) earnedShared = SHARED_BONUS_POINTS;
      }
      // Weekly streak: no bonus in week 1; +3 every consecutive completed week from week 2 onward
      if (newCount === target && weeklyTargetHitInWeek(habit, playerId, addDays(weekStart, -7), checkins)) {
        earnedStreak = WEEKLY_STREAK_BONUS_POINTS;
      }
      streakLen = newCount;
    } else {
      earnedBase = diffPts;
      if (isShared) earnedShared = SHARED_BONUS_POINTS;
      streakLen = computeConsecutiveStreak(habit.id, playerId, c.date_str, completedSet);
      if (streakLen >= HOT_STREAK_MIN_DAYS) {
        earnedStreak = HOT_STREAK_BONUS_POINTS;
        habitsWith3DayStreakThisWeek.add(habit.id);
      }
    }

    // Optional countable habit stretch goal bonus (+1 pt, up to 2x per habit per week)
    const stretchVal = Number(habit.stretch_value || 0);
    if (habit.kind === 'numeric' && stretchVal > Number(habit.target_value || 0) && Number(c.numeric_value || 0) >= stretchVal) {
      stretchHit = true;
      const prevStretch = weeklyStretchCounts.get(habit.id) || 0;
      weeklyStretchCounts.set(habit.id, prevStretch + 1);
      if (prevStretch < 2) {
        earnedStretch = 1;
      }
    }

    if (isShared) sharedHabitsCompleted += 1;

    basePoints += earnedBase;
    sharedBonus += earnedShared;
    streakBonus += earnedStreak;
    stretchBonus += earnedStretch;

    dayBucket.basePoints += earnedBase;
    dayBucket.sharedBonus += earnedShared;
    dayBucket.streakBonus += earnedStreak;
    dayBucket.stretchBonus += earnedStretch;
    dayBucket.totalPoints += earnedBase + earnedShared + earnedStreak + earnedStretch;
    dayBucket.completedCount += 1;
    dayBucket.items.push({
      habitId: habit.id,
      title: habit.title,
      kind: habit.kind,
      isShared,
      difficulty: habit.difficulty,
      basePoints: earnedBase,
      sharedBonus: earnedShared,
      streakBonus: earnedStreak,
      stretchBonus: earnedStretch,
      stretchHit,
      doubleDownDelta: 0,
      totalPoints: earnedBase + earnedShared + earnedStreak + earnedStretch,
      streakLen,
      withinWeeklyCap,
      numericValue: c.numeric_value,
      note: c.note,
      photoUrl: c.photo_url,
      checkinId: c.id,
    });
  }

  // Weekly single-habit Double Down (bet on 1 daily habit for 7/7 Mon-Sun):
  // - Win (all non-paused required days fully completed): +4 Easy / +8 Med / +12 Hard (+difficulty * 4)
  // - Miss (any non-paused required day locks at next-day noon without completion): -2 / -4 / -6 (-difficulty * 2)
  // - Mutual Pause Pact days are excused; if all 7 days are paused, bet is void (0).
  const doubleDownStatuses = [];
  let doubleDown = null;
  if (weekDD) {
    const habit = habitById.get(weekDD.habit_id);
    if (habit && habit.cadence === 'daily') {
      const stakes = getDoubleDownStakes(habit.difficulty);
      const requiredDates = [];
      const days = weekDates.map((d) => {
        const paused = pausedSet.has(d);
        const notApplicable = Boolean(habit.effective_from && habit.effective_from > d);
        const completed = completedSet.has(`${habit.id}|${playerId}|${d}`);
        const editInfo = getDateEditability(d, now);
        const missed = !paused && !notApplicable && !completed && !editInfo.editable && d <= todayStr;
        if (!paused && !notApplicable) requiredDates.push(d);
        const state = paused ? 'paused' : notApplicable ? 'na' : completed ? 'completed' : missed ? 'missed' : 'pending';
        return { date: d, state };
      });

      const daysRequired = requiredDates.length;
      const daysCompleted = requiredDates.filter((d) => completedSet.has(`${habit.id}|${playerId}|${d}`)).length;
      const firstMissedDate = requiredDates.find((d) => {
        const completed = completedSet.has(`${habit.id}|${playerId}|${d}`);
        const editInfo = getDateEditability(d, now);
        return !completed && !editInfo.editable && d <= todayStr;
      });

      let status = 'pending';
      let delta = 0;
      if (daysRequired === 0) {
        status = 'void';
      } else if (firstMissedDate) {
        status = 'lost';
        delta = stakes.lossPenalty;
        doubleDownDelta += delta;
        doubleDownsLost = 1;
        if (perDay[firstMissedDate]) {
          perDay[firstMissedDate].doubleDownDelta += delta;
          perDay[firstMissedDate].totalPoints += delta;
        }
      } else if (daysCompleted === daysRequired) {
        status = 'won';
        delta = stakes.winBonus;
        doubleDownDelta += delta;
        doubleDownsWon = 1;
        const winDate = requiredDates[requiredDates.length - 1];
        if (perDay[winDate]) {
          perDay[winDate].doubleDownDelta += delta;
          perDay[winDate].totalPoints += delta;
        }
      }

      doubleDown = {
        ...weekDD,
        habitTitle: habit.title,
        habitEmoji: habit.emoji,
        difficulty: habit.difficulty,
        winBonus: stakes.winBonus,
        lossPenalty: stakes.lossPenalty,
        status,
        delta,
        daysCompleted,
        daysRequired,
        days,
        revealed: isDoubleDownRevealed(weekStart, now),
      };
      doubleDownStatuses.push(doubleDown);
    }
  }

  const quest = getQuestById(questId || pickQuestForWeek(weekStart).id);
  const questEval = evaluateMysteryQuest({
    quest,
    playerHabits,
    weekDates,
    perDay,
    completedSet,
    playerId,
    sharedHabitsCompleted,
    habitsWith3DayStreakCount: habitsWith3DayStreakThisWeek.size,
    doubleDownsWon,
  });

  const questBonus = questEval.completed ? quest.bonus : 0;
  const totalPoints = basePoints + sharedBonus + streakBonus + stretchBonus + doubleDownDelta + questBonus;

  const actualBudget = calculatePlayerWeeklyBudget(habits, playerId);
  const effectiveCap = Math.max(1, weeklyBaseBudget || actualBudget || 40);
  const duoThresholdPoints = Math.ceil(effectiveCap * DUO_FLAME_THRESHOLD_RATIO);
  const baseCompletionPct = Math.round((basePoints / effectiveCap) * 100);
  const hitDuoThreshold = basePoints >= duoThresholdPoints;

  return {
    playerId,
    weekStart,
    basePoints,
    sharedBonus,
    streakBonus,
    stretchBonus,
    doubleDownDelta,
    questBonus,
    totalPoints,
    weeklyBaseBudget: effectiveCap,
    actualLineupBudget: actualBudget,
    duoThresholdPoints,
    baseCompletionPct,
    hitDuoThreshold,
    sharedHabitsCompleted,
    doubleDownsUsed: doubleDown ? 1 : 0,
    doubleDownsRemaining: Math.max(0, DOUBLE_DOWN_WEEKLY_TOKENS - (doubleDown ? 1 : 0)),
    doubleDownsWon,
    doubleDownsLost,
    doubleDown,
    doubleDownStatuses,
    quest: { ...quest, ...questEval },
    perDay,
  };
}

function evaluateMysteryQuest({
  quest,
  playerHabits,
  weekDates,
  perDay,
  completedSet,
  playerId,
  sharedHabitsCompleted,
  habitsWith3DayStreakCount,
  doubleDownsWon,
}) {
  switch (quest.id) {
    case 'clean_sweep': {
      const dailyHabits = playerHabits.filter((h) => h.cadence === 'daily');
      if (dailyHabits.length === 0) {
        return { completed: false, progress: 0, target: 1, label: 'Add a daily habit first' };
      }
      let bestDay = 0;
      let swept = false;
      for (const d of weekDates) {
        const done = dailyHabits.filter((h) => completedSet.has(`${h.id}|${playerId}|${d}`)).length;
        if (done > bestDay) bestDay = done;
        if (done === dailyHabits.length) swept = true;
      }
      return {
        completed: swept,
        progress: bestDay,
        target: dailyHabits.length,
        label: swept ? 'Completed!' : `Best day: ${bestDay}/${dailyHabits.length} daily habits`,
      };
    }
    case 'shared_dominance': {
      const target = 4;
      return {
        completed: sharedHabitsCompleted >= target,
        progress: Math.min(sharedHabitsCompleted, target),
        target,
        label: `${sharedHabitsCompleted}/${target} shared check-ins`,
      };
    }
    case 'hat_trick': {
      const target = 2;
      return {
        completed: habitsWith3DayStreakCount >= target,
        progress: Math.min(habitsWith3DayStreakCount, target),
        target,
        label: `${habitsWith3DayStreakCount}/${target} habits on a 3+ day streak`,
      };
    }
    case 'high_roller': {
      return {
        completed: doubleDownsWon >= 1,
        progress: Math.min(doubleDownsWon, 1),
        target: 1,
        label: doubleDownsWon >= 1 ? 'Double Down landed!' : '0/1 Double Down won',
      };
    }
    case 'weekend_warrior': {
      const sat = weekDates[5];
      const sun = weekDates[6];
      const wkndPts = (perDay[sat]?.basePoints || 0) + (perDay[sun]?.basePoints || 0);
      const target = 8;
      return {
        completed: wkndPts >= target,
        progress: Math.min(wkndPts, target),
        target,
        label: `${wkndPts}/${target} Sat+Sun base pts`,
      };
    }
    default:
      return { completed: false, progress: 0, target: 1, label: '' };
  }
}

export function resolveWeekMatch(p1Score, p2Score) {
  let winnerId = 'draw';
  let tieBreaker = null;

  if (p1Score.totalPoints !== p2Score.totalPoints) {
    winnerId = p1Score.totalPoints > p2Score.totalPoints ? p1Score.playerId : p2Score.playerId;
  } else if (p1Score.sharedBonus !== p2Score.sharedBonus) {
    winnerId = p1Score.sharedBonus > p2Score.sharedBonus ? p1Score.playerId : p2Score.playerId;
    tieBreaker = 'Won on Shared Head-to-Head bonus tie-breaker';
  } else if (p1Score.baseCompletionPct !== p2Score.baseCompletionPct) {
    winnerId = p1Score.baseCompletionPct > p2Score.baseCompletionPct ? p1Score.playerId : p2Score.playerId;
    tieBreaker = 'Won on higher Base Completion % tie-breaker';
  } else {
    winnerId = 'draw';
    tieBreaker = 'Exact tie — Split Crown!';
  }

  const duoFlameEarned = Boolean(p1Score.hitDuoThreshold && p2Score.hitDuoThreshold);

  return {
    winnerId,
    tieBreaker,
    duoFlameEarned,
    margin: Math.abs(p1Score.totalPoints - p2Score.totalPoints),
  };
}

export function pointsToHeatLevel(points) {
  if (!points || points <= 0) return 0;
  if (points <= 2) return 1;
  if (points <= 5) return 2;
  if (points <= 8) return 3;
  return 4;
}

export function computeActiveStreak(playerId, checkins, todayStr) {
  const days = new Set(
    checkins.filter((c) => c.player_id === playerId && c.status === 'completed').map((c) => c.date_str)
  );
  let cur = todayStr;
  if (!days.has(cur)) cur = addDays(cur, -1);
  let streak = 0;
  while (days.has(cur) && streak < 365) {
    streak += 1;
    cur = addDays(cur, -1);
  }
  return streak;
}

export function computeIslandStats({ playerId, currentWeek, seasonStartWeek, habits, checkins, todayStr, yesterdayStr }) {
  const habitById = new Map(habits.map((h) => [h.id, h]));
  let easy = 0;
  let med = 0;
  let hard = 0;
  let yesterdayCompleted = 0;

  for (const c of checkins) {
    if (c.player_id !== playerId || c.status !== 'completed') continue;
    const h = habitById.get(c.habit_id);
    if (!h || !h.active || h.approval_status !== 'approved') continue;
    if (c.date_str >= currentWeek) {
      if (h.difficulty === 1) easy += 1;
      else if (h.difficulty === 2) med += 1;
    }
    if (c.date_str >= seasonStartWeek && h.difficulty === 3) {
      hard += 1;
    }
    if (c.date_str === yesterdayStr) {
      yesterdayCompleted += 1;
    }
  }

  let tier = 0;
  BUILD_TIERS.forEach((b, i) => {
    if (hard >= b.need) tier = i;
  });
  const next = BUILD_TIERS[tier + 1] || null;

  const dailyHabits = habits.filter(
    (h) => h.active && h.approval_status === 'approved' && habitAppliesToPlayer(h, playerId) && h.cadence === 'daily'
  );
  const doneYesterday = new Set(
    checkins
      .filter((c) => c.player_id === playerId && c.date_str === yesterdayStr && c.status === 'completed')
      .map((c) => c.habit_id)
  );
  const weeds = Math.min(3, dailyHabits.filter((h) => !doneYesterday.has(h.id)).length);
  const streak = computeActiveStreak(playerId, checkins, todayStr);

  return {
    trees: Math.min(5, streak),
    streak,
    flowers: Math.min(6, easy),
    bushes: Math.min(4, Math.ceil(med / 2)),
    hard,
    tier,
    tierName: BUILD_TIERS[tier].name,
    nextTierName: next ? next.name : null,
    toNext: next ? next.need - hard : 0,
    weeds,
    wilted: yesterdayCompleted === 0 && dailyHabits.length > 0,
    easy,
    med,
  };
}

export function evaluatePlayerPrestige({
  playerId,
  weeklyHistory,
  currentWeekStart,
  habits,
  checkins,
  feedEvents,
  duoBestStreak,
  chestUnlocks = [],
}) {
  const otherId = playerId === 'p1' ? 'p2' : 'p1';
  let totalPoints = 0;
  let daysWon = 0;
  let bestStreak = 0;
  let runStreak = 0;
  let doubleDownsWon = 0;
  let sharedClears = 0;
  let weeksWon = 0;
  let maxWinMargin = 0;
  let cleanWeeks = 0;

  const playerDailyHabits = habits.filter(
    (h) => h.active && h.approval_status === 'approved' && habitAppliesToPlayer(h, playerId) && h.cadence === 'daily'
  );
  const completedSet = new Set(
    checkins.filter((c) => c.player_id === playerId && c.status === 'completed').map((c) => `${c.habit_id}|${c.date_str}`)
  );

  const sortedWeeks = [...weeklyHistory].sort((a, b) => a.weekStart.localeCompare(b.weekStart));
  for (const w of sortedWeeks) {
    const myS = w[playerId];
    const rvS = w[otherId];
    totalPoints += myS.totalPoints;
    doubleDownsWon += myS.doubleDownsWon;
    sharedClears += myS.sharedHabitsCompleted;

    if (w.weekStart < currentWeekStart) {
      if (w.match.winnerId === playerId) {
        weeksWon += 1;
        maxWinMargin = Math.max(maxWinMargin, w.match.margin);
      }
      if (playerDailyHabits.length > 0) {
        const allClean = getWeekDates(w.weekStart).every((ds) =>
          playerDailyHabits.every((h) => completedSet.has(`${h.id}|${ds}`))
        );
        if (allClean) cleanWeeks += 1;
      }
    }

    for (const ds of getWeekDates(w.weekStart)) {
      const a = myS.perDay[ds]?.totalPoints || 0;
      const b = rvS.perDay[ds]?.totalPoints || 0;
      if (a > b) daysWon += 1;
      if (a > 0) {
        runStreak += 1;
        bestStreak = Math.max(bestStreak, runStreak);
      } else {
        runStreak = 0;
      }
    }
  }

  const habitById = new Map(habits.map((h) => [h.id, h]));
  const avoidHeld = checkins.filter(
    (c) => c.player_id === playerId && c.status === 'completed' && habitById.get(c.habit_id)?.kind === 'avoid'
  ).length;
  const proofsVerified = (feedEvents || []).filter(
    (f) => f.type === 'proof_request' && f.target_id === playerId && f.resolved
  ).length;

  const metrics = {
    totalPoints,
    daysWon,
    bestStreak,
    doubleDownsWon,
    sharedClears,
    weeksWon,
    maxWinMargin,
    cleanWeeks,
    duoBestStreak,
    avoidHeld,
    proofsVerified,
    level: 1 + Math.floor(totalPoints / 30),
    xp: (totalPoints % 30) / 30,
  };

  const chestSet = new Set(chestUnlocks);

  const colors = [
    ...BASIC_COLORS.map((c) => ({ ...c, unlocked: true, progress: null })),
    ...PRESTIGE_COLORS.map((c) => ({
      id: c.id,
      name: c.name,
      hex: c.hex,
      gradient: c.gradient,
      rarity: c.rarity,
      source: c.source,
      reqLabel: c.reqLabel,
      unlocked: Boolean(c.check(metrics)),
      progress: c.progress(metrics),
    })),
  ];

  const titles = TITLES.map((t) => ({
    id: t.id,
    name: t.name,
    rarity: t.rarity,
    source: t.source,
    reqLabel: t.reqLabel,
    unlocked: t.source === 'free' ? true : t.source === 'chest' ? chestSet.has(t.id) : Boolean(t.check(metrics)),
    progress: t.progress ? t.progress(metrics) : null,
  }));

  const decor = ISLAND_DECOR.map((d) => ({
    id: d.id,
    name: d.name,
    rarity: d.rarity,
    source: d.source,
    desc: d.desc,
    reqLabel: d.reqLabel || (d.source === 'jackpot' ? '4% lucky Daily Chest jackpot' : 'Daily Chest drop'),
    unlocked: d.source === 'merit' ? Boolean(d.check(metrics)) : chestSet.has(d.id),
    progress: d.progress ? d.progress(metrics) : null,
  }));

  return { metrics, colors, titles, decor };
}

export function buildHeatmapDays({
  startDate,
  endDate,
  habits,
  checkins,
  doubleDowns,
  weeksMap,
  weeklyBaseBudget,
  pausedDates = new Set(),
  now = new Date(),
}) {
  const days = {};
  const firstWeek = getWeekStart(startDate);
  const lastWeek = getWeekStart(endDate);

  let cursorWeek = firstWeek;
  while (cursorWeek <= lastWeek) {
    const wkMeta = weeksMap.get(cursorWeek);
    const questId = wkMeta?.quest_id || pickQuestForWeek(cursorWeek).id;
    const s1 = scorePlayerWeek({
      playerId: 'p1',
      weekStart: cursorWeek,
      habits,
      checkins,
      doubleDowns,
      questId,
      weeklyBaseBudget,
      pausedDates,
      now,
    });
    const s2 = scorePlayerWeek({
      playerId: 'p2',
      weekStart: cursorWeek,
      habits,
      checkins,
      doubleDowns,
      questId,
      weeklyBaseBudget,
      pausedDates,
      now,
    });

    for (const d of getWeekDates(cursorWeek)) {
      if (d < startDate || d > endDate) continue;
      const d1 = s1.perDay[d];
      const d2 = s2.perDay[d];
      const p1Pts = d1.totalPoints;
      const p2Pts = d2.totalPoints;
      let winner = 'none';
      if (p1Pts > 0 || p2Pts > 0) {
        if (p1Pts > p2Pts) winner = 'p1';
        else if (p2Pts > p1Pts) winner = 'p2';
        else winner = 'tie';
      }
      days[d] = {
        date: d,
        p1: {
          totalPoints: p1Pts,
          basePoints: d1.basePoints,
          sharedBonus: d1.sharedBonus,
          streakBonus: d1.streakBonus,
          doubleDownDelta: d1.doubleDownDelta,
          level: pointsToHeatLevel(p1Pts),
          items: d1.items,
        },
        p2: {
          totalPoints: p2Pts,
          basePoints: d2.basePoints,
          sharedBonus: d2.sharedBonus,
          streakBonus: d2.streakBonus,
          doubleDownDelta: d2.doubleDownDelta,
          level: pointsToHeatLevel(p2Pts),
          items: d2.items,
        },
        winner,
        bothCrushed: p1Pts >= 5 && p2Pts >= 5,
      };
    }

    cursorWeek = addDays(cursorWeek, 7);
  }

  return days;
}
