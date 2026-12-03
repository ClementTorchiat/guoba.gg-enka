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
const DOMAIN_DROP_DIST_CACHE = new Map();
const MAX_DOMAIN_DROP_DIST_CACHE = 600;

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

const WEIGHTED_ROLL_SCALE = 10;

/**
 * Calcule la probabilité analytique exacte qu'un remodelage (Poussière d'illumination)
 * d'un artéfact 5★ +20 fasse gagner au moins `rollsNeeded` rolls pondérés (franchissement de palier).
 */
export function computeRerollTargetRollsProbability(artifact, weights, rollsNeeded = 0.1, guaranteedRolls = 2) {
    if (!artifact || !weights || (artifact.stars || 5) < 5 || (artifact.level || 0) < 20) return 0;
    const needed = Math.max(0.05, Number(rollsNeeded) || 0);
    const stars = artifact.stars || 5;
    let totalRollsCount = 0;
    let upgradeWeightedRolls = 0;
    const entries = [];

    (artifact.subStats || []).forEach(sub => {
        const details = getRollDetails(sub.key, sub.value, stars);
        const k = Math.max(1, details?.k || 1);
        totalRollsCount += k;

        const w = getSubstatWeight(sub.key, weights);
        const maxRoll = getMaxRollValue(sub.key, stars);
        const totalWeightedRolls = (w > 0 && maxRoll > 0) ? (sub.value / maxRoll) * w : 0;
        const baseShare = totalWeightedRolls / k;
        upgradeWeightedRolls += (totalWeightedRolls - baseShare);

        entries.push({
            key: sub.key,
            weight: w,
            ptsPerMaxRoll: getSubstatPointPerMaxRoll(sub.key, weights, stars)
        });
    });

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
        entries.push({ key: 'unknown', weight: 0, ptsPerMaxRoll: 0 });
    }

    if ((entries[0].weight || 0) <= 0 && (entries[1].weight || 0) <= 0) return 0;

    const totalUpgrades = Math.min(5, Math.max(4, totalRollsCount - 4));
    const parsedTier = parseInt(guaranteedRolls, 10);
    const tier = REROLL_GUARANTEED_TIERS.includes(parsedTier) ? parsedTier : 2;
    const effectiveGuaranteed = Math.min(tier, totalUpgrades);

    const wVec = entries.slice(0, 4).map(e => (e.weight || 0) * WEIGHTED_ROLL_SCALE);
    const dist = computeExactUpgradeOutcomeDistribution(wVec, totalUpgrades, effectiveGuaranteed);

    const targetScaled = (upgradeWeightedRolls + needed) * WEIGHTED_ROLL_SCALE - 0.05;
    let probCross = 0;
    for (const [bin, p] of dist.entries()) {
        if ((bin / SCORE_QUANT_SCALE) >= targetScaled) {
            probCross += p;
        }
    }

    return Math.max(0, Math.min(1, probCross));
}

/**
 * Calcule la probabilité analytique exacte qu'une pièce façonnée via Élixir Sanctifiant
 * dépasse `curPieceRolls + rollsNeeded` rolls pondérés (franchissement de palier).
 */
