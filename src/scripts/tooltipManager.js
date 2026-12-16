// src/scripts/tooltipManager.js
import { t } from "./i18n.js";
import { BASE_ROLLS, BASE_ROLLS_4 } from "./data.js";
import { getRollDetails } from "./scoring.js";
import { getStatBuffBreakdown } from "../components/showcase/CombatStatsList.js";
import { createIcon, formatValueDisplay, formatStat } from "./utils/statFormat.js";

function getOrCreateTooltip(id) {
    let el = document.getElementById(id);
    if (!el && typeof document !== 'undefined') {
        el = document.createElement('div');
        el.id = id;
        document.body.appendChild(el);
    }
    return el;
}

function ensureAllTooltips() {
    if (typeof document === 'undefined') return;
    getOrCreateTooltip('global-tooltip');
    getOrCreateTooltip('combat-stat-tooltip');
    getOrCreateTooltip('artifact-stat-tooltip');
    getOrCreateTooltip('artifact-score-tooltip');
    getOrCreateTooltip('base-stat-tooltip');
    getOrCreateTooltip('teammate-tooltip');
}

ensureAllTooltips();

window.showGlobalTooltip = function (element, text, color) {
    const tooltip = getOrCreateTooltip('global-tooltip');
    if (!tooltip || !element) return;
    tooltip.innerHTML = text;
    tooltip.style.setProperty('--tooltip-color', color || 'var(--accent-gold)');

    tooltip.classList.remove('placement-top', 'placement-bottom');

    const rect = element.getBoundingClientRect();
    const tWidth = tooltip.offsetWidth || 180;
    const tHeight = tooltip.offsetHeight || 34;
    const gap = 8;
    const padding = 12;

    const spaceBelow = window.innerHeight - rect.bottom;
    const placeTop = spaceBelow < (tHeight + gap + 10) && rect.top > (tHeight + gap);

    const top = placeTop ? (rect.top - tHeight - gap) : (rect.bottom + gap);
    tooltip.classList.add(placeTop ? 'placement-top' : 'placement-bottom');

    const elemCenterX = rect.left + rect.width / 2;
    let left = elemCenterX;
    const halfWidth = tWidth / 2;

    if (left - halfWidth < padding) {
        left = padding + halfWidth;
    } else if (left + halfWidth > window.innerWidth - padding) {
        left = window.innerWidth - padding - halfWidth;
    }

    const arrowX = Math.max(12, Math.min(tWidth - 12, elemCenterX - (left - halfWidth)));
    tooltip.style.setProperty('--arrow-left', arrowX + 'px');

    tooltip.style.left = left + 'px';
    tooltip.style.top = top + 'px';

    tooltip.style.visibility = 'visible';
    tooltip.style.opacity = '1';
    tooltip.style.transform = 'translate(-50%, 0)';
};

window.hideGlobalTooltip = function () {
    const tooltip = document.getElementById('global-tooltip');
    if (tooltip) {
        const isTop = tooltip.classList.contains('placement-top');
        tooltip.style.visibility = 'hidden';
        tooltip.style.opacity = '0';
        tooltip.style.transform = isTop ? 'translate(-50%, -4px)' : 'translate(-50%, 4px)';
    }
};

const ELEMENT_COLORS_MAP = {
    pyro: '#ef7a35',
    hydro: '#4bc3f7',
    dendro: '#a5c83b',
    electro: '#b07ce8',
    anemo: '#74c2a8',
    cryo: '#98c8d8',
    geo: '#e2b34a'
};

function formatBuffStatBadge(statKey, val) {
    const isFr = (window.GUOBA_LANG !== 'en');
    const STAT_SHORT = {
        atk: isFr ? 'ATQ' : 'ATK',
        atk_: isFr ? 'ATQ' : 'ATK',
        hp: isFr ? 'PV' : 'HP',
        hp_: isFr ? 'PV' : 'HP',
        def: isFr ? 'DÉF' : 'DEF',
        def_: isFr ? 'DÉF' : 'DEF',
        eleMas: isFr ? 'ME' : 'EM',
        enerRech_: isFr ? 'RE' : 'ER',
        critRate_: isFr ? 'TC' : 'CR',
        critDMG_: isFr ? 'DC' : 'CD',
        elemental_dmg_: isFr ? 'DGT Élém.' : 'Elem. DMG',
        pyro_dmg_: isFr ? 'DGT Pyro' : 'Pyro DMG',
        hydro_dmg_: isFr ? 'DGT Hydro' : 'Hydro DMG',
        cryo_dmg_: isFr ? 'DGT Cryo' : 'Cryo DMG',
        electro_dmg_: isFr ? 'DGT Électro' : 'Electro DMG',
        anemo_dmg_: isFr ? 'DGT Anémo' : 'Anemo DMG',
        geo_dmg_: isFr ? 'DGT Géo' : 'Geo DMG',
        dendro_dmg_: isFr ? 'DGT Dendro' : 'Dendro DMG',
        physical_dmg_: isFr ? 'DGT Phys.' : 'Phys. DMG'
    };

    let label = STAT_SHORT[statKey] || statKey;
    let formattedVal = '';
    const isPercent = statKey.endsWith('_') || ['critRate_', 'critDMG_', 'enerRech_'].includes(statKey);

    if (isPercent) {
        const pct = (val < 1.0 && val > -1.0) ? (val * 100) : val;
        formattedVal = (pct >= 0 ? '+' : '') + pct.toFixed(1).replace('.0', '') + '%';
    } else {
        formattedVal = (val >= 0 ? '+' : '') + Math.round(val).toLocaleString();
    }

    return `<span style="display:inline-flex; align-items:center; gap:2px; font-size:10px; font-weight:normal; color:var(--accent-gold); background:rgba(255,215,0,0.12); border:none; border-radius:3px; padding:1px 5px; line-height:1.2;">${formattedVal} ${label}</span>`;
}

function resolveIconFromKey(key) {
    if (!key || !window.HASH_TO_KEY || !window.iconToNameHash) return null;
    const hash = Object.keys(window.HASH_TO_KEY).find(h => window.HASH_TO_KEY[h] === key);
    if (!hash) return null;
    for (let [icon, h] of Object.entries(window.iconToNameHash)) {
        if (String(h) === String(hash)) {
            let cleanIcon = icon.split('/').pop().replace('.png', '');
            if (cleanIcon.startsWith('UI_RelicIcon')) {
                const base = cleanIcon.substring(0, cleanIcon.lastIndexOf('_'));
                return `https://enka.network/ui/${base}_4.png`;
            } else {
                return `https://enka.network/ui/${cleanIcon}.png`;
            }
        }
    }
    return null;
}

function getLocalizedItemName(key) {
    if (!key) return '';
    if (window.HASH_TO_KEY && window.getText) {
        const hash = Object.keys(window.HASH_TO_KEY).find(h => window.HASH_TO_KEY[h] === key);
        if (hash) {
            const txt = window.getText(hash);
            if (txt) return txt;
        }
    }
    return key;
}

window.resolveIconFromKey = resolveIconFromKey;
window.getLocalizedItemName = getLocalizedItemName;

