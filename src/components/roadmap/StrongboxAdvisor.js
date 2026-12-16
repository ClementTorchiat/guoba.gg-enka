// src/components/roadmap/StrongboxAdvisor.js
import { t, LANG } from '../../scripts/i18n.js';
import { getArtifactTooltipAttrs, extractRelicSetId } from '../../scripts/enkaTooltips.js';
import STRONGBOX_SETS from '../../data/strongbox_sets.json';
import ARTIFACT_DOMAINS from '../../data/artifact_domains.json';
import { getSetIcon, getLocalizedSetName, evaluateCharacterNeedForSet, getSlotShortName, renderInlineSetBadge, getSavedTargetGrade } from './DomainPlanner.js';
import { getNonVitrineCharactersForSet } from './allCharactersSetData.js';

export function getStrongboxRecommendations(characters, focusCharNom = null, scope = 'priorities', targetGrade = getSavedTargetGrade()) {
    if (!characters || characters.length === 0) return [];

    const allowOptimized = (scope !== 'priorities');
    const setUsageMap = {};

    STRONGBOX_SETS.forEach(setKey => {
        const charsWithNeed = [];
        let isFocusTarget = false;
        let totalWeakCount = 0;

        characters.forEach(perso => {
            const need = evaluateCharacterNeedForSet(perso, setKey, allowOptimized, targetGrade);
            if (need) {
                const isFocus = focusCharNom && perso.nom === focusCharNom;
                if (isFocus) isFocusTarget = true;
                totalWeakCount += need.weakCount;

                const weakSlotLabels = need.weakSlotTypes.map(s => getSlotShortName(s));
                let label = '';
                if (need.status === 'optimized') {
                    label = t('roadmap.domains.optimized');
                } else if (need.status === 'incomplete') {
                    label = need.targetPieces === 2 ? t('roadmap.domains.need2p') : t('roadmap.domains.need4p');
                } else {
                    label = weakSlotLabels.length > 0
                        ? `${t('roadmap.domains.needPiece', need.weakCount)} (${weakSlotLabels.join(', ')})`
                        : t('roadmap.domains.needPiece', need.weakCount);
                }

                charsWithNeed.push({
                    nom: perso.nom,
                    image: perso.image ? perso.image.replace(/_Side_/g, '_').replace(/Side_/g, '') : '',
                    need,
                    label,
                    isFocus
                });
            }
        });

        // Si aucun personnage de la vitrine n'a de besoin réel pour ce set, on l'exclut totalement
        if (charsWithNeed.length === 0) return;

        const setName = getLocalizedSetName(setKey, characters);
        const setIcon = getSetIcon(setKey, characters);
        const setBadge = renderInlineSetBadge(setName, setIcon);

        // Trouver le donjon associé
        const associatedDomain = ARTIFACT_DOMAINS.find(d => d.sets.includes(setKey));
        const domainName = associatedDomain?.name?.[LANG] || associatedDomain?.name?.['en'] || associatedDomain?.name?.['fr'] || null;
        const otherSetKey = associatedDomain ? associatedDomain.sets.find(k => k !== setKey) : null;
        const otherSetName = otherSetKey ? getLocalizedSetName(otherSetKey, characters) : '';
        const otherSetIcon = otherSetKey ? getSetIcon(otherSetKey, characters) : null;

        // Analyser si le 2ème set du donjon est utile pour le compte
        let otherSetHasBeneficiaries = false;
        if (otherSetKey) {
            otherSetHasBeneficiaries = characters.some(p => evaluateCharacterNeedForSet(p, otherSetKey, false, targetGrade) !== null);
        }

        // Le 2ème set indésirable est affiché en rouge, sinon en vert
        const otherSetColor = otherSetHasBeneficiaries ? 'var(--status-success)' : 'var(--status-danger)';
        const otherSetBadge = otherSetKey ? renderInlineSetBadge(otherSetName, otherSetIcon, otherSetColor) : '';

        // Typologie et scoring d'opportunité de synthèse :
        // 1. Donjon Piège (autre set inutile) -> SYNTHÈSE PRIORITAIRE (+45 pts)
        // 2. Set de Boss du monde (pas de donjon) -> SYNTHÈSE PRIORITAIRE (+35 pts)
        // 3. Donjon doublement rentable -> OPTIONNEL / ALTERNATIVE (le farm donjon est déjà excellent)
        let priorityType = 'recommended';
        let priorityBadgeText = t('roadmap.strongbox.badge.recommended');
        let priorityColor = 'var(--status-success)';
        let priorityBg = 'var(--status-success-bg)';
        let explanationText = '';
        let boxScore = charsWithNeed.length * 10 + (totalWeakCount * 2);

        if (!associatedDomain) {
            priorityType = 'mustCraft';
            priorityBadgeText = t('roadmap.strongbox.badge.priority');
            priorityColor = 'var(--status-success)';
            priorityBg = 'var(--status-success-bg)';
            explanationText = t('roadmap.strongbox.reasonBoss', setBadge);
            boxScore += 35;
        } else if (!otherSetHasBeneficiaries) {
            priorityType = 'mustCraft';
            priorityBadgeText = t('roadmap.strongbox.badge.priority');
            priorityColor = 'var(--status-success)';
            priorityBg = 'var(--status-success-bg)';
            explanationText = t('roadmap.strongbox.reasonDeadDomain', otherSetBadge, domainName, setBadge);
            boxScore += 45; // Très forte incitation : évite 50% de perte en donjon
        } else {
            priorityType = 'alternative';
            priorityBadgeText = t('roadmap.strongbox.badge.alternative');
            priorityColor = 'var(--status-warning)';
            priorityBg = 'var(--status-warning-bg)';
            explanationText = t('roadmap.strongbox.reasonFarmableDomain', domainName, setBadge, otherSetBadge);
            boxScore -= 5;
        }

        if (isFocusTarget) {
            boxScore += 100;
        }

        setUsageMap[setKey] = {
            setKey,
            setName,
            icon: setIcon,
            domainName,
            otherSetKey,
            otherSetName,
            otherSetHasBeneficiaries,
            priorityType,
            priorityBadgeText,
            priorityColor,
            priorityBg,
            explanationText,
            chars: charsWithNeed,
            isFocusTarget,
            boxScore
        };
    });

    const recommendations = Object.values(setUsageMap);

    // Tri : priorité au plus haut score d'opportunité de synthèse
    recommendations.sort((a, b) => b.boxScore - a.boxScore);

    return recommendations;
}

