import { describe, it, expect } from 'vitest';
import {
    DUST_COSTS,
    ELIXIR_COSTS,
    binomialPMF,
    getSubstatWeight,
    getSubstatPointPerMaxRoll,
    computeExactUpgradeOutcomeDistribution,
    summarizeUpgradeDistribution,
    decomposeArtifactForReroll,
    probabilityBothSubstatsPresent,
    computeElixirCraftMetrics,
    computeRerollTargetRollsProbability,
    computeElixirTargetRollsProbability,
    computeAccountRngAudit,
    computeDomainResinHorizon
} from '../src/scripts/artifactProbability.js';
import { calculateRerollMetrics } from '../src/components/advice/RerollAdvice.js';
import { getGlobalRerollRecommendations, renderRerollAdvisor } from '../src/components/roadmap/RerollAdvisor.js';
import { getElixirCraftRecommendations, renderElixirCraftAdvisor } from '../src/components/roadmap/ElixirCraftAdvisor.js';
import { computeNextGradeLevers, renderNextGradeAdvisor } from '../src/components/roadmap/NextGradeAdvisor.js';
import { renderMaturityBarometer } from '../src/components/roadmap/MaturityBarometer.js';
import { renderDomainPlanner } from '../src/components/roadmap/DomainPlanner.js';
import { renderTooltipTeammateAvatar } from '../src/components/roadmap/TargetPieceTooltip.js';
import { renderRerollSection } from '../src/components/advice/RerollSection.js';
import { t, T } from '../src/scripts/i18n.js';

const CRIT_DPS_CONFIG = {
    weights: {
        critRate_: 1,
        critDMG_: 1,
        atk_: 0.75,
        eleMas: 0.5,
        enerRech_: 0.35,
        pyro_dmg_: 1,
        hp: 0,
        def: 0
    },
    idealMainStats: {
        EQUIP_SHOES: ['atk_'],
        EQUIP_RING: ['pyro_dmg_'],
        EQUIP_DRESS: ['critRate_', 'critDMG_']
    }
};

describe('artifactProbability — combinatorics & distributions', () => {
    it('computes exact binomial PMF and handles out-of-bounds k', () => {
        expect(binomialPMF(4, -1, 0.5)).toBe(0);
        expect(binomialPMF(4, 5, 0.5)).toBe(0);
        expect(binomialPMF(4, 2, 0.5)).toBeCloseTo(0.375, 10);

        let sum = 0;
        for (let k = 0; k <= 5; k++) sum += binomialPMF(5, k, 0.5);
        expect(sum).toBeCloseTo(1, 10);
    });

    it('resolves substat weights including elemental_dmg_ fallback', () => {
        const w = { critRate_: 1, elemental_dmg_: 1 };
        expect(getSubstatWeight('critRate_', w)).toBe(1);
        expect(getSubstatWeight('hydro_dmg_', w)).toBe(1);
        expect(getSubstatWeight('def', w)).toBe(0);
        expect(getSubstatWeight(null, w)).toBe(0);
    });

    it('computes points per max roll from SCORING_NORMS', () => {
        expect(getSubstatPointPerMaxRoll('critRate_', { critRate_: 1 }, 5)).toBeCloseTo(7.78, 2);
        expect(getSubstatPointPerMaxRoll('critDMG_', { critDMG_: 1 }, 5)).toBeCloseTo(7.77, 2);
        expect(getSubstatPointPerMaxRoll('def', { def: 0 }, 5)).toBe(0);
    });

    it('produces normalized upgrade distributions and exact EV for stopping-time rule', () => {
        for (const N of [4, 5]) {
            for (const G of [2, 3, 4]) {
                const dist = computeExactUpgradeOutcomeDistribution([7.78, 7.77, 5.83, 0], N, G);
                let pSum = 0;
                for (const p of dist.values()) pSum += p;
                expect(pSum).toBeCloseTo(1, 8);
            }
        }

        // Pure 2 locked stats with 10 pts each, 0 dead stats, N=4, G=4 -> all 4 upgrades guaranteed on locked stats
        // Average roll factor across [0.7, 0.8, 0.9, 1.0] is 0.85 -> exact EV = 4 * 10 * 0.85 = 34.0
        const distLocked = computeExactUpgradeOutcomeDistribution([10, 10, 0, 0], 4, 4);
        const summary = summarizeUpgradeDistribution(distLocked, 0);
        expect(summary.expectedUpgradeScore).toBeCloseTo(34.0, 1);
        expect(summary.probImprove).toBeCloseTo(1, 8);
    });

    it('maintains strict tier monotonicity across 2+, 3+ and 4+ guarantees', () => {
        const pts = [7.78, 7.77, 0, 0];
        const s2 = summarizeUpgradeDistribution(computeExactUpgradeOutcomeDistribution(pts, 4, 2), 22);
        const s3 = summarizeUpgradeDistribution(computeExactUpgradeOutcomeDistribution(pts, 4, 3), 22);
        const s4 = summarizeUpgradeDistribution(computeExactUpgradeOutcomeDistribution(pts, 4, 4), 22);

        expect(s2.expectedUpgradeScore).toBeLessThan(s3.expectedUpgradeScore);
        expect(s3.expectedUpgradeScore).toBeLessThan(s4.expectedUpgradeScore);
        expect(s2.probImprove).toBeLessThan(s3.probImprove);
        expect(s3.probImprove).toBeLessThan(s4.probImprove);
    });

    it('decomposes 3-liner vs 4-liner artifacts and prioritizes top 2 weighted substats', () => {
        const bricked4Liner = {
            type: 'EQUIP_BRACER',
            stars: 5,
            level: 20,
            mainStat: { key: 'hp', value: 4780 },
            subStats: [
                { key: 'critRate_', value: 3.9 },   // 1 roll
                { key: 'critDMG_', value: 7.8 },    // 1 roll
                { key: 'hp', value: 1196 },         // ~4 rolls
                { key: 'def', value: 63 }           // ~3 rolls
            ]
        };

        const decomp = decomposeArtifactForReroll(bricked4Liner, CRIT_DPS_CONFIG.weights);
        expect(decomp.totalUpgrades).toBe(5);
        expect(decomp.isFourLiner).toBe(true);
        expect(decomp.entries[0].key).toBe('critRate_');
        expect(decomp.entries[1].key).toBe('critDMG_');
        expect(decomp.baseSubScore).toBeGreaterThan(0);
    });
});