export function computeElixirTargetRollsProbability({
    mainStatKey,
    chosenSub1Key,
    chosenSub2Key,
    weights,
    curPieceRolls = 0,
    rollsNeeded = 0.1
}) {
    if (!weights) return 0;
    const needed = Math.max(0.05, Number(rollsNeeded) || 0);
    const w1 = getSubstatWeight(chosenSub1Key, weights);
    const w2 = getSubstatWeight(chosenSub2Key, weights);
    const targetPieceRolls = Math.max(0, Number(curPieceRolls) || 0) + needed;

    const remPool = Object.entries(SUBSTAT_SPAWN_WEIGHTS)
        .filter(([k]) => k !== mainStatKey && k !== chosenSub1Key && k !== chosenSub2Key);
    const remTotalW = remPool.reduce((s, [, w]) => s + w, 0);

    const pairBuckets = new Map();
    if (remPool.length >= 2 && remTotalW > 0) {
        for (let i = 0; i < remPool.length; i++) {
            const [kA, wSpawnA] = remPool[i];
            const buildWA = getSubstatWeight(kA, weights);
            const remAfterA = remTotalW - wSpawnA;
            for (let j = i + 1; j < remPool.length; j++) {
                const [kB, wSpawnB] = remPool[j];
                const buildWB = getSubstatWeight(kB, weights);
                const orderedProb =
                    (wSpawnA / remTotalW) * (wSpawnB / remAfterA) +
                    (wSpawnB / remTotalW) * (wSpawnA / (remTotalW - wSpawnB));

                const aBin = Math.round(buildWA * 100);
                const bBin = Math.round(buildWB * 100);
                const key = aBin >= bBin ? `${aBin}:${bBin}` : `${bBin}:${aBin}`;
                const existing = pairBuckets.get(key);
                if (existing) {
                    existing.prob += orderedProb;
                } else {
                    pairBuckets.set(key, {
                        wA: Math.max(buildWA, buildWB),
                        wB: Math.min(buildWA, buildWB),
                        prob: orderedProb
                    });
                }
            }
        }
    } else {
        pairBuckets.set('0:0', { wA: 0, wB: 0, prob: 1 });
    }

    const avgRollFactor = 0.85;
    const LINER_ODDS = [
        { totalUpgrades: 4, prob: 0.80 },
        { totalUpgrades: 5, prob: 0.20 }
    ];

    let totalProb = 0;
    for (const bucket of pairBuckets.values()) {
        const baseRolls = (w1 + w2 + bucket.wA + bucket.wB) * avgRollFactor;
        const neededUpgradeRolls = targetPieceRolls - baseRolls;

        for (const liner of LINER_ODDS) {
            const branchProb = bucket.prob * liner.prob;
            if (neededUpgradeRolls <= 0.005) {
                totalProb += branchProb;
                continue;
            }
            const dist = computeExactUpgradeOutcomeDistribution(
                [
                    w1 * WEIGHTED_ROLL_SCALE,
                    w2 * WEIGHTED_ROLL_SCALE,
                    bucket.wA * WEIGHTED_ROLL_SCALE,
                    bucket.wB * WEIGHTED_ROLL_SCALE
                ],
                liner.totalUpgrades,
                2
            );
            const targetScaled = neededUpgradeRolls * WEIGHTED_ROLL_SCALE - 0.05;
            let hitProb = 0;
            for (const [bin, p] of dist.entries()) {
                if ((bin / SCORE_QUANT_SCALE) >= targetScaled) {
                    hitProb += p;
                }
            }
            totalProb += branchProb * hitProb;
        }
    }

    return Math.max(0, Math.min(1, totalProb));
}

/**
 * Fonction de répartition de la loi normale centrée réduite Phi(z) (Abramowitz & Stegun 7.1.26).
 */
export function normalCDF(z) {
    const x = Number(z) || 0;
    const sign = x < 0 ? -1 : 1;
    const absX = Math.abs(x) / Math.SQRT2;
    const t = 1 / (1 + 0.3275911 * absX);
    const a1 = 0.254829592;
    const a2 = -0.284496736;
    const a3 = 1.421413741;
    const a4 = -1.453152027;
    const a5 = 1.061405429;
    const erf = 1 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-absX * absX);
    return 0.5 * (1 + sign * erf);
}

/**
 * Audit statistique rigoureux de la chance RNG sur l'ensemble des artéfacts 5★ +20 d'un compte :
 *  - Qualité moyenne des rolls vs loi uniforme théorique sur {0.7, 0.8, 0.9, 1.0} (mu=0.85, var=0.0125)
 *  - Précision des rolls d'améliorations (+4..+20) sur les substats pondérées vs loi binomiale exacte
 *  - Taux observé de 4-liners natifs (>= 9 rolls totaux)
 */
