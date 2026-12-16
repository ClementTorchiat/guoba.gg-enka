// src/components/roadmap/NextGradeAdvisor.js
import { t, LANG } from '../../scripts/i18n.js';
import { calculateMaxTheoreticalScore, calculateArtifactRollQuality, getGradeColor } from '../../scripts/scoring.js';
import { GRADE_RANKS, isBadMainStat, getSlotShortName } from './DomainPlanner.js';
import {
    DUST_COSTS,
    ELIXIR_COSTS,
    SUBSTAT_SPAWN_WEIGHTS,
    getSubstatWeight,
    getSubstatPointPerMaxRoll,
    computeRerollTargetRollsProbability,
    computeElixirTargetRollsProbability
} from '../../scripts/artifactProbability.js';
import { getDustSvg, renderRerollTierSelector, renderMathInfoTooltipIcon } from '../advice/RerollAdvice.js';
import { getFlaskSvg } from './ElixirCraftAdvisor.js';
import { getRerollGuaranteedTier } from '../../stores/appStore.js';
import SLOT_POSSIBLE_MAIN_STATS from '../../data/slot_possible_main_stats.json';

const GRADE_LABELS = [
    "F", "F+", "D", "D+", "C", "C+", "B", "B+", "A", "A+",
    "S", "S+", "SS", "SS+", "SSS", "SSS+", "WTF", "WTF+", "ARCHON"
];

const SLOT_ORDER = ['EQUIP_BRACER', 'EQUIP_NECKLACE', 'EQUIP_SHOES', 'EQUIP_RING', 'EQUIP_DRESS'];
const FIXED_MAIN = {
    EQUIP_BRACER: 'hp',
    EQUIP_NECKLACE: 'atk'
};
const VALID_ELIXIR_SUBSTATS = Object.keys(SUBSTAT_SPAWN_WEIGHTS).filter(k => k !== 'hp' && k !== 'atk' && k !== 'def');

function resolveIdealSlotCraftTarget(slotType, config) {
    const weights = config.weights || {};
    let mainStatKey = 'atk';
    if (FIXED_MAIN[slotType]) {
        mainStatKey = FIXED_MAIN[slotType];
    } else {
        const idealStats = (config.idealMainStats && config.idealMainStats[slotType]) || [];
        if (idealStats.length > 0) {
            mainStatKey = idealStats[0];
        } else {
            const possible = SLOT_POSSIBLE_MAIN_STATS[slotType] || [];
            const best = possible
                .map(k => ({ key: k, w: getSubstatWeight(k, weights) }))
                .sort((a, b) => b.w - a.w)[0];
            mainStatKey = best ? best.key : 'atk_';
        }
    }

    const availableSubs = VALID_ELIXIR_SUBSTATS
        .filter(k => k !== mainStatKey && getSubstatWeight(k, weights) > 0)
        .map(k => ({
            key: k,
            w: getSubstatWeight(k, weights),
            pts: getSubstatPointPerMaxRoll(k, weights, 5)
        }))
        .sort((a, b) => (b.w !== a.w ? b.w - a.w : b.pts - a.pts));

    if (availableSubs.length < 2) {
        const fallbackPool = ['critRate_', 'critDMG_', 'enerRech_', 'atk_', 'hp_'];
        fallbackPool.forEach(fb => {
            if (fb !== mainStatKey && !availableSubs.some(s => s.key === fb) && availableSubs.length < 2) {
                availableSubs.push({ key: fb, w: weights[fb] || 0.1, pts: 0.5 });
            }
        });
    }

    return {
        mainStatKey,
        chosenSub1Key: availableSubs[0]?.key || 'critRate_',
        chosenSub2Key: availableSubs[1]?.key || 'critDMG_'
    };
}

