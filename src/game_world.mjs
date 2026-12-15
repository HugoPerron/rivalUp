/**
 * RivalUp Twin Islands v3 — World Expansion Engine
 * Automatic 6-Week Seasons, Strict Duo Pact (3-State), Bridge Cracks/Fog,
 * Shared Island Monuments & Growth, 72h Seasonal Temporary Islands (5x5 Excavation + 1v1 Mini-Games),
 * Weekly Journey Transports, Zero-to-Explorer Avatars, and Countable Habit Stretch Goals.
 */

import {
  addDays,
  getWeekStart,
  getWeekDates,
  parseDateLocal,
  formatDateLocal,
  isCumulativeWeeklyHabit,
  getWeeklyNumericTotal,
  weeklyTargetHitInWeek,
} from './scoring.mjs';

export const BRIDGE_SEGMENTS_REQUIRED = 5;
export const MAX_BRIDGE_CRACKS = 3;
export const TEMP_ISLAND_ADVANCE_DAYS_REQUIRED = 4;
export const TEMP_ISLAND_DURATION_HOURS = 72;
export const EXCAVATION_GRID_SIZE = 5; // 5x5 = 25 tiles
export const BASE_SHOVELS_PER_DAY = 2;
export const STRETCH_WEEKLY_CAP_PER_HABIT = 2;

export const DUO_PACT_MULTIPLIERS = { 1: 1.0, 2: 1.35, 3: 1.65, 4: 1.9 };
export const BASE_DUO_COINS = 20;
export const BASE_DUO_MATERIALS = 10;

// =========================================================================
// 1. AUTOMATIC 6-WEEK SEASON CATALOG (No manual toggle)
// =========================================================================

