import { describe, it, expect } from 'vitest';
import {
    findGlobalProfitableSwaps,
    renderGlobalSwapAdvisor,
    respectsCritConstraint,
    respectsERConstraint,
    analyzeCritImpact,
    analyzeERImpact
} from '../src/components/roadmap/GlobalSwapAdvisor.js';
import {
    getAllCrossCheckAdvice,
    renderCrossCheckAdvice
} from '../src/components/advice/CrossCheckAdvice.js';
import { calculateCharacterScore } from '../src/scripts/scoring.js';
import { t } from '../src/scripts/i18n.js';

function makeArt(type, setKey, mainStat, subStats, stars = 5) {
    return {
        type,
        setKey,
        setName: setKey,
        stars,
        level: 20,
        mainStat,
        subStats
    };
}

function buildChar({ nom, weights, bestSets = ['GoldenTroupe:4'], er_req = 100, buffedStats, goblet }) {
    const setKey = bestSets[0].split(':')[0];
    const artefacts = [
        makeArt('EQUIP_BRACER', setKey, { key: 'hp', value: 4780 }, [{ key: 'critRate_', value: 7.0 }]),
        makeArt('EQUIP_NECKLACE', setKey, { key: 'atk', value: 311 }, [{ key: 'critDMG_', value: 14.0 }]),
        makeArt('EQUIP_SHOES', setKey, { key: 'atk_', value: 46.6 }, [{ key: 'critRate_', value: 7.0 }]),
        goblet,
        makeArt('EQUIP_DRESS', setKey, { key: 'critRate_', value: 31.1 }, [{ key: 'critDMG_', value: 14.0 }])
    ];
    const setsCounter = {};
    artefacts.forEach(a => {
        if (a.setKey) setsCounter[a.setKey] = (setsCounter[a.setKey] || 0) + 1;
    });
    const charConfig = { bestSets, goodSets: [], weights };
    const activeBuild = { key: 'default', er_req, weights, bestSets };
    const char = {
        nom,
        image: '',
        buffedStats: { cr: 80, cd: 160, er: 120, atk: 2000, hp: 20000, def: 800, ...(buffedStats || {}) },
        baseStats: { atk: 900, hp: 12000, def: 750 },
        artefacts,
        setsCounter,
        charConfig,
        activeBuild
    };
    char.evaluation = calculateCharacterScore(char, { ...charConfig, ...activeBuild });
    return char;
}

describe('GlobalSwapAdvisor — respectsCritConstraint', () => {
    const critConfig = { weights: { critRate_: 1, critDMG_: 1, def_: 1 } };
    const nonCritConfig = { weights: { hp_: 1, enerRech_: 1 } };
    const baseChar = { baseStats: { atk: 900, hp: 12000, def: 750 } };

    it('always passes for non-CRIT characters', () => {
        expect(respectsCritConstraint(baseChar, { cr: 15, cd: 60 }, { cr: 110, cd: 50 }, nonCritConfig)).toBe(true);
    });

    it('blocks creating or worsening CR overcap (>100%) but allows reducing existing overcap', () => {
        expect(respectsCritConstraint(baseChar, { cr: 94, cd: 200 }, { cr: 104, cd: 200 }, critConfig)).toBe(false);
        expect(respectsCritConstraint(baseChar, { cr: 102, cd: 200 }, { cr: 107, cd: 210 }, critConfig)).toBe(false);
        expect(respectsCritConstraint(baseChar, { cr: 106, cd: 200 }, { cr: 102, cd: 215 }, critConfig)).toBe(true);
    });

    it('blocks degrading balanced CR/CD ratio or worsening an existing imbalance, allows balanced trades & improvements', () => {
        // Balanced 85/170 -> skewed 70/210 (preferCR)
        expect(respectsCritConstraint(baseChar, { cr: 85, cd: 170 }, { cr: 70, cd: 210 }, critConfig)).toBe(false);
        // Already CR-starved 55/180 -> worse 50/205
        expect(respectsCritConstraint(baseChar, { cr: 55, cd: 180 }, { cr: 50, cd: 205 }, critConfig)).toBe(false);
        // Already CR-starved 55/180 -> improved 64/175
        expect(respectsCritConstraint(baseChar, { cr: 55, cd: 180 }, { cr: 64, cd: 175 }, critConfig)).toBe(true);
        // Balanced 82/170 -> still balanced 80/160 (e.g. traded a little crit for big DEF%)
        expect(respectsCritConstraint(baseChar, { cr: 82, cd: 170 }, { cr: 80, cd: 160 }, critConfig)).toBe(true);
    });
});

