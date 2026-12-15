// src/components/roadmap/ElixirCraftAdvisor.js
import { t, LANG } from '../../scripts/i18n.js';
import { getArtifactTooltipAttrs, extractRelicSetId } from '../../scripts/enkaTooltips.js';
import { getLocalizedSetName } from './DomainPlanner.js';
import { getMaxTheoreticalScoreForPiece } from '../../scripts/scoring.js';
import {
    ELIXIR_COSTS,
    SUBSTAT_SPAWN_WEIGHTS,
    getSubstatWeight,
    getSubstatPointPerMaxRoll,
    computeElixirCraftMetrics
} from '../../scripts/artifactProbability.js';
import { ICON_MAP, ICON_BASE_PATH } from '../../scripts/icons.js';
import SLOT_POSSIBLE_MAIN_STATS from '../../data/slot_possible_main_stats.json';
import { getRoadmapElixirSort } from '../../stores/appStore.js';
import { renderMathInfoTooltipIcon } from '../advice/RerollAdvice.js';

const SLOT_ORDER = ['EQUIP_BRACER', 'EQUIP_NECKLACE', 'EQUIP_SHOES', 'EQUIP_RING', 'EQUIP_DRESS'];

const PIECE_SLOT_NUM = {
    EQUIP_BRACER: '4',   // Fleur
    EQUIP_NECKLACE: '2', // Plume
    EQUIP_SHOES: '5',    // Sablier
    EQUIP_RING: '1',     // Coupe
    EQUIP_DRESS: '3'     // Casque
};

const FIXED_MAIN = {
    EQUIP_BRACER: 'hp',
    EQUIP_NECKLACE: 'atk'
};

const VALID_SUBSTATS = Object.keys(SUBSTAT_SPAWN_WEIGHTS).filter(k => k !== 'hp' && k !== 'atk' && k !== 'def');

export function getFlaskSvg(size = 12) {
    const imgSize = size + 4;
    return `<img src="https://static.wikia.nocookie.net/gensin-impact/images/8/82/Item_Sanctifying_Elixir.png/revision/latest?cb=20240828021725" style="width:${imgSize}px; height:${imgSize}px; display:inline-block; vertical-align:-3px; flex-shrink:0; object-fit:contain;" alt="Elixir">`;
}

// Détermination de l'icône exacte de la pièce selon son slot (Fleur, Plume, Sablier, Coupe, Casque)
export function getArtifactPieceIcon(setKey, slotType, characters = []) {
    if (!setKey) return null;
    const cleanKey = setKey.split(':')[0];
    const pieceNum = PIECE_SLOT_NUM[slotType] || '4';

    if (characters && Array.isArray(characters)) {
        for (const p of characters) {
            const exactMatch = (p.artefacts || []).find(a => a.setKey === cleanKey && a.type === slotType);
            if (exactMatch && exactMatch.icon) return exactMatch.icon;
        }
        for (const p of characters) {
            const anyMatch = (p.artefacts || []).find(a => a.setKey === cleanKey && a.icon);
            if (anyMatch && anyMatch.icon) {
                const base = anyMatch.icon.substring(0, anyMatch.icon.lastIndexOf('_'));
                return `${base}_${pieceNum}.png`;
            }
        }
    }

    if (typeof window !== 'undefined' && window.ITEM_ICON_MAP && window.ITEM_ICON_MAP[cleanKey]) {
        const url = window.ITEM_ICON_MAP[cleanKey];
        if (url.includes('_')) {
            const base = url.substring(0, url.lastIndexOf('_'));
            return `${base}_${pieceNum}.png`;
        }
        return url;
    }

    if (typeof window !== 'undefined' && window.iconToNameHash && window.HASH_TO_KEY) {
        const targetHash = Object.keys(window.HASH_TO_KEY).find(h => window.HASH_TO_KEY[h] === cleanKey);
        if (targetHash) {
            for (const [icon, hash] of Object.entries(window.iconToNameHash)) {
                if (String(hash) === String(targetHash)) {
                    const base = icon.substring(0, icon.lastIndexOf('_'));
                    return `https://enka.network/ui/${base}_${pieceNum}.png`;
                }
            }
        }
    }

    return null;
}