export const AUTO_SEASONS = [
  {
    id: 'spring_bloom',
    weekIndex: 0,
    label: 'Spring Bloom',
    emoji: '🌸',
    subtitle: 'Pastel mornings & drifting petals',
    dark: false,
    skyTop: '#CBE6FF',
    skyMid: '#FFE6F0',
    grass: '#9FD994',
    grassHi: '#C1EAB7',
    lip: '#84C67D',
    canopy: '#74C27D',
    canopyHi: '#9EE0A5',
    water: '#7CCDF5',
    accent: '#F472B6',
    flowers: ['#F472B6', '#FBD98C', '#C4B5FD', '#FDA4AF'],
    particleType: 'petals',
    journeyBg: 'linear-gradient(180deg, #CBE6FF 0%, #FFE6F0 52%, #EAF9E7 100%)',
    journeyTerrain: ['Blossom Cliffs', 'Lily Cove', 'Flower Ridge'],
    tempIsland: {
      id: 'ti_petal_market',
      name: 'Petal Market Isle',
      emoji: '🌺',
      subtitle: 'Floating botanical bazaar',
      accent: '#EC4899',
      miniGame: {
        id: 'mg_blossom_catch',
        name: 'Blossom Catch',
        emoji: '🌸',
        durationSec: 30,
        instructions: 'Tap falling golden blossoms (+3) and pink petals (+1). Avoid thorny gusts (-2)!',
      },
      blessing: {
        id: 'bl_spring_growth',
        name: 'Spring Growth',
        emoji: '🌱',
        desc: '+25% Personal Dewdrops from solo habits for 3 days',
        days: 3,
      },
      shopItemIds: ['av_head_flower_crown', 'av_outfit_overalls', 'sd_sakura_arch', 'pd_koi_pond'],
      relicUnlockId: 'av_comp_butterfly',
    },
  },
  {
    id: 'high_summer',
    weekIndex: 1,
    label: 'High Summer',
    emoji: '☀️',
    subtitle: 'Turquoise tides & sunbeams',
    dark: false,
    skyTop: '#7DD3FC',
    skyMid: '#E0F7FA',
    grass: '#8AD17E',
    grassHi: '#B0E6A3',
    lip: '#6EBC65',
    canopy: '#4CB36E',
    canopyHi: '#7BD396',
    water: '#22D3EE',
    accent: '#F97316',
    flowers: ['#FACC15', '#FB923C', '#38BDF8', '#FEF08A'],
    particleType: 'sunbeams',
    journeyBg: 'linear-gradient(180deg, #7DD3FC 0%, #BAE6FD 48%, #FEF3C7 100%)',
    journeyTerrain: ['Sandstone Cliffs', 'Coral Lagoon', 'Palm Bluff'],
    tempIsland: {
      id: 'ti_sunburst_reef',
      name: 'Sunburst Reef',
      emoji: '🐚',
      subtitle: 'Tide pools & coral atoll',
      accent: '#0EA5E9',
      miniGame: {
        id: 'mg_tide_dash',
        name: 'Tide Pool Dash',
        emoji: '🐚',
        durationSec: 35,
        instructions: 'Match coral & shell pairs as fast as you can before the tide rolls in!',
      },
      blessing: {
        id: 'bl_summer_tailwind',
        name: 'Summer Tailwind',
        emoji: '⛵',
        desc: '+25% Monument Material speed for 3 days',
        days: 3,
      },
      shopItemIds: ['av_head_sunhat', 'av_back_diver_pack', 'sd_hammock', 'pd_tiki_lanterns'],
      relicUnlockId: 'av_comp_crab',
    },
  },
  {
    id: 'golden_sunset',
    weekIndex: 2,
    label: 'Golden Sunset',
    emoji: '🌇',
    subtitle: 'Amber skies & violet dusk horizon',
    dark: false,
    skyTop: '#9D6BFF',
    skyMid: '#FFB68A',
    grass: '#C7BA74',
    grassHi: '#E2D492',
    lip: '#AD9E5A',
    canopy: '#D98E54',
    canopyHi: '#F3B47C',
    water: '#F59E6C',
    accent: '#F59E0B',
    flowers: ['#FBBF24', '#F472B6', '#FB923C', '#E879F9'],
    particleType: 'embers',
    journeyBg: 'linear-gradient(180deg, #7C5CE6 0%, #E8879D 45%, #FFD09B 100%)',
    journeyTerrain: ['Canyon Ropeway', 'Amber Strait', 'Sunlit Mesa'],
    tempIsland: {
      id: 'ti_amber_bazaar',
      name: 'Amber Bazaar',
      emoji: '🏮',
      subtitle: 'Sunset caravan shoal',
      accent: '#D97706',
      miniGame: {
        id: 'mg_lantern_stack',
        name: 'Lantern Stack',
        emoji: '🏮',
        durationSec: 30,
        instructions: 'Tap at the sweet spot to stack swaying sunset lanterns as high as possible!',
      },
      blessing: {
        id: 'bl_golden_tide',
        name: 'Golden Tide',
        emoji: '✨',
        desc: '+30% Duo Coins from daily duo habits for 3 days',
        days: 3,
      },
      shopItemIds: ['av_back_sun_cape', 'av_held_compass', 'sd_sandstone_fountain', 'pd_string_lights'],
      relicUnlockId: 'av_comp_fox',
    },
  },
  {
    id: 'crisp_autumn',
    weekIndex: 3,
    label: 'Crisp Autumn',
    emoji: '🍁',
    subtitle: 'Crimson canopy & cozy lantern glow',
    dark: false,
    skyTop: '#FCD5A7',
    skyMid: '#FEECE0',
    grass: '#D4B972',
    grassHi: '#E8D39A',
    lip: '#BA9D58',
    canopy: '#D96B43',
    canopyHi: '#F0945E',
    water: '#648CA8',
    accent: '#EA580C',
    flowers: ['#F97316', '#FACC15', '#DC2626', '#FB923C'],
    particleType: 'leaves',
    journeyBg: 'linear-gradient(180deg, #E8B49A 0%, #FDE2C4 50%, #F4E6CE 100%)',
    journeyTerrain: ['Red-Leaf Escarpment', 'Misty River', 'Harvest Ridge'],
    tempIsland: {
      id: 'ti_harvest_hollow',
      name: 'Harvest Hollow',
      emoji: '🎃',
      subtitle: 'Orchard & cider cove',
      accent: '#C2410C',
      miniGame: {
        id: 'mg_orchard_rush',
        name: 'Orchard Rush',
        emoji: '🍎',
        durationSec: 30,
        instructions: 'Tap ripe apples & acorns (+2) quickly — skip wormy windfalls (-2)!',
      },
      blessing: {
        id: 'bl_hearty_stores',
        name: 'Hearty Stores',
        emoji: '🧺',
        desc: '+2 bonus Shovels on your next Temporary Island visit',
        days: 7,
      },
      shopItemIds: ['av_back_maple_poncho', 'av_head_knit_beanie', 'sd_bonfire_pit', 'pd_cider_cart'],
      relicUnlockId: 'av_comp_owl',
    },
  },
  {
    id: 'twilight_dusk',
    weekIndex: 4,
    label: 'Twilight Dusk',
    emoji: '🌌',
    subtitle: 'Purple starfall & bioluminescent waves',
    dark: true,
    skyTop: '#1A1344',
    skyMid: '#4C2A85',
    grass: '#456D80',
    grassHi: '#5B8EA3',
    lip: '#315263',
    canopy: '#63499E',
    canopyHi: '#8D6FD1',
    water: '#22D3EE',
    accent: '#A855F7',
    flowers: ['#38BDF8', '#C084FC', '#2DD4BF', '#FDE047'],
    particleType: 'stars',
    journeyBg: 'linear-gradient(180deg, #161038 0%, #3B2072 52%, #5A359A 100%)',
    journeyTerrain: ['Crystal Cliffs', 'Starlight Bay', 'Nebula Summit'],
    tempIsland: {
      id: 'ti_starfall_shoal',
      name: 'Starfall Shoal',
      emoji: '✨',
      subtitle: 'Bioluminescent crystal reef',
      accent: '#9333EA',
      miniGame: {
        id: 'mg_constellation',
        name: 'Constellation Trace',
        emoji: '⭐',
        durationSec: 35,
        instructions: 'Tap the glowing stars in order 1 → 5 to complete constellations before time runs out!',
      },
      blessing: {
        id: 'bl_starlight_stride',
        name: 'Starlight Stride',
        emoji: '🌠',
        desc: '+30% Weekly Journey Trek step gain for 3 days',
        days: 3,
      },
      shopItemIds: ['av_back_starlight_cloak', 'av_held_moth_lantern', 'sd_glow_pond', 'pd_crystal_cluster'],
      relicUnlockId: 'av_comp_firefly',
    },
  },
  {
    id: 'quiet_winter',
    weekIndex: 5,
    label: 'Quiet Winter',
    emoji: '❄️',
    subtitle: 'Frosted pines & warm hearthlight',
    dark: false,
    skyTop: '#B9D6F2',
    skyMid: '#E6F0FA',
    grass: '#EAF1FA',
    grassHi: '#FFFFFF',
    lip: '#CFE0F0',
    canopy: '#5B9A8B',
    canopyHi: '#82BCAE',
    water: '#93C5FD',
    accent: '#38BDF8',
    flowers: ['#93C5FD', '#C4B5FD', '#FFFFFF', '#BAE6FD'],
    particleType: 'snow',
    journeyBg: 'linear-gradient(180deg, #AFCBE8 0%, #DCEAF8 50%, #F6FAFF 100%)',
    journeyTerrain: ['Icy Ropeway', 'Ice-Floe Crossing', 'Snowy Peak'],
    tempIsland: {
      id: 'ti_hot_spring',
      name: 'Hot Spring Isle',
      emoji: '♨️',
      subtitle: 'Steaming geothermal snow-isle',
      accent: '#0284C7',
      miniGame: {
        id: 'mg_buoy_toss',
        name: 'Snowball Toss',
        emoji: '❄️',
        durationSec: 30,
        instructions: 'Tap moving ice buoys to score bullseyes (+3) and hits (+1)!',
      },
      blessing: {
        id: 'bl_frost_ward',
        name: 'Frost Ward',
        emoji: '🛡️',
        desc: 'Grants +1 Bridge Brace (absorbs 1 accidental crack!)',
        days: 5,
      },
      shopItemIds: ['av_outfit_parka', 'av_head_scarf_hood', 'sd_onsen_pool', 'pd_snowman_trio'],
      relicUnlockId: 'av_comp_penguin',
    },
  },
];

