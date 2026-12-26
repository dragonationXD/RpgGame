import { EventBus } from '../core/EventBus';
import {
  CAVITY_SUGAR_THRESHOLD,
  FATAL_BLOOD_THRESHOLD_PCT,
  GameState,
} from '../core/GameState';
import { SoundManager } from '../core/SoundManager';
import type { GameStateSnapshot, InjuryInstance, LimbPart } from '../core/types';
import { getAllergenDef } from '../data/allergies';
import { COMBAT_HEROES } from '../data/enemies';
import { getItemDef } from '../data/items';
import { TOOL_NAME_KEYS } from '../data/party';
import { t } from '../i18n/I18nManager';

const ZONE_COORDS: Record<string, { x: number; y: number }> = {
  'bodyZone.forehead': { x: 100, y: 36 },
  'bodyZone.left_eye': { x: 90, y: 46 },
  'bodyZone.right_eye': { x: 110, y: 46 },
  'bodyZone.nose': { x: 100, y: 53 },
  'bodyZone.left_cheek': { x: 86, y: 56 },
  'bodyZone.right_cheek': { x: 114, y: 56 },
  'bodyZone.mouth': { x: 100, y: 63 },
  'bodyZone.chin': { x: 100, y: 70 },
  'bodyZone.left_jaw': { x: 85, y: 66 },
  'bodyZone.right_jaw': { x: 115, y: 66 },
  'bodyZone.shoulder': { x: 69, y: 92 },
  'bodyZone.chest': { x: 100, y: 114 },
  'bodyZone.rib': { x: 114, y: 138 },
  'bodyZone.left_arm': { x: 54, y: 132 },
  'bodyZone.forearm': { x: 146, y: 148 },
  'bodyZone.right_arm': { x: 146, y: 132 },
  'bodyZone.left_leg': { x: 83, y: 214 },
  'bodyZone.leg': { x: 83, y: 204 },
  'bodyZone.right_leg': { x: 117, y: 214 },
};

function renderPortraitSvg(snap: GameStateSnapshot): string {
  const lostLeftEye = snap.permanentLosses.lostEyes.includes('left_eye');
  const lostRightEye = snap.permanentLosses.lostEyes.includes('right_eye');
  const hasConjunctivitis = snap.conjunctivitisCount > 0;
  const eyeFill = hasConjunctivitis ? '#ef4444' : '#1b2632';

  return `
    <svg class="profile-avatar-svg" viewBox="0 0 88 88" width="76" height="76" aria-hidden="true">
      <defs>
        <radialGradient id="avatarGlow" cx="50%" cy="40%" r="60%">
          <stop offset="0%" stop-color="rgba(87, 214, 190, 0.28)" />
          <stop offset="100%" stop-color="rgba(11, 18, 28, 0.9)" />
        </radialGradient>
      </defs>
      <circle cx="44" cy="44" r="42" fill="url(#avatarGlow)" stroke="#57d6be" stroke-width="2" />
      <!-- Shoulders / rescue jacket -->
      <path d="M16 80 C18 62, 70 62, 72 80 Z" fill="#34697a" stroke="#182b34" stroke-width="1.5" />
      <rect x="37" y="64" width="14" height="16" fill="#57d6be" opacity="0.9" />
      <!-- Neck -->
      <rect x="37" y="53" width="14" height="13" rx="4" fill="#deae88" />
      <!-- Head -->
      <ellipse cx="44" cy="40" rx="18" ry="20" fill="#f0c5a0" stroke="#b98965" stroke-width="1.5" />
      <!-- Hair peeking beneath helmet -->
      <path d="M26 36 C26 24, 62 24, 62 36 C56 31, 32 31, 26 36 Z" fill="#3a2a20" />
      <!-- Rescue Helmet -->
      <path d="M23 30 C23 13, 65 13, 65 30 Z" fill="#f2b450" stroke="#a8731e" stroke-width="1.5" />
      <rect x="20" y="28" width="48" height="5" rx="2.5" fill="#e5a238" />
      <rect x="39" y="18" width="10" height="7" rx="1.5" fill="#57d6be" opacity="0.85" />
      <!-- Eyes / Eyepatch -->
      ${
        lostLeftEye
          ? `<rect x="31" y="37" width="10" height="7" rx="2" fill="#12161f" /><line x1="26" y1="39" x2="32" y2="40" stroke="#12161f" stroke-width="2" />`
          : `<circle cx="36.5" cy="40.5" r="2.8" fill="${eyeFill}" /><circle cx="35.5" cy="39.5" r="0.9" fill="#ffffff" />`
      }
      ${
        lostRightEye
          ? `<rect x="47" y="37" width="10" height="7" rx="2" fill="#12161f" /><line x1="56" y1="40" x2="62" y2="39" stroke="#12161f" stroke-width="2" />`
          : `<circle cx="51.5" cy="40.5" r="2.8" fill="${eyeFill}" /><circle cx="50.5" cy="39.5" r="0.9" fill="#ffffff" />`
      }
      <!-- Determined mouth -->
      <path d="M39 50 Q44 52 49 50" fill="none" stroke="#8a5a42" stroke-width="1.8" stroke-linecap="round" />
    </svg>
  `;
}

