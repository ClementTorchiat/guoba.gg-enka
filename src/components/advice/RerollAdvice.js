// src/components/advice/RerollAdvice.js
import { t } from '../../scripts/i18n.js';
import { getMaxTheoreticalScoreForPiece } from '../../scripts/scoring.js';
import {
    DUST_COSTS,
    REROLL_GUARANTEED_TIERS,
    computeExactUpgradeOutcomeDistribution,
    summarizeUpgradeDistribution,
    decomposeArtifactForReroll
} from '../../scripts/artifactProbability.js';

export { DUST_COSTS, REROLL_GUARANTEED_TIERS };

export function getDustSvg(size = 11) {
    const imgSize = size + 4;
    return `<img src="https://static.wikia.nocookie.net/gensin-impact/images/3/31/Item_Dust_of_Enlightenment.png/revision/latest?cb=20250618025519" style="width:${imgSize}px; height:${imgSize}px; display:inline-block; vertical-align:-3px; flex-shrink:0; object-fit:contain;" alt="Dust of Enlightenment">`;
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
        badge = { text: t('reroll.notWorth'), color: 'var(--status-danger)', bg: 'var(--status-danger-bg)' };
    }

    return {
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