window.showTeammateTooltip = function (element) {
    if (!element) return;
    const raw = element.getAttribute('data-teammate');
    if (!raw) return;

    let data;
    try {
        data = JSON.parse(decodeURIComponent(raw));
    } catch (e) {
        return;
    }

    const tooltip = getOrCreateTooltip('teammate-tooltip');
    if (!tooltip) return;

    const lang = (window.GUOBA_LANG) || 'fr';
    const primaryElem = (data.elements && data.elements[0]) ? String(data.elements[0]).toLowerCase() : 'pyro';
    const elemColor = ELEMENT_COLORS_MAP[primaryElem] || data.color || 'var(--accent-gold)';
    tooltip.style.setProperty('--tm-color', elemColor);

    let weaponIcon = data.weaponIcon;
    let weaponName = data.weaponName;
    if (!weaponIcon && data.weaponKey) {
        weaponIcon = window.ITEM_ICON_MAP?.[data.weaponKey] || (window.resolveIconFromKey && window.resolveIconFromKey(data.weaponKey));
    }
    if (!weaponName && data.weaponKey) {
        weaponName = (window.getLocalizedItemName && window.getLocalizedItemName(data.weaponKey)) || data.weaponKey;
    }

    let artifactIcon = data.artifactIcon;
    let artifactName = data.artifactName;
    if (!artifactIcon && data.artifactKey) {
        artifactIcon = window.ITEM_ICON_MAP?.[data.artifactKey] || (window.resolveIconFromKey && window.resolveIconFromKey(data.artifactKey));
    }
    if (!artifactName && data.artifactKey) {
        artifactName = (window.getLocalizedItemName && window.getLocalizedItemName(data.artifactKey)) || data.artifactKey;
    }

    let portraitBg = data.bgStyle || '';
    if (!portraitBg) {
        portraitBg = `background: ${elemColor || '#333'};`;
    } else if (!portraitBg.endsWith(';')) {
        portraitBg += ';';
    }

    let avatarHtml = '';
    if (data.isDual && data.avatarUrl && data.secondaryAvatarUrl) {
        avatarHtml = `
            <div style="position:relative; width:44px; height:44px; border-radius:5px; overflow:hidden; ${portraitBg} border:none; box-shadow:none; flex-shrink:0;">
                <div style="position:absolute; inset:0; clip-path: polygon(0 0, 100% 0, 0 100%); z-index:2; pointer-events:none;">
                    <img src="${data.avatarUrl}" style="width:100%; height:100%; object-fit:cover;" decoding="async">
                </div>
                <div style="position:absolute; inset:0; clip-path: polygon(100% 0, 100% 100%, 0 100%); z-index:1; pointer-events:none;">
                    <img src="${data.secondaryAvatarUrl}" style="width:100%; height:100%; object-fit:cover;" decoding="async">
                </div>
                <div style="position:absolute; inset:0; background:linear-gradient(to bottom right, transparent 49.5%, var(--text-primary) 49.5%, var(--text-primary) 50.5%, transparent 50.5%); z-index:3; pointer-events:none;"></div>
            </div>
        `;
    } else {
        const imgFit = data.isArchetype ? 'object-fit:contain;' : 'object-fit:cover;';
        avatarHtml = `
            <div style="position:relative; width:44px; height:44px; border-radius:5px; overflow:hidden; ${portraitBg} border:none; box-shadow:none; flex-shrink:0;">
                <img src="${data.avatarUrl || '/assets/simulator/icons/icon_empty_slot.svg'}" style="width:100%; height:100%; ${imgFit} pointer-events:none;" decoding="async" onerror="this.src='/assets/simulator/icons/icon_unknown.webp'">
            </div>
        `;
    }

    const displayName = data.isDual
        ? `${data.resolvedName}${data.secondaryResolvedName ? ' / ' + data.secondaryResolvedName : ''}`
        : (data.resolvedName || data.role);

    const uniqueElemKeys = [...new Set(
        (data.elements || [primaryElem])
            .filter(Boolean)
            .map(e => String(e).toLowerCase())
    )];
    const elemBadges = uniqueElemKeys.map(elKey => {
        const c = ELEMENT_COLORS_MAP[elKey] || '#888';
        const label = (window.t && window.t(`ui.char.spider.stat.${elKey}`)) || elKey.charAt(0).toUpperCase() + elKey.slice(1);
        return `
            <span style="display:inline-flex; align-items:center; gap:3px; padding:1px 6px; border-radius:4px; font-size:10px; font-weight:normal; background:color-mix(in srgb, ${c} 22%, transparent); color:${c}; border:none;">
                <img src="/assets/simulator/icons/icon_${elKey}.webp" style="width:11px; height:11px; object-fit:contain;" alt="${elKey}">
                <span>${label}</span>
            </span>
        `;
    }).join('');

    const roleBadge = data.role ? `
        <span style="display:inline-flex; align-items:center; padding:1px 6px; border-radius:4px; font-size:10px; font-weight:normal; background:rgba(255,255,255,0.08); color:rgba(255,255,255,0.85); border:none;">
            ${data.role}
        </span>
    ` : '';

    let consBadge = '';
    if (data.cons !== undefined && data.cons !== null && parseInt(data.cons) > 0) {
        const consText = (window.t && window.t('ui.teammate.constellationRec', data.cons)) || `C${data.cons} recommandé`;
        consBadge = `
            <span style="display:inline-flex; align-items:center; padding:1px 6px; border-radius:4px; font-size:10px; font-weight:normal; background:linear-gradient(135deg, rgba(255,215,0,0.25), rgba(255,160,0,0.35)); color:#ffd700; border:none;">
                ${consText}
            </span>
        `;
    }

    const buffsList = [];
    const allyNames = Array.isArray(data.names) ? data.names : (data.names ? [data.names] : []);
    const userCons = (data.cons !== null && data.cons !== undefined) ? parseInt(data.cons) : 6;

    allyNames.forEach(n => {
        if (!n) return;
        const tmData = window.TEAMMATE_BUFFS?.[n];
        if (tmData && tmData.buffs) {
            tmData.buffs.forEach(b => {
                if (b.cons !== undefined && userCons < b.cons) return;
                const lbl = typeof b.label === 'object' ? (b.label[lang] || b.label.fr || b.label.en) : b.label;
                buffsList.push({ label: lbl, stats: b.stats, slot: b.slot ?? b.targetSlot });
            });
        }
    });

    if (data.weaponKey && window.TEAMMATE_WEAPON_BUFFS?.[data.weaponKey]) {
        const wData = window.TEAMMATE_WEAPON_BUFFS[data.weaponKey];
        const wBuffs = wData.buffs || [wData];
        wBuffs.forEach(b => {
            const lbl = typeof b.label === 'object' ? (b.label[lang] || b.label.fr || b.label.en) : (b.label || weaponName);
            buffsList.push({ label: lbl, stats: b.stats, slot: b.slot ?? b.targetSlot });
        });
    }

    if (data.artifactKey && window.TEAMMATE_SET_BUFFS?.[data.artifactKey]) {
        const sData = window.TEAMMATE_SET_BUFFS[data.artifactKey];
        const sBuffs = sData.buffs || [sData];
        sBuffs.forEach(b => {
            const lbl = typeof b.label === 'object' ? (b.label[lang] || b.label.fr || b.label.en) : (b.label || artifactName);
            buffsList.push({ label: lbl, stats: b.stats, slot: b.slot ?? b.targetSlot });
        });
    }

    let buffsHtml = '';
    if (buffsList.length > 0) {
        const buffsTitle = (window.t && window.t('ui.teammate.teamBuffs')) || 'Buffs & effets apportés';
        const buffItems = buffsList.map(b => {
            let statsHtml = '';
            if (b.stats && typeof b.stats === 'object') {
                const badges = Object.entries(b.stats).map(([k, v]) => formatBuffStatBadge(k, v)).join(' ');
                if (badges) {
                    statsHtml = `<div style="display:flex; flex-wrap:wrap; gap:4px; margin-top:3px;">${badges}</div>`;
                }
            }
            const slotBadge = (b.slot !== undefined && b.slot !== null)
                ? `<span style="font-size:9px; background:rgba(255,255,255,0.15); border-radius:3px; padding:1px 4px; margin-left:4px; color:var(--text-grey);">Slot ${b.slot}</span>`
                : '';
            return `
                <div style="margin-bottom:6px; font-size:11px; line-height:1.35;">
                    <div style="color:var(--text-always-white); font-weight:normal; display:flex; align-items:flex-start; gap:5px;">
                        <span style="color:rgba(255,255,255,0.45); font-size:12px; line-height:1; margin-top:1px;">•</span>
                        <span>${b.label || ''}${slotBadge}</span>
                    </div>
                    ${statsHtml}
                </div>
            `;
        }).join('');

        buffsHtml = `
            <div style="height:1px; background:rgba(255,255,255,0.1); margin:9px 0;"></div>
            <div>
                <div style="font-size:10px; color:rgba(255,255,255,0.5); font-weight:normal; margin-bottom:7px;">
                    ${buffsTitle} (${buffsList.length})
                </div>
                <div style="display:flex; flex-direction:column;">
                    ${buffItems}
                </div>
            </div>
        `;
    }

    const configTitle = (window.t && window.t('ui.teammate.recommendedConfig')) || 'Équipement recommandé';
    const weaponLabel = (window.t && window.t('ui.teammate.weapon')) || 'Arme';
    const artifactLabel = (window.t && window.t('ui.teammate.artifact')) || 'Set d\'artéfacts';
    const unrestrictedLabel = (window.t && window.t('ui.teammate.unrestricted')) || 'Libre / Non requis';

    const weaponImgHtml = weaponIcon
        ? `<img src="${weaponIcon}" style="width:28px; height:28px; border-radius:5px; object-fit:cover; background:var(--shadow-subtle); border:none; flex-shrink:0;" alt="weapon" decoding="async">`
        : `<div style="width:28px; height:28px; border-radius:5px; background:var(--shadow-subtle); border:none; display:flex; align-items:center; justify-content:center; flex-shrink:0;"><img src="/assets/simulator/icons/icon_sword.webp" style="width:16px; height:16px; object-fit:contain; opacity:0.4;"></div>`;

    const artifactImgHtml = artifactIcon
        ? `<img src="${artifactIcon}" style="width:28px; height:28px; border-radius:5px; object-fit:cover; background:var(--shadow-subtle); border:none; flex-shrink:0;" alt="artifact" decoding="async">`
        : `<div style="width:28px; height:28px; border-radius:5px; background:var(--shadow-subtle); border:none; display:flex; align-items:center; justify-content:center; flex-shrink:0;"><img src="/assets/simulator/icons/icon_unknown.webp" style="width:16px; height:16px; object-fit:contain; opacity:0.4;"></div>`;

    tooltip.innerHTML = `
        <div style="display:flex; flex-direction:column;">
            <div style="display:flex; align-items:center; gap:10px;">
                ${avatarHtml}
                <div style="min-width:0; flex:1; display:flex; flex-direction:column; gap:3px;">
                    <div style="font-size:13.5px; font-weight:normal; color:var(--text-always-white); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                        ${displayName}
                    </div>
                    <div style="display:flex; flex-wrap:wrap; align-items:center; gap:4px;">
                        ${elemBadges}
                        ${roleBadge}
                        ${consBadge}
                    </div>
                </div>
            </div>

            <div style="height:1px; background:rgba(255,255,255,0.1); margin:9px 0;"></div>

            <div>
                <div style="font-size:10px; color:rgba(255,255,255,0.5); font-weight:normal; margin-bottom:7px;">
                    ${configTitle}
                </div>
                
                <div style="display:flex; align-items:center; gap:8px; margin-bottom:6px;">
                    ${weaponImgHtml}
                    <div style="min-width:0; flex:1;">
                        <div style="font-size:9.5px; color:rgba(255,255,255,0.4); line-height:1;">${weaponLabel}</div>
                        <div style="font-size:11.5px; font-weight:normal; color:${weaponName ? 'var(--text-always-white)' : 'rgba(255,255,255,0.45)'}; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; margin-top:2px;">
                            ${weaponName || unrestrictedLabel}
                        </div>
                    </div>
                </div>

                <div style="display:flex; align-items:center; gap:8px;">
                    ${artifactImgHtml}
                    <div style="min-width:0; flex:1;">
                        <div style="font-size:9.5px; color:rgba(255,255,255,0.4); line-height:1;">${artifactLabel}</div>
                        <div style="font-size:11.5px; font-weight:normal; color:${artifactName ? 'var(--text-always-white)' : 'rgba(255,255,255,0.45)'}; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; margin-top:2px;">
                            ${artifactName || unrestrictedLabel}
                        </div>
                    </div>
                </div>
            </div>

            ${buffsHtml}
            ${data.canCustomize ? `
                <div style="height:1px; background:var(--divider-subtle); margin:9px 0 7px 0;"></div>
                <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; font-size:10.5px; color:var(--status-info);">
                    <span style="display:inline-flex; align-items:center; gap:5px;"><svg width="12" height="12" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M13.1 2.7a.85.85 0 0 1 1.45-.6l3.35 3.35a.92.92 0 0 1 0 1.3l-3.35 3.35a.85.85 0 0 1-1.45-.6V7.3H3.6a1.2 1.2 0 1 1 0-2.4h9.5V2.7Z"/><path d="M6.9 17.3a.85.85 0 0 1-1.45.6L2.1 14.55a.92.92 0 0 1 0-1.3L5.45 9.9a.85.85 0 0 1 1.45.6v2.2h9.5a1.2 1.2 0 1 1 0 2.4H6.9v2.2Z"/></svg>${(window.t && window.t('ui.teamCustom.tooltipHint')) || 'Cliquer pour remplacer cet allié'}</span>
                    ${data.isCustomized ? `<span style="font-size:9.5px; padding:1px 6px; border-radius:4px; background:var(--status-info-bg); color:var(--status-info);">${(window.t && window.t('ui.teamCustom.customBadge')) || 'Modifié'}</span>` : ''}
                </div>
            ` : ''}
        </div>
    `;

    tooltip.classList.remove('placement-top', 'placement-bottom');
    tooltip.style.visibility = 'hidden';
    tooltip.style.display = 'block';

    const rect = element.getBoundingClientRect();
    const tWidth = tooltip.offsetWidth || 310;
    const tHeight = tooltip.offsetHeight || 180;
    const gap = 9;
    const padding = 12;

    const spaceBelow = window.innerHeight - rect.bottom;
    const placeTop = spaceBelow < (tHeight + gap + 10) && rect.top > (tHeight + gap);

    const top = placeTop ? (rect.top - tHeight - gap) : (rect.bottom + gap);
    tooltip.classList.add(placeTop ? 'placement-top' : 'placement-bottom');

    const elemCenterX = rect.left + rect.width / 2;
    let left = elemCenterX - tWidth / 2;

    if (left < padding) {
        left = padding;
    } else if (left + tWidth > window.innerWidth - padding) {
        left = window.innerWidth - padding - tWidth;
    }

    const arrowX = Math.max(14, Math.min(tWidth - 14, elemCenterX - left));
    tooltip.style.setProperty('--arrow-left', arrowX + 'px');

    tooltip.style.left = left + 'px';
    tooltip.style.top = top + 'px';
    tooltip.style.visibility = 'visible';
    tooltip.style.opacity = '1';
    tooltip.style.transform = 'translateY(0) scale(1)';
};