describe('artifactProbability — Elixir crafting probabilities', () => {
    it('computes valid double-substat probabilities without replacement', () => {
        expect(probabilityBothSubstatsPresent('hp', 'critRate_', 'critRate_')).toBe(0);
        expect(probabilityBothSubstatsPresent('critRate_', 'critRate_', 'critDMG_')).toBe(0);

        const pFlowerDoubleCrit = probabilityBothSubstatsPresent('hp', 'critRate_', 'critDMG_');
        const pGobletDoubleCrit = probabilityBothSubstatsPresent('pyro_dmg_', 'critRate_', 'critDMG_');

        expect(pFlowerDoubleCrit).toBeGreaterThan(0.05);
        expect(pFlowerDoubleCrit).toBeLessThan(0.15);
        // Flower excludes hp (weight 6) from the substat pool, so remaining pool concentrates double crit slightly higher
        expect(pFlowerDoubleCrit).toBeGreaterThan(pGobletDoubleCrit);
    });

    it('scores Elixir crafts accurately across slots and current piece benchmarks', () => {
        const weakGoblet = computeElixirCraftMetrics({
            slotType: 'EQUIP_RING',
            mainStatKey: 'pyro_dmg_',
            chosenSub1Key: 'critRate_',
            chosenSub2Key: 'critDMG_',
            weights: CRIT_DPS_CONFIG.weights,
            curRawScore: 0
        });
        expect(weakGoblet.cost).toBe(ELIXIR_COSTS.EQUIP_RING);
        expect(weakGoblet.upgradeChance).toBe(100);
        expect(weakGoblet.deltaScoreRaw).toBeCloseTo(weakGoblet.expectedScoreRaw, 1);

        const strongGobletBenchmark = computeElixirCraftMetrics({
            slotType: 'EQUIP_RING',
            mainStatKey: 'pyro_dmg_',
            chosenSub1Key: 'critRate_',
            chosenSub2Key: 'critDMG_',
            weights: CRIT_DPS_CONFIG.weights,
            curRawScore: 65
        });
        expect(strongGobletBenchmark.upgradeChance).toBeLessThan(weakGoblet.upgradeChance);
        expect(strongGobletBenchmark.deltaScoreRaw).toBeLessThan(weakGoblet.deltaScoreRaw);

        const flower = computeElixirCraftMetrics({
            slotType: 'EQUIP_BRACER',
            mainStatKey: 'hp',
            chosenSub1Key: 'critRate_',
            chosenSub2Key: 'critDMG_',
            weights: CRIT_DPS_CONFIG.weights,
            curRawScore: 20
        });
        expect(flower.cost).toBe(1);
        expect(weakGoblet.savedResin).toBeGreaterThan(flower.savedResin);
    });
});

