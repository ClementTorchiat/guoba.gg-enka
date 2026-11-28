// src/components/roadmap/NextGradeAdvisor.js
import { t, LANG } from '../../scripts/i18n.js';
import { calculateMaxTheoreticalScore, getGradeColor } from '../../scripts/scoring.js';
import { GRADE_RANKS, isBadMainStat, getSlotShortName } from './DomainPlanner.js';

const GRADE_LABELS = [
    "F", "F+", "D", "D+", "C", "C+", "B", "B+", "A", "A+",
    "S", "S+", "SS", "SS+", "SSS", "SSS+", "WTF", "WTF+", "ARCHON"
];

export function getNextGradeCandidates(characters, focusCharNom = null) {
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

    return candidates.slice(0, 6);
}

export function renderNextGradeAdvisor(
    characters,
    focusCharNom = null,
    scopeFilter = (typeof window !== 'undefined' ? (window.roadmapNextGradeScope || 'all') : 'all')
) {
    let targetCharacters = characters || [];
    if (scopeFilter === 'showcase') {
        targetCharacters = targetCharacters.filter(c => !c.isArchived);
    } else if (scopeFilter === 'reserve') {
        targetCharacters = targetCharacters.filter(c => c.isArchived);
    }

    const candidates = getNextGradeCandidates(targetCharacters, focusCharNom);

    const scopes = [
        { key: 'all', label: t('roadmap.scope.all') },
        { key: 'showcase', label: t('roadmap.scope.showcase') },
        { key: 'reserve', label: t('roadmap.scope.reserve') }
    ];

    return `
        <div class="roadmap-card" style="display:flex; flex-direction:column; gap:16px;">
            <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:12px;">
                <div>
                    <div style="display:flex; align-items:center; gap:8px;">
                        <h3 style="font-size:24px; font-weight:normal; color:var(--text-primary); margin:0;">
                            ${t('roadmap.nextGrade.title')}
                        </h3>
                    </div>
                    <p style="font-size:12px; color:var(--text-grey); margin:4px 0 0 0;">
                        ${t('roadmap.nextGrade.desc')}
                    </p>
                </div>

                <!-- Sélecteur de Portée : Tous vs Vitrine vs Réserve -->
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
            </div>

            ${candidates.length === 0 ? `
                <div style="padding:20px; background:var(--shadow-subtle); border-radius:8px; color:var(--text-grey); font-size:13px; text-align:center;">
                    ${t('roadmap.nextGrade.empty')}
                </div>
            ` : `
                <div class="roadmap-swaps-grid">
                    ${candidates.map(c => `
                        <div style="background:${c.isFocus ? 'rgba(59,130,246,0.08)' : 'var(--bg-panel)'}; border:${c.isFocus ? '1px solid rgba(59,130,246,0.4)' : '1px solid rgba(255,255,255,0)'}; border-radius:10px; padding:14px; display:flex; flex-direction:column; justify-content:space-between; gap:12px; box-sizing:border-box; min-width:0; height:100%;">
                            <!-- Ligne 1 : Perso + Transition de Grade -->
                            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                                <div data-action="open-character-showcase"
                                     data-char-nom="${c.persoNom.replace(/"/g, '&quot;')}"
                                     role="button"
                                     tabindex="0"
                                     title="${t('roadmap.rankings.cardTooltip', c.persoNom).replace(/"/g, '&quot;')}"
                                     style="display:flex; align-items:center; gap:8px; min-width:0; flex:1; cursor:pointer;">
                                    <img src="${c.persoImage}" alt="${c.persoNom}" style="width:36px; height:36px; border-radius:6px; background:var(--shadow-subtle); flex-shrink:0; border:${c.isFocus ? '1px solid #60a5fa' : 'none'}; object-fit:cover; pointer-events:none;" onerror="this.src='/assets/simulator/icons/icon_unknown.webp'">
                                    <div style="min-width:0; flex:1; pointer-events:none;">
                                        <div style="display:flex; align-items:center; gap:6px;">
                                            <span style="font-size:13px; font-weight:normal; color:${c.isFocus ? '#60a5fa' : 'var(--text-primary)'}; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                                                ${c.persoNom}
                                            </span>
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
                                <div style="width:100%; height:6px; background:rgba(255,255,255,0.06); border-radius:3px; overflow:hidden; position:relative;">
                                    <div style="position:absolute; top:0; left:0; bottom:0; width:${c.progressPct}%; background:linear-gradient(90deg, ${c.curGradeColor}, ${c.nextGradeColor}); border-radius:3px; transition:width 0.5s ease;"></div>
                                </div>
                            </div>

                            <!-- Ligne 3 : Levier le plus direct -->
                            <div style="display:flex; align-items:center; gap:6px; min-width:0; font-size:10.5px;">
                                ${c.leverIcon ? `<img src="${c.leverIcon}" alt="" style="width:18px; height:18px; border-radius:4px; object-fit:contain; background:var(--shadow-subtle); flex-shrink:0;" onerror="this.style.display='none'">` : ''}
                                <span style="color:${c.leverColor}; background:${c.leverBg}; padding:2px 7px; border-radius:4px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:100%;" title="${c.leverText}">
                                    ${c.leverText}
                                </span>
                            </div>
                        </div>
                    `).join('')}
                </div>
            `}
        </div>
    `;
}
