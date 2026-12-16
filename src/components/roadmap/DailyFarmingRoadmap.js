// src/components/roadmap/DailyFarmingRoadmap.js
import { t, LANG } from '../../scripts/i18n.js';
import { getWeaponTooltipAttrs, getTalentTooltipAttrs } from '../../scripts/enkaTooltips.js';
import { getWeeklyFarmingSchedule, getLocalizedItemName, calculateCharacterAscensionCost, ASCENSION_LEVEL_LABELS } from './farmingEngine.js';
import { getEndgameCyclesInfo, detectActiveServer } from '../../scripts/genshinTime.js';

const ENKA_CDN = 'https://enka.network/ui/';
const YATTA_CDN = 'https://gi.yatta.moe/assets/UI/';

export function formatMora(num) {
    if (!num) return '0';
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return Math.round(num / 1000) + 'k';
    return num.toLocaleString();
}

/**
 * Génère le tag HTML pour une icône de matériau avec fallback automatique vers yatta.moe si Enka renvoie 404.
 */
export function getItemIconHtml(iconOrObj, label = '', style = 'width:20px; height:20px; object-fit:contain; flex-shrink:0;') {
    if (!iconOrObj) return '';
    const raw = typeof iconOrObj === 'object' ? (iconOrObj.icon || iconOrObj.id) : iconOrObj;
    if (!raw) return '';
    let clean = String(raw).replace('.png', '').trim();
    if (/^\d+$/.test(clean)) {
        clean = `UI_ItemIcon_${clean}`;
    }
    const isFullUrl = clean.startsWith('http');
    const primaryUrl = isFullUrl ? clean : `${ENKA_CDN}${clean}.png`;
    const fallbackUrl = isFullUrl ? '' : `${YATTA_CDN}${clean}.png`;

    return `<img src="${primaryUrl}" alt="${label}" title="${label}" style="${style}" onerror="${fallbackUrl ? `if(!this.dataset.fb){this.dataset.fb='1'; this.src='${fallbackUrl}';}else{this.style.display='none';}` : `this.style.display='none';`}">`;
}

/**
 * Rendu d'une pilule de matériau avec son icône officielle et son compte requis.
 */
export function renderMaterialPill(iconName, count, label = '', rarityColor = 'var(--text-primary)') {
    if (count !== '' && count !== null && count !== undefined && count <= 0) return '';
    const imgHtml = getItemIconHtml(iconName, label, 'width:20px; height:20px; object-fit:contain; flex-shrink:0;');

    return `
        <div style="display:inline-flex; align-items:center; gap:5px; background:var(--shadow-subtle); border:none; padding:3px 7px 3px 5px; border-radius:6px;" title="${label}">
            ${imgHtml}
            ${count ? `<span style="font-size:11px; font-weight:normal; color:${rarityColor}; line-height:1;">${count}</span>` : ''}
        </div>
    `;
}

/**
 * Rendu d'une carte de personnage avec l'ensemble de ses besoins d'aptitudes pour le jour sélectionné.
 */