export const SEASON_BY_ID = Object.fromEntries(AUTO_SEASONS.map((s) => [s.id, s]));

// Reference Monday epoch for deterministic weekly rotation
const SEASON_EPOCH_MONDAY = '2026-01-05';

export function getAutoSeasonForWeek(weekStart) {
  const epochMs = parseDateLocal(SEASON_EPOCH_MONDAY).getTime();
  const wkMs = parseDateLocal(getWeekStart(weekStart)).getTime();
  const weekDiff = Math.round((wkMs - epochMs) / (7 * 86400000));
  const idx = ((weekDiff % AUTO_SEASONS.length) + AUTO_SEASONS.length) % AUTO_SEASONS.length;
  const season = AUTO_SEASONS[idx];
  const nextSeason = AUTO_SEASONS[(idx + 1) % AUTO_SEASONS.length];
  return { ...season, nextSeasonId: nextSeason.id, nextSeasonLabel: nextSeason.label, nextSeasonEmoji: nextSeason.emoji };
}

export function getDaysUntilNextSeason(todayStr) {
  const ws = getWeekStart(todayStr);
  const nextMonday = addDays(ws, 7);
  const diff = Math.round((parseDateLocal(nextMonday).getTime() - parseDateLocal(todayStr).getTime()) / 86400000);
  return Math.max(1, diff);
}

// =========================================================================
// 2. MONUMENTS & SHARED ISLAND GROWTH CATALOG (6 Stages)
// =========================================================================

export const MONUMENTS = [
  {
    id: 'm_lighthouse',
    order: 1,
    name: 'The Lighthouse',
    emoji: '🗼',
    materials: 50,
    keystones: 0,
    rareMaterials: 0,
    perk: 'Summons 72h Seasonal Temporary Islands & builds the Shared Dock',
    expansionName: 'Outpost Sandbar',
    extraPlots: 4,
    duoAvatarUnlockId: 'av_held_brass_lantern',
    desc: 'Your first shared beacon — clears the ocean mist so drifting islands can dock.',
  },
  {
    id: 'm_boatyard',
    order: 2,
    name: 'Timber Boatyard',
    emoji: '⛵',
    materials: 120,
    keystones: 2,
    rareMaterials: 6,
    perk: '+1 free Shovel/day per player on Temporary Islands',
    expansionName: 'West Pier & Meadow',
    extraPlots: 6,
    duoAvatarUnlockId: 'av_head_builder_bandana',
    desc: 'Equips your expeditions with sturdy hulls and extra digging gear.',
  },
  {
    id: 'm_greenhouse',
    order: 3,
    name: 'The Greenhouse',
    emoji: '🌿',
    materials: 150,
    keystones: 2,
    rareMaterials: 8,
    perk: '+5 passive Duo Coins on every intact Advance day',
    expansionName: 'Botanical Terrace',
    extraPlots: 6,
    duoAvatarUnlockId: 'av_head_leaf_hat',
    desc: 'A sunlit glass conservatory that blooms alongside your duo streaks.',
  },
  {
    id: 'm_teahouse',
    order: 4,
    name: 'Tea Pavilion',
    emoji: '🍵',
    materials: 165,
    keystones: 2,
    rareMaterials: 10,
    perk: 'Generates 1 auto Bridge Brace every 14 intact duo days',
    expansionName: 'Stone Garden Cove',
    extraPlots: 8,
    duoAvatarUnlockId: 'av_outfit_cozy_robe',
    desc: 'A peaceful pavilion that reinforces the bridge against occasional storms.',
  },
  {
    id: 'm_observatory',
    order: 5,
    name: 'The Observatory',
    emoji: '🔭',
    materials: 180,
    keystones: 3,
    rareMaterials: 12,
    perk: 'Reveals a quadrant radar hint for hidden Relics on Temporary Islands',
    expansionName: 'Hilltop Overlook',
    extraPlots: 8,
    duoAvatarUnlockId: 'av_back_observatory_cape',
    desc: 'Maps the constellations above both islands and spots buried treasures.',
  },
  {
    id: 'm_spire',
    order: 6,
    name: 'Archipelago Spire',
    emoji: '🏛️',
    materials: 220,
    keystones: 3,
    rareMaterials: 15,
    perk: '+15% Duo Coins & anchors future friend-group archipelago bridges',
    expansionName: 'Full Shared Atoll',
    extraPlots: 10,
    duoAvatarUnlockId: 'av_flair_founder_badge',
    desc: 'The crowning monument of your shared island — ready for an entire archipelago.',
  },
];

export const SHARED_DECOR_CATALOG = [
  { id: 'sd_campfire', name: 'Cozy Campfire', emoji: '🔥', cost: 40, seasonId: null, desc: 'Warm gathering spot in the center of your shared space.' },
  { id: 'sd_sakura_arch', name: 'Sakura Gateway', emoji: '🌸', cost: 60, seasonId: 'spring_bloom', desc: 'Petal-covered shared archway.' },
  { id: 'sd_hammock', name: 'Twin Hammocks', emoji: '🏖️', cost: 60, seasonId: 'high_summer', desc: 'Swaying palm hammocks by the pier.' },
  { id: 'sd_sandstone_fountain', name: 'Sunstone Fountain', emoji: '⛲', cost: 60, seasonId: 'golden_sunset', desc: 'Molten-gold reflecting fountain.' },
  { id: 'sd_bonfire_pit', name: 'Autumn Bonfire', emoji: '🪵', cost: 60, seasonId: 'crisp_autumn', desc: 'Crackling harvest fire with log seats.' },
  { id: 'sd_glow_pond', name: 'Starlight Pond', emoji: '🌌', cost: 65, seasonId: 'twilight_dusk', desc: 'Bioluminescent lily pond.' },
  { id: 'sd_onsen_pool', name: 'Steaming Onsen', emoji: '♨️', cost: 65, seasonId: 'quiet_winter', desc: 'Geothermal hot spring surrounded by snow.' },
];

