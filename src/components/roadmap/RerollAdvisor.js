// src/components/roadmap/RerollAdvisor.js
import { t, LANG } from '../../scripts/i18n.js';
import { getArtifactTooltipAttrs, extractRelicSetId } from '../../scripts/enkaTooltips.js';
import { calculateRerollMetrics, getDustSvg, renderRerollTierSelector, renderMathInfoTooltipIcon, renderLockedSubstatsBadges } from '../advice/RerollAdvice.js';
import { getLocalizedSetName, isBadMainStat } from './DomainPlanner.js';
import { ICON_MAP, ICON_BASE_PATH } from '../../scripts/icons.js';
import { getRerollGuaranteedTier, getRoadmapRerollBudget, getRoadmapRerollSort } from '../../stores/appStore.js';

export function getGlobalRerollRecommendations(
    characters,
    focusCharNom = null,
    budgetFilter = getRoadmapRerollBudget(),
    tier = getRerollGuaranteedTier(),
    sortBy = getRoadmapRerollSort()
) {
    if (!characters || characters.length === 0) return [];

    const recommendations = [];

    characters.forEach(perso => {
        const config = perso.activeBuild ? { ...perso.charConfig, ...perso.activeBuild } : (perso.charConfig || {});
        if (!config || !config.weights) return;

        const isFocus = Boolean(focusCharNom && perso.nom === focusCharNom);

        const buildName = perso.activeBuild?.name?.[LANG]
            || perso.activeBuild?.name?.['fr']
            || perso.activeBuild?.name?.['en']
            || (typeof perso.activeBuild?.name === 'string' ? perso.activeBuild.name : null);

        (perso.artefacts || []).forEach(art => {
            if ((art.stars || 5) < 5 || (art.level || 0) < 20) return;
            if (isBadMainStat(art, config)) return;

            const metrics = calculateRerollMetrics(art, config, tier);
            if (!metrics || metrics.targetSubs.length === 0) return;
            if (budgetFilter !== 'all' && String(metrics.dustCost) !== String(budgetFilter)) return;
            if (metrics.upgradeChance < 25 || metrics.expectedDeltaRaw <= 0 || metrics.regressionRisk >= 75) return;

            const roiPerDust = (Math.max(0.5, metrics.expectedDeltaScore100) * (metrics.upgradeChance / 100)) / metrics.dustCost;
            const rerollScore = parseFloat(roiPerDust.toFixed(2));
            const mainKey = art.mainStat?.key || 'unknown';

            const badgeColor = metrics.badge?.color || 'var(--status-warning)';
            const badgeBg = metrics.badge?.bg || 'var(--status-warning-bg)';

            recommendations.push({
                persoNom: perso.nom,
                persoImage: perso.image ? perso.image.replace(/_Side_/g, '_').replace(/Side_/g, '') : '',
                buildName,
                slotType: art.type,
                slotName: t('artifact.' + art.type),
                setId: art.setId || extractRelicSetId(art.icon),
                equippedSetCount: perso.setsCounter?.[art.setKey] || 0,
                stars: art.stars || 5,
                setName: art.setName || getLocalizedSetName(art.setKey, characters) || '',
                icon: art.icon,
                mainStatKey: mainKey,
                mainStatLabel: t('stat.' + mainKey) || art.mainStat?.label || mainKey,
                curScore: art.score || 0,
                curGrade: art.grade?.letter || '?',
                curGradeColor: art.grade?.color || '#aaa',
                potential: metrics.upgradeChance,
                upgradeChance: metrics.upgradeChance,
                risk: metrics.regressionRisk,
                regressionRisk: metrics.regressionRisk,
                expectedDeltaScore100: metrics.expectedDeltaScore100,
                dustCost: metrics.dustCost,
                badgeText: metrics.badge?.text || '',
                badgeColor,
                badgeBg,
                targetSubs: metrics.targetSubs,
                rerollScore,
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
            if (b.expectedDeltaScore100 !== a.expectedDeltaScore100) {
                return b.expectedDeltaScore100 - a.expectedDeltaScore100;
            }
            return b.rerollScore - a.rerollScore;
        }
        if (sortBy === 'safety') {
            if (b.upgradeChance !== a.upgradeChance) {
                return b.upgradeChance - a.upgradeChance;
            }
            if (a.regressionRisk !== b.regressionRisk) {
                return a.regressionRisk - b.regressionRisk;
            }
            return b.rerollScore - a.rerollScore;
        }
        return b.rerollScore - a.rerollScore;
    });

    return recommendations.slice(0, 6);
}

export function renderRerollAdvisorInner(
    characters,
    focusCharNom = null,
    scopeFilter = (typeof window !== 'undefined' ? (window.roadmapRerollScope || 'all') : 'all'),
    budgetFilter = getRoadmapRerollBudget(),
    tier = getRerollGuaranteedTier(),
    sortBy = getRoadmapRerollSort()
) {
    let targetCharacters = characters || [];
    if (scopeFilter === 'showcase') {
        targetCharacters = targetCharacters.filter(c => !c.isArchived);
    } else if (scopeFilter === 'reserve') {
        targetCharacters = targetCharacters.filter(c => c.isArchived);
    }

    const recs = getGlobalRerollRecommendations(targetCharacters, focusCharNom, budgetFilter, tier, sortBy);

    const scopes = [
        { key: 'all', label: t('roadmap.scope.all') },
        { key: 'showcase', label: t('roadmap.scope.showcase') },
        { key: 'reserve', label: t('roadmap.scope.reserve') }
    ];

    const budgets = [
        { key: 'all', label: t('roadmap.reroll.budget.all'), count: null },
        { key: '1', label: '1', fullLabel: t('roadmap.reroll.budget.1'), count: 1 },
        { key: '2', label: '2', fullLabel: t('roadmap.reroll.budget.2'), count: 2 }
    ];

    const sortOptions = [
        { key: 'roi', label: t('roadmap.reroll.sort.roi'), hint: t('roadmap.reroll.sort.roiHint') },
        { key: 'gain', label: t('roadmap.reroll.sort.gain'), hint: t('roadmap.reroll.sort.gainHint') },
        { key: 'safety', label: t('roadmap.reroll.sort.safety'), hint: t('roadmap.reroll.sort.safetyHint') }
    ];

    return `
            <div style="display:flex; flex-direction:column; align-items:flex-start; gap:12px;">
                <div>
                    <div style="display:flex; align-items:center; gap:8px;">
                        <h3 style="font-size:24px; font-weight:normal; color:var(--text-primary); margin:0;">
                            ${t('roadmap.reroll.title')}
                        </h3>
                        ${renderMathInfoTooltipIcon('roadmap.reroll.mathTooltip')}
                    </div>
                    <p style="font-size:12px; color:var(--text-grey); margin:4px 0 0 0;">
                        ${t('roadmap.reroll.desc')}
                    </p>
                </div>

                <!-- Filtres : Portée + Tri + Coût en poussières + Palier garanti -->
                <div style="display:flex; align-items:center; gap:12px; flex-wrap:wrap;">
                    <div class="roadmap-segmented-group">
                        ${scopes.map(s => {
        const isSelected = String(scopeFilter) === String(s.key);
        return `
                            <button data-action="set-reroll-scope"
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
                            <button data-action="set-reroll-sort"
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
                            <button data-action="set-reroll-budget"
                                    data-budget="${b.key}"
                                    type="button"
                                    class="roadmap-segmented-item ${isSelected ? 'active' : ''}"
                                    title="${b.fullLabel || b.label}">
                                <span>${b.label}</span>
                                ${b.count ? getDustSvg(11) : ''}
                            </button>
                        `;
    }).join('')}
                    </div>

                    <div class="roadmap-filter-divider" style="width:1px; height:20px; background:var(--border-color);"></div>

                    ${renderRerollTierSelector(tier, 'set-roadmap-reroll-tier')}
                </div>
            </div>

            ${recs.length === 0 ? `
                <div style="padding:24px; background:var(--shadow-subtle); border-radius:8px; color:var(--text-grey); font-size:13px; text-align:center;">
                    ${t('roadmap.reroll.empty')}
                </div>
            ` : `
                <div class="roadmap-swaps-grid">
                    ${recs.map(rec => `
                        <div${rec.isFocus ? ' class="roadmap-focus-active"' : ''} style="background:${rec.isFocus ? 'var(--focus-bg)' : 'var(--bg-panel)'}; border:${rec.isFocus ? '1px solid var(--focus-border)' : '1px solid rgba(255,255,255,0)'}; border-radius:10px; padding:14px; display:flex; flex-direction:column; justify-content:space-between; gap:12px; box-sizing:border-box; min-width:0; height:100%;">
                            <!-- Ligne 1 : Perso + Build + Coût -->
                            <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid var(--border-color); padding-bottom:8px; min-height:38px; box-sizing:border-box; gap:8px;">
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

                                <div style="display:flex; align-items:center; gap:5px; flex-shrink:0;">
                                    <span title="${t('roadmap.reroll.costLabel', rec.dustCost)}" style="font-size:10px; padding:2px 6px; border-radius:999px; background:var(--shadow-subtle); color:var(--text-grey); display:inline-flex; align-items:center; gap:3px; white-space:nowrap;">
                                        ${rec.dustCost}${getDustSvg(10)}
                                    </span>
                                </div>
                            </div>

                            <!-- Ligne 2 : Détail de la pièce + Substats à verrouiller -->
                            <div style="display:flex; flex-direction:column; gap:8px; background:var(--shadow-subtle); padding:10px; border-radius:8px; flex:1; justify-content:center;">
                                <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                                    ${(() => {
            const artAttrs = getArtifactTooltipAttrs(rec.setId, rec.slotType, rec.equippedSetCount, rec.stars);
            return `<div class="${artAttrs ? 'enka-tooltip-trigger' : ''}" ${artAttrs} style="display:flex; align-items:center; gap:8px; min-width:0; flex:1;">
                                        ${rec.icon ? `<img src="${rec.icon}" alt="${rec.slotName}" style="width:28px; height:28px; border-radius:4px; background:var(--shadow-subtle); object-fit:contain; flex-shrink:0;" onerror="this.style.display='none'">` : ''}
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
                                    <div style="display:flex; flex-direction:column; align-items:flex-end; gap:1px; flex-shrink:0;">
                                        <div style="display:flex; align-items:center; gap:4px; white-space:nowrap;">
                                            <img src="${ICON_BASE_PATH}${ICON_MAP[rec.mainStatKey] || ICON_MAP['unknown']}" style="width:12px; height:12px; flex-shrink:0;" alt="">
                                            <span style="font-size:10.5px; color:var(--text-primary);">${rec.mainStatLabel}</span>
                                        </div>
                                        <span style="font-size:10.5px; color:${rec.curGradeColor};">${rec.curScore} (${rec.curGrade})</span>
                                    </div>
                                </div>

                                <div style="display:flex; flex-direction:column; gap:4px; font-size:11px;">
                                    <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
                                        <span style="color:var(--text-grey); font-size:10px;">${t('roadmap.reroll.lockSubstats')}</span>
                                        <span style="color:var(--status-success); font-size:10px;">${t('analysis.s6.expectedDelta', rec.expectedDeltaScore100)}</span>
                                    </div>
                                    ${renderLockedSubstatsBadges(rec.targetSubs)}
                                </div>
                            </div>

                            <!-- Ligne 3 : Verdict + Chances de gain & Risque de perte -->
                            <div style="display:flex; flex-direction:column; gap:8px;">
                                <span style="display:block; text-align:center; font-size:10px; font-weight:normal; padding:3px 8px; border-radius:4px; background:${rec.badgeBg}; color:${rec.badgeColor}; border:1px solid color-mix(in srgb, ${rec.badgeColor} 25%, transparent); white-space:nowrap;">
                                    ${rec.badgeText}
                                </span>
                                <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
                                    <div style="display:flex; flex-direction:column; gap:3px;">
                                        <div style="display:flex; justify-content:space-between; font-size:10px; color:var(--text-grey);">
                                            <span>${t('analysis.s6.gainPotential')}</span>
                                            <span style="color:${rec.upgradeChance >= 55 ? 'var(--status-success)' : 'var(--text-primary)'};">${rec.upgradeChance}%</span>
                                        </div>
                                        <div style="width:100%; height:4px; background:var(--shadow-subtle); border-radius:2px; overflow:hidden;">
                                            <div style="width:${rec.upgradeChance}%; height:100%; background:linear-gradient(90deg, #3b82f6, var(--status-success)); border-radius:2px;"></div>
                                        </div>
                                    </div>
                                    <div style="display:flex; flex-direction:column; gap:3px;">
                                        <div style="display:flex; justify-content:space-between; font-size:10px; color:var(--text-grey);">
                                            <span>${t('analysis.s6.lossRisk')}</span>
                                            <span style="color:${rec.regressionRisk >= 60 ? 'var(--status-danger)' : 'var(--text-primary)'};">${rec.regressionRisk}%</span>
                                        </div>
                                        <div style="width:100%; height:4px; background:var(--shadow-subtle); border-radius:2px; overflow:hidden;">
                                            <div style="width:${rec.regressionRisk}%; height:100%; background:linear-gradient(90deg, var(--status-warning), var(--status-danger)); border-radius:2px;"></div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    `).join('')}
                </div>
            `}
    `;
}

export function renderRerollAdvisor(
    characters,
    focusCharNom = null,
    scopeFilter = (typeof window !== 'undefined' ? (window.roadmapRerollScope || 'all') : 'all'),
    budgetFilter = getRoadmapRerollBudget(),
    tier = getRerollGuaranteedTier(),
    sortBy = getRoadmapRerollSort()
) {
    return `
        <div id="roadmap-reroll-advisor" class="roadmap-card" style="display:flex; flex-direction:column; gap:16px;">
            ${renderRerollAdvisorInner(characters, focusCharNom, scopeFilter, budgetFilter, tier, sortBy)}
        </div>
    `;
}
