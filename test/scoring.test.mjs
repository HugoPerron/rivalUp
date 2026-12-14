import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculatePlayerWeeklyBudget,
  getDateEditability,
  scorePlayerWeek,
  resolveWeekMatch,
  computeIslandStats,
  evaluatePlayerPrestige,
  buildHeatmapDays,
} from '../src/scoring.mjs';

const sampleHabits = [
  { id: 'h_gym', owner_id: 'shared', title: 'Gym', kind: 'check', cadence: 'weekly', target_count: 3, target_value: 1, difficulty: 3, active: 1, approval_status: 'approved' },
  { id: 'h_steps', owner_id: 'shared', title: '10k Steps', kind: 'numeric', cadence: 'daily', target_count: 7, target_value: 10000, difficulty: 2, active: 1, approval_status: 'approved' },
  { id: 'h_study', owner_id: 'p1', title: 'Study', kind: 'numeric', cadence: 'daily', target_count: 7, target_value: 20, difficulty: 1, active: 1, approval_status: 'approved' },
  { id: 'h_scroll', owner_id: 'p1', title: 'No Scroll', kind: 'avoid', cadence: 'weekly', target_count: 5, target_value: 1, difficulty: 2, active: 1, approval_status: 'approved' },
  { id: 'h_read', owner_id: 'p2', title: 'Read', kind: 'check', cadence: 'daily', target_count: 7, target_value: 1, difficulty: 1, active: 1, approval_status: 'approved' },
  { id: 'h_sugar', owner_id: 'p2', title: 'No Sugar', kind: 'avoid', cadence: 'weekly', target_count: 5, target_value: 1, difficulty: 2, active: 1, approval_status: 'approved' },
];

test('Every habit costs difficulty x 7 toward the weekly budget regardless of cadence', () => {
  // p1: Gym Hard 21 + Steps Med 14 + Study Easy 7 + No Scroll Med 14 = 56
  assert.equal(calculatePlayerWeeklyBudget(sampleHabits, 'p1'), 56);
  // p2: Gym 21 + Steps 14 + Read 7 + No Sugar 14 = 56
  assert.equal(calculatePlayerWeeklyBudget(sampleHabits, 'p2'), 56);
});

test('Morning grace period allows yesterday before 12:00 PM and locks at noon', () => {
  const beforeNoon = new Date(2026, 11, 9, 11, 59, 0);
  const atNoon = new Date(2026, 11, 9, 12, 0, 0);
  assert.equal(getDateEditability('2026-12-08', beforeNoon).editable, true);
  assert.equal(getDateEditability('2026-12-08', atNoon).editable, false);
  assert.equal(getDateEditability('2026-12-09', atNoon).editable, true);
});

test('Scoring engine handles partial progress, Double Down win + locked miss (-1), streak, shared, and quest', () => {
  const now = new Date(2026, 11, 10, 14, 0, 0); // Thu Dec 10 2pm (Tue/Wed locked!)
  const checkins = [
    // Mon-Wed 10k steps (Day 3 streak -> +1 on Wed!)
    { id: 'c1', habit_id: 'h_steps', player_id: 'p1', date_str: '2026-12-07', status: 'completed', numeric_value: 10200 },
    { id: 'c2', habit_id: 'h_steps', player_id: 'p1', date_str: '2026-12-08', status: 'completed', numeric_value: 10500 },
    { id: 'c3', habit_id: 'h_steps', player_id: 'p1', date_str: '2026-12-09', status: 'completed', numeric_value: 11000 },
    // Partial progress on Thu should award 0 pts
    { id: 'c4', habit_id: 'h_steps', player_id: 'p1', date_str: '2026-12-10', status: 'progress', numeric_value: 6000 },
    // Gym on Tue (Hard 3 + Shared 1 + Double Down 3 = 7)
    { id: 'c5', habit_id: 'h_gym', player_id: 'p1', date_str: '2026-12-08', status: 'completed', numeric_value: 1 },
  ];
  const doubleDowns = [
    { id: 'd1', habit_id: 'h_gym', player_id: 'p1', week_start: '2026-12-07', date_str: '2026-12-08' }, // won (+3)
    { id: 'd2', habit_id: 'h_study', player_id: 'p1', week_start: '2026-12-07', date_str: '2026-12-08' }, // missed & locked (-1)
  ];
  const res = scorePlayerWeek({
    playerId: 'p1',
    weekStart: '2026-12-07',
    habits: sampleHabits,
    checkins,
    doubleDowns,
    questId: 'high_roller',
    weeklyBaseBudget: 40,
    now,
  });

  // Steps Mon-Wed 2+2+2, Thu partial 6000/10000 (>= 50%) = +1, Gym session 1 of 3 Hard = 3.5
  assert.equal(res.basePoints, 2 * 3 + 1 + 3.5); // 10.5
  assert.equal(res.sharedBonus, 4); // 3 steps + 1 gym (partial earns no shared bonus)
  assert.equal(res.streakBonus, 1); // Wed steps Day 3
  assert.equal(res.doubleDownDelta, 3 - 1); // +2 (Double Down stays tied to difficulty)
  assert.equal(res.questBonus, 4); // High Roller won
  assert.equal(res.totalPoints, 10.5 + 4 + 1 + 2 + 4);
  assert.equal(res.perDay['2026-12-10'].totalPoints, 1); // partial progress >= 50% = half pts
});