export function computeNextGradeLevers(perso, config, rollsNeeded, tier = getRerollGuaranteedTier()) {
    if (!perso || !config || !config.weights) return [];
    const weights = config.weights;
    const artefacts = perso.artefacts || [];

    // 1. Meilleur levier Reroll (Poussière d'illumination)
    let bestReroll = null;
    artefacts.forEach(art => {
        if ((art.stars || 5) < 5 || (art.level || 0) < 20) return;
        if (isBadMainStat(art, config)) return;

        const prob = computeRerollTargetRollsProbability(art, weights, rollsNeeded, tier);
        const probPct = Math.round(prob * 100);
        if (probPct < 1) return;

        const cost = DUST_COSTS[art.type] || 2;
        if (
            !bestReroll ||
            prob > bestReroll.rawProb + 0.0001 ||
            (Math.abs(prob - bestReroll.rawProb) <= 0.0001 && cost < bestReroll.cost)
        ) {
            bestReroll = {
                type: 'reroll',
                slotType: art.type,
                slotName: getSlotShortName(art.type),
                cost,
                probPct,
                rawProb: prob
            };
        }
    });

    // 2. Meilleur levier Élixir Sanctifiant (Transmutateur)
    let bestElixir = null;
    SLOT_ORDER.forEach(slotType => {
        const curArt = artefacts.find(a => a.type === slotType);
        const curPieceRolls = curArt ? calculateArtifactRollQuality(curArt, weights) : 0;
        const { mainStatKey, chosenSub1Key, chosenSub2Key } = resolveIdealSlotCraftTarget(slotType, config);

        const prob = computeElixirTargetRollsProbability({
            mainStatKey,
            chosenSub1Key,
            chosenSub2Key,
            weights,
            curPieceRolls,
            rollsNeeded
        });
        const probPct = Math.round(prob * 100);
        if (probPct < 1) return;

        const cost = ELIXIR_COSTS[slotType] || 1;
        if (
            !bestElixir ||
            prob > bestElixir.rawProb + 0.0001 ||
            (Math.abs(prob - bestElixir.rawProb) <= 0.0001 && cost < bestElixir.cost)
        ) {
            bestElixir = {
                type: 'elixir',
                slotType,
                slotName: getSlotShortName(slotType),
                cost,
                probPct,
                rawProb: prob
            };
        }
    });

    return [bestReroll, bestElixir]
        .filter(Boolean)
        .sort((a, b) => {
            if (b.probPct !== a.probPct) return b.probPct - a.probPct;
            return a.cost - b.cost;
        });
}

