// src/scripts/enkaTooltips.js
// Helpers & runtime bridge for Enka.network Tooltips v2 (Genshin Impact)
// Handles Astro View Transitions, --char-hex showcase theming, live language sync, and Escape dismissal.
import ENKA_WEAPON_IDS from '../data/enka_weapon_ids.json';

const RELIQUARY_TYPE_INDEX = {
    EQUIP_BRACER: 0,
    EQUIP_NECKLACE: 1,
    EQUIP_SHOES: 2,
    EQUIP_RING: 3,
    EQUIP_DRESS: 4,
};

/**
 * Returns the active UI language ('fr' or 'en') for Enka tooltips.
 */
export function getEnkaLang() {
    if (typeof window !== 'undefined' && window.GUOBA_LANG) {
        return window.GUOBA_LANG === 'en' ? 'en' : 'fr';
    }
    if (typeof document !== 'undefined' && document.documentElement?.lang) {
        return document.documentElement.lang === 'en' ? 'en' : 'fr';
    }
    return 'fr';
}

/**
 * Resolves the Enka/Yatta avatar ID for a character, including Traveler/Manekin depot suffixes.
 */
export function getEnkaCharId(persoObj) {
    if (!persoObj) return '';
    const id = persoObj.id || persoObj.avatarId;
    if (!id) return '';
    const numericId = Number(id);
    if ([10000005, 10000007, 10000117, 10000118].includes(numericId) && persoObj.skillDepotId) {
        return `${numericId}-${persoObj.skillDepotId}`;
    }
    return String(id);
}

/**
 * Extracts the numeric relic set ID (e.g. "15025") from an Enka relic icon name or URL.
 */
export function extractRelicSetId(iconStr) {
    if (!iconStr || typeof iconStr !== 'string') return '';
    const match = iconStr.match(/UI_RelicIcon_(\d+)/);
    return match ? match[1] : '';
}

/**
 * Maps an Enka equipType string to the 0..4 suit index expected by Enka tooltips gi.js.
 */
export function getReliquaryIndex(equipType) {
    if (!equipType) return 0;
    return RELIQUARY_TYPE_INDEX[equipType] ?? 0;
}

/**
 * Escapes HTML attribute values safely.
 */