test('3-step tie-breaker resolves Shared Bonus -> Base % -> Split Crown', () => {
  const s1 = { playerId: 'p1', totalPoints: 30, sharedBonus: 6, baseCompletionPct: 70, hitDuoThreshold: false };
  const s2 = { playerId: 'p2', totalPoints: 30, sharedBonus: 4, baseCompletionPct: 80, hitDuoThreshold: true };
  assert.equal(resolveWeekMatch(s1, s2).winnerId, 'p1');

  const s3 = { playerId: 'p1', totalPoints: 30, sharedBonus: 5, baseCompletionPct: 70, hitDuoThreshold: false };
  const s4 = { playerId: 'p2', totalPoints: 30, sharedBonus: 5, baseCompletionPct: 75, hitDuoThreshold: true };
  assert.equal(resolveWeekMatch(s3, s4).winnerId, 'p2');

  const s5 = { playerId: 'p1', totalPoints: 30, sharedBonus: 5, baseCompletionPct: 75, hitDuoThreshold: true };
  assert.equal(resolveWeekMatch(s5, s4).winnerId, 'draw');
  assert.equal(resolveWeekMatch(s5, s4).duoFlameEarned, true);
});

test('Living island stats compute weeds, wilting, building tier, and prestige unlocks accurately', () => {
  const checkins = Array.from({ length: 14 }, (_, i) => ({
    id: `s${i}`,
    habit_id: 'h_steps',
    player_id: 'p1',
    date_str: `2026-11-${String(15 + i).padStart(2, '0')}`,
    status: 'completed',
    numeric_value: 10000,
  }));
  const isl = computeIslandStats({
    playerId: 'p1',
    currentWeek: '2026-11-23',
    seasonStartWeek: '2026-11-09',
    habits: sampleHabits,
    checkins,
    todayStr: '2026-11-28',
    yesterdayStr: '2026-11-27',
  });
  assert.equal(isl.streak, 14);
  assert.equal(isl.trees, 5);
  assert.equal(isl.wilted, false);
  assert.equal(isl.weeds, 1); // missed daily h_study yesterday

  // Verify heatmap sum ties out with scorePlayerWeek
  const hm = buildHeatmapDays({
    startDate: '2026-11-23',
    endDate: '2026-11-29',
    habits: sampleHabits,
    checkins,
    doubleDowns: [],
    weeksMap: new Map(),
    weeklyBaseBudget: 40,
    now: new Date(2026, 10, 28, 15, 0, 0),
  });
  const hmSum = Object.values(hm).reduce((a, d) => a + d.p1.totalPoints, 0);
  const wk = scorePlayerWeek({
    playerId: 'p1',
    weekStart: '2026-11-23',
    habits: sampleHabits,
    checkins,
    doubleDowns: [],
    questId: 'high_roller',
    weeklyBaseBudget: 40,
    now: new Date(2026, 10, 28, 15, 0, 0),
  });
  assert.equal(hmSum, wk.totalPoints - wk.questBonus);

  // Prestige check: 4-week Duo streak unlocks Sakura Prism & Rainbow Arch
  const prestige = evaluatePlayerPrestige({
    playerId: 'p1',
    weeklyHistory: [],
    currentWeekStart: '2026-11-23',
    habits: sampleHabits,
    checkins,
    feedEvents: [],
    duoBestStreak: 4,
    chestUnlocks: [],
  });
  assert.equal(prestige.colors.find((c) => c.id === 'p_sakura').unlocked, true);
  assert.equal(prestige.decor.find((d) => d.id === 'd_rainbow').unlocked, true);
  assert.equal(prestige.colors.find((c) => c.id === 'p_gold').unlocked, false);
});