export function renderCharacterFarmingCard(charData) {
    const rot = charData.bookRotation;
    const items = rot?.items || {};
    const cost = charData.totalCost || {};
    const hasLocked = charData.hasLockedTalents;

    return `
        <div style="background:var(--shadow-subtle); border:none; border-radius:8px; padding:6px; display:flex; flex-direction:column; gap:10px; transition:all 0.2s ease;">
            <!-- Header Personnage -->
            <div data-action="open-character-showcase"
                 data-char-nom="${charData.charNom.replace(/"/g, '&quot;')}"
                 role="button"
                 tabindex="0"
                 title="${t('roadmap.rankings.cardTooltip', charData.charNom).replace(/"/g, '&quot;')}"
                 style="display:flex; justify-content:space-between; align-items:center; gap:10px; cursor:pointer;">
                <div style="display:flex; align-items:center; gap:10px; min-width:0; pointer-events:none;">
                    <img src="${charData.charAvatar}" alt="${charData.charNom}" style="width:40px; height:40px; border-radius:8px; background:var(--shadow-subtle); object-fit:cover; flex-shrink:0; border:none;">
                    <div style="min-width:0;">
                        <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                            <span style="font-size:13px; font-weight:normal; color:var(--text-primary); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${charData.charNom}</span>
                            ${charData.isFocus ? `<span style="font-size:9px; background:var(--accent-blue); color:#fff; padding:1px 5px; border-radius:4px; font-weight:normal; text-transform:uppercase;">Focus</span>` : ''}
                            ${hasLocked ? `<span style="font-size:9px; background:var(--status-info-bg); color:var(--status-info); padding:1px 6px; border-radius:4px; font-weight:normal; display:inline-flex; align-items:center; gap:3px;" title="${t('roadmap.farming.preFarmingTooltip')}">${t('roadmap.farming.preFarmingBadge')}</span>` : ''}
                        </div>
                        <div style="font-size:11px; color:var(--text-grey); display:flex; align-items:center; gap:5px; margin-top:2px;">
                            <div style="display:inline-flex; align-items:center; gap:4px;">
                                ${getItemIconHtml(items.philosophy?.icon || items.guide?.icon || items.teachings?.icon, getLocalizedItemName(rot?.name), 'width:14px; height:14px; object-fit:contain; flex-shrink:0;')}
                                <span>${getLocalizedItemName(rot?.name)}</span>
                            </div>
                            <span>•</span>
                            <span style="color:var(--status-success); font-weight:normal;">${t('roadmap.farming.resinCount', cost.estimatedResin || 0)}</span>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Liste des aptitudes en retard -->
            <div style="display:flex; flex-direction:column; gap:6px; background:var(--shadow-subtle); padding:8px 10px; border-radius:6px; border:none;">
                ${(charData.talentGaps || []).map(gap => {
        const talentAttrs = getTalentTooltipAttrs({ id: charData.persoId, skillDepotId: charData.skillDepotId }, gap.talentIndex, gap.currentLvl);
        return `
                    <div class="${talentAttrs ? 'enka-tooltip-trigger' : ''}" ${talentAttrs} style="display:flex; justify-content:space-between; align-items:center; gap:8px; font-size:11px;">
                        <div style="display:flex; align-items:center; gap:6px; min-width:0; flex-wrap:wrap;">
                            ${gap.talentIcon ? `<img src="${gap.talentIcon}" alt="" style="width:16px; height:16px; object-fit:contain; flex-shrink:0; border-radius:3px; background:var(--shadow-subtle);">` : ''}
                            <span style="color:var(--text-primary); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${gap.talentLabel}</span>
                            ${gap.isLocked ? `
                                <span style="font-size:9px; font-family:sans-serif; background:var(--status-info-bg); color:var(--status-info); padding:1px 5px; border-radius:4px; display:inline-flex; align-items:center; gap:3px; flex-shrink:0;" title="${t('roadmap.farming.ascensionRequiredTooltip', gap.requiredAsc, gap.requiredCharLvlLabel)}">
                                    ${t('roadmap.farming.ascensionRequiredShort', gap.requiredAsc)}
                                </span>
                            ` : ''}
                        </div>
                        <div style="display:flex; align-items:center; gap:4px; flex-shrink:0;">
                            <span style="color:var(--text-grey);">${t('ui.char.level', gap.currentLvl)}</span>
                            <span style="color:var(--text-grey);">➔</span>
                            <span style="color:var(--status-success); font-weight:normal;">${t('ui.char.level', gap.targetLvl)}</span>
                        </div>
                    </div>
                `;
    }).join('')}
            </div>

            <!-- Encadré Pré-farming si des talents sont bloqués par l'élévation -->
            ${hasLocked ? `
                <div style="background:var(--status-info-bg); border-radius:6px; padding:8px 10px; display:flex; flex-direction:column; gap:6px;">
                    <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:6px; font-size:11px;">
                        <div style="display:flex; align-items:center; gap:5px; color:var(--status-info);">
                            <span>${t('roadmap.farming.ascensionNotice', charData.charNom, charData.currentLvl, charData.currentAsc)}</span>
                        </div>
                        <span style="color:var(--text-grey); font-size:10px;">${t('roadmap.farming.ascensionTargetInfo', charData.maxRequiredAsc, charData.maxRequiredAscLabel || ASCENSION_LEVEL_LABELS[charData.maxRequiredAsc] || '80/90')}</span>
                    </div>
                    ${(charData.worldBoss || charData.specialty) ? `
                        <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap; padding-top:2px;">
                            <span style="font-size:10px; color:var(--text-grey);">${t('roadmap.farming.toUnlockAscendWith')} :</span>
                            ${charData.worldBoss?.icon ? `
                                <div style="display:inline-flex; align-items:center; gap:5px; background:var(--shadow-subtle); padding:2px 7px; border-radius:4px;" title="${getLocalizedItemName(charData.worldBoss.name)}">
                                    ${getItemIconHtml(charData.worldBoss.icon, getLocalizedItemName(charData.worldBoss.name), 'width:16px; height:16px; object-fit:contain;')}
                                    <span style="font-size:10px; color:var(--text-primary); white-space:nowrap;">
                                        ${(charData.ascensionCost?.boss > 0) ? `<strong style="color:var(--text-always-white); font-weight:normal;">${charData.ascensionCost.boss}</strong> ` : ''}${getLocalizedItemName(charData.worldBoss.name)}
                                    </span>
                                </div>
                            ` : ''}
                            ${charData.specialty?.icon ? `
                                <div style="display:inline-flex; align-items:center; gap:5px; background:var(--shadow-subtle); padding:2px 7px; border-radius:4px;" title="${getLocalizedItemName(charData.specialty.name)}">
                                    ${getItemIconHtml(charData.specialty.icon, getLocalizedItemName(charData.specialty.name), 'width:16px; height:16px; object-fit:contain;')}
                                    <span style="font-size:10px; color:var(--text-primary); white-space:nowrap;">
                                        ${(charData.ascensionCost?.specialty > 0) ? `<strong style="color:var(--text-always-white); font-weight:normal;">${charData.ascensionCost.specialty}</strong> ` : ''}${getLocalizedItemName(charData.specialty.name)}
                                    </span>
                                </div>
                            ` : ''}
                        </div>
                    ` : ''}
                </div>
            ` : ''}

            <!-- Matériaux réels requis avec icônes officielles -->
            <div style="display:flex; flex-wrap:wrap; align-items:center; gap:6px; padding-top:2px;">
                ${renderMaterialPill(items.teachings?.icon, cost.teachings, getLocalizedItemName(items.teachings?.name), 'var(--rarity-2)')}
                ${renderMaterialPill(items.guide?.icon, cost.guides, getLocalizedItemName(items.guide?.name), 'var(--rarity-3)')}
                ${renderMaterialPill(items.philosophy?.icon, cost.philosophies, getLocalizedItemName(items.philosophy?.name), 'var(--rarity-4)')}
                ${renderMaterialPill(charData.weeklyBoss?.icon, cost.weeklyBoss, getLocalizedItemName(charData.weeklyBoss?.name), 'var(--rarity-5)')}
                ${cost.crown > 0 ? renderMaterialPill('UI_ItemIcon_104319', cost.crown, t('roadmap.farming.crownOfInsight'), 'var(--rarity-5)') : ''}
                ${cost.mora > 0 ? renderMaterialPill('UI_ItemIcon_202', formatMora(cost.mora), t('roadmap.farming.mora'), 'var(--status-info)') : ''}
            </div>
        </div>
    `;
}

