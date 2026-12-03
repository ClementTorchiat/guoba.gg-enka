// src/scripts/artifactProbability.js
// Moteur probabiliste exact pour le remodelage (Dust of Enlightenment) et la création (Sanctifying Elixir)
import { MAX_ROLLS, MAX_ROLLS_4 } from './data.js';
import { SCORING_NORMS, getRollDetails, MAINSTAT_ROLL_VALUE } from './scoring.js';
import MAINSTAT_DROP_RATES from '../data/mainstat_drop_rates.json';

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
const UPGRADE_DIST_CACHE = new Map();
const MAX_UPGRADE_DIST_CACHE = 2000;
const ELIXIR_CRAFT_CACHE = new Map();
const MAX_ELIXIR_CRAFT_CACHE = 1500;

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

    // Clé canonique (les paires [0,1] et [2,3] sont symétriques dans la loi)
    const a0 = Math.max(pts[0], pts[1]);
    const a1 = Math.min(pts[0], pts[1]);
    const b0 = Math.max(pts[2], pts[3]);
    const b1 = Math.min(pts[2], pts[3]);
    const distCacheKey = `${Math.round(a0 * 1000)}:${Math.round(a1 * 1000)}:${Math.round(b0 * 1000)}:${Math.round(b1 * 1000)}:${N}:${G}`;
    const cachedDist = UPGRADE_DIST_CACHE.get(distCacheKey);
    if (cachedDist) return cachedDist;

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

    if (UPGRADE_DIST_CACHE.size >= MAX_UPGRADE_DIST_CACHE) {
        UPGRADE_DIST_CACHE.clear();
    }
    UPGRADE_DIST_CACHE.set(distCacheKey, globalDist);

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

/**
 * Calcule la probabilité exacte que deux substats données (sub1, sub2) apparaissent
 * toutes deux parmi les 4 substats d'un artéfact 5★ (tirage sans remise pondéré).
 */
export function probabilityBothSubstatsPresent(mainStatKey, sub1Key, sub2Key) {
    if (!sub1Key || !sub2Key || sub1Key === sub2Key) return 0;
    const pool = Object.entries(SUBSTAT_SPAWN_WEIGHTS).filter(([k]) => k !== mainStatKey);
    if (!pool.some(([k]) => k === sub1Key) || !pool.some(([k]) => k === sub2Key)) return 0;

    // Énumération récursive exacte sur 4 tirages sans remise (<= 28 paires complémentaires)
    // On calcule P(contient sub1 et sub2 en 4 tirages) par complément :
    // 1 - P(pas sub1) - P(pas sub2) + P(ni sub1 ni sub2)
    function probFourDrawsAvoiding(excludedSet) {
        const filtered = pool.filter(([k]) => !excludedSet.has(k));
        if (filtered.length < 4) return 0;
        const totalW = pool.reduce((s, [, w]) => s + w, 0);

        let prob = 0;
        const n = filtered.length;
        for (let i = 0; i < n; i++) {
            const wi = filtered[i][1];
            const pi = wi / totalW;
            const rem1 = totalW - wi;
            for (let j = 0; j < n; j++) {
                if (j === i) continue;
                const wj = filtered[j][1];
                const pj = wj / rem1;
                const rem2 = rem1 - wj;
                for (let k = 0; k < n; k++) {
                    if (k === i || k === j) continue;
                    const wk = filtered[k][1];
                    const pk = wk / rem2;
                    const rem3 = rem2 - wk;
                    let sumWl = 0;
                    for (let l = 0; l < n; l++) {
                        if (l === i || l === j || l === k) continue;
                        sumWl += filtered[l][1];
                    }
                    prob += pi * pj * pk * (sumWl / rem3);
                }
            }
        }
        return prob;
    }

    const pNo1 = probFourDrawsAvoiding(new Set([sub1Key]));
    const pNo2 = probFourDrawsAvoiding(new Set([sub2Key]));
    const pNeither = probFourDrawsAvoiding(new Set([sub1Key, sub2Key]));
    return Math.max(0, Math.min(1, 1 - pNo1 - pNo2 + pNeither));
}

/**
 * Calcule la distribution exacte des scores d'une pièce créée via Élixir Sanctifiant :
 *  - Stat principale + 2 substats choisies (100% garanties à +0)
 *  - 2 autres substats aléatoires pondérées selon SUBSTAT_SPAWN_WEIGHTS
 *  - Mix 80% 3-liner (4 upgrades) / 20% 4-liner (5 upgrades), G = 2 améliorations combinées garanties
 *  - Résine économisée issue de mainstat_drop_rates.json et SUBSTAT_SPAWN_WEIGHTS
 */