window.hideTeammateTooltip = function () {
    const tooltip = document.getElementById('teammate-tooltip');
    if (tooltip) {
        tooltip.classList.remove('is-active');
        const isTop = tooltip.classList.contains('placement-top');
        tooltip.style.visibility = 'hidden';
        tooltip.style.opacity = '0';
        tooltip.style.transform = isTop ? 'translateY(-6px) scale(0.98)' : 'translateY(6px) scale(0.98)';
    }
};

function syncShowcaseTooltipTheme(tooltip, element) {
    const showcaseWrapper = element ? element.closest('.showcase-wrapper') : null;
    const charHex = (showcaseWrapper && showcaseWrapper.style.getPropertyValue('--char-hex'))
        || (element ? getComputedStyle(element).getPropertyValue('--char-hex') : '')
        || 'var(--accent-gold)';
    tooltip.style.setProperty('--char-hex', charHex);
    tooltip.classList.toggle('is-mode-dark', Boolean(showcaseWrapper?.classList.contains('mode-dark')));
    tooltip.classList.toggle('is-mode-modern', Boolean(showcaseWrapper?.classList.contains('mode-modern')));
    return showcaseWrapper;
}

window.showCombatStatTooltip = function (element, charIndex, statKey) {
    if (!element) return;

    let charIdx = charIndex;
    if (charIdx === null || charIdx === undefined || isNaN(charIdx)) {
        charIdx = element.dataset.charIndex !== undefined && element.dataset.charIndex !== ''
            ? parseInt(element.dataset.charIndex)
            : 0;
    }
    const dataList = (typeof globalPersoData !== 'undefined' && globalPersoData && globalPersoData.length > 0)
        ? globalPersoData
        : ((typeof window !== 'undefined' && window.globalPersoData) ? window.globalPersoData : []);
    const p = dataList[charIdx] || dataList[0];
    if (!p) return;

    const sKey = statKey || element.dataset.statKey;
    if (!sKey) return;

    const breakdown = getStatBuffBreakdown(p, sKey);
    if (!breakdown || !breakdown.buffs || breakdown.buffs.length === 0) {
        window.hideCombatStatTooltip();
        return;
    }

    const tooltip = getOrCreateTooltip('combat-stat-tooltip');
    if (!tooltip) return;

    syncShowcaseTooltipTheme(tooltip, element);

    const getDisplayCategory = (cat) => {
        if (!cat) return t('ui.char.buffsTitle');
        const translatedCat = t('buff.category.' + cat);
        return (translatedCat === 'buff.category.' + cat) ? cat : translatedCat;
    };

    const grouped = {};
    breakdown.buffs.forEach(b => {
        const cat = getDisplayCategory(b.category);
        if (!grouped[cat]) grouped[cat] = [];
        grouped[cat].push(b);
    });

    let buffsGroupsHtml = '';
    for (const [catName, buffsList] of Object.entries(grouped)) {
        let catBuffsRows = '';
        buffsList.forEach(b => {
            catBuffsRows += `
                <div class="stat-tooltip-buff-row" style="display: flex; justify-content: space-between; align-items: center; gap: 8px; font-size: 11px; margin-bottom: 2px;">
                    <div style="display: flex; align-items: center; gap: 5px; min-width: 0; flex: 1;">
                        <span style="color: rgba(255, 255, 255, 0.4); flex-shrink: 0; font-size: 12px; line-height: 1;">-</span>
                        <span style="color: var(--text-always-white); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${b.name}">${b.name}</span>
                    </div>
                    <span style="color: var(--accent-gold); font-weight: normal; flex-shrink: 0; white-space: nowrap; margin-left: 6px;">${b.displayValue}</span>
                </div>
            `;
        });

        buffsGroupsHtml += `
            <div class="stat-tooltip-category-group" style="margin-bottom: 6px;">
                <div style="font-size: 11px; font-weight: normal; color: rgba(255, 255, 255, 0.85); margin-bottom: 3px; display: flex; align-items: center; gap: 5px;">
                    <span style="display: inline-block; width: 4px; height: 4px; border-radius: 50%; background: currentColor; flex-shrink: 0;"></span>
                    <span style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${catName}</span>
                </div>
                <div style="display: flex; flex-direction: column; padding-left: 6px;">
                    ${catBuffsRows}
                </div>
            </div>
        `;
    }

    const tooltipHtml = `
        <div class="stat-tooltip-content" style="display: flex; flex-direction: column; gap: 6px;">
            <div style="display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid rgba(255, 255, 255, 0.15); padding-bottom: 5px;">
                <div style="display: flex; align-items: center; gap: 6px; font-weight: normal; color: var(--text-always-white); font-size: 12px;">
                    ${breakdown.statIcon}
                    <span>${breakdown.statLabel}</span>
                </div>
                <span style="font-size: 10px; color: rgba(255, 255, 255, 0.5); text-transform: uppercase; letter-spacing: 0.5px;">${t('ui.char.combatStats')}</span>
            </div>

            <div style="display: flex; justify-content: space-between; align-items: center; font-size: 11px; color: rgba(255, 255, 255, 0.7); margin-top: 2px;">
                <span>${t('ui.statTooltip.unbuffed')}</span>
                <span style="font-family: 'ShinShin', sans-serif; color: var(--text-always-white); font-weight: normal;">${breakdown.initialDisplay}</span>
            </div>

            <div style="margin-top: 4px; margin-bottom: 2px;">
                <div style="font-size: 10px; color: rgba(255, 255, 255, 0.5); margin-bottom: 6px; text-transform: uppercase; letter-spacing: 0.5px;">
                    ${t('ui.statTooltip.activeBuffs')} (${breakdown.buffs.length})
                </div>
                <div style="display: flex; flex-direction: column;">
                    ${buffsGroupsHtml}
                </div>
            </div>

            <div style="display: flex; justify-content: space-between; align-items: center; font-size: 12px; border-top: 1px solid rgba(255, 255, 255, 0.15); padding-top: 6px; margin-top: 2px;">
                <span style="font-weight: normal; color: var(--text-always-white);">${t('ui.statTooltip.buffedTotal')}</span>
                <div style="text-align: right;">
                    <span style="color: var(--text-always-white); font-weight: normal; font-size: 13px;">${breakdown.finalDisplay}</span>
                    <span style="color: rgba(255, 255, 255, 0.55); font-size: 11px; margin-left: 3px;">(${breakdown.totalGainDisplay})</span>
                </div>
            </div>
        </div>
    `;

    tooltip.innerHTML = tooltipHtml;

    tooltip.style.visibility = 'hidden';
    tooltip.style.display = 'block';
    tooltip.style.opacity = '0';
    tooltip.style.transform = 'translateY(10px) scale(0.98)';

    const rect = element.getBoundingClientRect();
    const actualRect = tooltip.getBoundingClientRect();
    const width = actualRect.width || 280;
    const height = actualRect.height || 140;

    let top = rect.top - height - 8;
    if (top < 10) {
        top = rect.bottom + 8;
    }

    let left = rect.left + (rect.width / 2) - (width / 2);
    if (left < 10) left = 10;
    if (left + width > window.innerWidth - 10) {
        left = window.innerWidth - width - 10;
    }

    tooltip.style.left = `${left}px`;
    tooltip.style.top = `${top}px`;
    tooltip.style.visibility = 'visible';
    tooltip.style.opacity = '1';
    tooltip.style.transform = 'translateY(0) scale(1)';

    // Cross-highlight in BuffsPanel
    document.querySelectorAll('.buff-row.highlighted-by-stat').forEach(el => el.classList.remove('highlighted-by-stat'));
    breakdown.buffs.forEach(b => {
        const buffEl = document.querySelector(`.equipment-area .buff-row[data-buff-index="${b.buffIndex}"]`);
        if (buffEl) {
            buffEl.classList.add('highlighted-by-stat');
        }
    });
};