export function getNextGradeCandidates(characters, focusCharNom = null, tier = getRerollGuaranteedTier()) {
    if (!characters || characters.length === 0) return [];

    const candidates = [];
    const steps = GRADE_LABELS.length - 1;

    characters.forEach(perso => {
        if (!perso || !perso.artefacts || perso.artefacts.length < 5) return;
        if (!perso.evaluation || !perso.evaluation.grade) return;

        const config = perso.activeBuild ? { ...perso.charConfig, ...perso.activeBuild } : (perso.charConfig || {});
        if (!config || !config.weights) return;

        const curGrade = perso.evaluation.grade.letter;
        const curIdx = GRADE_LABELS.indexOf(curGrade);
        if (curIdx === -1 || curIdx >= steps) return; // Déjà ARCHON ou inconnu

        const pot = calculateMaxTheoreticalScore(perso, config);
        const maxRolls = (pot && pot.totalRolls > 0) ? pot.totalRolls : 45.0;
        const interval = maxRolls / steps;
        if (interval <= 0) return;

        const currentRolls = parseFloat(perso.evaluation.totalRolls) || 0;
        const curThreshold = Math.max(0, (curIdx * interval) - 0.05);
        const nextThreshold = ((curIdx + 1) * interval) - 0.05;
        const rollsNeeded = Math.max(0.1, parseFloat((nextThreshold - currentRolls).toFixed(1)));
        const progressPct = Math.max(3, Math.min(98, Math.round(((currentRolls - curThreshold) / interval) * 100)));

        const nextGrade = GRADE_LABELS[curIdx + 1];
        const nextGradeColor = getGradeColor(nextGrade);
        const curGradeColor = perso.evaluation.grade.color || getGradeColor(curGrade);

        const isFocus = Boolean(focusCharNom && perso.nom === focusCharNom);

        const buildName = perso.activeBuild?.name?.[LANG]
            || perso.activeBuild?.name?.['fr']
            || perso.activeBuild?.name?.['en']
            || (typeof perso.activeBuild?.name === 'string' ? perso.activeBuild.name : null);

        // Identifier le levier d'amélioration le plus direct
        const activeSets = Object.keys(perso.setsCounter || {}).filter(k => perso.setsCounter[k] >= 2);
        const sortedArts = [...perso.artefacts].sort((a, b) => {
            const badA = isBadMainStat(a, config) ? 1 : 0;
            const badB = isBadMainStat(b, config) ? 1 : 0;
            if (badA !== badB) return badB - badA;
            const rankA = GRADE_RANKS[a.grade?.letter] !== undefined ? GRADE_RANKS[a.grade.letter] : 99;
            const rankB = GRADE_RANKS[b.grade?.letter] !== undefined ? GRADE_RANKS[b.grade.letter] : 99;
            if (rankA !== rankB) return rankA - rankB;
            const scoreA = a.rawScore !== undefined ? a.rawScore : (a.score || 0);
            const scoreB = b.rawScore !== undefined ? b.rawScore : (b.score || 0);
            return scoreA - scoreB;
        });

        const weakest = sortedArts[0];
        let leverText = '';
        let leverColor = 'var(--status-warning)';
        let leverBg = 'var(--status-warning-bg)';
        let leverIcon = weakest?.icon || null;

        if ((perso.evaluation.overcapPenalty || 0) > 0) {
            leverText = t('roadmap.nextGrade.lever.overcap');
            leverColor = 'var(--status-danger)';
            leverBg = 'var(--status-danger-bg)';
            leverIcon = null;
        } else if (weakest) {
            const slotLabel = getSlotShortName(weakest.type);
            const artGrade = weakest.grade?.letter || '?';
            const isOffPiece = weakest.setKey && !activeSets.includes(weakest.setKey);

            if (isBadMainStat(weakest, config)) {
                leverText = t('roadmap.nextGrade.lever.badMain', slotLabel);
                leverColor = 'var(--status-danger)';
                leverBg = 'var(--status-danger-bg)';
            } else if (isOffPiece) {
                leverText = t('roadmap.nextGrade.lever.offPiece', slotLabel, artGrade);
                leverColor = 'var(--status-warning)';
                leverBg = 'var(--status-warning-bg)';
            } else if (weakest.type === 'EQUIP_BRACER' || weakest.type === 'EQUIP_NECKLACE') {
                leverText = t('roadmap.nextGrade.lever.easySlot', slotLabel, artGrade);
                leverColor = 'var(--status-success)';
                leverBg = 'var(--status-success-bg)';
            } else {
                leverText = t('roadmap.nextGrade.lever.piece', slotLabel, artGrade);
                leverColor = 'var(--status-warning)';
                leverBg = 'var(--status-warning-bg)';
            }
        }

        candidates.push({
            _perso: perso,
            _config: config,
            hasOvercap: (perso.evaluation.overcapPenalty || 0) > 0,
            persoNom: perso.nom,
            persoImage: perso.image ? perso.image.replace(/_Side_/g, '_').replace(/Side_/g, '') : '',
            buildName,
            curGrade,
            curGradeColor,
            nextGrade,
            nextGradeColor,
            currentRolls: parseFloat(currentRolls.toFixed(1)),
            maxRolls: parseFloat(maxRolls.toFixed(1)),
            rollsNeeded,
            progressPct,
            leverText,
            leverColor,
            leverBg,
            leverIcon,
            isFocus
        });
    });

    candidates.sort((a, b) => {
        if (focusCharNom) {
            const focusA = a.isFocus ? 1 : 0;
            const focusB = b.isFocus ? 1 : 0;
            if (focusA !== focusB) return focusB - focusA;
        }
        if (a.rollsNeeded !== b.rollsNeeded) return a.rollsNeeded - b.rollsNeeded;
        return b.progressPct - a.progressPct;
    });

    return candidates.slice(0, 6).map(({ _perso, _config, ...rest }) => ({
        ...rest,
        probLevers: computeNextGradeLevers(_perso, _config, rest.rollsNeeded, tier)
    }));
}