import {
  getAutoSeasonForWeek,
  computeDuoWorldState,
  generateExcavationGrid,
  defaultAvatarLoadout,
  computeWeeklyJourneyProgress,
  AUTO_SEASONS,
} from '../src/game_world.mjs';

test('Automatic 6-week seasons cycle deterministically across all 6 distinct themes', () => {
  const seen = new Set();
  for (let i = 0; i < 6; i++) {
    const d = new Date(2026, 0, 5 + i * 7, 12);
    const ws = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    seen.add(getAutoSeasonForWeek(ws).id);
  }
  assert.equal(seen.size, AUTO_SEASONS.length);
  assert.equal(getAutoSeasonForWeek('2026-01-05').id, 'spring_bloom');
  assert.equal(getAutoSeasonForWeek('2026-02-16').id, 'spring_bloom'); // wraps after 6 weeks
});

test('Strict 3-state Duo Pact: 5-day bridge build, Hold Steady on partial, Crack+Fog on zero, Repair on Advance, Pause freeze', () => {
  const duoHabits = [
    { id: 'd1', owner_id: 'shared', title: 'Steps', kind: 'numeric', cadence: 'daily', target_count: 7, target_value: 10000, difficulty: 2, active: 1, approval_status: 'approved' },
    { id: 'd2', owner_id: 'shared', title: 'Read', kind: 'check', cadence: 'daily', target_count: 7, target_value: 1, difficulty: 1, active: 1, approval_status: 'approved' },
  ];
  const checkins = [];
  // Days 1..5 (Nov 2..6): both hit BOTH duo habits -> builds 5/5 bridge!
  for (let day = 2; day <= 6; day++) {
    const ds = `2026-11-0${day}`;
    for (const pid of ['p1', 'p2']) {
      checkins.push({ habit_id: 'd1', player_id: pid, date_str: ds, status: 'completed', numeric_value: 10000 });
      checkins.push({ habit_id: 'd2', player_id: pid, date_str: ds, status: 'completed', numeric_value: 1 });
    }
  }
  // Day 6 (Nov 7): partial (both hit d1, miss d2) -> Hold Steady (0 cracks!)
  checkins.push({ habit_id: 'd1', player_id: 'p1', date_str: '2026-11-07', status: 'completed', numeric_value: 10000 });
  checkins.push({ habit_id: 'd1', player_id: 'p2', date_str: '2026-11-07', status: 'completed', numeric_value: 10000 });

  // Day 7 (Nov 8): paused via Mutual Pause Pact -> 0 cracks!
  // Day 8 (Nov 9): zero duo habits together -> +1 Crack & Fog!
  const afterSlip = computeDuoWorldState({
    habits: duoHabits,
    checkins,
    startDate: '2026-11-02',
    todayStr: '2026-11-10',
    currentWeek: '2026-11-09',
    pausedDates: new Set(['2026-11-08']),
  });
  assert.equal(afterSlip.isComplete, true);
  assert.equal(afterSlip.cracks, 1);
  assert.equal(afterSlip.fogActive, true);
  assert.equal(afterSlip.sharedAccessible, false);

  // Day 9 (Nov 10): both hit BOTH duo habits -> repairs 1 crack, clears fog!
  for (const pid of ['p1', 'p2']) {
    checkins.push({ habit_id: 'd1', player_id: pid, date_str: '2026-11-10', status: 'completed', numeric_value: 10000 });
    checkins.push({ habit_id: 'd2', player_id: pid, date_str: '2026-11-10', status: 'completed', numeric_value: 1 });
  }
  const repaired = computeDuoWorldState({
    habits: duoHabits,
    checkins,
    startDate: '2026-11-02',
    todayStr: '2026-11-10',
    currentWeek: '2026-11-09',
    pausedDates: new Set(['2026-11-08']),
  });
  assert.equal(repaired.cracks, 0);
  assert.equal(repaired.fogActive, false);
  assert.equal(repaired.sharedAccessible, true);
});