window.hideCombatStatTooltip = function () {
    const tooltip = document.getElementById('combat-stat-tooltip');
    if (tooltip) {
        tooltip.style.visibility = 'hidden';
        tooltip.style.opacity = '0';
        tooltip.style.transform = 'translateY(10px) scale(0.98)';
    }
    document.querySelectorAll('.buff-row.highlighted-by-stat').forEach(el => el.classList.remove('highlighted-by-stat'));
};

window.showArtifactStatTooltip = function (element, charIndex, artIndex, subIndex) {
    if (!element) return;

    let charIdx = charIndex;
    if (charIdx === null || charIdx === undefined || isNaN(charIdx)) {
        charIdx = element.dataset.charIndex !== undefined && element.dataset.charIndex !== ''
            ? parseInt(element.dataset.charIndex)
            : 0;
    }
    const dataList = (typeof globalPersoData !== 'undefined' && globalPersoData && globalPersoData.length > 0)
        ? globalPersoData
        : ((typeof window !== 'undefined' && window.globalPersoData) ? window.globalPersoData : []);
    const p = dataList[charIdx] || dataList[0];
    if (!p || !p.artefacts) return;

    let aIdx = artIndex !== undefined ? parseInt(artIndex) : parseInt(element.dataset.artIndex || 0);
    let sIdx = subIndex !== undefined ? parseInt(subIndex) : parseInt(element.dataset.subIndex || 0);

    const art = p.artefacts[aIdx];
    if (!art || !art.subStats || !art.subStats[sIdx]) return;

    const sub = art.subStats[sIdx];
    const tooltip = getOrCreateTooltip('artifact-stat-tooltip');
    if (!tooltip) return;

    syncShowcaseTooltipTheme(tooltip, element);

    const stars = art.stars || 5;
    const pieceName = t('artifact.' + art.type);
    const statIcon = createIcon(sub.key);

    if (stars < 4) {
        tooltip.innerHTML = `
            <div class="stat-tooltip-content" style="display: flex; flex-direction: column; gap: 6px;">
                <div style="display: flex; align-items: center; justify-content: space-between; gap: 18px; border-bottom: 1px solid rgba(255, 255, 255, 0.15); padding-bottom: 5px;">
                    <div style="display: flex; align-items: center; gap: 6px; font-weight: normal; color: var(--text-always-white); font-size: 12px; white-space: nowrap;">
                        ${statIcon}
                        <span>${sub.label}</span>
                    </div>
                    <span style="font-size: 10px; color: rgba(255, 255, 255, 0.5); text-transform: uppercase; letter-spacing: 0.5px; white-space: nowrap;">${pieceName}</span>
                </div>
                <div style="font-size: 11px; color: rgba(255, 255, 255, 0.6); margin-top: 4px;">
                    ${t('analysis.s5.unavailable', stars)}
                </div>
            </div>
        `;
    } else {
        const details = (typeof window !== 'undefined' && window.getRollDetails)
            ? window.getRollDetails(sub.key, sub.value, stars)
            : (typeof getRollDetails === 'function' ? getRollDetails(sub.key, sub.value, stars) : { k: 1, rolls: [sub.value] });

        const baseRollsRef = (stars === 4
            ? ((typeof window !== 'undefined' && window.BASE_ROLLS_4) ? window.BASE_ROLLS_4 : BASE_ROLLS_4)
            : ((typeof window !== 'undefined' && window.BASE_ROLLS) ? window.BASE_ROLLS : BASE_ROLLS));
        const baseRolls = baseRollsRef?.[sub.key] || [];
        const colors = ['var(--roll-weak)', 'var(--roll-mid)', 'var(--roll-strong)', 'var(--roll-perfect)'];
        const tierNames = [
            t('analysis.s5.rollWeak'),
            t('analysis.s5.rollMed'),
            t('analysis.s5.rollStrong'),
            t('analysis.s5.rollPerfect')
        ];

        const rollsArray = (details && details.rolls && details.rolls.length > 0) ? details.rolls : [sub.value];
        const rollsCount = rollsArray.length;

        const rollsEquationHtml = rollsArray.map((rollValue, index) => {
            let tierIndex = baseRolls.indexOf(rollValue);
            if (tierIndex === -1 && baseRolls.length > 0) {
                let minDiff = Infinity;
                baseRolls.forEach((br, i) => {
                    const diff = Math.abs(br - rollValue);
                    if (diff < minDiff) {
                        minDiff = diff;
                        tierIndex = i;
                    }
                });
            }
            const color = (tierIndex >= 0 && tierIndex < colors.length) ? colors[tierIndex] : 'var(--text-always-white)';
            const displayVal = (sub.key === "atk" || sub.key === "def" || sub.key === "hp")
                ? Math.round(rollValue)
                : (typeof rollValue === 'number' ? rollValue.toFixed(1) : rollValue);
            const plusSign = (index < rollsArray.length - 1) ? ' <span style="color: rgba(255, 255, 255, 0.4); margin: 0 2px;">+</span> ' : '';
            return `<span style="color:${color}; font-weight: normal;">${displayVal}</span>${plusSign}`;
        }).join('');

        let rollsBreakdownListHtml = '';
        rollsArray.forEach((rollValue, idx) => {
            let tierIndex = baseRolls.indexOf(rollValue);
            if (tierIndex === -1 && baseRolls.length > 0) {
                let minDiff = Infinity;
                baseRolls.forEach((br, i) => {
                    const diff = Math.abs(br - rollValue);
                    if (diff < minDiff) {
                        minDiff = diff;
                        tierIndex = i;
                    }
                });
            }
            const color = (tierIndex >= 0 && tierIndex < colors.length) ? colors[tierIndex] : 'var(--text-always-white)';
            const tierLabel = (tierIndex >= 0 && tierIndex < tierNames.length) ? tierNames[tierIndex] : '';
            const displayVal = (sub.key === "atk" || sub.key === "def" || sub.key === "hp")
                ? Math.round(rollValue)
                : (typeof rollValue === 'number' ? rollValue.toFixed(1) : rollValue);

            const isPercentage = (sub.key !== "atk" && sub.key !== "def" && sub.key !== "hp" && sub.key !== "eleMas");
            const formattedRollVal = isPercentage ? `+${displayVal}%` : `+${displayVal}`;

            rollsBreakdownListHtml += `
                <div style="display: flex; justify-content: space-between; align-items: center; font-size: 11px; padding: 2px 0;">
                    <div style="display: flex; align-items: center; gap: 5px;">
                        <span style="display: inline-block; width: 6px; height: 6px; border-radius: 50%; background: ${color};"></span>
                        <span style="color: rgba(255, 255, 255, 0.85);">Roll ${idx + 1}</span>
                        ${tierLabel ? `<span style="font-size: 10px; color: ${color}; opacity: 0.9; margin-left: 2px;">(${tierLabel})</span>` : ''}
                    </div>
                    <span style="font-family: monospace; font-weight: normal; color: ${color};">${formattedRollVal}</span>
                </div>
            `;
        });

        tooltip.innerHTML = `
            <div class="stat-tooltip-content" style="display: flex; flex-direction: column; gap: 6px;">
                <div style="display: flex; align-items: center; justify-content: space-between; gap: 18px; border-bottom: 1px solid rgba(255, 255, 255, 0.15); padding-bottom: 5px;">
                    <div style="display: flex; align-items: center; gap: 6px; font-weight: normal; color: var(--text-always-white); font-size: 12px; white-space: nowrap;">
                        ${statIcon}
                        <span>${sub.label}</span>
                    </div>
                    <span style="font-size: 10px; color: rgba(255, 255, 255, 0.5); text-transform: uppercase; letter-spacing: 0.5px; white-space: nowrap;">${pieceName} (+${art.level || 0})</span>
                </div>

                <div style="display: flex; justify-content: space-between; align-items: center; font-size: 12px; margin-top: 2px;">
                    <span style="color: rgba(255, 255, 255, 0.7); font-size: 11px;">${t('analysis.s5.title')}</span>
                    <div style="display: flex; align-items: center; gap: 6px;">
                        <span style="color: var(--text-always-white); font-weight: normal; font-size: 13px;">${formatValueDisplay(sub.key, sub.value)}</span>
                        <span style="font-size: 10px; background: rgba(255, 255, 255, 0.1); color: var(--text-always-white); padding: 1px 6px; border-radius: 4px; font-weight: normal;">${t('ui.statTooltip.rollCount', rollsCount)}</span>
                    </div>
                </div>

                <div style="background: var(--shadow-subtle); border-radius: 6px; padding: 6px 8px; margin-top: 2px;">
                    <div style="font-size: 10px; color: rgba(255, 255, 255, 0.5); margin-bottom: 4px; text-transform: uppercase; letter-spacing: 0.5px;">
                        ${t('ui.statTooltip.rollBreakdown')}
                    </div>
                    <div style="font-family: monospace; font-size: 12px; line-height: 1.3;">
                        ${rollsEquationHtml}
                    </div>
                </div>

                <div style="display: flex; flex-direction: column; margin-top: 2px; border-top: 1px solid rgba(255, 255, 255, 0.1); padding-top: 4px;">
                    ${rollsBreakdownListHtml}
                </div>
            </div>
        `;
    }

    tooltip.style.visibility = 'hidden';
    tooltip.style.display = 'block';
    tooltip.style.opacity = '0';
    tooltip.style.transform = 'translateY(10px) scale(0.98)';

    const rect = element.getBoundingClientRect();
    const actualRect = tooltip.getBoundingClientRect();
    const width = actualRect.width || 260;
    const height = actualRect.height || 140;

    let top = rect.top - height - 8;
    if (top < 10) {
        top = rect.bottom + 8;
    }

    let left = rect.left + (rect.width / 2) - (width / 2);
    if (left < 10) left = 10;
    if (left + width > window.innerWidth - 10) {
        left = window.innerWidth - width - 10;
    }

    tooltip.style.left = `${left}px`;
    tooltip.style.top = `${top}px`;
    tooltip.style.visibility = 'visible';
    tooltip.style.opacity = '1';
    tooltip.style.transform = 'translateY(0) scale(1)';
};