export function getElixirCraftRecommendations(
    characters,
    focusCharNom = null,
    budgetFilter = 'all',
    sortBy = getRoadmapElixirSort()
) {
    if (!characters || characters.length === 0) return [];

    const recommendations = [];

    characters.forEach(perso => {
        const config = perso.activeBuild ? { ...perso.charConfig, ...perso.activeBuild } : (perso.charConfig || {});
        if (!config || !config.weights) return;

        const isFocus = Boolean(focusCharNom && perso.nom === focusCharNom);
        const weights = config.weights || {};

        const buildName = perso.activeBuild?.name?.[LANG]
            || perso.activeBuild?.name?.['fr']
            || perso.activeBuild?.name?.['en']
            || (typeof perso.activeBuild?.name === 'string' ? perso.activeBuild.name : null);

        const setsCounter = perso.setsCounter || {};
        const bestSetKeys = (config.bestSets || []).map(s => s.split(':')[0]);
        let targetSetKey = bestSetKeys[0] || (perso.artefacts?.[0]?.setKey || 'GladiatorsFinale');
        if (bestSetKeys.length > 1) {
            let bestEquippedCount = 0;
            bestSetKeys.forEach(k => {
                const cnt = setsCounter[k] || 0;
                if (cnt >= 2 && cnt > bestEquippedCount) {
                    bestEquippedCount = cnt;
                    targetSetKey = k;
                }
            });
        }

        const setName = getLocalizedSetName(targetSetKey, characters);

        SLOT_ORDER.forEach(slotType => {
            const cost = ELIXIR_COSTS[slotType] || 1;
            if (budgetFilter !== 'all' && String(cost) !== String(budgetFilter)) {
                return;
            }

            const pieceIcon = getArtifactPieceIcon(targetSetKey, slotType, characters);
            const curArt = (perso.artefacts || []).find(a => a.type === slotType);
            const curScoreRaw = curArt ? (curArt.rawScore !== undefined ? curArt.rawScore : (curArt.score || 0)) : 0;
            const curScore100 = curArt ? (curArt.score || 0) : 0;
            const curGrade = curArt?.grade?.letter || '?';
            const curGradeColor = curArt?.grade?.color || '#888';

            // 1. Stat principale cible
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

            // 2. Top 2 substats garanties (tri par valeur réelle par roll puis poids)
            const availableSubs = VALID_SUBSTATS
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

            const chosenSub1 = availableSubs[0] || { key: 'critRate_', w: 1 };
            const chosenSub2 = availableSubs[1] || { key: 'critDMG_', w: 1 };

            // 3. Moteur probabiliste exact (80% 3-liner / 20% 4-liner, G = 2, mainstat_drop_rates.json)
            const craftMetrics = computeElixirCraftMetrics({
                slotType,
                mainStatKey,
                chosenSub1Key: chosenSub1.key,
                chosenSub2Key: chosenSub2.key,
                weights,
                curRawScore: curScoreRaw
            });

            // Vérifier si crafter ce slot On-Set libère un 5p (permettant de basculer une autre pièce faible en Hors-Set)
            const otherArts = (perso.artefacts || []).filter(a => a.type !== slotType);
            const otherOnSetArts = otherArts.filter(a => a.setKey === targetSetKey);
            let unlocks5pInfo = null;
            if ((!curArt || curArt.setKey !== targetSetKey) && otherOnSetArts.length >= 4) {
                const weakestOther = [...otherOnSetArts].sort((a, b) => (a.score || 0) - (b.score || 0))[0];
                if (weakestOther) {
                    unlocks5pInfo = {
                        slotType: weakestOther.type,
                        slotName: t('artifact.' + weakestOther.type),
                        grade: weakestOther.grade?.letter || '?'
                    };
                }
            }

            if (craftMetrics.deltaScoreRaw < 1.0 || craftMetrics.upgradeChance < 15) {
                return;
            }

            const maxScore = getMaxTheoreticalScoreForPiece(slotType, mainStatKey, config) || 1;
            const expectedScore100 = parseFloat(((craftMetrics.expectedScoreRaw / maxScore) * 100).toFixed(1));
            const deltaScore100 = parseFloat((expectedScore100 - curScore100).toFixed(1));

            let verdict = 'moderate';
            let verdictColor = 'var(--status-warning)';
            let verdictBg = 'var(--status-warning-bg)';
            if (craftMetrics.roiComposite >= 18 || (craftMetrics.deltaScoreRaw >= 16 && cost <= 2 && craftMetrics.upgradeChance >= 75)) {
                verdict = 'exceptional';
                verdictColor = 'var(--status-success)';
                verdictBg = 'var(--status-success-bg)';
            } else if (craftMetrics.roiComposite >= 10 || (craftMetrics.deltaScoreRaw >= 10 && craftMetrics.upgradeChance >= 65)) {
                verdict = 'high';
                verdictColor = 'var(--status-success)';
                verdictBg = 'var(--status-success-bg)';
            } else if (craftMetrics.upgradeChance >= 80 && craftMetrics.deltaScoreRaw >= 5) {
                verdict = 'safe';
                verdictColor = 'var(--status-success)';
                verdictBg = 'var(--status-success-bg)';
            }

            recommendations.push({
                persoNom: perso.nom,
                persoImage: perso.image ? perso.image.replace(/_Side_/g, '_').replace(/Side_/g, '') : '',
                buildName,
                slotType,
                slotName: t('artifact.' + slotType),
                targetSetKey,
                equippedSetCount: perso.setsCounter?.[targetSetKey] || 0,
                setName,
                pieceIcon,
                mainStatKey,
                mainStatLabel: t('stat.' + mainStatKey),
                chosenSub1: { key: chosenSub1.key, label: t('stat.' + chosenSub1.key) },
                chosenSub2: { key: chosenSub2.key, label: t('stat.' + chosenSub2.key) },
                cost,
                curScore: curScore100,
                curGrade,
                curGradeColor,
                expectedScore: expectedScore100,
                deltaScore: deltaScore100,
                upgradeChance: craftMetrics.upgradeChance,
                rawRoi: craftMetrics.rawRoi,
                roiComposite: craftMetrics.roiComposite,
                savedResin: craftMetrics.savedResin,
                unlocks5pInfo,
                verdict,
                verdictColor,
                verdictBg,
                isFocus
            });
        });
    });

    recommendations.sort((a, b) => {
        if (focusCharNom) {
            const focusA = a.isFocus ? 1 : 0;
            const focusB = b.isFocus ? 1 : 0;
            if (focusA !== focusB) return focusB - focusA;
        }
        if (sortBy === 'gain') {
            if (b.deltaScore !== a.deltaScore) {
                return b.deltaScore - a.deltaScore;
            }
            return b.roiComposite - a.roiComposite;
        }
        if (sortBy === 'safety') {
            if (b.upgradeChance !== a.upgradeChance) {
                return b.upgradeChance - a.upgradeChance;
            }
            if (b.deltaScore !== a.deltaScore) {
                return b.deltaScore - a.deltaScore;
            }
            return b.roiComposite - a.roiComposite;
        }
        return b.roiComposite - a.roiComposite;
    });

    return recommendations.slice(0, 6);
}

