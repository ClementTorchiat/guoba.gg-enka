import { describe, it, expect } from 'vitest';
import { t } from '../src/scripts/i18n.js';
import { getPriorities, getResinCostEstimate, getUpgradeDifficulty, renderPrioritiesAdvice } from '../src/components/advice/PrioritiesAdvice.js';

const BASE_CONFIG = {
    weights: {
        critRate_: 1,
        critDMG_: 1,
        atk_: 0.75,
        enerRech_: 0.5,
        pyro_dmg_: 1
    },
    idealMainStats: {
        EQUIP_SHOES: ['atk_'],
        EQUIP_RING: ['pyro_dmg_'],
        EQUIP_DRESS: ['critRate_', 'critDMG_']
    }
};

function makeArt({
    type,
    setKey = 'CrimsonWitch',
    setName = 'Sorcière des flammes',
    mainKey,
    mainLabel = mainKey,
    score = 60,
    rawScore = 30,
    grade = 'A',
    stars = 5,
    level = 20,
    subStats = [
        { key: 'critRate_', value: 6.6 },
        { key: 'critDMG_', value: 14.0 },
        { key: 'atk_', value: 5.3 },
        { key: 'hp', value: 508 }
    ]
}) {
    return {
        type,
        setKey,
        setName,
        icon: `https://enka.network/ui/UI_RelicIcon_15006_4.png`,
        stars,
        level,
        score,
        rawScore,
        grade: { letter: grade, color: '#22c55e' },
        mainStat: { key: mainKey, label: mainLabel, value: 46.6 },
        subStats
    };
}