window.hideArtifactStatTooltip = function () {
    const tooltip = document.getElementById('artifact-stat-tooltip');
    if (tooltip) {
        tooltip.style.visibility = 'hidden';
        tooltip.style.opacity = '0';
        tooltip.style.transform = 'translateY(10px) scale(0.98)';
    }
};

window.hideArtifactScoreTooltip = function () {
    const tooltip = document.getElementById('artifact-score-tooltip');
    if (tooltip) {
        tooltip.style.visibility = 'hidden';
        tooltip.style.opacity = '0';
        tooltip.style.transform = 'translateY(10px) scale(0.98)';
    }
};

window.showArtifactScoreTooltip = function (element, charIndex, artIndex) {
    if (!element) return;

    let charIdx = charIndex !== undefined ? parseInt(charIndex) : 0;
    const dataList = (typeof globalPersoData !== 'undefined' && globalPersoData && globalPersoData.length > 0)
        ? globalPersoData
        : ((typeof window !== 'undefined' && window.globalPersoData) ? window.globalPersoData : []);
    const p = dataList[charIdx] || dataList[0];
    if (!p || !p.artefacts) return;

    let aIdx = artIndex !== undefined ? parseInt(artIndex) : 0;
    const art = p.artefacts[aIdx];
    if (!art) return;

    const tooltip = getOrCreateTooltip('artifact-score-tooltip');
    if (!tooltip) return;

    syncShowcaseTooltipTheme(tooltip, element);

    const pieceName = t('artifact.' + art.type);
    const rawScore = art.rawScore !== undefined ? art.rawScore : art.score;

    tooltip.innerHTML = `
        <div class="stat-tooltip-content" style="display: flex; flex-direction: column; gap: 6px;">
            <div style="display: flex; align-items: center; justify-content: space-between; gap: 18px; border-bottom: 1px solid rgba(255, 255, 255, 0.15); padding-bottom: 5px;">
                <div style="display: flex; align-items: center; gap: 6px; color: var(--text-always-white); font-size: 12px; white-space: nowrap;">
                    <img src="/assets/simulator/icons/icon_score_white.webp" style="width: 17px; height: 17px;" alt="Score">
                    <span>${t('ui.char.score')} ${t('ui.art.rawScore.title')}</span>
                </div>
                <span style="font-size: 10px; color: rgba(255, 255, 255, 0.5); text-transform: uppercase; letter-spacing: 0.5px; white-space: nowrap;">${pieceName}</span>
            </div>
            
            <div style="font-size: 11px; color: rgba(255, 255, 255, 0.7); margin-top: 2px; line-height: 1.4;">
                ${t('ui.art.rawScore.desc')}
            </div>
            
            <div style="background: var(--shadow-subtle); border-radius: 6px; padding: 6px 8px; margin-top: 4px; display: flex; flex-direction: column; gap: 6px;">
                <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid rgba(255, 255, 255, 0.08); padding-bottom: 6px;">
                    <span style="font-size: 11px; color: rgba(255, 255, 255, 0.8);">${t('ui.art.rawScore.total')}</span>
                    <span style="font-family: monospace; font-size: 12px; color: var(--text-always-white);">${rawScore}</span>
                </div>
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <span style="font-size: 11px; color: rgba(255, 255, 255, 0.8);">${t('ui.art.rawScore.displayed')}</span>
                    <span style="font-family: monospace; font-size: 12px; color: var(--text-always-white);">${art.score}/100</span>
                </div>
            </div>
        </div>
    `;

    tooltip.style.visibility = 'hidden';
    tooltip.style.display = 'block';
    tooltip.style.opacity = '0';
    tooltip.style.transform = 'translateY(10px) scale(0.98)';

    const rect = element.getBoundingClientRect();
    const actualRect = tooltip.getBoundingClientRect();
    const width = actualRect.width || 260;
    const height = actualRect.height || 100;

    let top = rect.top - height - 8;
    if (top < 10) {
        top = rect.bottom + 8;
    }

    let left = rect.left + (rect.width / 2) - (width / 2);
    if (left < 10) left = 10;
    if (left + width > window.innerWidth - 10) {
        left = window.innerWidth - width - 10;
    }

    tooltip.style.left = `${left}px`;
    tooltip.style.top = `${top}px`;
    tooltip.style.visibility = 'visible';
    tooltip.style.opacity = '1';
    tooltip.style.transform = 'translateY(0) scale(1)';
};

function isArtifactStatMatching(artStatKey, targetBaseStatKey, dmgBonusKey) {
    if (!artStatKey || !targetBaseStatKey) return false;
    if (targetBaseStatKey === 'hp') return artStatKey === 'hp' || artStatKey === 'hp_';
    if (targetBaseStatKey === 'atk') return artStatKey === 'atk' || artStatKey === 'atk_';
    if (targetBaseStatKey === 'def') return artStatKey === 'def' || artStatKey === 'def_';
    if (targetBaseStatKey === 'eleMas') return artStatKey === 'eleMas';
    if (targetBaseStatKey === 'critRate_') return artStatKey === 'critRate_';
    if (targetBaseStatKey === 'critDMG_') return artStatKey === 'critDMG_';
    if (targetBaseStatKey === 'enerRech_') return artStatKey === 'enerRech_';
    if (targetBaseStatKey === 'heal_') return artStatKey === 'heal_';
    if (targetBaseStatKey === 'dmgBonus') {
        if (dmgBonusKey && artStatKey === dmgBonusKey) return true;
        return artStatKey.includes('dmg_');
    }
    return artStatKey === targetBaseStatKey;
}

