// RivalUp Twin Islands v3 — Rich SVG Art: Avatars, 6 Auto Seasons, Zoomable Personal Island,
// Shared Island + Cracked/Foggy Bridge, Journey Transports, and 6 Playable 1v1 Async Mini-Games.

export function avatarCharacterSvg(player, { x = 0, y = 0, scale = 1, pose = 'idle', showShadow = true } = {}) {
  const loadout = player?.avatar?.loadout || {
    base: { skinTone: '#F4C7A1', hairStyle: 'short', hairColor: '#2C2420', expression: 'smile' },
    headwearId: null,
    outfitId: null,
    backCapeId: null,
    heldItemId: null,
    flairId: null,
    companionId: null,
  };
  const b = loadout.base || {};
  const skin = b.skinTone || '#F4C7A1';
  const hairCol = b.hairColor || '#2C2420';
  const hairStyle = b.hairStyle || 'short';
  const expr = b.expression || 'smile';

  // Starter character is intentionally very basic (neutral tunic); outfit slot overrides when unlocked & equipped!
  const outfitColors = {
    av_outfit_tunic: ['#0F8B8D', '#14B8A6'],
    av_outfit_overalls: ['#16A34A', '#1D4ED8'],
    av_outfit_parka: ['#2563EB', '#E0F2FE'],
    av_outfit_cozy_robe: ['#7C3AED', '#FDE68A'],
  };
  const [bodyMain, bodyTrim] = loadout.outfitId && outfitColors[loadout.outfitId]
    ? outfitColors[loadout.outfitId]
    : ['#E2E8F0', '#CBD5E1']; // Very basic starter neutral tunic!

  // Back / Cape layer (behind body — empty at start)
  let backSvg = '';
  if (loadout.backCapeId === 'av_back_pack') {
    backSvg = `<rect x="-9" y="-17" width="5" height="10" rx="2" fill="#B45309" stroke="#78350F" stroke-width=".7"/>`;
  } else if (loadout.backCapeId === 'av_back_diver_pack') {
    backSvg = `<rect x="-9.5" y="-17" width="4.5" height="10" rx="2" fill="#0EA5E9"/><circle cx="-7.2" cy="-18" r="1.4" fill="#FDE047"/>`;
  } else if (loadout.backCapeId === 'av_back_sun_cape') {
    backSvg = `<path d="M-6 -17 L-12 -3 L0 -5 L11 -3 L6 -17 Z" fill="#F59E0B" opacity=".92"/>`;
  } else if (loadout.backCapeId === 'av_back_maple_poncho') {
    backSvg = `<path d="M-8 -17 L-11 -6 L0 -4 L11 -6 L8 -17 Z" fill="#DC2626"/>`;
  } else if (loadout.backCapeId === 'av_back_starlight_cloak' || loadout.backCapeId === 'av_back_observatory_cape') {
    backSvg = `<path d="M-6 -17 L-13 -2 L0 -5 L12 -2 L6 -17 Z" fill="${loadout.backCapeId === 'av_back_starlight_cloak' ? '#581C87' : '#312E81'}"/><circle cx="-7" cy="-8" r=".9" fill="#FDE047"/><circle cx="7" cy="-6" r=".8" fill="#38BDF8"/>`;
  }

  // Hair layer (basic starter options)
  let hairSvg = '';
  if (hairStyle === 'short') {
    hairSvg = `<path d="M-6.5 -25 Q-6 -33 0 -33 Q6 -33 6.5 -25 Q3 -28 -3 -28 Z" fill="${hairCol}"/>`;
  } else if (hairStyle === 'bob') {
    hairSvg = `<path d="M-7.5 -21 Q-8 -33 0 -33 Q8 -33 7.5 -21 L6 -21 Q5 -28 -5 -28 L-6 -21 Z" fill="${hairCol}"/>`;
  } else if (hairStyle === 'curly') {
    hairSvg = `<g fill="${hairCol}"><circle cx="-5.5" cy="-28" r="3.4"/><circle cx="0" cy="-31" r="3.8"/><circle cx="5.5" cy="-28" r="3.4"/><circle cx="-6" cy="-24" r="2.4"/><circle cx="6" cy="-24" r="2.4"/></g>`;
  } else if (hairStyle === 'bun') {
    hairSvg = `<circle cx="0" cy="-34.5" r="3.2" fill="${hairCol}"/><path d="M-6.5 -25 Q-6 -32.5 0 -32.5 Q6 -32.5 6.5 -25 Q2 -28 -2 -28 Z" fill="${hairCol}"/>`;
  } else {
    hairSvg = `<path d="M-6.5 -25 L-7 -31 L-3 -29 L0 -34 L3 -29 L7 -31 L6.5 -25 Q2 -28 -2 -28 Z" fill="${hairCol}"/>`;
  }

  // Expression
  const mouthSvg = expr === 'happy'
    ? `<path d="M-2 -21.8 Q0 -19.5 2 -21.8" fill="none" stroke="#1E293B" stroke-width="1.1" stroke-linecap="round"/>`
    : expr === 'focused'
      ? `<line x1="-1.6" y1="-21.2" x2="1.6" y2="-21.2" stroke="#1E293B" stroke-width="1.1" stroke-linecap="round"/>`
      : `<path d="M-1.7 -21.5 Q0 -20.2 1.7 -21.5" fill="none" stroke="#1E293B" stroke-width="1" stroke-linecap="round"/>`;

  // Headwear layer (empty at start!)
  let headSvg = '';
  if (loadout.headwearId === 'av_head_cap') {
    headSvg = `<path d="M-7 -29 Q0 -36 7 -29 Z" fill="#3B82F6"/><rect x="-7" y="-29.5" width="16" height="2" rx="1" fill="#1D4ED8"/>`;
  } else if (loadout.headwearId === 'av_head_flower_crown') {
    headSvg = `<g><circle cx="-5" cy="-30" r="2.2" fill="#F472B6"/><circle cx="0" cy="-31.5" r="2.4" fill="#FDE047"/><circle cx="5" cy="-30" r="2.2" fill="#C084FC"/></g>`;
  } else if (loadout.headwearId === 'av_head_sunhat') {
    headSvg = `<ellipse cx="0" cy="-29.5" rx="11.5" ry="2.4" fill="#FBBF24"/><path d="M-6 -29.5 Q0 -36 6 -29.5 Z" fill="#F59E0B"/>`;
  } else if (loadout.headwearId === 'av_head_knit_beanie') {
    headSvg = `<path d="M-7 -28 Q0 -36.5 7 -28 Z" fill="#EA580C"/><circle cx="0" cy="-35.5" r="2.2" fill="#FEF3C7"/>`;
  } else if (loadout.headwearId === 'av_head_scarf_hood') {
    headSvg = `<path d="M-8 -24 Q-8 -35 0 -35 Q8 -35 8 -24" fill="none" stroke="#38BDF8" stroke-width="3.2" stroke-linecap="round"/>`;
  } else if (loadout.headwearId === 'av_head_builder_bandana') {
    headSvg = `<rect x="-6.8" y="-30.2" width="13.6" height="2.6" rx="1.2" fill="#F97316"/><path d="M6.5 -29 L10.5 -27.5 L9.5 -25.5 L6.5 -27.5 Z" fill="#EA580C"/>`;
  } else if (loadout.headwearId === 'av_head_leaf_hat') {
    headSvg = `<path d="M0 -31 Q-5 -37 -1 -39 Q3 -36 0 -31 Z" fill="#22C55E"/><path d="M0 -31 Q6 -36 4 -39 Q0 -37 0 -31 Z" fill="#4ADE80"/>`;
  }

  // Flair (empty at start — Duel Crown or Stretch Star or Founder Badge!)
  let flairSvg = '';
  if (loadout.flairId === 'av_flair_duel_crown' || player?.avatar?.hasWeeklyDuelCrown) {
    flairSvg = `<path d="M-4.5 -35 L-3.5 -40 L-1 -37.5 L0 -41.5 L1 -37.5 L3.5 -40 L4.5 -35 Z" fill="#F59E0B" stroke="#92400E" stroke-width=".6"/>`;
  } else if (loadout.flairId === 'av_flair_stretch_star') {
    flairSvg = `<circle cx="4.5" cy="-14.5" r="2.2" fill="#FACC15" stroke="#fff" stroke-width=".6"/>`;
  } else if (loadout.flairId === 'av_flair_founder_badge') {
    flairSvg = `<polygon points="0,-16 2,-13 0,-10 -2,-13" fill="#38BDF8" stroke="#fff" stroke-width=".6"/>`;
  }

  // Held item (empty at start!)
  let heldSvg = '';
  const armRight = pose === 'wave'
    ? `<line x1="6" y1="-15" x2="11" y2="-23" stroke="${skin}" stroke-width="2.4" stroke-linecap="round"/>`
    : `<line x1="6" y1="-15" x2="9.5" y2="-10" stroke="${skin}" stroke-width="2.4" stroke-linecap="round"/>`;
  const hx = pose === 'wave' ? 11 : 10;
  const hy = pose === 'wave' ? -23 : -10;
  if (loadout.heldItemId === 'av_held_brass_lantern') {
    heldSvg = `<g transform="translate(${hx},${hy})"><circle r="7" fill="#FDE047" opacity=".35"/><rect x="-2.4" y="0" width="4.8" height="6" rx="1.4" fill="#F59E0B"/><rect x="-1.2" y="1.4" width="2.4" height="3" fill="#FEF9C3"/></g>`;
  } else if (loadout.heldItemId === 'av_held_moth_lantern') {
    heldSvg = `<g transform="translate(${hx},${hy})"><circle r="8" fill="#22D3EE" opacity=".35"/><circle cx="0" cy="2.5" r="3" fill="#67E8F9"/></g>`;
  } else if (loadout.heldItemId === 'av_held_compass') {
    heldSvg = `<g transform="translate(${hx},${hy})"><circle r="3" fill="#F59E0B" stroke="#78350F" stroke-width=".7"/><line x1="-1.5" y1="1" x2="1.5" y2="-1" stroke="#DC2626" stroke-width="1"/></g>`;
  } else if (loadout.heldItemId === 'av_held_rod') {
    heldSvg = `<g transform="translate(${hx},${hy})"><line x1="0" y1="2" x2="8" y2="-14" stroke="#92400E" stroke-width="1.3" stroke-linecap="round"/><line x1="8" y1="-14" x2="9" y2="2" stroke="#94A3B8" stroke-width=".7"/></g>`;
  }

  // Companion (empty at start!)
  let compSvg = '';
  const compMap = {
    av_comp_butterfly: `<g transform="translate(-15,-26)" class="anim-floaty"><ellipse cx="-2.2" cy="0" rx="2.6" ry="1.8" fill="#F472B6"/><ellipse cx="2.2" cy="0" rx="2.6" ry="1.8" fill="#F9A8D4"/></g>`,
    av_comp_crab: `<g transform="translate(-14,-3)"><ellipse rx="4" ry="2.6" fill="#F97316"/><circle cx="-1.5" cy="-2.2" r=".8" fill="#0F172A"/><circle cx="1.5" cy="-2.2" r=".8" fill="#0F172A"/></g>`,
    av_comp_fox: `<g transform="translate(-15,-5)"><ellipse rx="4.5" ry="3" fill="#EA580C"/><polygon points="-4,-2 -5,-6 -1.5,-3" fill="#EA580C"/><polygon points="2,-2 4,-6 0,-3" fill="#EA580C"/><circle cx="-1" cy="-1" r=".7" fill="#fff"/></g>`,
    av_comp_owl: `<g transform="translate(-14,-24)" class="anim-floaty"><ellipse rx="3.4" ry="4.2" fill="#92400E"/><circle cx="-1.2" cy="-1.2" r="1.2" fill="#FEF08A"/><circle cx="1.2" cy="-1.2" r="1.2" fill="#FEF08A"/></g>`,
    av_comp_firefly: `<g transform="translate(-15,-25)" class="anim-star"><circle r="4.5" fill="#38BDF8" opacity=".32"/><circle r="1.8" fill="#BAE6FD"/></g>`,
    av_comp_penguin: `<g transform="translate(-14,-5)"><ellipse rx="3.4" ry="4.5" fill="#1E293B"/><ellipse cx="0" cy=".5" rx="2" ry="3" fill="#fff"/><polygon points="0,-2 2.4,-1 0,0" fill="#F59E0B"/></g>`,
  };
  if (loadout.companionId && compMap[loadout.companionId]) compSvg = compMap[loadout.companionId];

  return `
    <g transform="translate(${x},${y}) scale(${scale})">
      ${showShadow ? `<ellipse cx="0" cy="0" rx="7.5" ry="2.6" fill="rgba(15,23,42,.16)"/>` : ''}
      ${compSvg}
      ${backSvg}
      <line x1="-2.5" y1="-6" x2="-2.8" y2="-.5" stroke="#475569" stroke-width="2.4" stroke-linecap="round"/>
      <line x1="2.5" y1="-6" x2="2.8" y2="-.5" stroke="#475569" stroke-width="2.4" stroke-linecap="round"/>
      <rect x="-6" y="-18" width="12" height="12.5" rx="5" fill="${bodyMain}" stroke="rgba(15,23,42,.15)" stroke-width=".7"/>
      <rect x="-5.5" y="-11" width="11" height="2.4" rx="1" fill="${bodyTrim}" opacity=".85"/>
      <line x1="-6" y1="-15" x2="-9" y2="-10" stroke="${skin}" stroke-width="2.4" stroke-linecap="round"/>
      ${armRight}
      <circle cx="0" cy="-24" r="6.8" fill="${skin}" stroke="rgba(15,23,42,.1)" stroke-width=".6"/>
      <circle cx="-2.2" cy="-24.2" r=".95" fill="#0F172A"/>
      <circle cx="2.2" cy="-24.2" r=".95" fill="#0F172A"/>
      ${mouthSvg}
      ${hairSvg}
      ${headSvg}
      ${flairSvg}
      ${heldSvg}
    </g>`;
}

