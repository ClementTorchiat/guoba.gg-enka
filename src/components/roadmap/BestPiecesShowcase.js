// src/components/roadmap/BestPiecesShowcase.js
import { t } from '../../scripts/i18n.js';
import { ICON_MAP } from '../../scripts/icons.js';
import { getLocalizedSetName } from './DomainPlanner.js';
import { getArtifactTooltipAttrs, extractRelicSetId } from '../../scripts/enkaTooltips.js';

export function getTopArtifacts(characters, mode = 'cv', focusCharNom = null) {
    if (!characters || characters.length === 0) return [];

    const allPieces = [];

    characters.forEach(perso => {
        const isFocusPerso = focusCharNom && perso.nom === focusCharNom;
        const buildName = perso.activeBuild?.name || perso.charConfig?.buildName || '';

        (perso.artefacts || []).forEach(art => {
            const score = art.score || 0;
            const mainKey = art.mainStat?.key || 'unknown';

            let critRate = 0;
            let critDmg = 0;

            (art.subStats || []).forEach(sub => {
                if (sub.key === 'critRate_') critRate = sub.value;
                if (sub.key === 'critDMG_') critDmg = sub.value;
            });

            // Calculate CV
            const cv = (critRate * 2) + critDmg;

            allPieces.push({
                persoNom: perso.nom,
                persoImage: perso.image ? perso.image.replace(/_Side_/g, '_').replace(/Side_/g, '') : '',
                buildName,
                type: art.type,
                typeName: t('artifact.' + art.type),
                setId: art.setId || extractRelicSetId(art.icon),
                equippedSetCount: perso.setsCounter?.[art.setKey] || 0,
                stars: art.stars || 5,
                setName: art.setName || getLocalizedSetName(art.setKey, characters) || '',
                icon: art.icon, // If artifact has an icon
                mainStatKey: mainKey,
                mainStatLabel: t('stat.' + mainKey) || art.mainStat?.label || mainKey,
                score,
                grade: art.grade?.letter || '?',
                gradeColor: art.grade?.color || '#aaa',
                cv: parseFloat(cv.toFixed(1)),
                critRate: parseFloat(critRate.toFixed(1)),
                critDmg: parseFloat(critDmg.toFixed(1)),
                isFocus: isFocusPerso
            });
        });
    });

    if (mode === 'cv') {
        allPieces.sort((a, b) => b.cv - a.cv);
    } else {
        allPieces.sort((a, b) => b.score - a.score);
    }

    return allPieces.slice(0, 6);
}