function getBaseStatBreakdown(persoObj, statKey) {
    if (!persoObj || !persoObj.combatStats) return null;
    const s = persoObj.combatStats;
    const fp = persoObj.fightPropMap || {};
    const weapon = persoObj.weapon;
    const artefacts = persoObj.artefacts || [];
    const charName = persoObj.nom || t('ui.char.character');
    const weaponName = weapon ? weapon.name : t('ui.char.weapon');

    const formatPct = (val) => (typeof val === 'number' ? val.toFixed(1) + '%' : val);
    const formatInt = (val) => (typeof val === 'number' ? Math.round(val).toLocaleString() : val);

    const getArtifactLabel = (mainVal, subsVal, isPct = true) => {
        const fmt = isPct ? ((v) => v.toFixed(1) + '%') : ((v) => Math.round(v).toLocaleString());
        if (mainVal > 0 && subsVal > 0) {
            return `${t('ui.char.artifacts')} (${fmt(mainVal)} + ${fmt(subsVal)})`;
        }
        if (mainVal > 0) {
            return `${t('ui.char.artifacts')} (${fmt(mainVal)})`;
        }
        return `${t('ui.char.artifacts')} (${fmt(subsVal)})`;
    };

    if (statKey === 'hp') {
        const totalHp = Math.round(fp[2000] !== undefined ? fp[2000] : s.hp);
        const baseHp = Math.round(persoObj.baseStats?.hp || fp[1] || 0);

        let artHpPctMain = 0;
        let artHpPctSubs = 0;
        let flowerFlat = 0;
        let subsFlatHp = 0;

        artefacts.forEach(art => {
            if (art.mainStat) {
                if (art.mainStat.key === 'hp_') {
                    artHpPctMain += art.mainStat.value;
                } else if (art.mainStat.key === 'hp') {
                    if (art.type === 'EQUIP_BRACER') flowerFlat += art.mainStat.value;
                }
            }
            (art.subStats || []).forEach(sub => {
                if (sub.key === 'hp_') {
                    artHpPctSubs += sub.value;
                } else if (sub.key === 'hp') {
                    subsFlatHp += sub.value;
                }
            });
        });

        const artHpPct = artHpPctMain + artHpPctSubs;
        const artHpFlat = flowerFlat + subsFlatHp;

        let weaponHpPct = 0;
        if (weapon && weapon.subStat && weapon.subStat.key === 'hp_') {
            weaponHpPct = weapon.subStat.value;
        }

        const totalFlatHp = fp[2] !== undefined ? Math.round(fp[2]) : artHpFlat;
        const subsFlat = Math.max(0, totalFlatHp - Math.round(flowerFlat));

        const rawTotalHpPct = (fp[3] !== undefined)
            ? (fp[3] * 100)
            : (baseHp > 0 ? (((totalHp - totalFlatHp) / baseHp - 1) * 100) : 0);
        const totalHpPct = Math.max(0, rawTotalHpPct);
        const residualHpPct = Math.max(0, totalHpPct - artHpPct - weaponHpPct);

        return {
            statKey: 'hp',
            statLabel: t('stat.hp'),
            statIcon: createIcon('hp'),
            totalDisplay: formatInt(totalHp),
            type: 'composite',
            sections: [
                {
                    title: t('ui.statTooltip.baseStat', t('stat.hp')),
                    total: formatInt(baseHp),
                    items: [
                        { label: `${t('ui.char.character')} (${charName})`, value: formatInt(baseHp) }
                    ]
                },
                totalHpPct >= 0.1 || artHpPct > 0 || weaponHpPct > 0 ? {
                    title: t('ui.statTooltip.bonusPct', t('stat.hp_')),
                    total: `+${totalHpPct.toFixed(1)}%`,
                    items: [
                        artHpPct > 0 ? {
                            label: getArtifactLabel(artHpPctMain, artHpPctSubs, true),
                            value: `+${formatPct(artHpPct)}`
                        } : null,
                        weaponHpPct > 0 ? {
                            label: `${t('ui.char.weapon')} (${weaponName})`,
                            value: `+${formatPct(weaponHpPct)}`
                        } : null,
                        residualHpPct >= 0.1 ? {
                            label: `${t('ui.buff.set2p')} / ${t('ui.char.ascension')}`,
                            value: `+${formatPct(residualHpPct)}`
                        } : null
                    ].filter(Boolean)
                } : null,
                totalFlatHp > 0 ? {
                    title: t('ui.statTooltip.bonusFlat', t('stat.hp')),
                    total: `+${formatInt(totalFlatHp)}`,
                    items: [
                        flowerFlat > 0 ? { label: t('artifact.EQUIP_BRACER'), value: `+${formatInt(flowerFlat)}` } : null,
                        subsFlat > 0 ? { label: t('ui.statTooltip.artifactSubstats'), value: `+${formatInt(subsFlat)}` } : null
                    ].filter(Boolean)
                } : null
            ].filter(Boolean)
        };
    }

    if (statKey === 'atk') {
        const totalAtk = Math.round(fp[2001] !== undefined ? fp[2001] : s.atk);
        const totalBaseAtk = Math.round(persoObj.baseStats?.atk || fp[4] || 0);
        const weaponBaseAtk = Math.round(weapon?.baseAtk?.value || 0);
        const charBaseAtk = Math.max(0, totalBaseAtk - weaponBaseAtk);

        let artAtkPctMain = 0;
        let artAtkPctSubs = 0;
        let featherFlat = 0;
        let subsFlatAtk = 0;

        artefacts.forEach(art => {
            if (art.mainStat) {
                if (art.mainStat.key === 'atk_') {
                    artAtkPctMain += art.mainStat.value;
                } else if (art.mainStat.key === 'atk') {
                    if (art.type === 'EQUIP_NECKLACE') featherFlat += art.mainStat.value;
                }
            }
            (art.subStats || []).forEach(sub => {
                if (sub.key === 'atk_') {
                    artAtkPctSubs += sub.value;
                } else if (sub.key === 'atk') {
                    subsFlatAtk += sub.value;
                }
            });
        });

        const artAtkPct = artAtkPctMain + artAtkPctSubs;
        const artAtkFlat = featherFlat + subsFlatAtk;

        let weaponAtkPct = 0;
        if (weapon && weapon.subStat && weapon.subStat.key === 'atk_') {
            weaponAtkPct = weapon.subStat.value;
        }

        const totalFlatAtk = fp[5] !== undefined ? Math.round(fp[5]) : artAtkFlat;
        const subsFlat = Math.max(0, totalFlatAtk - Math.round(featherFlat));

        const rawTotalAtkPct = (fp[6] !== undefined)
            ? (fp[6] * 100)
            : (totalBaseAtk > 0 ? (((totalAtk - totalFlatAtk) / totalBaseAtk - 1) * 100) : 0);
        const totalAtkPct = Math.max(0, rawTotalAtkPct);
        const residualAtkPct = Math.max(0, totalAtkPct - artAtkPct - weaponAtkPct);

        return {
            statKey: 'atk',
            statLabel: t('stat.atk'),
            statIcon: createIcon('atk'),
            totalDisplay: formatInt(totalAtk),
            type: 'composite',
            sections: [
                {
                    title: t('ui.statTooltip.baseStat', t('stat.atk')),
                    total: formatInt(totalBaseAtk),
                    items: [
                        { label: `${t('ui.char.character')} (${charName})`, value: formatInt(charBaseAtk) },
                        weaponBaseAtk > 0 ? { label: `${t('ui.char.weapon')} (${weaponName})`, value: formatInt(weaponBaseAtk) } : null
                    ].filter(Boolean)
                },
                totalAtkPct >= 0.1 || artAtkPct > 0 || weaponAtkPct > 0 ? {
                    title: t('ui.statTooltip.bonusPct', t('stat.atk_')),
                    total: `+${totalAtkPct.toFixed(1)}%`,
                    items: [
                        artAtkPct > 0 ? {
                            label: getArtifactLabel(artAtkPctMain, artAtkPctSubs, true),
                            value: `+${formatPct(artAtkPct)}`
                        } : null,
                        weaponAtkPct > 0 ? {
                            label: `${t('ui.char.weapon')} (${weaponName})`,
                            value: `+${formatPct(weaponAtkPct)}`
                        } : null,
                        residualAtkPct >= 0.1 ? {
                            label: `${t('ui.buff.set2p')} / ${t('ui.char.ascension')}`,
                            value: `+${formatPct(residualAtkPct)}`
                        } : null
                    ].filter(Boolean)
                } : null,
                totalFlatAtk > 0 ? {
                    title: t('ui.statTooltip.bonusFlat', t('stat.atk')),
                    total: `+${formatInt(totalFlatAtk)}`,
                    items: [
                        featherFlat > 0 ? { label: t('artifact.EQUIP_NECKLACE'), value: `+${formatInt(featherFlat)}` } : null,
                        subsFlat > 0 ? { label: t('ui.statTooltip.artifactSubstats'), value: `+${formatInt(subsFlat)}` } : null
                    ].filter(Boolean)
                } : null
            ].filter(Boolean)
        };
    }

    if (statKey === 'def') {
        const totalDef = Math.round(fp[2002] !== undefined ? fp[2002] : s.def);
        const baseDef = Math.round(persoObj.baseStats?.def || fp[7] || 0);

        let artDefPctMain = 0;
        let artDefPctSubs = 0;
        let subsFlatDef = 0;

        artefacts.forEach(art => {
            if (art.mainStat) {
                if (art.mainStat.key === 'def_') {
                    artDefPctMain += art.mainStat.value;
                }
            }
            (art.subStats || []).forEach(sub => {
                if (sub.key === 'def_') {
                    artDefPctSubs += sub.value;
                } else if (sub.key === 'def') {
                    subsFlatDef += sub.value;
                }
            });
        });

        const artDefPct = artDefPctMain + artDefPctSubs;
        const artDefFlat = subsFlatDef;

        let weaponDefPct = 0;
        if (weapon && weapon.subStat && weapon.subStat.key === 'def_') {
            weaponDefPct = weapon.subStat.value;
        }

        const totalFlatDef = fp[8] !== undefined ? Math.round(fp[8]) : artDefFlat;
        const rawTotalDefPct = (fp[9] !== undefined)
            ? (fp[9] * 100)
            : (baseDef > 0 ? (((totalDef - totalFlatDef) / baseDef - 1) * 100) : 0);
        const totalDefPct = Math.max(0, rawTotalDefPct);
        const residualDefPct = Math.max(0, totalDefPct - artDefPct - weaponDefPct);

        return {
            statKey: 'def',
            statLabel: t('stat.def'),
            statIcon: createIcon('def'),
            totalDisplay: formatInt(totalDef),
            type: 'composite',
            sections: [
                {
                    title: t('ui.statTooltip.baseStat', t('stat.def')),
                    total: formatInt(baseDef),
                    items: [
                        { label: `${t('ui.char.character')} (${charName})`, value: formatInt(baseDef) }
                    ]
                },
                totalDefPct >= 0.1 || artDefPct > 0 || weaponDefPct > 0 ? {
                    title: t('ui.statTooltip.bonusPct', t('stat.def_')),
                    total: `+${totalDefPct.toFixed(1)}%`,
                    items: [
                        artDefPct > 0 ? {
                            label: getArtifactLabel(artDefPctMain, artDefPctSubs, true),
                            value: `+${formatPct(artDefPct)}`
                        } : null,
                        weaponDefPct > 0 ? {
                            label: `${t('ui.char.weapon')} (${weaponName})`,
                            value: `+${formatPct(weaponDefPct)}`
                        } : null,
                        residualDefPct >= 0.1 ? {
                            label: `${t('ui.buff.set2p')} / ${t('ui.char.ascension')}`,
                            value: `+${formatPct(residualDefPct)}`
                        } : null
                    ].filter(Boolean)
                } : null,
                totalFlatDef > 0 ? {
                    title: t('ui.statTooltip.bonusFlat', t('stat.def')),
                    total: `+${formatInt(totalFlatDef)}`,
                    items: [
                        { label: t('ui.statTooltip.artifactSubstats'), value: `+${formatInt(totalFlatDef)}` }
                    ]
                } : null
            ].filter(Boolean)
        };
    }

    if (statKey === 'critRate_') {
        const totalVal = fp[20] !== undefined ? (fp[20] * 100) : s.cr;
        const baseNat = 5.0;

        let weaponVal = (weapon && weapon.subStat && weapon.subStat.key === 'critRate_') ? weapon.subStat.value : 0;
        let artMainVal = 0;
        let artSubsVal = 0;

        artefacts.forEach(art => {
            if (art.mainStat && art.mainStat.key === 'critRate_') artMainVal += art.mainStat.value;
            (art.subStats || []).forEach(sub => {
                if (sub.key === 'critRate_') artSubsVal += sub.value;
            });
        });
        const artVal = artMainVal + artSubsVal;
        const residualVal = Math.max(0, totalVal - baseNat - weaponVal - artVal);

        return {
            statKey: 'critRate_',
            statLabel: t('stat.critRate_'),
            statIcon: createIcon('critRate_'),
            totalDisplay: formatPct(totalVal),
            type: 'simple',
            items: [
                { label: `${t('ui.char.base')} (${t('ui.char.character')})`, value: formatPct(baseNat) },
                weaponVal > 0 ? { label: `${t('ui.char.weapon')} (${weaponName})`, value: `+${formatPct(weaponVal)}` } : null,
                artVal > 0 ? { label: getArtifactLabel(artMainVal, artSubsVal, true), value: `+${formatPct(artVal)}` } : null,
                residualVal >= 0.1 ? { label: `${t('ui.char.ascension')} / ${t('ui.buff.set2p')}`, value: `+${formatPct(residualVal)}` } : null
            ].filter(Boolean)
        };
    }

    if (statKey === 'critDMG_') {
        const totalVal = fp[22] !== undefined ? (fp[22] * 100) : s.cd;
        const baseNat = 50.0;

        let weaponVal = (weapon && weapon.subStat && weapon.subStat.key === 'critDMG_') ? weapon.subStat.value : 0;
        let artMainVal = 0;
        let artSubsVal = 0;

        artefacts.forEach(art => {
            if (art.mainStat && art.mainStat.key === 'critDMG_') artMainVal += art.mainStat.value;
            (art.subStats || []).forEach(sub => {
                if (sub.key === 'critDMG_') artSubsVal += sub.value;
            });
        });
        const artVal = artMainVal + artSubsVal;
        const residualVal = Math.max(0, totalVal - baseNat - weaponVal - artVal);

        return {
            statKey: 'critDMG_',
            statLabel: t('stat.critDMG_'),
            statIcon: createIcon('critDMG_'),
            totalDisplay: formatPct(totalVal),
            type: 'simple',
            items: [
                { label: `${t('ui.char.base')} (${t('ui.char.character')})`, value: formatPct(baseNat) },
                weaponVal > 0 ? { label: `${t('ui.char.weapon')} (${weaponName})`, value: `+${formatPct(weaponVal)}` } : null,
                artVal > 0 ? { label: getArtifactLabel(artMainVal, artSubsVal, true), value: `+${formatPct(artVal)}` } : null,
                residualVal >= 0.1 ? { label: `${t('ui.char.ascension')} / ${t('ui.buff.set2p')}`, value: `+${formatPct(residualVal)}` } : null
            ].filter(Boolean)
        };
    }

    if (statKey === 'enerRech_') {
        const totalVal = fp[23] !== undefined ? (fp[23] * 100) : s.er;
        const baseNat = 100.0;

        let weaponVal = (weapon && weapon.subStat && weapon.subStat.key === 'enerRech_') ? weapon.subStat.value : 0;
        let artMainVal = 0;
        let artSubsVal = 0;

        artefacts.forEach(art => {
            if (art.mainStat && art.mainStat.key === 'enerRech_') artMainVal += art.mainStat.value;
            (art.subStats || []).forEach(sub => {
                if (sub.key === 'enerRech_') artSubsVal += sub.value;
            });
        });
        const artVal = artMainVal + artSubsVal;
        const residualVal = Math.max(0, totalVal - baseNat - weaponVal - artVal);

        return {
            statKey: 'enerRech_',
            statLabel: t('stat.enerRech_'),
            statIcon: createIcon('enerRech_'),
            totalDisplay: formatPct(totalVal),
            type: 'simple',
            items: [
                { label: `${t('ui.char.base')} (${t('ui.char.character')})`, value: formatPct(baseNat) },
                weaponVal > 0 ? { label: `${t('ui.char.weapon')} (${weaponName})`, value: `+${formatPct(weaponVal)}` } : null,
                artVal > 0 ? { label: getArtifactLabel(artMainVal, artSubsVal, true), value: `+${formatPct(artVal)}` } : null,
                residualVal >= 0.1 ? { label: `${t('ui.buff.set2p')} / ${t('ui.char.ascension')}`, value: `+${formatPct(residualVal)}` } : null
            ].filter(Boolean)
        };
    }

    if (statKey === 'eleMas') {
        const totalVal = Math.round(fp[28] !== undefined ? fp[28] : (s.em || s.eleMas || 0));

        let weaponVal = (weapon && weapon.subStat && weapon.subStat.key === 'eleMas') ? Math.round(weapon.subStat.value) : 0;
        let artMainVal = 0;
        let artSubsVal = 0;

        artefacts.forEach(art => {
            if (art.mainStat && art.mainStat.key === 'eleMas') artMainVal += Math.round(art.mainStat.value);
            (art.subStats || []).forEach(sub => {
                if (sub.key === 'eleMas') artSubsVal += Math.round(sub.value);
            });
        });
        const artVal = artMainVal + artSubsVal;
        const residualVal = Math.max(0, totalVal - weaponVal - artVal);

        return {
            statKey: 'eleMas',
            statLabel: t('stat.eleMas'),
            statIcon: createIcon('eleMas'),
            totalDisplay: formatInt(totalVal),
            type: 'simple',
            items: [
                weaponVal > 0 ? { label: `${t('ui.char.weapon')} (${weaponName})`, value: `+${formatInt(weaponVal)}` } : null,
                artVal > 0 ? { label: getArtifactLabel(artMainVal, artSubsVal, false), value: `+${formatInt(artVal)}` } : null,
                residualVal >= 1 ? { label: `${t('ui.buff.set2p')} / ${t('ui.char.ascension')}`, value: `+${formatInt(residualVal)}` } : null
            ].filter(Boolean)
        };
    }

    if (statKey === 'heal_') {
        const totalVal = fp[26] !== undefined ? (fp[26] * 100) : (s.hb || 0);

        let artMainVal = 0;
        artefacts.forEach(art => {
            if (art.mainStat && art.mainStat.key === 'heal_') artMainVal += art.mainStat.value;
        });
        const residualVal = Math.max(0, totalVal - artMainVal);

        return {
            statKey: 'heal_',
            statLabel: t('stat.heal_'),
            statIcon: createIcon('heal_'),
            totalDisplay: formatPct(totalVal),
            type: 'simple',
            items: [
                artMainVal > 0 ? { label: `${t('ui.char.artifacts')} (${t('artifact.EQUIP_DRESS')})`, value: `+${formatPct(artMainVal)}` } : null,
                residualVal >= 0.1 ? { label: `${t('ui.buff.set2p')} / ${t('ui.char.ascension')}`, value: `+${formatPct(residualVal)}` } : null
            ].filter(Boolean)
        };
    }

    if (statKey === 'dmgBonus') {
        const totalVal = s.dmgBonus;
        const dmgStat = formatStat(s.dmgBonusKey, s.dmgBonus / 100);

        let weaponVal = (weapon && weapon.subStat && weapon.subStat.key === s.dmgBonusKey) ? weapon.subStat.value : 0;
        let artMainVal = 0;
        artefacts.forEach(art => {
            if (art.mainStat && art.mainStat.key === s.dmgBonusKey) artMainVal += art.mainStat.value;
        });
        const residualVal = Math.max(0, totalVal - weaponVal - artMainVal);

        return {
            statKey: 'dmgBonus',
            statLabel: dmgStat.label,
            statIcon: dmgStat.icon,
            totalDisplay: formatPct(totalVal),
            type: 'simple',
            items: [
                artMainVal > 0 ? { label: `${t('ui.char.artifacts')} (${t('artifact.EQUIP_RING')})`, value: `+${formatPct(artMainVal)}` } : null,
                weaponVal > 0 ? { label: `${t('ui.char.weapon')} (${weaponName})`, value: `+${formatPct(weaponVal)}` } : null,
                residualVal >= 0.1 ? { label: `${t('ui.buff.set2p')} / ${t('ui.char.ascension')}`, value: `+${formatPct(residualVal)}` } : null
            ].filter(Boolean)
        };
    }

    return null;
}

