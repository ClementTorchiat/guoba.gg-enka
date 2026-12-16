// src/components/advice/RerollAdvice.js
import { t, LANG } from '../../scripts/i18n.js';
import { getMaxTheoreticalScoreForPiece } from '../../scripts/scoring.js';
import { ICON_MAP, ICON_BASE_PATH } from '../../scripts/icons.js';
import {
    DUST_COSTS,
    REROLL_GUARANTEED_TIERS,
    computeExactUpgradeOutcomeDistribution,
    summarizeUpgradeDistribution,
    decomposeArtifactForReroll
} from '../../scripts/artifactProbability.js';

export { DUST_COSTS, REROLL_GUARANTEED_TIERS };

const REROLL_METRICS_CACHE = new Map();
const MAX_REROLL_METRICS_CACHE = 1500;

function buildRerollMetricsCacheKey(artifact, weights, tier) {
    const subs = (artifact.subStats || [])
        .map(s => `${s.key}:${s.value}`)
        .join(',');
    const weightSig = Object.keys(weights)
        .filter(k => typeof weights[k] === 'number' && weights[k] > 0)
        .sort()
        .map(k => `${k}:${weights[k]}`)
        .join(',');
    return `${LANG}|${artifact.type || ''}|${artifact.stars || 5}|${artifact.level || 0}|${artifact.mainStat?.key || 'atk'}|${tier}|${subs}|${weightSig}`;
}

export function getDustSvg(size = 11) {
    const imgSize = size + 4;
    return `<img src="https://static.wikia.nocookie.net/gensin-impact/images/3/31/Item_Dust_of_Enlightenment.png/revision/latest?cb=20250618025519" style="width:${imgSize}px; height:${imgSize}px; display:inline-block; vertical-align:-3px; flex-shrink:0; object-fit:contain;" alt="Dust of Enlightenment">`;
}

export function renderMathInfoTooltipIcon(i18nKey) {
    const safeKey = String(i18nKey).replace(/'/g, "\\'");
    const showExpr = `if(window.showGlobalTooltip&&window.t)window.showGlobalTooltip(this,window.t('${safeKey}'),'rgba(255,255,255,0.4)')`;
    const hideExpr = `if(window.hideGlobalTooltip)window.hideGlobalTooltip()`;
    return `<svg onmouseenter="${showExpr}" onmouseleave="${hideExpr}" onfocus="${showExpr}" onblur="${hideExpr}" role="button" tabindex="0" aria-label="?" style="cursor:pointer; flex-shrink:0; opacity:0.75;" width="16" height="16" viewBox="0 0 15 15" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M14 7.5C14 3.91015 11.0899 1 7.5 1C3.91015 1 1 3.91015 1 7.5C1 11.0899 3.91015 14 7.5 14V15C3.35786 15 0 11.6421 0 7.5C0 3.35786 3.35786 0 7.5 0C11.6421 0 15 3.35786 15 7.5C15 11.6421 11.6421 15 7.5 15V14C11.0899 14 14 11.0899 14 7.5Z" fill="var(--text-primary)" /><path d="M9.95301 5.49967C9.84324 4.97607 9.53223 4.5997 9.03915 4.35734C8.52821 4.10547 7.97109 4.03764 7.43358 4C6.49445 4.01613 5.75831 4.35072 5.24519 5.08029C5.11582 5.26434 4.97469 5.45211 5.00387 5.69488C5.03393 5.94345 5.28004 6.07994 5.50741 5.95751C5.65464 5.87852 5.79926 5.7776 5.90902 5.65725C6.29626 5.23208 6.76321 5.0104 7.36563 5.06747C7.74676 5.10387 8.10656 5.37642 8.16449 5.68909C8.23244 6.05719 8.04296 6.35332 7.62131 6.51172C7.43532 6.58162 7.23713 6.62174 7.04765 6.6846C6.68742 6.80413 6.44915 7.02498 6.36203 7.39391C6.21524 8.01553 6.4387 8.53003 6.84074 8.99821C6.95356 9.12932 7.1095 9.19095 7.28678 9.15579C7.46276 9.12105 7.5538 8.98953 7.60433 8.83898C7.65093 8.69919 7.67881 8.55361 7.71192 8.40968C7.81167 7.97872 7.99635 7.81287 8.45721 7.73305C9.074 7.62634 9.57492 7.35958 9.82321 6.78262C10.0005 6.37069 10.0458 5.94138 9.95301 5.49967Z" fill="var(--text-primary)" /><path d="M7.21796 9.29683C6.68263 9.30096 6.31586 9.64879 6.31804 10.1501C6.32022 10.6542 6.68567 10.9971 7.22362 11C7.7546 11.0029 8.11875 10.6542 8.11745 10.1451C8.11571 9.63349 7.7546 9.29269 7.21796 9.29683Z" fill="var(--text-primary)" /></svg>`;
}

export function renderLockedSubstatsBadges(targetSubs, { wrap = false } = {}) {
    if (!Array.isArray(targetSubs) || targetSubs.length === 0) return '';
    const maxW = wrap ? '100%' : '50%';
    const wrapStyle = wrap ? 'flex-wrap:wrap;' : 'flex-wrap:nowrap; overflow:hidden;';
    return `
        <div style="display:flex; align-items:center; gap:5px; ${wrapStyle}">
            ${targetSubs.map(sub => `
                <span title="${String(sub.label || '').replace(/"/g, '&quot;')}"
                      style="background:var(--status-info-bg); color:var(--status-info); padding:2px 6px; border-radius:4px; font-size:10px; font-weight:normal; display:inline-flex; align-items:center; gap:3px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; min-width:0; max-width:${maxW};">
                    <img src="${ICON_BASE_PATH}${ICON_MAP[sub.key] || ICON_MAP['unknown']}" style="width:10px; height:10px; flex-shrink:0;" alt="">
                    <span style="overflow:hidden; text-overflow:ellipsis;">${sub.label}</span>
                </span>
            `).join('')}
            ${targetSubs.length === 1 ? `
                <span title="${t('roadmap.reroll.freeSubstatTooltip').replace(/"/g, '&quot;')}"
                      style="background:var(--status-neutral-bg); color:var(--status-neutral); padding:2px 6px; border-radius:4px; font-size:10px; font-weight:normal; display:inline-flex; align-items:center; gap:3px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; min-width:0; max-width:${maxW}; cursor:help;">
                    <span style="overflow:hidden; text-overflow:ellipsis;">${t('roadmap.reroll.freeSubstat')}</span>
                </span>
            ` : ''}
        </div>
    `;
}