export function computeAccountRngAudit(characters) {
    if (!characters || characters.length === 0) {
        return {
            hasData: false,
            artifactCount: 0,
            totalRolls: 0,
            avgRollQualityPct: 85.0,
            qualityDeltaPct: 0,
            zQuality: 0,
            qualityPercentile: 50,
            usefulRollsDelta: 0,
            zUseful: 0,
            fourLinerPct: 0,
            zComposite: 0,
            percentile: 50
        };
    }

    let artifactCount = 0;
    let fourLinerCount = 0;
    let totalQualityRolls = 0;
    let sumRollQuality = 0;

    let observedUsefulUpgrades = 0;
    let expectedUsefulUpgrades = 0;
    let varianceUsefulUpgrades = 0;

    characters.forEach(perso => {
        const config = perso?.activeBuild ? { ...perso.charConfig, ...perso.activeBuild } : (perso?.charConfig || {});
        const weights = config?.weights || null;

        (perso?.artefacts || []).forEach(art => {
            if (!art || (art.stars || 5) < 5 || (art.level || 0) < 20) return;
            const subs = art.subStats || [];
            if (subs.length < 4) return;

            artifactCount++;
            let pieceTotalRolls = 0;
            let usefulSubCount = 0;
            let pieceUsefulUpgrades = 0;

            subs.forEach(sub => {
                const details = getRollDetails(sub.key, sub.value, 5);
                const k = Math.max(1, details?.k || 1);
                pieceTotalRolls += k;

                const maxRoll = getMaxRollValue(sub.key, 5);
                if (maxRoll > 0) {
                    const avgQ = Math.max(0.68, Math.min(1.02, sub.value / (k * maxRoll)));
                    sumRollQuality += avgQ * k;
                    totalQualityRolls += k;
                }

                if (weights) {
                    const w = getSubstatWeight(sub.key, weights);
                    if (w > 0) {
                        usefulSubCount++;
                        pieceUsefulUpgrades += Math.max(0, k - 1);
                    }
                }
            });

            if (pieceTotalRolls >= 9) {
                fourLinerCount++;
            }

            const totalUpgrades = Math.min(5, Math.max(4, pieceTotalRolls - 4));
            if (weights && usefulSubCount >= 1 && usefulSubCount <= 3) {
                const p = usefulSubCount / 4;
                observedUsefulUpgrades += Math.min(totalUpgrades, pieceUsefulUpgrades);
                expectedUsefulUpgrades += totalUpgrades * p;
                varianceUsefulUpgrades += totalUpgrades * p * (1 - p);
            }
        });
    });

    if (artifactCount === 0 || totalQualityRolls === 0) {
        return {
            hasData: false,
            artifactCount: 0,
            totalRolls: 0,
            avgRollQualityPct: 85.0,
            qualityDeltaPct: 0,
            zQuality: 0,
            qualityPercentile: 50,
            usefulRollsDelta: 0,
            zUseful: 0,
            fourLinerPct: 0,
            zComposite: 0,
            percentile: 50
        };
    }

    const avgQuality = sumRollQuality / totalQualityRolls;
    const avgRollQualityPct = parseFloat((avgQuality * 100).toFixed(1));
    const qualityDeltaPct = parseFloat((avgRollQualityPct - 85.0).toFixed(1));
    const zQuality = (avgQuality - 0.85) / Math.sqrt(0.0125 / totalQualityRolls);
    const qualityPercentile = Math.max(1, Math.min(99, Math.round(normalCDF(zQuality) * 100)));

    const usefulDelta = observedUsefulUpgrades - expectedUsefulUpgrades;
    const hasUsefulVariance = varianceUsefulUpgrades > 0.01;
    const zUseful = hasUsefulVariance ? (usefulDelta / Math.sqrt(varianceUsefulUpgrades)) : 0;

    // Combinaison orthogonale normée (écart-type exact = 1 sous H0)
    const zComposite = hasUsefulVariance
        ? ((0.4 * zQuality + 0.6 * zUseful) / Math.sqrt(0.4 * 0.4 + 0.6 * 0.6))
        : zQuality;

    const percentile = Math.max(1, Math.min(99, Math.round(normalCDF(zComposite) * 100)));

    return {
        hasData: true,
        artifactCount,
        totalRolls: totalQualityRolls,
        avgRollQualityPct,
        qualityDeltaPct,
        zQuality: parseFloat(zQuality.toFixed(2)),
        qualityPercentile,
        usefulRollsDelta: parseFloat(usefulDelta.toFixed(1)),
        zUseful: parseFloat(zUseful.toFixed(2)),
        fourLinerPct: parseFloat(((fourLinerCount / artifactCount) * 100).toFixed(1)),
        zComposite: parseFloat(zComposite.toFixed(2)),
        percentile
    };
}

