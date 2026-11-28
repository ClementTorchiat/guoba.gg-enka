// src/components/roadmap/RerollAdvisor.js
import { t, LANG } from '../../scripts/i18n.js';
import { calculateRerollMetrics } from '../advice/RerollAdvice.js';
import { getLocalizedSetName, isBadMainStat } from './DomainPlanner.js';
import { ICON_MAP, ICON_BASE_PATH } from '../../scripts/icons.js';

export function getGlobalRerollRecommendations(characters, focusCharNom = null) {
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

        (perso.artefacts || []).forEach(art => {
            if ((art.stars || 5) < 5 || (art.level || 0) < 20) return;
            if (isBadMainStat(art, config)) return;

            const metrics = calculateRerollMetrics(art, config);
            if (!metrics || metrics.potential <= 15 || metrics.risk > 75) return;

            const targetSubs = (art.subStats || [])
                .map(sub => {
                    let w = weights[sub.key];
                    if (w === undefined && sub.key.includes('_dmg_')) w = weights['elemental_dmg_'];
                    return { key: sub.key, label: t('stat.' + sub.key), w: w || 0 };
                })
                .filter(s => s.w > 0)
                .sort((a, b) => b.w - a.w)
                .slice(0, 2);

            if (targetSubs.length === 0) return;

            const rerollScore = parseFloat((metrics.potential * (1 - metrics.risk / 130)).toFixed(1));
            const mainKey = art.mainStat?.key || 'unknown';

            // Uniformiser la palette de badges sur vert / orange / rouge
            let badgeColor = 'var(--status-warning)';
            let badgeBg = 'var(--status-warning-bg)';
            if (metrics.potential > 40 && metrics.risk < 35) {
                badgeColor = 'var(--status-success)';
                badgeBg = 'var(--status-success-bg)';
            } else if (metrics.potential <= 15 || metrics.risk > 60) {
                badgeColor = 'var(--status-danger)';
                badgeBg = 'var(--status-danger-bg)';
            }

            recommendations.push({
                persoNom: perso.nom,
                persoImage: perso.image ? perso.image.replace(/_Side_/g, '_').replace(/Side_/g, '') : '',
                buildName,
                slotType: art.type,
                slotName: t('artifact.' + art.type),
                setName: art.setName || getLocalizedSetName(art.setKey, characters) || '',
                icon: art.icon,
                mainStatKey: mainKey,
                mainStatLabel: t('stat.' + mainKey) || art.mainStat?.label || mainKey,
                curScore: art.score || 0,
                curGrade: art.grade?.letter || '?',
                curGradeColor: art.grade?.color || '#aaa',
                potential: metrics.potential,
                risk: metrics.risk,
                badgeText: metrics.badge?.text || '',
                badgeColor,
                badgeBg,
                targetSubs,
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
        return b.rerollScore - a.rerollScore;
    });

    return recommendations.slice(0, 6);
}

export function renderRerollAdvisor(
    characters,
    focusCharNom = null,
    scopeFilter = (typeof window !== 'undefined' ? (window.roadmapRerollScope || 'all') : 'all')
) {
    let targetCharacters = characters || [];
    if (scopeFilter === 'showcase') {
        targetCharacters = targetCharacters.filter(c => !c.isArchived);
    } else if (scopeFilter === 'reserve') {
        targetCharacters = targetCharacters.filter(c => c.isArchived);
    }

    const recs = getGlobalRerollRecommendations(targetCharacters, focusCharNom);

    const scopes = [
        { key: 'all', label: t('roadmap.scope.all') },
        { key: 'showcase', label: t('roadmap.scope.showcase') },
        { key: 'reserve', label: t('roadmap.scope.reserve') }
    ];

    return `
        <div class="roadmap-card" style="display:flex; flex-direction:column; gap:16px;">
            <div style="display:flex; flex-direction:column; align-items:flex-start; gap:12px;">
                <div>
                    <div style="display:flex; align-items:center; gap:8px;">
                        <h3 style="font-size:24px; font-weight:normal; color:var(--text-primary); margin:0;">
                            ${t('roadmap.reroll.title')}
                        </h3>
                    </div>
                    <p style="font-size:12px; color:var(--text-grey); margin:4px 0 0 0;">
                        ${t('roadmap.reroll.desc')}
                    </p>
                </div>

                <!-- Sélecteur de Portée : Tous vs Vitrine vs Réserve -->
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
            </div>

            ${recs.length === 0 ? `
                <div style="padding:24px; background:var(--shadow-subtle); border-radius:8px; color:var(--text-grey); font-size:13px; text-align:center;">
                    ${t('roadmap.reroll.empty')}
                </div>
            ` : `
                <div class="roadmap-swaps-grid">
                    ${recs.map(rec => `
                        <div style="background:${rec.isFocus ? 'rgba(59,130,246,0.08)' : 'var(--bg-panel)'}; border:${rec.isFocus ? '1px solid rgba(59,130,246,0.4)' : '1px solid rgba(255,255,255,0)'}; border-radius:10px; padding:14px; display:flex; flex-direction:column; justify-content:space-between; gap:12px; box-sizing:border-box; min-width:0; height:100%;">
                            <!-- Ligne 1 : Perso + Build + Verdict -->
                            <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid var(--border-color); padding-bottom:8px; min-height:38px; box-sizing:border-box; gap:8px;">
                                <div data-action="open-character-showcase"
                                     data-char-nom="${rec.persoNom.replace(/"/g, '&quot;')}"
                                     role="button"
                                     tabindex="0"
                                     title="${t('roadmap.rankings.cardTooltip', rec.persoNom).replace(/"/g, '&quot;')}"
                                     style="display:flex; align-items:center; gap:8px; min-width:0; flex:1; cursor:pointer;">
                                    <img src="${rec.persoImage}" alt="${rec.persoNom}" style="width:34px; height:34px; border-radius:6px; background:var(--shadow-subtle); flex-shrink:0; border:${rec.isFocus ? '1px solid #60a5fa' : 'none'}; object-fit:cover; pointer-events:none;" onerror="this.src='/assets/simulator/icons/icon_unknown.webp'">
                                    <div style="min-width:0; flex:1; pointer-events:none;">
                                        <div style="display:flex; align-items:center; gap:6px;">
                                            <span style="font-size:13px; font-weight:normal; color:${rec.isFocus ? '#60a5fa' : 'var(--text-primary)'}; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                                                ${rec.persoNom}
                                            </span>
                                        </div>
                                        <div style="font-size:10px; color:var(--text-grey); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; min-height:13px;">
                                            ${rec.buildName || '&nbsp;'}
                                        </div>
                                    </div>
                                </div>

                                <span style="font-size:9px; font-weight:normal; padding:2px 7px; border-radius:4px; background:${rec.badgeBg}; color:${rec.badgeColor}; white-space:nowrap; flex-shrink:0;">
                                    ${rec.badgeText}
                                </span>
                            </div>

                            <!-- Ligne 2 : Détail de la pièce + Substats à verrouiller -->
                            <div style="display:flex; flex-direction:column; gap:8px; background:var(--shadow-subtle); padding:10px; border-radius:8px; flex:1; justify-content:center;">
                                <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                                    <div style="display:flex; align-items:center; gap:8px; min-width:0; flex:1;">
                                        ${rec.icon ? `<img src="${rec.icon}" alt="${rec.slotName}" style="width:28px; height:28px; border-radius:4px; background:var(--shadow-subtle); object-fit:contain; flex-shrink:0;" onerror="this.style.display='none'">` : ''}
                                        <div style="display:flex; flex-direction:column; min-width:0; flex:1;">
                                            <span style="font-size:12px; font-weight:normal; color:var(--text-primary); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                                                ${rec.slotName}
                                            </span>
                                            <span style="font-size:10px; color:var(--text-grey); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                                                ${rec.setName}
                                            </span>
                                        </div>
                                    </div>
                                    <div style="display:flex; flex-direction:column; align-items:flex-end; gap:1px; flex-shrink:0;">
                                        <div style="display:flex; align-items:center; gap:4px; white-space:nowrap;">
                                            <img src="${ICON_BASE_PATH}${ICON_MAP[rec.mainStatKey] || ICON_MAP['unknown']}" style="width:12px; height:12px; flex-shrink:0;" alt="">
                                            <span style="font-size:10.5px; color:var(--text-primary);">${rec.mainStatLabel}</span>
                                        </div>
                                        <span style="font-size:10.5px; color:${rec.curGradeColor};">${rec.curScore} (${rec.curGrade})</span>
                                    </div>
                                </div>

                                <div style="display:flex; flex-direction:column; gap:4px; font-size:11px;">
                                    <span style="color:var(--text-grey); font-size:10px;">${t('roadmap.reroll.lockSubstats')}</span>
                                    <div style="display:flex; align-items:center; gap:5px; flex-wrap:nowrap; overflow:hidden;">
                                        ${rec.targetSubs.map(sub => `
                                            <span style="background:var(--status-info-bg); color:var(--status-info); padding:2px 6px; border-radius:4px; font-size:10px; font-weight:normal; display:inline-flex; align-items:center; gap:3px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; min-width:0; max-width:50%;">
                                                <img src="${ICON_BASE_PATH}${ICON_MAP[sub.key] || ICON_MAP['unknown']}" style="width:10px; height:10px; flex-shrink:0;" alt="">
                                                <span style="overflow:hidden; text-overflow:ellipsis;">${sub.label}</span>
                                            </span>
                                        `).join('')}
                                    </div>
                                </div>
                            </div>

                            <!-- Ligne 3 : Jauges Potentiel & Risque -->
                            <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
                                <div style="display:flex; flex-direction:column; gap:3px;">
                                    <div style="display:flex; justify-content:space-between; font-size:10px; color:var(--text-grey);">
                                        <span>${t('analysis.s6.gainPotential')}</span>
                                        <span style="color:${rec.potential > 60 ? 'var(--status-success)' : 'var(--text-primary)'};">${rec.potential}%</span>
                                    </div>
                                    <div style="width:100%; height:4px; background:var(--shadow-subtle); border-radius:2px; overflow:hidden;">
                                        <div style="width:${rec.potential}%; height:100%; background:linear-gradient(90deg, #3b82f6, var(--status-success)); border-radius:2px;"></div>
                                    </div>
                                </div>
                                <div style="display:flex; flex-direction:column; gap:3px;">
                                    <div style="display:flex; justify-content:space-between; font-size:10px; color:var(--text-grey);">
                                        <span>${t('analysis.s6.lossRisk')}</span>
                                        <span style="color:${rec.risk > 60 ? 'var(--status-danger)' : 'var(--text-primary)'};">${rec.risk}%</span>
                                    </div>
                                    <div style="width:100%; height:4px; background:var(--shadow-subtle); border-radius:2px; overflow:hidden;">
                                        <div style="width:${rec.risk}%; height:100%; background:linear-gradient(90deg, var(--status-warning), var(--status-danger)); border-radius:2px;"></div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    `).join('')}
                </div>
            `}
        </div>
    `;
}
