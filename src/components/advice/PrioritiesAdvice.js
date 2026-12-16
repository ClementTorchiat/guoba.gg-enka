// src/components/advice/PrioritiesAdvice.js
import { t, LANG } from '../../scripts/i18n.js';
import { ICON_MAP, ICON_BASE_PATH } from '../../scripts/icons.js';
import MAINSTAT_DROP_RATES from '../../data/mainstat_drop_rates.json';
import STRONGBOX_SETS from '../../data/strongbox_sets.json';
import ARTIFACT_DOMAINS from '../../data/artifact_domains.json';
import {
    calculateRerollMetrics,
    getDustSvg,
    renderMathInfoTooltipIcon
} from './RerollAdvice.js';
import { getArtifactTooltipAttrs, extractRelicSetId } from '../../scripts/enkaTooltips.js';
import { getMaxTheoreticalScoreForPiece } from '../../scripts/scoring.js';
import {
    SUBSTAT_SPAWN_WEIGHTS,
    getSubstatWeight,
    getMaxRollValue,
    getSubstatPointPerMaxRoll,
    computeRandomDropUpgradeProb,
    computeElixirCraftMetrics
} from '../../scripts/artifactProbability.js';
import {
    evaluateCharacterNeedForSet,
    getLocalizedSetName,
    getSavedTargetGrade
} from '../roadmap/DomainPlanner.js';
import {
    $characterList,
    $selectedCharacter,
    getRerollGuaranteedTier,
    getAdvicePrioritiesSort,
    setAdvicePrioritiesSort
} from '../../stores/appStore.js';

const ALL_SLOTS = ['EQUIP_BRACER', 'EQUIP_NECKLACE', 'EQUIP_SHOES', 'EQUIP_RING', 'EQUIP_DRESS'];
const VARIABLE_SLOTS = new Set(['EQUIP_SHOES', 'EQUIP_RING', 'EQUIP_DRESS']);
const FIXED_MAIN = {
    EQUIP_BRACER: 'hp',
    EQUIP_NECKLACE: 'atk'
};
const VALID_ELIXIR_SUBSTATS = Object.keys(SUBSTAT_SPAWN_WEIGHTS).filter(k => k !== 'hp' && k !== 'atk' && k !== 'def');
const SOLID_GRADES = new Set(['S', 'S+', 'SS', 'SS+', 'SSS', 'SSS+', 'WTF', 'WTF+', 'ARCHON']);