export function renderBestPiecesShowcase(characters, focusCharNom = null, mode = (typeof window !== 'undefined' ? window.roadmapBestPiecesMode || 'score' : 'score')) {
    const topPieces = getTopArtifacts(characters, mode, focusCharNom);
    const ICON_BASE_PATH = "/assets/simulator/icons/";

    return `
        <div class="roadmap-card" style="display:flex; flex-direction:column; gap:16px;">
            <div>
                <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:12px;">
                    <div>
                        <div style="display:flex; align-items:center; gap:8px;">
                            <h3 style="font-size:24px; font-weight:normal; color:var(--text-primary); margin:0;">${t('roadmap.best.title')}</h3>
                        </div>
                        <p style="font-size:12px; color:var(--text-grey); margin:4px 0 0 0;">${t('roadmap.best.desc')}</p>
                    </div>
                    <!-- Sélecteur CV / Score -->
                    <div class="roadmap-segmented-group">
                        <button data-action="set-best-pieces-mode"
                                data-mode="score"
                                type="button"
                                class="roadmap-segmented-item ${mode === 'score' ? 'active' : ''}">
                            <span>${t('roadmap.best.modeScore')}</span>
                        </button>
                        <button data-action="set-best-pieces-mode"
                                data-mode="cv"
                                type="button"
                                class="roadmap-segmented-item ${mode === 'cv' ? 'active' : ''}">
                            <span>${t('roadmap.best.modeCV')}</span>
                        </button>
                    </div>
                </div>
            </div>

            ${topPieces.length === 0 ? `
                <div style="padding:16px; background:var(--shadow-subtle); border:1px dashed var(--divider-subtle); border-radius:8px; color:var(--text-grey); font-size:13px; text-align:center;">
                    ${t('roadmap.best.empty')}
                </div>
            ` : `                <div style="display:flex; flex-direction:column; gap:10px;">
                    ${topPieces.map((p, index) => {
        const rankColor = index === 0 ? '#f59e0b' : index === 1 ? '#cbd5e1' : index === 2 ? '#b45309' : 'var(--text-grey)';
        const rankBg = index === 0 ? 'rgba(245,158,11,0.15)' : index === 1 ? 'rgba(203,213,225,0.15)' : index === 2 ? 'rgba(180,83,9,0.15)' : 'transparent';
        const artAttrs = getArtifactTooltipAttrs(p.setId, p.type, p.equippedSetCount, p.stars);
        const cardTitleText = t('roadmap.rankings.cardTooltip', p.persoNom).replace(/"/g, '&quot;');
        return `
                        <div data-action="open-character-showcase"
                             data-char-nom="${p.persoNom.replace(/"/g, '&quot;')}"
                             role="button"
                             tabindex="0"
                             ${artAttrs ? `aria-label="${cardTitleText}"` : `title="${cardTitleText}"`}
                             class="roadmap-piece-row${p.isFocus ? ' roadmap-focus-active' : ''}"
                             style="display:flex; justify-content:space-between; align-items:center; padding:12px 14px; background:${p.isFocus ? 'var(--focus-bg)' : 'var(--bg-panel)'}; border:${p.isFocus ? '1px solid var(--focus-border-subtle)' : '1px solid rgba(255,255,255,0)'}; border-radius:8px; gap:12px; min-height:72px; box-sizing:border-box; cursor:pointer;">
                            <div class="roadmap-piece-left${artAttrs ? ' enka-tooltip-trigger' : ''}" ${artAttrs} style="display:flex; align-items:center; gap:10px; min-width:0; flex:1;">
                                ${p.icon ? `<img src="${p.icon}" alt="${p.typeName}" style="width:34px; height:34px; border-radius:4px; object-fit:contain; flex-shrink:0; background:var(--shadow-subtle);">` : ''}
                                <div style="display:flex; flex-direction:column; min-width:0; flex:1;">
                                    <div style="display:flex; align-items:center; gap:6px; min-width:0;">
                                        <span style="font-size:13px; font-weight:normal; color:var(--text-primary); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${p.typeName}</span>
                                    </div>
                                    <div style="display:flex; align-items:center; gap:4px; margin-top:2px; min-width:0;">
                                        <span style="font-size:11px; color:var(--text-grey); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${p.setName}</span>
                                    </div>
                                    <div class="roadmap-piece-meta" style="display:flex; align-items:center; gap:6px; margin-top:3px; min-width:0; font-size:11px;">
                                        <img src="${p.persoImage}" style="width:16px; height:16px; border-radius:2px; background:var(--shadow-subtle); flex-shrink:0;">
                                        <span style="font-weight:normal; color:${p.isFocus ? 'var(--focus-text)' : 'var(--text-primary)'}; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:130px;" title="${p.persoNom}">${p.persoNom}</span>
                                        <span style="color:var(--text-grey); flex-shrink:0;">•</span>
                                        <div style="display:flex; align-items:center; gap:3px; min-width:0; flex-shrink:1;">
                                            <img src="${ICON_BASE_PATH}${ICON_MAP[p.mainStatKey] || ICON_MAP['unknown']}" style="width:12px; height:12px; flex-shrink:0;" alt="">
                                            <span style="color:var(--text-primary); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${p.mainStatLabel}">${p.mainStatLabel}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <!-- Value (Score or CV) -->
                            <div class="roadmap-piece-right" style="display:flex; flex-direction:column; align-items:flex-end; gap:2px; flex-shrink:0;">
                                ${mode === 'cv' ? `
                                    <div style="font-size:16px; font-weight:normal; color:#f59e0b; text-align:right; white-space:nowrap;">
                                        ${p.cv} <span style="font-size:11px; color:#fbbf24; font-weight:normal;">CV</span>
                                    </div>
                                    <div style="font-size:10px; color:var(--text-grey); display:flex; gap:6px; white-space:nowrap;">
                                        <span>CR: ${p.critRate}%</span>
                                        <span>CD: ${p.critDmg}%</span>
                                    </div>
                                ` : `
                                    <div style="min-width:60px; text-align:right; white-space:nowrap;">
                                        <span style="font-size:16px; font-weight:normal; color:${p.gradeColor};">${p.score}</span>
                                        <span style="font-size:11px; color:${p.gradeColor};">(${p.grade})</span>
                                    </div>
                                `}
                            </div>

                        </div>
                    `;
    }).join('')}
                </div>
            `}
        </div>
    `;
}
