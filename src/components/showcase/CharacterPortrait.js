// src/components/showcase/CharacterPortrait.js
import { getPortraitCustomization } from '../../stores/appStore.js';

export function renderCharacterPortrait(persoObj, config) {
    if (!persoObj) return '';

    const skinOverride = (config && config.skins && persoObj.costumeId && config.skins[persoObj.costumeId])
        ? config.skins[persoObj.costumeId]
        : null;

    const charKey = (persoObj?.nom || 'default').toLowerCase().trim().replace(/\s+/g, '_');
    const defaultOffset = skinOverride?.portraitOffset ?? (config?.portraitOffset ?? -35);

    const { offsetX: currentOffsetX, offsetY: currentOffsetY, scale: currentScale, customSplash } =
        getPortraitCustomization(charKey, defaultOffset);
    const activeSplash = customSplash || persoObj.splashArt;
    const scaleFactor = currentScale / 100;

    return `
        <div class="character-portrait-container" style="width: 350px; height: 720px; position: relative; overflow: hidden; border-radius: 8px; border: 1px solid var(--char-card-border, rgba(255, 255, 255, 0.4)); box-shadow: rgb(0, 0, 0) 1px 1px 6px; box-sizing: border-box;">
            <img class="character-portrait" src="${activeSplash}" alt="${persoObj.nom}" fetchpriority="high" decoding="sync" onerror="if(this.src.endsWith('.webp')){this.src=this.src.replace(/\\.webp$/i,'.png');}" style="filter: none; position: absolute; transform-origin: center center; transform: translateX(${currentOffsetX}%) translateY(${currentOffsetY}%) scale(${scaleFactor}); height: 720px; transition: transform 0.2s ease, filter 0.35s cubic-bezier(0.41, 0.65, 0.39, 0.99); box-sizing: border-box;">
        </div>
    `;
}

export function renderBackgroundSplash(persoObj) {
    if (!persoObj || !persoObj.splashArt) return '';

    const charKey = (persoObj?.nom || 'default').toLowerCase().trim().replace(/\s+/g, '_');
    const { customSplash } = getPortraitCustomization(charKey);
    const activeSplash = customSplash || persoObj.splashArt;

    return `
        <div class="background-splash-art" style="background-image: url('${activeSplash}'); background-position: center center; background-repeat: no-repeat; background-size: 300%; position: absolute; inset: 0px; z-index: 0; max-width: 1153px; clip-path: inset(0); transition: filter 0.35s ease, opacity 0.35s ease, visibility 0.35s ease;"></div>
        <img src="${activeSplash}" style="display:none;" onerror="if(this.src.endsWith('.webp')){ const fallback = this.src.replace(/\\.webp$/i, '.png'); this.src = fallback; this.previousElementSibling.style.backgroundImage = 'url(' + fallback + ')'; }">
    `;
}