export const PERSONAL_SEASON_DECOR = [
  { id: 'pd_koi_pond', name: 'Koi Garden Pond', emoji: '🐟', cost: 50, seasonId: 'spring_bloom' },
  { id: 'pd_tiki_lanterns', name: 'Tiki Torch Row', emoji: '🏮', cost: 50, seasonId: 'high_summer' },
  { id: 'pd_string_lights', name: 'Amber String Lights', emoji: '💡', cost: 50, seasonId: 'golden_sunset' },
  { id: 'pd_cider_cart', name: 'Apple Cider Cart', emoji: '🍎', cost: 50, seasonId: 'crisp_autumn' },
  { id: 'pd_crystal_cluster', name: 'Moon Crystal Cluster', emoji: '💎', cost: 55, seasonId: 'twilight_dusk' },
  { id: 'pd_snowman_trio', name: 'Snowman Trio', emoji: '⛄', cost: 50, seasonId: 'quiet_winter' },
];

// =========================================================================
// 3. JOURNEY TAB: PERMANENT TRANSPORT UNLOCK LADDER
// =========================================================================

export const TRANSPORTS = [
  { id: 'tr_rope_raft', name: 'Rope & Wooden Raft', emoji: '🪢', needTreks: 0, leg: 'base', bonusStop: null, desc: 'Climb coastal cliffs & paddle calm shallows.' },
  { id: 'tr_sailboat', name: 'Wind Sailboat', emoji: '⛵', needTreks: 1, leg: 'crossing', bonusStop: 'Mid-Sea Driftwood (+10 💧)', desc: 'Upgrades water crossings with billowing sails.' },
  { id: 'tr_zipline', name: 'Cliff Zip-line', emoji: '🚡', needTreks: 3, leg: 'climb', bonusStop: 'Cliffside Nest (+12 💧)', desc: 'Zips straight across rugged chasms.' },
  { id: 'tr_glider', name: 'Wind Glider', emoji: '🪂', needTreks: 6, leg: 'ascent', bonusStop: 'Sky Perch (+15 💧)', desc: 'Soars over the final island ridge.' },
  { id: 'tr_balloon', name: 'Hot-Air Balloon', emoji: '🎈', needTreks: 10, leg: 'all', bonusStop: '+15% Journey Coins', desc: 'Floats serenely above every leg of the trek.' },
  { id: 'tr_airship', name: 'Lantern Airship', emoji: '🛸', needTreks: 15, leg: 'all', bonusStop: 'Extra Summit Chest Item', desc: 'Adapts visually to every weekly Season.' },
];

export function getUnlockedTransports(totalCompletedTreks) {
  return TRANSPORTS.map((t) => ({ ...t, unlocked: totalCompletedTreks >= t.needTreks }));
}

export function getActiveTransportForLeg(unlockedIds, leg) {
  const set = new Set(unlockedIds);
  if (set.has('tr_airship')) return TRANSPORTS.find((t) => t.id === 'tr_airship');
  if (set.has('tr_balloon')) return TRANSPORTS.find((t) => t.id === 'tr_balloon');
  if (leg === 'ascent' && set.has('tr_glider')) return TRANSPORTS.find((t) => t.id === 'tr_glider');
  if (leg === 'climb' && set.has('tr_zipline')) return TRANSPORTS.find((t) => t.id === 'tr_zipline');
  if (leg === 'crossing' && set.has('tr_sailboat')) return TRANSPORTS.find((t) => t.id === 'tr_sailboat');
  return TRANSPORTS[0];
}

// =========================================================================
// 4. PERSONAL ISLAND EXPANSION ZONES (Zoomed-in 4th Tab)
// =========================================================================

export const PERSONAL_ZONES = [
  { id: 'z_cove', name: 'Starter Cove', minLevel: 1, desc: 'Sandy shoreline, pier, and cozy campfire.' },
  { id: 'z_meadow', name: 'Sunlit Meadow', minLevel: 3, desc: 'Roomy clearing for your main home & gardens.' },
  { id: 'z_terrace', name: 'Woodland Terrace', minLevel: 6, desc: 'Elevated pine ridge and scenic trails.' },
  { id: 'z_waterfall', name: 'Waterfall Bluff', minLevel: 10, desc: 'Cascading creek, wooden footbridge & pond.' },
  { id: 'z_overlook', name: 'Hilltop Overlook', minLevel: 15, desc: 'Panoramic cliffside summit above the clouds.' },
];

// =========================================================================
// 5. AVATAR CATALOG (Very Basic Starter -> 6 Empty Unlockable Slots)
// =========================================================================

export const AVATAR_BASE_OPTIONS = {
  skinTones: ['#FDE2C8', '#F4C7A1', '#D99B6C', '#A96D46', '#6D422A'],
  hairStyles: [
    { id: 'short', name: 'Short' },
    { id: 'bob', name: 'Bob' },
    { id: 'curly', name: 'Curly' },
    { id: 'bun', name: 'Top Bun' },
    { id: 'spiky', name: 'Spiky' },
  ],
  hairColors: ['#2C2420', '#6B4423', '#C98A3D', '#A63A2B', '#4B5563', '#6D28D9'],
  expressions: [
    { id: 'smile', name: 'Calm Smile' },
    { id: 'happy', name: 'Big Grin' },
    { id: 'focused', name: 'Focused' },
  ],
};