// =========================================================================
// SEASONAL PARTICLES & SKY ATMOSPHERE (6 Distinct Automatic Seasons)
// =========================================================================

export function seasonParticlesSvg(season, viewW = 400, startY = 150, h = 320) {
  const pt = season.particleType;
  if (pt === 'stars') {
    const pts = [[34, 170, 1.1], [82, 160, 0.8], [136, 182, 1.2], [198, 165, 0.9], [255, 174, 1.3], [312, 162, 0.9], [368, 180, 1.1], [62, 224, 0.8], [342, 232, 0.9]];
    return `<g>
      <g transform="translate(212,188)"><circle r="38" fill="#C084FC" opacity=".16"/><path d="M6 -18 A 18 18 0 1 0 6 18 A 8 18 0 1 1 6 -18 Z" fill="#FEF3C7"/></g>
      ${pts.map(([x, y, s], i) => `<path d="M${x} ${y - 4 * s} L${x + s} ${y - s} L${x + 4 * s} ${y} L${x + s} ${y + s} L${x} ${y + 4 * s} L${x - s} ${y + s} L${x - 4 * s} ${y} L${x - s} ${y - s} Z" fill="${i % 2 ? '#BAE6FD' : '#FEF3C7'}" class="anim-star" style="animation-delay:${(i * 0.35).toFixed(2)}s"/>`).join('')}
      <line x1="290" y1="176" x2="342" y2="196" stroke="#E9D5FF" stroke-width="1.6" stroke-linecap="round" opacity=".65" class="anim-star"/>
    </g>`;
  }
  if (pt === 'embers') {
    // Golden Sunset (purple-to-amber glowing sun)
    return `<g>
      <g transform="translate(200,224)"><circle r="54" fill="#F59E0B" opacity=".2"/><circle r="34" fill="#FDE047" opacity=".32"/><circle r="21" fill="#FEF08A"/></g>
      ${[[70, 210], [140, 240], [268, 225], [330, 248], [195, 275]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="2.2" fill="#FDE68A" class="anim-star" style="animation-delay:${i * 0.4}s"/>`).join('')}
    </g>`;
  }
  if (pt === 'snow') {
    const flakes = [[44, 182], [96, 220], [154, 178], [218, 212], [274, 186], [338, 225], [120, 278], [295, 270], [372, 195]];
    return `<g fill="#FFFFFF">${flakes.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 2 ? 2.4 : 1.7}" opacity=".88" class="anim-floaty" style="animation-delay:${i * 0.25}s"/>`).join('')}</g>`;
  }
  if (pt === 'leaves') {
    const leaves = [[58, 195, '#EA580C'], [134, 218, '#F59E0B'], [264, 192, '#DC2626'], [334, 232, '#EA580C'], [190, 250, '#F59E0B']];
    return `<g>${leaves.map(([x, y, c], i) => `<ellipse cx="${x}" cy="${y}" rx="3.8" ry="2" fill="${c}" transform="rotate(${i * 35} ${x} ${y})" class="anim-floaty" style="animation-delay:${i * 0.3}s"/>`).join('')}</g>`;
  }
  if (pt === 'petals') {
    const petals = [[54, 198], [128, 182], [248, 204], [322, 188], [176, 254], [358, 242]];
    return `<g fill="#F9A8D4">${petals.map(([x, y], i) => `<ellipse cx="${x}" cy="${y}" rx="3.2" ry="1.8" transform="rotate(${i * 42} ${x} ${y})" opacity=".88" class="anim-floaty" style="animation-delay:${i * 0.28}s"/>`).join('')}</g>`;
  }
  // Summer sunbeams
  return `<g>
    <g transform="translate(200,192)"><circle r="48" fill="#FDE047" opacity=".18"/><circle r="30" fill="#FDE047" opacity=".28"/><circle r="19" fill="#FEF08A"/></g>
    <g class="anim-cloud" style="animation-duration:26s" opacity=".5"><path d="M0 194 Q5 189 10 194 Q15 189 20 194" fill="none" stroke="#334155" stroke-width="1.5" stroke-linecap="round"/></g>
  </g>`;
}

