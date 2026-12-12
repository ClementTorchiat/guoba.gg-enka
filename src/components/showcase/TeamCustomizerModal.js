// src/components/showcase/TeamCustomizerModal.js
import { t, LANG } from '../../scripts/i18n.js';
import { getLabel } from '../../scripts/data.js';
import {
    hasTeamAlternatives,
    hasSlotAlternatives,
    getSlotTeamPool,
    getEffectiveTeam,
    getTeammateFullKey,
    isTeamCustomized,
    isSlotCustomized,
    isTeammateOwned
} from '../../scripts/teamCustomization.js';

const ICON_BASE_PATH = '/assets/simulator/icons/';
const DEFAULT_ELEMENT_COLORS = {
    pyro: '#f87171',
    hydro: '#60a5fa',
    electro: '#c084fc',
    anemo: '#4ade80',
    cryo: '#93c5fd',
    geo: '#fcd34d',
    dendro: '#86efac'
};

let modalState = {
    isOpen: false,
    charIndex: 0,
    selectedSlotIndex: 0
};

function escapeHtml(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function getElementColors() {
    return (typeof window !== 'undefined' && window.ELEMENT_COLORS) || DEFAULT_ELEMENT_COLORS;
}

function resolveItemIcon(key) {
    if (!key || typeof window === 'undefined') return null;
    if (window.ITEM_ICON_MAP?.[key]) return window.ITEM_ICON_MAP[key];
    if (window.resolveIconFromKey) return window.resolveIconFromKey(key);
    return null;
}

function resolveItemName(key) {
    if (!key || typeof window === 'undefined') return '';
    if (window.getLocalizedItemName) return window.getLocalizedItemName(key) || key;
    if (window.HASH_TO_KEY && window.getText) {
        const hash = Object.keys(window.HASH_TO_KEY).find(h => window.HASH_TO_KEY[h] === key);
        if (hash) return window.getText(hash);
    }
    return key;
}

function resolveMateDisplayName(mate) {
    const resolveFn = (typeof window !== 'undefined' && window.resolveTeammateName)
        ? window.resolveTeammateName
        : (n => n);
    const names = Array.isArray(mate.name) ? mate.name : (mate.name ? [mate.name] : []);
    const elems = Array.isArray(mate.element) ? mate.element : (mate.element ? [mate.element] : []);
    if (names.length > 0) {
        return names.map(n => resolveFn(n, elems[0])).join(' / ');
    }
    return mate.role || '?';
}

function getMateAvatarUrl(mate) {
    const names = Array.isArray(mate.name) ? mate.name : (mate.name ? [mate.name] : []);
    const elems = Array.isArray(mate.element) ? mate.element : (mate.element ? [mate.element] : []);
    if (names[0]) return `https://enka.network/ui/UI_AvatarIcon_${names[0]}.png`;
    if (elems[0]) return `${ICON_BASE_PATH}icon_${elems[0]}.webp`;
    return `${ICON_BASE_PATH}icon_empty_slot.svg`;
}

function formatCompactBuffValue(statKey, val) {
    if (typeof val !== 'number') return null;
    const shortLabelsFr = {
        atk_: 'ATQ', atk: 'ATQ', hp_: 'PV', hp: 'PV', def_: 'DÉF', def: 'DÉF',
        eleMas: 'EM', enerRech_: 'ER', critRate_: 'TC', critDMG_: 'DC',
        elemental_dmg_: 'DGT Élem.', pyro_dmg_: 'Pyro', hydro_dmg_: 'Hydro',
        cryo_dmg_: 'Cryo', geo_dmg_: 'Géo', anemo_dmg_: 'Anémo',
        electro_dmg_: 'Électro', dendro_dmg_: 'Dendro', physical_dmg_: 'Phys.'
    };
    const shortLabelsEn = {
        atk_: 'ATK', atk: 'ATK', hp_: 'HP', hp: 'HP', def_: 'DEF', def: 'DEF',
        eleMas: 'EM', enerRech_: 'ER', critRate_: 'CR', critDMG_: 'CD',
        elemental_dmg_: 'Elem. DMG', pyro_dmg_: 'Pyro', hydro_dmg_: 'Hydro',
        cryo_dmg_: 'Cryo', geo_dmg_: 'Geo', anemo_dmg_: 'Anemo',
        electro_dmg_: 'Electro', dendro_dmg_: 'Dendro', physical_dmg_: 'Phys.'
    };
    const lang = (typeof window !== 'undefined' && window.GUOBA_LANG) || LANG || 'fr';
    const labels = lang === 'en' ? shortLabelsEn : shortLabelsFr;
    const lbl = labels[statKey] || statKey;
    const isPct = statKey.endsWith('_');
    const formatted = isPct
        ? `+${Number((val * 100).toFixed(1))}%`
        : `+${Math.round(val)}`;
    return `${formatted} ${lbl}`;
}

function collectMateBuffBadges(mate) {
    if (typeof window === 'undefined' || !mate) return [];
    const badges = [];
    const seen = new Set();
    const names = Array.isArray(mate.name) ? mate.name : (mate.name ? [mate.name] : []);
    const cons = mate.cons !== undefined && mate.cons !== null ? parseInt(mate.cons, 10) : 6;

    const pushStats = (statsObj) => {
        if (!statsObj || typeof statsObj !== 'object') return;
        Object.entries(statsObj).forEach(([k, v]) => {
            const text = formatCompactBuffValue(k, v);
            if (text && !seen.has(text)) {
                seen.add(text);
                badges.push(text);
            }
        });
    };

    names.forEach(n => {
        const tmData = window.TEAMMATE_BUFFS?.[n];
        if (tmData?.buffs) {
            tmData.buffs.forEach(b => {
                if (b.cons !== undefined && cons < b.cons) return;
                if (b.active === false) return;
                pushStats(b.stats);
            });
        }
    });

    if (mate.weapon && window.TEAMMATE_WEAPON_BUFFS?.[mate.weapon]) {
        const wData = window.TEAMMATE_WEAPON_BUFFS[mate.weapon];
        const wBuffs = wData.buffs || [wData];
        wBuffs.forEach(b => pushStats(b.stats));
    }

    if (mate.artifact && window.TEAMMATE_SET_BUFFS?.[mate.artifact]) {
        const sData = window.TEAMMATE_SET_BUFFS[mate.artifact];
        if (sData.isDynamicElementBuff) {
            const lbl = formatCompactBuffValue('elemental_dmg_', 0.4);
            if (lbl && !seen.has(lbl)) {
                seen.add(lbl);
                badges.push(lbl);
            }
        } else {
            const sBuffs = sData.buffs || [sData];
            sBuffs.forEach(b => pushStats(b.stats));
        }
    }

    return badges.slice(0, 4);
}

function ensureModalOverlay() {
    if (typeof document === 'undefined') return null;
    let overlay = document.getElementById('team-customizer-overlay');
    if (!overlay) {
        overlay = document.createElement('div');
        overlay.id = 'team-customizer-overlay';
        overlay.className = 'team-customizer-overlay';
        overlay.setAttribute('aria-hidden', 'true');
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) closeTeamCustomizerModal();
        });
        document.body.appendChild(overlay);
    }

    if (!window._teamCustomizerEscBound) {
        window._teamCustomizerEscBound = true;
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && modalState.isOpen) {
                closeTeamCustomizerModal();
            }
        });
    }

    return overlay;
}