window.showBaseStatTooltip = function (element, charIndex, statKey) {
    if (!element) return;

    let charIdx = charIndex;
    if (charIdx === null || charIdx === undefined || isNaN(charIdx)) {
        charIdx = element.dataset.charIndex !== undefined && element.dataset.charIndex !== ''
            ? parseInt(element.dataset.charIndex)
            : 0;
    }
    const dataList = (typeof globalPersoData !== 'undefined' && globalPersoData && globalPersoData.length > 0)
        ? globalPersoData
        : ((typeof window !== 'undefined' && window.globalPersoData) ? window.globalPersoData : []);
    const p = dataList[charIdx] || dataList[0];
    if (!p) return;

    const sKey = statKey || element.dataset.statKey;
    if (!sKey) return;

    const breakdown = getBaseStatBreakdown(p, sKey);
    if (!breakdown) return;

    const tooltip = getOrCreateTooltip('base-stat-tooltip');
    if (!tooltip) return;

    const showcaseWrapper = syncShowcaseTooltipTheme(tooltip, element);

    // Cross-highlight matching artifact main stats and substats
    const dmgBonusKey = p.combatStats?.dmgBonusKey;
    const equipArea = showcaseWrapper ? showcaseWrapper.querySelector('.equipment-area') : document.querySelector('.equipment-area');
    if (equipArea) {
        const artItems = equipArea.querySelectorAll('[data-stat-key]');
        artItems.forEach(item => {
            const itemKey = item.dataset.statKey;
            if (isArtifactStatMatching(itemKey, sKey, dmgBonusKey)) {
                item.classList.add('highlighted-by-base-stat');
            } else {
                item.classList.remove('highlighted-by-base-stat');
            }
        });
    }

    let contentHtml = '';
    if (breakdown.type === 'composite') {
        contentHtml = breakdown.sections.map(section => {
            if (!section || !section.items || section.items.length === 0) return '';
            const itemsHtml = section.items.map(item => `
                <div style="display: flex; justify-content: space-between; align-items: center; font-size: 11px; padding: 1px 0 1px 8px; color: rgba(255, 255, 255, 0.75);">
                    <div style="display: flex; align-items: center; gap: 5px; min-width: 0; flex: 1;">
                        <span style="color: rgba(255, 255, 255, 0.35); flex-shrink: 0;">•</span>
                        <span style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${item.label}</span>
                    </div>
                    <span style="font-family: 'ShinShin', sans-serif; font-weight: normal; color: rgba(255, 255, 255, 0.75); margin-left: 6px; flex-shrink: 0;">${item.value}</span>
                </div>
            `).join('');

            return `
                <div style="margin-bottom: 5px;">
                    <div style="display: flex; justify-content: space-between; align-items: center; font-size: 11px; font-weight: normal; color: rgba(255, 255, 255, 0.9); margin-bottom: 2px;">
                        <span>${section.title}</span>
                        <span style="color: var(--text-always-white); font-weight: normal; font-family: 'ShinShin', sans-serif;">${section.total}</span>
                    </div>
                    <div style="display: flex; flex-direction: column;">
                        ${itemsHtml}
                    </div>
                </div>
            `;
        }).join('');
    } else {
        const itemsHtml = (breakdown.items || []).map(item => `
            <div style="display: flex; justify-content: space-between; align-items: center; font-size: 11px; padding: 2px 0 2px 4px; color: rgba(255, 255, 255, 0.85);">
                <div style="display: flex; align-items: center; gap: 5px; min-width: 0; flex: 1;">
                    <span style="color: rgba(255, 255, 255, 0.35); flex-shrink: 0;">•</span>
                    <span style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${item.label}</span>
                </div>
                <span style="font-family: 'ShinShin', sans-serif; font-weight: normal; color: var(--text-always-white); margin-left: 6px; flex-shrink: 0;">${item.value}</span>
            </div>
        `).join('');

        contentHtml = `
            <div style="display: flex; flex-direction: column; gap: 2px; margin-top: 2px;">
                ${itemsHtml}
            </div>
        `;
    }

    tooltip.innerHTML = `
        <div class="stat-tooltip-content" style="display: flex; flex-direction: column; gap: 6px;">
            <div style="display: flex; align-items: center; justify-content: space-between; gap: 18px; border-bottom: 1px solid rgba(255, 255, 255, 0.15); padding-bottom: 5px;">
                <div style="display: flex; align-items: center; gap: 6px; font-weight: normal; color: var(--text-always-white); font-size: 12px; white-space: nowrap;">
                    ${breakdown.statIcon}
                    <span>${breakdown.statLabel}</span>
                </div>
                <span style="color: var(--text-always-white); font-weight: normal; font-size: 13px; white-space: nowrap;">${breakdown.totalDisplay}</span>
            </div>
            ${contentHtml}
        </div>
    `;

    tooltip.style.visibility = 'hidden';
    tooltip.style.display = 'block';
    tooltip.style.opacity = '0';
    tooltip.style.transform = 'translateY(10px) scale(0.98)';

    const rect = element.getBoundingClientRect();
    const actualRect = tooltip.getBoundingClientRect();
    const width = actualRect.width || 260;
    const height = actualRect.height || 140;

    let top = rect.top - height - 8;
    if (top < 10) {
        top = rect.bottom + 8;
    }

    let left = rect.left + (rect.width / 2) - (width / 2);
    if (left < 10) left = 10;
    if (left + width > window.innerWidth - 10) {
        left = window.innerWidth - width - 10;
    }

    tooltip.style.left = `${left}px`;
    tooltip.style.top = `${top}px`;
    tooltip.style.visibility = 'visible';
    tooltip.style.opacity = '1';
    tooltip.style.transform = 'translateY(0) scale(1)';
};