// =========================================================================
// SHARED ISLAND + CRACKED/FOGGY BRIDGE + MONUMENTS + TEMP ISLAND DOCK
// =========================================================================

function monumentMiniSvg(id, x, y, stage = 3, isNight = false) {
  if (stage <= 0) {
    return `<g transform="translate(${x},${y})"><rect x="-7" y="-3" width="14" height="3" rx="1" fill="#CBD5E1"/><line x1="-5" y1="-3" x2="-5" y2="-11" stroke="#94A3B8" stroke-width="1.2"/><line x1="5" y1="-3" x2="5" y2="-11" stroke="#94A3B8" stroke-width="1.2"/></g>`;
  }
  if (id === 'm_lighthouse') {
    return `<g transform="translate(${x},${y})">
      <path d="M-5.5 0 L-3.8 -22 L3.8 -22 L5.5 0 Z" fill="#FFFDF8" stroke="rgba(15,23,42,.15)" stroke-width=".6"/>
      <rect x="-4.3" y="-14" width="8.6" height="3.5" fill="#F97316"/>
      <rect x="-3.5" y="-26.5" width="7" height="4.5" rx="1" fill="#FDE047"/>
      <path d="M-4.5 -26.5 L0 -31 L4.5 -26.5 Z" fill="#EA580C"/>
      <polygon points="3.5,-24.5 28,-32 28,-17" fill="#FDE047" opacity="${isNight ? '.42' : '.2'}"/>
    </g>`;
  }
  if (id === 'm_boatyard') {
    return `<g transform="translate(${x},${y})">
      <rect x="-9" y="-9" width="18" height="9" rx="1.5" fill="#D97706"/>
      <path d="M-11 -9 L0 -17 L11 -9 Z" fill="#92400E"/>
      <path d="M6 -2 L14 -2 L12 2 L8 2 Z" fill="#FFF7ED"/>
      <path d="M10 -2 L10 -12 L15 -4 Z" fill="#38BDF8"/>
    </g>`;
  }
  if (id === 'm_greenhouse') {
    return `<g transform="translate(${x},${y})">
      <path d="M-10 0 V-8 A10 10 0 0 1 10 -8 V0 Z" fill="#BAE6FD" opacity=".82" stroke="#0F8B8D" stroke-width="1.2"/>
      <circle cx="-3" cy="-5" r="3" fill="#22C55E"/><circle cx="3" cy="-4" r="2.6" fill="#4ADE80"/>
    </g>`;
  }
  if (id === 'm_teahouse') {
    return `<g transform="translate(${x},${y})">
      <rect x="-9" y="-10" width="18" height="10" fill="#FEF3C7"/>
      <path d="M-13 -10 Q0 -20 13 -10 Z" fill="#DC2626"/>
      <rect x="-3" y="-7" width="6" height="7" rx="1" fill="#92400E"/>
    </g>`;
  }
  if (id === 'm_observatory') {
    return `<g transform="translate(${x},${y})">
      <rect x="-8" y="-10" width="16" height="10" rx="1.5" fill="#E2E8F0"/>
      <path d="M-9 -10 A9 9 0 0 1 9 -10 Z" fill="#6366F1"/>
      <line x1="2" y1="-16" x2="10" y2="-22" stroke="#FDE047" stroke-width="2" stroke-linecap="round"/>
    </g>`;
  }
  // m_spire
  return `<g transform="translate(${x},${y})">
    <path d="M-6 0 L0 -32 L6 0 Z" fill="#F8FAFC" stroke="#0EA5E9" stroke-width=".9"/>
    <circle cx="0" cy="-34" r="3" fill="#FDE047"/>
  </g>`;
}