export const AVATAR_ITEMS = [
  // HEADWEAR (starts empty!)
  { id: 'av_head_cap', slot: 'headwear', name: 'Explorer Cap', emoji: '🧢', source: 'journey', cost: 0, reqLabel: 'Complete 1 Weekly Trek', color: '#3B82F6' },
  { id: 'av_head_flower_crown', slot: 'headwear', name: 'Flower Crown', emoji: '🌸', source: 'shop', seasonId: 'spring_bloom', cost: 80, reqLabel: 'Spring Bloom Shop', color: '#F472B6' },
  { id: 'av_head_sunhat', slot: 'headwear', name: 'Straw Sunhat', emoji: '👒', source: 'shop', seasonId: 'high_summer', cost: 80, reqLabel: 'High Summer Shop', color: '#FBBF24' },
  { id: 'av_head_knit_beanie', slot: 'headwear', name: 'Knit Beanie', emoji: '🧶', source: 'shop', seasonId: 'crisp_autumn', cost: 80, reqLabel: 'Crisp Autumn Shop', color: '#EA580C' },
  { id: 'av_head_scarf_hood', slot: 'headwear', name: 'Frost Hood', emoji: '🧣', source: 'shop', seasonId: 'quiet_winter', cost: 80, reqLabel: 'Quiet Winter Shop', color: '#38BDF8' },
  { id: 'av_head_builder_bandana', slot: 'headwear', name: 'Builder Bandana', emoji: '🪢', source: 'monument', monumentId: 'm_boatyard', cost: 0, reqLabel: 'Build Timber Boatyard', color: '#F97316' },
  { id: 'av_head_leaf_hat', slot: 'headwear', name: 'Leaf Sprout Hat', emoji: '🌿', source: 'monument', monumentId: 'm_greenhouse', cost: 0, reqLabel: 'Build The Greenhouse', color: '#22C55E' },

  // OUTFIT (starts empty — starter wears plain neutral tunic!)
  { id: 'av_outfit_tunic', slot: 'outfit', name: 'Trail Tunic', emoji: '👕', source: 'dewdrops', cost: 45, reqLabel: '45 Dewdrops', color: '#0F8B8D' },
  { id: 'av_outfit_overalls', slot: 'outfit', name: 'Botanical Overalls', emoji: '👖', source: 'shop', seasonId: 'spring_bloom', cost: 80, reqLabel: 'Spring Bloom Shop', color: '#16A34A' },
  { id: 'av_outfit_parka', slot: 'outfit', name: 'Cozy Parka', emoji: '🧥', source: 'shop', seasonId: 'quiet_winter', cost: 80, reqLabel: 'Quiet Winter Shop', color: '#2563EB' },
  { id: 'av_outfit_cozy_robe', slot: 'outfit', name: 'Pavilion Robe', emoji: '👘', source: 'monument', monumentId: 'm_teahouse', cost: 0, reqLabel: 'Build Tea Pavilion', color: '#7C3AED' },

  // BACK / CAPE (starts empty!)
  { id: 'av_back_pack', slot: 'backCape', name: 'Canvas Backpack', emoji: '🎒', source: 'dewdrops', cost: 40, reqLabel: '40 Dewdrops', color: '#B45309' },
  { id: 'av_back_diver_pack', slot: 'backCape', name: 'Reef Diver Pack', emoji: '🤿', source: 'shop', seasonId: 'high_summer', cost: 80, reqLabel: 'High Summer Shop', color: '#0EA5E9' },
  { id: 'av_back_sun_cape', slot: 'backCape', name: 'Sun-Weaver Cape', emoji: '🧣', source: 'shop', seasonId: 'golden_sunset', cost: 80, reqLabel: 'Golden Sunset Shop', color: '#F59E0B' },
  { id: 'av_back_maple_poncho', slot: 'backCape', name: 'Maple Poncho', emoji: '🍁', source: 'shop', seasonId: 'crisp_autumn', cost: 80, reqLabel: 'Crisp Autumn Shop', color: '#DC2626' },
  { id: 'av_back_starlight_cloak', slot: 'backCape', name: 'Starlight Cloak', emoji: '🌌', source: 'shop', seasonId: 'twilight_dusk', cost: 85, reqLabel: 'Twilight Dusk Shop', color: '#6D28D9' },
  { id: 'av_back_observatory_cape', slot: 'backCape', name: 'Astrologer Cape', emoji: '✨', source: 'monument', monumentId: 'm_observatory', cost: 0, reqLabel: 'Build The Observatory', color: '#4F46E5' },

  // HELD ITEM (starts empty!)
  { id: 'av_held_rod', slot: 'heldItem', name: 'Bamboo Fishing Rod', emoji: '🎣', source: 'dewdrops', cost: 50, reqLabel: '50 Dewdrops', color: '#A16207' },
  { id: 'av_held_brass_lantern', slot: 'heldItem', name: 'Twin Brass Lantern', emoji: '🏮', source: 'monument', monumentId: 'm_lighthouse', cost: 0, reqLabel: 'Build The Lighthouse', color: '#F59E0B' },
  { id: 'av_held_compass', slot: 'heldItem', name: 'Amber Compass', emoji: '🧭', source: 'shop', seasonId: 'golden_sunset', cost: 75, reqLabel: 'Golden Sunset Shop', color: '#D97706' },
  { id: 'av_held_moth_lantern', slot: 'heldItem', name: 'Moth Glow Lantern', emoji: '🪩', source: 'shop', seasonId: 'twilight_dusk', cost: 80, reqLabel: 'Twilight Dusk Shop', color: '#22D3EE' },

  // FLAIR (starts empty!)
  { id: 'av_flair_stretch_star', slot: 'flair', name: 'Stretch Star Pin', emoji: '🌟', source: 'stretch', cost: 0, reqLabel: 'Hit 3 Stretch Goals', color: '#FACC15' },
  { id: 'av_flair_duel_crown', slot: 'flair', name: 'Weekend Duel Crown', emoji: '👑', source: 'minigame', cost: 0, reqLabel: 'Win a Temp Island 1v1 Mini-Game', color: '#F59E0B' },
  { id: 'av_flair_founder_badge', slot: 'flair', name: 'Archipelago Crest', emoji: '🏅', source: 'monument', monumentId: 'm_spire', cost: 0, reqLabel: 'Build Archipelago Spire', color: '#0EA5E9' },

  // COMPANION (starts empty!)
  { id: 'av_comp_butterfly', slot: 'companion', name: 'Sakura Butterfly', emoji: '🦋', source: 'relic', seasonId: 'spring_bloom', cost: 0, reqLabel: 'Spring Excavation Relic', color: '#F472B6' },
  { id: 'av_comp_crab', slot: 'companion', name: 'Tidepool Crab', emoji: '🦀', source: 'relic', seasonId: 'high_summer', cost: 0, reqLabel: 'Summer Excavation Relic', color: '#F97316' },
  { id: 'av_comp_fox', slot: 'companion', name: 'Sunset Fox', emoji: '🦊', source: 'relic', seasonId: 'golden_sunset', cost: 0, reqLabel: 'Golden Sunset Relic', color: '#EA580C' },
  { id: 'av_comp_owl', slot: 'companion', name: 'Harvest Owl', emoji: '🦉', source: 'relic', seasonId: 'crisp_autumn', cost: 0, reqLabel: 'Autumn Excavation Relic', color: '#92400E' },
  { id: 'av_comp_firefly', slot: 'companion', name: 'Starlight Firefly', emoji: '✨', source: 'relic', seasonId: 'twilight_dusk', cost: 0, reqLabel: 'Twilight Excavation Relic', color: '#38BDF8' },
  { id: 'av_comp_penguin', slot: 'companion', name: 'Onsen Penguin', emoji: '🐧', source: 'relic', seasonId: 'quiet_winter', cost: 0, reqLabel: 'Winter Excavation Relic', color: '#3B82F6' },
];

