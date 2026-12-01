// src/scripts/artifactProbability.js
// Moteur probabiliste exact pour le remodelage (Dust of Enlightenment) et la création (Sanctifying Elixir)
import { MAX_ROLLS, MAX_ROLLS_4 } from './data.js';
import { SCORING_NORMS, getRollDetails } from './scoring.js';

export const ROLL_QUALITY_FACTORS = [0.7, 0.8, 0.9, 1.0];
export const REROLL_GUARANTEED_TIERS = [2, 3, 4];

export const DUST_COSTS = {
    EQUIP_BRACER: 1,
    EQUIP_NECKLACE: 1,
    EQUIP_SHOES: 2,
    EQUIP_RING: 2,
    EQUIP_DRESS: 2
};

export const ELIXIR_COSTS = {
    EQUIP_BRACER: 1,
    EQUIP_NECKLACE: 1,
    EQUIP_SHOES: 2,
    EQUIP_DRESS: 3,
    EQUIP_RING: 4
};

// Poids officiels de tirage des substats dans Genshin Impact
export const SUBSTAT_SPAWN_WEIGHTS = {
    hp: 6,
    atk: 6,
    def: 6,
    hp_: 4,
    atk_: 4,
    def_: 4,
    enerRech_: 4,
    eleMas: 4,
    critRate_: 3,
    critDMG_: 3
};

const SCORE_QUANT_SCALE = 20; // Pas de quantification de 0.05 point

/**
 * Retourne le poids de build effectif pour une statistique (avec fallback élémentaire).
 */
export function getSubstatWeight(key, weights) {
    if (!key || !weights) return 0;
    let w = weights[key];
    if (w === undefined && key.includes('_dmg_')) {
        w = weights.elemental_dmg_;
    }
    return (typeof w === 'number' && w > 0) ? w : 0;
}

/**
 * Retourne la valeur d'un roll maximal (1.0x) pour une substat donnée.
 */
export function getMaxRollValue(key, rarity = 5) {
    const table = rarity === 4
        ? ((typeof window !== 'undefined' && window.MAX_ROLLS_4) ? window.MAX_ROLLS_4 : MAX_ROLLS_4)
        : ((typeof window !== 'undefined' && window.MAX_ROLLS) ? window.MAX_ROLLS : MAX_ROLLS);
    return (table && table[key]) || 0;
}

/**
 * Retourne la valeur en rawScore d'un roll maximal (1.0x) d'une substat selon la config du personnage.
 */
export function getSubstatPointPerMaxRoll(key, weights, rarity = 5) {
    const w = getSubstatWeight(key, weights);
    if (w <= 0) return 0;
    const maxRoll = getMaxRollValue(key, rarity);
    const norm = SCORING_NORMS[key] || 0;
    return maxRoll * norm * w;
}

function nChooseK(n, k) {
    if (k < 0 || k > n) return 0;
    if (k === 0 || k === n) return 1;
    let res = 1;
    const m = Math.min(k, n - k);
    for (let i = 1; i <= m; i++) {
        res = (res * (n - m + i)) / i;
    }
    return res;
}

export function binomialPMF(n, k, p = 0.5) {
    if (k < 0 || k > n) return 0;
    return nChooseK(n, k) * Math.pow(p, k) * Math.pow(1 - p, n - k);
}

/**
 * Calcule la distribution exacte des scores d'améliorations (upgrades +4..+20)
 * sous la règle Genshin du Transmutateur / Poussière d'illumination :
 *  - totalUpgrades = N (4 pour 3-liner, 5 pour 4-liner)
 *  - Au moins G améliorations combinées atterrissent sur les 2 substats verrouillées [0, 1].
 *  - Loi exacte du temps d'arrêt en jeu : K = max(G, Binomial(N, 0.5)),
 *    avec k0 ~ Binomial(K, 0.5) sur s0, k1 = K - k0 sur s1,
 *    et (N - K) rolls répartis uniformément entre s2 et s3.
 *  - Qualité de chaque roll répartie uniformément sur [0.7, 0.8, 0.9, 1.0].
 *
 * @param {number[]} ptsPerMaxRoll Tableau de 4 valeurs en points par maxRoll ([locked0, locked1, other0, other1])
 * @param {number} totalUpgrades N (4 ou 5)
 * @param {number} guaranteedRolls Palier G (2, 3 ou 4)
 * @returns {Map<number, number>} Map<scoreQuantifié, probabilité>
 */