export function duoBridgeAndSharedSvg({ world, season, p1, p2, leftPlayer, rightPlayer, isNight, leftAnchor, rightAnchor }) {
  const b = world.bridge;
  const sh = world.sharedIsland;
  const lp = leftPlayer || p1;
  const rp = rightPlayer || p2;
  const cx = 200;
  const cy = 328;

  // Bridge planks from Left -> Center and Center -> Right
  const renderSpan = (ax, ay, bx, by, side) => {
    const N = 5;
    const out = [];
    for (let i = 0; i < N; i++) {
      const t = (i + 0.5) / N;
      const px = ax + (bx - ax) * t;
      const py = ay + (by - ay) * t + Math.sin(t * Math.PI) * 5;
      const built = b.isComplete || (side === 'L' ? i < b.segmentsBuilt : (N - 1 - i) < b.segmentsBuilt);
      const isCrackedPlank = b.cracks > 0 && ((side === 'L' && i >= N - b.cracks) || (side === 'R' && i < b.cracks));
      if (isCrackedPlank) {
        out.push(`<g transform="translate(${px.toFixed(1)},${py.toFixed(1)})">
          <rect x="-4" y="-2.2" width="8" height="4.4" rx="1.2" fill="#94A3B8" stroke="#475569" stroke-width=".8"/>
          <path d="M-2 -3 L1 0 L-1 3" stroke="#EF4444" stroke-width="1.3" fill="none"/>
        </g>`);
      } else if (built) {
        out.push(`<rect x="${(px - 4.2).toFixed(1)}" y="${(py - 2.3).toFixed(1)}" width="8.4" height="4.6" rx="1.5" fill="${world.pause.isPaused ? '#93C5FD' : '#EE8A3C'}" stroke="rgba(15,23,42,.15)" stroke-width=".5"/>`);
      } else {
        out.push(`<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="2" fill="#CBD5E1" opacity=".7"/>`);
      }
    }
    return out.join('');
  };

  // Shared Island grows physically with each completed Monument (stage 0..6) with v2 two-tone sculpted rock shading
  const rx = b.isComplete ? 28 + Math.min(6, sh.stage) * 3.8 : 16;
  const ry = b.isComplete ? 8.5 + Math.min(6, sh.stage) * 0.9 : 5;

  const sharedBase = b.isComplete
    ? `<g>
        <path d="M${cx - rx} ${cy} C${cx - rx + 3} ${cy + 22} ${cx - 14} ${cy + 36} ${cx} ${cy + 40} C${cx + 14} ${cy + 36} ${cx + rx - 3} ${cy + 22} ${cx + rx} ${cy} Z" fill="#B48B6B"/>
        <path d="M${cx + 3} ${cy + 4} C${cx + 16} ${cy + 6} ${cx + rx - 4} ${cy + 3} ${cx + rx} ${cy} C${cx + rx - 3} ${cy + 22} ${cx + 14} ${cy + 36} ${cx} ${cy + 40} C${cx + 7} ${cy + 28} ${cx + 8} ${cy + 15} ${cx + 3} ${cy + 4} Z" fill="#9F7759" opacity=".78"/>
        <ellipse cx="${cx}" cy="${cy + 2.4}" rx="${rx}" ry="${ry + 1.2}" fill="${season.lip}"/>
        <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${season.grass}"/>
        <ellipse cx="${cx - 6}" cy="${cy - 2}" rx="${rx * 0.46}" ry="${ry * 0.4}" fill="${season.grassHi}" opacity=".72"/>
        ${sh.monuments.filter((m) => m.completed).map((m, idx) => {
          const offsets = [[-13, -1], [13, -2], [0, -5], [-20, 3], [20, 2], [0, -8]];
          const [ox, oy] = offsets[idx % offsets.length];
          return monumentMiniSvg(m.id, cx + ox, cy + oy, 3, isNight);
        }).join('')}
        ${sh.monuments.filter((m) => m.isActive).map((m) => monumentMiniSvg(m.id, cx, cy + 2, m.stageCompleted, isNight)).join('')}
        ${(sh.placedDecor || []).map((pd) => {
          const dx = cx + ((pd.x - 50) / 50) * (rx * 0.72);
          const dy = cy + ((pd.y - 50) / 50) * (ry * 0.65);
          return `<circle cx="${dx.toFixed(1)}" cy="${dy.toFixed(1)}" r="3.2" fill="#F97316" stroke="#fff" stroke-width=".9"/>`;
        }).join('')}
      </g>`
    : `<g opacity=".45"><ellipse cx="${cx}" cy="${cy + 2}" rx="18" ry="5" fill="${season.water}" stroke="#fff" stroke-dasharray="3 3" stroke-width="1"/></g>`;

  // Fog shroud over Shared Island when bridge has cracks > 0!
  const fogOverlay = b.fogActive
    ? `<g opacity=".9" class="anim-floaty">
        <ellipse cx="${cx - 14}" cy="${cy - 8}" rx="22" ry="12" fill="#E2E8F0"/>
        <ellipse cx="${cx + 12}" cy="${cy - 10}" rx="24" ry="13" fill="#F1F5F9"/>
        <ellipse cx="${cx}" cy="${cy - 2}" rx="34" ry="13" fill="#FFFFFF" opacity=".95"/>
        <text x="${cx}" y="${cy - 1}" text-anchor="middle" font-size="9" font-weight="800" fill="#B91C1C">🌫️ ${b.cracks} crack${b.cracks > 1 ? 's' : ''}</text>
      </g>`
    : '';

  // Waiting Avatar walking halfway onto bridge on THEIR side (left for active user, right for partner)
  let bridgeAvatar = '';
  if (b.waitingPlayerId && !b.fogActive) {
    const isLeft = b.waitingPlayerId === lp.id;
    const wp = isLeft ? lp : rp;
    const ax = isLeft ? 168 : 232;
    bridgeAvatar = avatarCharacterSvg(wp, { x: ax, y: cy - 3, scale: 0.72, pose: 'wave' });
  }

  // Docked Seasonal Temporary Island floating above Shared Island with v2 two-tone sculpted rock shading
  let tempIslandSvg = '';
  if (world.tempIsland?.isActive) {
    const tx = 200;
    const ty = 248;
    const ti = world.tempIsland.meta;
    tempIslandSvg = `
      <g opacity="${b.fogActive ? '0.52' : '1'}">
        <path d="M${cx} ${cy - 12} Q206 286 ${tx} ${ty + 18}" fill="none" stroke="${b.fogActive ? '#94A3B8' : '#FDE047'}" stroke-width="1.6" stroke-dasharray="3 4"/>
        <g class="anim-floaty" transform="translate(${tx},${ty})">
          <path d="M-26 0 C-22 14 -10 22 0 25 C10 22 22 14 26 0 Z" fill="#B48B6B"/>
          <path d="M3 3 C14 5 22 3 26 0 C22 14 10 22 0 25 C6 17 7 10 3 3 Z" fill="#9F7759" opacity=".78"/>
          <ellipse cx="0" cy="1.8" rx="26" ry="7.8" fill="${season.lip}"/>
          <ellipse cx="0" cy="0" rx="26" ry="7.2" fill="${season.grass}"/>
          <ellipse cx="-6" cy="-1.6" rx="12" ry="3" fill="${season.grassHi}" opacity=".75"/>
          <circle cx="0" cy="-13" r="11" fill="${ti.accent}" opacity=".18"/>
          <text x="0" y="-7" text-anchor="middle" font-size="16">${ti.emoji}</text>
        </g>
      </g>`;
  }

  return `
    <g>
      ${tempIslandSvg}
      ${renderSpan(leftAnchor.x, leftAnchor.y, cx - rx + 2, cy, 'L')}
      ${renderSpan(cx + rx - 2, cy, rightAnchor.x, rightAnchor.y, 'R')}
      ${sharedBase}
      ${bridgeAvatar}
      ${fogOverlay}
    </g>`;
}