export const AVATAR_ITEM_BY_ID = Object.fromEntries(AVATAR_ITEMS.map((x) => [x.id, x]));

export function defaultAvatarLoadout(playerId = 'p1') {
  return {
    base: {
      skinTone: playerId === 'p1' ? '#F4C7A1' : '#D99B6C',
      hairStyle: playerId === 'p1' ? 'short' : 'curly',
      hairColor: '#2C2420',
      expression: 'smile',
    },
    headwearId: null,
    outfitId: null,
    backCapeId: null,
    heldItemId: null,
    flairId: null,
    companionId: null,
  };
}

// =========================================================================
// 6. COUNTABLE HABIT STRETCH GOAL EVALUATION
// =========================================================================

export function isCheckinStretchHit(habit, checkin) {
  if (!habit || !checkin || checkin.status !== 'completed') return false;
  if (habit.kind !== 'numeric') return false;
  const stretch = Number(habit.stretch_value || 0);
  const base = Number(habit.target_value || 0);
  if (stretch <= base || stretch <= 0) return false;
  return Number(checkin.numeric_value || 0) >= stretch;
}

export function computeStretchSummary({ playerId, habits, checkins, currentWeek }) {
  const habitById = new Map(habits.map((h) => [h.id, h]));
  let totalStretchStars = 0;
  let weeklyStretchBonusesUsedByHabit = {};
  const duoStretchDaysThisWeek = new Set();

  const sorted = [...checkins].sort((a, b) => a.date_str.localeCompare(b.date_str));
  const checkMap = new Map();
  for (const c of sorted) {
    checkMap.set(`${c.habit_id}|${c.player_id}|${c.date_str}`, c);
  }

  for (const c of sorted) {
    if (c.player_id !== playerId) continue;
    const h = habitById.get(c.habit_id);
    if (!isCheckinStretchHit(h, c)) continue;
    totalStretchStars += 1;
    if (c.date_str >= currentWeek) {
      weeklyStretchBonusesUsedByHabit[h.id] = (weeklyStretchBonusesUsedByHabit[h.id] || 0) + 1;
      if (h.owner_id === 'shared') {
        const other = playerId === 'p1' ? 'p2' : 'p1';
        const otherChk = checkMap.get(`${h.id}|${other}|${c.date_str}`);
        if (isCheckinStretchHit(h, otherChk)) {
          duoStretchDaysThisWeek.add(`${h.id}|${c.date_str}`);
        }
      }
    }
  }

  const weeklyCappedBonusCount = Object.values(weeklyStretchBonusesUsedByHabit)
    .reduce((sum, cnt) => sum + Math.min(STRETCH_WEEKLY_CAP_PER_HABIT, cnt), 0);

  return {
    totalStretchStars,
    weeklyStretchBonusesUsedByHabit,
    weeklyCappedBonusCount,
    duoStretchCountThisWeek: duoStretchDaysThisWeek.size,
  };
}

// =========================================================================
// 7. STRICT DUO PACT & BRIDGE SIMULATION (3-State Daily Rule)
// =========================================================================

export function evaluateDuoDayOutcome(dateStr, dailyDuoHabits, completedSet) {
  const applicable = dailyDuoHabits.filter((h) => !h.effective_from || h.effective_from <= dateStr);
  if (applicable.length === 0) {
    return { outcome: 'none', completedTogether: 0, total: 0, p1All: false, p2All: false };
  }
  let completedTogether = 0;
  let p1Done = 0;
  let p2Done = 0;
  for (const h of applicable) {
    const d1 = completedSet.has(`${h.id}|p1|${dateStr}`);
    const d2 = completedSet.has(`${h.id}|p2|${dateStr}`);
    if (d1) p1Done += 1;
    if (d2) p2Done += 1;
    if (d1 && d2) completedTogether += 1;
  }
  const p1All = p1Done === applicable.length;
  const p2All = p2Done === applicable.length;

  let outcome = 'slip';
  if (completedTogether === applicable.length) outcome = 'advance';
  else if (completedTogether > 0) outcome = 'hold_steady';
  else outcome = 'slip';

  return { outcome, completedTogether, total: applicable.length, p1All, p2All, p1Done, p2Done };
}