function escapeAttrSingle(str) {
    return String(str || '')
        .replace(/\\/g, '\\\\')
        .replace(/'/g, "\\'")
        .replace(/"/g, '&quot;')
        .replace(/\n/g, ' ');
}

function getElixirIconHtml(size = 11) {
    const imgSize = size + 3;
    return `<img src="https://static.wikia.nocookie.net/gensin-impact/images/8/82/Item_Sanctifying_Elixir.png/revision/latest?cb=20240828021725" style="width:${imgSize}px; height:${imgSize}px; display:inline-block; vertical-align:-2px; flex-shrink:0; object-fit:contain;" alt="Elixir">`;
}

function formatResinValue(resin, isCapped = false) {
    const prefix = isCapped ? '>' : '';
    if (resin >= 1000) {
        return `${prefix}${(resin / 1000).toFixed(1)}k`;
    }
    return `${prefix}${resin}`;
}

function getPieceWeightedRolls(art, weights) {
    if (!art || !weights) return 0;
    const stars = art.stars || 5;
    let pts = 0;
    (art.subStats || []).forEach(sub => {
        const w = getSubstatWeight(sub.key, weights);
        const maxRoll = getMaxRollValue(sub.key, stars);
        if (w > 0 && maxRoll > 0) {
            pts += (sub.value / maxRoll) * w;
        }
    });
    return pts;
}

function resolveIdealMainStats(slotType, config) {
    if (FIXED_MAIN[slotType]) return [FIXED_MAIN[slotType]];
    const configured = config?.idealMainStats?.[slotType] || config?.mainStats?.[slotType] || [];
    if (Array.isArray(configured) && configured.length > 0) {
        return configured;
    }
    if (config?.weights) {
        const slotRates = MAINSTAT_DROP_RATES[slotType] || {};
        const fallback = Object.keys(slotRates).filter(k => getSubstatWeight(k, config.weights) >= 0.6);
        if (fallback.length > 0) return fallback;
    }
    return [];
}

function pickBestTwoSubstats(mainStatKey, weights) {
    if (!weights) return [];
    return VALID_ELIXIR_SUBSTATS
        .filter(k => k !== mainStatKey && getSubstatWeight(k, weights) > 0)
        .map(k => ({
            key: k,
            pts: getSubstatPointPerMaxRoll(k, weights, 5),
            w: getSubstatWeight(k, weights)
        }))
        .sort((a, b) => {
            if (Math.abs(b.pts - a.pts) > 0.01) return b.pts - a.pts;
            const critOrder = (k) => (k === 'critRate_' || k === 'critDMG_') ? 1 : 0;
            const critDiff = critOrder(b.key) - critOrder(a.key);
            if (critDiff !== 0) return critDiff;
            return b.w - a.w;
        })
        .slice(0, 2)
        .map(e => e.key);
}

/**
 * Corrèle la source d'acquisition optimale d'un set avec le Planificateur de Domaines
 * et le Conseiller de Synthèse Mystique du bilan de compte.
 */
function resolveSetFarmingAction(setKey, allCharacters, targetGrade) {
    if (!setKey) {
        return {
            kind: 'farm',
            label: t('analysis.top3.action.farmDomain'),
            tooltip: t('analysis.top3.actionTooltip.farmGeneric'),
            color: 'var(--text-grey)',
            bg: 'var(--status-neutral-bg)'
        };
    }

    const cleanKey = setKey.split(':')[0];
    const isInStrongbox = STRONGBOX_SETS.includes(cleanKey);
    const associatedDomain = ARTIFACT_DOMAINS.find(d => Array.isArray(d.sets) && d.sets.includes(cleanKey)) || null;
    const domainName = associatedDomain
        ? (associatedDomain.name?.[LANG] || associatedDomain.name?.fr || associatedDomain.name?.en || '')
        : null;
    const setName = getLocalizedSetName(cleanKey, allCharacters);
    const otherSetKey = associatedDomain ? associatedDomain.sets.find(k => k !== cleanKey) : null;
    const otherSetName = otherSetKey ? getLocalizedSetName(otherSetKey, allCharacters) : '';

    let otherSetHasBeneficiaries = false;
    if (otherSetKey && Array.isArray(allCharacters) && allCharacters.length > 0) {
        otherSetHasBeneficiaries = allCharacters.some(
            p => evaluateCharacterNeedForSet(p, otherSetKey, false, targetGrade) !== null
        );
    }

    // 1. Set de boss (aucun donjon dédié) disponible en Synthèse Mystique
    if (!associatedDomain && isInStrongbox) {
        return {
            kind: 'strongbox',
            label: t('analysis.top3.action.strongbox'),
            tooltip: t('analysis.top3.actionTooltip.strongboxBoss', setName),
            color: 'var(--status-success)',
            bg: 'var(--status-success-bg)'
        };
    }

    // 2. Donjon piège (2e set inutile pour la vitrine) mais set craftable en Synthèse Mystique
    if (associatedDomain && !otherSetHasBeneficiaries && isInStrongbox) {
        return {
            kind: 'strongbox',
            label: t('analysis.top3.action.strongbox'),
            tooltip: t('analysis.top3.actionTooltip.strongboxDeadDomain', domainName, otherSetName, setName),
            color: 'var(--status-success)',
            bg: 'var(--status-success-bg)'
        };
    }

    // 3. Donjon doublement rentable (les 2 sets profitent à la vitrine)
    if (associatedDomain && otherSetHasBeneficiaries) {
        return {
            kind: 'domain_efficient',
            label: t('analysis.top3.action.domainEfficient'),
            tooltip: isInStrongbox
                ? t('analysis.top3.actionTooltip.domainEfficientWithBox', domainName, setName, otherSetName)
                : t('analysis.top3.actionTooltip.domainEfficientOnly', domainName, setName, otherSetName),
            color: 'var(--status-success)',
            bg: 'var(--status-success-bg)'
        };
    }

    // 4. Donjon uniquement (set non encore disponible en Synthèse Mystique)
    if (associatedDomain && !isInStrongbox) {
        return {
            kind: 'domain_only',
            label: t('analysis.top3.action.domainOnly'),
            tooltip: t('analysis.top3.actionTooltip.domainOnly', setName, domainName),
            color: 'var(--text-grey)',
            bg: 'var(--status-neutral-bg)'
        };
    }

    return {
        kind: 'farm',
        label: t('analysis.top3.action.farmDomain'),
        tooltip: t('analysis.top3.actionTooltip.farmGeneric'),
        color: 'var(--text-grey)',
        bg: 'var(--status-neutral-bg)'
    };
}

/**
 * Estime le coût médian en Résine (et en jours à 180 résines/j) pour obtenir une meilleure pièce.
 * - Lorsque `options.weights` est fourni, utilise le moteur probabiliste exact (`computeRandomDropUpgradeProb`)
 *   + loi géométrique (1.065 artéfacts 5★ par run de 20 résines).
 * - Sinon, conserve un repli heuristique corrigé pour compatibilité ascendante.
 */
export function getResinCostEstimate(pieceType, mainStatKey, currentScore, options = null) {
    if (options && options.weights) {
        const targetMains = (Array.isArray(options.targetMainStats) && options.targetMainStats.length > 0)
            ? options.targetMainStats
            : (FIXED_MAIN[pieceType] ? [FIXED_MAIN[pieceType]] : (mainStatKey && mainStatKey !== 'unknown' ? [mainStatKey] : []));

        const curRolls = (options.isWrongMainStat || options.isEmpty || options.isLowRarity)
            ? 0
            : Math.max(0, Number(options.curPieceRolls) || 0);

        const pUpgradeSlot = targetMains.length > 0
            ? computeRandomDropUpgradeProb(pieceType, targetMains, options.weights, curRolls)
            : 0;

        // En donjon : 1/5 bon slot, 1/2 bon set (ou 1.0 si hors-set)
        const pSet = options.isOffPiece ? 1.0 : 0.5;
        const pArtifact5 = pSet * 0.2 * pUpgradeSlot;

        const MAX_RESIN_CAP = 50000;
        if (pArtifact5 <= 1e-9) {
            return {
                resin: formatResinValue(MAX_RESIN_CAP, true),
                days: Math.ceil(MAX_RESIN_CAP / 180),
                rawResin: MAX_RESIN_CAP,
                probPerRunPct: 0,
                isExact: true,
                isCapped: true
            };
        }

        const probPerRun = 1 - Math.pow(1 - Math.min(0.999999, pArtifact5), 1.065);
        const medianRuns = Math.log(0.5) / Math.log(1 - probPerRun);
        const rawMedian = Math.max(20, Math.round((medianRuns * 20) / 20) * 20);
        const isCapped = rawMedian > MAX_RESIN_CAP;
        const totalResin = isCapped ? MAX_RESIN_CAP : rawMedian;
        const daysOfFarm = Math.max(1, Math.ceil(totalResin / 180));

        return {
            resin: formatResinValue(totalResin, isCapped),
            days: daysOfFarm,
            rawResin: totalResin,
            probPerRunPct: parseFloat((probPerRun * 100).toFixed(2)),
            isExact: true,
            isCapped
        };
    }

    // Fallback heuristique (compatibilité si appelé sans weights)
    const pSetAndPiece = (options?.isOffPiece ? 1.0 : 0.5) * 0.2;

    let pMainStat = 1.0;
    if (pieceType !== 'EQUIP_BRACER' && pieceType !== 'EQUIP_NECKLACE') {
        const rates = MAINSTAT_DROP_RATES[pieceType];
        if (rates && rates[mainStatKey]) {
            pMainStat = rates[mainStatKey] / 100;
        } else {
            pMainStat = 0.05;
        }
    }

    const expectedArtifacts = 1 / (pSetAndPiece * pMainStat);
    const baseResin = expectedArtifacts * 18.78;
    const safeScore = Math.max(10, Math.min(55, Number(currentScore) || 10));
    const difficultyMultiplier = Math.pow(safeScore / 20, 2.2);

    const totalResin = Math.min(50000, Math.round(baseResin * difficultyMultiplier));
    const daysOfFarm = Math.max(1, Math.ceil(totalResin / 180));

    return {
        resin: formatResinValue(totalResin, false),
        days: daysOfFarm,
        rawResin: totalResin,
        probPerRunPct: null,
        isExact: false,
        isCapped: false
    };
}

/**
 * Détermine la difficulté réelle d'amélioration d'une pièce à partir du coût médian en résine
 * (main stat + substats actuelles à battre), alignée sur les horizons du Planificateur de Domaines.
 */
export function getUpgradeDifficulty(estimate) {
    if (!estimate || estimate.isImmediate) {
        return { label: t('farm.easy'), color: 'var(--status-success)', bg: 'var(--status-success-bg)' };
    }
    const rawResin = Number(estimate.rawResin) || 0;
    if (rawResin <= 1200) {
        return { label: t('farm.easy'), color: 'var(--status-success)', bg: 'var(--status-success-bg)' };
    }
    if (rawResin <= 3600) {
        return { label: t('farm.medium'), color: 'var(--status-success)', bg: 'var(--status-success-bg)' };
    }
    if (rawResin <= 9000) {
        return { label: t('farm.hard'), color: 'var(--status-warning)', bg: 'var(--status-warning-bg)' };
    }
    if (rawResin <= 20000) {
        return { label: t('farm.veryHard'), color: 'var(--status-warning)', bg: 'var(--status-warning-bg)' };
    }
    return { label: t('farm.extreme'), color: 'var(--status-danger)', bg: 'var(--status-danger-bg)' };
}

/**
 * Calcule le Top 3 des artéfacts à améliorer par ordre de priorité.
 * Prend en compte :
 *  - les urgences structurelles (slot vide, mauvaise stat principale, 4★, < +20, 5/5 remplaçable)
 *  - le coût médian exact en résine (moteur probabiliste)
 *  - le meilleur levier d'action (Remodelage Poussière, Élixir Sanctifiant, Swap Hors-Set, Farm Donjon)
 */
export function getPriorities(persoObj, config = null, options = {}) {
    if (!persoObj || !persoObj.artefacts || persoObj.artefacts.length === 0) return [];

    const effectiveConfig = config || { ...(persoObj.charConfig || {}), ...(persoObj.activeBuild || {}) };
    const weights = effectiveConfig?.weights || null;
    const sortMode = options.sortMode || getAdvicePrioritiesSort() || 'roi';
    const rerollTier = options.rerollTier || getRerollGuaranteedTier() || 2;
    const targetGrade = options.targetGrade || getSavedTargetGrade();

    // Roster complet du compte pour corréler avec le Planificateur de Domaines & la Synthèse Mystique
    const rawRoster = Array.isArray(options.characters) && options.characters.length > 0
        ? options.characters
        : ($characterList.get() || []);
    const allCharacters = rawRoster.length > 0
        ? rawRoster.map(c => (persoObj.nom && c?.nom === persoObj.nom ? persoObj : c))
        : [persoObj];
    const primaryBestSetKey = Array.isArray(effectiveConfig?.bestSets) && effectiveConfig.bestSets.length > 0
        ? effectiveConfig.bestSets[0].split(':')[0]
        : null;

    const activeSets = Object.keys(persoObj.setsCounter || {}).filter(key => persoObj.setsCounter[key] >= 2);
    const full5SetKey = Object.keys(persoObj.setsCounter || {}).find(key => persoObj.setsCounter[key] === 5) || null;
    const avgScore = persoObj.artefacts.reduce((sum, art) => sum + (art.score || 0), 0) / Math.max(persoObj.artefacts.length, 1);

    // En 5/5 d'un même set, la pièce la plus faible (ou mauvaise main stat) peut être remplacée librement par une hors-set
    let replaceable5of5Type = null;
    if (full5SetKey) {
        const sorted5 = [...persoObj.artefacts].sort((a, b) => {
            const aIdeal = resolveIdealMainStats(a.type, effectiveConfig);
            const bIdeal = resolveIdealMainStats(b.type, effectiveConfig);
            const aBad = VARIABLE_SLOTS.has(a.type) && aIdeal.length > 0 && !aIdeal.includes(a.mainStat?.key);
            const bBad = VARIABLE_SLOTS.has(b.type) && bIdeal.length > 0 && !bIdeal.includes(b.mainStat?.key);
            if (aBad !== bBad) return aBad ? -1 : 1;
            const aScore = a.score !== undefined ? a.score : (a.rawScore || 0);
            const bScore = b.score !== undefined ? b.score : (b.rawScore || 0);
            if (aScore !== bScore) return aScore - bScore;
            return (a.rawScore || 0) - (b.rawScore || 0);
        });
        replaceable5of5Type = sorted5[0]?.type || null;
    }

    const candidates = ALL_SLOTS.map(slotType => {
        const art = persoObj.artefacts.find(a => a.type === slotType) || null;
        const typeName = t('artifact.' + slotType);
        const idealMainStats = resolveIdealMainStats(slotType, effectiveConfig);

        const isEmpty = !art;
        const mainKey = art?.mainStat?.key || (idealMainStats[0] || FIXED_MAIN[slotType] || 'unknown');
        const mainLabel = art?.mainStat?.label || (mainKey !== 'unknown' ? t('stat.' + mainKey) : '');
        const stars = art ? (art.stars || 5) : 0;
        const level = art ? (art.level ?? 20) : 0;

        const isWrongMainStat = !isEmpty && VARIABLE_SLOTS.has(slotType) && idealMainStats.length > 0 && !idealMainStats.includes(mainKey);
        const isLowRarity = !isEmpty && stars < 5;
        const isUnderleveled = !isEmpty && !isLowRarity && !isWrongMainStat && level < 20;
        const isOffPiece = !isEmpty && !activeSets.includes(art.setKey);
        const is5of5Replaceable = !isEmpty && replaceable5of5Type === slotType;

        const score = isEmpty ? 0 : (art.score || 0);
        const rawScore = isEmpty ? 0 : (art.rawScore !== undefined ? art.rawScore : score);
        const gradeLetter = isEmpty ? '—' : ((art.grade && art.grade.letter) || '?');
        const gradeColor = isEmpty ? 'var(--status-danger)' : ((art.grade && art.grade.color) || '#aaa');
        const curPieceRolls = (!isEmpty && weights) ? getPieceWeightedRolls(art, weights) : 0;

        const targetMainStats = (isEmpty || isWrongMainStat)
            ? (idealMainStats.length > 0 ? idealMainStats : [mainKey])
            : (idealMainStats.length > 0 && idealMainStats.includes(mainKey) ? idealMainStats : [mainKey]);

        const displayMainKeyForDrop = (isEmpty || isWrongMainStat)
            ? (idealMainStats[0] || mainKey)
            : mainKey;

        const targetMainLabels = idealMainStats.map(k => t('stat.' + k)).join(' / ');

        // Calcul exact du coût médian en résine
        const estimate = isUnderleveled
            ? { resin: '0', days: 0, rawResin: 0, probPerRunPct: 100, isExact: true, isCapped: false, isImmediate: true }
            : getResinCostEstimate(slotType, displayMainKeyForDrop, rawScore, {
                weights,
                curPieceRolls,
                targetMainStats,
                isOffPiece: isOffPiece || is5of5Replaceable,
                isWrongMainStat,
                isEmpty,
                isLowRarity
            });

        // Évaluation du Remodelage (Poussière d'illumination)
        let rerollMetrics = null;
        if (!isEmpty && !isWrongMainStat && !isLowRarity && !isUnderleveled && weights) {
            rerollMetrics = calculateRerollMetrics(art, effectiveConfig, rerollTier);
        }

        // Évaluation de l'Élixir Sanctifiant (pour les slots variables coûteux)
        let elixirMetrics = null;
        const targetElixirMain = displayMainKeyForDrop;
        if (
            VARIABLE_SLOTS.has(slotType) &&
            weights &&
            targetElixirMain &&
            targetElixirMain !== 'unknown' &&
            !isUnderleveled &&
            (isWrongMainStat || isEmpty || isLowRarity || estimate.rawResin >= 1800)
        ) {
            const topSubs = pickBestTwoSubstats(targetElixirMain, weights);
            if (topSubs.length === 2) {
                const effectiveCurRaw = (isEmpty || isWrongMainStat || isLowRarity) ? 0 : rawScore;
                const craft = computeElixirCraftMetrics({
                    slotType,
                    mainStatKey: targetElixirMain,
                    chosenSub1Key: topSubs[0],
                    chosenSub2Key: topSubs[1],
                    weights,
                    curRawScore: effectiveCurRaw
                });
                const maxPieceRaw = getMaxTheoreticalScoreForPiece(slotType, targetElixirMain, effectiveConfig) || 1;
                elixirMetrics = {
                    ...craft,
                    expectedDeltaScore100: parseFloat(((craft.deltaScoreRaw / maxPieceRaw) * 100).toFixed(1)),
                    chosenSub1Key: topSubs[0],
                    chosenSub2Key: topSubs[1]
                };
            }
        }

        // Détermination du meilleur levier d'action ("Comment l'améliorer")
        let action = null;
        const isGoodReroll = Boolean(
            rerollMetrics &&
            rerollMetrics.upgradeChance >= 55 &&
            rerollMetrics.regressionRisk <= 40 &&
            rerollMetrics.expectedDeltaRaw > 1.0 &&
            (VARIABLE_SLOTS.has(slotType) || estimate.rawResin >= 1200 || (rerollMetrics.isFourLiner && rerollMetrics.expectedDeltaScore100 >= 5))
        );
        const isGoodElixir = Boolean(
            elixirMetrics &&
            elixirMetrics.upgradeChance >= 50 &&
            elixirMetrics.deltaScoreRaw >= 2.0 &&
            elixirMetrics.savedResin >= 3000
        );

        if (isEmpty) {
            action = {
                kind: 'equip',
                label: t('analysis.top3.action.equip'),
                tooltip: t('analysis.top3.actionTooltip.equip'),
                color: 'var(--status-danger)',
                bg: 'var(--status-danger-bg)'
            };
        } else if (isUnderleveled) {
            action = {
                kind: 'level',
                label: t('analysis.top3.action.level', level),
                tooltip: t('analysis.top3.actionTooltip.level', level),
                color: 'var(--status-success)',
                bg: 'var(--status-success-bg)'
            };
        } else if (is5of5Replaceable) {
            action = {
                kind: 'swap_offpiece',
                label: t('analysis.top3.action.swap5of5'),
                tooltip: t('analysis.top3.actionTooltip.swap5of5'),
                color: 'var(--status-info)',
                bg: 'var(--status-info-bg)'
            };
        } else if (isOffPiece && (isWrongMainStat || isLowRarity || score < 68)) {
            action = {
                kind: 'swap_offpiece',
                label: t('analysis.top3.action.swapOffPiece'),
                tooltip: t('analysis.top3.actionTooltip.swapOffPiece'),
                color: 'var(--status-info)',
                bg: 'var(--status-info-bg)'
            };
        } else if (isGoodReroll) {
            action = {
                kind: 'reroll',
                label: t('analysis.top3.action.reroll', rerollMetrics.upgradeChance),
                tooltip: t(
                    'analysis.top3.actionTooltip.reroll',
                    rerollMetrics.upgradeChance,
                    rerollMetrics.expectedDeltaScore100,
                    rerollMetrics.dustCost,
                    rerollMetrics.guaranteedRolls
                ),
                iconHtml: getDustSvg(11),
                subMetric: t('analysis.top3.subMetric.delta', rerollMetrics.expectedDeltaScore100),
                color: 'var(--status-success)',
                bg: 'var(--status-success-bg)'
            };
        } else if (isGoodElixir) {
            action = {
                kind: 'elixir',
                label: t('analysis.top3.action.elixir', elixirMetrics.cost),
                tooltip: t(
                    'analysis.top3.actionTooltip.elixir',
                    elixirMetrics.upgradeChance,
                    elixirMetrics.expectedDeltaScore100,
                    formatResinValue(elixirMetrics.savedResin, false),
                    elixirMetrics.cost
                ),
                iconHtml: getElixirIconHtml(11),
                subMetric: t('analysis.top3.subMetric.chance', elixirMetrics.upgradeChance),
                color: 'var(--accent-gold, #f59e0b)',
                bg: 'var(--status-warning-bg)'
            };
        } else if (isOffPiece) {
            action = {
                kind: 'swap_offpiece',
                label: t('analysis.top3.action.swapOffPiece'),
                tooltip: t('analysis.top3.actionTooltip.swapOffPiece'),
                color: 'var(--status-info)',
                bg: 'var(--status-info-bg)'
            };
        } else {
            const targetSetKey = (!isEmpty && art?.setKey) ? art.setKey : primaryBestSetKey;
            action = resolveSetFarmingAction(targetSetKey, allCharacters, targetGrade);
        }

        // Détermination du diagnostic ("Pourquoi elle est prioritaire")
        let reason = null;
        const isSolidPiece = !isEmpty && !isWrongMainStat && !isLowRarity && !isUnderleveled && (score >= 78 || SOLID_GRADES.has(gradeLetter));

        if (isEmpty) {
            reason = {
                label: t('analysis.top3.reason.empty'),
                color: 'var(--status-danger)',
                bg: 'var(--status-danger-bg)'
            };
        } else if (isWrongMainStat) {
            reason = {
                label: t('analysis.top3.reason.wrongMain', targetMainLabels),
                color: 'var(--status-danger)',
                bg: 'var(--status-danger-bg)'
            };
        } else if (isLowRarity) {
            reason = {
                label: t('analysis.top3.reason.lowRarity', stars),
                color: 'var(--status-danger)',
                bg: 'var(--status-danger-bg)'
            };
        } else if (isUnderleveled) {
            reason = {
                label: t('analysis.top3.reason.underleveled', level),
                color: 'var(--status-warning)',
                bg: 'var(--status-warning-bg)'
            };
        } else if (is5of5Replaceable) {
            reason = {
                label: t('analysis.top3.reason.fiveOfFive'),
                color: 'var(--status-info)',
                bg: 'var(--status-info-bg)'
            };
        } else if (isOffPiece && score < avgScore && score < 70) {
            reason = {
                label: t('analysis.top3.reason.weakOffPiece'),
                color: 'var(--status-warning)',
                bg: 'var(--status-warning-bg)'
            };
        } else if (action.kind === 'reroll') {
            reason = {
                label: t('analysis.top3.reason.badRolls'),
                color: 'var(--status-info)',
                bg: 'var(--status-info-bg)'
            };
        } else if (!VARIABLE_SLOTS.has(slotType) && score < 68 && estimate.rawResin <= 1400) {
            reason = {
                label: t('analysis.top3.reason.quickWin'),
                color: 'var(--status-success)',
                bg: 'var(--status-success-bg)'
            };
        } else if (isSolidPiece) {
            reason = {
                label: t('analysis.top3.reason.endgame'),
                color: 'var(--status-neutral)',
                bg: 'var(--status-neutral-bg)'
            };
        } else {
            reason = {
                label: t('analysis.top3.reason.substats'),
                color: 'var(--status-warning)',
                bg: 'var(--status-warning-bg)'
            };
        }

        // Calcul du rang de priorité (tier structurel + ROI)
        let urgencyTier = 4;
        if (isEmpty) urgencyTier = 0;
        else if (isWrongMainStat) urgencyTier = 1;
        else if (isLowRarity) urgencyTier = 2;
        else if (isUnderleveled) urgencyTier = 3;
        else if (isSolidPiece) urgencyTier = 5;

        const deficit = Math.max(2, 100 - score);
        let effectiveEffort = Math.max(120, estimate.rawResin || 120);
        if (action.kind === 'swap_offpiece' && (is5of5Replaceable || (!isSolidPiece && score < 68))) {
            effectiveEffort = Math.min(effectiveEffort, 550);
        } else if (action.kind === 'reroll') {
            effectiveEffort = Math.min(effectiveEffort, 850);
        } else if (action.kind === 'elixir') {
            effectiveEffort = Math.min(effectiveEffort, 1600);
        }
        const roiScore = deficit / Math.pow(effectiveEffort, 0.55);

        return {
            piece: typeName,
            type: slotType,
            score,
            rawScore,
            grade: gradeLetter,
            color: isWrongMainStat ? 'var(--status-danger)' : gradeColor,
            gradeColor,
            mainKey,
            mainLabel,
            displayMainKeyForDrop,
            targetMainLabels,
            setName: art?.setName || '',
            icon: art?.icon || null,
            setId: art ? (art.setId || extractRelicSetId(art.icon)) : null,
            equippedSetCount: art ? (persoObj.setsCounter?.[art.setKey] || 0) : 0,
            stars: stars || 5,
            level,
            isEmpty,
            isOffPiece,
            isWrongMainStat,
            isLowRarity,
            isUnderleveled,
            is5of5Replaceable,
            isSolidPiece,
            estimate,
            reason,
            action,
            urgencyTier,
            roiScore
        };
    });

    candidates.sort((a, b) => {
        if (sortMode === 'score') {
            if (a.isEmpty !== b.isEmpty) return a.isEmpty ? -1 : 1;
            if (a.score !== b.score) return a.score - b.score;
            return a.rawScore - b.rawScore;
        }

        // Mode 'roi' (par défaut) : urgences structurelles d'abord, puis meilleur ROI (gain / effort)
        if (a.urgencyTier !== b.urgencyTier) {
            return a.urgencyTier - b.urgencyTier;
        }
        if (Math.abs(b.roiScore - a.roiScore) > 0.001) {
            return b.roiScore - a.roiScore;
        }
        if (a.score !== b.score) {
            return a.score - b.score;
        }
        return a.rawScore - b.rawScore;
    });

    return candidates.slice(0, 3);
}

function renderPrioritiesInnerHtml(persoObj, config, sortMode) {
    const priorities = getPriorities(persoObj, config, { sortMode });
    let contentHtml = '';

    const hasUrgentIssue = priorities.some(p => p.urgencyTier < 4);
    const allSolidEndgame = priorities.length > 0 && !hasUrgentIssue && priorities.every(p => p.isSolidPiece);

    if (!priorities || priorities.length === 0) {
        contentHtml = `<p style="color:var(--status-success); font-size: 13px;">${t('analysis.s3.noPriority')}</p>`;
    } else {
        const avgScore = persoObj.artefacts.reduce((sum, art) => sum + (art.score || 0), 0) / Math.max(persoObj.artefacts.length, 1);
        const maxScale = Math.max(...persoObj.artefacts.map(a => a.score || 0), 50);

        const endgameBanner = allSolidEndgame
            ? `
                <div style="display:flex; align-items:center; gap:8px; padding:8px 12px; margin-bottom:14px; border-radius:6px; background:var(--status-success-bg); color:var(--status-success); font-size:12px;">
                    <span style="flex-shrink:0;">✓</span>
                    <span>${t('analysis.top3.endgameBanner')}</span>
                </div>`
            : '';

        contentHtml = endgameBanner + priorities.map((prio, i) => {
            const isLast = i === priorities.length - 1;
            const estimate = prio.estimate;
            const difficulty = getUpgradeDifficulty(estimate);

            const rates = MAINSTAT_DROP_RATES[prio.type];
            const dropRate = rates && rates[prio.displayMainKeyForDrop] ? rates[prio.displayMainKeyForDrop] : null;
            const tooltipDifficulty = escapeAttrSingle(
                estimate.isImmediate
                    ? t('analysis.top3.tooltip.difficultyImmediate')
                    : (dropRate
                        ? t('analysis.top3.tooltip.difficultyWithDrop', estimate.resin, dropRate)
                        : t('analysis.top3.tooltip.difficultyFixed', estimate.resin))
            );
            const tooltipResin = escapeAttrSingle(
                estimate.isImmediate
                    ? t('analysis.top3.tooltip.resinImmediate')
                    : (estimate.isExact
                        ? t('analysis.top3.tooltip.resinExact', estimate.probPerRunPct ?? 0)
                        : t('analysis.top3.tooltip.resin'))
            );
            const tooltipAction = escapeAttrSingle(prio.action?.tooltip || '');

            const pct = Math.min(((prio.score || 0) / maxScale) * 100, 100);
            const avgPct = Math.min((avgScore / maxScale) * 100, 100);

            const artAttrs = (!prio.isEmpty && prio.setId)
                ? getArtifactTooltipAttrs(prio.setId, prio.type, prio.equippedSetCount, prio.stars)
                : '';

            const rankColor = prio.urgencyTier < 4
                ? 'var(--status-danger)'
                : (i === 0 ? 'var(--accent-gold, #f59e0b)' : 'var(--text-grey)');
            const rankBg = prio.urgencyTier < 4
                ? 'var(--status-danger-bg)'
                : (i === 0 ? 'var(--status-warning-bg)' : 'var(--shadow-subtle)');

            const thumbHtml = prio.icon
                ? `
                    <div class="${artAttrs ? 'enka-tooltip-trigger' : ''}" ${artAttrs} style="position:relative; width:54px; height:54px; flex-shrink:0;">
                        <img src="${prio.icon}" alt="${prio.piece}" crossorigin="anonymous" style="display:block; width:54px; height:54px; border-radius:8px; background:var(--shadow-subtle); object-fit:contain; border:none;">
                        <img src="${ICON_BASE_PATH}${ICON_MAP[prio.mainKey] || ICON_MAP['unknown']}" alt="" style="position:absolute; bottom:2px; right:2px; width:18px; height:18px; background:var(--bg-panel); border-radius:4px; padding:2px;">
                    </div>`
                : `
                    <div style="width:54px; height:54px; flex-shrink:0; border-radius:8px; background:var(--shadow-subtle); border:none; display:flex; align-items:center; justify-content:center;">
                        <img src="${ICON_BASE_PATH}icon_unknown.webp" alt="?" style="width:26px; height:26px; opacity:0.45;">
                    </div>`;

            const mainStatLineHtml = prio.isEmpty
                ? `
                    <div style="display:flex; align-items:center; gap:5px;">
                        <p style="font-size:11px; color:var(--text-grey); margin:0;">${t('analysis.top3.emptyTarget')} :</p>
                        <img src="${ICON_BASE_PATH}${ICON_MAP[prio.displayMainKeyForDrop] || ICON_MAP['unknown']}" style="width:13px; height:13px; flex-shrink:0;" alt="">
                        <p style="font-size:11px; color:var(--text-primary); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; margin:0;">${prio.targetMainLabels || prio.mainLabel}</p>
                    </div>`
                : prio.isWrongMainStat
                    ? `
                    <div style="display:flex; align-items:center; gap:5px; flex-wrap:wrap;">
                        <p style="font-size:11px; color:var(--text-grey); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; margin:0;">${prio.setName} • </p>
                        <span style="display:inline-flex; align-items:center; gap:3px; opacity:0.65; text-decoration:line-through;">
                            <img src="${ICON_BASE_PATH}${ICON_MAP[prio.mainKey] || ICON_MAP['unknown']}" style="width:12px; height:12px; flex-shrink:0;" alt="">
                            <span style="font-size:11px; color:var(--text-grey);">${prio.mainLabel}</span>
                        </span>
                        <span style="font-size:10px; color:var(--status-danger);">➔</span>
                        <span style="display:inline-flex; align-items:center; gap:3px;">
                            <img src="${ICON_BASE_PATH}${ICON_MAP[prio.displayMainKeyForDrop] || ICON_MAP['unknown']}" style="width:13px; height:13px; flex-shrink:0;" alt="">
                            <span style="font-size:11px; color:var(--status-danger);">${prio.targetMainLabels}</span>
                        </span>
                    </div>`
                    : `
                    <div style="display:flex; align-items:center; gap:5px;">
                        <p style="font-size:11px; color:var(--text-grey); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; margin:0;">${prio.setName} • </p>
                        <img src="${ICON_BASE_PATH}${ICON_MAP[prio.mainKey] || ICON_MAP['unknown']}" style="width:13px; height:13px; flex-shrink:0;" alt="${prio.mainKey}">
                        <p style="font-size:11px; color:var(--text-primary); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; margin:0;">${prio.mainLabel}</p>
                    </div>`;

            const resinTextHtml = estimate.isImmediate
                ? `<span style="color:var(--status-success);">${t('analysis.top3.resinImmediate')}</span>`
                : `<span style="color:var(--text-primary);">${t('analysis.s3.resinEst', estimate.resin, estimate.days)}</span>`;

            const rowBorderStyle = isLast
                ? 'margin-bottom:0; padding-bottom:0; border-bottom:none;'
                : 'margin-bottom:14px; padding-bottom:14px; border-bottom:1px dashed var(--divider-subtle);';

            return `
                <div class="advice-priority-row" style="display:flex; justify-content:space-between; align-items:center; ${rowBorderStyle} width:100%; gap:12px;">
                    
                    <div class="advice-priority-info" style="display:flex; align-items:center; gap:12px; flex:1; min-width:0;">
                        <span style="display:inline-flex; align-items:center; justify-content:center; width:24px; height:24px; border-radius:6px; font-size:11px; color:${rankColor}; background:${rankBg}; flex-shrink:0;">#${i + 1}</span>
                        ${thumbHtml}
                        <div style="display:flex; flex-direction:column; flex:1; min-width:0; gap:4px;">
                            <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                                <p style="font-size: 14px; color:var(--text-primary); margin:0;">${prio.piece}</p>
                                ${prio.isOffPiece ? `<span style="font-size:9px; color:var(--status-info); background:var(--status-info-bg); border:none; padding:1px 6px; border-radius:4px;">${t('ui.art.offPiece')}</span>` : ''}
                                ${prio.reason ? `<span style="font-size:9px; color:${prio.reason.color}; background:${prio.reason.bg}; border:none; padding:1px 6px; border-radius:4px; white-space:nowrap;">${prio.reason.label}</span>` : ''}
                            </div>
                            
                            ${mainStatLineHtml}
                            
                            <div style="display:flex; align-items:center; gap: 8px; flex-wrap:wrap;">
                                <span style="font-size:11px; color:${difficulty.color}; cursor:pointer;"
                                      onmouseenter="showGlobalTooltip(this, '${tooltipDifficulty}', 'rgba(255,255,255,0.4)')"
                                      onmouseleave="hideGlobalTooltip()">${difficulty.label}</span>
                                <span style="font-size:11px; color:var(--text-grey); opacity:0.5;">•</span>
                                
                                <p style="font-size:11px; color:var(--text-grey); cursor:pointer; margin:0;"
                                   onmouseenter="showGlobalTooltip(this, '${tooltipResin}', 'rgba(255,255,255,0.4)')"
                                   onmouseleave="hideGlobalTooltip()">
                                    ${resinTextHtml}
                                </p>

                                ${prio.action ? `
                                    <span style="display:inline-flex; align-items:center; gap:4px; font-size:10px; padding:2px 7px; border-radius:4px; background:${prio.action.bg}; color:${prio.action.color}; border:none; cursor:pointer; white-space:nowrap;"
                                          onmouseenter="showGlobalTooltip(this, '${tooltipAction}', 'rgba(255,255,255,0.4)')"
                                          onmouseleave="hideGlobalTooltip()">
                                        ${prio.action.iconHtml || ''}
                                        <span>${prio.action.label}</span>
                                    </span>
                                ` : ''}
                            </div>
                        </div>
                    </div>
                    
                    <div class="advice-priority-bar" style="flex:0 0 210px; margin: 0 12px; display:flex; flex-direction:column; gap:4px;">
                        <div style="display: flex; justify-content: space-between; font-size: 10px; color: var(--text-grey);">
                            <span>${t('analysis.top3.thisPiece')} : <strong style="color: ${prio.color};">${prio.isEmpty ? '—' : prio.score}</strong></span>
                            <span>${t('analysis.top3.globalAvg')} : <strong style="color: var(--text-always-white);">${avgScore.toFixed(1)}</strong></span>
                        </div>
                        <div style="width: 100%; height: 6px; background: var(--bg-track); border-radius: 3px; position: relative;">
                            <div style="position: absolute; left: 0; top: 0; bottom: 0; width: ${pct}%; background: ${prio.color}; opacity: 0.85; border-radius: 3px;"></div>
                            <div style="position: absolute; left: ${avgPct}%; top: -3px; bottom: -3px; width: 2px; background: var(--text-always-white); box-shadow: 0 0 4px rgba(0,0,0,0.8); z-index: 2;">
                                <div style="position: absolute; top: -4px; left: -3px; width: 0; height: 0; border-left: 4px solid transparent; border-right: 4px solid transparent; border-top: 4px solid var(--text-always-white);"></div>
                            </div>
                        </div>
                    </div>
                    
                    <div class="advice-priority-score" style="text-align:right; min-width:92px; flex-shrink:0; display:flex; flex-direction:column; justify-content:center; align-items:flex-end;">
                        <p style="color:${prio.color}; font-size:16px; line-height:1.2; margin:0; white-space:nowrap;">
                            ${prio.isEmpty ? '—' : `${prio.score} <span style="font-size:12px; opacity:0.8;">(${prio.grade})</span>`}
                        </p>
                    </div>
                    
                </div>
            `;
        }).join('');
    }

    return `
        <div class="advice-priorities-header" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:16px;">
            <div style="display:flex; align-items:center; gap:8px;">
                <p style="font-size:12px; color:var(--text-grey); text-transform:uppercase; margin:0;">${t('analysis.s3.top3')}</p>
                ${renderMathInfoTooltipIcon('analysis.top3.mathTooltip')}
            </div>
            <div class="roadmap-segmented-group">
                <button data-action="set-advice-priorities-sort"
                        data-sort="roi"
                        type="button"
                        class="roadmap-segmented-item ${sortMode === 'roi' ? 'active' : ''}"
                        title="${t('analysis.top3.sortRoiHint').replace(/"/g, '&quot;')}">
                    <span>${t('analysis.top3.sortRoi')}</span>
                </button>
                <button data-action="set-advice-priorities-sort"
                        data-sort="score"
                        type="button"
                        class="roadmap-segmented-item ${sortMode === 'score' ? 'active' : ''}"
                        title="${t('analysis.top3.sortScoreHint').replace(/"/g, '&quot;')}">
                    <span>${t('analysis.top3.sortScore')}</span>
                </button>
            </div>
        </div>
        ${contentHtml}
    `;
}

if (typeof window !== 'undefined' && !window._advicePrioritiesSortBound) {
    window._advicePrioritiesSortBound = true;
    document.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-action="set-advice-priorities-sort"]');
        if (!btn) return;
        e.preventDefault();
        e.stopPropagation();

        const nextSort = btn.getAttribute('data-sort') || 'roi';
        const currentSort = getAdvicePrioritiesSort();
        if (nextSort === currentSort) return;

        const savedSort = setAdvicePrioritiesSort(nextSort);
        const root = document.getElementById('advice-priorities-card');
        const perso = $selectedCharacter.get();
        if (root && perso) {
            const effectiveConfig = { ...(perso.charConfig || {}), ...(perso.activeBuild || {}) };
            root.innerHTML = renderPrioritiesInnerHtml(perso, effectiveConfig, savedSort);
        }
    });
}

export function renderPrioritiesAdvice(persoObj, config = null) {
    if (!persoObj || !persoObj.artefacts || persoObj.artefacts.length === 0) return '';
    const effectiveConfig = config || { ...(persoObj.charConfig || {}), ...(persoObj.activeBuild || {}) };
    const sortMode = getAdvicePrioritiesSort();

    return `
        <div id="advice-priorities-card" style="background:var(--bg-panel); padding:15px; border-radius:8px; grid-column: 1 / -1;">
            ${renderPrioritiesInnerHtml(persoObj, effectiveConfig, sortMode)}
        </div>`;
}