function renderFullBodySvg(snap: GameStateSnapshot): string {
  const lostLimbs = snap.permanentLosses.lostLimbs;
  const metalLimbs = snap.prostheticLimbs;
  const lostEyes = snap.permanentLosses.lostEyes;
  const lostTeeth = snap.permanentLosses.lostTeeth;

  const hasInjuryIn = (zoneKey: string) =>
    snap.injuries.some((inj) => inj.bodyZoneKey === zoneKey);
  const hasInfectionIn = (zoneKey: string) =>
    snap.injuries.some(
      (inj) => inj.type === 'limb_infection' && inj.bodyZoneKey === zoneKey,
    );

  const hasGloves = snap.equipped.hands === 'work_gloves';
  const hasHarness = snap.equipped.harness === 'foreman_harness';

  const leftArmLost = lostLimbs.includes('left_arm');
  const rightArmLost = lostLimbs.includes('right_arm');
  const leftLegLost = lostLimbs.includes('left_leg');
  const rightLegLost = lostLimbs.includes('right_leg');

  const leftArmMetal = metalLimbs.includes('left_arm');
  const rightArmMetal = metalLimbs.includes('right_arm');
  const leftLegMetal = metalLimbs.includes('left_leg');
  const rightLegMetal = metalLimbs.includes('right_leg');

  const leftEyeLost = lostEyes.includes('left_eye');
  const rightEyeLost = lostEyes.includes('right_eye');
  const leftEyePink = snap.injuries.some(
    (i) => i.type === 'conjunctivitis' && i.bodyZoneKey === 'bodyZone.left_eye',
  );
  const rightEyePink = snap.injuries.some(
    (i) => i.type === 'conjunctivitis' && i.bodyZoneKey === 'bodyZone.right_eye',
  );
  const hasCavity = snap.injuries.some((i) => i.type === 'cavity');

  const leftArmSvg = leftArmMetal
    ? `
      <g>
        <rect x="44" y="88" width="20" height="72" rx="9" fill="#9aa8b8" stroke="#57d6be" stroke-width="1.6" />
        <rect x="46" y="92" width="5" height="62" rx="2" fill="#dce6f0" opacity="0.65" />
        <rect x="43" y="118" width="22" height="6" rx="2" fill="#57d6be" />
        <circle cx="54" cy="166" r="8" fill="#c7d3e0" stroke="#57d6be" stroke-width="1.4" />
      </g>
    `
    : leftArmLost
      ? `
      <g>
        <rect x="44" y="88" width="20" height="72" rx="9" fill="none" stroke="rgba(234,97,97,0.45)" stroke-dasharray="4 4" stroke-width="1.5" />
        <rect x="44" y="88" width="20" height="24" rx="8" fill="#34697a" />
        <rect x="43" y="106" width="22" height="9" rx="3" fill="#eef4f8" stroke="#b9c6d2" stroke-width="1" />
      </g>
    `
      : `
      <g>
        ${hasInfectionIn('bodyZone.left_arm') ? `<rect x="41" y="85" width="26" height="86" rx="12" fill="rgba(234,97,97,0.22)" stroke="#ea6161" stroke-width="1.5" />` : ''}
        <rect x="44" y="88" width="20" height="72" rx="9" fill="#34697a" stroke="${hasInjuryIn('bodyZone.left_arm') ? '#ea6161' : '#1b3843'}" stroke-width="1.5" />
        <circle cx="54" cy="166" r="8" fill="${hasGloves ? '#d9a441' : '#f0c5a0'}" stroke="${hasGloves ? '#f5d07a' : '#b98965'}" stroke-width="1.4" />
      </g>
    `;

  const rightArmSvg = rightArmMetal
    ? `
      <g>
        <rect x="136" y="88" width="20" height="72" rx="9" fill="#9aa8b8" stroke="#57d6be" stroke-width="1.6" />
        <rect x="149" y="92" width="5" height="62" rx="2" fill="#dce6f0" opacity="0.65" />
        <rect x="135" y="118" width="22" height="6" rx="2" fill="#57d6be" />
        <circle cx="146" cy="166" r="8" fill="#c7d3e0" stroke="#57d6be" stroke-width="1.4" />
      </g>
    `
    : rightArmLost
      ? `
      <g>
        <rect x="136" y="88" width="20" height="72" rx="9" fill="none" stroke="rgba(234,97,97,0.45)" stroke-dasharray="4 4" stroke-width="1.5" />
        <rect x="136" y="88" width="20" height="24" rx="8" fill="#34697a" />
        <rect x="135" y="106" width="22" height="9" rx="3" fill="#eef4f8" stroke="#b9c6d2" stroke-width="1" />
      </g>
    `
      : `
      <g>
        ${hasInfectionIn('bodyZone.right_arm') ? `<rect x="133" y="85" width="26" height="86" rx="12" fill="rgba(234,97,97,0.22)" stroke="#ea6161" stroke-width="1.5" />` : ''}
        <rect x="136" y="88" width="20" height="72" rx="9" fill="#34697a" stroke="${hasInjuryIn('bodyZone.right_arm') || hasInjuryIn('bodyZone.forearm') ? '#ea6161' : '#1b3843'}" stroke-width="1.5" />
        <circle cx="146" cy="166" r="8" fill="${hasGloves ? '#d9a441' : '#f0c5a0'}" stroke="${hasGloves ? '#f5d07a' : '#b98965'}" stroke-width="1.4" />
      </g>
    `;

  const leftLegSvg = leftLegMetal
    ? `
      <g>
        <rect x="70" y="171" width="25" height="86" rx="8" fill="#9aa8b8" stroke="#57d6be" stroke-width="1.6" />
        <rect x="74" y="176" width="6" height="74" rx="2" fill="#dce6f0" opacity="0.65" />
        <rect x="69" y="206" width="27" height="7" rx="2" fill="#57d6be" />
        <rect x="66" y="252" width="31" height="14" rx="5" fill="#4f5d6b" stroke="#57d6be" stroke-width="1.4" />
      </g>
    `
    : leftLegLost
      ? `
      <g>
        <rect x="70" y="171" width="25" height="86" rx="8" fill="none" stroke="rgba(234,97,97,0.45)" stroke-dasharray="4 4" stroke-width="1.5" />
        <rect x="70" y="171" width="25" height="28" rx="6" fill="#252f3b" />
        <rect x="69" y="193" width="27" height="10" rx="3" fill="#eef4f8" stroke="#b9c6d2" stroke-width="1" />
      </g>
    `
      : `
      <g>
        ${hasInfectionIn('bodyZone.left_leg') ? `<rect x="66" y="168" width="33" height="94" rx="10" fill="rgba(234,97,97,0.22)" stroke="#ea6161" stroke-width="1.5" />` : ''}
        <rect x="70" y="171" width="25" height="86" rx="8" fill="#252f3b" stroke="${hasInjuryIn('bodyZone.left_leg') || hasInjuryIn('bodyZone.leg') ? '#ea6161' : '#141a22'}" stroke-width="1.5" />
        <rect x="66" y="252" width="31" height="14" rx="5" fill="#1b2129" stroke="#394452" stroke-width="1.2" />
      </g>
    `;

  const rightLegSvg = rightLegMetal
    ? `
      <g>
        <rect x="105" y="171" width="25" height="86" rx="8" fill="#9aa8b8" stroke="#57d6be" stroke-width="1.6" />
        <rect x="120" y="176" width="6" height="74" rx="2" fill="#dce6f0" opacity="0.65" />
        <rect x="104" y="206" width="27" height="7" rx="2" fill="#57d6be" />
        <rect x="103" y="252" width="31" height="14" rx="5" fill="#4f5d6b" stroke="#57d6be" stroke-width="1.4" />
      </g>
    `
    : rightLegLost
      ? `
      <g>
        <rect x="105" y="171" width="25" height="86" rx="8" fill="none" stroke="rgba(234,97,97,0.45)" stroke-dasharray="4 4" stroke-width="1.5" />
        <rect x="105" y="171" width="25" height="28" rx="6" fill="#252f3b" />
        <rect x="104" y="193" width="27" height="10" rx="3" fill="#eef4f8" stroke="#b9c6d2" stroke-width="1" />
      </g>
    `
      : `
      <g>
        ${hasInfectionIn('bodyZone.right_leg') ? `<rect x="101" y="168" width="33" height="94" rx="10" fill="rgba(234,97,97,0.22)" stroke="#ea6161" stroke-width="1.5" />` : ''}
        <rect x="105" y="171" width="25" height="86" rx="8" fill="#252f3b" stroke="${hasInjuryIn('bodyZone.right_leg') ? '#ea6161' : '#141a22'}" stroke-width="1.5" />
        <rect x="103" y="252" width="31" height="14" rx="5" fill="#1b2129" stroke="#394452" stroke-width="1.2" />
      </g>
    `;

  // Injury & limb stump markers mapped onto body diagram coordinates
  const woundMarkers = snap.injuries
    .map((inj: InjuryInstance, idx: number) => {
      const base = ZONE_COORDS[inj.bodyZoneKey] ?? { x: 100, y: 120 };
      const jitterX = (idx % 2 === 0 ? -1 : 1) * (Math.floor(idx / 2) * 3);
      const x = base.x + jitterX;
      const y = base.y;
      if (inj.bleedState === 'bandaged') {
        return `
          <g class="wound-marker" transform="translate(${x}, ${y})">
            <rect x="-7" y="-5" width="14" height="10" rx="2" fill="#f1f5f9" stroke="#64748b" stroke-width="1.2" />
            <line x1="-3" y1="0" x2="3" y2="0" stroke="#57d6be" stroke-width="1.6" />
            <line x1="0" y1="-3" x2="0" y2="3" stroke="#57d6be" stroke-width="1.6" />
          </g>
        `;
      }
      if (inj.bleedState === 'scarred') {
        return `
          <g class="wound-marker" transform="translate(${x}, ${y})">
            <line x1="-5" y1="-3" x2="5" y2="3" stroke="#d8b98a" stroke-width="2" stroke-linecap="round" />
            <line x1="-3" y1="2" x2="-1" y2="-2" stroke="#f0d9b5" stroke-width="1" />
            <line x1="1" y1="-1" x2="3" y2="3" stroke="#f0d9b5" stroke-width="1" />
          </g>
        `;
      }
      const isBleed = inj.bleedState === 'bleeding';
      const color = inj.type === 'limb_infection' ? '#b18cf5' : isBleed ? '#dc2626' : '#ff5a5a';
      return `
        <g class="wound-marker" transform="translate(${x}, ${y})">
          <circle class="wound-pulse-ring" r="7" fill="none" stroke="${color}" stroke-width="2" />
          <circle r="4" fill="${color}" stroke="#ffffff" stroke-width="1" />
          ${isBleed ? `<path d="M0 5 C-2.5 9, 2.5 9, 0 12" fill="#dc2626" opacity="0.9" />` : ''}
        </g>
      `;
    })
    .join('');

  const stumpCoords: Record<LimbPart, { x: number; y: number }> = {
    left_arm: { x: 54, y: 110 },
    right_arm: { x: 146, y: 110 },
    left_leg: { x: 83, y: 198 },
    right_leg: { x: 117, y: 198 },
  };
  const stumpMarkers = snap.limbBleeds
    .map((lb) => {
      const c = stumpCoords[lb.part];
      if (lb.bleedState === 'bandaged') {
        return `
          <g transform="translate(${c.x}, ${c.y})">
            <rect x="-10" y="-4" width="20" height="8" rx="2" fill="#f1f5f9" stroke="#57d6be" stroke-width="1.3" />
          </g>
        `;
      }
      if (lb.bleedState === 'scarred') {
        return `
          <g transform="translate(${c.x}, ${c.y})">
            <line x1="-8" y1="0" x2="8" y2="0" stroke="#d8b98a" stroke-width="2.2" stroke-linecap="round" />
          </g>
        `;
      }
      return `
        <g class="wound-marker" transform="translate(${c.x}, ${c.y})">
          <circle class="wound-pulse-ring" r="8" fill="none" stroke="#dc2626" stroke-width="2" />
          <circle r="4.5" fill="#dc2626" stroke="#fff" stroke-width="1" />
          <path d="M0 5 C-3 10, 3 10, 0 14" fill="#dc2626" />
        </g>
      `;
    })
    .join('');

  return `
    <svg class="full-body-svg" viewBox="0 0 200 280" role="img" aria-label="${t('status.bodyTitle')}">
      <!-- Ground shadow -->
      <ellipse cx="100" cy="268" rx="48" ry="8" fill="rgba(0,0,0,0.45)" />

      <!-- Arms -->
      ${leftArmSvg}
      ${rightArmSvg}

      <!-- Legs -->
      ${leftLegSvg}
      ${rightLegSvg}

      <!-- Pelvis / Belt -->
      <rect x="68" y="156" width="64" height="18" rx="4" fill="#1e2733" stroke="#3b4c5e" stroke-width="1.3" />
      <rect x="92" y="159" width="16" height="12" rx="2" fill="#f2b450" />

      <!-- Torso / Rescue Coat -->
      <rect x="66" y="84" width="68" height="75" rx="14" fill="#34697a" stroke="#1b3843" stroke-width="1.6" />
      <rect x="90" y="85" width="20" height="72" fill="#57d6be" opacity="0.86" />
      ${
        hasHarness
          ? `
            <path d="M74 84 L86 158 M126 84 L114 158" stroke="#6aa9f5" stroke-width="5" stroke-linecap="round" />
            <rect x="70" y="122" width="60" height="6" rx="2" fill="#6aa9f5" />
          `
          : ''
      }
      <!-- Subtle ribs / chest telemetry line -->
      <line x1="76" y1="112" x2="124" y2="112" stroke="rgba(255,255,255,0.16)" stroke-dasharray="3 3" />

      <!-- Neck -->
      <rect x="89" y="69" width="22" height="18" rx="5" fill="#deae88" />

      <!-- Head -->
      <ellipse cx="100" cy="48" rx="25" ry="27" fill="#f0c5a0" stroke="#b98965" stroke-width="1.6" />
      <!-- Hair fringe -->
      <path d="M75 43 C75 26, 125 26, 125 43 C118 35, 82 35, 75 43 Z" fill="#3a2a20" />
      <!-- Helmet -->
      <path d="M72 34 C72 10, 128 10, 128 34 Z" fill="#f2b450" stroke="#a8731e" stroke-width="1.6" />
      <rect x="68" y="31" width="64" height="7" rx="3" fill="#e5a238" />
      <rect x="92" y="17" width="16" height="9" rx="2" fill="#57d6be" opacity="0.88" />

      <!-- Eyes -->
      ${
        leftEyeLost
          ? `<rect x="81" y="42" width="14" height="9" rx="2" fill="#12161f" /><line x1="75" y1="44" x2="82" y2="46" stroke="#12161f" stroke-width="2.5" />`
          : `${leftEyePink ? `<circle cx="90" cy="46.5" r="6" fill="rgba(239,68,68,0.4)" />` : ''}<circle cx="90" cy="46.5" r="3.2" fill="${leftEyePink ? '#dc2626' : '#1b2632'}" /><circle cx="89" cy="45.5" r="1" fill="#ffffff" />`
      }
      ${
        rightEyeLost
          ? `<rect x="105" y="42" width="14" height="9" rx="2" fill="#12161f" /><line x1="118" y1="46" x2="125" y2="44" stroke="#12161f" stroke-width="2.5" />`
          : `${rightEyePink ? `<circle cx="110" cy="46.5" r="6" fill="rgba(239,68,68,0.4)" />` : ''}<circle cx="110" cy="46.5" r="3.2" fill="${rightEyePink ? '#dc2626' : '#1b2632'}" /><circle cx="109" cy="45.5" r="1" fill="#ffffff" />`
      }

      <!-- Mouth / dental status -->
      ${
        hasCavity || lostTeeth > 0
          ? `<ellipse cx="100" cy="61" rx="7" ry="3.5" fill="#4a1b22" stroke="${hasCavity ? '#f2b450' : '#ea6161'}" stroke-width="1.2" />`
          : `<path d="M93 61 Q100 64 107 61" fill="none" stroke="#8a5a42" stroke-width="2" stroke-linecap="round" />`
      }

      <!-- Active Injury & Stump Markers -->
      ${woundMarkers}
      ${stumpMarkers}
    </svg>
  `;
}