// =========================================================================
// BIGGER, DETAILED, ZOOMABLE PERSONAL ISLAND (4th Tab & Tap-to-Zoom)
// =========================================================================

export function personalIslandZoomSvg(p, season, isNight, getVariantValue, helpers) {
  const st = p.island;
  const zonesCount = st.zones?.unlockedZones?.length || 1;
  const rockCols = getVariantValue(p, 'rock') || ['#B48B6B', '#9F7759'];
  const roofCol = getVariantValue(p, 'roof') || p.color;
  const waterCol = getVariantValue(p, 'water') || season.water;
  const placed = p.placedDecor || [];
  const seasonDecor = p.personalSeasonDecor || [];

  const cx = 230;
  const ty = 178;
  const rx = 132 + (zonesCount - 1) * 14; // Literally grows bigger as you unlock zones!
  const ry = 32 + (zonesCount - 1) * 2.5;

  const out = [];

  // Seasonal sky particles in background
  out.push(seasonParticlesSvg(season, 460, 0, 220));

  // Rainbow Arch (if placed)
  if (placed.includes('d_rainbow')) {
    out.push(`<g transform="translate(${cx},${ty - 10}) scale(1.65)">${helpers.rainbowSvg(0, 0)}</g>`);
  }

  // Water ripples below floating island
  out.push(`<ellipse cx="${cx}" cy="${ty + 112}" rx="${rx * 0.72}" ry="11" fill="${waterCol}" opacity=".28"/>`);

  // Main rocky underside (detailed multi-facet cliff)
  out.push(`<path d="M${cx - rx} ${ty} C${cx - rx + 12} ${ty + 72} ${cx - 56} ${ty + 114} ${cx} ${ty + 124} C${cx + 56} ${ty + 114} ${cx + rx - 12} ${ty + 72} ${cx + rx} ${ty} Z" fill="${rockCols[0]}"/>`);
  out.push(`<path d="M${cx + 16} ${ty + 10} C${cx + 76} ${ty + 18} ${cx + rx - 10} ${ty + 12} ${cx + rx} ${ty} C${cx + rx - 12} ${ty + 72} ${cx + 56} ${ty + 114} ${cx} ${ty + 124} C${cx + 28} ${ty + 90} ${cx + 34} ${ty + 46} ${cx + 16} ${ty + 10} Z" fill="${rockCols[1]}" opacity=".72"/>`);

  // Zone 4: Waterfall Bluff cascade off cliff
  if (zonesCount >= 4 || placed.includes('d_waterfall')) {
    out.push(`<g transform="translate(${cx + 42},${ty + 18})"><path d="M-8 0 Q-5 36 -7 84 L8 84 Q10 36 7 0 Z" fill="${waterCol}" opacity=".85"/><path d="M-2 8 V78 M3 14 V72" stroke="#fff" stroke-width="1.8" stroke-dasharray="5 7" opacity=".75"/></g>`);
  }

  // Main grass top + sandy Starter Cove lip
  out.push(`<ellipse cx="${cx}" cy="${ty + 6}" rx="${rx}" ry="${ry + 3}" fill="${season.lip}"/>`);
  out.push(`<ellipse cx="${cx}" cy="${ty}" rx="${rx}" ry="${ry}" fill="${season.grass}"/>`);
  out.push(`<ellipse cx="${cx - 32}" cy="${ty - 7}" rx="${rx * 0.48}" ry="${ry * 0.42}" fill="${season.grassHi}" opacity=".72"/>`);

  // Zone 1: Starter Cove (sandy beach edge + little wooden dock + campfire)
  out.push(`<path d="M${cx - rx + 18} ${ty + 14} Q${cx - 65} ${ty + 28} ${cx - 12} ${ty + 22} Q${cx - 48} ${ty + 12} ${cx - rx + 18} ${ty + 14} Z" fill="#FDE68A" opacity=".82"/>`);
  out.push(`<g transform="translate(${cx - rx + 16},${ty + 18})"><rect x="-18" y="-3" width="24" height="6" rx="1.5" fill="#A16207"/><line x1="-14" y1="3" x2="-14" y2="12" stroke="#78350F" stroke-width="2"/><line x1="-2" y1="3" x2="-2" y2="12" stroke="#78350F" stroke-width="2"/></g>`);
  // Cozy campfire with animated glow
  out.push(`<g transform="translate(${cx - 72},${ty + 16})"><circle r="10" fill="#F97316" opacity="${isNight ? '.35' : '.16'}"/><ellipse rx="6" ry="2.4" fill="#78350F"/><path d="M-3 0 Q0 -9 3 0 Z" fill="#F97316" class="anim-floaty"/><path d="M-1.5 0 Q0 -5.5 1.5 0 Z" fill="#FDE047"/></g>`);

  // Zone 2: Sunlit Meadow stone footpath & garden bed
  if (zonesCount >= 2) {
    out.push(`<g fill="#E2E8F0" opacity=".85"><ellipse cx="${cx - 28}" cy="${ty + 12}" rx="6" ry="2.4"/><ellipse cx="${cx - 12}" cy="${ty + 15}" rx="5.5" ry="2.2"/><ellipse cx="${cx + 5}" cy="${ty + 14}" rx="6" ry="2.4"/></g>`);
  }

  // Zone 3: Woodland Terrace (elevated grassy hill on right back)
  if (zonesCount >= 3) {
    out.push(`<ellipse cx="${cx + 68}" cy="${ty - 14}" rx="48" ry="15" fill="${season.lip}"/><ellipse cx="${cx + 68}" cy="${ty - 17}" rx="46" ry="13" fill="${season.grassHi}"/>`);
  }

  // Zone 5: Hilltop Overlook (high scenic peak in back-left)
  if (zonesCount >= 5) {
    out.push(`<path d="M${cx - 94} ${ty - 10} Q${cx - 68} ${ty - 46} ${cx - 38} ${ty - 10} Z" fill="${season.lip}"/><ellipse cx="${cx - 66}" cy="${ty - 24}" rx="22" ry="7" fill="${season.grassHi}"/>`);
  }

  // Trees (more lush at zoomed scale!)
  const treeCoords = [[-104, -4, 1.15], [-74, -14, 1.25], [82, -16, 1.2], [112, -4, 1.1], [44, -20, 1.05], [-34, -22, 0.95]];
  treeCoords.slice(0, Math.max(2, st.trees + 1)).forEach(([dx, dy, sc]) => {
    out.push(helpers.isTree(cx + dx, ty + dy, sc, season, st.wilted));
  });

  // Bushes
  [[96, 4], [-96, 6], [24, -14], [-18, -16]].slice(0, st.bushes).forEach(([dx, dy]) => {
    out.push(helpers.bushSvg(cx + dx, ty + dy, season));
  });

  // Main Building (larger & more detailed up close!)
  out.push(`<g transform="translate(${cx - 36},${ty + 2}) scale(1.38)">${helpers.buildingSvg(st.tier, 0, 0, roofCol, isNight)}</g>`);

  // Placed Prestige & Chest Decor
  if (placed.includes('d_lighthouse')) out.push(`<g transform="translate(${cx + 88},${ty + 2}) scale(1.25)">${helpers.decorSvg('d_lighthouse', 0, 0, p, isNight)}</g>`);
  if (placed.includes('d_observatory')) out.push(`<g transform="translate(${cx + 34},${ty - 8}) scale(1.25)">${helpers.decorSvg('d_observatory', 0, 0, p, isNight)}</g>`);
  if (placed.includes('d_sakura_arch')) out.push(`<g transform="translate(${cx + 16},${ty + 10}) scale(1.25)">${helpers.decorSvg('d_sakura_arch', 0, 0, p, isNight)}</g>`);
  if (placed.includes('d_mailbox')) out.push(`<g transform="translate(${cx - 88},${ty + 14}) scale(1.2)">${helpers.decorSvg('d_mailbox', 0, 0, p, isNight)}</g>`);
  if (placed.includes('d_lantern')) out.push(`<g transform="translate(${cx - 56},${ty + 18}) scale(1.2)">${helpers.decorSvg('d_lantern', 0, 0, p, isNight)}</g>`);
  if (placed.includes('d_fountain')) out.push(`<g transform="translate(${cx + 62},${ty + 12}) scale(1.28)">${helpers.decorSvg('d_fountain', 0, 0, p, isNight)}</g>`);
  if (placed.includes('d_balloon')) out.push(`<g transform="translate(${cx + 108},${ty - 4}) scale(1.18)">${helpers.decorSvg('d_balloon', 0, 0, p, isNight)}</g>`);

  // Seasonal Personal Decor badges on island
  seasonDecor.forEach((sdId, i) => {
    const sx = cx + (i % 2 === 0 ? -16 : 48) + i * 8;
    const sy = ty + 20 - (i % 2) * 8;
    const em = { pd_koi_pond: '🐟', pd_tiki_lanterns: '🏮', pd_string_lights: '💡', pd_cider_cart: '🍎', pd_crystal_cluster: '💎', pd_snowman_trio: '⛄' }[sdId] || '✨';
    out.push(`<text x="${sx}" y="${sy}" font-size="16" text-anchor="middle">${em}</text>`);
  });

  // Weeds & Flowers
  [[-14, 16], [24, 18], [52, 14]].slice(0, st.weeds).forEach(([dx, dy]) => out.push(helpers.weedSvg(cx + dx, ty + dy)));
  [[-64, 16], [-42, 20], [-8, 22], [18, 21], [42, 18], [84, 14]].slice(0, st.flowers).forEach(([dx, dy], i) => {
    out.push(helpers.flowerSvg(cx + dx, ty + dy, season.flowers[i % season.flowers.length]));
  });

  // Player's Customizable Avatar living on their zoomed-in Personal Island!
  out.push(`<g class="anim-floaty">${avatarCharacterSvg(p, { x: cx + 6, y: ty + 14, scale: 1.25, pose: 'idle' })}</g>`);

  return `<svg viewBox="0 0 460 320" style="width:100%;height:100%;display:block;overflow:visible">${out.join('')}</svg>`;
}