window.hideBaseStatTooltip = function () {
    const tooltip = document.getElementById('base-stat-tooltip');
    if (tooltip) {
        tooltip.style.visibility = 'hidden';
        tooltip.style.opacity = '0';
        tooltip.style.transform = 'translateY(10px) scale(0.98)';
    }
    document.querySelectorAll('.highlighted-by-base-stat').forEach(el => {
        el.classList.remove('highlighted-by-base-stat');
    });
};

if (typeof window !== 'undefined') {
    window.showShowcaseTooltip = window.showCombatStatTooltip;
}

if (typeof document !== 'undefined' && !window._tooltipTouchDismissBound) {
    window._tooltipTouchDismissBound = true;
    document.addEventListener('pointerdown', (e) => {
        if (e.pointerType !== 'touch') return;
        const trigger = e.target.closest && e.target.closest('[onmouseenter]');
        if (!trigger) {
            window.hideGlobalTooltip && window.hideGlobalTooltip();
            window.hideTeammateTooltip && window.hideTeammateTooltip();
            window.hideCombatStatTooltip && window.hideCombatStatTooltip();
            window.hideArtifactStatTooltip && window.hideArtifactStatTooltip();
            window.hideBaseStatTooltip && window.hideBaseStatTooltip();
            window.hideSpiderStatTooltip && window.hideSpiderStatTooltip();
        }
    }, { passive: true });
}

export { ensureAllTooltips, resolveIconFromKey, getLocalizedItemName };