export function getDuoPactMultiplier(dailyHabitCount) {
  const n = Math.max(1, Math.min(4, dailyHabitCount || 1));
  return DUO_PACT_MULTIPLIERS[n] || 1.0;
}

export function getDuoStreakBonusPct(streakDays) {
  if (streakDays >= 14) return 0.4;
  if (streakDays >= 7) return 0.25;
  if (streakDays >= 4) return 0.15;
  return 0;
}

export function computeDuoWorldState({
  habits,
  checkins,
  startDate,
  todayStr,
  currentWeek,
  pausedDates = new Set(),
  manualCrackOffset = 0,
  completedMonumentIds = [],
  activeBlessing = null,
}) {
  const dailyDuoHabits = habits.filter(
    (h) => h.active && h.approval_status === 'approved' && h.owner_id === 'shared' && h.cadence === 'daily'
  );
  const weeklyDuoHabits = habits.filter(
    (h) => h.active && h.approval_status === 'approved' && h.owner_id === 'shared' && h.cadence === 'weekly'
  );

  const completedSet = new Set();
  for (const c of checkins) {
    if (c.status === 'completed') {
      completedSet.add(`${c.habit_id}|${c.player_id}|${c.date_str}`);
    }
  }

  const monSet = new Set(completedMonumentIds);
  let segmentsBuilt = 0;
  let isComplete = false;
  let cracks = 0;
  let streakDays = 0;
  let bestStreakDays = 0;
  let totalAdvanceDays = 0;
  let weeklyAdvanceCount = 0;
  let earnedMaterials = 0;
  let earnedCoins = 0;
  let bridgeBraces = 0;
  let intactStreakSinceBrace = 0;

  // Walk closed dates from startDate up to yesterdayStr, then apply todayStr if already Advance!
  let cursor = startDate;
  const maxLoop = 180;
  let steps = 0;

  while (cursor <= todayStr && steps < maxLoop) {
    steps += 1;
    const isToday = cursor === todayStr;
    const isPaused = pausedDates.has(cursor);
    const ev = evaluateDuoDayOutcome(cursor, dailyDuoHabits, completedSet);

    if (isPaused || ev.outcome === 'none') {
      cursor = addDays(cursor, 1);
      continue;
    }

    if (ev.outcome === 'advance') {
      totalAdvanceDays += 1;
      if (cursor >= currentWeek) weeklyAdvanceCount += 1;
      if (!isComplete) {
        segmentsBuilt = Math.min(BRIDGE_SEGMENTS_REQUIRED, segmentsBuilt + 1);
        if (segmentsBuilt >= BRIDGE_SEGMENTS_REQUIRED) isComplete = true;
        streakDays += 1;
        bestStreakDays = Math.max(bestStreakDays, streakDays);
      } else if (cracks > 0) {
        cracks = Math.max(0, cracks - 1);
      } else {
        streakDays += 1;
        bestStreakDays = Math.max(bestStreakDays, streakDays);
        intactStreakSinceBrace += 1;
        if (monSet.has('m_teahouse') && intactStreakSinceBrace >= 14) {
          bridgeBraces += 1;
          intactStreakSinceBrace = 0;
        }
        const mult = getDuoPactMultiplier(ev.total) * (1 + getDuoStreakBonusPct(streakDays));
        const matBoost = activeBlessing?.id === 'bl_summer_tailwind' ? 1.25 : 1.0;
        const coinBoost = (activeBlessing?.id === 'bl_golden_tide' ? 1.3 : 1.0) * (monSet.has('m_spire') ? 1.15 : 1.0);
        earnedMaterials += Math.round(BASE_DUO_MATERIALS * mult * matBoost);
        earnedCoins += Math.round(BASE_DUO_COINS * mult * coinBoost) + (monSet.has('m_greenhouse') ? 5 : 0);
      }
    } else if (ev.outcome === 'hold_steady') {
      // Holds bridge intact, no crack, no fog, streak unchanged!
    } else if (ev.outcome === 'slip' && !isToday) {
      // Only closed days (before today) can crack the bridge!
      if (isComplete) {
        if (bridgeBraces > 0) {
          bridgeBraces -= 1;
        } else {
          cracks = Math.min(MAX_BRIDGE_CRACKS, cracks + 1);
          streakDays = 0;
          intactStreakSinceBrace = 0;
        }
      }
    }
    cursor = addDays(cursor, 1);
  }

  // Apply any manual/persisted crack adjustment (e.g. Frost Ward or test crack)
  cracks = Math.max(0, Math.min(MAX_BRIDGE_CRACKS, cracks + manualCrackOffset));

  // Weekly Duo Keystones: count completed weeks where both players hit all weekly duo habits
  let keystonesEarned = 0;
  let wkCursor = getWeekStart(startDate);
  let wkGuard = 0;
  while (wkCursor <= currentWeek && wkGuard < 30) {
    wkGuard += 1;
    if (weeklyDuoHabits.length > 0) {
      const allWeeklyHit = weeklyDuoHabits.every((h) =>
        weeklyTargetHitInWeek(h, 'p1', wkCursor, checkins) &&
        weeklyTargetHitInWeek(h, 'p2', wkCursor, checkins)
      );
      if (allWeeklyHit) keystonesEarned += 1;
    }
    wkCursor = addDays(wkCursor, 7);
  }

  const todayEval = evaluateDuoDayOutcome(todayStr, dailyDuoHabits, completedSet);
  const waitingPlayerId = todayEval.p1All && !todayEval.p2All ? 'p1'
    : todayEval.p2All && !todayEval.p1All ? 'p2'
    : null;

  return {
    dailyDuoHabitCount: dailyDuoHabits.length,
    weeklyDuoHabitCount: weeklyDuoHabits.length,
    pactMultiplier: getDuoPactMultiplier(dailyDuoHabits.length),
    streakBonusPct: Math.round(getDuoStreakBonusPct(streakDays) * 100),
    segmentsBuilt,
    segmentsRequired: BRIDGE_SEGMENTS_REQUIRED,
    isComplete,
    cracks,
    maxCracks: MAX_BRIDGE_CRACKS,
    fogActive: isComplete && cracks > 0,
    sharedAccessible: isComplete && cracks === 0,
    streakDays,
    bestStreakDays,
    totalAdvanceDays,
    weeklyAdvanceCount,
    tempIslandChargeTarget: TEMP_ISLAND_ADVANCE_DAYS_REQUIRED,
    earnedMaterials,
    earnedCoins,
    keystonesEarned,
    bridgeBraces,
    todayStatus: todayEval,
    waitingPlayerId,
  };
}

