import { describe, it, expect, beforeAll } from 'vitest';
import {
    getRollDetails,
    getRollCount,
    scoreArtifact,
    calculateMainStatBonus,
    getMaxTheoreticalScoreForPiece,
    calculateCharacterScore,
    calculateRollDistribution,
    calculateDeadRolls,
    calculateRNGQuality,
    getGradeFromPoints,
    getGlobalGrade
} from '../src/scripts/scoring.js';
import { loadRollTable } from '../src/scripts/rollTableLoader.js';

const SAMPLE_CONFIG = {
    bestSets: ['EmblemOfSeveredFate:4', 'GladiatorsFinale:2', 'ShimenawasReminiscence:2'],
    goodSets: ['NoblesseOblige:4', 'WanderersTroupe:2'],
    weights: {
        critRate_: 1,
        critDMG_: 1,
        atk_: 0.75,
        enerRech_: 0.65,
        eleMas: 0.3,
        pyro_dmg_: 1,
        hp: 0,
        def: 0
    },
    idealMainStats: {
        EQUIP_SHOES: ['atk_', 'enerRech_'],
        EQUIP_RING: ['pyro_dmg_'],
        EQUIP_DRESS: ['critRate_', 'critDMG_']
    }
};

function makeArt(type, setKey, mainStat, subStats, stars = 5) {
    return { type, setKey, stars, level: stars === 5 ? 20 : 16, mainStat, subStats };
}

function makeFullSet(setKeys, extraCrBuffed = 75) {
    const types = [
        ['EQUIP_BRACER', { key: 'hp', value: 4780 }],
        ['EQUIP_NECKLACE', { key: 'atk', value: 311 }],
        ['EQUIP_SHOES', { key: 'atk_', value: 46.6 }],
        ['EQUIP_RING', { key: 'pyro_dmg_', value: 46.6 }],
        ['EQUIP_DRESS', { key: 'critRate_', value: 31.1 }]
    ];
    return {
        name: 'TestChar',
        isSimulation: false,
        buffedStats: { cr: extraCrBuffed },
        artefacts: types.map(([type, mainStat], i) => makeArt(
            type,
            setKeys[i] || setKeys[0],
            mainStat,
            [
                { key: 'critRate_', value: type === 'EQUIP_DRESS' ? 0 : 10.5 },
                { key: 'critDMG_', value: 21.0 },
                { key: 'atk_', value: type === 'EQUIP_SHOES' ? 0 : 9.9 },
                { key: 'hp', value: 299 }
            ]
        ))
    };
}

describe('scoring — roll table & artifact scoring', () => {
    beforeAll(async () => {
        await loadRollTable();
    });

    it('identifies exact roll counts using Genshin roll table', () => {
        expect(getRollCount('critRate_', 3.9, 5)).toBe(1);
        expect(getRollCount('critRate_', 7.8, 5)).toBe(2);
        expect(getRollCount('critRate_', 15.6, 5)).toBe(4);
        expect(getRollDetails('eleMas', 23, 5).k).toBe(1);
        expect(getRollCount('critDMG_', 6.2, 4)).toBe(1);
    });

    it('computes artifact raw score and excludes forbidden main stats from max piece score', () => {
        const circlet = makeArt('EQUIP_DRESS', 'EmblemOfSeveredFate', { key: 'critRate_', value: 31.1 }, [
            { key: 'critDMG_', value: 28.0 },
            { key: 'atk_', value: 10.5 },
            { key: 'enerRech_', value: 11.0 },
            { key: 'hp', value: 299 }
        ]);
        const res = scoreArtifact(circlet, SAMPLE_CONFIG.weights);
        expect(res.score).toBeGreaterThan(40);

        const maxFlower = getMaxTheoreticalScoreForPiece('EQUIP_BRACER', 'hp', SAMPLE_CONFIG);
        const maxCirclet = getMaxTheoreticalScoreForPiece('EQUIP_DRESS', 'critRate_', SAMPLE_CONFIG);
        expect(maxFlower).toBeGreaterThan(0);
        // Circlet has critRate_ main stat + top remaining substats excl. critRate_
        expect(maxCirclet).toBeGreaterThan(maxFlower * 0.8);
    });

    it('calculates mainStat bonus using idealMainStats override and elemental fallback', () => {
        const idealSands = makeArt('EQUIP_SHOES', 'EmblemOfSeveredFate', { key: 'enerRech_', value: 51.8 }, []);
        const elemGoblet = makeArt('EQUIP_RING', 'EmblemOfSeveredFate', { key: 'hydro_dmg_', value: 46.6 }, []);
        const wrongMain = makeArt('EQUIP_DRESS', 'EmblemOfSeveredFate', { key: 'def_', value: 58.3 }, []);

        expect(calculateMainStatBonus(idealSands, SAMPLE_CONFIG.weights, SAMPLE_CONFIG.idealMainStats)).toBeCloseTo(62.2, 1);
        expect(calculateMainStatBonus(elemGoblet, { elemental_dmg_: 1 }, {})).toBeCloseTo(62.2, 1);
        expect(calculateMainStatBonus(wrongMain, SAMPLE_CONFIG.weights, SAMPLE_CONFIG.idealMainStats)).toBe(0);
    });
});