describe('PrioritiesAdvice — exact resin, urgency tiers, ROI vs score, actions', () => {
    it('ranks a wrong main stat Goblet #1 in ROI mode even when its substat score is high', () => {
        const perso = {
            setsCounter: { CrimsonWitch: 4, GladiatorsFinale: 1 },
            artefacts: [
                makeArt({ type: 'EQUIP_BRACER', mainKey: 'hp', score: 58, rawScore: 26, grade: 'B+' }),
                makeArt({ type: 'EQUIP_NECKLACE', mainKey: 'atk', score: 66, rawScore: 30, grade: 'A' }),
                makeArt({ type: 'EQUIP_SHOES', mainKey: 'atk_', score: 62, rawScore: 32, grade: 'A' }),
                makeArt({ type: 'EQUIP_RING', setKey: 'GladiatorsFinale', mainKey: 'def_', mainLabel: 'DÉF%', score: 74, rawScore: 35, grade: 'A+' }),
                makeArt({ type: 'EQUIP_DRESS', mainKey: 'critRate_', score: 64, rawScore: 34, grade: 'A' })
            ]
        };

        const topRoi = getPriorities(perso, BASE_CONFIG, { sortMode: 'roi' });
        expect(topRoi[0].type).toBe('EQUIP_RING');
        expect(topRoi[0].isWrongMainStat).toBe(true);
        expect(topRoi[0].urgencyTier).toBe(1);

        // In pure score mode, the Flower (58) comes before the wrong-main Goblet (74)
        const topScore = getPriorities(perso, BASE_CONFIG, { sortMode: 'score' });
        expect(topScore[0].type).toBe('EQUIP_BRACER');
    });

    it('ranks an empty slot #1 above all equipped pieces', () => {
        const perso = {
            setsCounter: { CrimsonWitch: 4 },
            artefacts: [
                makeArt({ type: 'EQUIP_BRACER', mainKey: 'hp', score: 45, rawScore: 20, grade: 'C+' }),
                makeArt({ type: 'EQUIP_NECKLACE', mainKey: 'atk', score: 60, rawScore: 28, grade: 'A' }),
                makeArt({ type: 'EQUIP_SHOES', mainKey: 'atk_', score: 55, rawScore: 28, grade: 'B+' }),
                makeArt({ type: 'EQUIP_DRESS', mainKey: 'critRate_', score: 62, rawScore: 32, grade: 'A' })
                // Missing EQUIP_RING
            ]
        };

        const top = getPriorities(perso, BASE_CONFIG, { sortMode: 'roi' });
        expect(top[0].type).toBe('EQUIP_RING');
        expect(top[0].isEmpty).toBe(true);
        expect(top[0].action.kind).toBe('equip');
    });

    it('detects underleveled 5★ pieces with valid main stat as immediate +20 upgrades (0 Resin)', () => {
        const perso = {
            setsCounter: { CrimsonWitch: 4, GladiatorsFinale: 1 },
            artefacts: [
                makeArt({ type: 'EQUIP_BRACER', mainKey: 'hp', score: 72, rawScore: 33, grade: 'A+' }),
                makeArt({ type: 'EQUIP_NECKLACE', mainKey: 'atk', score: 75, rawScore: 35, grade: 'S' }),
                makeArt({ type: 'EQUIP_SHOES', mainKey: 'atk_', score: 48, rawScore: 24, grade: 'C+', level: 12 }),
                makeArt({ type: 'EQUIP_RING', setKey: 'GladiatorsFinale', mainKey: 'pyro_dmg_', score: 68, rawScore: 36, grade: 'A' }),
                makeArt({ type: 'EQUIP_DRESS', mainKey: 'critRate_', score: 70, rawScore: 36, grade: 'A+' })
            ]
        };

        const top = getPriorities(perso, BASE_CONFIG, { sortMode: 'roi' });
        expect(top[0].type).toBe('EQUIP_SHOES');
        expect(top[0].isUnderleveled).toBe(true);
        expect(top[0].action.kind).toBe('level');
        expect(top[0].estimate.rawResin).toBe(0);
        expect(top[0].estimate.isImmediate).toBe(true);
    });

    it('prioritizes a quick-win Flower (55) over a rare Pyro Goblet (52) in ROI mode, and flips in Score mode', () => {
        const perso = {
            setsCounter: { CrimsonWitch: 4, GladiatorsFinale: 1 },
            artefacts: [
                makeArt({
                    type: 'EQUIP_BRACER',
                    mainKey: 'hp',
                    score: 55,
                    rawScore: 22,
                    grade: 'B',
                    subStats: [
                        { key: 'critRate_', value: 3.9 },
                        { key: 'critDMG_', value: 14.0 },
                        { key: 'hp', value: 807 },
                        { key: 'def', value: 42 }
                    ]
                }),
                makeArt({ type: 'EQUIP_NECKLACE', mainKey: 'atk', score: 82, rawScore: 38, grade: 'S+' }),
                makeArt({ type: 'EQUIP_SHOES', mainKey: 'atk_', score: 78, rawScore: 41, grade: 'S' }),
                makeArt({
                    type: 'EQUIP_RING',
                    mainKey: 'pyro_dmg_',
                    score: 52,
                    rawScore: 28,
                    grade: 'B',
                    subStats: [
                        { key: 'critRate_', value: 6.2 },
                        { key: 'critDMG_', value: 7.0 },
                        { key: 'hp', value: 747 },
                        { key: 'def', value: 39 }
                    ]
                }),
                makeArt({ type: 'EQUIP_DRESS', setKey: 'GladiatorsFinale', mainKey: 'critRate_', score: 80, rawScore: 42, grade: 'S' })
            ]
        };

        const topRoi = getPriorities(perso, BASE_CONFIG, { sortMode: 'roi' });
        expect(topRoi[0].type).toBe('EQUIP_BRACER');
        expect(topRoi[0].estimate.rawResin).toBeLessThan(topRoi.find(p => p.type === 'EQUIP_RING').estimate.rawResin);

        const topScore = getPriorities(perso, BASE_CONFIG, { sortMode: 'score' });
        expect(topScore[0].type).toBe('EQUIP_RING');
        expect(topScore[1].type).toBe('EQUIP_BRACER');
    });

    it('flags weakest piece in a 5/5 set as freely replaceable by an off-piece', () => {
        const perso = {
            setsCounter: { CrimsonWitch: 5 },
            artefacts: [
                makeArt({ type: 'EQUIP_BRACER', mainKey: 'hp', score: 80, rawScore: 37, grade: 'S' }),
                makeArt({ type: 'EQUIP_NECKLACE', mainKey: 'atk', score: 78, rawScore: 36, grade: 'S' }),
                makeArt({ type: 'EQUIP_SHOES', mainKey: 'atk_', score: 74, rawScore: 39, grade: 'A+' }),
                makeArt({ type: 'EQUIP_RING', mainKey: 'pyro_dmg_', score: 44, rawScore: 24, grade: 'C+' }),
                makeArt({ type: 'EQUIP_DRESS', mainKey: 'critRate_', score: 76, rawScore: 40, grade: 'S' })
            ]
        };

        const top = getPriorities(perso, BASE_CONFIG, { sortMode: 'roi' });
        expect(top[0].type).toBe('EQUIP_RING');
        expect(top[0].is5of5Replaceable).toBe(true);
        expect(top[0].action.kind).toBe('swap_offpiece');
    });

    it('recommends Dust Reroll on a badly-rolled 4-liner double-crit rare piece', () => {
        const perso = {
            setsCounter: { CrimsonWitch: 4, GladiatorsFinale: 1 },
            artefacts: [
                makeArt({ type: 'EQUIP_BRACER', mainKey: 'hp', score: 82, rawScore: 38, grade: 'S+' }),
                makeArt({ type: 'EQUIP_NECKLACE', mainKey: 'atk', score: 84, rawScore: 39, grade: 'S+' }),
                makeArt({ type: 'EQUIP_SHOES', mainKey: 'atk_', score: 80, rawScore: 42, grade: 'S' }),
                makeArt({
                    type: 'EQUIP_RING',
                    mainKey: 'pyro_dmg_',
                    score: 46,
                    rawScore: 24,
                    grade: 'C+',
                    // 4-liner: 1 CR + 1 CD + 1 ATK% + 6 flat HP (all upgrades went into flat HP!)
                    subStats: [
                        { key: 'critRate_', value: 3.5 },
                        { key: 'critDMG_', value: 7.0 },
                        { key: 'atk_', value: 5.3 },
                        { key: 'hp', value: 1524 }
                    ]
                }),
                makeArt({ type: 'EQUIP_DRESS', setKey: 'GladiatorsFinale', mainKey: 'critRate_', score: 82, rawScore: 43, grade: 'S+' })
            ]
        };

        const top = getPriorities(perso, BASE_CONFIG, { sortMode: 'roi', rerollTier: 2 });
        expect(top[0].type).toBe('EQUIP_RING');
        expect(top[0].action.kind).toBe('reroll');
    });

    it('renders endgame banner when all top 3 pieces are already solid (>= S) with no structural issues', () => {
        const perso = {
            setsCounter: { CrimsonWitch: 4, GladiatorsFinale: 1 },
            artefacts: [
                makeArt({ type: 'EQUIP_BRACER', mainKey: 'hp', score: 84, rawScore: 39, grade: 'S+' }),
                makeArt({ type: 'EQUIP_NECKLACE', mainKey: 'atk', score: 86, rawScore: 40, grade: 'SS' }),
                makeArt({ type: 'EQUIP_SHOES', mainKey: 'atk_', score: 82, rawScore: 43, grade: 'S+' }),
                makeArt({ type: 'EQUIP_RING', setKey: 'GladiatorsFinale', mainKey: 'pyro_dmg_', score: 80, rawScore: 42, grade: 'S' }),
                makeArt({ type: 'EQUIP_DRESS', mainKey: 'critRate_', score: 83, rawScore: 43, grade: 'S+' })
            ]
        };

        const html = renderPrioritiesAdvice(perso, BASE_CONFIG);
        expect(html).toContain('advice-priorities-card');
        expect(html).toContain('set-advice-priorities-sort');
        expect(html).toContain(t('analysis.top3.endgameBanner'));
    });

    it('computes realistic exact median resin estimates (off-piece costs half of on-set)', () => {
        const onSet = getResinCostEstimate('EQUIP_RING', 'pyro_dmg_', 30, {
            weights: BASE_CONFIG.weights,
            curPieceRolls: 3.5,
            targetMainStats: ['pyro_dmg_'],
            isOffPiece: false
        });
        const offSet = getResinCostEstimate('EQUIP_RING', 'pyro_dmg_', 30, {
            weights: BASE_CONFIG.weights,
            curPieceRolls: 3.5,
            targetMainStats: ['pyro_dmg_'],
            isOffPiece: true
        });

        expect(onSet.isExact).toBe(true);
        expect(offSet.rawResin).toBeLessThan(onSet.rawResin);
        expect(onSet.rawResin).toBeGreaterThan(200);
        expect(onSet.rawResin).toBeLessThanOrEqual(50000);
    });

    it('correlates farm action with StrongboxAdvisor & DomainPlanner (strongbox, efficient domain, domain-only)', () => {
        const makeFlowerBuild = (setKey, bestSet = `${setKey}:4`) => ({
            nom: 'MainChar',
            charConfig: { ...BASE_CONFIG, bestSets: [bestSet] },
            setsCounter: { [setKey]: 4, GladiatorsFinale: 1 },
            artefacts: [
                makeArt({
                    type: 'EQUIP_BRACER',
                    setKey,
                    mainKey: 'hp',
                    score: 52,
                    rawScore: 21,
                    grade: 'B',
                    subStats: [
                        { key: 'critRate_', value: 3.9 },
                        { key: 'atk_', value: 9.9 },
                        { key: 'hp', value: 508 },
                        { key: 'def', value: 42 }
                    ]
                }),
                makeArt({ type: 'EQUIP_NECKLACE', setKey, mainKey: 'atk', score: 85, rawScore: 40, grade: 'SS' }),
                makeArt({ type: 'EQUIP_SHOES', setKey, mainKey: 'atk_', score: 85, rawScore: 44, grade: 'SS' }),
                makeArt({ type: 'EQUIP_RING', setKey: 'GladiatorsFinale', mainKey: 'pyro_dmg_', score: 85, rawScore: 44, grade: 'SS' }),
                makeArt({ type: 'EQUIP_DRESS', setKey, mainKey: 'critRate_', score: 85, rawScore: 44, grade: 'SS' })
            ]
        });

        // 1. Boss set (GladiatorsFinale) -> Strongbox
        const bossPerso = makeFlowerBuild('GladiatorsFinale');
        bossPerso.setsCounter = { GladiatorsFinale: 4, WanderersTroupe: 1 };
        bossPerso.artefacts[3].setKey = 'WanderersTroupe';
        const topBoss = getPriorities(bossPerso, bossPerso.charConfig, { sortMode: 'roi', characters: [bossPerso] });
        expect(topBoss[0].type).toBe('EQUIP_BRACER');
        expect(topBoss[0].action.kind).toBe('strongbox');

        // 2. Trap domain (CrimsonWitchOfFlames, nobody needs Lavawalker) -> Strongbox
        const cwPerso = makeFlowerBuild('CrimsonWitchOfFlames');
        const topCw = getPriorities(cwPerso, cwPerso.charConfig, { sortMode: 'roi', characters: [cwPerso] });
        expect(topCw[0].type).toBe('EQUIP_BRACER');
        expect(topCw[0].action.kind).toBe('strongbox');

        // 3. Double-value domain (MarechausseeHunter + Furina needing GoldenTroupe) -> Efficient Domain
        const mhPerso = makeFlowerBuild('MarechausseeHunter');
        const furinaNeedsGT = {
            nom: 'Furina',
            charConfig: { ...BASE_CONFIG, bestSets: ['GoldenTroupe:4'] },
            setsCounter: { GoldenTroupe: 2 },
            artefacts: [
                makeArt({ type: 'EQUIP_BRACER', setKey: 'GoldenTroupe', mainKey: 'hp', score: 50, rawScore: 20, grade: 'C+' })
            ]
        };
        const topMhDouble = getPriorities(mhPerso, mhPerso.charConfig, {
            sortMode: 'roi',
            characters: [mhPerso, furinaNeedsGT],
            targetGrade: 'A+'
        });
        expect(topMhDouble[0].type).toBe('EQUIP_BRACER');
        expect(topMhDouble[0].action.kind).toBe('domain_efficient');

        // 4. Recent set NOT in Strongbox (ADayCarvedFromRisingWinds) -> Domain Only (never Strongbox)
        const recentPerso = makeFlowerBuild('ADayCarvedFromRisingWinds');
        const topRecent = getPriorities(recentPerso, recentPerso.charConfig, {
            sortMode: 'roi',
            characters: [recentPerso]
        });
        expect(topRecent[0].type).toBe('EQUIP_BRACER');
        expect(topRecent[0].action.kind).toBe('domain_only');
    });

    it('renders larger borderless artifact icons and borderless action badges', () => {
        const perso = {
            setsCounter: { CrimsonWitchOfFlames: 4, GladiatorsFinale: 1 },
            artefacts: [
                makeArt({ type: 'EQUIP_BRACER', setKey: 'CrimsonWitchOfFlames', mainKey: 'hp', score: 54, rawScore: 22, grade: 'B' }),
                makeArt({ type: 'EQUIP_NECKLACE', setKey: 'CrimsonWitchOfFlames', mainKey: 'atk', score: 80, rawScore: 37, grade: 'S' }),
                makeArt({ type: 'EQUIP_SHOES', setKey: 'CrimsonWitchOfFlames', mainKey: 'atk_', score: 78, rawScore: 40, grade: 'S' }),
                makeArt({ type: 'EQUIP_RING', setKey: 'GladiatorsFinale', mainKey: 'pyro_dmg_', score: 75, rawScore: 38, grade: 'A+' }),
                makeArt({ type: 'EQUIP_DRESS', setKey: 'CrimsonWitchOfFlames', mainKey: 'critRate_', score: 79, rawScore: 41, grade: 'S' })
            ]
        };

        const html = renderPrioritiesAdvice(perso, BASE_CONFIG);
        expect(html).toContain('width:54px; height:54px;');
        expect(html).not.toContain('border:1px solid color-mix');
    });

    it('never ranks a solid SS off-piece ahead of weaker A+ pieces in ROI mode', () => {
        const atkGobletConfig = {
            ...BASE_CONFIG,
            idealMainStats: {
                ...BASE_CONFIG.idealMainStats,
                EQUIP_RING: ['atk_', 'pyro_dmg_']
            }
        };
        const perso = {
            setsCounter: { CrimsonWitchOfFlames: 4, GladiatorsFinale: 1 },
            artefacts: [
                makeArt({
                    type: 'EQUIP_BRACER',
                    setKey: 'CrimsonWitchOfFlames',
                    mainKey: 'hp',
                    score: 71.0,
                    rawScore: 34,
                    grade: 'S',
                    subStats: [
                        { key: 'critRate_', value: 10.5 },
                        { key: 'critDMG_', value: 21.0 },
                        { key: 'atk_', value: 5.3 },
                        { key: 'hp', value: 299 }
                    ]
                }),
                makeArt({
                    type: 'EQUIP_NECKLACE',
                    setKey: 'CrimsonWitchOfFlames',
                    mainKey: 'atk',
                    score: 50.2,
                    rawScore: 22,
                    grade: 'A+',
                    subStats: [
                        { key: 'critRate_', value: 6.6 },
                        { key: 'critDMG_', value: 7.0 },
                        { key: 'atk_', value: 5.3 },
                        { key: 'hp', value: 508 }
                    ]
                }),
                makeArt({
                    type: 'EQUIP_SHOES',
                    setKey: 'CrimsonWitchOfFlames',
                    mainKey: 'atk_',
                    score: 70.5,
                    rawScore: 36,
                    grade: 'S',
                    subStats: [
                        { key: 'critRate_', value: 10.5 },
                        { key: 'critDMG_', value: 21.0 },
                        { key: 'enerRech_', value: 5.8 },
                        { key: 'def', value: 39 }
                    ]
                }),
                makeArt({
                    type: 'EQUIP_RING',
                    setKey: 'GladiatorsFinale',
                    mainKey: 'atk_',
                    score: 72.7,
                    rawScore: 38,
                    grade: 'SS',
                    subStats: [
                        { key: 'critRate_', value: 13.2 },
                        { key: 'critDMG_', value: 21.0 },
                        { key: 'enerRech_', value: 11.0 },
                        { key: 'def', value: 21 }
                    ]
                }),
                makeArt({
                    type: 'EQUIP_DRESS',
                    setKey: 'CrimsonWitchOfFlames',
                    mainKey: 'critRate_',
                    score: 64.3,
                    rawScore: 32,
                    grade: 'A+',
                    subStats: [
                        { key: 'critDMG_', value: 21.0 },
                        { key: 'atk_', value: 9.9 },
                        { key: 'hp', value: 508 },
                        { key: 'def', value: 39 }
                    ]
                })
            ]
        };

        const topRoi = getPriorities(perso, atkGobletConfig, { sortMode: 'roi' });
        expect(topRoi[0].type).toBe('EQUIP_NECKLACE');
        expect(topRoi[0].urgencyTier).toBe(4);
        expect(topRoi[1].type).toBe('EQUIP_DRESS');
        expect(topRoi[1].urgencyTier).toBe(4);
        // Solid pieces (tier 5) come strictly after A+ pieces (tier 4), and SS off-piece does not get capped to 550 resin
        expect(topRoi[2].urgencyTier).toBe(5);
        expect(topRoi[2].type).not.toBe('EQUIP_RING');
    });

    it('still prioritizes a weak off-piece (< 68, non-solid) via swap_offpiece ROI boost, but not a strong off-piece (>= 68)', () => {
        const makeBuildWithOffGoblet = (gobletScore, gobletGrade) => ({
            setsCounter: { CrimsonWitchOfFlames: 4, GladiatorsFinale: 1 },
            artefacts: [
                makeArt({ type: 'EQUIP_BRACER', setKey: 'CrimsonWitchOfFlames', mainKey: 'hp', score: 82, rawScore: 38, grade: 'S+' }),
                makeArt({
                    type: 'EQUIP_NECKLACE',
                    setKey: 'CrimsonWitchOfFlames',
                    mainKey: 'atk',
                    score: 58,
                    rawScore: 26,
                    grade: 'A',
                    subStats: [
                        { key: 'critRate_', value: 7.0 },
                        { key: 'critDMG_', value: 14.0 },
                        { key: 'hp', value: 508 },
                        { key: 'def', value: 39 }
                    ]
                }),
                makeArt({ type: 'EQUIP_SHOES', setKey: 'CrimsonWitchOfFlames', mainKey: 'atk_', score: 80, rawScore: 42, grade: 'S' }),
                makeArt({
                    type: 'EQUIP_RING',
                    setKey: 'GladiatorsFinale',
                    mainKey: 'pyro_dmg_',
                    score: gobletScore,
                    rawScore: gobletScore * 0.5,
                    grade: gobletGrade,
                    subStats: [
                        { key: 'critRate_', value: 9.7 },
                        { key: 'critDMG_', value: 19.4 },
                        { key: 'hp', value: 508 },
                        { key: 'def', value: 39 }
                    ]
                }),
                makeArt({ type: 'EQUIP_DRESS', setKey: 'CrimsonWitchOfFlames', mainKey: 'critRate_', score: 80, rawScore: 42, grade: 'S' })
            ]
        });

        const weakOffTop = getPriorities(makeBuildWithOffGoblet(56, 'B+'), BASE_CONFIG, { sortMode: 'roi' });
        expect(weakOffTop[0].type).toBe('EQUIP_RING');
        expect(weakOffTop[0].action.kind).toBe('swap_offpiece');

        const decentOffTop = getPriorities(makeBuildWithOffGoblet(69, 'A+'), BASE_CONFIG, { sortMode: 'roi' });
        expect(decentOffTop[0].type).toBe('EQUIP_NECKLACE');
    });

    it('derives upgrade difficulty label from real median resin cost instead of main stat alone', () => {
        expect(getUpgradeDifficulty({ isImmediate: true, rawResin: 0 }).label).toBe(t('farm.easy'));
        expect(getUpgradeDifficulty({ rawResin: 800 }).label).toBe(t('farm.easy'));
        expect(getUpgradeDifficulty({ rawResin: 1700 }).label).toBe(t('farm.medium'));
        expect(getUpgradeDifficulty({ rawResin: 6000 }).label).toBe(t('farm.hard'));
        expect(getUpgradeDifficulty({ rawResin: 9600 }).label).toBe(t('farm.veryHard'));
        expect(getUpgradeDifficulty({ rawResin: 38200 }).label).toBe(t('farm.extreme'));

        // High-grade endgame Flower/Plume must NOT display "Easy" next to tens of thousands of Resin
        const endgamePerso = {
            setsCounter: { CrimsonWitchOfFlames: 4, GladiatorsFinale: 1 },
            artefacts: [
                makeArt({
                    type: 'EQUIP_BRACER',
                    setKey: 'CrimsonWitchOfFlames',
                    mainKey: 'hp',
                    score: 88,
                    rawScore: 42,
                    grade: 'SS',
                    subStats: [
                        { key: 'critRate_', value: 14.0 },
                        { key: 'critDMG_', value: 28.0 },
                        { key: 'atk_', value: 10.5 },
                        { key: 'hp', value: 299 }
                    ]
                }),
                makeArt({
                    type: 'EQUIP_NECKLACE',
                    setKey: 'CrimsonWitchOfFlames',
                    mainKey: 'atk',
                    score: 88,
                    rawScore: 42,
                    grade: 'SS',
                    subStats: [
                        { key: 'critRate_', value: 14.0 },
                        { key: 'critDMG_', value: 28.0 },
                        { key: 'atk_', value: 10.5 },
                        { key: 'def', value: 21 }
                    ]
                }),
                makeArt({ type: 'EQUIP_SHOES', setKey: 'CrimsonWitchOfFlames', mainKey: 'atk_', score: 86, rawScore: 45, grade: 'SS' }),
                makeArt({ type: 'EQUIP_RING', setKey: 'GladiatorsFinale', mainKey: 'pyro_dmg_', score: 86, rawScore: 45, grade: 'SS' }),
                makeArt({ type: 'EQUIP_DRESS', setKey: 'CrimsonWitchOfFlames', mainKey: 'critRate_', score: 86, rawScore: 45, grade: 'SS' })
            ]
        };

        const html = renderPrioritiesAdvice(endgamePerso, BASE_CONFIG);
        expect(html).toContain(t('farm.extreme'));
        expect(html).not.toContain(`>${t('farm.easy')}<`);
    });
});