// =========================================================================
// 8. WEEKLY JOURNEY PROGRESS (Normalized to Player's Personal Habits)
// =========================================================================

export function computeWeeklyJourneyProgress({ playerId, weekStart, habits, checkins, activeBlessing = null }) {
  const dates = getWeekDates(weekStart);
  const personalHabits = habits.filter(
    (h) => h.active && h.approval_status === 'approved' && (h.owner_id === playerId || h.owner_id === 'shared')
  );
  const dailyHabits = personalHabits.filter((h) => h.cadence === 'daily');
  const weeklyHabits = personalHabits.filter((h) => h.cadence === 'weekly');

  const checkMap = new Map();
  for (const c of checkins) {
    if (c.player_id === playerId && c.status === 'completed') {
      checkMap.set(`${c.habit_id}|${c.date_str}`, c);
    }
  }

  let nodes = 0;
  const perDayNodes = {};
  for (const d of dates) {
    let dayFrac = 0;
    if (dailyHabits.length > 0) {
      const done = dailyHabits.filter((h) => checkMap.has(`${h.id}|${d}`)).length;
      dayFrac = done / dailyHabits.length;
    }
    // Stretch goal bonus (+0.35 node, capped per habit per week)
    let stretchAdd = 0;
    for (const h of personalHabits) {
      const c = checkMap.get(`${h.id}|${d}`);
      if (isCheckinStretchHit(h, c)) stretchAdd += 0.35;
    }
    const dayGain = dayFrac + Math.min(0.7, stretchAdd);
    perDayNodes[d] = Number(dayGain.toFixed(2));
    nodes += dayGain;
  }

  for (const h of weeklyHabits) {
    if (isCumulativeWeeklyHabit(h)) {
      const targetVal = Math.max(1, Number(h.target_value || 1));
      const total = getWeeklyNumericTotal(h.id, playerId, weekStart, checkins);
      nodes += Math.min(1, total / targetVal) * 0.75;
    } else {
      const target = Math.max(1, Number(h.target_count || 1));
      const cnt = dates.filter((d) => checkMap.has(`${h.id}|${d}`)).length;
      nodes += Math.min(1, cnt / target) * 0.75;
    }
  }

  if (activeBlessing?.id === 'bl_starlight_stride') {
    nodes *= 1.3;
  }

  const clamped = Math.min(7, Number(nodes.toFixed(2)));
  return {
    nodeProgress: clamped,
    currentNodeIndex: Math.min(6, Math.floor(clamped)),
    reachedSummit: clamped >= 6.8,
    perDayNodes,
  };
}

// =========================================================================
// 9. 5x5 PUSH-YOUR-LUCK EXCAVATION GRID GENERATOR
// =========================================================================

function seededRng(seedStr) {
  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += 0x6D2B79F5;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateExcavationGrid(seedStr) {
  const rng = seededRng(seedStr);
  const total = EXCAVATION_GRID_SIZE * EXCAVATION_GRID_SIZE; // 25
  // 2 Relic caches, 7 Rare Material nodes, 6 Duo Coin pockets, 10 empty sand tiles
  const pool = [
    'relic', 'relic',
    'rare_mat', 'rare_mat', 'rare_mat', 'rare_mat', 'rare_mat', 'rare_mat', 'rare_mat',
    'coins', 'coins', 'coins', 'coins', 'coins', 'coins',
    'empty', 'empty', 'empty', 'empty', 'empty', 'empty', 'empty', 'empty', 'empty', 'empty',
  ];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  const tiles = [];
  for (let r = 0; r < EXCAVATION_GRID_SIZE; r++) {
    for (let c = 0; c < EXCAVATION_GRID_SIZE; c++) {
      const idx = r * EXCAVATION_GRID_SIZE + c;
      tiles.push({
        idx,
        r,
        c,
        loot: pool[idx],
        dug: false,
        dugBy: null,
        glimmer: 'cold',
      });
    }
  }

  // Compute warm/cold glimmer hints based on orthogonal/diagonal neighbors
  for (const tile of tiles) {
    let hasRelicAdj = false;
    let hasRareAdj = false;
    for (const other of tiles) {
      if (other.idx === tile.idx) continue;
      if (Math.abs(other.r - tile.r) <= 1 && Math.abs(other.c - tile.c) <= 1) {
        if (other.loot === 'relic') hasRelicAdj = true;
        if (other.loot === 'rare_mat') hasRareAdj = true;
      }
    }
    tile.glimmer = hasRelicAdj ? 'hot' : hasRareAdj ? 'warm' : 'cold';
  }

  return tiles;
}

export function getRelicQuadrantHint(tiles) {
  const relic = tiles.find((t) => t.loot === 'relic' && !t.dug);
  if (!relic) return null;
  const ns = relic.r < 2 ? 'North' : 'South';
  const ew = relic.c < 2 ? 'West' : 'East';
  return `${ns}-${ew} quadrant`;
}

export function getPersonalZoneForLevel(level) {
  let unlockedCount = 1;
  for (let i = 0; i < PERSONAL_ZONES.length; i++) {
    if (level >= PERSONAL_ZONES[i].minLevel) unlockedCount = i + 1;
  }
  return {
    unlockedZones: PERSONAL_ZONES.slice(0, unlockedCount),
    nextZone: PERSONAL_ZONES[unlockedCount] || null,
    totalZones: PERSONAL_ZONES.length,
  };
}

export function getDefaultTodayStr(now = new Date()) {
  return formatDateLocal(now);
}