/**
 * Rendu d'une carte d'arme avec l'ensemble de ses besoins d'élévation pour le jour sélectionné.
 */
export function renderWeaponFarmingCard(weaponData) {
    const rot = weaponData.weaponRotation;
    const items = rot?.items || {};
    const cost = weaponData.totalCost || {};

    const repMat = items.gold || items.purple || items.blue || items.green;
    const weaponAttrs = getWeaponTooltipAttrs(weaponData.weaponObj);
    const headerTitleText = t('roadmap.rankings.cardTooltip', weaponData.charNom).replace(/"/g, '&quot;');
    const headerLabelAttr = weaponAttrs ? `aria-label="${headerTitleText}"` : `title="${headerTitleText}"`;

    return `
        <div style="background:var(--shadow-subtle); border:none; border-radius:8px; padding:6px; display:flex; flex-direction:column; gap:10px; transition:all 0.2s ease;">
            <!-- Header Arme -->
            <div data-action="open-character-showcase"
                 data-char-nom="${weaponData.charNom.replace(/"/g, '&quot;')}"
                 role="button"
                 tabindex="0"
                 ${weaponAttrs}
                 ${headerLabelAttr}
                 style="display:flex; justify-content:space-between; align-items:center; gap:10px; cursor:pointer;">
                <div style="display:flex; align-items:center; gap:10px; min-width:0; pointer-events:none;">
                    <img src="${weaponData.weaponIcon}" alt="${weaponData.weaponName}" style="width:40px; height:40px; border-radius:8px; background:var(--shadow-subtle); object-fit:contain; flex-shrink:0; border:none;">
                    <div style="min-width:0;">
                        <div style="display:flex; align-items:center; gap:6px;">
                            <span style="font-size:13px; font-weight:normal; color:var(--text-primary); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${weaponData.weaponName}</span>
                            <span style="font-size:10px; color:var(--rarity-5); font-weight:normal;">${weaponData.rarity}★</span>
                            ${weaponData.isFocus ? `<span style="font-size:9px; background:var(--accent-blue); color:#fff; padding:1px 5px; border-radius:4px; font-weight:normal; text-transform:uppercase;">Focus</span>` : ''}
                        </div>
                        <div style="font-size:11px; color:var(--text-grey); display:flex; align-items:center; gap:5px; margin-top:2px; flex-wrap:wrap;">
                            <div style="display:inline-flex; align-items:center; gap:4px;">
                                ${weaponData.charAvatar ? `<img src="${weaponData.charAvatar}" alt="" style="width:14px; height:14px; border-radius:50%; object-fit:cover;">` : ''}
                                <span>${weaponData.charNom}</span>
                            </div>
                            <span>•</span>
                            <div style="display:inline-flex; align-items:center; gap:4px;">
                                ${repMat?.icon ? getItemIconHtml(repMat.icon, getLocalizedItemName(rot?.name), 'width:14px; height:14px; object-fit:contain; flex-shrink:0;') : ''}
                                <span>${getLocalizedItemName(rot?.name)}</span>
                            </div>
                            <span>•</span>
                            <span style="color:var(--status-success); font-weight:normal;">${t('roadmap.farming.resinCount', cost.estimatedResin || 0)}</span>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Niveau en retard -->
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; font-size:11px; background:var(--shadow-subtle); padding:8px 10px; border-radius:6px; border:none;">
                <span style="color:var(--text-grey);">${t('roadmap.farming.weaponElevation')}</span>
                <div style="display:flex; align-items:center; gap:4px;">
                    <span style="color:var(--text-grey);">${t('ui.char.level', weaponData.currentLvl)} (${weaponData.currentAsc}★)</span>
                    <span style="color:var(--text-grey);">➔</span>
                    <span style="color:var(--status-success); font-weight:normal;">${t('ui.char.level', weaponData.targetLvl)} (${weaponData.targetAsc}★)</span>
                </div>
            </div>

            <!-- Matériaux réels requis avec icônes officielles -->
            <div style="display:flex; flex-wrap:wrap; align-items:center; gap:6px; padding-top:2px;">
                ${renderMaterialPill(items.green?.icon, cost.green, getLocalizedItemName(items.green?.name), 'var(--rarity-2)')}
                ${renderMaterialPill(items.blue?.icon, cost.blue, getLocalizedItemName(items.blue?.name), 'var(--rarity-3)')}
                ${renderMaterialPill(items.purple?.icon, cost.purple, getLocalizedItemName(items.purple?.name), 'var(--rarity-4)')}
                ${renderMaterialPill(items.gold?.icon, cost.gold, getLocalizedItemName(items.gold?.name), 'var(--rarity-5)')}
                ${cost.mora > 0 ? renderMaterialPill('UI_ItemIcon_202', formatMora(cost.mora), t('roadmap.farming.mora'), 'var(--status-info)') : ''}
            </div>
        </div>
    `;
}

/**
 * Rendu d'une journée spécifique (par exemple Lundi, Mardi, ou Dimanche).
 */
function renderSingleDaySchedule(daySchedule, allCharactersWithNeeds = [], allWeaponsWithNeeds = [], schedule = null, cycles = null) {
    const domains = daySchedule.domains || [];
    const isSunday = daySchedule.isSunday;

    if (domains.length === 0) {
        const charactersNeedingAscension = schedule?.charactersNeedingAscension || allCharactersWithNeeds.filter(p => p.needsAscension);

        return `
            <div style="background:var(--bg-panel); border:none; border-radius:8px; padding:16px; display:flex; flex-direction:column; gap:14px;">
                <!-- En-tête Journée Libre (style unifié aux cartes de donjon) -->
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
                    <div style="display:flex; align-items:center; gap:8px;">
                        <span style="font-size:13px; font-weight:normal; color:var(--text-primary);">${t('roadmap.farming.freeDayTitle')}</span>
                    </div>
                </div>

                ${cycles?.stygian?.isBonusActive ? `
                    <div style="background: rgba(139, 45, 139, 0.4); border-radius: 6px; padding: 8px 12px; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px; width: fit-content; max-width: 100%; box-sizing: border-box;">
                        <div style="display:flex; align-items:center; gap:8px; min-width: 0;">
                            <img src="/assets/endgame/disturbance_outbreak.png" alt="" style="width:32px; height:32px; object-fit:contain; flex-shrink:0;">
                            <span style="font-size:12px; color:#fef08a;">${t('home.stygianBonusDesc')}</span>
                        </div>
                        <span style="font-size:10px; color: var(--text-always-white); background: rgba(139, 45, 139, 0.6); border: 1px solid var(--border-subtle); padding:1px 6px; border-radius:4px; white-space:nowrap;">
                            ${t('home.remainingTime', cycles.stygian.bonusDaysLeft, cycles.stygian.bonusHoursLeft)}
                        </span>
                    </div>
                ` : ''}

                <p style="font-size:12px; color:var(--text-grey); margin:0; line-height:1.5;">
                    ${charactersNeedingAscension.length > 0
                ? t('roadmap.farming.freeDayDesc')
                : t('roadmap.farming.freeDayDescNoMats')
            }
                </p>

                <!-- Section Boss & Spécialités si des personnages ont besoin d'élévation -->
                ${charactersNeedingAscension.length > 0 ? `
                    <div style="display:flex; flex-direction:column; gap:10px; padding-top:4px;">
                        <span style="font-size:11px; text-transform:uppercase; letter-spacing:0.8px; color:var(--text-grey); font-weight:normal;">
                            ${t('roadmap.farming.worldMatsTitle')}
                        </span>
                        <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(min(100%, 420px), 1fr)); gap:12px;">
                            ${charactersNeedingAscension.map(c => {
                const ascCost = c.recommendedAscensionCost || c.fullAscensionCost || c.ascensionCost || (typeof calculateCharacterAscensionCost === 'function' ? calculateCharacterAscensionCost(c.currentAsc, c.targetAsc || 6) : null);
                const bossCount = ascCost?.boss || 0;
                const specCount = ascCost?.specialty || 0;

                return `
                                <div style="background:var(--shadow-subtle); border:none; border-radius:8px; padding:12px 14px; display:flex; justify-content:space-between; align-items:center; gap:12px;">
                                    <div data-action="open-character-showcase"
                                         data-char-nom="${c.charNom.replace(/"/g, '&quot;')}"
                                         role="button"
                                         tabindex="0"
                                         title="${t('roadmap.rankings.cardTooltip', c.charNom).replace(/"/g, '&quot;')}"
                                         style="display:flex; align-items:center; gap:10px; min-width:0; cursor:pointer;">
                                        <img src="${c.charAvatar}" alt="" style="width:36px; height:36px; border-radius:8px; background:var(--shadow-subtle); object-fit:cover; border:none; flex-shrink:0; pointer-events:none;">
                                        <div style="min-width:0; pointer-events:none;">
                                            <div style="font-size:13px; font-weight:normal; color:var(--text-primary); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${c.charNom}</div>
                                            <div style="font-size:11px; color:var(--text-grey); margin-top:2px;">${t('roadmap.farming.ascensionMaterialsBadge')}</div>
                                            <div style="display:flex; align-items:center; gap:4px; font-size:10px; margin-top:3px; white-space:nowrap;">
                                                <span style="color:var(--text-grey);">${t('ui.char.level', c.currentLvl || 1)} (${t('roadmap.farming.ascShort', c.currentAsc || 0)})</span>
                                                <span style="color:var(--text-grey); font-size:9px;">➔</span>
                                                <span style="color:var(--status-success); font-weight:normal;">${t('ui.char.level', c.targetLvlLabel || '80/90')} (${t('roadmap.farming.ascShort', c.targetAsc || 6)})</span>
                                            </div>
                                        </div>
                                    </div>
                                    <div style="display:flex; flex-direction:column; gap:6px; flex-shrink:0;">
                                        ${c.worldBoss?.icon ? `
                                            <div style="display:inline-flex; align-items:center; gap:5px; background:var(--shadow-subtle); border:none; padding:4px 8px; border-radius:6px;" title="${bossCount > 0 ? `${bossCount} ` : ''}${getLocalizedItemName(c.worldBoss.name)}">
                                                ${getItemIconHtml(c.worldBoss.icon, getLocalizedItemName(c.worldBoss.name), 'width:20px; height:20px; object-fit:contain;')}
                                                <span style="font-size:11px; color:var(--text-primary); font-weight:normal; max-width:180px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                                                    ${bossCount > 0 ? `<strong style="color:var(--text-always-white); font-weight:normal;">${bossCount}</strong> ` : ''}${getLocalizedItemName(c.worldBoss.name)}
                                                </span>
                                            </div>
                                        ` : ''}
                                        ${c.specialty?.icon ? `
                                            <div style="display:inline-flex; align-items:center; gap:5px; background:var(--shadow-subtle); border:none; padding:4px 8px; border-radius:6px;" title="${specCount > 0 ? `${specCount} ` : ''}${getLocalizedItemName(c.specialty.name)}">
                                                ${getItemIconHtml(c.specialty.icon, getLocalizedItemName(c.specialty.name), 'width:20px; height:20px; object-fit:contain;')}
                                                <span style="font-size:11px; color:var(--text-primary); font-weight:normal; max-width:180px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                                                    ${specCount > 0 ? `<strong style="color:var(--text-always-white); font-weight:normal;">${specCount}</strong> ` : ''}${getLocalizedItemName(c.specialty.name)}
                                                </span>
                                            </div>
                                        ` : ''}
                                    </div>
                                </div>
                            `;
            }).join('')}
                        </div>
                    </div>
                ` : ''}
            </div>
        `;
    }

    return `
        <div style="display:flex; flex-direction:column; gap:16px;">
            ${isSunday ? `
                <div style="background:linear-gradient(135deg, rgba(234, 179, 8, 0.12) 0%, rgba(245, 158, 11, 0.04) 100%); border:none; border-radius:8px; padding:12px 16px; display:flex; align-items:center; justify-content:space-between; gap:12px;">
                    <div>
                        <div style="font-size:13px; font-weight:normal; color:var(--status-info);">${t('roadmap.farming.sundayAllDomainsTitle')}</div>
                        <div style="font-size:11px; color:var(--text-grey); margin-top:2px;">${t('roadmap.farming.sundayAllDomainsDesc')}</div>
                    </div>
                </div>
            ` : ''}

            <!-- Liste des Domaines (Cartes Région avec --bg-panel et sans border) -->
            <div style="display:flex; flex-direction:column; gap:16px;">
                ${domains.map(dom => {
        const isWeaponDomain = (dom.category === 'weapon');

        return `
                    <div style="background:var(--bg-panel); border:none; border-radius:8px; padding:16px; display:flex; flex-direction:column; gap:14px;">
                        <!-- En-tête du Donjon / Matériau -->
                        <div style="display:flex; align-items:center; gap:12px; min-width:0;">
                            <!-- Aperçu des matériaux du donjon (à gauche) -->
                            <div style="display:inline-flex; align-items:center; gap:3px; background:var(--shadow-subtle); border-radius:6px; padding:3px 6px; flex-shrink:0;">
                                ${dom.isSunday && dom.sundayItems && dom.sundayItems.length > 0 ? `
                                    ${dom.sundayItems.map(it => getItemIconHtml(it?.icon, getLocalizedItemName(it?.name), 'width:26px; height:26px; object-fit:contain;')).join('')}
                                ` : (isWeaponDomain ? `
                                    ${getItemIconHtml(dom.items.green?.icon, getLocalizedItemName(dom.items.green?.name), 'width:26px; height:26px; object-fit:contain;')}
                                    ${getItemIconHtml(dom.items.blue?.icon, getLocalizedItemName(dom.items.blue?.name), 'width:26px; height:26px; object-fit:contain;')}
                                    ${getItemIconHtml(dom.items.purple?.icon, getLocalizedItemName(dom.items.purple?.name), 'width:26px; height:26px; object-fit:contain;')}
                                    ${getItemIconHtml(dom.items.gold?.icon, getLocalizedItemName(dom.items.gold?.name), 'width:26px; height:26px; object-fit:contain;')}
                                ` : `
                                    ${getItemIconHtml(dom.items.teachings?.icon, getLocalizedItemName(dom.items.teachings?.name), 'width:26px; height:26px; object-fit:contain;')}
                                    ${getItemIconHtml(dom.items.guide?.icon, getLocalizedItemName(dom.items.guide?.name), 'width:26px; height:26px; object-fit:contain;')}
                                    ${getItemIconHtml(dom.items.philosophy?.icon, getLocalizedItemName(dom.items.philosophy?.name), 'width:26px; height:26px; object-fit:contain;')}
                                `)}
                            </div>

                            <!-- Titre Matériau + Sous-titre Donjon/Région -->
                            <div style="display:flex; flex-direction:column; gap:2px; min-width:0;">
                                <span style="font-size:14px; font-weight:normal; color:var(--text-always-white); line-height:1.2; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                                    ${dom.bookName}
                                </span>
                                <span style="font-size:11px; color:var(--text-grey); line-height:1.2; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                                    ${dom.domainName} • ${dom.region}
                                </span>
                            </div>
                        </div>

                        <!-- Grille des cartes (personnages ou armes) -->
                        <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(min(100%, 420px), 1fr)); gap:12px;">
                            ${isWeaponDomain
                ? (dom.weapons || []).map(renderWeaponFarmingCard).join('')
                : (dom.characters || []).map(renderCharacterFarmingCard).join('')
            }
                        </div>
                    </div>
                `;
    }).join('')}
            </div>
        </div>
    `;
}