test('5x5 push-your-luck excavation grid has 25 tiles, 2 relics, 7 rare mats, and warm/hot glimmers', () => {
  const grid = generateExcavationGrid('test-seed-1');
  assert.equal(grid.length, 25);
  assert.equal(grid.filter((t) => t.loot === 'relic').length, 2);
  assert.equal(grid.filter((t) => t.loot === 'rare_mat').length, 7);
  assert.equal(grid.filter((t) => t.loot === 'coins').length, 6);
  assert.ok(grid.some((t) => t.glimmer === 'hot'));
});

test('Starter Avatar has very basic base and all 6 equipment slots start empty (null)', () => {
  const av = defaultAvatarLoadout('p1');
  assert.equal(av.headwearId, null);
  assert.equal(av.outfitId, null);
  assert.equal(av.backCapeId, null);
  assert.equal(av.heldItemId, null);
  assert.equal(av.flairId, null);
  assert.equal(av.companionId, null);
});

test('Countable habit Stretch Goal awards +1 bonus pt (capped at 2x/habit/week) and boosts Journey Trek', () => {
  const habits = [
    { id: 'h_read', owner_id: 'p1', title: 'Read 10 Pages', kind: 'numeric', cadence: 'daily', target_count: 7, target_value: 10, stretch_value: 50, unit: 'pages', difficulty: 1, active: 1, approval_status: 'approved' },
  ];
  const checkins = [
    { id: 'c1', habit_id: 'h_read', player_id: 'p1', date_str: '2026-12-07', status: 'completed', numeric_value: 55 }, // stretch #1 (+1)
    { id: 'c2', habit_id: 'h_read', player_id: 'p1', date_str: '2026-12-08', status: 'completed', numeric_value: 50 }, // stretch #2 (+1)
    { id: 'c3', habit_id: 'h_read', player_id: 'p1', date_str: '2026-12-09', status: 'completed', numeric_value: 60 }, // stretch #3 (capped at 2!)
    { id: 'c4', habit_id: 'h_read', player_id: 'p1', date_str: '2026-12-10', status: 'completed', numeric_value: 12 }, // normal base
  ];
  const res = scorePlayerWeek({
    playerId: 'p1',
    weekStart: '2026-12-07',
    habits,
    checkins,
    doubleDowns: [],
    questId: 'high_roller',
    weeklyBaseBudget: 40,
    now: new Date(2026, 11, 10, 14, 0, 0),
  });
  assert.equal(res.stretchBonus, 2); // capped at 2x/habit/week
  const journey = computeWeeklyJourneyProgress({ playerId: 'p1', weekStart: '2026-12-07', habits, checkins });
  assert.ok(journey.nodeProgress > 4); // base 4.0 + stretch bonus steps
});

test('Weekly 50/50: half spread over sessions (0.5 steps), half paid as bonus on the target session', async () => {
  const { weeklySessionPoints } = await import('../src/scoring.mjs');
  const hard3 = { difficulty: 3, cadence: 'weekly', target_count: 3 };
  assert.deepEqual([1, 2, 3, 4].map((n) => weeklySessionPoints(hard3, n)), [3.5, 3.5, 14, 0]);
  const easy3 = { difficulty: 1, cadence: 'weekly', target_count: 3 };
  assert.deepEqual([1, 2, 3].map((n) => weeklySessionPoints(easy3, n)), [1, 1, 5]);
  const hard4 = { difficulty: 3, cadence: 'weekly', target_count: 4 };
  assert.deepEqual([1, 2, 3, 4].map((n) => weeklySessionPoints(hard4, n)), [2.5, 2.5, 2.5, 13.5]);
  assert.equal(weeklySessionPoints({ difficulty: 3, cadence: 'weekly', target_count: 1 }, 1), 21);
  // Invariants for every combo: full week = difficulty x 7, all values >= 0 and multiples of 0.5,
  // and the target session always pays at least half the week.
  for (let d = 1; d <= 3; d++) {
    for (let t = 1; t <= 6; t++) {
      const h = { difficulty: d, cadence: 'weekly', target_count: t };
      const vals = Array.from({ length: t }, (_, i) => weeklySessionPoints(h, i + 1));
      assert.equal(vals.reduce((a, b) => a + b, 0), d * 7, `d=${d} t=${t}`);
      for (const v of vals) assert.ok(v >= 0 && Number.isInteger(v * 2), `d=${d} t=${t} v=${v}`);
      assert.ok(vals[t - 1] >= (d * 7) / 2);
    }
  }
});

