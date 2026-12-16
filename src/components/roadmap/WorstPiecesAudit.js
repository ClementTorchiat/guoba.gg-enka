// src/components/roadmap/WorstPiecesAudit.js
import { t } from '../../scripts/i18n.js';
import { getArtifactTooltipAttrs, extractRelicSetId } from '../../scripts/enkaTooltips.js';
import { getResinCostEstimate } from '../advice/PrioritiesAdvice.js';
import { getSubstatWeight, getMaxRollValue } from '../../scripts/artifactProbability.js';
import { ICON_MAP } from '../../scripts/icons.js';
import { getLocalizedSetName } from './DomainPlanner.js';

const GRADE_RANKS = {
    "F": 0, "F+": 1, "D": 2, "D+": 3, "C": 4, "C+": 5,
    "B": 6, "B+": 7, "A": 8, "A+": 9, "S": 10, "S+": 11,
    "SS": 12, "SS+": 13, "SSS": 14, "SSS+": 15, "WTF": 16, "WTF+": 17, "ARCHON": 18
};

export function getAccountWorstPieces(characters, focusCharNom = null, mode = 'score') {
    if (!characters || characters.length === 0) return [];

    const allPieces = [];

    characters.forEach(perso => {
        const activeSets = Object.keys(perso.setsCounter || {}).filter(k => perso.setsCounter[k] >= 2);
        const config = perso.activeBuild ? { ...perso.charConfig, ...perso.activeBuild } : (perso.charConfig || {});
        const isFocusPerso = focusCharNom && perso.nom === focusCharNom;

        (perso.artefacts || []).forEach(art => {
            const isOffPiece = !activeSets.includes(art.setKey);
            const curScoreRaw = art.rawScore !== undefined ? art.rawScore : (art.score || 0);
            const score = art.score || 0; // Displayed string/percentage
            const mainKey = art.mainStat?.key || 'unknown';
            const idealStats = ['EQUIP_SHOES', 'EQUIP_RING', 'EQUIP_DRESS'].includes(art.type)
                ? (config.idealMainStats?.[art.type] || config.mainStats?.[art.type] || [])
                : [];
            const isWrongMainStat = idealStats.length > 0 && !idealStats.includes(mainKey);
            let curPieceRolls = 0;
            if (config.weights && (art.stars || 5) >= 5 && !isWrongMainStat) {
                (art.subStats || []).forEach(sub => {
                    const w = getSubstatWeight(sub.key, config.weights);
                    const maxRoll = getMaxRollValue(sub.key, 5);
                    if (w > 0 && maxRoll > 0) curPieceRolls += (sub.value / maxRoll) * w;
                });
            }
            const estimate = getResinCostEstimate(
                art.type,
                isWrongMainStat ? (idealStats[0] || mainKey) : mainKey,
                curScoreRaw,
                config.weights ? {
                    weights: config.weights,
                    curPieceRolls,
                    targetMainStats: idealStats.length > 0 ? idealStats : undefined,
                    isOffPiece,
                    isWrongMainStat,
                    isLowRarity: (art.stars || 5) < 5
                } : { isOffPiece }
            );

            // Diagnostic tip
            let tip = t('roadmap.worst.tip.substats');
            let tipColor = 'var(--status-warning)';
            let tipBg = 'var(--status-warning-bg)';
            let tipBorder = 'none';

            if (art.type === 'EQUIP_BRACER' || art.type === 'EQUIP_NECKLACE') {
                if (curScoreRaw < 25) {
                    tip = t('roadmap.worst.tip.flowerPlume');
                    tipColor = 'var(--status-success)';
                    tipBg = 'var(--status-success-bg)';
                    tipBorder = 'none';
                }
            } else if (['EQUIP_SHOES', 'EQUIP_RING', 'EQUIP_DRESS'].includes(art.type)) {
                const idealStats = config.idealMainStats?.[art.type] || config.mainStats?.[art.type] || [];
                if (idealStats.length > 0 && !idealStats.includes(mainKey) && (config.weights?.[mainKey] || 0) < 0.5) {
                    tip = t('roadmap.worst.tip.badMainStat');
                    tipColor = 'var(--status-danger)';
                    tipBg = 'var(--status-danger-bg)';
                    tipBorder = 'none';
                }
            }

            if (isOffPiece && curScoreRaw < 20) {
                tip = t('roadmap.worst.tip.weakOffPiece');
                tipColor = 'var(--status-warning)';
                tipBg = 'var(--status-warning-bg)';
                tipBorder = 'none';
            }

            let critRate = 0;
            let critDmg = 0;
            (art.subStats || []).forEach(sub => {
                if (sub.key === 'critRate_') critRate = sub.value;
                if (sub.key === 'critDMG_') critDmg = sub.value;
            });
            const cv = parseFloat(((critRate * 2) + critDmg).toFixed(1));

            allPieces.push({
                persoNom: perso.nom,
                persoImage: perso.image ? perso.image.replace(/_Side_/g, '_').replace(/Side_/g, '') : '',
                type: art.type,
                typeName: t('artifact.' + art.type),
                setId: art.setId || extractRelicSetId(art.icon),
                equippedSetCount: perso.setsCounter?.[art.setKey] || 0,
                stars: art.stars || 5,
                setName: art.setName || getLocalizedSetName(art.setKey, characters) || '',
                icon: art.icon,
                mainStatKey: mainKey,
                mainStatLabel: t('stat.' + mainKey) || art.mainStat?.label || mainKey,
                score,
                rawScore: curScoreRaw,
                grade: art.grade?.letter || '?',
                gradeColor: art.grade?.color || '#aaa',
                isOffPiece,
                estimate,
                tip,
                tipColor,
                tipBg,
                tipBorder,
                isFocus: isFocusPerso,
                cv,
                critRate: parseFloat(critRate.toFixed(1)),
                critDmg: parseFloat(critDmg.toFixed(1))
            });
        });
    });

    // Tri : si perso focus, ses pires pièces d'abord, puis par mode
    allPieces.sort((a, b) => {
        if (focusCharNom) {
            const focusA = a.isFocus ? 1 : 0;
            const focusB = b.isFocus ? 1 : 0;
            if (focusA !== focusB) return focusB - focusA;
        }

        if (mode === 'cv') {
            return a.cv - b.cv; // Worst CV first
        } else {
            const rankA = GRADE_RANKS[a.grade] !== undefined ? GRADE_RANKS[a.grade] : 99;
            const rankB = GRADE_RANKS[b.grade] !== undefined ? GRADE_RANKS[b.grade] : 99;
            if (rankA !== rankB) return rankA - rankB;
            const aRaw = a.rawScore !== undefined ? a.rawScore : (a.score || 0);
            const bRaw = b.rawScore !== undefined ? b.rawScore : (b.score || 0);
            return aRaw - bRaw; // Worst raw score first
        }
    });

    return allPieces.slice(0, 6);
}

