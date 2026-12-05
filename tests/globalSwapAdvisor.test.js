import { describe, it, expect } from 'vitest';
import {
    findGlobalProfitableSwaps,
    renderGlobalSwapAdvisor,
    respectsCritConstraint,
    respectsERConstraint
} from '../src/components/roadmap/GlobalSwapAdvisor.js';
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