test('Daily countable habit: >= 50% of goal earns half points, full goal earns all, < 50% earns 0', () => {
  const habits = [
    { id: 'r', owner_id: 'p1', title: 'Read', kind: 'numeric', cadence: 'daily', target_count: 7, target_value: 10, difficulty: 3, active: 1, approval_status: 'approved' },
  ];
  const now = new Date(2026, 11, 20, 20, 0, 0);
  const checkins = [
    { id: 'a', habit_id: 'r', player_id: 'p1', date_str: '2026-12-07', status: 'progress', numeric_value: 5 },
    { id: 'b', habit_id: 'r', player_id: 'p1', date_str: '2026-12-08', status: 'progress', numeric_value: 4 },
    { id: 'c', habit_id: 'r', player_id: 'p1', date_str: '2026-12-09', status: 'completed', numeric_value: 10 },
  ];
  const res = scorePlayerWeek({ playerId: 'p1', weekStart: '2026-12-07', habits, checkins, doubleDowns: [], questId: 'high_roller', weeklyBaseBudget: 40, now });
  assert.equal(res.perDay['2026-12-07'].totalPoints, 1.5);
  assert.equal(res.perDay['2026-12-08'].totalPoints, 0);
  assert.equal(res.perDay['2026-12-09'].basePoints, 3);
  assert.equal(res.basePoints, 4.5);
  assert.equal(res.streakBonus, 0); // partial days don't build streaks
});

test('Weekly habit: full week = difficulty x 7, no streak bonus in week 1, +3 from 2nd consecutive week', () => {
  const habits = [
    { id: 'g', owner_id: 'p1', title: 'Gym', kind: 'check', cadence: 'weekly', target_count: 3, target_value: 1, difficulty: 3, active: 1, approval_status: 'approved' },
  ];
  const mk = (id, d) => ({ id, habit_id: 'g', player_id: 'p1', date_str: d, status: 'completed', numeric_value: 1 });
  const now = new Date(2026, 11, 20, 20, 0, 0);
  const wk1 = [mk('a', '2026-12-07'), mk('b', '2026-12-09'), mk('c', '2026-12-11'), mk('x', '2026-12-12')];
  const r1 = scorePlayerWeek({ playerId: 'p1', weekStart: '2026-12-07', habits, checkins: wk1, doubleDowns: [], questId: 'high_roller', weeklyBaseBudget: 40, now });
  assert.equal(r1.basePoints, 21); // 7 + 7 + 7, 4th session pays 0
  assert.equal(r1.streakBonus, 0); // week 1: no weekly streak bonus

  const wk2 = [...wk1, mk('d', '2026-12-14'), mk('e', '2026-12-15'), mk('f', '2026-12-16')];
  const r2 = scorePlayerWeek({ playerId: 'p1', weekStart: '2026-12-14', habits, checkins: wk2, doubleDowns: [], questId: 'high_roller', weeklyBaseBudget: 40, now });
  assert.equal(r2.basePoints, 21);
  assert.equal(r2.streakBonus, 3); // consecutive week -> +3

  // Missed previous week -> no bonus
  const wkGap = [mk('d', '2026-12-14'), mk('e', '2026-12-15'), mk('f', '2026-12-16')];
  const r3 = scorePlayerWeek({ playerId: 'p1', weekStart: '2026-12-14', habits, checkins: wkGap, doubleDowns: [], questId: 'high_roller', weeklyBaseBudget: 40, now });
  assert.equal(r3.streakBonus, 0);
}); 