export function renderStrongboxAdvisorInner(
    characters,
    focusCharNom = null,
    scope = (typeof window !== 'undefined' ? (window.roadmapStrongboxScope || 'priorities') : 'priorities'),
    targetGrade = getSavedTargetGrade()
) {
    const recs = getStrongboxRecommendations(characters, focusCharNom, scope, targetGrade);
    const showAllChars = (scope === 'all');

    return `
            <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:12px;">
                <div>
                    <div style="display:flex; align-items:center; gap:8px;">
                        <h3 style="font-size:24px; font-weight:normal; color:var(--text-primary); margin:0;">${t('roadmap.strongbox.title')}</h3>
                    </div>
                    <p style="font-size:12px; color:var(--text-grey); margin:4px 0 0 0;">${t('roadmap.strongbox.desc')}</p>
                </div>
                <!-- Sélecteur de portée : Priorités vs Vitrine vs Tous les persos -->
                <div class="roadmap-segmented-group">
                    <button data-action="set-strongbox-scope" 
                            data-scope="priorities" 
                            type="button" 
                            class="roadmap-segmented-item ${scope === 'priorities' ? 'active' : ''}">
                        <span>${t('roadmap.scope.priorities')}</span>
                    </button>
                    <button data-action="set-strongbox-scope" 
                            data-scope="showcase" 
                            type="button" 
                            class="roadmap-segmented-item ${scope === 'showcase' ? 'active' : ''}">
                        <span>${t('roadmap.scope.showcase')}</span>
                    </button>
                    <button data-action="set-strongbox-scope" 
                            data-scope="all" 
                            type="button" 
                            class="roadmap-segmented-item ${scope === 'all' ? 'active' : ''}">
                        <span>${t('roadmap.scope.allChars')}</span>
                    </button>
                </div>
            </div>

            ${recs.length === 0 ? `
                <div style="padding:16px; background:var(--shadow-subtle); border:1px dashed var(--divider-subtle); border-radius:8px; color:var(--text-grey); font-size:13px; text-align:center; flex-grow: 1;">
                    ${t('roadmap.strongbox.empty', targetGrade)}
                </div>
            ` : `
                <div style="display:flex; flex-direction:column; gap:12px; flex-grow: 1;">
                    ${recs.slice(0, 4).map(rec => {
        const nonVitrine = showAllChars ? getNonVitrineCharactersForSet(rec.setKey, characters) : [];

        return `
                            <div${rec.isFocusTarget ? ' class="roadmap-focus-active"' : ''} style="background:${rec.isFocusTarget ? 'var(--focus-bg)' : 'var(--bg-panel)'}; border:${rec.isFocusTarget ? '1px solid var(--focus-border)' : 'none'}; border-radius:10px; padding:14px; display:flex; flex-direction:column; gap:10px; position:relative; flex-grow: 1;">
                                <div style="display:flex; justify-content:space-between; align-items:center;">
                                    ${(() => {
            const setAttrs = getArtifactTooltipAttrs(extractRelicSetId(rec.icon), 'EQUIP_BRACER', null, 5);
            return `<div class="${setAttrs ? 'enka-tooltip-trigger' : ''}" ${setAttrs} style="display:inline-flex; align-items:center; gap:8px;">
                                        ${rec.icon ? `<img src="${rec.icon}" alt="${rec.setName}" style="width:22px; height:22px; border-radius:4px; object-fit:contain; background:var(--shadow-subtle);" onerror="this.style.display='none'">` : ''}
                                        <span style="font-size:13px; font-weight:normal; color:var(--text-primary);">
                                            ${rec.setName}
                                        </span>
                                    </div>`;
        })()}
                                    <div style="display:flex; align-items:center; gap:4px;">
                                        ${rec.isFocusTarget ? `
                                            <span style="font-size:9px; font-weight:normal; padding:1px 6px; border-radius:4px; background:var(--focus-bg-pill); color:var(--focus-text); border:none; white-space:nowrap;">
                                                ${t('roadmap.focus.strongboxPriority')}
                                            </span>
                                        ` : ''}
                                        <span style="font-size:9px; font-weight:normal; padding:1px 6px; border-radius:4px; background:${rec.priorityBg}; color:${rec.priorityColor}; border:none; white-space:nowrap;">
                                            ${rec.priorityBadgeText}
                                        </span>
                                    </div>
                                </div>

                                <!-- Note explicative informative -->
                                <div style="font-size:11px; color:var(--text-grey); background:var(--shadow-subtle); padding:7px 11px; border-radius:6px; line-height:1.5;">
                                    ${rec.explanationText}
                                </div>

                                <div>
                                    <div style="font-size:11px; color:var(--text-grey); margin-bottom:6px;">${t('roadmap.strongbox.targetChars')}</div>
                                    <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                                        ${rec.chars.map(c => `
                                            <div data-action="open-character-showcase"
                                                 data-char-nom="${c.nom.replace(/"/g, '&quot;')}"
                                                 role="button"
                                                 tabindex="0"
                                                 style="display:flex; align-items:center; gap:5px; background:${c.isFocus ? 'var(--focus-bg-soft)' : 'var(--shadow-subtle)'}; padding:3px 7px 3px 3px; border-radius:6px; border:${c.isFocus ? '1px solid var(--focus-accent)' : 'none'}; cursor:pointer; transition:transform 0.15s ease;"
                                                 onmouseenter="window.showTargetPieceTooltip && window.showTargetPieceTooltip(this, '${c.nom.replace(/'/g, "\\'")}', '${rec.setKey}')"
                                                 onmouseleave="window.scheduleHideTargetPieceTooltip && window.scheduleHideTargetPieceTooltip()">
                                                <img src="${c.image}" alt="${c.nom}" style="width:24px; height:24px; border-radius:4px; background:var(--shadow-subtle);" onerror="this.src='/assets/simulator/icons/icon_unknown.webp'">
                                                <div style="display:flex; flex-direction:column; line-height:1.15;">
                                                    <span style="font-size:11px; color:${c.isFocus ? 'var(--focus-text)' : 'var(--text-primary)'}; font-weight:normal;">${c.nom}</span>
                                                    <span style="font-size:9px; color:${c.need?.status === 'optimized' ? 'var(--status-success)' : (c.need?.status === 'incomplete' ? 'var(--status-info)' : 'var(--text-grey)')}; font-weight:${c.need?.status === 'optimized' ? '500' : 'normal'};">${c.label}</span>
                                                </div>
                                            </div>
                                        `).join('')}
                                        ${nonVitrine.map(c => {
            const cName = (LANG === 'fr' ? c.nom : (c.enName || c.nom));
            return `
                                            <div style="display:flex; align-items:center; gap:5px; background:var(--shadow-subtle); padding:3px 7px 3px 3px; border-radius:6px; border:1px dashed var(--divider-subtle); opacity:0.6; filter:grayscale(20%); cursor:pointer; transition:transform 0.15s ease;"
                                                 onmouseenter="window.showTargetPieceTooltip && window.showTargetPieceTooltip(this, '${c.nom.replace(/'/g, "\\'")}', '${rec.setKey}')"
                                                 onmouseleave="window.scheduleHideTargetPieceTooltip && window.scheduleHideTargetPieceTooltip()">
                                                <img src="${c.image}" alt="${cName}" style="width:24px; height:24px; border-radius:4px; background:var(--shadow-subtle);" onerror="this.src='/assets/simulator/icons/icon_unknown.webp'">
                                                <div style="display:flex; flex-direction:column; line-height:1.15;">
                                                    <span style="font-size:11px; color:var(--text-grey); font-weight:normal;">${cName}</span>
                                                    <span style="font-size:9px; color:var(--text-grey);">${t('roadmap.outsideShowcase')}</span>
                                                </div>
                                            </div>
                                        `;
        }).join('')}
                                    </div>
                                </div>
                            </div>
                        `;
    }).join('')}
                </div>
            `}
    `;
}

export function renderStrongboxAdvisor(
    characters,
    focusCharNom = null,
    scope = (typeof window !== 'undefined' ? (window.roadmapStrongboxScope || 'priorities') : 'priorities'),
    targetGrade = getSavedTargetGrade()
) {
    return `
        <div id="roadmap-strongbox-advisor" class="roadmap-card" style="display:flex; flex-direction:column; gap:16px; height: 100%; box-sizing: border-box;">
            ${renderStrongboxAdvisorInner(characters, focusCharNom, scope, targetGrade)}
        </div>
    `;
}