describe('GlobalSwapAdvisor — respectsERConstraint', () => {
    const erChar = { activeBuild: { er_req: 180 } };
    const noErChar = { activeBuild: { er_req: 100 } };

    it('ignores characters without ER requirement', () => {
        expect(respectsERConstraint(noErChar, { er: 130 }, { er: 105 })).toBe(true);
    });

    it('uses the -10% tolerance from ERAdvice.js and only blocks ER drops below tolerance', () => {
        // 180 target -> tolerance down to 170%
        expect(respectsERConstraint(erChar, { er: 185 }, { er: 172 })).toBe(true);
        expect(respectsERConstraint(erChar, { er: 185 }, { er: 165 })).toBe(false);
        // Already below threshold: dropping further is blocked, improving/keeping is allowed
        expect(respectsERConstraint(erChar, { er: 150 }, { er: 145 })).toBe(false);
        expect(respectsERConstraint(erChar, { er: 150 }, { er: 160 })).toBe(true);
        expect(respectsERConstraint(erChar, { er: 150 }, { er: 150 })).toBe(true);
        // Excess ER is never blocked
        expect(respectsERConstraint(erChar, { er: 185 }, { er: 220 })).toBe(true);
    });
});

describe('GlobalSwapAdvisor — findGlobalProfitableSwaps & filter UI', () => {
    it('filters one-sided loss swaps when noLoss is enabled while keeping defaults unchanged', () => {
        const charA = buildChar({
            nom: 'Hu Tao',
            weights: { critRate_: 1, critDMG_: 1, hp_: 0.8, eleMas: 0.7 },
            goblet: makeArt('EQUIP_RING', 'OffSetA', { key: 'hp_', value: 46.6 }, [
                { key: 'critDMG_', value: 14.0 },
                { key: 'eleMas', value: 55 }
            ])
        });
        const charB = buildChar({
            nom: 'Yaoyao',
            weights: { hp_: 1, enerRech_: 1, eleMas: 0.8 },
            goblet: makeArt('EQUIP_RING', 'OffSetB', { key: 'hp_', value: 46.6 }, [
                { key: 'critDMG_', value: 24.0 }
            ])
        });

        const unfiltered = findGlobalProfitableSwaps([charA, charB]);
        expect(unfiltered.length).toBe(1);
        expect(unfiltered[0].charA.delta).toBeLessThan(0);
        expect(unfiltered[0].charB.delta).toBeGreaterThan(0);

        const noLossSwaps = findGlobalProfitableSwaps([charA, charB], null, { noLoss: true });
        expect(noLossSwaps.length).toBe(0);

        const filteredHtml = renderGlobalSwapAdvisor([charA, charB], null, { noLoss: true, respectCrit: false, respectER: false });
        expect(filteredHtml).toContain(t('roadmap.swaps.noFilteredSwaps'));
        expect(filteredHtml).not.toContain(t('roadmap.swaps.noSwaps'));
    });

    it('filters swaps breaking ER threshold or CR overcap when respective filters are active', () => {
        const furina = buildChar({
            nom: 'Furina',
            weights: { critRate_: 1, critDMG_: 1, hp_: 1, enerRech_: 0.5 },
            er_req: 180,
            buffedStats: { cr: 94, cd: 190, er: 175 },
            goblet: makeArt('EQUIP_RING', 'OffSet1', { key: 'hp_', value: 46.6 }, [
                { key: 'enerRech_', value: 16.0 },
                { key: 'def_', value: 32.0 },
                { key: 'critDMG_', value: 7.0 }
            ])
        });
        const albedo = buildChar({
            nom: 'Albedo',
            weights: { critRate_: 1, critDMG_: 1, def_: 1 },
            er_req: 100,
            buffedStats: { cr: 80, cd: 160, er: 115 },
            goblet: makeArt('EQUIP_RING', 'OffSet2', { key: 'hp_', value: 46.6 }, [
                { key: 'critRate_', value: 12.0 },
                { key: 'critDMG_', value: 12.0 }
            ])
        });

        // Unfiltered finds the win-win swap (even after accounting for Furina's overcap penalty)
        const baseSwaps = findGlobalProfitableSwaps([furina, albedo]);
        expect(baseSwaps.length).toBe(1);

        // respectER blocks it because Furina drops from 175% to 159% (< 170% tolerance)
        expect(findGlobalProfitableSwaps([furina, albedo], null, { respectER: true }).length).toBe(0);

        // respectCrit blocks it because Furina goes from 94% CR to 106% CR (overcap)
        expect(findGlobalProfitableSwaps([furina, albedo], null, { respectCrit: true }).length).toBe(0);

        // Default render shows all 3 filter buttons inactive
        const defaultHtml = renderGlobalSwapAdvisor([furina, albedo]);
        expect(defaultHtml).toContain('data-action="toggle-swaps-no-loss"');
        expect(defaultHtml).toContain('data-action="toggle-swaps-respect-crit"');
        expect(defaultHtml).toContain('data-action="toggle-swaps-respect-er"');
        expect(defaultHtml).not.toContain('roadmap-filter-btn active');
    });
});