export function renderNextGradeAdvisorInner(
    characters,
    focusCharNom = null,
    scopeFilter = (typeof window !== 'undefined' ? (window.roadmapNextGradeScope || 'all') : 'all'),
    tier = getRerollGuaranteedTier()
) {
    let targetCharacters = characters || [];
    if (scopeFilter === 'showcase') {
        targetCharacters = targetCharacters.filter(c => !c.isArchived);
    } else if (scopeFilter === 'reserve') {
        targetCharacters = targetCharacters.filter(c => c.isArchived);
    }

    const candidates = getNextGradeCandidates(targetCharacters, focusCharNom, tier);

    const scopes = [
        { key: 'all', label: t('roadmap.scope.all') },
        { key: 'showcase', label: t('roadmap.scope.showcase') },
        { key: 'reserve', label: t('roadmap.scope.reserve') }
    ];

    return `
            <div style="display:flex; flex-direction:column; align-items:flex-start; gap:12px;">
                <div>
                    <div style="display:flex; align-items:center; gap:8px;">
                        <h3 style="font-size:24px; font-weight:normal; color:var(--text-primary); margin:0;">
                            ${t('roadmap.nextGrade.title')}
                        </h3>
                        ${renderMathInfoTooltipIcon('roadmap.nextGrade.mathTooltip')}
                    </div>
                    <p style="font-size:12px; color:var(--text-grey); margin:4px 0 0 0;">
                        ${t('roadmap.nextGrade.desc')}
                    </p>
                </div>

                <!-- Filtres : Portée + Palier garanti Poussière -->
                <div style="display:flex; align-items:center; gap:12px; flex-wrap:wrap;">
                    <div class="roadmap-segmented-group">
                        ${scopes.map(s => {
        const isSelected = String(scopeFilter) === String(s.key);
        return `
                            <button data-action="set-next-grade-scope"
                                    data-scope="${s.key}"
                                    type="button"
                                    class="roadmap-segmented-item ${isSelected ? 'active' : ''}">
                                <span>${s.label}</span>
                            </button>
                        `;
    }).join('')}
                    </div>

                    <div style="width:1px; height:20px; background:var(--border-color);"></div>

                    ${renderRerollTierSelector(tier, 'set-next-grade-reroll-tier')}
                </div>
            </div>

            ${candidates.length === 0 ? `
                <div style="padding:20px; background:var(--shadow-subtle); border-radius:8px; color:var(--text-grey); font-size:13px; text-align:center;">
                    ${t('roadmap.nextGrade.empty')}
                </div>
            ` : `
                <div class="roadmap-swaps-grid">
                    ${candidates.map(c => `
                        <div${c.isFocus ? ' class="roadmap-focus-active"' : ''} style="background:${c.isFocus ? 'var(--focus-bg)' : 'var(--bg-panel)'}; border:${c.isFocus ? '1px solid var(--focus-border)' : '1px solid rgba(255,255,255,0)'}; border-radius:10px; padding:14px; display:flex; flex-direction:column; justify-content:space-between; gap:12px; box-sizing:border-box; min-width:0; height:100%;">
                            <!-- Ligne 1 : Perso + Transition de Grade -->
                            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                                <div data-action="open-character-showcase"
                                     data-char-nom="${c.persoNom.replace(/"/g, '&quot;')}"
                                     role="button"
                                     tabindex="0"
                                     title="${t('roadmap.rankings.cardTooltip', c.persoNom).replace(/"/g, '&quot;')}"
                                     style="display:flex; align-items:center; gap:8px; min-width:0; flex:1; cursor:pointer;">
                                    <img src="${c.persoImage}" alt="${c.persoNom}" style="width:36px; height:36px; border-radius:6px; background:var(--shadow-subtle); flex-shrink:0; border:${c.isFocus ? '1px solid var(--focus-accent)' : 'none'}; object-fit:cover; pointer-events:none;" onerror="this.src='/assets/simulator/icons/icon_unknown.webp'">
                                    <div style="min-width:0; flex:1; pointer-events:none;">
                                        <div style="display:flex; align-items:center; gap:6px;">
                                            <span style="font-size:13px; font-weight:normal; color:${c.isFocus ? 'var(--focus-text)' : 'var(--text-primary)'}; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                                                ${c.persoNom}
                                            </span>
                                            ${c.isFocus ? `
                                                <span style="font-size:9px; font-weight:normal; padding:1px 6px; border-radius:4px; background:var(--focus-bg-pill); color:var(--focus-text); border:none; flex-shrink:0; white-space:nowrap;">
                                                    ${t('roadmap.elixir.focusPriority')}
                                                </span>
                                            ` : ''}
                                        </div>
                                        <div style="font-size:10px; color:var(--text-grey); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; min-height:13px;">
                                            ${c.buildName || '&nbsp;'}
                                        </div>
                                    </div>
                                </div>

                                <div style="display:flex; align-items:center; gap:5px; flex-shrink:0; background:var(--shadow-subtle); padding:4px 8px; border-radius:6px;">
                                    <span style="font-size:13px; color:${c.curGradeColor};">${c.curGrade}</span>
                                    <span style="font-size:10px; color:var(--text-grey);">➔</span>
                                    <span style="font-size:13px; color:${c.nextGradeColor};">${c.nextGrade}</span>
                                </div>
                            </div>

                            <!-- Ligne 2 : Barre de progression vers le palier suivant -->
                            <div style="display:flex; flex-direction:column; gap:6px; background:var(--shadow-subtle); padding:9px 10px; border-radius:8px;">
                                <div style="display:flex; justify-content:space-between; align-items:baseline; gap:8px; font-size:11px;">
                                    <span style="color:var(--text-grey);">${c.currentRolls} / ${c.maxRolls} rolls</span>
                                    <span style="color:var(--status-success); white-space:nowrap;">${t('roadmap.nextGrade.rollsNeeded', c.rollsNeeded)}</span>
                                </div>
                                <div style="width:100%; height:6px; background:var(--bg-track); border-radius:3px; overflow:hidden; position:relative;">
                                    <div style="position:absolute; top:0; left:0; bottom:0; width:${c.progressPct}%; background:linear-gradient(90deg, ${c.curGradeColor}, ${c.nextGradeColor}); border-radius:3px; transition:width 0.5s ease;"></div>
                                </div>
                            </div>

                            <!-- Ligne 3 : Comparateur Multi-Leviers probabiliste exact -->
                            <div style="display:flex; flex-direction:column; gap:5px; min-width:0;">
                                ${c.hasOvercap ? `
                                    <div style="display:flex; align-items:center; gap:6px; min-width:0; font-size:10px;">
                                        <span style="color:var(--status-danger); background:var(--status-danger-bg); padding:2px 7px; border-radius:4px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:100%;" title="${t('roadmap.nextGrade.lever.overcap')}">
                                            ${t('roadmap.nextGrade.lever.overcap')}
                                        </span>
                                    </div>
                                ` : ''}
                                ${c.probLevers && c.probLevers.length > 0 ? `
                                    <div style="display:flex; flex-direction:column; gap:4px;">
                                        <span style="color:var(--text-grey); font-size:10px;">${t('roadmap.nextGrade.leversTitle')}</span>
                                        ${c.probLevers.map((lv, idx) => {
                                            const isBest = idx === 0;
                                            const pctColor = lv.probPct >= 50
                                                ? 'var(--status-success)'
                                                : (lv.probPct >= 25 ? 'var(--status-warning)' : 'var(--text-grey)');
                                            const iconSvg = lv.type === 'reroll' ? getDustSvg(10) : getFlaskSvg(10);
                                            const label = lv.type === 'reroll'
                                                ? t('roadmap.nextGrade.leverReroll', lv.slotName)
                                                : t('roadmap.nextGrade.leverElixir', lv.slotName);
                                            const costLabel = lv.type === 'reroll'
                                                ? t('roadmap.reroll.costLabel', lv.cost)
                                                : t('roadmap.elixir.costLabel', lv.cost);
                                            return `
                                                <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; padding:4px 8px; border-radius:6px; background:${isBest ? 'var(--shadow-subtle)' : 'transparent'}; font-size:10.5px;">
                                                    <div style="display:flex; align-items:center; gap:6px; min-width:0; flex:1;">
                                                        <span title="${costLabel}" style="display:inline-flex; align-items:center; gap:2px; color:var(--text-grey); font-size:10px; flex-shrink:0;">
                                                            ${lv.cost}${iconSvg}
                                                        </span>
                                                        <span style="color:${isBest ? 'var(--text-primary)' : 'var(--text-grey)'}; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                                                            ${label}
                                                        </span>
                                                    </div>
                                                    <span style="color:${pctColor}; white-space:nowrap; flex-shrink:0;">
                                                        ${t('roadmap.nextGrade.crossProb', lv.probPct, c.nextGrade)}
                                                    </span>
                                                </div>
                                            `;
                                        }).join('')}
                                    </div>
                                ` : `
                                    <div style="display:flex; align-items:center; gap:6px; min-width:0; font-size:10.5px;">
                                        ${c.leverIcon ? `<img src="${c.leverIcon}" alt="" style="width:18px; height:18px; border-radius:4px; object-fit:contain; background:var(--shadow-subtle); flex-shrink:0;" onerror="this.style.display='none'">` : ''}
                                        <span style="color:${c.leverColor}; background:${c.leverBg}; padding:2px 7px; border-radius:4px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:100%;" title="${c.leverText}">
                                            ${c.leverText}
                                        </span>
                                    </div>
                                `}
                            </div>
                        </div>
                    `).join('')}
                </div>
            `}
    `;
}

export function renderNextGradeAdvisor(
    characters,
    focusCharNom = null,
    scopeFilter = (typeof window !== 'undefined' ? (window.roadmapNextGradeScope || 'all') : 'all'),
    tier = getRerollGuaranteedTier()
) {
    return `
        <div id="roadmap-next-grade-advisor" class="roadmap-card" style="display:flex; flex-direction:column; gap:16px;">
            ${renderNextGradeAdvisorInner(characters, focusCharNom, scopeFilter, tier)}
        </div>
    `;
}