export function renderElixirCraftAdvisorInner(
    characters,
    focusCharNom = null,
    budgetFilter = (typeof window !== 'undefined' ? (window.roadmapElixirBudget || 'all') : 'all'),
    scopeFilter = (typeof window !== 'undefined' ? (window.roadmapElixirScope || 'all') : 'all'),
    sortBy = getRoadmapElixirSort()
) {
    let targetCharacters = characters || [];
    if (scopeFilter === 'showcase') {
        targetCharacters = targetCharacters.filter(c => !c.isArchived);
    } else if (scopeFilter === 'reserve') {
        targetCharacters = targetCharacters.filter(c => c.isArchived);
    }

    const recs = getElixirCraftRecommendations(targetCharacters, focusCharNom, budgetFilter, sortBy);

    const scopes = [
        { key: 'all', label: t('roadmap.scope.all') },
        { key: 'showcase', label: t('roadmap.scope.showcase') },
        { key: 'reserve', label: t('roadmap.scope.reserve') }
    ];

    const sortOptions = [
        { key: 'roi', label: t('roadmap.elixir.sort.roi'), hint: t('roadmap.elixir.sort.roiHint') },
        { key: 'gain', label: t('roadmap.elixir.sort.gain'), hint: t('roadmap.elixir.sort.gainHint') },
        { key: 'safety', label: t('roadmap.elixir.sort.safety'), hint: t('roadmap.elixir.sort.safetyHint') }
    ];

    const budgets = [
        { key: 'all', label: t('roadmap.elixir.budget.all'), count: null },
        { key: '1', label: '1', fullLabel: t('roadmap.elixir.budget.1'), count: 1 },
        { key: '2', label: '2', fullLabel: t('roadmap.elixir.budget.2'), count: 2 },
        { key: '3', label: '3', fullLabel: t('roadmap.elixir.budget.3'), count: 3 },
        { key: '4', label: '4', fullLabel: t('roadmap.elixir.budget.4'), count: 4 }
    ];

    return `
            <div style="display:flex; flex-direction:column; align-items:flex-start; gap:12px;">
                <div>
                    <div style="display:flex; align-items:center; gap:8px;">
                        <h3 style="font-size:24px; font-weight:normal; color:var(--text-primary); margin:0;">
                            ${t('roadmap.elixir.title')}
                        </h3>
                        ${renderMathInfoTooltipIcon('roadmap.elixir.mathTooltip')}
                    </div>
                    <p style="font-size:12px; color:var(--text-grey); margin:4px 0 0 0;">
                        ${t('roadmap.elixir.desc')}
                    </p>
                </div>

                <div style="display:flex; align-items:center; gap:12px; flex-wrap:wrap;">
                    <div class="roadmap-segmented-group">
                        ${scopes.map(s => {
        const isSelected = String(scopeFilter) === String(s.key);
        return `
                            <button data-action="set-elixir-scope"
                                    data-scope="${s.key}"
                                    type="button"
                                    class="roadmap-segmented-item ${isSelected ? 'active' : ''}">
                                <span>${s.label}</span>
                            </button>
                        `;
    }).join('')}
                    </div>

                    <div class="roadmap-filter-divider" style="width:1px; height:20px; background:var(--border-color);"></div>

                    <div class="roadmap-segmented-group">
                        ${sortOptions.map(opt => {
        const isSelected = String(sortBy) === String(opt.key);
        return `
                            <button data-action="set-elixir-sort"
                                    data-sort="${opt.key}"
                                    type="button"
                                    class="roadmap-segmented-item ${isSelected ? 'active' : ''}"
                                    title="${opt.hint}">
                                <span>${opt.label}</span>
                            </button>
                        `;
    }).join('')}
                    </div>

                    <div class="roadmap-filter-divider" style="width:1px; height:20px; background:var(--border-color);"></div>

                    <div class="roadmap-segmented-group">
                        ${budgets.map(b => {
        const isSelected = String(budgetFilter) === String(b.key);
        return `
                            <button data-action="set-elixir-budget"
                                    data-budget="${b.key}"
                                    type="button"
                                    class="roadmap-segmented-item ${isSelected ? 'active' : ''}"
                                    title="${b.fullLabel || b.label}">
                                <span>${b.label}</span>
                                ${b.count ? getFlaskSvg(11) : ''}
                            </button>
                        `;
    }).join('')}
                    </div>
                </div>
            </div>

            ${recs.length === 0 ? `
                <div style="padding:24px; background:var(--shadow-subtle); border-radius:8px; color:var(--text-grey); font-size:13px; text-align:center;">
                    ${t('roadmap.elixir.empty')}
                </div>
            ` : `
                <div class="roadmap-swaps-grid">
                    ${recs.map(rec => {
                        const chanceColor = rec.upgradeChance >= 70
                            ? 'var(--status-success)'
                            : (rec.upgradeChance >= 45 ? 'var(--status-warning)' : 'var(--status-danger)');
                        return `
                        <div${rec.isFocus ? ' class="roadmap-focus-active"' : ''} style="background:${rec.isFocus ? 'var(--focus-bg)' : 'var(--bg-panel)'}; border:${rec.isFocus ? '1px solid var(--focus-border)' : '1px solid rgba(255,255,255,0)'}; border-radius:10px; padding:14px; display:flex; flex-direction:column; justify-content:space-between; gap:12px; position:relative; box-sizing:border-box; min-width:0; height:100%;">
                            <div style="display:flex; justify-content:space-between; align-items:center; border-bottom: 1px solid var(--border-color); padding-bottom: 8px; min-height: 38px; box-sizing: border-box;">
                                <div data-action="open-character-showcase"
                                     data-char-nom="${rec.persoNom.replace(/"/g, '&quot;')}"
                                     role="button"
                                     tabindex="0"
                                     title="${t('roadmap.rankings.cardTooltip', rec.persoNom).replace(/"/g, '&quot;')}"
                                     style="display:flex; align-items:center; gap:8px; min-width:0; flex:1; cursor:pointer;">
                                    <img src="${rec.persoImage}" alt="${rec.persoNom}" style="width:34px; height:34px; border-radius:6px; background:var(--shadow-subtle); flex-shrink:0; border:${rec.isFocus ? '1px solid var(--focus-accent)' : 'none'}; object-fit:cover; pointer-events:none;" onerror="this.src='/assets/simulator/icons/icon_unknown.webp'">
                                    <div style="min-width:0; flex:1; pointer-events:none;">
                                        <div style="display:flex; align-items:center; gap:6px;">
                                            <span style="font-size:13px; font-weight:normal; color:${rec.isFocus ? 'var(--focus-text)' : 'var(--text-primary)'}; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                                                ${rec.persoNom}
                                            </span>
                                            ${rec.isFocus ? `
                                                <span style="font-size:9px; font-weight:normal; padding:1px 6px; border-radius:4px; background:var(--focus-bg-pill); color:var(--focus-text); border:none; flex-shrink:0; white-space:nowrap;">
                                                    ${t('roadmap.elixir.focusPriority')}
                                                </span>
                                            ` : ''}
                                        </div>
                                        <div style="font-size:10px; color:var(--text-grey); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; min-height:13px;">
                                            ${rec.buildName || '&nbsp;'}
                                        </div>
                                    </div>
                                </div>

                                <div style="display:flex; align-items:center; gap:6px; flex-shrink:0; margin-left:6px;">
                                    <span style="font-size:11px; font-weight:normal; padding:3px 8px; border-radius:6px; background:var(--shadow-subtle); color:var(--text-always-white); display:inline-flex; align-items:center; gap:4px;">
                                        <span>${rec.cost}</span>
                                        ${getFlaskSvg(12)}
                                    </span>
                                </div>
                            </div>

                            <div style="display:flex; flex-direction:column; gap:8px; background:var(--shadow-subtle); padding:10px; border-radius:8px; flex:1; justify-content:center;">
                                <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                                    ${(() => {
            const setAttrs = getArtifactTooltipAttrs(extractRelicSetId(rec.pieceIcon), rec.slotType, rec.equippedSetCount, 5);
            return `<div class="${setAttrs ? 'enka-tooltip-trigger' : ''}" ${setAttrs} style="display:flex; align-items:center; gap:8px; min-width:0; flex:1;">
                                        ${rec.pieceIcon ? `<img src="${rec.pieceIcon}" alt="${rec.setName}" style="width:28px; height:28px; border-radius:4px; background:var(--shadow-subtle); object-fit:contain; flex-shrink:0;" onerror="this.style.display='none'">` : ''}
                                        <div style="display:flex; flex-direction:column; min-width:0; flex:1;">
                                            <span style="font-size:12px; font-weight:normal; color:var(--text-primary); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                                                ${rec.slotName}
                                            </span>
                                            <span style="font-size:10px; color:var(--text-grey); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                                                ${rec.setName}
                                            </span>
                                        </div>
                                    </div>`;
        })()}
                                    <div style="display:flex; align-items:center; gap:4px; flex-shrink:0; white-space:nowrap;">
                                        <img src="${ICON_BASE_PATH}${ICON_MAP[rec.mainStatKey] || ICON_MAP['unknown']}" style="width:14px; height:14px; flex-shrink:0;" alt="">
                                        <span style="font-size:11px; font-weight:normal; color:var(--text-primary); white-space:nowrap;">${rec.mainStatLabel}</span>
                                    </div>
                                </div>

                                <div style="display:flex; flex-direction:column; gap:4px; font-size:11px;">
                                    <span style="color:var(--text-grey); font-size:10px;">${t('roadmap.elixir.substats')}</span>
                                    <div style="display:flex; align-items:center; gap:5px; flex-wrap:nowrap; overflow:hidden;">
                                        <span style="background:var(--status-info-bg); color:var(--status-info); padding:2px 6px; border-radius:4px; font-size:10px; font-weight:normal; display:inline-flex; align-items:center; gap:3px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; min-width:0; max-width:50%;">
                                            <img src="${ICON_BASE_PATH}${ICON_MAP[rec.chosenSub1.key] || ICON_MAP['unknown']}" style="width:10px; height:10px; flex-shrink:0;" alt="">
                                            <span style="overflow:hidden; text-overflow:ellipsis;">${rec.chosenSub1.label}</span>
                                        </span>
                                        <span style="background:var(--status-info-bg); color:var(--status-info); padding:2px 6px; border-radius:4px; font-size:10px; font-weight:normal; display:inline-flex; align-items:center; gap:3px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; min-width:0; max-width:50%;">
                                            <img src="${ICON_BASE_PATH}${ICON_MAP[rec.chosenSub2.key] || ICON_MAP['unknown']}" style="width:10px; height:10px; flex-shrink:0;" alt="">
                                            <span style="overflow:hidden; text-overflow:ellipsis;">${rec.chosenSub2.label}</span>
                                        </span>
                                    </div>
                                    ${rec.unlocks5pInfo ? `
                                        <div style="font-size:9.5px; color:var(--roadmap-accent); background:color-mix(in srgb, var(--roadmap-accent) 14%, transparent); padding:2px 6px; border-radius:4px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                                            ${t('roadmap.elixir.unlocks5p', rec.unlocks5pInfo.slotName, rec.unlocks5pInfo.grade)}
                                        </div>
                                    ` : ''}
                                </div>
                            </div>

                            <div style="display:flex; justify-content:space-between; align-items:flex-end; gap:8px; min-height:36px; box-sizing:border-box;">
                                <div style="display:flex; flex-direction:column; gap:2px; min-width:0;">
                                    <div style="font-size:10px; color:var(--text-grey); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                                        ${t('roadmap.elixir.currentPiece')} <span style="color:${rec.curGradeColor}; font-weight:normal;">${rec.curScore} (${rec.curGrade})</span>
                                    </div>
                                    <div style="font-size:12px; font-weight:normal; color:var(--status-success); white-space:nowrap;">
                                        ${t('roadmap.elixir.expectedGain', rec.deltaScore)}
                                    </div>
                                    <div style="font-size:10px; color:var(--text-grey); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                                        <span style="color:${chanceColor};">${rec.upgradeChance}%</span>${t('roadmap.elixir.upgradeChance', '').replace(/^%/, '')}
                                    </div>
                                </div>

                                <div style="display:flex; flex-direction:column; align-items:flex-end; gap:3px; flex-shrink:0;">
                                    <span style="font-size:9px; font-weight:normal; padding:1px 6px; border-radius:4px; background:${rec.verdictBg}; color:${rec.verdictColor}; border:none; white-space:nowrap;">
                                        ${t('roadmap.elixir.verdict.' + rec.verdict)}
                                    </span>
                                    <span style="font-size:10px; color:var(--text-grey); white-space:nowrap;">
                                        ${t('roadmap.elixir.savedResin', rec.savedResin)}
                                    </span>
                                </div>
                            </div>
                        </div>`;
                    }).join('')}
                </div>
            `}
    `;
}

export function renderElixirCraftAdvisor(
    characters,
    focusCharNom = null,
    budgetFilter = (typeof window !== 'undefined' ? (window.roadmapElixirBudget || 'all') : 'all'),
    scopeFilter = (typeof window !== 'undefined' ? (window.roadmapElixirScope || 'all') : 'all'),
    sortBy = getRoadmapElixirSort()
) {
    return `
        <div id="roadmap-elixir-advisor" class="roadmap-card" style="padding-top: 0; display:flex; flex-direction:column; gap:16px;">
            ${renderElixirCraftAdvisorInner(characters, focusCharNom, budgetFilter, scopeFilter, sortBy)}
        </div>
    `;
}