/**
 * Rendu du planning complet de la semaine (7 jours empilés).
 */
function renderFullWeekSchedule(weekSchedule) {
    return `
        <div style="display:flex; flex-direction:column; gap:16px;">
            ${weekSchedule.map(day => `
                <div style="background:var(--bg-panel); border:none; border-radius:8px; padding:14px 16px; display:flex; flex-direction:column; gap:12px;">
                    <!-- Header Jour -->
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:10px;">
                        <div style="display:flex; align-items:center; gap:8px;">
                            <span style="font-size:14px; font-weight:normal; color:var(--text-primary);">${day.dayName}</span>
                            ${day.isToday ? `<span style="width:6px; height:6px; border-radius:50%; background:var(--status-success); display:inline-block; flex-shrink:0;" title="${t('roadmap.farming.today')}"></span>` : ''}
                        </div>

                        <div style="font-size:11px; color:var(--text-grey);">
                            ${day.totalResin > 0 ? `<span style="color:var(--status-success); font-weight:normal;">${t('roadmap.farming.resinCount', day.totalResin)}</span>` : t('roadmap.farming.freeDayBadge')}
                        </div>
                    </div>

                    <!-- Contenu du jour -->
                    ${day.domains.length > 0 ? `
                        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(260px, 1fr)); gap:10px;">
                            ${day.domains.map(dom => {
        const isWep = (dom.category === 'weapon');
        return `
                                <div style="background:var(--shadow-subtle); border:none; border-radius:8px; padding:10px 12px; display:flex; flex-direction:column; gap:8px;">
                                    <div style="display:flex; justify-content:space-between; align-items:center;">
                                        <span style="font-size:12px; font-weight:normal; color:var(--text-always-white);">${day.isSunday ? `${dom.domainName} (${isWep ? t('roadmap.farming.allMaterials') : t('roadmap.farming.allBooks')})` : dom.bookName}</span>
                                        <span style="font-size:10px; color:var(--text-grey);">${dom.region}</span>
                                    </div>
                                    <div style="display:flex; flex-wrap:wrap; gap:6px;">
                                        ${isWep ? (dom.weapons || []).map(w => {
            const wAttrs = getWeaponTooltipAttrs(w.weaponObj);
            const wLabelText = `${w.weaponName} (${t('roadmap.farming.resinCount', w.totalCost.estimatedResin)})`.replace(/"/g, '&quot;');
            const wLabelAttr = wAttrs ? `aria-label="${wLabelText}"` : `title="${wLabelText}"`;
            return `
                                            <div data-action="open-character-showcase" data-char-nom="${w.charNom.replace(/"/g, '&quot;')}" role="button" tabindex="0" ${wAttrs} ${wLabelAttr} style="display:flex; align-items:center; gap:6px; background:var(--shadow-subtle); padding:3px 7px 3px 4px; border-radius:6px; border:none; cursor:pointer;">
                                                <img src="${w.weaponIcon}" alt="" style="width:20px; height:20px; border-radius:4px; background:var(--shadow-subtle); object-fit:contain; border:none; pointer-events:none;">
                                                <span style="font-size:11px; color:var(--text-primary); pointer-events:none;">${w.weaponName}</span>
                                            </div>
                                        `;
        }).join('') : (dom.characters || []).map(c => `
                                            <div data-action="open-character-showcase" data-char-nom="${c.charNom.replace(/"/g, '&quot;')}" role="button" tabindex="0" style="display:flex; align-items:center; gap:6px; background:var(--shadow-subtle); padding:3px 7px 3px 4px; border-radius:6px; border:none; cursor:pointer;" title="${c.charNom} (${t('roadmap.farming.resinCount', c.totalCost.estimatedResin)})">
                                                <img src="${c.charAvatar}" alt="" style="width:20px; height:20px; border-radius:4px; background:var(--shadow-subtle); object-fit:cover; border:none; pointer-events:none;">
                                                <span style="font-size:11px; color:var(--text-primary); pointer-events:none;">${c.charNom}</span>
                                            </div>
                                        `).join('')}
                                    </div>
                                </div>
                            `;
    }).join('')}
                        </div>
                    ` : `
                        <div style="font-size:11px; color:var(--text-grey); padding:6px 0; font-style:italic;">
                            ${t('roadmap.farming.noPriorityDomain')}
                        </div>
                    `}
                </div>
            `).join('')}
        </div>
    `;
}

/**
 * Badge du total compte (résine estimée + moras requis), exporté pour le titre du Plan d'Action.
 */
export function renderFarmingAccountTotalBadge(characters = [], focusCharNom = null, selectedCategory = 'all') {
    const schedule = getWeeklyFarmingSchedule(characters, focusCharNom, selectedCategory);
    return `
        <div style="display:flex; align-items:center; gap:8px; background:var(--bg-panel); border:none; padding:8px 14px; border-radius:8px; font-size:11px; flex-shrink:0;">
            <span style="color:var(--text-grey);">${focusCharNom ? t('roadmap.farming.totalTarget', focusCharNom) : t('roadmap.farming.totalAccount')} :</span>
            <span style="color:var(--text-always-white); font-weight:normal;">${t('roadmap.farming.resinCount', schedule.totalAccountResin)}</span>
            ${schedule.totalAccountMora > 0 ? `
                <span style="color:var(--text-grey);">•</span>
                <div style="display:inline-flex; align-items:center; gap:4px;" title="${t('roadmap.farming.moraRequired')}">
                    ${getItemIconHtml('UI_ItemIcon_202', t('roadmap.farming.mora'), 'width:16px; height:16px; object-fit:contain;')}
                    <span style="color:var(--status-info); font-weight:normal;">${formatMora(schedule.totalAccountMora)}</span>
                </div>
            ` : ''}
        </div>
    `;
}

/**
 * Composant principal rendu dans RoadmapContainer.
 */
export function renderDailyFarmingRoadmap(characters = [], focusCharNom = null, selectedDay = 'today', selectedCategory = 'all') {
    const schedule = getWeeklyFarmingSchedule(characters, focusCharNom, selectedCategory);
    const todayIdx = schedule.todayIndex;

    const DAY_NAMES = {
        fr: ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'],
        en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
    };
    const currentLang = (LANG === 'en') ? 'en' : 'fr';

    // Résolution du jour actif
    let activeDayIndex = todayIdx;
    let isFullWeekMode = false;

    if (selectedDay === 'all') {
        isFullWeekMode = true;
    } else if (selectedDay === 'today' || selectedDay === undefined || selectedDay === null) {
        activeDayIndex = todayIdx;
    } else {
        const parsed = parseInt(selectedDay, 10);
        if (!isNaN(parsed) && parsed >= 0 && parsed <= 6) {
            activeDayIndex = parsed;
        }
    }

    const currentDaySchedule = schedule.scheduleByDay[activeDayIndex];

    // Sélecteur de catégorie (Tout / Aptitudes / Armes)
    const categoryOptions = [
        { key: 'all', label: t('roadmap.farming.catAll') },
        { key: 'talents', label: t('roadmap.farming.catTalents') },
        { key: 'weapons', label: t('roadmap.farming.catWeapons') }
    ];

    // Liste des onglets dans l'ordre Lundi (1) -> Samedi (6) -> Dimanche (0)
    const tabsOrder = [
        { key: 'today', label: `${t('roadmap.farming.today')} (${DAY_NAMES[currentLang][todayIdx]})`, isToday: true },
        { key: '1', label: DAY_NAMES[currentLang][1] },
        { key: '2', label: DAY_NAMES[currentLang][2] },
        { key: '3', label: DAY_NAMES[currentLang][3] },
        { key: '4', label: DAY_NAMES[currentLang][4] },
        { key: '5', label: DAY_NAMES[currentLang][5] },
        { key: '6', label: DAY_NAMES[currentLang][6] },
        { key: '0', label: DAY_NAMES[currentLang][0] },
        { key: 'all', label: t('roadmap.farming.fullWeek') }
    ];

    const hasAnyNeeds = (schedule.allCharactersWithNeeds.length > 0 || schedule.allWeaponsWithNeeds.length > 0 || (schedule.charactersNeedingAscension && schedule.charactersNeedingAscension.length > 0));

    const activeServer = detectActiveServer();
    const cycles = getEndgameCyclesInfo(activeServer);
    const stygianBannerHtml = cycles.stygian.isBonusActive ? `
        <div style="background: rgba(139, 45, 139, 0.4); border-radius: 8px; padding: 10px 14px; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px; width: fit-content; max-width: 100%; box-sizing: border-box;">
            <div style="display: flex; align-items: center; gap: 10px; min-width: 0;">
                <img src="/assets/endgame/disturbance_outbreak.png" alt="" style="width: 32px; height: 32px; object-fit: contain; flex-shrink: 0;">
                <div style="min-width: 0;">
                    <div style="color: var(--text-always-white); font-size: 13px; font-weight: normal; display: flex; align-items: center; flex-wrap: wrap; gap: 8px;">
                        <span>${t('home.stygianBonusActive')}</span>
                        <span style="font-size: 11px; color: var(--text-always-white); background: rgba(139, 45, 139, 0.6); border: 1px solid var(--border-subtle); padding: 1px 6px; border-radius: 4px;">${t('home.remainingTime', cycles.stygian.bonusDaysLeft, cycles.stygian.bonusHoursLeft)}</span>
                    </div>
                    <div style="color: var(--text-grey); font-size: 12px; margin-top: 2px;">
                        ${t('home.stygianBonusDesc')}
                    </div>
                </div>
            </div>
        </div>
    ` : '';

    return `
        <div style="display:flex; flex-direction:column; gap:16px; padding-bottom:40px;">
            ${stygianBannerHtml}

            <!-- Barre de contrôle : Catégorie (Tout / Aptitudes / Armes) & Jours de la semaine -->
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
                <!-- Sélecteur des jours de la semaine -->
                <div class="roadmap-segmented-group farming-days-group">
                    ${tabsOrder.map(tab => {
        const isTabActive = (selectedDay === tab.key) || (selectedDay === 'today' && tab.key === 'today');
        const isTodayBtn = tab.key === 'today' || tab.key === String(todayIdx);

        return `
                            <button
                                data-action="set-farming-day"
                                data-day="${tab.key}"
                                type="button"
                                class="roadmap-segmented-item ${isTabActive ? 'active' : ''}"
                            >
                                ${isTodayBtn && tab.key === 'today' ? `<span style="width:6px; height:6px; border-radius:50%; background:var(--status-success); display:inline-block;"></span>` : ''}
                                <span>${tab.label}</span>
                            </button>
                        `;
    }).join('')}
                </div>

                <!-- Sélecteur de catégorie (Tout / Aptitudes / Armes) -->
                <div class="roadmap-segmented-group">
                    ${categoryOptions.map(cat => {
        const isCatActive = (selectedCategory === cat.key);
        return `
                            <button
                                data-action="set-farming-category"
                                data-category="${cat.key}"
                                type="button"
                                class="roadmap-segmented-item ${isCatActive ? 'active' : ''}"
                            >
                                <span>${cat.label}</span>
                            </button>
                        `;
    }).join('')}
                </div>
            </div>

            <!-- Zone de contenu -->
            ${!hasAnyNeeds ? `
                <div style="background:var(--bg-panel); border:none; border-radius:8px; padding:20px; text-align:center;">
                    <div style="font-size:13px; font-weight:normal; color:var(--text-primary);">
                        ${selectedCategory === 'weapons'
                ? t('roadmap.farming.allWeaponsMaxed')
                : (selectedCategory === 'all'
                    ? t('roadmap.farming.allTalentsAndWeaponsMaxed')
                    : t('roadmap.farming.allMaxed')
                )
            }
                    </div>
                </div>
            ` : (
            isFullWeekMode
                ? renderFullWeekSchedule(schedule.weekSchedule)
                : renderSingleDaySchedule(currentDaySchedule, schedule.allCharactersWithNeeds, schedule.allWeaponsWithNeeds, schedule, cycles)
        )}
        </div>
    `;
}
