// src/components/showcase/CustomizationBar.js
import { t } from '../../scripts/i18n.js';
import { openCustomColorPicker } from './CustomColorPicker.js';
import {
    getShowcaseCustomization,
    setShowcaseMode,
    getShowcaseModeFlags,
    setShowcaseHex,
    getPortraitCustomization,
    setPortraitValue,
    resetPortraitValue,
    setPortraitSplash,
    resetPortraitAll
} from '../../stores/appStore.js';

function normalizeHex(hex) {
    if (!hex) return '#4B5563';
    let clean = hex.trim();
    if (!clean.startsWith('#')) clean = '#' + clean;
    if (clean.length === 4) {
        return `#${clean[1]}${clean[1]}${clean[2]}${clean[2]}${clean[3]}${clean[3]}`;
    }
    return clean;
}

export function renderCustomizationBar(persoObj, defaultColor, charIndex, config) {
    const validDefault = normalizeHex(defaultColor);
    const charKey = (persoObj?.nom || 'default').toLowerCase().trim().replace(/\s+/g, '_');

    let resolvedConfig = config || persoObj?.charConfig || {};
    if (!config && persoObj?.activeBuild) {
        resolvedConfig = { ...resolvedConfig, ...persoObj.activeBuild };
    }
    const skinOverride = (resolvedConfig && resolvedConfig.skins && persoObj.costumeId && resolvedConfig.skins[persoObj.costumeId])
        ? resolvedConfig.skins[persoObj.costumeId]
        : null;
    const defaultOffset = skinOverride?.portraitOffset ?? (resolvedConfig?.portraitOffset ?? -35);

    const { offsetX: currentOffsetX, offsetY: currentOffsetY, scale: currentScale } =
        getPortraitCustomization(charKey, defaultOffset);

    const safeDefaultSplash = (persoObj?.splashArt || '').replace(/'/g, "\\'");

    const {
        isModern,
        isTransparent,
        isDark,
        hasNoBgSplash,
        shadowMode,
        hasNoBorder,
        isSquareCorners,
        hasNoRarity,
        rollDotsMode,
        deadDimMode,
        isScoreRolls,
        isArtifactCv
    } = getShowcaseModeFlags();

    return `
        <div class="customization-bar">
            <!-- Titre de la section -->
            <h3 class="custom-title" data-i18n="custom.title">${t('custom.title')}</h3>

            <!-- Séparateur -->
            <div class="custom-divider"></div>

            <!-- Contrôle A : Image personnalisée -->
            <input type="file" id="custom-image-input" accept="image/*" style="display: none;" onchange="window.handleCustomImageUpload && window.handleCustomImageUpload(this, '${charKey}')">

            <div class="custom-row-with-reset">
                <div class="custom-image-control" onclick="window.openCustomImagePicker && window.openCustomImagePicker()" title="${t('custom.image.change')}" data-i18n-title="custom.image.change">
                    <div class="custom-image-btn-content">
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="tabler-icon tabler-icon-photo-up">
                            <path d="M15 8h.01"></path>
                            <path d="M12 20h-7a3 3 0 0 1 -3 -3v-10a3 3 0 0 1 3 -3h14a3 3 0 0 1 3 3v5"></path>
                            <path d="M3 16l5 -5c.928 -.893 2.072 -.893 3 0l4 4"></path>
                            <path d="M14 14l1 -1c.617 -.594 1.328 -.793 2.009 -.598"></path>
                            <path d="M19 22v-6"></path>
                            <path d="M22 19l-3 -3l-3 3"></path>
                        </svg>
                        <span data-i18n="custom.image.label">${t('custom.image.label')}</span>
                    </div>
                </div>
                <button type="button" class="custom-reset-btn" title="${t('custom.image.reset')}" data-i18n-title="custom.image.reset" onclick="window.resetCustomImage && window.resetCustomImage('${charKey}', '${safeDefaultSplash}', ${defaultOffset})">
                    <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="tabler-icon tabler-icon-rotate-2">
                        <path d="M4.067 13.041a8 8 0 1 0 9.925 -8.788c-3.899 -1 -7.935 1.007 -9.425 4.747"></path>
                        <path d="M4 4v5h5"></path>
                    </svg>
                </button>
            </div>

            <!-- Contrôle B : Décalage horizontal X -->
            <div class="custom-row-with-reset">
                <div class="custom-offset-control" title="${t('custom.offsetX.title')}" data-i18n-title="custom.offsetX.title">
                    <button type="button" class="custom-offset-btn" id="btn-offset-left" onclick="window.adjustPortraitOffset && window.adjustPortraitOffset('${charKey}', -2, ${defaultOffset}, event)" title="${t('custom.offsetX.left')}" data-i18n-title="custom.offsetX.left">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                            <polyline points="15 18 9 12 15 6"></polyline>
                        </svg>
                    </button>
                    <input type="text" id="custom-offset-value" class="custom-offset-value custom-offset-input" value="${currentOffsetX}%" title="${t('custom.offsetX.current')}" data-i18n-title="custom.offsetX.current" autocomplete="off" spellcheck="false" onfocus="this.select()" oninput="window.handlePortraitInput && window.handlePortraitInput('offsetX', '${charKey}', this, ${defaultOffset})" onkeydown="window.handlePortraitInputKey && window.handlePortraitInputKey('offsetX', '${charKey}', this, ${defaultOffset}, event)" onblur="window.commitPortraitInput && window.commitPortraitInput('offsetX', '${charKey}', this, ${defaultOffset})">
                    <button type="button" class="custom-offset-btn" id="btn-offset-right" onclick="window.adjustPortraitOffset && window.adjustPortraitOffset('${charKey}', 2, ${defaultOffset}, event)" title="${t('custom.offsetX.right')}" data-i18n-title="custom.offsetX.right">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                            <polyline points="9 18 15 12 9 6"></polyline>
                        </svg>
                    </button>
                </div>
                <button type="button" class="custom-reset-btn" id="btn-offset-reset" title="${t('custom.offsetX.reset', defaultOffset)}" data-i18n-title="custom.offsetX.reset" data-i18n-title-val="${defaultOffset}" onclick="window.resetPortraitOffset && window.resetPortraitOffset('${charKey}', ${defaultOffset})">
                    <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="tabler-icon tabler-icon-rotate-2">
                        <path d="M4.067 13.041a8 8 0 1 0 9.925 -8.788c-3.899 -1 -7.935 1.007 -9.425 4.747"></path>
                        <path d="M4 4v5h5"></path>
                    </svg>
                </button>
            </div>

            <!-- Contrôle C : Décalage vertical Y -->
            <div class="custom-row-with-reset">
                <div class="custom-offset-control" title="${t('custom.offsetY.title')}" data-i18n-title="custom.offsetY.title">
                    <button type="button" class="custom-offset-btn" id="btn-offset-y-up" onclick="window.adjustPortraitOffsetY && window.adjustPortraitOffsetY('${charKey}', -2, ${defaultOffset}, event)" title="${t('custom.offsetY.up')}" data-i18n-title="custom.offsetY.up">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                            <polyline points="18 15 12 9 6 15"></polyline>
                        </svg>
                    </button>
                    <input type="text" id="custom-offset-y-value" class="custom-offset-value custom-offset-input" value="${currentOffsetY}%" title="${t('custom.offsetY.current')}" data-i18n-title="custom.offsetY.current" autocomplete="off" spellcheck="false" onfocus="this.select()" oninput="window.handlePortraitInput && window.handlePortraitInput('offsetY', '${charKey}', this, ${defaultOffset})" onkeydown="window.handlePortraitInputKey && window.handlePortraitInputKey('offsetY', '${charKey}', this, ${defaultOffset}, event)" onblur="window.commitPortraitInput && window.commitPortraitInput('offsetY', '${charKey}', this, ${defaultOffset})">
                    <button type="button" class="custom-offset-btn" id="btn-offset-y-down" onclick="window.adjustPortraitOffsetY && window.adjustPortraitOffsetY('${charKey}', 2, ${defaultOffset}, event)" title="${t('custom.offsetY.down')}" data-i18n-title="custom.offsetY.down">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                            <polyline points="6 9 12 15 18 9"></polyline>
                        </svg>
                    </button>
                </div>
                <button type="button" class="custom-reset-btn" id="btn-offset-y-reset" title="${t('custom.offsetY.reset')}" data-i18n-title="custom.offsetY.reset" onclick="window.resetPortraitOffsetY && window.resetPortraitOffsetY('${charKey}', ${defaultOffset})">
                    <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="tabler-icon tabler-icon-rotate-2">
                        <path d="M4.067 13.041a8 8 0 1 0 9.925 -8.788c-3.899 -1 -7.935 1.007 -9.425 4.747"></path>
                        <path d="M4 4v5h5"></path>
                    </svg>
                </button>
            </div>

            <!-- Contrôle D : Zoom / Échelle -->
            <div class="custom-row-with-reset">
                <div class="custom-offset-control" title="${t('custom.scale.title')}" data-i18n-title="custom.scale.title">
                    <button type="button" class="custom-offset-btn" id="btn-scale-down" onclick="window.adjustPortraitScale && window.adjustPortraitScale('${charKey}', -5, ${defaultOffset}, event)" title="${t('custom.scale.down')}" data-i18n-title="custom.scale.down">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                            <line x1="5" y1="12" x2="19" y2="12"></line>
                        </svg>
                    </button>
                    <input type="text" id="custom-scale-value" class="custom-offset-value custom-offset-input" value="${currentScale}%" title="${t('custom.scale.current')}" data-i18n-title="custom.scale.current" autocomplete="off" spellcheck="false" onfocus="this.select()" oninput="window.handlePortraitInput && window.handlePortraitInput('scale', '${charKey}', this, ${defaultOffset})" onkeydown="window.handlePortraitInputKey && window.handlePortraitInputKey('scale', '${charKey}', this, ${defaultOffset}, event)" onblur="window.commitPortraitInput && window.commitPortraitInput('scale', '${charKey}', this, ${defaultOffset})">
                    <button type="button" class="custom-offset-btn" id="btn-scale-up" onclick="window.adjustPortraitScale && window.adjustPortraitScale('${charKey}', 5, ${defaultOffset}, event)" title="${t('custom.scale.up')}" data-i18n-title="custom.scale.up">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                            <line x1="12" y1="5" x2="12" y2="19"></line>
                            <line x1="5" y1="12" x2="19" y2="12"></line>
                        </svg>
                    </button>
                </div>
                <button type="button" class="custom-reset-btn" id="btn-scale-reset" title="${t('custom.scale.reset')}" data-i18n-title="custom.scale.reset" onclick="window.resetPortraitScale && window.resetPortraitScale('${charKey}', ${defaultOffset})">
                    <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="tabler-icon tabler-icon-rotate-2">
                        <path d="M4.067 13.041a8 8 0 1 0 9.925 -8.788c-3.899 -1 -7.935 1.007 -9.425 4.747"></path>
                        <path d="M4 4v5h5"></path>
                    </svg>
                </button>
            </div>

            <!-- Contrôle 1 : Sélecteur de couleur -->
            <input type="color" id="custom-color-input" value="${validDefault}" style="position: absolute; opacity: 0; pointer-events: none; width: 0; height: 0;" oninput="window.updateCharHex && window.updateCharHex(this.value)" onchange="window.updateCharHex && window.updateCharHex(this.value)">

            <div class="custom-row-with-reset">
                <div class="custom-color-control" onclick="window.openCustomColorPicker && window.openCustomColorPicker(this, '${validDefault}')" title="${t('custom.color.change')}" data-i18n-title="custom.color.change">
                    <div id="custom-color-swatch" class="custom-color-swatch" style="background-color: ${validDefault};"></div>
                    <span id="custom-color-hex" class="custom-color-hex">${validDefault.toUpperCase()}</span>
                </div>
                <button type="button" class="custom-reset-btn" title="${t('custom.color.reset')}" data-i18n-title="custom.color.reset" onclick="window.resetCharHex && window.resetCharHex('${validDefault}')">
                    <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="tabler-icon tabler-icon-rotate-2">
                        <path d="M4.067 13.041a8 8 0 1 0 9.925 -8.788c-3.899 -1 -7.935 1.007 -9.425 4.747"></path>
                        <path d="M4 4v5h5"></path>
                    </svg>
                </button>
            </div>

            <!-- Séparateur -->
            <div class="custom-divider"></div>

            <!-- Style global : Classique ou Moderne -->
            <div class="custom-segmented-vertical" style="margin-bottom: 8px;">
                <button type="button" class="custom-segmented-item ${!isModern ? 'active' : ''}" id="btn-card-design-classic" onclick="window.setCardDesignMode && window.setCardDesignMode('classic')" data-i18n="custom.design.classic">
                    ${t('custom.design.classic')}
                </button>
                <button type="button" class="custom-segmented-item ${isModern ? 'active' : ''}" id="btn-card-design-modern" onclick="window.setCardDesignMode && window.setCardDesignMode('modern')" data-i18n="custom.design.modern">
                    ${t('custom.design.modern')}
                </button>
            </div>

            <!-- Contrôle 2 : Frost ou Transparent -->
            <div class="custom-toggle-group">
                <button type="button" class="custom-toggle-btn ${!isTransparent ? 'active' : ''}" id="btn-style-frost" onclick="window.setStyleMode && window.setStyleMode('frost')" title="${t('custom.style.frost')}" data-i18n-title="custom.style.frost">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="tabler-icon tabler-icon-palette"><path d="M12 21a9 9 0 0 1 0 -18c4.97 0 9 3.582 9 8c0 1.06 -.474 2.078 -1.318 2.828c-.844 .75 -1.989 1.172 -3.182 1.172h-2.5a2 2 0 0 0 -1 3.75a1.3 1.3 0 0 1 -1 2.25"></path><path d="M7.5 10.5a1 1 0 1 0 2 0a1 1 0 1 0 -2 0"></path><path d="M11.5 7.5a1 1 0 1 0 2 0a1 1 0 1 0 -2 0"></path><path d="M15.5 10.5a1 1 0 1 0 2 0a1 1 0 1 0 -2 0"></path></svg>
                </button>
                <button type="button" class="custom-toggle-btn ${isTransparent ? 'active' : ''}" id="btn-style-transparent" onclick="window.setStyleMode && window.setStyleMode('transparent')" title="${t('custom.style.transparent')}" data-i18n-title="custom.style.transparent">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="tabler-icon tabler-icon-circle-half-2"><path d="M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0"></path><path d="M12 3v18"></path><path d="M12 14l7 -7"></path><path d="M12 19l8.5 -8.5"></path><path d="M12 9l4.5 -4.5"></path></svg>
                </button>
            </div>

            <!-- Contrôle 3 : Light ou Dark -->
            <div class="custom-toggle-group" style="margin-top: 8px;">
                <button type="button" class="custom-toggle-btn ${!isDark ? 'active' : ''}" id="btn-theme-light" onclick="window.setThemeMode && window.setThemeMode('light')" title="${t('custom.theme.light')}" data-i18n-title="custom.theme.light">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="tabler-icon tabler-icon-sun"><path d="M8 12a4 4 0 1 0 8 0a4 4 0 1 0 -8 0"></path><path d="M3 12h1m8 -9v1m8 8h1m-9 8v1m-6.4 -15.4l.7 .7m12.1 -.7l-.7 .7m0 11.4l.7 .7m-12.1 -.7l-.7 .7"></path></svg>
                </button>
                <button type="button" class="custom-toggle-btn ${isDark ? 'active' : ''}" id="btn-theme-dark" onclick="window.setThemeMode && window.setThemeMode('dark')" title="${t('custom.theme.dark')}" data-i18n-title="custom.theme.dark">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="tabler-icon tabler-icon-moon"><path d="M12 3c.132 0 .263 0 .393 0a7.5 7.5 0 0 0 7.92 12.446a9 9 0 1 1 -8.313 -12.454l0 .008"></path></svg>
                </button>
            </div>

            <!-- Contrôle 4 : Fond illustré ou Fond uni -->
            <div class="custom-toggle-group" style="margin-top: 8px;">
                <button type="button" class="custom-toggle-btn ${!hasNoBgSplash ? 'active' : ''}" id="btn-bgsplash-on" onclick="window.setBgSplashMode && window.setBgSplashMode('splash')" title="${t('custom.bgsplash.on')}" data-i18n-title="custom.bgsplash.on">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="tabler-icon tabler-icon-photo"><path d="M15 8h.01"></path><path d="M3 6a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v12a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3v-12z"></path><path d="M3 16l5 -5c.928 -.893 2.072 -.893 3 0l5 5"></path><path d="M14 14l1 -1c.928 -.893 2.072 -.893 3 0l3 3"></path></svg>
                </button>
                <button type="button" class="custom-toggle-btn ${hasNoBgSplash ? 'active' : ''}" id="btn-bgsplash-off" onclick="window.setBgSplashMode && window.setBgSplashMode('no-splash')" title="${t('custom.bgsplash.off')}" data-i18n-title="custom.bgsplash.off">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="tabler-icon tabler-icon-photo-off"><path d="M15 8h.01"></path><path d="M7 3h11a3 3 0 0 1 3 3v11m-.856 3.099a2.991 2.991 0 0 1 -2.144 .901h-12a3 3 0 0 1 -3 -3v-12c0 -.845 .349 -1.608 .91 -2.153"></path><path d="M3 16l5 -5c.928 -.893 2.072 -.893 3 0l5 5"></path><path d="M16.32 12.34c.577 -.059 1.162 .162 1.68 .66l3 3"></path><path d="M3 3l18 18"></path></svg>
                </button>
            </div>

            <!-- Séparateur -->
            <div class="custom-divider"></div>

            <!-- Contrôle 5 : Ombres (Avec ombres / Aura colorée / Sans ombres) -->
            <div class="custom-toggle-group">
                <button type="button" class="custom-toggle-btn ${shadowMode === 'shadow' ? 'active' : ''}" id="btn-shadow-on" onclick="window.setShadowMode && window.setShadowMode('shadow')" title="${t('custom.shadow.on')}" data-i18n-title="custom.shadow.on">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="tabler-icon tabler-icon-shadow"><path d="M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0"></path><path d="M13 12h5"></path><path d="M13 15h4"></path><path d="M13 18h1"></path><path d="M13 9h4"></path><path d="M13 6h1"></path></svg>
                </button>
                <button type="button" class="custom-toggle-btn ${shadowMode === 'glow' ? 'active' : ''}" id="btn-shadow-glow" onclick="window.setShadowMode && window.setShadowMode('glow')" title="${t('custom.shadow.glow')}" data-i18n-title="custom.shadow.glow">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="tabler-icon tabler-icon-sparkles"><path d="M16 18a2 2 0 0 1 2 2a2 2 0 0 1 2 -2a2 2 0 0 1 -2 -2a2 2 0 0 1 -2 2zm0 -12a2 2 0 0 1 2 2a2 2 0 0 1 2 -2a2 2 0 0 1 -2 -2a2 2 0 0 1 -2 2zm-7 12a6 6 0 0 1 6 -6a6 6 0 0 1 -6 -6a6 6 0 0 1 -6 6a6 6 0 0 1 6 6z"></path></svg>
                </button>
                <button type="button" class="custom-toggle-btn ${shadowMode === 'no-shadow' ? 'active' : ''}" id="btn-shadow-off" onclick="window.setShadowMode && window.setShadowMode('no-shadow')" title="${t('custom.shadow.off')}" data-i18n-title="custom.shadow.off">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="tabler-icon tabler-icon-shadow-off"><path d="M5.634 5.638a9 9 0 0 0 12.728 12.727m1.68 -2.32a9 9 0 0 0 -12.086 -12.088"></path><path d="M16 12h2"></path><path d="M13 15h2"></path><path d="M13 18h1"></path><path d="M13 9h4"></path><path d="M13 6h1"></path><path d="M3 3l18 18"></path></svg>
                </button>
            </div>

            <!-- Contrôle 6 : Border ou Sans Border -->
            <div class="custom-toggle-group" style="margin-top: 8px;">
                <button type="button" class="custom-toggle-btn ${!hasNoBorder ? 'active' : ''}" id="btn-border-on" onclick="window.setBorderMode && window.setBorderMode('border')" title="${t('custom.border.on')}" data-i18n-title="custom.border.on">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="tabler-icon tabler-icon-square"><path d="M4 4m0 2a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2z"></path></svg>
                </button>
                <button type="button" class="custom-toggle-btn ${hasNoBorder ? 'active' : ''}" id="btn-border-off" onclick="window.setBorderMode && window.setBorderMode('no-border')" title="${t('custom.border.off')}" data-i18n-title="custom.border.off">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="tabler-icon tabler-icon-square-off"><path d="M8 4h10a2 2 0 0 1 2 2v10m-.584 3.414a2 2 0 0 1 -1.416 .586h-12a2 2 0 0 1 -2 -2v-12c0 -.547 .218 -1.043 .573 -1.402"></path><path d="M3 3l18 18"></path></svg>
                </button>
            </div>

            <!-- Contrôle 7 : Angles arrondis ou Carrés -->
            <div class="custom-toggle-group" style="margin-top: 8px;">
                <button type="button" class="custom-toggle-btn ${!isSquareCorners ? 'active' : ''}" id="btn-corners-rounded" onclick="window.setCornerMode && window.setCornerMode('rounded')" title="${t('custom.corner.rounded')}" data-i18n-title="custom.corner.rounded">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="tabler-icon tabler-icon-border-corner-rounded"><path d="M4 20v-10a6 6 0 0 1 6 -6h10"></path></svg>
                </button>
                <button type="button" class="custom-toggle-btn ${isSquareCorners ? 'active' : ''}" id="btn-corners-square" onclick="window.setCornerMode && window.setCornerMode('square')" title="${t('custom.corner.square')}" data-i18n-title="custom.corner.square">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="tabler-icon tabler-icon-border-corner-square"><path d="M4 20v-16h16"></path></svg>
                </button>
            </div>

            <!-- Contrôle 8 : Rareté et Grade -->
            <div class="custom-toggle-group" style="margin-top: 8px;">
                <button type="button" class="custom-toggle-btn ${!hasNoRarity ? 'active' : ''}" id="btn-rarity-on" onclick="window.setRarityMode && window.setRarityMode('rarity')" title="${t('custom.rarity.on')}" data-i18n-title="custom.rarity.on">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="tabler-icon tabler-icon-star"><path d="M12 17.75l-6.172 3.245l1.179 -6.873l-5 -4.867l6.9 -1l3.086 -6.253l3.086 6.253l6.9 1l-5 4.867l1.179 6.873z"></path></svg>
                </button>
                <button type="button" class="custom-toggle-btn ${hasNoRarity ? 'active' : ''}" id="btn-rarity-off" onclick="window.setRarityMode && window.setRarityMode('no-rarity')" title="${t('custom.rarity.off')}" data-i18n-title="custom.rarity.off">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="tabler-icon tabler-icon-star-off"><path d="M3 3l18 18"></path><path d="M10.012 6.016l1.981 -4.014l3.086 6.253l6.9 1l-4.421 4.304m.012 4.01l.588 3.426l-6.158 -3.245l-6.172 3.245l1.179 -6.873l-5 -4.867l6.9 -1l.856 -1.733"></path></svg>
                </button>
            </div>

            <!-- Séparateur -->
            <div class="custom-divider"></div>

            <!-- Contrôle 9 : Points de rolls des substats (Afficher / Coloriser / Masquer) -->
            <div class="custom-toggle-group">
                <button type="button" class="custom-toggle-btn ${rollDotsMode === 'dots' ? 'active' : ''}" id="btn-rolldots-on" onclick="window.setRollDotsMode && window.setRollDotsMode('dots')" title="${t('custom.rolldots.on')}" data-i18n-title="custom.rolldots.on">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="tabler-icon tabler-icon-dots"><path d="M5 12m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0"></path><path d="M12 12m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0"></path><path d="M19 12m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0"></path></svg>
                </button>
                <button type="button" class="custom-toggle-btn ${rollDotsMode === 'colored' ? 'active' : ''}" id="btn-rolldots-colored" onclick="window.setRollDotsMode && window.setRollDotsMode('colored')" title="${t('custom.rolldots.colored')}" data-i18n-title="custom.rolldots.colored">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24">
                        <circle cx="5" cy="12" r="2.2" fill="var(--roll-weak)" />
                        <circle cx="12" cy="12" r="2.2" fill="var(--roll-strong)" />
                        <circle cx="19" cy="12" r="2.2" fill="var(--roll-perfect)" />
                    </svg>
                </button>
                <button type="button" class="custom-toggle-btn ${rollDotsMode === 'no-dots' ? 'active' : ''}" id="btn-rolldots-off" onclick="window.setRollDotsMode && window.setRollDotsMode('no-dots')" title="${t('custom.rolldots.off')}" data-i18n-title="custom.rolldots.off">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="tabler-icon tabler-icon-dots-off"><path d="M5 12m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0"></path><path d="M12 12m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0"></path><path d="M19 12m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0"></path><path d="M3 3l18 18"></path></svg>
                </button>
            </div>

            <!-- Contrôle 10 : Stats inutiles (Griser / Barrer / Ne pas griser) -->
            <div class="custom-toggle-group" style="margin-top: 8px; margin-bottom: 8px;">
                <button type="button" class="custom-toggle-btn ${deadDimMode === 'dim' ? 'active' : ''}" id="btn-deaddim-on" onclick="window.setDeadDimMode && window.setDeadDimMode('dim')" title="${t('custom.deaddim.on')}" data-i18n-title="custom.deaddim.on">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="tabler-icon tabler-icon-filter"><path d="M4 4h16v2.172a2 2 0 0 1 -.586 1.414l-4.828 4.828a2 2 0 0 0 -.586 1.414v4.172l-4 2v-6.172a2 2 0 0 0 -.586 -1.414l-4.828 -4.828a2 2 0 0 1 -.586 -1.414v-2.172z"></path></svg>
                </button>
                <button type="button" class="custom-toggle-btn ${deadDimMode === 'strike' ? 'active' : ''}" id="btn-deaddim-strike" onclick="window.setDeadDimMode && window.setDeadDimMode('strike')" title="${t('custom.deaddim.strike')}" data-i18n-title="custom.deaddim.strike">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="tabler-icon tabler-icon-strikethrough"><path d="M5 12l14 0"></path><path d="M16 6.5a4 2.5 0 0 0 -4 -2.5h-1a3.5 3.5 0 0 0 0 7h2a3.5 3.5 0 0 1 0 7h-1.5a4.5 4.5 0 0 1 -4 -2.5"></path></svg>
                </button>
                <button type="button" class="custom-toggle-btn ${deadDimMode === 'no-dim' ? 'active' : ''}" id="btn-deaddim-off" onclick="window.setDeadDimMode && window.setDeadDimMode('no-dim')" title="${t('custom.deaddim.off')}" data-i18n-title="custom.deaddim.off">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="tabler-icon tabler-icon-filter-off"><path d="M3 3l18 18"></path><path d="M9 5h11a1 1 0 0 1 1 1v2a1 1 0 0 1 -.293 .707l-4.707 4.707v4.586l-4 2v-4.586m-2.293 -2.293l-3.414 -3.414a1 1 0 0 1 -.293 -.707v-2a1 1 0 0 1 1 -1h2"></path></svg>
                </button>
            </div>

            <!-- Contrôle 11 : Classement ou Rolls Totaux -->
            <div class="custom-segmented-vertical">
                <button type="button" class="custom-segmented-item ${!isScoreRolls ? 'active' : ''}" id="btn-score-ranking" onclick="window.setScoreDisplayMode && window.setScoreDisplayMode('ranking')" data-i18n="custom.score.ranking">
                    ${t('custom.score.ranking')}
                </button>
                <button type="button" class="custom-segmented-item ${isScoreRolls ? 'active' : ''}" id="btn-score-rolls" onclick="window.setScoreDisplayMode && window.setScoreDisplayMode('rolls')" data-i18n="custom.score.rolls">
                    ${t('custom.score.rolls')}
                </button>
            </div>

            <!-- Contrôle 12 : Score d'artéfact ou Crit Value -->
            <div class="custom-segmented-vertical" style="margin-top: 8px;">
                <button type="button" class="custom-segmented-item ${!isArtifactCv ? 'active' : ''}" id="btn-artscore-score" onclick="window.setArtifactScoreMode && window.setArtifactScoreMode('score')" data-i18n="custom.artscore.score">
                    ${t('custom.artscore.score')}
                </button>
                <button type="button" class="custom-segmented-item ${isArtifactCv ? 'active' : ''}" id="btn-artscore-cv" onclick="window.setArtifactScoreMode && window.setArtifactScoreMode('cv')" data-i18n="custom.artscore.cv">
                    ${t('custom.artscore.cv')}
                </button>
            </div>
        </div>
    `;
}

if (typeof window !== 'undefined') {
    window.openCustomImagePicker = function () {
        const input = document.getElementById('custom-image-input');
        if (input) input.click();
    };

    window.applyCustomSplash = function (charKey, dataUrl) {
        setPortraitSplash(charKey, dataUrl);

        const portraitImg = document.querySelector('.character-portrait');
        if (portraitImg) {
            portraitImg.src = dataUrl;
        }

        const bgSplash = document.querySelector('.background-splash-art');
        if (bgSplash) {
            bgSplash.style.backgroundImage = 'url("' + dataUrl + '")';
        }

        if (bgSplash && bgSplash.nextElementSibling && bgSplash.nextElementSibling.tagName === 'IMG') {
            bgSplash.nextElementSibling.src = dataUrl;
        }
    };

    window.handleCustomImageUpload = function (input, charKey) {
        if (!input || !input.files || !input.files[0]) return;
        const file = input.files[0];
        if (!file.type.startsWith('image/')) return;

        const reader = new FileReader();
        reader.onload = function (e) {
            const rawDataUrl = e.target.result;
            const img = new Image();
            img.onload = function () {
                let width = img.width;
                let height = img.height;
                const maxDim = 1920;
                if (width > maxDim || height > maxDim) {
                    if (width > height) {
                        height = Math.round((height * maxDim) / width);
                        width = maxDim;
                    } else {
                        width = Math.round((width * maxDim) / height);
                        height = maxDim;
                    }
                }
                const canvas = document.createElement('canvas');
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);

                let dataUrl = rawDataUrl;
                try {
                    const webpUrl = canvas.toDataURL('image/webp', 0.92);
                    if (webpUrl && webpUrl.startsWith('data:image/webp')) {
                        dataUrl = webpUrl;
                    } else {
                        dataUrl = canvas.toDataURL('image/png');
                    }
                } catch (err) {
                    dataUrl = rawDataUrl;
                }

                window.applyCustomSplash(charKey, dataUrl);
            };
            img.onerror = function () {
                window.applyCustomSplash(charKey, rawDataUrl);
            };
            img.src = rawDataUrl;
        };
        reader.readAsDataURL(file);
        input.value = '';
    };

    function updateDisplayElement(id, text) {
        const el = document.getElementById(id);
        if (el) {
            if ('value' in el) el.value = text;
            el.textContent = text;
        }
    }

    const PORTRAIT_UI_MAP = {
        offsetX: { displayId: 'custom-offset-value', shiftMult: 5 },
        offsetY: { displayId: 'custom-offset-y-value', shiftMult: 5 },
        scale:   { displayId: 'custom-scale-value', shiftMult: 3 }
    };

    window.applyPortraitTransform = function (charKey, defaultOffsetX) {
        const { offsetX, offsetY, scale } = getPortraitCustomization(charKey, defaultOffsetX);
        const portraitImg = document.querySelector('.character-portrait');
        if (portraitImg) {
            portraitImg.style.transform = `translateX(${offsetX}%) translateY(${offsetY}%) scale(${scale / 100})`;
        }
    };

    window.resetCustomImage = function (charKey, defaultSplash, defaultOffsetX) {
        resetPortraitAll(charKey);

        const defX = typeof defaultOffsetX === 'number' ? defaultOffsetX : -35;

        const portraitImg = document.querySelector('.character-portrait');
        if (portraitImg) {
            portraitImg.src = defaultSplash;
            portraitImg.style.transform = `translateX(${defX}%) translateY(0%) scale(1)`;
        }

        const bgSplash = document.querySelector('.background-splash-art');
        if (bgSplash) {
            bgSplash.style.backgroundImage = 'url("' + defaultSplash + '")';
        }

        if (bgSplash && bgSplash.nextElementSibling && bgSplash.nextElementSibling.tagName === 'IMG') {
            bgSplash.nextElementSibling.src = defaultSplash;
        }

        updateDisplayElement('custom-offset-value', `${defX}%`);
        updateDisplayElement('custom-offset-y-value', '0%');
        updateDisplayElement('custom-scale-value', '100%');
    };

    function adjustPortraitField(type, charKey, delta, defaultOffset, event) {
        const ui = PORTRAIT_UI_MAP[type];
        if (!ui) return;
        const currentState = getPortraitCustomization(charKey, defaultOffset);
        const actualDelta = (event && event.shiftKey) ? delta * ui.shiftMult : delta;
        const nextVal = setPortraitValue(type, charKey, currentState[type] + actualDelta);
        if (nextVal !== null) {
            window.applyPortraitTransform(charKey, defaultOffset);
            updateDisplayElement(ui.displayId, `${nextVal}%`);
        }
    }

    function resetPortraitField(type, charKey, defaultOffset, defaultDisplay) {
        const ui = PORTRAIT_UI_MAP[type];
        if (!ui) return;
        resetPortraitValue(type, charKey);
        window.applyPortraitTransform(charKey, defaultOffset);
        updateDisplayElement(ui.displayId, defaultDisplay);
    }

    window.adjustPortraitOffset = (charKey, delta, defaultOffset, event) => adjustPortraitField('offsetX', charKey, delta, defaultOffset, event);
    window.resetPortraitOffset = (charKey, defaultOffset) => resetPortraitField('offsetX', charKey, defaultOffset, `${defaultOffset}%`);
    window.adjustPortraitOffsetY = (charKey, delta, defaultOffset, event) => adjustPortraitField('offsetY', charKey, delta, defaultOffset, event);
    window.resetPortraitOffsetY = (charKey, defaultOffset) => resetPortraitField('offsetY', charKey, defaultOffset, '0%');
    window.adjustPortraitScale = (charKey, delta, defaultOffset, event) => adjustPortraitField('scale', charKey, delta, defaultOffset, event);
    window.resetPortraitScale = (charKey, defaultOffset) => resetPortraitField('scale', charKey, defaultOffset, '100%');

    window.handlePortraitInput = function (type, charKey, inputEl, defaultOffset) {
        if (!inputEl || !PORTRAIT_UI_MAP[type]) return;
        const num = parseFloat(inputEl.value.trim().replace('%', '').replace(',', '.'));
        if (isNaN(num)) return;
        setPortraitValue(type, charKey, num);
        window.applyPortraitTransform(charKey, defaultOffset);
    };

    window.commitPortraitInput = function (type, charKey, inputEl, defaultOffset) {
        if (!inputEl || !PORTRAIT_UI_MAP[type]) return;
        const num = parseFloat(inputEl.value.trim().replace('%', '').replace(',', '.'));
        if (isNaN(num)) {
            window.revertPortraitInput(type, charKey, inputEl, defaultOffset);
            return;
        }
        const saved = setPortraitValue(type, charKey, num);
        window.applyPortraitTransform(charKey, defaultOffset);
        if (saved !== null) inputEl.value = `${saved}%`;
    };

    window.revertPortraitInput = function (type, charKey, inputEl, defaultOffset) {
        if (!inputEl || !PORTRAIT_UI_MAP[type]) return;
        const currentState = getPortraitCustomization(charKey, defaultOffset);
        inputEl.value = `${currentState[type]}%`;
    };

    window.handlePortraitInputKey = function (type, charKey, inputEl, defaultOffset, event) {
        if (!event) return;
        if (event.key === 'Enter') {
            inputEl.blur();
        } else if (event.key === 'Escape') {
            window.revertPortraitInput(type, charKey, inputEl, defaultOffset);
            inputEl.blur();
        } else if (event.key === 'ArrowUp') {
            event.preventDefault();
            const step = type === 'scale' ? 5 : 2;
            adjustPortraitField(type, charKey, step, defaultOffset, event);
            setTimeout(() => inputEl.select(), 10);
        } else if (event.key === 'ArrowDown') {
            event.preventDefault();
            const step = type === 'scale' ? -5 : -2;
            adjustPortraitField(type, charKey, step, defaultOffset, event);
            setTimeout(() => inputEl.select(), 10);
        }
    };

    window.openCustomColorPicker = function (triggerEl, defaultColor) {
        if (openCustomColorPicker) {
            openCustomColorPicker(triggerEl || document.querySelector('.custom-color-control'), defaultColor);
        } else {
            const input = document.getElementById('custom-color-input');
            if (input) input.click();
        }
    };

    window.updateCharHex = function (color) {
        if (!color) return;
        const normalized = normalizeHex(color);
        setShowcaseHex(normalized);

        const wrapper = document.querySelector('.showcase-wrapper');
        if (wrapper) {
            wrapper.style.setProperty('--char-hex', normalized);
        }

        const swatch = document.getElementById('custom-color-swatch');
        if (swatch) {
            swatch.style.backgroundColor = normalized;
        }

        const hexDisplay = document.getElementById('custom-color-hex');
        if (hexDisplay) {
            hexDisplay.textContent = normalized.toUpperCase();
        }

        const input = document.getElementById('custom-color-input');
        if (input && input.value.toLowerCase() !== normalized.toLowerCase()) {
            input.value = normalized;
        }
    };

    window.resetCharHex = function (defaultColor) {
        window.updateCharHex(defaultColor);
        if (window.customColorPickerSetHex) {
            window.customColorPickerSetHex(defaultColor, false);
        }
    };

    function toggleShowcaseClass(cls, add) {
        const wrapper = document.querySelector('.showcase-wrapper');
        const topRow = document.querySelector('.top-row');
        if (wrapper) wrapper.classList.toggle(cls, add);
        if (topRow) topRow.classList.toggle(cls, add);
    }

    function applyCustomizationMode(field, mode, classRules, buttonRules) {
        setShowcaseMode(field, mode);
        const resolvedMode = getShowcaseCustomization()[field];
        for (const [val, cls] of Object.entries(classRules)) {
            toggleShowcaseClass(cls, resolvedMode === val);
        }
        for (const [val, btnId] of Object.entries(buttonRules)) {
            const btn = document.getElementById(btnId);
            if (btn) btn.classList.toggle('active', resolvedMode === val);
        }
    }

    window.setStyleMode = (mode) => applyCustomizationMode('styleMode', mode,
        { transparent: 'mode-transparent' },
        { frost: 'btn-style-frost', transparent: 'btn-style-transparent' }
    );

    window.setThemeMode = (mode) => applyCustomizationMode('themeMode', mode,
        { dark: 'mode-dark' },
        { light: 'btn-theme-light', dark: 'btn-theme-dark' }
    );

    window.setBgSplashMode = (mode) => applyCustomizationMode('bgSplashMode', mode,
        { 'no-splash': 'mode-no-bg-splash' },
        { splash: 'btn-bgsplash-on', 'no-splash': 'btn-bgsplash-off' }
    );

    window.setShadowMode = (mode) => applyCustomizationMode('shadowMode', mode,
        { 'no-shadow': 'mode-no-shadow', glow: 'mode-glow-shadow' },
        { shadow: 'btn-shadow-on', glow: 'btn-shadow-glow', 'no-shadow': 'btn-shadow-off' }
    );

    window.setBorderMode = (mode) => applyCustomizationMode('borderMode', mode,
        { 'no-border': 'mode-no-border' },
        { border: 'btn-border-on', 'no-border': 'btn-border-off' }
    );

    window.setCornerMode = (mode) => applyCustomizationMode('cornerMode', mode,
        { square: 'mode-square-corners' },
        { rounded: 'btn-corners-rounded', square: 'btn-corners-square' }
    );

    window.setRarityMode = (mode) => applyCustomizationMode('rarityMode', mode,
        { 'no-rarity': 'mode-no-rarity' },
        { rarity: 'btn-rarity-on', 'no-rarity': 'btn-rarity-off' }
    );

    window.setRollDotsMode = (mode) => applyCustomizationMode('rollDotsMode', mode,
        { 'no-dots': 'mode-no-roll-dots', colored: 'mode-colored-roll-dots' },
        { dots: 'btn-rolldots-on', colored: 'btn-rolldots-colored', 'no-dots': 'btn-rolldots-off' }
    );

    window.setDeadDimMode = (mode) => applyCustomizationMode('deadDimMode', mode,
        { 'no-dim': 'mode-no-dead-dim', strike: 'mode-strike-dead-dim' },
        { dim: 'btn-deaddim-on', strike: 'btn-deaddim-strike', 'no-dim': 'btn-deaddim-off' }
    );

    window.setScoreDisplayMode = (mode) => applyCustomizationMode('scoreMode', mode,
        { rolls: 'mode-score-rolls' },
        { ranking: 'btn-score-ranking', rolls: 'btn-score-rolls' }
    );

    window.setArtifactScoreMode = (mode) => applyCustomizationMode('artScoreMode', mode,
        { cv: 'mode-artifact-cv' },
        { score: 'btn-artscore-score', cv: 'btn-artscore-cv' }
    );

    window.setCardDesignMode = (mode) => {
        applyCustomizationMode('cardDesignMode', mode,
            { modern: 'mode-modern' },
            { classic: 'btn-card-design-classic', modern: 'btn-card-design-modern' }
        );
        window.setShadowMode(mode === 'modern' ? 'no-shadow' : 'shadow');
    };
}