export function renderWorstPiecesAudit(characters, focusCharNom = null, mode = (typeof window !== 'undefined' ? window.roadmapWorstPiecesMode || 'score' : 'score')) {
    const worstPieces = getAccountWorstPieces(characters, focusCharNom, mode);
    const ICON_BASE_PATH = "/assets/simulator/icons/";

    return `
        <div class="roadmap-card" style="display:flex; flex-direction:column; gap:16px;">
            <div>
                <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:12px;">
                    <div>
                        <div style="display:flex; align-items:center; gap:8px;">
                            <h3 style="font-size:24px; font-weight:normal; color:var(--text-primary); margin:0;">${t('roadmap.worst.title')}</h3>
                        </div>
                        <p style="font-size:12px; color:var(--text-grey); margin:4px 0 0 0;">${t('roadmap.worst.desc')}</p>
                    </div>
                    <!-- Sélecteur CV / Score -->
                    <div class="roadmap-segmented-group">
                        <button data-action="set-worst-pieces-mode"
                                data-mode="score"
                                type="button"
                                class="roadmap-segmented-item ${mode === 'score' ? 'active' : ''}">
                            <span>${t('roadmap.best.modeScore')}</span>
                        </button>
                        <button data-action="set-worst-pieces-mode"
                                data-mode="cv"
                                type="button"
                                class="roadmap-segmented-item ${mode === 'cv' ? 'active' : ''}">
                            <span>${t('roadmap.best.modeCV')}</span>
                        </button>
                    </div>
                </div>
            </div>

            ${worstPieces.length === 0 ? `
                <div style="padding:16px; background:var(--status-success-bg); border:1px dashed color-mix(in srgb, var(--status-success) 30%, transparent); border-radius:8px; color:var(--status-success); font-size:13px; text-align:center;">
                    ${t('roadmap.worst.empty')}
                </div>
            ` : `
                <div style="display:flex; flex-direction:column; gap:10px;">
                    ${worstPieces.map((p, index) => {
        const artAttrs = getArtifactTooltipAttrs(p.setId, p.type, p.equippedSetCount, p.stars);
        const cardTitleText = t('roadmap.rankings.cardTooltip', p.persoNom).replace(/"/g, '&quot;');
        return `
                        <div data-action="open-character-showcase"
                             data-char-nom="${p.persoNom.replace(/"/g, '&quot;')}"
                             role="button"
                             tabindex="0"
                             ${artAttrs ? `aria-label="${cardTitleText}"` : `title="${cardTitleText}"`}
                             class="roadmap-piece-row${p.isFocus ? ' roadmap-focus-active' : ''}"
                             style="background:${p.isFocus ? 'var(--focus-bg)' : 'var(--bg-panel)'}; border:${p.isFocus ? '1px solid var(--focus-border-subtle)' : '1px solid rgba(255,255,255,0)'}; border-radius:8px; padding:12px 14px; display:flex; justify-content:space-between; align-items:center; gap:12px; min-height:72px; box-sizing:border-box; cursor:pointer;">
                            <!-- Gauche : Icône, Type, Set, Perso & Stat -->
                            <div class="roadmap-piece-left${artAttrs ? ' enka-tooltip-trigger' : ''}" ${artAttrs} style="display:flex; align-items:center; gap:10px; min-width:0; flex:1;">
                                ${p.icon ? `<img src="${p.icon}" alt="${p.typeName}" style="width:34px; height:34px; border-radius:4px; object-fit:contain; flex-shrink:0; background:var(--shadow-subtle);">` : ''}
                                <div style="display:flex; flex-direction:column; min-width:0; flex:1;">
                                    <div style="display:flex; align-items:center; gap:6px; min-width:0;">
                                        <span style="font-size:13px; font-weight:normal; color:var(--text-primary); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${p.typeName}</span>
                                        ${p.isOffPiece ? `<span style="font-size:9px; color:var(--status-info); background:var(--status-info-bg); padding:1px 6px; border-radius:4px; border:none; flex-shrink:0; white-space:nowrap;">${t('roadmap.worst.offPieceBadge')}</span>` : ''}
                                    </div>
                                    <div style="display:flex; align-items:center; gap:4px; margin-top:2px; min-width:0;">
                                        <span style="font-size:11px; color:var(--text-grey); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${p.setName}</span>
                                    </div>
                                    <div class="roadmap-piece-meta" style="display:flex; align-items:center; gap:6px; margin-top:3px; min-width:0; font-size:11px;">
                                        <img src="${p.persoImage}" style="width:16px; height:16px; border-radius:2px; background:var(--shadow-subtle); flex-shrink:0;">
                                        <span style="font-weight:normal; color:${p.isFocus ? 'var(--focus-text)' : 'var(--text-primary)'}; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:115px; flex-shrink:0;" title="${p.persoNom}">${p.persoNom}</span>
                                        <span style="color:var(--text-grey); flex-shrink:0;">•</span>
                                        <div style="display:flex; align-items:center; gap:3px; min-width:0; flex-shrink:1;">
                                            <img src="${ICON_BASE_PATH}${ICON_MAP[p.mainStatKey] || ICON_MAP['unknown']}" style="width:12px; height:12px; flex-shrink:0;" alt="">
                                            <span style="color:var(--text-primary); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${p.mainStatLabel}">${p.mainStatLabel}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <!-- Droite : Score/CV, Résine & Badge Conseil -->
                            <div class="roadmap-piece-right" style="display:flex; flex-direction:column; align-items:flex-end; gap:3px; flex-shrink:0;">
                                ${mode === 'cv' ? `
                                    <div style="display:flex; align-items:baseline; gap:8px;">
                                        <div style="font-size:10px; color:var(--text-grey); display:flex; gap:6px; white-space:nowrap;">
                                            <span>CR: ${p.critRate}%</span>
                                            <span>CD: ${p.critDmg}%</span>
                                        </div>
                                        <div style="font-size:16px; font-weight:normal; color:#f59e0b; text-align:right; white-space:nowrap;">
                                            ${p.cv} <span style="font-size:11px; color:#fbbf24; font-weight:normal;">CV</span>
                                        </div>
                                    </div>
                                ` : `
                                    <div style="display:flex; align-items:baseline; gap:8px;">
                                        <span style="font-size:10px; color:var(--text-grey); white-space:nowrap;">${t('roadmap.worst.resinEstimate', p.estimate.resin, p.estimate.days)}</span>
                                        <div style="min-width:55px; text-align:right; white-space:nowrap;">
                                            <span style="font-size:16px; font-weight:normal; color:${p.gradeColor};">${p.score}</span>
                                            <span style="font-size:11px; color:${p.gradeColor};">(${p.grade})</span>
                                        </div>
                                    </div>
                                `}
                                <div class="roadmap-piece-tip" style="font-size:9px; color:${p.tipColor}; background:${p.tipBg}; border:none; padding:1px 6px; border-radius:4px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:180px; text-align:right;" title="${p.tip}">
                                    ${p.tip}
                                </div>
                            </div>
                        </div>
                    `;
    }).join('')}
                </div>
            `}
        </div>
    `;
}