export function computeExactUpgradeOutcomeDistribution(ptsPerMaxRoll, totalUpgrades = 4, guaranteedRolls = 2) {
    const N = Math.max(1, Math.min(5, Math.round(totalUpgrades)));
    const G = Math.max(0, Math.min(N, Math.round(guaranteedRolls)));
    const pts = [
        ptsPerMaxRoll[0] || 0,
        ptsPerMaxRoll[1] || 0,
        ptsPerMaxRoll[2] || 0,
        ptsPerMaxRoll[3] || 0
    ];

    // 1. Probabilité exacte pour chaque total K d'upgrades sur les 2 substats verrouillées
    const probByChosenCount = new Map();
    for (let x = 0; x <= N; x++) {
        const kFinal = Math.max(G, x);
        const p = binomialPMF(N, x, 0.5);
        probByChosenCount.set(kFinal, (probByChosenCount.get(kFinal) || 0) + p);
    }

    // Cache de convolution pour un (statPts, kRolls) donné : Map<intScore, prob>
    const statDistCache = new Map();
    const getStatSumDist = (statPts, count) => {
        if (count === 0 || statPts <= 0) {
            return new Map([[0, 1]]);
        }
        const cacheKey = `${Math.round(statPts * 1000)}:${count}`;
        if (statDistCache.has(cacheKey)) return statDistCache.get(cacheKey);

        let cur = new Map([[0, 1]]);
        for (let r = 0; r < count; r++) {
            const next = new Map();
            for (const [accBin, pAcc] of cur.entries()) {
                for (const factor of ROLL_QUALITY_FACTORS) {
                    const addBin = Math.round(statPts * factor * SCORE_QUANT_SCALE);
                    const nextBin = accBin + addBin;
                    next.set(nextBin, (next.get(nextBin) || 0) + pAcc * 0.25);
                }
            }
            cur = next;
        }
        statDistCache.set(cacheKey, cur);
        return cur;
    };

    const convolveMaps = (mapA, mapB) => {
        if (mapB.size === 1 && mapB.has(0)) return mapA;
        if (mapA.size === 1 && mapA.has(0)) return mapB;
        const out = new Map();
        for (const [binA, pA] of mapA.entries()) {
            for (const [binB, pB] of mapB.entries()) {
                const bin = binA + binB;
                out.set(bin, (out.get(bin) || 0) + pA * pB);
            }
        }
        return out;
    };

    const globalDist = new Map();

    // 2. Agrégation de toutes les configurations (k0, k1, k2, k3) possibles
    for (const [K, pK] of probByChosenCount.entries()) {
        const M = N - K;
        for (let k0 = 0; k0 <= K; k0++) {
            const k1 = K - k0;
            const p01 = binomialPMF(K, k0, 0.5);
            for (let k2 = 0; k2 <= M; k2++) {
                const k3 = M - k2;
                const p23 = binomialPMF(M, k2, 0.5);
                const tupleProb = pK * p01 * p23;

                let tupleDist = convolveMaps(getStatSumDist(pts[0], k0), getStatSumDist(pts[1], k1));
                tupleDist = convolveMaps(tupleDist, getStatSumDist(pts[2], k2));
                tupleDist = convolveMaps(tupleDist, getStatSumDist(pts[3], k3));

                for (const [bin, pScore] of tupleDist.entries()) {
                    globalDist.set(bin, (globalDist.get(bin) || 0) + tupleProb * pScore);
                }
            }
        }
    }

    return globalDist;
}

/**
 * Résume une distribution quantifiée par rapport à un score de référence actuel.
 */
export function summarizeUpgradeDistribution(dist, referenceScore = 0, epsilon = 0.08) {
    let expectedScore = 0;
    let probImprove = 0;
    let probWorse = 0;
    let probEqual = 0;

    for (const [bin, p] of dist.entries()) {
        const score = bin / SCORE_QUANT_SCALE;
        expectedScore += score * p;
        if (score > referenceScore + epsilon) {
            probImprove += p;
        } else if (score < referenceScore - epsilon) {
            probWorse += p;
        } else {
            probEqual += p;
        }
    }

    return {
        expectedUpgradeScore: expectedScore,
        expectedDelta: expectedScore - referenceScore,
        probImprove: Math.max(0, Math.min(1, probImprove)),
        probWorse: Math.max(0, Math.min(1, probWorse)),
        probEqual: Math.max(0, Math.min(1, probEqual))
    };
}

/**
 * Décompose un artéfact +20 en score de base (invariant au reroll) et score d'upgrades (rerollable).
 */
export function decomposeArtifactForReroll(artifact, weights) {
    const stars = artifact?.stars || 5;
    let totalRolls = 0;
    let baseSubScore = 0;
    let upgradeSubScore = 0;
    const entries = [];

    (artifact?.subStats || []).forEach(sub => {
        const details = getRollDetails(sub.key, sub.value, stars);
        const k = Math.max(1, details?.k || 1);
        totalRolls += k;

        const w = getSubstatWeight(sub.key, weights);
        const norm = SCORING_NORMS[sub.key] || 0;
        const totalStatPts = sub.value * norm * w;

        // Répartition moyenne du roll initial (+0) vs (k - 1) rolls d'amélioration
        const baseShare = totalStatPts / k;
        const upgradeShare = totalStatPts - baseShare;

        baseSubScore += baseShare;
        upgradeSubScore += upgradeShare;

        entries.push({
            key: sub.key,
            value: sub.value,
            rollsCount: k,
            weight: w,
            ptsPerMaxRoll: getSubstatPointPerMaxRoll(sub.key, weights, stars)
        });
    });

    // Tri décroissant par valeur réelle par roll (priorité au Crit en cas d'égalité stricte)
    entries.sort((a, b) => {
        if (Math.abs(b.ptsPerMaxRoll - a.ptsPerMaxRoll) > 0.01) {
            return b.ptsPerMaxRoll - a.ptsPerMaxRoll;
        }
        const critOrder = (k) => (k === 'critRate_' || k === 'critDMG_') ? 1 : 0;
        const critDiff = critOrder(b.key) - critOrder(a.key);
        if (critDiff !== 0) return critDiff;
        return b.weight - a.weight;
    });

    while (entries.length < 4) {
        entries.push({ key: 'unknown', value: 0, rollsCount: 1, weight: 0, ptsPerMaxRoll: 0 });
    }

    const totalUpgrades = Math.min(5, Math.max(4, totalRolls - 4));

    return {
        entries: entries.slice(0, 4),
        totalUpgrades,
        baseSubScore,
        upgradeSubScore,
        isFourLiner: totalUpgrades >= 5
    };
}