export function renderTeamCustomizerInner(persoObj, charIndex, selectedSlotIndex, ownedList = []) {
    if (!persoObj || !persoObj.activeBuild || !hasTeamAlternatives(persoObj.activeBuild)) return '';

    const build = persoObj.activeBuild;
    const effectiveTeam = getEffectiveTeam(persoObj, build);
    const customized = isTeamCustomized(persoObj, build);
    const elemColors = getElementColors();

    let safeSlotIdx = Math.max(0, Math.min(effectiveTeam.length - 1, selectedSlotIndex || 0));
    if (!hasSlotAlternatives(build, safeSlotIdx)) {
        const firstCustomizable = effectiveTeam.findIndex((_, idx) => hasSlotAlternatives(build, idx));
        if (firstCustomizable !== -1) safeSlotIdx = firstCustomizable;
    }
    const pool = getSlotTeamPool(build, safeSlotIdx);
    const activeSlotMate = effectiveTeam[safeSlotIdx];
    const activeSlotKey = getTeammateFullKey(activeSlotMate);
    const activeSlotName = resolveMateDisplayName(activeSlotMate);

    const effectiveNames = new Map();
    effectiveTeam.forEach((m, i) => {
        const n = Array.isArray(m.name) ? m.name[0] : m.name;
        if (n) effectiveNames.set(n, i);
    });

    const charElement = persoObj.combatStats?.dmgBonusKey
        ? persoObj.combatStats.dmgBonusKey.replace('_dmg_', '')
        : 'pyro';
    const charBg = elemColors[charElement] || '#333';
    const charImg = persoObj.image ? persoObj.image.replace('Side_', '') : '';

    // Vérifier si "Adapter à ma box" est pertinent (au moins un allié non possédé a une alternative possédée libre dans son slot)
    const hasOwnedData = Array.isArray(ownedList) && ownedList.length > 0;
    const canAdaptToBox = hasOwnedData && effectiveTeam.some((m, idx) => {
        if (isTeammateOwned(m, ownedList) || !hasSlotAlternatives(build, idx)) return false;
        const slotPool = getSlotTeamPool(build, idx);
        return slotPool.some(alt => {
            const n = Array.isArray(alt.name) ? alt.name[0] : alt.name;
            return n && !effectiveNames.has(n) && isTeammateOwned(alt, ownedList);
        });
    });

    // 4-slot header bar
    const mainSlotHtml = `
        <div class="tcm-slot-card is-main" title="${escapeHtml(persoObj.nom)}">
            <div class="tcm-slot-avatar" style="background:${charBg};">
                <img src="${escapeHtml(charImg)}" alt="${escapeHtml(persoObj.nom)}" decoding="async">
            </div>
            <div class="tcm-slot-meta">
                <span class="tcm-slot-name">${escapeHtml(persoObj.nom)}</span>
                <span class="tcm-slot-sub">${escapeHtml(t('ui.teamCustom.mainChar') || 'Personnage')}</span>
            </div>
        </div>
    `;

    const allySlotsHtml = effectiveTeam.map((mate, idx) => {
        const elems = Array.isArray(mate.element) ? mate.element : [mate.element];
        const bg = elemColors[elems[0]] || '#333';
        const avatarUrl = getMateAvatarUrl(mate);
        const name = resolveMateDisplayName(mate);
        const isSelected = idx === safeSlotIdx;
        const slotCanSwap = hasSlotAlternatives(build, idx);
        const slotModified = slotCanSwap && isSlotCustomized(persoObj, idx, build);
        const owned = hasOwnedData && isTeammateOwned(mate, ownedList);
        const consTag = mate.cons ? `<span class="tcm-mini-cons">C${escapeHtml(mate.cons)}</span>` : '';

        return `
            <button type="button"
                    class="tcm-slot-card is-ally ${isSelected ? 'is-selected' : ''} ${slotModified ? 'is-modified' : ''}"
                    ${slotCanSwap ? `onclick="selectTeamCustomizerSlot(${charIndex}, ${idx})"` : 'disabled'}>
                <div class="tcm-slot-avatar" style="background:${bg};">
                    <img src="${escapeHtml(avatarUrl)}" alt="${escapeHtml(name)}" onerror="this.src='${ICON_BASE_PATH}icon_${elems[0] || 'unknown'}.webp'" decoding="async">
                    ${consTag}
                </div>
                <div class="tcm-slot-meta">
                    <span class="tcm-slot-name">${escapeHtml(name)}</span>
                    <span class="tcm-slot-sub">
                        ${escapeHtml(mate.role || '')}${slotModified ? ` · <span class="tcm-modified-tag">${escapeHtml(t('ui.teamCustom.customBadge') || 'Modifié')}</span>` : ''}${!slotModified && owned ? ` · <span class="tcm-owned-tag">${escapeHtml(t('ui.teamCustom.statusOwned') || 'Possédé')}</span>` : ''}
                    </span>
                </div>
            </button>
        `;
    }).join('');

    // Tri du pool : 1) Actuel sur ce slot, 2) Par défaut ou Possédé, 3) Autres alternatives
    const sortedPool = [...pool].sort((a, b) => {
        const aCurrent = a._key === activeSlotKey ? 0 : 1;
        const bCurrent = b._key === activeSlotKey ? 0 : 1;
        if (aCurrent !== bCurrent) return aCurrent - bCurrent;

        const aOwned = hasOwnedData && isTeammateOwned(a, ownedList) ? 0 : 1;
        const bOwned = hasOwnedData && isTeammateOwned(b, ownedList) ? 0 : 1;
        if (aOwned !== bOwned) return aOwned - bOwned;

        const aDef = a._isDefault ? 0 : 1;
        const bDef = b._isDefault ? 0 : 1;
        return aDef - bDef;
    });

    const cardsHtml = sortedPool.map(alt => {
        const elems = Array.isArray(alt.element) ? alt.element : [alt.element];
        const elemColor = elemColors[elems[0]] || '#555';
        const avatarUrl = getMateAvatarUrl(alt);
        const name = resolveMateDisplayName(alt);
        const isCurrentOnSlot = alt._key === activeSlotKey;
        const altMainName = Array.isArray(alt.name) ? alt.name[0] : alt.name;
        const otherSlotIdx = (!isCurrentOnSlot && altMainName && effectiveNames.has(altMainName))
            ? effectiveNames.get(altMainName)
            : -1;
        const isInOtherSlot = otherSlotIdx !== -1;
        const owned = hasOwnedData && isTeammateOwned(alt, ownedList);

        const setIcon = alt.artifact ? resolveItemIcon(alt.artifact) : null;
        const setName = alt.artifact ? resolveItemName(alt.artifact) : '';
        const wpnIcon = alt.weapon ? resolveItemIcon(alt.weapon) : null;
        const wpnName = alt.weapon ? resolveItemName(alt.weapon) : '';

        const buffBadges = collectMateBuffBadges(alt);

        const statusPills = [];
        if (isCurrentOnSlot) {
            statusPills.push(`<span class="tcm-pill tcm-pill-active">${escapeHtml(t('ui.teamCustom.statusActive') || 'Actuel')}</span>`);
        } else if (isInOtherSlot) {
            statusPills.push(`<span class="tcm-pill tcm-pill-swap">${escapeHtml(t('ui.teamCustom.statusInTeam') || 'Échanger')}</span>`);
        }
        if (alt._isDefault) {
            statusPills.push(`<span class="tcm-pill tcm-pill-default">${escapeHtml(t('ui.teamCustom.statusDefault') || 'Par défaut')}</span>`);
        }
        if (owned) {
            statusPills.push(`<span class="tcm-pill tcm-pill-owned">${escapeHtml(t('ui.teamCustom.statusOwned') || 'Possédé')}</span>`);
        }

        const equipParts = [];
        if (setName) {
            equipParts.push(`
                <span class="tcm-equip-chip" title="${escapeHtml(setName)}">
                    ${setIcon ? `<img src="${escapeHtml(setIcon)}" alt="" decoding="async" onerror="this.style.display='none'">` : ''}
                    <span>${escapeHtml(setName)}</span>
                </span>
            `);
        }
        if (wpnName) {
            equipParts.push(`
                <span class="tcm-equip-chip" title="${escapeHtml(wpnName)}">
                    ${wpnIcon ? `<img src="${escapeHtml(wpnIcon)}" alt="" decoding="async" onerror="this.style.display='none'">` : ''}
                    <span>${escapeHtml(wpnName)}</span>
                </span>
            `);
        }

        const buffsHtml = buffBadges.length > 0
            ? `<div class="tcm-buffs-row">${buffBadges.map(b => `<span class="tcm-buff-tag">${escapeHtml(b)}</span>`).join('')}</div>`
            : '';

        const encodedKey = encodeURIComponent(alt._key);
        return `
            <button type="button"
                    class="tcm-alt-card ${isCurrentOnSlot ? 'is-current' : ''} ${isInOtherSlot ? 'is-in-team' : ''}"
                    style="--tcm-elem:${elemColor};"
                    onclick="selectCustomTeammate(${charIndex}, ${safeSlotIdx}, decodeURIComponent('${encodedKey}'))">
                <div class="tcm-alt-top">
                    <div class="tcm-alt-avatar" style="background:${elemColor};">
                        <img src="${escapeHtml(avatarUrl)}" alt="${escapeHtml(name)}" onerror="this.src='${ICON_BASE_PATH}icon_${elems[0] || 'unknown'}.webp'" decoding="async">
                        ${alt.cons ? `<span class="tcm-mini-cons">C${escapeHtml(alt.cons)}</span>` : ''}
                    </div>
                    <div class="tcm-alt-info">
                        <div class="tcm-alt-name-row">
                            <span class="tcm-alt-name">${escapeHtml(name)}</span>
                            ${alt.role ? `<span class="tcm-alt-role">${escapeHtml(alt.role)}</span>` : ''}
                        </div>
                        <div class="tcm-pills-row">${statusPills.join('')}</div>
                    </div>
                </div>
                ${equipParts.length > 0 ? `<div class="tcm-equip-row">${equipParts.join('')}</div>` : ''}
                ${buffsHtml}
            </button>
        `;
    }).join('');

    const buildTitle = getLabel(build.name) || build.key || '';

    return `
            <div class="tcm-header">
                <div class="tcm-header-titles">
                    <div class="tcm-title-row">
                        <h3 id="team-customizer-title">${escapeHtml(t('ui.teamCustom.modalTitle') || "Personnaliser l'équipe")}</h3>
                    </div>
                    <p class="tcm-subtitle">${escapeHtml(persoObj.nom)} · ${escapeHtml(buildTitle)}</p>
                </div>
                <button type="button" class="modal-close-btn tcm-close-btn" onclick="closeTeamCustomizer()" aria-label="${escapeHtml(t('ui.close') || 'Fermer')}">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <line x1="18" y1="6" x2="6" y2="18"></line>
                        <line x1="6" y1="6" x2="18" y2="18"></line>
                    </svg>
                </button>
            </div>

            <div class="tcm-slots-section">
                <div class="tcm-slots-grid">
                    ${mainSlotHtml}
                    ${allySlotsHtml}
                </div>
            </div>

            <div class="tcm-toolbar">
                <span class="tcm-slot-hint">
                    ${t('ui.teamCustom.replacingHint', escapeHtml(activeSlotName)) || `Remplacer <strong>${escapeHtml(activeSlotName)}</strong> par :`}
                </span>
                <div class="tcm-toolbar-actions">
                    ${canAdaptToBox ? `
                        <button type="button" class="tcm-action-btn tcm-action-adapt" onclick="adaptCustomTeamToBox(${charIndex})">
                            ${escapeHtml(t('ui.teamCustom.adaptToBox') || 'Adapter à ma box')}
                        </button>
                    ` : ''}
                    <button type="button" class="tcm-action-btn tcm-action-reset" onclick="resetCustomTeamAction(${charIndex})" ${customized ? '' : 'disabled'}>
                        ↺ ${escapeHtml(t('ui.teamCustom.reset') || 'Par défaut')}
                    </button>
                </div>
            </div>

            <div class="tcm-pool-scroll">
                <div class="tcm-pool-grid">
                    ${cardsHtml}
                </div>
            </div>

            <div class="tcm-footer-note">
                ${escapeHtml(t('ui.teamCustom.localNote') || "Simulation locale uniquement : vos statistiques et buffs s'ajustent en direct sans modifier votre classement mondial.")}
            </div>
    `;
}