describe('RerollAdvice — calculateRerollMetrics', () => {
    it('enforces 5-star, +20 level, and non-trash guards', () => {
        expect(calculateRerollMetrics(null, CRIT_DPS_CONFIG)).toBeNull();

        const fourStar = calculateRerollMetrics({
            type: 'EQUIP_BRACER',
            stars: 4,
            level: 16,
            mainStat: { key: 'hp', value: 3571 },
            subStats: [{ key: 'critRate_', value: 3.1 }]
        }, CRIT_DPS_CONFIG);
        expect(fourStar.potential).toBe(0);
        expect(fourStar.dustCost).toBe(DUST_COSTS.EQUIP_BRACER);

        const unleveled = calculateRerollMetrics({
            type: 'EQUIP_SHOES',
            stars: 5,
            level: 16,
            mainStat: { key: 'atk_', value: 38.7 },
            subStats: [{ key: 'critRate_', value: 3.9 }, { key: 'critDMG_', value: 7.8 }]
        }, CRIT_DPS_CONFIG);
        expect(unleveled.potential).toBe(0);
        expect(unleveled.dustCost).toBe(DUST_COSTS.EQUIP_SHOES);

        const trashPiece = calculateRerollMetrics({
            type: 'EQUIP_NECKLACE',
            stars: 5,
            level: 20,
            mainStat: { key: 'atk', value: 311 },
            subStats: [{ key: 'hp', value: 500 }, { key: 'def', value: 60 }]
        }, CRIT_DPS_CONFIG);
        expect(trashPiece.potential).toBe(0);
        expect(trashPiece.targetSubs).toHaveLength(0);
    });

    it('calculates higher upgrade potential on bricked double-crit pieces and respects Dust tiers', () => {
        const brickedSands = {
            type: 'EQUIP_SHOES',
            stars: 5,
            level: 20,
            mainStat: { key: 'atk_', value: 46.6 },
            subStats: [
                { key: 'critRate_', value: 3.9 },  // 1 roll
                { key: 'critDMG_', value: 7.8 },   // 1 roll
                { key: 'hp', value: 1196 },        // 4-5 dead rolls
                { key: 'def', value: 63 }          // 2-3 dead rolls
            ]
        };

        const tier2 = calculateRerollMetrics(brickedSands, CRIT_DPS_CONFIG, 2);
        const tier3 = calculateRerollMetrics(brickedSands, CRIT_DPS_CONFIG, 3);
        const tier4 = calculateRerollMetrics(brickedSands, CRIT_DPS_CONFIG, 4);

        expect(tier2.dustCost).toBe(2);
        expect(tier2.upgradeChance).toBeGreaterThan(80);
        expect(tier2.regressionRisk).toBeLessThanOrEqual(100 - tier2.upgradeChance);
        expect(tier2.expectedDeltaRaw).toBeLessThanOrEqual(tier3.expectedDeltaRaw);
        expect(tier3.expectedDeltaRaw).toBeLessThanOrEqual(tier4.expectedDeltaRaw);
        expect(tier4.upgradeChance).toBeGreaterThanOrEqual(99);
    });

    it('sorts global reroll recommendations by roi, expected gain, or safety', () => {
        const brickedSands = {
            type: 'EQUIP_SHOES',
            stars: 5,
            level: 20,
            setKey: 'EmblemOfSeveredFate',
            mainStat: { key: 'atk_', value: 46.6 },
            subStats: [
                { key: 'critRate_', value: 3.9 },
                { key: 'critDMG_', value: 7.8 },
                { key: 'hp', value: 1196 },
                { key: 'def', value: 63 }
            ]
        };
        const okayFlower = {
            type: 'EQUIP_BRACER',
            stars: 5,
            level: 20,
            setKey: 'EmblemOfSeveredFate',
            mainStat: { key: 'hp', value: 4780 },
            subStats: [
                { key: 'critRate_', value: 7.8 },
                { key: 'critDMG_', value: 15.5 },
                { key: 'atk_', value: 5.8 },
                { key: 'hp', value: 508 }
            ]
        };
        const chars = [{
            nom: 'Tester',
            charConfig: CRIT_DPS_CONFIG,
            artefacts: [brickedSands, okayFlower]
        }];

        const byRoi = getGlobalRerollRecommendations(chars, null, 'all', 2, 'roi');
        const byGain = getGlobalRerollRecommendations(chars, null, 'all', 2, 'gain');
        const bySafety = getGlobalRerollRecommendations(chars, null, 'all', 2, 'safety');

        expect(byRoi.length).toBeGreaterThanOrEqual(2);
        expect(byRoi[0].rerollScore).toBeGreaterThanOrEqual(byRoi[1].rerollScore);
        expect(byGain[0].expectedDeltaScore100).toBeGreaterThanOrEqual(byGain[1].expectedDeltaScore100);
        expect(bySafety[0].upgradeChance).toBeGreaterThanOrEqual(bySafety[1].upgradeChance);
    });

    it('renders a neutral second badge when a piece only has 1 useful substat, and hides it for 2 useful substats', () => {
        const monoStatConfig = {
            weights: {
                hp_: 1,
                hp: 0,
                atk: 0,
                def: 0,
                def_: 0
            },
            idealMainStats: {
                EQUIP_BRACER: ['hp']
            }
        };

        const monoStatFlower = {
            type: 'EQUIP_BRACER',
            stars: 5,
            level: 20,
            setKey: 'TenacityOfTheMillelith',
            mainStat: { key: 'hp', value: 4780 },
            subStats: [
                { key: 'hp_', value: 5.8 },     // 1 roll (only useful substat)
                { key: 'atk', value: 56 },      // dead rolls
                { key: 'def', value: 63 },      // dead rolls
                { key: 'def_', value: 13.1 }    // dead rolls
            ]
        };

        const htmlMono = renderRerollAdvisor([{
            nom: 'Nilou',
            charConfig: monoStatConfig,
            artefacts: [monoStatFlower]
        }], null, 'all', 'all', 2, 'roi');

        expect(htmlMono).toContain('id="roadmap-reroll-advisor"');
        expect(htmlMono).toContain(t('roadmap.reroll.freeSubstat'));
        expect(htmlMono).toContain('var(--status-neutral-bg)');

        const dualStatFlower = {
            type: 'EQUIP_BRACER',
            stars: 5,
            level: 20,
            setKey: 'EmblemOfSeveredFate',
            mainStat: { key: 'hp', value: 4780 },
            subStats: [
                { key: 'critRate_', value: 3.9 },
                { key: 'critDMG_', value: 7.8 },
                { key: 'hp', value: 1196 },
                { key: 'def', value: 63 }
            ]
        };

        const htmlDual = renderRerollAdvisor([{
            nom: 'Tester',
            charConfig: CRIT_DPS_CONFIG,
            artefacts: [dualStatFlower]
        }], null, 'all', 'all', 2, 'roi');

        expect(htmlDual).toContain('id="roadmap-reroll-advisor"');
        expect(htmlDual).not.toContain(`>${t('roadmap.reroll.freeSubstat')}<`);
    });

    it('sorts Elixir craft recommendations by roi, expected gain, or safety and renders isolated container', () => {
        const chars = [{
            nom: 'ElixirTester',
            charConfig: {
                ...CRIT_DPS_CONFIG,
                bestSets: ['EmblemOfSeveredFate']
            },
            artefacts: [
                { type: 'EQUIP_BRACER', stars: 5, level: 20, score: 50, rawScore: 28, setKey: 'EmblemOfSeveredFate', mainStat: { key: 'hp', value: 4780 }, subStats: [] },
                { type: 'EQUIP_NECKLACE', stars: 5, level: 20, score: 35, rawScore: 18, setKey: 'EmblemOfSeveredFate', mainStat: { key: 'atk', value: 311 }, subStats: [] },
                { type: 'EQUIP_SHOES', stars: 5, level: 20, score: 25, rawScore: 12, setKey: 'EmblemOfSeveredFate', mainStat: { key: 'atk_', value: 46.6 }, subStats: [] },
                { type: 'EQUIP_RING', stars: 5, level: 20, score: 20, rawScore: 10, setKey: 'EmblemOfSeveredFate', mainStat: { key: 'pyro_dmg_', value: 46.6 }, subStats: [] },
                { type: 'EQUIP_DRESS', stars: 5, level: 20, score: 45, rawScore: 24, setKey: 'EmblemOfSeveredFate', mainStat: { key: 'critRate_', value: 31.1 }, subStats: [] }
            ]
        }];

        const byRoi = getElixirCraftRecommendations(chars, null, 'all', 'roi');
        const byGain = getElixirCraftRecommendations(chars, null, 'all', 'gain');
        const bySafety = getElixirCraftRecommendations(chars, null, 'all', 'safety');

        expect(byRoi.length).toBeGreaterThanOrEqual(3);
        expect(byRoi[0].roiComposite).toBeGreaterThanOrEqual(byRoi[1].roiComposite);
        expect(byGain[0].deltaScore).toBeGreaterThanOrEqual(byGain[1].deltaScore);
        expect(bySafety[0].upgradeChance).toBeGreaterThanOrEqual(bySafety[1].upgradeChance);

        const html = renderElixirCraftAdvisor(chars, null, 'all', 'all', 'safety');
        expect(html).toContain('id="roadmap-elixir-advisor"');
        expect(html).toContain('data-action="set-elixir-sort"');
        expect(html).toContain('data-sort="safety"');
        expect(html).toContain("window.t('roadmap.elixir.mathTooltip')");

        const rerollGlobalHtml = renderRerollAdvisor(chars, null, 'all', 'all', 2, 'roi');
        expect(rerollGlobalHtml).toContain("window.t('roadmap.reroll.mathTooltip')");

        const rerollSimHtml = renderRerollSection(chars[0], chars[0].charConfig);
        expect(rerollSimHtml).toContain("window.t('analysis.s6.mathTooltip')");

        const rerollSimWithSubsHtml = renderRerollSection({
            nom: 'SimTester',
            artefacts: [{
                type: 'EQUIP_BRACER',
                stars: 5,
                level: 20,
                score: 40,
                mainStat: { key: 'hp', value: 4780 },
                subStats: [
                    { key: 'critRate_', value: 3.9 },
                    { key: 'critDMG_', value: 7.8 },
                    { key: 'hp', value: 1196 },
                    { key: 'def', value: 63 }
                ]
            }]
        }, CRIT_DPS_CONFIG);
        expect(rerollSimWithSubsHtml).toContain(t('roadmap.reroll.lockSubstats'));
        expect(rerollSimWithSubsHtml).toContain(t('stat.critRate_'));
        expect(rerollSimWithSubsHtml).toContain(t('stat.critDMG_'));

        for (const key of ['roadmap.elixir.mathTooltip', 'roadmap.reroll.mathTooltip', 'analysis.s6.mathTooltip', 'roadmap.nextGrade.mathTooltip']) {
            expect(T.fr[key]).toBeTruthy();
            expect(T.en[key]).toBeTruthy();
        }
    });

    it('computes exact next-grade crossing probabilities for Reroll and Elixir levers', () => {
        const brickedSands = {
            type: 'EQUIP_SHOES',
            stars: 5,
            level: 20,
            setKey: 'EmblemOfSeveredFate',
            mainStat: { key: 'atk_', value: 46.6 },
            subStats: [
                { key: 'critRate_', value: 3.9 },
                { key: 'critDMG_', value: 7.8 },
                { key: 'hp', value: 1196 },
                { key: 'def', value: 63 }
            ]
        };

        const pTier2 = computeRerollTargetRollsProbability(brickedSands, CRIT_DPS_CONFIG.weights, 1.5, 2);
        const pTier3 = computeRerollTargetRollsProbability(brickedSands, CRIT_DPS_CONFIG.weights, 1.5, 3);
        const pTier4 = computeRerollTargetRollsProbability(brickedSands, CRIT_DPS_CONFIG.weights, 1.5, 4);
        const pHarderGap = computeRerollTargetRollsProbability(brickedSands, CRIT_DPS_CONFIG.weights, 3.5, 2);

        expect(pTier2).toBeGreaterThan(0.5);
        expect(pTier2).toBeLessThanOrEqual(pTier3);
        expect(pTier3).toBeLessThanOrEqual(pTier4);
        expect(pHarderGap).toBeLessThan(pTier2);

        const pElixirWeak = computeElixirTargetRollsProbability({
            mainStatKey: 'pyro_dmg_',
            chosenSub1Key: 'critRate_',
            chosenSub2Key: 'critDMG_',
            weights: CRIT_DPS_CONFIG.weights,
            curPieceRolls: 2.0,
            rollsNeeded: 1.5
        });
        const pElixirStrong = computeElixirTargetRollsProbability({
            mainStatKey: 'pyro_dmg_',
            chosenSub1Key: 'critRate_',
            chosenSub2Key: 'critDMG_',
            weights: CRIT_DPS_CONFIG.weights,
            curPieceRolls: 6.5,
            rollsNeeded: 1.5
        });
        expect(pElixirWeak).toBeGreaterThan(0.75);
        expect(pElixirStrong).toBeLessThan(pElixirWeak);

        const candidateChar = {
            nom: 'Furina',
            charConfig: CRIT_DPS_CONFIG,
            evaluation: {
                score: 75,
                totalRolls: '29.0',
                grade: { letter: 'S', color: '#fbbf24' },
                overcapPenalty: 0
            },
            setsCounter: { EmblemOfSeveredFate: 4 },
            artefacts: [
                { type: 'EQUIP_BRACER', stars: 5, level: 20, score: 70, mainStat: { key: 'hp', value: 4780 }, subStats: [{ key: 'critRate_', value: 10.5 }, { key: 'critDMG_', value: 14.0 }, { key: 'atk_', value: 5.8 }, { key: 'hp', value: 299 }] },
                { type: 'EQUIP_NECKLACE', stars: 5, level: 20, score: 70, mainStat: { key: 'atk', value: 311 }, subStats: [{ key: 'critRate_', value: 10.5 }, { key: 'critDMG_', value: 14.0 }, { key: 'atk_', value: 5.8 }, { key: 'def', value: 21 }] },
                brickedSands,
                { type: 'EQUIP_RING', stars: 5, level: 20, score: 45, mainStat: { key: 'pyro_dmg_', value: 46.6 }, subStats: [{ key: 'critRate_', value: 3.9 }, { key: 'atk_', value: 5.8 }, { key: 'hp', value: 897 }, { key: 'def', value: 42 }] },
                { type: 'EQUIP_DRESS', stars: 5, level: 20, score: 70, mainStat: { key: 'critRate_', value: 31.1 }, subStats: [{ key: 'critDMG_', value: 21.0 }, { key: 'atk_', value: 10.5 }, { key: 'hp', value: 299 }, { key: 'def', value: 21 }] }
            ]
        };

        const levers = computeNextGradeLevers(candidateChar, CRIT_DPS_CONFIG, 1.5, 2);
        expect(levers.length).toBe(2);
        expect(levers[0].probPct).toBeGreaterThanOrEqual(levers[1].probPct);
        expect(levers.map(l => l.type).sort()).toEqual(['elixir', 'reroll']);

        const html = renderNextGradeAdvisor([candidateChar], null, 'all', 2);
        expect(html).toContain('id="roadmap-next-grade-advisor"');
        expect(html).toContain('data-action="set-next-grade-reroll-tier"');
        expect(html).toContain("window.t('roadmap.nextGrade.mathTooltip')");
    });

    it('computes statistical RNG luck audit and renders it inside MaturityBarometer', () => {
        const luckyChar = {
            nom: 'LuckyChar',
            charConfig: CRIT_DPS_CONFIG,
            evaluation: { score: 88, totalRolls: '35.0', grade: { letter: 'SS', color: '#fbbf24' } },
            artefacts: [
                {
                    type: 'EQUIP_BRACER', stars: 5, level: 20, mainStat: { key: 'hp', value: 4780 },
                    subStats: [
                        { key: 'critRate_', value: 15.6 }, // 4 max rolls
                        { key: 'critDMG_', value: 23.3 },  // 3 max rolls
                        { key: 'hp', value: 299 },
                        { key: 'def', value: 23 }
                    ]
                },
                {
                    type: 'EQUIP_NECKLACE', stars: 5, level: 20, mainStat: { key: 'atk', value: 311 },
                    subStats: [
                        { key: 'critRate_', value: 11.7 },
                        { key: 'critDMG_', value: 23.3 },
                        { key: 'hp', value: 299 },
                        { key: 'def', value: 23 }
                    ]
                }
            ]
        };

        const unluckyChar = {
            nom: 'UnluckyChar',
            charConfig: CRIT_DPS_CONFIG,
            evaluation: { score: 42, totalRolls: '16.0', grade: { letter: 'C', color: '#9ca3af' } },
            artefacts: [
                {
                    type: 'EQUIP_BRACER', stars: 5, level: 20, mainStat: { key: 'hp', value: 4780 },
                    subStats: [
                        { key: 'critRate_', value: 2.7 },
                        { key: 'critDMG_', value: 5.4 },
                        { key: 'hp', value: 897 },
                        { key: 'def', value: 65 }
                    ]
                },
                {
                    type: 'EQUIP_NECKLACE', stars: 5, level: 20, mainStat: { key: 'atk', value: 311 },
                    subStats: [
                        { key: 'critRate_', value: 2.7 },
                        { key: 'critDMG_', value: 5.4 },
                        { key: 'hp', value: 897 },
                        { key: 'def', value: 65 }
                    ]
                }
            ]
        };

        const luckyAudit = computeAccountRngAudit([luckyChar]);
        const unluckyAudit = computeAccountRngAudit([unluckyChar]);

        expect(luckyAudit.hasData).toBe(true);
        expect(luckyAudit.qualityPercentile).toBeGreaterThan(unluckyAudit.qualityPercentile);
        expect(luckyAudit.avgRollQualityPct).toBeGreaterThan(unluckyAudit.avgRollQualityPct);
        expect(luckyAudit.qualityDeltaPct).toBeGreaterThan(0);
        expect(unluckyAudit.qualityDeltaPct).toBeLessThan(0);

        const barometerHtml = renderMaturityBarometer([luckyChar]);
        expect(barometerHtml).toContain(t('roadmap.maturity.rngIndex'));
        expect(barometerHtml).toContain(`${luckyAudit.avgRollQualityPct}%`);
        expect(barometerHtml).toContain('data-tooltip=');
    });

    it('computes domain resin horizon (geometric waiting time) and renders isolated DomainPlanner', () => {
        const weakChar = {
            nom: 'EarlyChar',
            charConfig: { ...CRIT_DPS_CONFIG, bestSets: ['EmblemOfSeveredFate:4'] },
            setsCounter: { EmblemOfSeveredFate: 2 },
            artefacts: [
                { type: 'EQUIP_BRACER', stars: 5, level: 20, setKey: 'EmblemOfSeveredFate', score: 35, grade: { letter: 'C' }, mainStat: { key: 'hp', value: 4780 }, subStats: [{ key: 'critRate_', value: 3.1 }, { key: 'hp', value: 897 }, { key: 'def', value: 42 }, { key: 'def_', value: 13.1 }] },
                { type: 'EQUIP_NECKLACE', stars: 5, level: 20, setKey: 'EmblemOfSeveredFate', score: 35, grade: { letter: 'C' }, mainStat: { key: 'atk', value: 311 }, subStats: [{ key: 'critDMG_', value: 6.2 }, { key: 'hp', value: 897 }, { key: 'def', value: 42 }, { key: 'def_', value: 13.1 }] }
            ]
        };

        const endgameChar = {
            nom: 'EndgameChar',
            charConfig: { ...CRIT_DPS_CONFIG, bestSets: ['EmblemOfSeveredFate:4'] },
            setsCounter: { EmblemOfSeveredFate: 4 },
            artefacts: [
                { type: 'EQUIP_BRACER', stars: 5, level: 20, setKey: 'EmblemOfSeveredFate', score: 85, grade: { letter: 'SS' }, mainStat: { key: 'hp', value: 4780 }, subStats: [{ key: 'critRate_', value: 10.5 }, { key: 'critDMG_', value: 21.0 }, { key: 'atk_', value: 5.8 }, { key: 'enerRech_', value: 6.5 }] },
                { type: 'EQUIP_NECKLACE', stars: 5, level: 20, setKey: 'EmblemOfSeveredFate', score: 85, grade: { letter: 'SS' }, mainStat: { key: 'atk', value: 311 }, subStats: [{ key: 'critRate_', value: 10.5 }, { key: 'critDMG_', value: 21.0 }, { key: 'atk_', value: 5.8 }, { key: 'enerRech_', value: 6.5 }] },
                { type: 'EQUIP_SHOES', stars: 5, level: 20, setKey: 'EmblemOfSeveredFate', score: 82, grade: { letter: 'S+' }, mainStat: { key: 'atk_', value: 46.6 }, subStats: [{ key: 'critRate_', value: 10.5 }, { key: 'critDMG_', value: 15.5 }, { key: 'enerRech_', value: 11.0 }, { key: 'eleMas', value: 23 }] },
                { type: 'EQUIP_RING', stars: 5, level: 20, setKey: 'EmblemOfSeveredFate', score: 80, grade: { letter: 'S+' }, mainStat: { key: 'pyro_dmg_', value: 46.6 }, subStats: [{ key: 'critRate_', value: 10.5 }, { key: 'critDMG_', value: 14.0 }, { key: 'atk_', value: 5.8 }, { key: 'enerRech_', value: 5.8 }] },
                { type: 'EQUIP_DRESS', stars: 5, level: 20, setKey: 'EmblemOfSeveredFate', score: 82, grade: { letter: 'S+' }, mainStat: { key: 'critRate_', value: 31.1 }, subStats: [{ key: 'critDMG_', value: 21.0 }, { key: 'atk_', value: 10.5 }, { key: 'enerRech_', value: 11.7 }, { key: 'eleMas', value: 23 }] }
            ]
        };

        const earlyHorizon = computeDomainResinHorizon([{ setKey: 'EmblemOfSeveredFate', chars: [{ perso: weakChar, need: { status: 'incomplete' } }] }]);
        const endgameHorizon = computeDomainResinHorizon([{ setKey: 'EmblemOfSeveredFate', chars: [{ perso: endgameChar, need: { status: 'upgrade' } }] }]);

        expect(earlyHorizon.hasHorizon).toBe(true);
        expect(endgameHorizon.hasHorizon).toBe(true);
        expect(endgameHorizon.medianResin).toBeGreaterThan(earlyHorizon.medianResin);
        expect(earlyHorizon.expectedResin).toBeGreaterThanOrEqual(earlyHorizon.medianResin);

        const plannerHtml = renderDomainPlanner([weakChar], null, 'priorities', 'S');
        expect(plannerHtml).toContain('id="roadmap-domain-planner"');
        expect(plannerHtml).toContain(t('roadmap.domains.horizonLabel'));
    });

    it('renders dual-element, dual-character, and flex teammate avatars in TargetPieceTooltip without broken URLs', () => {
        const dualElemHtml = renderTooltipTeammateAvatar({
            slot: 1,
            role: 'Flex',
            name: [],
            element: ['pyro', 'cryo']
        });
        expect(dualElemHtml).toContain('/assets/simulator/icons/icon_pyro.webp');
        expect(dualElemHtml).toContain('/assets/simulator/icons/icon_cryo.webp');
        expect(dualElemHtml).not.toContain('UI_AvatarIcon_');
        expect(dualElemHtml).toContain('linear-gradient(135deg');

        const dualCharHtml = renderTooltipTeammateAvatar({
            slot: 1,
            role: 'Flex',
            name: ['Mavuika', 'SkirkNew'],
            element: ['pyro', 'cryo']
        });
        expect(dualCharHtml).toContain('UI_AvatarIcon_Mavuika.png');
        expect(dualCharHtml).toContain('UI_AvatarIcon_SkirkNew.png');
        expect(dualCharHtml).not.toContain('UI_AvatarIcon_Mavuika,SkirkNew.png');
        expect(dualCharHtml).toContain('clip-path: polygon');

        const pureFlexHtml = renderTooltipTeammateAvatar({ slot: 4, role: 'Flex' });
        expect(pureFlexHtml).toContain('icon_empty_slot.svg');
        expect(pureFlexHtml).not.toContain('undefined');
    });
});