describe('CrossCheckAdvice — alignment with GlobalSwapAdvisor & CRIT/ER badges', () => {
    it('matches GlobalSwapAdvisor on Albedo/Furina/Escoffier (shows <10pt win-win on Furina, rejects set/heavy-loss Escoffier)', () => {
        const albedo = buildChar({
            nom: 'Albedo',
            weights: { critRate_: 1, critDMG_: 1, def_: 1 },
            bestSets: ['GoldenTroupe:4'],
            goblet: makeArt('EQUIP_RING', 'GoldenTroupe', { key: 'geo_dmg_', value: 46.6 }, [{ key: 'critRate_', value: 7.0 }])
        });
        albedo.artefacts[4] = makeArt('EQUIP_DRESS', 'GoldenTroupe', { key: 'critRate_', value: 31.1 }, [
            { key: 'hp_', value: 15.0 },
            { key: 'critDMG_', value: 7.0 }
        ]);
        albedo.setsCounter = { GoldenTroupe: 5 };
        albedo.evaluation = calculateCharacterScore(albedo, { ...albedo.charConfig, ...albedo.activeBuild });

        const furina = buildChar({
            nom: 'Furina',
            weights: { critRate_: 1, critDMG_: 1, hp_: 1 },
            bestSets: ['GoldenTroupe:4'],
            goblet: makeArt('EQUIP_RING', 'GoldenTroupe', { key: 'hp_', value: 46.6 }, [{ key: 'critRate_', value: 7.0 }])
        });
        furina.artefacts[4] = makeArt('EQUIP_DRESS', 'GoldenTroupe', { key: 'critRate_', value: 31.1 }, [
            { key: 'def_', value: 18.0 },
            { key: 'critDMG_', value: 18.0 }
        ]);
        furina.setsCounter = { GoldenTroupe: 5 };
        furina.evaluation = calculateCharacterScore(furina, { ...furina.charConfig, ...furina.activeBuild });

        // Escoffier has an even bigger crit circlet for Albedo, but would lose > 5 pts taking Albedo's HP% circlet
        const escoffier = buildChar({
            nom: 'Escoffier',
            weights: { critRate_: 1, critDMG_: 1, atk_: 1 },
            bestSets: ['GoldenTroupe:4'],
            goblet: makeArt('EQUIP_RING', 'GoldenTroupe', { key: 'cryo_dmg_', value: 46.6 }, [{ key: 'critRate_', value: 7.0 }])
        });
        escoffier.artefacts[4] = makeArt('EQUIP_DRESS', 'GoldenTroupe', { key: 'critRate_', value: 31.1 }, [
            { key: 'def_', value: 20.0 },
            { key: 'critDMG_', value: 28.0 },
            { key: 'atk_', value: 10.0 }
        ]);
        escoffier.setsCounter = { GoldenTroupe: 5 };
        escoffier.evaluation = calculateCharacterScore(escoffier, { ...escoffier.charConfig, ...escoffier.activeBuild });

        const roster = [albedo, furina, escoffier];

        // GlobalSwapAdvisor picks Albedo <-> Furina (and rejects Albedo <-> Escoffier because Escoffier loses heavily)
        const globalSwaps = findGlobalProfitableSwaps(roster);
        const circletSwaps = globalSwaps.filter(s => s.slotType === 'EQUIP_DRESS');
        expect(circletSwaps.some(s => s.charA.nom === 'Albedo' && s.charB.nom === 'Furina')).toBe(true);
        expect(circletSwaps.some(s => s.charA.nom === 'Albedo' && s.charB.nom === 'Escoffier')).toBe(false);

        // CrossCheck on Albedo picks Furina (NOT Escoffier!)
        const albedoChecks = getAllCrossCheckAdvice(0, roster);
        expect(albedoChecks[4]).not.toBeNull();
        expect(albedoChecks[4].otherCharName).toBe('Furina');
        expect(albedoChecks[4].deltaCurr).toBeGreaterThan(0);
        expect(albedoChecks[4].deltaOther).toBeGreaterThan(0);

        // CrossCheck on Furina ALSO surfaces Albedo even though Furina's gain is < 10 pts
        const furinaChecks = getAllCrossCheckAdvice(1, roster);
        expect(furinaChecks[4]).not.toBeNull();
        expect(furinaChecks[4].otherCharName).toBe('Albedo');
        expect(furinaChecks[4].deltaCurr).toBeLessThan(10);
        expect(furinaChecks[4].deltaCurr).toBeGreaterThan(0);
    });

    it('detects Flower swaps even when hp mainStat weight is 0', () => {
        const charA = buildChar({
            nom: 'CharA',
            weights: { critRate_: 1, critDMG_: 1, def_: 1, hp: 0 },
            goblet: makeArt('EQUIP_RING', 'GoldenTroupe', { key: 'geo_dmg_', value: 46.6 }, [])
        });
        charA.artefacts[0] = makeArt('EQUIP_BRACER', 'GoldenTroupe', { key: 'hp', value: 4780 }, [
            { key: 'hp_', value: 18.0 },
            { key: 'critRate_', value: 7.0 }
        ]);
        charA.evaluation = calculateCharacterScore(charA, { ...charA.charConfig, ...charA.activeBuild });

        const charB = buildChar({
            nom: 'CharB',
            weights: { critRate_: 1, critDMG_: 1, hp_: 1, hp: 0 },
            goblet: makeArt('EQUIP_RING', 'GoldenTroupe', { key: 'hydro_dmg_', value: 46.6 }, [])
        });
        charB.artefacts[0] = makeArt('EQUIP_BRACER', 'GoldenTroupe', { key: 'hp', value: 4780 }, [
            { key: 'def_', value: 20.0 },
            { key: 'critRate_', value: 7.0 }
        ]);
        charB.evaluation = calculateCharacterScore(charB, { ...charB.charConfig, ...charB.activeBuild });

        const checks = getAllCrossCheckAdvice(0, [charA, charB]);
        expect(checks[0]).not.toBeNull();
        expect(checks[0].slotType).toBe('EQUIP_BRACER');
        expect(checks[0].otherCharName).toBe('CharB');
    });

    it('renders dual character scores and CRIT/ER impact badges in CrossCheckAdvice HTML', () => {
        const furina = buildChar({
            nom: 'Furina',
            weights: { critRate_: 1, critDMG_: 1, hp_: 1, enerRech_: 0.5 },
            er_req: 180,
            buffedStats: { cr: 94, cd: 190, er: 175 },
            goblet: makeArt('EQUIP_RING', 'OffSet1', { key: 'hp_', value: 46.6 }, [
                { key: 'enerRech_', value: 16.0 },
                { key: 'def_', value: 32.0 },
                { key: 'critDMG_', value: 7.0 }
            ])
        });
        const albedo = buildChar({
            nom: 'Albedo',
            weights: { critRate_: 1, critDMG_: 1, def_: 1 },
            er_req: 100,
            buffedStats: { cr: 80, cd: 160, er: 115 },
            goblet: makeArt('EQUIP_RING', 'OffSet2', { key: 'hp_', value: 46.6 }, [
                { key: 'critRate_', value: 12.0 },
                { key: 'critDMG_', value: 12.0 }
            ])
        });

        const html = renderCrossCheckAdvice(0, [furina, albedo]);
        expect(html).toContain('Furina');
        expect(html).toContain('Albedo');
        expect(html).toContain('pts net');
        expect(html).toContain(t('analysis.s3.swap.badgeOvercap'));
        expect(html).toContain(t('analysis.s3.swap.badgeERLow'));
        expect(html).toContain('border-top:2px solid var(--status-danger)');

        // From Albedo's perspective, the badges explicitly mention Furina in parentheses
        const albedoHtml = renderCrossCheckAdvice(1, [furina, albedo]);
        expect(albedoHtml).toContain(`${t('analysis.s3.swap.badgeOvercap')} (Furina)`);
        expect(albedoHtml).toContain(`${t('analysis.s3.swap.badgeERLow')} (Furina)`);

        // Positive impact analyzers
        expect(analyzeCritImpact({ baseStats: null }, { cr: 106, cd: 200 }, { cr: 101, cd: 210 }, { weights: { critRate_: 1, critDMG_: 1 } })?.kind).toBe('crit-overcap-reduced');
        expect(analyzeERImpact({ activeBuild: { er_req: 180 } }, { er: 155 }, { er: 172 })?.kind).toBe('er-better');
    });
});