export function renderTeamCustomizerContent(persoObj, charIndex, selectedSlotIndex, ownedList = []) {
    const inner = renderTeamCustomizerInner(persoObj, charIndex, selectedSlotIndex, ownedList);
    if (!inner) return '';
    return `<div class="team-customizer-modal" role="dialog" aria-modal="true" aria-labelledby="team-customizer-title">${inner}</div>`;
}

export function openTeamCustomizerModal(persoObj, charIndex, slotIndex = 0, ownedList = []) {
    if (!persoObj || !hasTeamAlternatives(persoObj.activeBuild)) return;
    if (typeof window !== 'undefined' && window.hideTeammateTooltip) {
        window.hideTeammateTooltip();
    }
    const overlay = ensureModalOverlay();
    if (!overlay) return;

    modalState = {
        isOpen: true,
        charIndex,
        selectedSlotIndex: slotIndex || 0
    };

    overlay.innerHTML = renderTeamCustomizerContent(persoObj, charIndex, modalState.selectedSlotIndex, ownedList);
    overlay.classList.add('is-open');
    overlay.setAttribute('aria-hidden', 'false');
    if (typeof document !== 'undefined') {
        document.body.classList.add('tcm-modal-open');
    }
}

export function refreshTeamCustomizerModal(persoObj, ownedList = []) {
    if (!modalState.isOpen) return;
    const overlay = document.getElementById('team-customizer-overlay');
    if (!overlay || !persoObj) return;

    const modalEl = overlay.querySelector('.team-customizer-modal');
    if (!modalEl) {
        overlay.innerHTML = renderTeamCustomizerContent(persoObj, modalState.charIndex, modalState.selectedSlotIndex, ownedList);
        return;
    }

    const prevScroll = modalEl.querySelector('.tcm-pool-scroll')?.scrollTop || 0;
    modalEl.innerHTML = renderTeamCustomizerInner(persoObj, modalState.charIndex, modalState.selectedSlotIndex, ownedList);
    const nextScrollEl = modalEl.querySelector('.tcm-pool-scroll');
    if (nextScrollEl) nextScrollEl.scrollTop = prevScroll;
}

export function setTeamCustomizerSlot(persoObj, charIndex, slotIndex, ownedList = []) {
    modalState.charIndex = charIndex;
    modalState.selectedSlotIndex = slotIndex;
    refreshTeamCustomizerModal(persoObj, ownedList);
}

export function closeTeamCustomizerModal() {
    modalState.isOpen = false;
    const overlay = document.getElementById('team-customizer-overlay');
    if (overlay) {
        overlay.classList.remove('is-open');
        overlay.setAttribute('aria-hidden', 'true');
    }
    if (typeof document !== 'undefined') {
        document.body.classList.remove('tcm-modal-open');
    }
}