export function computeElixirCraftMetrics({
    slotType,
    mainStatKey,
    chosenSub1Key,
    chosenSub2Key,
    weights,
    curRawScore = 0
}) {
    const weightSig = weights
        ? Object.keys(weights)
            .filter(k => typeof weights[k] === 'number' && weights[k] > 0)
            .sort()
            .map(k => `${k}:${weights[k]}`)
            .join(',')
        : '';
    const elixirCacheKey = `${slotType || ''}|${mainStatKey || ''}|${chosenSub1Key || ''}|${chosenSub2Key || ''}|${Number(curRawScore || 0).toFixed(2)}|${weightSig}`;
    const cachedElixir = ELIXIR_CRAFT_CACHE.get(elixirCacheKey);
    if (cachedElixir) return cachedElixir;

    const cost = ELIXIR_COSTS[slotType] || 1;
    const pts1 = getSubstatPointPerMaxRoll(chosenSub1Key, weights, 5);
    const pts2 = getSubstatPointPerMaxRoll(chosenSub2Key, weights, 5);

    const mainW = getSubstatWeight(mainStatKey, weights);
    const baseMainScore = mainW > 0
        ? MAINSTAT_ROLL_VALUE * (SCORING_NORMS[mainStatKey] || 1) * mainW
        : 0;

    // Pool des autres substats possibles (hors mainStat & les 2 substats choisies)
    const remPool = Object.entries(SUBSTAT_SPAWN_WEIGHTS)
        .filter(([k]) => k !== mainStatKey && k !== chosenSub1Key && k !== chosenSub2Key);

    const remTotalW = remPool.reduce((s, [, w]) => s + w, 0);

    // Regroupement par valeur en points (toutes les substats mortes à 0 pt fusionnent)
    const pairBuckets = new Map();
    if (remPool.length >= 2 && remTotalW > 0) {
        for (let i = 0; i < remPool.length; i++) {
            const [kA, wA] = remPool[i];
            const ptsA = getSubstatPointPerMaxRoll(kA, weights, 5);
            const remAfterA = remTotalW - wA;
            for (let j = i + 1; j < remPool.length; j++) {
                const [kB, wB] = remPool[j];
                const ptsB = getSubstatPointPerMaxRoll(kB, weights, 5);
                const orderedProb =
                    (wA / remTotalW) * (wB / remAfterA) +
                    (wB / remTotalW) * (wA / (remTotalW - wB));

                const aBin = Math.round(ptsA * 100);
                const bBin = Math.round(ptsB * 100);
                const key = aBin >= bBin ? `${aBin}:${bBin}` : `${bBin}:${aBin}`;
                const existing = pairBuckets.get(key);
                if (existing) {
                    existing.prob += orderedProb;
                } else {
                    pairBuckets.set(key, {
                        ptsA: Math.max(ptsA, ptsB),
                        ptsB: Math.min(ptsA, ptsB),
                        prob: orderedProb
                    });
                }
            }
        }
    } else {
        pairBuckets.set('0:0', { ptsA: 0, ptsB: 0, prob: 1 });
    }

    const avgRollFactor = 0.85; // Moyenne exacte de [0.7, 0.8, 0.9, 1.0]
    const LINER_ODDS = [
        { totalUpgrades: 4, prob: 0.80 },
        { totalUpgrades: 5, prob: 0.20 }
    ];

    let expectedScoreRaw = 0;
    let upgradeChance = 0;

    for (const bucket of pairBuckets.values()) {
        const baseSubsRaw = (pts1 + pts2 + bucket.ptsA + bucket.ptsB) * avgRollFactor;
        const fixedRaw = baseMainScore + baseSubsRaw;
        const neededUpgradeRaw = curRawScore - fixedRaw;

        for (const liner of LINER_ODDS) {
            const branchProb = bucket.prob * liner.prob;
            const dist = computeExactUpgradeOutcomeDistribution(
                [pts1, pts2, bucket.ptsA, bucket.ptsB],
                liner.totalUpgrades,
                2
            );
            const summary = summarizeUpgradeDistribution(dist, neededUpgradeRaw);
            expectedScoreRaw += branchProb * (fixedRaw + summary.expectedUpgradeScore);
            upgradeChance += branchProb * summary.probImprove;
        }
    }

    // Probabilité naturelle de drop dans le bon donjon (1/2 bon set * 1/5 bon slot * P(main) * P(2 subs))
    const slotRates = MAINSTAT_DROP_RATES[slotType];
    const pMain = slotRates ? ((slotRates[mainStatKey] || 0) / 100) : 1.0;
    const pBothSubs = probabilityBothSubstatsPresent(mainStatKey, chosenSub1Key, chosenSub2Key);
    const pDropInRun = 0.1 * Math.max(0.005, pMain) * Math.max(0.01, pBothSubs);

    // ~18.78 résines par artéfact 5★ moyen en donjon (20 résine / ~1.065 drops)
    // Facteur ~0.35 pour refléter l'équivalent avec >=2 rolls utiles garantis
    const rawEquivalentResin = (18.78 / pDropInRun) / 0.35;
    const savedResin = Math.min(60000, Math.max(800, Math.round(rawEquivalentResin / 100) * 100));

    // Facteur de rareté dérivé directement des taux réels (1 = Fleur/Plume -> ~5.5 = Coupe Élem)
    const naturalRarityFactor = Math.max(1, Math.min(6.5, Math.pow(0.01 / Math.max(0.00015, pDropInRun), 0.38)));

    const deltaScoreRaw = expectedScoreRaw - curRawScore;
    const upgradeChancePct = Math.round(Math.max(0, Math.min(1, upgradeChance)) * 100);
    const rawRoi = cost > 0 ? (deltaScoreRaw / cost) : 0;
    const roiComposite = parseFloat((rawRoi * (0.5 + 0.5 * (upgradeChancePct / 100)) * naturalRarityFactor).toFixed(1));

    const result = {
        cost,
        expectedScoreRaw: parseFloat(expectedScoreRaw.toFixed(1)),
        deltaScoreRaw: parseFloat(deltaScoreRaw.toFixed(1)),
        upgradeChance: upgradeChancePct,
        savedResin,
        pMain,
        pBothSubs,
        naturalRarityFactor: parseFloat(naturalRarityFactor.toFixed(2)),
        rawRoi: parseFloat(rawRoi.toFixed(2)),
        roiComposite
    };

    if (ELIXIR_CRAFT_CACHE.size >= MAX_ELIXIR_CRAFT_CACHE) {
        ELIXIR_CRAFT_CACHE.clear();
    }
    ELIXIR_CRAFT_CACHE.set(elixirCacheKey, result);

    return result;
}