/**
 * Calcule les métriques probabilistes exactes de remodelage (Dust of Enlightenment) d'un artéfact.
 *
 * @param {object} artifact Objet artéfact analysé
 * @param {object} config Configuration effective du personnage (poids, etc.)
 * @param {number} guaranteedRolls Palier de garantie combinée (2 = Standard, 3 = Advanced, 4 = Decreed)
 */
export function calculateRerollMetrics(artifact, config, guaranteedRolls = 2) {
    if (!artifact || !config || !config.weights) return null;

    const dustCost = DUST_COSTS[artifact.type] || 2;
    const stars = artifact.stars || 5;
    const parsedTier = parseInt(guaranteedRolls, 10);
    const tier = REROLL_GUARANTEED_TIERS.includes(parsedTier) ? parsedTier : 2;

    if (stars < 5) {
        return {
            potential: 0,
            upgradeChance: 0,
            risk: 0,
            regressionRisk: 0,
            expectedDeltaRaw: 0,
            expectedDeltaScore100: 0,
            dustCost,
            guaranteedRolls: tier,
            targetSubs: [],
            badge: { text: t('reroll.na.stars', stars), color: 'var(--status-neutral)', bg: 'var(--status-neutral-bg)' }
        };
    }

    if ((artifact.level || 0) < 20) {
        return {
            potential: 0,
            upgradeChance: 0,
            risk: 0,
            regressionRisk: 0,
            expectedDeltaRaw: 0,
            expectedDeltaScore100: 0,
            dustCost,
            guaranteedRolls: tier,
            targetSubs: [],
            badge: { text: t('reroll.na.level', artifact.level ?? 0), color: 'var(--status-neutral)', bg: 'var(--status-neutral-bg)' }
        };
    }

    const cacheKey = buildRerollMetricsCacheKey(artifact, config.weights, tier);
    const cachedMetrics = REROLL_METRICS_CACHE.get(cacheKey);
    if (cachedMetrics) return cachedMetrics;

    const decomp = decomposeArtifactForReroll(artifact, config.weights);
    const [locked0, locked1, other0, other1] = decomp.entries;
    const ptsVector = [locked0.ptsPerMaxRoll, locked1.ptsPerMaxRoll, other0.ptsPerMaxRoll, other1.ptsPerMaxRoll];

    const targetSubs = [locked0, locked1]
        .filter(e => e && e.weight > 0 && e.key !== 'unknown')
        .map(e => ({ key: e.key, label: t('stat.' + e.key), w: e.weight, ptsPerMaxRoll: e.ptsPerMaxRoll }));

    if ((locked0.weight || 0) === 0 && (locked1.weight || 0) === 0) {
        return {
            potential: 0,
            upgradeChance: 0,
            risk: 0,
            regressionRisk: 0,
            expectedDeltaRaw: 0,
            expectedDeltaScore100: 0,
            dustCost,
            guaranteedRolls: tier,
            totalUpgrades: decomp.totalUpgrades,
            isFourLiner: decomp.isFourLiner,
            targetSubs: [],
            badge: { text: t('reroll.trash'), color: 'var(--status-neutral)', bg: 'var(--status-neutral-bg)' }
        };
    }

    const effectiveGuaranteed = Math.min(tier, decomp.totalUpgrades);
    const dist = computeExactUpgradeOutcomeDistribution(ptsVector, decomp.totalUpgrades, effectiveGuaranteed);
    const summary = summarizeUpgradeDistribution(dist, decomp.upgradeSubScore);

    const upgradeChance = Math.round(summary.probImprove * 100);
    const rawWorse = decomp.upgradeSubScore <= 0.05 ? 0 : Math.round(summary.probWorse * 100);
    const regressionRisk = Math.min(100 - upgradeChance, rawWorse);

    const mainKey = artifact.mainStat?.key || 'atk';
    const maxPieceScore = getMaxTheoreticalScoreForPiece(artifact.type, mainKey, config) || 1;
    const expectedDeltaRaw = parseFloat(summary.expectedDelta.toFixed(1));
    const expectedDeltaScore100 = parseFloat(((summary.expectedDelta / maxPieceScore) * 100).toFixed(1));

    let badge = { text: t('reroll.neutral'), color: 'var(--status-neutral)', bg: 'var(--status-neutral-bg)' };
    if (upgradeChance >= 55 && regressionRisk <= 40 && expectedDeltaRaw > 1.0) {
        badge = { text: t('reroll.recommended'), color: 'var(--status-success)', bg: 'var(--status-success-bg)' };
    } else if (upgradeChance >= 35 && expectedDeltaRaw > 0) {
        badge = { text: t('reroll.optimizable'), color: 'var(--status-warning)', bg: 'var(--status-warning-bg)' };
    } else if (regressionRisk >= 68) {
        badge = { text: t('reroll.tooRisky'), color: 'var(--status-danger)', bg: 'var(--status-danger-bg)' };
    } else {
        badge = { text: t('reroll.notWorth'), color: 'var(--status-warning)', bg: 'var(--status-warning-bg)' };
    }

    const result = {
        potential: upgradeChance,
        upgradeChance,
        risk: regressionRisk,
        regressionRisk,
        expectedDeltaRaw,
        expectedDeltaScore100,
        dustCost,
        guaranteedRolls: effectiveGuaranteed,
        totalUpgrades: decomp.totalUpgrades,
        isFourLiner: decomp.isFourLiner,
        targetSubs,
        badge
    };

    if (REROLL_METRICS_CACHE.size >= MAX_REROLL_METRICS_CACHE) {
        REROLL_METRICS_CACHE.clear();
    }
    REROLL_METRICS_CACHE.set(cacheKey, result);

    return result;
}

export function renderRerollTierSelector(activeTier = 2, dataAction = 'set-reroll-tier') {
    const tiers = [
        { val: 2, label: t('analysis.s6.tier2'), hint: t('analysis.s6.tierHint2') },
        { val: 3, label: t('analysis.s6.tier3'), hint: t('analysis.s6.tierHint3') },
        { val: 4, label: t('analysis.s6.tier4'), hint: t('analysis.s6.tierHint4') }
    ];
    return `
        <div class="roadmap-segmented-group" title="${t('analysis.s6.tierLabel')}">
            ${tiers.map(tier => {
        const isSelected = Number(activeTier) === tier.val;
        return `
                <button data-action="${dataAction}"
                        data-tier="${tier.val}"
                        type="button"
                        class="roadmap-segmented-item ${isSelected ? 'active' : ''}"
                        title="${tier.hint.replace(/"/g, '&quot;')}">
                    ${getDustSvg(11)}
                    <span>${tier.label}</span>
                </button>`;
    }).join('')}
        </div>`;
}

if (typeof window !== 'undefined') {
    window.calculateRerollMetrics = calculateRerollMetrics;
}