export class MedicalSheetModal {
  render(container: HTMLElement, isIntro = false): void {
    const snap = GameState.getSnapshot();
    const sheet = snap.medicalSheet;
    const losses = snap.permanentLosses;

    // Live combat & field stats (matching CombatSystem & PartySystem formulas)
    const baseHero = COMBAT_HEROES[0];
    const lostLegs = losses.lostLimbs.filter(
      (l) => l === 'left_leg' || l === 'right_leg',
    ).length;
    const metalLegs = snap.prostheticLimbs.filter(
      (l) => l === 'left_leg' || l === 'right_leg',
    ).length;
    const metalArms = snap.prostheticLimbs.filter(
      (l) => l === 'left_arm' || l === 'right_arm',
    ).length;

    const powerMult =
      (snap.toolTier === 3 ? 1.24 : snap.toolTier === 2 ? 1.12 : 1.0) +
      metalArms * 0.06;
    const combatSpeedMult = Math.max(
      0.72,
      1 - lostLegs * 0.14 + metalLegs * 0.04,
    );

    const effAtk = Math.round(baseHero.atk * powerMult);
    const effDef = baseHero.def;
    const effSpd = Math.round(baseHero.spd * combatSpeedMult);
    const movePct = Math.round(GameState.getMovementSpeedMultiplier() * 100);
    const laborPct = Math.round(
      GameState.party.getStaminaCostMultiplier() *
        GameState.party.getArmStaminaPenaltyMultiplier(
          losses.lostLimbs,
          snap.prostheticLimbs,
        ) *
        100,
    );
    const riskPct = Math.round(
      GameState.party.getInjuryRiskMultiplier(snap.equipped) * 100,
    );

    const bloodPct = snap.bloodPercent;
    const bloodCritical = bloodPct <= FATAL_BLOOD_THRESHOLD_PCT + 10;
    const stPct = Math.round((snap.stamina / snap.maxStamina) * 100);
    const sugarPct = Math.min(
      100,
      Math.round((snap.sugarIntake / CAVITY_SUGAR_THRESHOLD) * 100),
    );

    const visionLabel = snap.isTotallyBlind
      ? t('hud.totalBlindness')
      : losses.lostEyes.length === 1
        ? t('status.visionPartial')
        : snap.conjunctivitisCount > 0
          ? t('hud.blurredVision')
          : t('status.visionNormal');

    const equippedHands = snap.equipped.hands
      ? getItemDef(snap.equipped.hands)
      : undefined;
    const equippedHarness = snap.equipped.harness
      ? getItemDef(snap.equipped.harness)
      : undefined;

    // LEFT COLUMN: Allergy Alert Poster
    const posterEntriesHtml = sheet.allergies
      .map((allergenId) => {
        const def = getAllergenDef(allergenId);
        return `
          <div class="poster-allergen-item" style="border-left-color: ${def.color}">
            <div class="poster-allergen-top">
              <span class="poster-allergen-name">${t(def.nameKey)}</span>
              <span class="poster-allergen-cat">${t(`allergen.cat.${def.category}`)}</span>
            </div>
            <div class="poster-allergen-effect">
              ⚠ ${t(`injury.${def.bodyInjury}`)} + ${t(`injury.${def.faceInjury}`)}
            </div>
            <div class="poster-allergen-desc">${t(def.descKey)}</div>
            <div class="poster-allergen-avoid">
              <strong>${t('sheet.triggersLabel')}:</strong> ${t(def.triggersKey)}
            </div>
          </div>
        `;
      })
      .join('');

    // RIGHT COLUMN: Active Injuries, Bleeding Stumps & Permanent Losses
    const canBandage = GameState.hasBandageItem();

    const bleedInjuryRows = snap.injuries.map((inj) => {
      const state = inj.bleedState ?? 'none';
      const scarPct = Math.round((inj.scarProgress ?? 0) * 100);
      const badgeHtml =
        state === 'bleeding'
          ? `<span class="chip chip-bleeding">🩸 ${t('status.state.bleeding')} -${(inj.bleedRatePerSec ?? 0).toFixed(2)}%/s</span>`
          : state === 'bandaged'
            ? `<span class="chip chip-bandaged">🩹 ${t('status.state.bandaged')}</span>`
            : state === 'scarred'
              ? `<span class="chip chip-scarred">✦ ${t('status.state.scarred')}</span>`
              : `<span class="chip chip-injury">${t('injury.' + inj.type)}</span>`;

      const scarBarHtml =
        state === 'bleeding'
          ? `
            <div class="scar-row">
              <span>${t('status.scarringPct', { pct: scarPct })}</span>
              <div class="scar-bar-track"><div class="scar-bar-fill" style="width:${scarPct}%"></div></div>
            </div>
          `
          : '';

      const actionHtml =
        state === 'bleeding'
          ? `<button class="btn-bandage-inline" data-bandage-injury="${inj.id}" ${canBandage ? '' : 'disabled'}>🩹 ${t('ui.bandageNow')}</button>`
          : '';

      return `
        <div class="wound-status-row">
          <div class="wound-status-main">
            <div class="wound-status-title">
              <strong>${t(`injury.${inj.type}`)}</strong>
              <span class="wound-status-zone">${t(inj.bodyZoneKey)}</span>
            </div>
            <div class="wound-status-meta">
              ${badgeHtml}
              ${actionHtml}
            </div>
          </div>
          ${scarBarHtml}
        </div>
      `;
    });

    const bleedStumpRows = snap.limbBleeds.map((lb) => {
      const scarPct = Math.round(lb.scarProgress * 100);
      const badgeHtml =
        lb.bleedState === 'bleeding'
          ? `<span class="chip chip-bleeding">🩸 ${t('status.state.bleeding')} -${lb.bleedRatePerSec.toFixed(2)}%/s</span>`
          : lb.bleedState === 'bandaged'
            ? `<span class="chip chip-bandaged">🩹 ${t('status.state.bandaged')}</span>`
            : `<span class="chip chip-scarred">✦ ${t('status.state.scarred')}</span>`;

      const scarBarHtml =
        lb.bleedState === 'bleeding'
          ? `
            <div class="scar-row">
              <span>${t('status.scarringPct', { pct: scarPct })}</span>
              <div class="scar-bar-track"><div class="scar-bar-fill" style="width:${scarPct}%"></div></div>
            </div>
          `
          : '';

      const actionHtml =
        lb.bleedState === 'bleeding'
          ? `<button class="btn-bandage-inline" data-bandage-limb="${lb.part}" ${canBandage ? '' : 'disabled'}>🩹 ${t('ui.bandageNow')}</button>`
          : '';

      return `
        <div class="wound-status-row wound-stump-row">
          <div class="wound-status-main">
            <div class="wound-status-title">
              <strong>${t('status.stumpTitle', { part: t(`loss.${lb.part}`) })}</strong>
            </div>
            <div class="wound-status-meta">
              ${badgeHtml}
              ${actionHtml}
            </div>
          </div>
          ${scarBarHtml}
        </div>
      `;
    });

    const activeInjuriesHtml =
      bleedInjuryRows.length > 0 || bleedStumpRows.length > 0
        ? `<div class="wound-status-list">${[...bleedStumpRows, ...bleedInjuryRows].join('')}</div>`
        : `<div class="injury-chips"><span class="chip chip-healthy">${t('ui.healthy')}</span></div>`;

    const lossChips: string[] = [
      ...losses.lostEyes.map(
        (e) => `<span class="chip chip-deceased">− ${t(`loss.${e}`)}</span>`,
      ),
      ...losses.lostLimbs.map(
        (l) => `<span class="chip chip-injury">− ${t(`loss.${l}`)}</span>`,
      ),
      ...snap.prostheticLimbs.map(
        (p) => `<span class="chip chip-tool">⚙ ${t(`prosthetic.${p}.name`)}</span>`,
      ),
    ];
    if (losses.lostTeeth > 0) {
      lossChips.push(
        `<span class="chip chip-missing">${t('loss.teethCount', { count: losses.lostTeeth })}</span>`,
      );
    }

    const lossesHtml =
      lossChips.length > 0
        ? `<div class="injury-chips">${lossChips.join('')}</div>`
        : `<div class="card-desc">${t('sheet.noLosses')}</div>`;

    container.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-panel player-menu-panel">
          <div class="modal-header">
            <div class="modal-title-group">
              <h2>${t('sheet.title')}</h2>
              <div class="modal-subtitle">${t('sheet.subtitle')}</div>
            </div>
            <button class="modal-close" data-close>${t('ui.close')} (Esc)</button>
          </div>

          <div class="modal-body player-menu-body">
            <div class="player-menu-grid">
              <!-- LEFT COLUMN: ALLERGY POSTER -->
              <aside class="allergy-poster" aria-label="${t('sheet.posterHeader')}">
                <div class="poster-ribbon">
                  <div class="poster-ribbon-title">${t('sheet.posterHeader')}</div>
                  <div class="poster-ribbon-sub">${t('sheet.posterSub')}</div>
                </div>

                <div class="poster-meta-row">
                  <div class="poster-patient-line">
                    <span class="poster-label">${t('sheet.patient')}:</span>
                    <strong>${sheet.firstName}</strong>
                  </div>
                  <div class="poster-blood-stamp">${sheet.bloodType}</div>
                </div>

                <p class="poster-notice">${t('sheet.introNotice')}</p>

                <div class="poster-section-rule">
                  <span>${t('sheet.allergiesHeader')} (${sheet.allergies.length})</span>
                </div>

                <div class="poster-allergen-list">
                  ${posterEntriesHtml}
                </div>

                <div class="poster-warning-footer">
                  ${t('sheet.warningFooter')}
                </div>
              </aside>

              <!-- CENTER COLUMN: CHARACTER DESCRIPTION & IDENTITY -->
              <section class="character-profile-panel">
                <div class="profile-hero-banner">
                  ${renderPortraitSvg(snap)}
                  <div class="profile-hero-titles">
                    <span class="chip chip-tool">${t('role.physical_specialist')}</span>
                    <h3 class="profile-display-name">${sheet.firstName}</h3>
                    <div class="profile-sub-tag">${t(`zone.${snap.currentZone}`)}</div>
                  </div>
                </div>

                <div class="identity-card">
                  <div class="identity-row">
                    <div class="identity-field">
                      <span class="identity-label">${t('profile.firstName')}:</span>
                      <span class="identity-value">${sheet.firstName}</span>
                    </div>
                    <div class="identity-field identity-right">
                      <span class="identity-label">${t('profile.lastName')}:</span>
                      <span class="identity-value unknown">${sheet.lastName}</span>
                    </div>
                  </div>
                  <div class="identity-row identity-row-bottom">
                    <div class="identity-field">
                      <span class="identity-label">${t('profile.age')}:</span>
                      <span class="identity-value">${sheet.age} ${t('profile.yearsUnit')}</span>
                    </div>
                    <div class="identity-field identity-right">
                      <span class="identity-label">${t('sheet.bloodType')}:</span>
                      <span class="chip chip-injury">${sheet.bloodType}</span>
                    </div>
                  </div>
                </div>

                <div class="profile-bio-box">
                  <div class="section-label" style="margin-top:0">${t('profile.whoIsTitle')}</div>
                  <p class="profile-bio-text">${t('profile.bio1')}</p>
                  <p class="profile-bio-text" style="margin-top:8px">${t('profile.bio2')}</p>
                </div>

                <div class="card">
                  <div class="section-label" style="margin-top:0">${t('profile.fieldInfoHeader')}</div>
                  <div class="profile-kv-grid">
                    <div class="profile-kv">
                      <span class="kv-label">${t('profile.roleLabel')}</span>
                      <span class="kv-val">${t('role.physical_specialist')}</span>
                    </div>
                    <div class="profile-kv">
                      <span class="kv-label">${t('profile.zoneLabel')}</span>
                      <span class="kv-val">${t(`zone.${snap.currentZone}`)}</span>
                    </div>
                    <div class="profile-kv">
                      <span class="kv-label">${t('profile.toolLabel')}</span>
                      <span class="kv-val">${t(TOOL_NAME_KEYS[snap.toolTier])}</span>
                    </div>
                    <div class="profile-kv">
                      <span class="kv-label">${t('profile.casesLabel')}</span>
                      <span class="kv-val">${snap.resolvedCount}/${snap.totalPersons}</span>
                    </div>
                  </div>
                </div>

                <div class="card profile-notes-card">
                  <div class="section-label" style="margin-top:0">${t('profile.clinicalNotesHeader')}</div>
                  <div class="card-meta blood-note">🩸 ${t('sheet.bloodFatalNote', { pct: FATAL_BLOOD_THRESHOLD_PCT })}</div>
                  <div class="card-meta">${t('sheet.bleedingNote')}</div>
                  <div class="card-meta">${t('sheet.visionPenaltyNote')}</div>
                  <div class="card-meta">${t('sheet.blindnessNote')}</div>
                  <div class="card-meta">${t('sheet.limbPenaltyNote')}</div>
                  <div class="card-meta">${t('sheet.sugarNote')}</div>
                </div>

                <div class="card-actions" style="justify-content:center;margin-top:auto">
                  <button class="btn btn-primary" style="width:100%;padding:10px 16px" data-close>
                    ${isIntro ? t('sheet.confirmBtn') : t('ui.close')}
                  </button>
                </div>
              </section>

              <!-- RIGHT COLUMN: PLAYER STATUS (FULL BODY + STATS) -->
              <aside class="player-status-panel">
                <div class="status-panel-header">
                  <span class="section-label" style="margin:0;color:var(--accent-teal)">${t('status.header')}</span>
                  <span class="hud-credits">${t('ui.credits', { amount: snap.credits })}</span>
                </div>

                <div class="full-body-stage">
                  <div class="full-body-label">${t('status.bodyTitle')}</div>
                  ${renderFullBodySvg(snap)}
                  <div class="body-legend">
                    <span><i class="legend-dot dot-intact"></i>${t('status.legendIntact')}</span>
                    <span><i class="legend-dot dot-injured"></i>${t('status.legendInjured')}</span>
                    <span><i class="legend-dot dot-metal"></i>${t('status.legendMetal')}</span>
                    <span><i class="legend-dot dot-lost"></i>${t('status.legendLost')}</span>
                  </div>
                </div>

                <div class="card status-card">
                  <div class="section-label" style="margin-top:0">${t('status.statsTitle')}</div>

                  <div class="stat-row">
                    <div class="stat-label">
                      <span>🩸 ${t('ui.hp')}</span>
                      <span>${bloodPct}% · <span class="blood-fatal-tag">${t('ui.bloodFatalTag', { pct: FATAL_BLOOD_THRESHOLD_PCT })}</span></span>
                    </div>
                    <div class="stat-bar-track blood-track">
                      <div class="blood-danger-zone" style="width:${FATAL_BLOOD_THRESHOLD_PCT}%"></div>
                      <div class="stat-bar-fill blood ${bloodCritical ? 'critical' : ''}" style="width:${bloodPct}%"></div>
                      <div class="blood-threshold-mark" style="left:${FATAL_BLOOD_THRESHOLD_PCT}%"></div>
                    </div>
                    <div class="blood-fatal-callout">${t('status.bloodWarning', { pct: FATAL_BLOOD_THRESHOLD_PCT })}</div>
                    <div class="status-metric-row" style="margin-top:6px">
                      <span>${t('status.bleedHeader')}</span>
                      <strong style="color:${snap.isBleeding ? '#ff6b6b' : '#58cf85'}">
                        ${snap.isBleeding ? `🩸 ${t('status.bleedActive', { rate: snap.totalBleedRatePerSec.toFixed(2) })}` : `✓ ${t('status.bleedStable')}`}
                      </strong>
                    </div>
                  </div>

                  <div class="stat-row">
                    <div class="stat-label">
                      <span>${t('ui.stamina')}</span>
                      <span>${snap.stamina} / ${snap.maxStamina}</span>
                    </div>
                    <div class="stat-bar-track">
                      <div class="stat-bar-fill stamina" style="width:${stPct}%"></div>
                    </div>
                  </div>

                  <div class="stat-row" style="margin-bottom:10px">
                    <div class="stat-label">
                      <span>${t('status.sugar')}</span>
                      <span>${snap.sugarIntake} / ${CAVITY_SUGAR_THRESHOLD}</span>
                    </div>
                    <div class="stat-bar-track">
                      <div class="stat-bar-fill sugar-fill" style="width:${sugarPct}%"></div>
                    </div>
                  </div>

                  <div class="stats-mini-grid">
                    <div class="stat-tile">
                      <span class="stat-tile-lbl">${t('status.atk')}</span>
                      <span class="stat-tile-val">${effAtk}</span>
                    </div>
                    <div class="stat-tile">
                      <span class="stat-tile-lbl">${t('status.def')}</span>
                      <span class="stat-tile-val">${effDef}</span>
                    </div>
                    <div class="stat-tile">
                      <span class="stat-tile-lbl">${t('status.spd')}</span>
                      <span class="stat-tile-val">${effSpd}</span>
                    </div>
                    <div class="stat-tile">
                      <span class="stat-tile-lbl">${t('status.sp')}</span>
                      <span class="stat-tile-val">${baseHero.maxSp}</span>
                    </div>
                  </div>

                  <div class="status-metrics-list">
                    <div class="status-metric-row">
                      <span>${t('status.moveSpeed')}</span>
                      <strong>${movePct}%</strong>
                    </div>
                    <div class="status-metric-row">
                      <span>${t('status.laborCost')}</span>
                      <strong>${laborPct}%</strong>
                    </div>
                    <div class="status-metric-row">
                      <span>${t('status.injuryRisk')}</span>
                      <strong>${riskPct}%</strong>
                    </div>
                    <div class="status-metric-row">
                      <span>${t('status.vision')}</span>
                      <strong>${visionLabel}</strong>
                    </div>
                    <div class="status-metric-row">
                      <span>${t('status.creditsLabel')}</span>
                      <strong style="color:var(--accent-amber)">${t('ui.credits', { amount: snap.credits })}</strong>
                    </div>
                  </div>
                </div>

                <div class="card status-card">
                  <div class="section-label" style="margin-top:0">${t('status.injuriesTitle')}</div>
                  ${activeInjuriesHtml}
                  <div class="section-label" style="margin-top:10px">${t('sheet.lossesHeader')}</div>
                  ${lossesHtml}
                </div>

                <div class="card status-card">
                  <div class="section-label" style="margin-top:0">${t('status.gearTitle')}</div>
                  <div class="status-metrics-list" style="margin-top:0">
                    <div class="status-metric-row">
                      <span>${t('inventory.slot.hands')}</span>
                      <strong>${equippedHands ? t(equippedHands.nameKey) : t('ui.none')}</strong>
                    </div>
                    <div class="status-metric-row">
                      <span>${t('inventory.slot.harness')}</span>
                      <strong>${equippedHarness ? t(equippedHarness.nameKey) : t('ui.none')}</strong>
                    </div>
                    <div class="status-metric-row">
                      <span>${t('profile.toolLabel')}</span>
                      <strong>${t(TOOL_NAME_KEYS[snap.toolTier])} (${t('ui.toolTier', { tier: snap.toolTier })})</strong>
                    </div>
                  </div>
                </div>
              </aside>
            </div>
          </div>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-close]').forEach((btn) => {
      btn.addEventListener('click', () => {
        SoundManager.uiClick();
        EventBus.emit('modal:close');
      });
    });

    const handleBandageClick = (
      target: { kind: 'injury'; id: string } | { kind: 'limb'; part: LimbPart },
    ) => {
      const res = GameState.bandageTarget(target);
      if (!res.applied) {
        SoundManager.medicalError();
        EventBus.emit('toast:show', { message: t('toast.noBandages'), kind: 'warn' });
        return;
      }
      SoundManager.medicalSuccess();
      EventBus.emit('toast:show', { message: t('toast.bandagedWound'), kind: 'success' });
      if (res.allergicTo) {
        const alg = getAllergenDef(res.allergicTo);
        SoundManager.allergyAlert();
        EventBus.emit('toast:show', {
          message: t('toast.allergicItemReaction', {
            item: res.itemUsed ? t(`item.${res.itemUsed}.name`) : '',
            allergen: t(alg.nameKey),
            damage: alg.damage,
            body: t(`injury.${alg.bodyInjury}`),
            face: t(`injury.${alg.faceInjury}`),
          }),
          kind: 'error',
          durationMs: 4400,
        });
        if (res.died) {
          const bloodPercent = GameState.getBloodPercent();
          SoundManager.flatline();
          EventBus.emit('toast:show', {
            message: t('toast.bloodDeath', { pct: bloodPercent }),
            kind: 'error',
            durationMs: 4800,
          });
          EventBus.emit('modal:open', { type: 'blood_death', bloodPercent });
          return;
        }
      }
      this.render(container, isIntro);
    };

    container.querySelectorAll<HTMLButtonElement>('[data-bandage-injury]').forEach((btn) => {
      btn.addEventListener('click', () => {
        handleBandageClick({ kind: 'injury', id: btn.dataset.bandageInjury! });
      });
    });

    container.querySelectorAll<HTMLButtonElement>('[data-bandage-limb]').forEach((btn) => {
      btn.addEventListener('click', () => {
        handleBandageClick({ kind: 'limb', part: btn.dataset.bandageLimb as LimbPart });
      });
    });
  }
}