function escAttr(val) {
    return String(val ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;');
}

/**
 * Resolves the numeric Enka weapon ID from weapon.id or falls back to weapon.icon lookup.
 */
export function resolveWeaponId(weapon) {
    if (!weapon) return '';
    if (weapon.id) return String(weapon.id);
    if (typeof weapon.icon === 'string' && weapon.icon) {
        const cleanIcon = weapon.icon.split('/').pop().replace(/\.png$/i, '').replace(/_Awaken$/, '');
        if (cleanIcon && ENKA_WEAPON_IDS[cleanIcon]) {
            return String(ENKA_WEAPON_IDS[cleanIcon]);
        }
    }
    return '';
}

/**
 * Builds data-gi-* attributes string for a Genshin weapon tooltip.
 */
export function getWeaponTooltipAttrs(weapon) {
    const weaponId = resolveWeaponId(weapon);
    if (!weaponId) return '';
    const lang = getEnkaLang();
    const parts = [
        'data-gi-type="weapon"',
        `data-gi-id="${escAttr(weaponId)}"`,
        `data-gi-lang="${lang}"`,
    ];
    if (weapon.level) parts.push(`data-gi-level="${escAttr(weapon.level)}"`);
    const promote = weapon.promoteLevel ?? weapon.ascension;
    if (promote !== undefined && promote !== null && promote !== '') {
        parts.push(`data-gi-promote="${escAttr(promote)}"`);
    }
    if (weapon.rank) parts.push(`data-gi-index="${escAttr(weapon.rank)}"`);
    return parts.join(' ');
}

/**
 * Builds data-gi-* attributes string for a Genshin artifact set tooltip.
 */
export function getArtifactTooltipAttrs(setId, equipType = 'EQUIP_BRACER', equippedCount = null, rarity = null) {
    if (!setId) return '';
    const lang = getEnkaLang();
    const parts = [
        'data-gi-type="artifact"',
        `data-gi-id="${escAttr(setId)}"`,
        `data-gi-index="${getReliquaryIndex(equipType)}"`,
        `data-gi-lang="${lang}"`,
    ];
    if (equippedCount !== null && equippedCount !== undefined) {
        parts.push(`data-gi-level="${escAttr(equippedCount)}"`);
    }
    if (rarity !== null && rarity !== undefined) {
        parts.push(`data-enka-rarity="${escAttr(rarity)}"`);
    }
    return parts.join(' ');
}

/**
 * Builds data-gi-* attributes string for a Genshin talent or passive tooltip.
 * index: 0 = Normal Attack, 1 = Skill, 2 = Burst, 4 = A1, 5 = A4, etc.
 */
export function getTalentTooltipAttrs(persoObj, index, level = null) {
    const charId = getEnkaCharId(persoObj);
    if (!charId) return '';
    const lang = getEnkaLang();
    const parts = [
        'data-gi-type="talent"',
        `data-gi-id="${escAttr(charId)}"`,
        `data-gi-index="${escAttr(index)}"`,
        `data-gi-lang="${lang}"`,
    ];
    if (level !== null && level !== undefined && Number(level) > 0) {
        parts.push(`data-gi-level="${escAttr(level)}"`);
    }
    return parts.join(' ');
}

function getTooltipHost() {
    if (typeof document === 'undefined') return null;
    if (window.__guobaEnkaTooltipHost) return window.__guobaEnkaTooltipHost;
    const byId = document.getElementById('enka-tooltip-host');
    if (byId) {
        window.__guobaEnkaTooltipHost = byId;
        return byId;
    }
    const existingTooltip = document.querySelector('.AmbrTooltip');
    if (existingTooltip && existingTooltip.parentElement && existingTooltip.parentElement !== document.body) {
        existingTooltip.parentElement.id = 'enka-tooltip-host';
        window.__guobaEnkaTooltipHost = existingTooltip.parentElement;
        return window.__guobaEnkaTooltipHost;
    }
    return null;
}

export function hideEnkaTooltip() {
    if (typeof document === 'undefined') return;
    const host = getTooltipHost();
    const tooltip = host ? host.querySelector('.AmbrTooltip') : document.querySelector('.AmbrTooltip');
    if (tooltip) {
        tooltip.style.display = 'none';
    }
}

function syncTooltipThemeFromTrigger(trigger) {
    const host = getTooltipHost();
    if (!host || !trigger) return;

    const rarity = trigger.getAttribute('data-enka-rarity');
    if (rarity) {
        host.dataset.tooltipRarity = rarity;
    } else {
        delete host.dataset.tooltipRarity;
    }

    const showcaseWrapper = trigger.closest('.showcase-wrapper');
    if (showcaseWrapper) {
        const charHex = showcaseWrapper.style.getPropertyValue('--char-hex')
            || getComputedStyle(showcaseWrapper).getPropertyValue('--char-hex')
            || '#4b5563';
        host.style.setProperty('--char-hex', charHex.trim());
        host.dataset.tooltipContext = 'showcase';
        host.classList.toggle('is-mode-dark', showcaseWrapper.classList.contains('mode-dark'));
        host.classList.toggle('is-mode-modern', showcaseWrapper.classList.contains('mode-modern'));
    } else {
        host.style.removeProperty('--char-hex');
        host.dataset.tooltipContext = 'panel';
        host.classList.remove('is-mode-dark', 'is-mode-modern');
    }
}

export function initEnkaTooltipsBridge() {
    if (typeof window === 'undefined' || window.__guobaEnkaBridgeInitialized) return;
    window.__guobaEnkaBridgeInitialized = true;

    // Keep --char-hex and active language synced whenever the pointer enters any Enka trigger
    document.addEventListener('pointerover', (event) => {
        const trigger = event.target instanceof Element ? event.target.closest('[data-gi-type]') : null;
        if (!trigger) return;

        const currentLang = getEnkaLang();
        if (trigger.getAttribute('data-gi-lang') !== currentLang) {
            trigger.setAttribute('data-gi-lang', currentLang);
        }
        syncTooltipThemeFromTrigger(trigger);
    }, true);

    // WCAG 1.4.13: allow dismissing hovered tooltip with Escape
    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') {
            hideEnkaTooltip();
        }
    });

    // Dismiss on outside touch
    document.addEventListener('touchstart', (event) => {
        const trigger = event.target instanceof Element ? event.target.closest('[data-gi-type]') : null;
        if (!trigger) hideEnkaTooltip();
    }, { passive: true });

    // Dismiss on click (e.g. clicking a Roadmap card to jump to a character showcase or switching tabs)
    document.addEventListener('click', () => {
        hideEnkaTooltip();
    }, true);

    // Astro View Transitions (<ClientRouter />) compatibility:
    // Preserve Enka's tooltip host container across body swaps and re-attach its MutationObserver
    document.addEventListener('astro:before-swap', () => {
        hideEnkaTooltip();
    });

    document.addEventListener('astro:after-swap', () => {
        const host = getTooltipHost();
        if (host && !host.isConnected && document.body) {
            document.body.appendChild(host);
        }
        // Re-sync module observer onto the newly swapped document.body
        if (window.__ambrTooltip__?.host) {
            window.dispatchEvent(new Event('enkatooltips:sync:host'));
        }
    });

    window.hideEnkaTooltip = hideEnkaTooltip;
}

if (typeof window !== 'undefined') {
    initEnkaTooltipsBridge();
}