/**
 * Construit (et mémoïse) la distribution exacte des weighted rolls d'un artéfact 5★ aléatoire
 * obtenu en donjon pour un (mainStatKey, weights) donné (tirage sans remise des 4 substats,
 * 80% 3-liner / 20% 4-liner, G = 0, 4 qualités de roll).
 * Retourne un tableau trié de { rolls, prob } cumulable rapidement pour n'importe quel seuil.
 */
function getRandomDropRollsDistribution(mainStatKey, weights) {
    const weightSig = Object.keys(weights || {})
        .filter(k => typeof weights[k] === 'number' && weights[k] > 0)
        .sort()
        .map(k => `${k}:${weights[k]}`)
        .join(',');
    const cacheKey = `${mainStatKey || ''}|${weightSig}`;
    const cached = DOMAIN_DROP_DIST_CACHE.get(cacheKey);
    if (cached) return cached;

    const pool = Object.entries(SUBSTAT_SPAWN_WEIGHTS)
        .filter(([k]) => k !== mainStatKey)
        .map(([k, spawnW]) => ({
            key: k,
            spawnW,
            buildW: getSubstatWeight(k, weights)
        }));

    const totalW = pool.reduce((s, item) => s + item.spawnW, 0);
    const n = pool.length;

    // Énumération exacte des 4 tirages sans remise, agrégée par tuple trié de poids de build
    const quadBuckets = new Map();
    if (n >= 4 && totalW > 0) {
        const w4 = [0, 0, 0, 0];
        for (let i = 0; i < n; i++) {
            const wi = pool[i].spawnW;
            const pi = wi / totalW;
            const rem1 = totalW - wi;
            for (let j = 0; j < n; j++) {
                if (j === i) continue;
                const wj = pool[j].spawnW;
                const pij = pi * (wj / rem1);
                const rem2 = rem1 - wj;
                for (let k = 0; k < n; k++) {
                    if (k === i || k === j) continue;
                    const wk = pool[k].spawnW;
                    const pijk = pij * (wk / rem2);
                    const rem3 = rem2 - wk;
                    for (let l = 0; l < n; l++) {
                        if (l === i || l === j || l === k) continue;
                        const p = pijk * (pool[l].spawnW / rem3);
                        w4[0] = pool[i].buildW;
                        w4[1] = pool[j].buildW;
                        w4[2] = pool[k].buildW;
                        w4[3] = pool[l].buildW;
                        // Tri décroissant de 4 éléments sans allocation inutile
                        w4.sort((a, b) => b - a);
                        const bKey = `${Math.round(w4[0] * 100)}:${Math.round(w4[1] * 100)}:${Math.round(w4[2] * 100)}:${Math.round(w4[3] * 100)}`;
                        const existing = quadBuckets.get(bKey);
                        if (existing) {
                            existing.prob += p;
                        } else {
                            quadBuckets.set(bKey, {
                                weights: [w4[0], w4[1], w4[2], w4[3]],
                                prob: p
                            });
                        }
                    }
                }
            }
        }
    }

    const avgRollFactor = 0.85;
    const LINER_ODDS = [
        { totalUpgrades: 4, prob: 0.80 },
        { totalUpgrades: 5, prob: 0.20 }
    ];

    const finalDistMap = new Map();
    for (const bucket of quadBuckets.values()) {
        const [w0, w1, w2, w3] = bucket.weights;
        const baseScaledBin = Math.round((w0 + w1 + w2 + w3) * avgRollFactor * WEIGHTED_ROLL_SCALE * SCORE_QUANT_SCALE);
        for (const liner of LINER_ODDS) {
            const branchProb = bucket.prob * liner.prob;
            const upgDist = computeExactUpgradeOutcomeDistribution(
                [w0 * WEIGHTED_ROLL_SCALE, w1 * WEIGHTED_ROLL_SCALE, w2 * WEIGHTED_ROLL_SCALE, w3 * WEIGHTED_ROLL_SCALE],
                liner.totalUpgrades,
                0
            );
            for (const [bin, p] of upgDist.entries()) {
                const totalBin = baseScaledBin + bin;
                finalDistMap.set(totalBin, (finalDistMap.get(totalBin) || 0) + branchProb * p);
            }
        }
    }

    const entries = [];
    for (const [bin, prob] of finalDistMap.entries()) {
        entries.push({ rolls: bin / (WEIGHTED_ROLL_SCALE * SCORE_QUANT_SCALE), prob });
    }
    entries.sort((a, b) => a.rolls - b.rolls);

    if (DOMAIN_DROP_DIST_CACHE.size >= MAX_DOMAIN_DROP_DIST_CACHE) {
        DOMAIN_DROP_DIST_CACHE.clear();
    }
    DOMAIN_DROP_DIST_CACHE.set(cacheKey, entries);
    return entries;
}