describe('scoring — character scoring, set multipliers, grades & overcap penalty', () => {
    it('applies exact set multipliers for 4p best, 4p good, 2p+2p, and rainbow builds', () => {
        const best4p = calculateCharacterScore(
            makeFullSet(['EmblemOfSeveredFate', 'EmblemOfSeveredFate', 'EmblemOfSeveredFate', 'EmblemOfSeveredFate', 'Other']),
            SAMPLE_CONFIG
        );
        const good4p = calculateCharacterScore(
            makeFullSet(['NoblesseOblige', 'NoblesseOblige', 'NoblesseOblige', 'NoblesseOblige', 'Other']),
            SAMPLE_CONFIG
        );
        const best2p2p = calculateCharacterScore(
            makeFullSet(['GladiatorsFinale', 'GladiatorsFinale', 'ShimenawasReminiscence', 'ShimenawasReminiscence', 'Other']),
            SAMPLE_CONFIG
        );
        const mixed2p2p = calculateCharacterScore(
            makeFullSet(['GladiatorsFinale', 'GladiatorsFinale', 'WanderersTroupe', 'WanderersTroupe', 'Other']),
            SAMPLE_CONFIG
        );
        const rainbow = calculateCharacterScore(
            makeFullSet(['A', 'B', 'C', 'D', 'E']),
            SAMPLE_CONFIG
        );

        expect(best4p.setMultiplier).toBe(1.0);
        expect(good4p.setMultiplier).toBe(0.85);
        expect(best2p2p.setMultiplier).toBe(1.0);
        expect(mixed2p2p.setMultiplier).toBe(0.85);
        expect(rainbow.setMultiplier).toBe(0.65);

        expect(best4p.score).toBeGreaterThan(good4p.score);
        expect(good4p.score).toBeGreaterThan(rainbow.score);
    });

    it('applies overcap Crit Rate penalty only when cr > 100 and isSimulation is false', () => {
        const at100 = calculateCharacterScore(
            makeFullSet(['EmblemOfSeveredFate', 'EmblemOfSeveredFate', 'EmblemOfSeveredFate', 'EmblemOfSeveredFate', 'Other'], 100),
            SAMPLE_CONFIG
        );
        const over120 = calculateCharacterScore(
            makeFullSet(['EmblemOfSeveredFate', 'EmblemOfSeveredFate', 'EmblemOfSeveredFate', 'EmblemOfSeveredFate', 'Other'], 120),
            SAMPLE_CONFIG
        );
        const simOver120 = calculateCharacterScore(
            {
                ...makeFullSet(['EmblemOfSeveredFate', 'EmblemOfSeveredFate', 'EmblemOfSeveredFate', 'EmblemOfSeveredFate', 'Other'], 120),
                isSimulation: true
            },
            SAMPLE_CONFIG
        );

        expect(at100.overcapPenalty).toBe(0);
        expect(over120.overcapPenalty).toBeGreaterThan(0);
        expect(over120.score).toBeLessThan(at100.score);
        expect(simOver120.overcapPenalty).toBe(0);
        expect(simOver120.score).toBe(at100.score);
    });

    it('zeroes out sub-4-star pieces cleanly', () => {
        const perso = makeFullSet(['EmblemOfSeveredFate'], 70);
        perso.artefacts[0] = makeArt('EQUIP_BRACER', 'Adventurer', { key: 'hp', value: 1893 }, [
            { key: 'critRate_', value: 3.1 }
        ], 3);

        calculateCharacterScore(perso, SAMPLE_CONFIG);
        expect(perso.artefacts[0].score).toBe(0);
        expect(perso.artefacts[0].rawScore).toBe(0);
        expect(perso.artefacts[0].grade.letter).toBe('—');
    });

    it('tracks roll distribution, dead rolls, RNG quality, and grade brackets', () => {
        const perso = makeFullSet(['EmblemOfSeveredFate'], 70);
        const dist = calculateRollDistribution(perso, SAMPLE_CONFIG);
        const dead = calculateDeadRolls(perso, SAMPLE_CONFIG);
        const rng = calculateRNGQuality(perso, SAMPLE_CONFIG);

        expect(dist.usefulCount).toBeGreaterThan(0);
        expect(dist.deadCount).toBe(dead.count);
        expect(rng).toBeGreaterThan(50);
        expect(rng).toBeLessThanOrEqual(100);

        expect(getGradeFromPoints(9.0, 9.0)).toBe('ARCHON');
        expect(getGradeFromPoints(0, 9.0)).toBe('F');
        expect(getGlobalGrade(45.0, 45.0).letter).toBe('ARCHON');
        expect(getGlobalGrade(0, 0).letter).toBe('Bro...');
    });

    it('weights calculateRNGQuality by number of rolls rather than substat lines', () => {
        const perso = {
            artefacts: [
                {
                    stars: 5,
                    mainStat: { key: 'hp', value: 4780 },
                    subStats: [
                        // 5 max rolls of Crit DMG (5 * 7.77 = 38.85 -> 100%)
                        { key: 'critDMG_', value: 38.85 },
                        // 1 min roll of Crit Rate (2.72 / 3.89 -> ~70%)
                        { key: 'critRate_', value: 2.72 }
                    ]
                }
            ]
        };
        const rng = calculateRNGQuality(perso, SAMPLE_CONFIG);
        // Roll-weighted average: (5 * 1.0 + 1 * 0.7) / 6 = 95.0% (vs unweighted line average 85.0%)
        expect(rng).toBeGreaterThan(93);
        expect(rng).toBeLessThanOrEqual(97);
    });
});