// =========================================================================
// JOURNEY TAB: TRANSPORT & TERRAIN ART (Rope, Raft, Sailboat, Zip-line, Glider, Balloon)
// =========================================================================

export function transportBadgeSvg(transportId, x, y) {
  if (transportId === 'tr_airship') {
    return `<g transform="translate(${x},${y})" class="anim-floaty"><ellipse cx="0" cy="-16" rx="18" ry="9" fill="#6366F1"/><rect x="-7" y="-5" width="14" height="6" rx="2" fill="#92400E"/><circle cx="14" cy="-16" r="3" fill="#FDE047"/></g>`;
  }
  if (transportId === 'tr_balloon') {
    return `<g transform="translate(${x},${y})" class="anim-floaty"><ellipse cx="0" cy="-22" rx="13" ry="15" fill="#F43F5E"/><path d="M0 -37 Q-6 -22 0 -7 Q6 -22 0 -37 Z" fill="#FDE047"/><rect x="-4" y="-4" width="8" height="5" rx="1.5" fill="#B45309"/></g>`;
  }
  if (transportId === 'tr_glider') {
    return `<g transform="translate(${x},${y})" class="anim-floaty"><path d="M-20 -18 Q0 -30 20 -18 L0 -12 Z" fill="#38BDF8" stroke="#0284C7" stroke-width="1"/><line x1="-10" y1="-15" x2="0" y2="-4" stroke="#475569" stroke-width=".9"/><line x1="10" y1="-15" x2="0" y2="-4" stroke="#475569" stroke-width=".9"/></g>`;
  }
  if (transportId === 'tr_zipline') {
    return `<g transform="translate(${x},${y})"><line x1="-22" y1="-26" x2="22" y2="-18" stroke="#334155" stroke-width="1.6"/><circle cx="0" cy="-22" r="3.2" fill="#F59E0B"/><line x1="0" y1="-19" x2="0" y2="-10" stroke="#475569" stroke-width="1.2"/></g>`;
  }
  if (transportId === 'tr_sailboat') {
    return `<g transform="translate(${x},${y})" class="anim-floaty"><path d="M-14 2 L14 2 L10 8 L-10 8 Z" fill="#B45309"/><path d="M0 2 L0 -18 L13 -3 Z" fill="#FFFFFF" stroke="#0F8B8D" stroke-width="1"/></g>`;
  }
  // Rope & Raft starter
  return `<g transform="translate(${x},${y})"><rect x="-12" y="2" width="24" height="5" rx="2" fill="#A16207" stroke="#78350F" stroke-width=".8"/><line x1="-10" y1="-22" x2="-10" y2="2" stroke="#D97706" stroke-width="1.6" stroke-dasharray="3 2"/></g>`;
}