/**
 * Probabilité exacte qu'un drop 5★ aléatoire sur (slotType, acceptableMainStats)
 * dépasse strictement `curPieceRolls` rolls pondérés pour un build donné.
 */
export function computeRandomDropUpgradeProb(slotType, acceptableMainStats, weights, curPieceRolls = 0) {
    if (!weights || !acceptableMainStats || acceptableMainStats.length === 0) return 0;
    const slotRates = MAINSTAT_DROP_RATES[slotType];
    let totalProb = 0;

    acceptableMainStats.forEach(mainKey => {
        const pMain = slotRates ? ((slotRates[mainKey] || 0) / 100) : 1.0;
        if (pMain <= 0) return;
        const dist = getRandomDropRollsDistribution(mainKey, weights);
        let beatProb = 0;
        const threshold = curPieceRolls + 0.05;
        for (let i = dist.length - 1; i >= 0; i--) {
            if (dist[i].rolls > threshold) {
                beatProb += dist[i].prob;
            } else {
                break;
            }
        }
        totalProb += pMain * beatProb;
    });

    return Math.max(0, Math.min(1, totalProb));
}

/**
 * Calcule l'Horizon de Résine exact (loi géométrique) pour un donjon d'artéfacts,
 * en agrégeant les probabilités exactes d'amélioration de tous les personnages listés sur ses 2 sets.
 *
 * @param {Array<{setKey: string, chars: Array<{perso: object, need: object}>}>} setGroups
 * @returns {{ hasHorizon: boolean, probPerRun: number, medianResin: number, expectedResin: number, medianDays: number, statusKey: string }}
 */
export function computeDomainResinHorizon(setGroups) {
    if (!Array.isArray(setGroups) || setGroups.length === 0) {
        return { hasHorizon: false, probPerRun: 0, medianResin: 0, expectedResin: 0, medianDays: 0, statusKey: 'diminishing' };
    }

    const ALL_SLOTS = ['EQUIP_BRACER', 'EQUIP_NECKLACE', 'EQUIP_SHOES', 'EQUIP_RING', 'EQUIP_DRESS'];
    const FIXED_MAIN = { EQUIP_BRACER: 'hp', EQUIP_NECKLACE: 'atk' };

    let probPerArtifact5 = 0;

    // Chaque set du donjon représente 50% des drops 5★, chaque slot représente 20% du set (= 10% par couple set+slot)
    setGroups.slice(0, 2).forEach(group => {
        const chars = group?.chars || [];
        if (chars.length === 0) return;

        ALL_SLOTS.forEach(slotType => {
            let noOneUpgradesProb = 1;

            chars.forEach(entry => {
                const perso = entry?.perso;
                if (!perso) return;
                const config = perso.activeBuild ? { ...perso.charConfig, ...perso.activeBuild } : (perso.charConfig || {});
                if (!config || !config.weights) return;

                const need = entry.need;
                const curArt = (perso.artefacts || []).find(a => a.type === slotType);
                const isPieceOfSet = curArt && curArt.setKey === group.setKey;

                // Déterminer les stats principales acceptables sur ce slot
                let acceptableMains = [];
                if (FIXED_MAIN[slotType]) {
                    acceptableMains = [FIXED_MAIN[slotType]];
                } else {
                    const ideals = config.idealMainStats?.[slotType] || config.mainStats?.[slotType] || [];
                    if (ideals.length > 0) {
                        acceptableMains = ideals;
                    } else {
                        const slotRates = MAINSTAT_DROP_RATES[slotType] || {};
                        acceptableMains = Object.keys(slotRates).filter(k => getSubstatWeight(k, config.weights) >= 0.6);
                    }
                }
                if (acceptableMains.length === 0) return;

                // Si le perso a déjà une bonne pièce de ce set sur ce slot et que le slot n'est pas dans ses besoins, on compare quand même au seuil réel de sa pièce (toujours exact !)
                const hasBadMain = !FIXED_MAIN[slotType] && curArt && !acceptableMains.includes(curArt.mainStat?.key);
                let curRolls = 0;
                if (curArt && (curArt.stars || 5) >= 5 && !hasBadMain) {
                    // Si le perso n'a pas encore complété son set et que la pièce actuelle n'est pas du set, il accepte plus facilement une pièce du set
                    if (!isPieceOfSet && need?.status === 'incomplete') {
                        curRolls = 0;
                    } else {
                        let pts = 0;
                        (curArt.subStats || []).forEach(sub => {
                            const w = getSubstatWeight(sub.key, config.weights);
                            const maxRoll = getMaxRollValue(sub.key, 5);
                            if (w > 0 && maxRoll > 0) {
                                pts += (sub.value / maxRoll) * w;
                            }
                        });
                        curRolls = pts;
                    }
                }

                const pUpgradeSlot = computeRandomDropUpgradeProb(slotType, acceptableMains, config.weights, curRolls);
                noOneUpgradesProb *= (1 - pUpgradeSlot);
            });

            const pAnyCharUpgradesSlot = 1 - noOneUpgradesProb;
            probPerArtifact5 += 0.5 * 0.2 * pAnyCharUpgradesSlot;
        });
    });

    if (probPerArtifact5 <= 1e-9) {
        return { hasHorizon: false, probPerRun: 0, medianResin: 0, expectedResin: 0, medianDays: 0, statusKey: 'diminishing' };
    }

    // ~1.065 artéfacts 5★ par run de 20 résines en donjon Niv. 90
    const probPerRun = 1 - Math.pow(1 - Math.min(0.999999, probPerArtifact5), 1.065);
    const medianRuns = Math.log(0.5) / Math.log(1 - probPerRun);
    const expectedRuns = 1 / probPerRun;

    const medianResin = Math.max(20, Math.round((medianRuns * 20) / 20) * 20);
    const expectedResin = Math.max(20, Math.round((expectedRuns * 20) / 20) * 20);
    const medianDays = Math.max(1, Math.round(medianResin / 180));

    let statusKey = 'diminishing';
    if (medianResin <= 1200) {
        statusKey = 'high';
    } else if (medianResin <= 3600) {
        statusKey = 'moderate';
    }

    return {
        hasHorizon: true,
        probPerRun: parseFloat((probPerRun * 100).toFixed(2)),
        medianResin,
        expectedResin,
        medianDays,
        statusKey
    };
}