// =========================================================================
// 6 PLAYABLE 1v1 ASYNCHRONOUS MINI-GAMES (Fast 30-35s Interactive Canvas/DOM)
// =========================================================================

export function runSeasonalMiniGame({ mountEl, miniGame, season, onFinish, sfx }) {
  let score = 0;
  let timeLeft = miniGame.durationSec || 30;
  let timerId = null;
  let spawnId = null;
  let rafId = null;
  let ended = false;

  const stopAll = () => {
    ended = true;
    clearInterval(timerId);
    clearInterval(spawnId);
    cancelAnimationFrame(rafId);
  };

  const finish = () => {
    if (ended) return;
    stopAll();
    onFinish(Math.max(0, score));
  };

  const renderHud = () => {
    const sEl = mountEl.querySelector('#mg-score');
    const tEl = mountEl.querySelector('#mg-time');
    if (sEl) sEl.textContent = String(score);
    if (tEl) tEl.textContent = `${timeLeft}s`;
  };

  mountEl.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
      <div style="font-size:15px;font-weight:800">${miniGame.emoji} ${miniGame.name}</div>
      <div style="display:flex;gap:8px">
        <span style="padding:4px 10px;border-radius:999px;background:#FEF3C7;font-size:12px;font-weight:800">Score: <span id="mg-score">0</span></span>
        <span style="padding:4px 10px;border-radius:999px;background:#E0F2FE;font-size:12px;font-weight:800">⏱ <span id="mg-time">${timeLeft}s</span></span>
      </div>
    </div>
    <div id="mg-arena" class="mg-arena" style="background:${season.journeyBg}"></div>
    <div style="margin-top:8px;display:flex;justify-content:space-between;align-items:center">
      <span style="font-size:11px;color:#64748B">${miniGame.instructions}</span>
      <button id="mg-quit" class="btn-soft">Finish Early</button>
    </div>`;

  mountEl.querySelector('#mg-quit').onclick = finish;
  const arena = mountEl.querySelector('#mg-arena');

  timerId = setInterval(() => {
    timeLeft -= 1;
    renderHud();
    if (timeLeft <= 0) finish();
  }, 1000);

  // Variant 1: Constellation Trace (Tap 1 -> 5 in order)
  if (miniGame.id === 'mg_constellation') {
    let nextNum = 1;
    const spawnConstellation = () => {
      arena.innerHTML = '';
      nextNum = 1;
      const pts = [];
      for (let i = 1; i <= 5; i++) {
        const px = 14 + Math.random() * 72;
        const py = 14 + Math.random() * 72;
        pts.push([px, py]);
        const btn = document.createElement('button');
        btn.className = 'mg-star-btn';
        btn.textContent = String(i);
        btn.style.left = `${px}%`;
        btn.style.top = `${py}%`;
        btn.onclick = () => {
          if (ended) return;
          if (i === nextNum) {
            btn.classList.add('hit');
            btn.disabled = true;
            score += 2;
            nextNum += 1;
            sfx.tick();
            renderHud();
            if (nextNum > 5) {
              score += 5;
              sfx.coin();
              renderHud();
              spawnConstellation();
            }
          } else {
            score = Math.max(0, score - 1);
            renderHud();
          }
        };
        arena.appendChild(btn);
      }
    };
    spawnConstellation();
    return stopAll;
  }

  // Variant 2: Tide Pool Dash (Fast 3x4 Memory Pair Match)
  if (miniGame.id === 'mg_tide_dash') {
    const emojis = ['🐚', '🦀', '⭐', '🐠', '🪸', '🦪'];
    const buildBoard = () => {
      arena.innerHTML = '';
      const deck = [...emojis, ...emojis].sort(() => Math.random() - 0.5);
      let open = [];
      let matched = 0;
      const grid = document.createElement('div');
      grid.className = 'mg-match-grid';
      deck.forEach((em, idx) => {
        const card = document.createElement('button');
        card.className = 'mg-match-card';
        card.textContent = '🌊';
        card.onclick = () => {
          if (ended || card.dataset.done || open.includes(card) || open.length >= 2) return;
          card.textContent = em;
          card.classList.add('flipped');
          open.push(card);
          sfx.tick();
          if (open.length === 2) {
            const [a, b] = open;
            if (a.textContent === b.textContent) {
              a.dataset.done = '1';
              b.dataset.done = '1';
              score += 4;
              matched += 1;
              open = [];
              sfx.coin();
              renderHud();
              if (matched === emojis.length) {
                score += 6;
                renderHud();
                setTimeout(() => { if (!ended) buildBoard(); }, 250);
              }
            } else {
              setTimeout(() => {
                a.textContent = '🌊';
                b.textContent = '🌊';
                a.classList.remove('flipped');
                b.classList.remove('flipped');
                open = [];
              }, 380);
            }
          }
        };
        grid.appendChild(card);
      });
      arena.appendChild(grid);
    };
    buildBoard();
    return stopAll;
  }

  // Variant 3: Lantern Stack (Precision Timing Stacker)
  if (miniGame.id === 'mg_lantern_stack') {
    let pos = 50;
    let dir = 1;
    let speed = 1.65;
    let stacked = 0;
    arena.innerHTML = `
      <div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px">
        <div style="font-size:12px;font-weight:800;color:#fff;text-shadow:0 1px 4px rgba(0,0,0,.3)">Stack Count: <span id="ls-cnt">0</span></div>
        <div style="position:relative;width:84%;height:34px;border-radius:999px;background:rgba(255,255,255,.32);overflow:hidden">
          <div style="position:absolute;left:38%;width:24%;top:0;bottom:0;background:rgba(250,204,21,.45);border-left:2px dashed #fff;border-right:2px dashed #fff"></div>
          <div id="ls-lantern" style="position:absolute;top:3px;left:50%;transform:translateX(-50%);font-size:24px;line-height:1">🏮</div>
        </div>
        <button id="ls-drop" class="nx-btn btn-primary" style="padding:12px 26px">DROP LANTERN 🏮</button>
      </div>`;
    const lanternEl = arena.querySelector('#ls-lantern');
    const cntEl = arena.querySelector('#ls-cnt');
    const step = () => {
      if (ended) return;
      pos += dir * speed;
      if (pos >= 92) { pos = 92; dir = -1; }
      if (pos <= 8) { pos = 8; dir = 1; }
      lanternEl.style.left = `${pos}%`;
      rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
    arena.querySelector('#ls-drop').onclick = () => {
      if (ended) return;
      const dist = Math.abs(pos - 50);
      if (dist <= 6) {
        score += 5;
        stacked += 1;
        speed = Math.min(3.4, speed + 0.14);
        sfx.coin();
      } else if (dist <= 14) {
        score += 2;
        stacked += 1;
        sfx.tick();
      } else {
        score = Math.max(0, score - 1);
      }
      cntEl.textContent = String(stacked);
      renderHud();
    };
    return stopAll;
  }

  // Variants 4, 5, 6: Target Catch / Tap Arcade (Blossom Catch, Orchard Rush, Snowball Buoy Toss)
  const presets = {
    mg_blossom_catch: [
      { emoji: '🌺', pts: 3, weight: 0.25 },
      { emoji: '🌸', pts: 1, weight: 0.55 },
      { emoji: '🌪️', pts: -2, weight: 0.20 },
    ],
    mg_orchard_rush: [
      { emoji: '🍎', pts: 2, weight: 0.45 },
      { emoji: '🌰', pts: 3, weight: 0.30 },
      { emoji: '🐛', pts: -2, weight: 0.25 },
    ],
    mg_buoy_toss: [
      { emoji: '🎯', pts: 3, weight: 0.30 },
      { emoji: '🧊', pts: 1, weight: 0.50 },
      { emoji: '💣', pts: -2, weight: 0.20 },
    ],
  };
  const items = presets[miniGame.id] || presets.mg_blossom_catch;

  const spawnTarget = () => {
    if (ended) return;
    const r = Math.random();
    let acc = 0;
    let pick = items[0];
    for (const it of items) {
      acc += it.weight;
      if (r <= acc) { pick = it; break; }
    }
    const el = document.createElement('button');
    el.className = 'mg-target';
    el.textContent = pick.emoji;
    el.style.left = `${10 + Math.random() * 80}%`;
    el.style.top = `${12 + Math.random() * 72}%`;
    el.onclick = () => {
      if (ended) return;
      score = Math.max(0, score + pick.pts);
      if (pick.pts > 1) sfx.coin(); else sfx.tick();
      renderHud();
      el.remove();
    };
    arena.appendChild(el);
    setTimeout(() => el.remove(), 1450);
  };

  spawnTarget();
  spawnId = setInterval(spawnTarget, 520);
  return stopAll;
}
