// src/scripts/exportImage.js
import { t } from './i18n.js';
import { getShowcaseCustomization, getShowcaseModeFlags } from '../stores/appStore.js';

let lastExportObjectUrl = null;
let lastExportRevokeTimer = null;
let isCapturingBuildImage = false;
let lastStatusMessage = '';
let statusHideTimer = null;

const buttonOriginalHtml = new WeakMap();
const copyFeedbackTimers = new WeakMap();

const SPINNER_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--text-always-white)" stroke-width="2.5" aria-hidden="true" style="animation: spin 1s linear infinite; display: block;"><path d="M21 12a9 9 0 1 1-6.219-8.56"></path></svg>`;
const CHECK_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#4ade80" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display: block;"><polyline points="20 6 9 17 4 12"></polyline></svg>`;
const ERROR_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#f87171" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display: block;"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>`;

function setButtonsBusy(btns) {
    btns.forEach(btn => {
        if (!buttonOriginalHtml.has(btn)) {
            buttonOriginalHtml.set(btn, btn.innerHTML);
        }
        clearTimeout(copyFeedbackTimers.get(btn));
        btn.removeAttribute('data-copied');
        btn.removeAttribute('data-failed');
        btn.setAttribute('aria-busy', 'true');
        btn.innerHTML = SPINNER_SVG;
    });
}

function restoreButtons(btns) {
    btns.forEach(btn => {
        if (buttonOriginalHtml.has(btn)) {
            btn.innerHTML = buttonOriginalHtml.get(btn);
        }
        btn.removeAttribute('aria-busy');
        btn.removeAttribute('data-copied');
        btn.removeAttribute('data-failed');
    });
}

function showCopyStatusBubble(anchorBtn, message, ok) {
    const tip = document.getElementById('copy-image-status');
    if (!tip) return;

    clearTimeout(statusHideTimer);
    tip.removeAttribute('data-visible');
    tip.setAttribute('data-state', ok ? 'success' : 'error');

    if (anchorBtn) {
        const rect = anchorBtn.getBoundingClientRect();
        const centerX = Math.max(80, Math.min(window.innerWidth - 80, rect.left + rect.width / 2));
        const showAbove = rect.bottom + 44 > window.innerHeight;
        tip.style.left = `${centerX}px`;
        tip.style.top = showAbove ? `${Math.max(12, rect.top - 8)}px` : `${rect.bottom + 8}px`;
        tip.setAttribute('data-placement', showAbove ? 'top' : 'bottom');
    }

    let announcement = message;
    if (announcement === lastStatusMessage) {
        announcement += '\u00A0';
    }
    lastStatusMessage = announcement;

    tip.textContent = '';
    void tip.offsetWidth;
    tip.setAttribute('data-visible', '');
    requestAnimationFrame(() => {
        tip.textContent = announcement;
    });

    statusHideTimer = setTimeout(() => {
        tip.removeAttribute('data-visible');
        tip.removeAttribute('data-state');
        tip.textContent = '';
    }, 2200);
}

function showCopyButtonFeedback(btns, ok, message) {
    btns.forEach(btn => {
        if (!buttonOriginalHtml.has(btn)) {
            buttonOriginalHtml.set(btn, btn.innerHTML);
        }
        clearTimeout(copyFeedbackTimers.get(btn));
        btn.removeAttribute('aria-busy');
        btn.removeAttribute('data-copied');
        btn.removeAttribute('data-failed');
        btn.innerHTML = ok ? CHECK_SVG : ERROR_SVG;
        void btn.offsetWidth;
        btn.setAttribute(ok ? 'data-copied' : 'data-failed', '');

        copyFeedbackTimers.set(btn, setTimeout(() => {
            if (buttonOriginalHtml.has(btn)) {
                btn.innerHTML = buttonOriginalHtml.get(btn);
            }
            btn.removeAttribute('data-copied');
            btn.removeAttribute('data-failed');
        }, 2200));
    });

    showCopyStatusBubble(btns[0], message, ok);
}

/** Convert a base64 data URL into a Blob without relying on fetch(data:). */
function dataUrlToBlob(dataUrl) {
    const commaIdx = dataUrl.indexOf(',');
    if (commaIdx === -1) {
        throw new Error('Invalid data URL');
    }
    const header = dataUrl.slice(0, commaIdx);
    const base64 = dataUrl.slice(commaIdx + 1);
    const mimeMatch = header.match(/data:([^;]+)/);
    const mime = mimeMatch ? mimeMatch[1] : 'image/png';
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
    }
    return new Blob([bytes], { type: mime });
}

/** Convert a CSS hex/rgb color to rgba() for reliable SVG foreignObject shadows. */
function toRgba(color, alpha) {
    if (!color) return `rgba(255, 215, 0, ${alpha})`;
    const trimmed = color.trim();
    const shortMatch = trimmed.match(/^#([0-9a-f]{3})$/i);
    if (shortMatch) {
        const [r, g, b] = shortMatch[1].split('').map(c => parseInt(c + c, 16));
        return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
    const longMatch = trimmed.match(/^#([0-9a-f]{6})$/i);
    if (longMatch) {
        const v = longMatch[1];
        return `rgba(${parseInt(v.slice(0, 2), 16)}, ${parseInt(v.slice(2, 4), 16)}, ${parseInt(v.slice(4, 6), 16)}, ${alpha})`;
    }
    const rgbMatch = trimmed.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
    if (rgbMatch) {
        return `rgba(${rgbMatch[1]}, ${rgbMatch[2]}, ${rgbMatch[3]}, ${alpha})`;
    }
    return `color-mix(in srgb, ${color} ${Math.round(alpha * 100)}%, transparent)`;
}

function blobToDataUrl(blob) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result || null);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
    });
}

function decodeDataUrl(dataUrl) {
    return new Promise((resolve) => {
        if (!dataUrl) return resolve(null);
        const img = new Image();
        img.decoding = 'sync';
        img.onload = () => {
            if (typeof img.decode === 'function') {
                img.decode().then(() => resolve(img), () => resolve(img));
            } else {
                resolve(img);
            }
        };
        img.onerror = () => resolve(null);
        img.src = dataUrl;
    });
}

async function fetchAsDataUrl(rawUrl, cache) {
    if (!rawUrl || rawUrl.startsWith('data:') || rawUrl.startsWith('blob:')) {
        return rawUrl || null;
    }
    let resolvedUrl = rawUrl;
    try {
        resolvedUrl = new URL(rawUrl, window.location.href).href;
    } catch { }

    if (cache.has(resolvedUrl)) {
        return cache.get(resolvedUrl);
    }

    const promise = (async () => {
        const sameOrigin = resolvedUrl.startsWith(window.location.origin + '/');
        if (sameOrigin) {
            try {
                const res = await fetch(resolvedUrl);
                if (res.ok) {
                    const dataUrl = await blobToDataUrl(await res.blob());
                    if (dataUrl) return dataUrl;
                }
            } catch { }
        } else {
            try {
                const res = await fetch(resolvedUrl, { mode: 'cors', cache: 'no-cache' });
                if (res.ok) {
                    const dataUrl = await blobToDataUrl(await res.blob());
                    if (dataUrl) return dataUrl;
                }
            } catch { }
            try {
                const proxyUrl = 'https://wsrv.nl/?url=' + encodeURIComponent(resolvedUrl) + '&output=webp';
                const res = await fetch(proxyUrl);
                if (res.ok) {
                    const dataUrl = await blobToDataUrl(await res.blob());
                    if (dataUrl) return dataUrl;
                }
            } catch { }
        }
        return null;
    })();

    cache.set(resolvedUrl, promise);
    return promise;
}

function boxBlurRgba(data, width, height, radius, passes = 3) {
    if (radius < 1) return;
    const tmp = new Uint8ClampedArray(data.length);
    for (let pass = 0; pass < passes; pass++) {
        // Horizontal pass: data -> tmp
        for (let y = 0; y < height; y++) {
            const rowOffset = y * width;
            for (let x = 0; x < width; x++) {
                let r = 0, g = 0, b = 0, a = 0, count = 0;
                for (let k = -radius; k <= radius; k++) {
                    const sx = x + k < 0 ? 0 : x + k >= width ? width - 1 : x + k;
                    const idx = (rowOffset + sx) * 4;
                    r += data[idx];
                    g += data[idx + 1];
                    b += data[idx + 2];
                    a += data[idx + 3];
                    count++;
                }
                const outIdx = (rowOffset + x) * 4;
                tmp[outIdx] = r / count;
                tmp[outIdx + 1] = g / count;
                tmp[outIdx + 2] = b / count;
                tmp[outIdx + 3] = a / count;
            }
        }
        // Vertical pass: tmp -> data
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                let r = 0, g = 0, b = 0, a = 0, count = 0;
                for (let k = -radius; k <= radius; k++) {
                    const sy = y + k < 0 ? 0 : y + k >= height ? height - 1 : y + k;
                    const idx = (sy * width + x) * 4;
                    r += tmp[idx];
                    g += tmp[idx + 1];
                    b += tmp[idx + 2];
                    a += tmp[idx + 3];
                    count++;
                }
                const outIdx = (y * width + x) * 4;
                data[outIdx] = r / count;
                data[outIdx + 1] = g / count;
                data[outIdx + 2] = b / count;
                data[outIdx + 3] = a / count;
            }
        }
    }
}

/**
 * Pre-bake the blurred + blended backdrop layer on pure 2D Canvas pixels so iOS Safari's
 * SVG foreignObject rasterizer doesn't need ctx.filter, CSS blur(40px), or mix-blend-mode.
 */
async function bakeBackdropLayer({ splashDataUrl, baseBgColor, isModern, isDark, charHex, width, height }) {
    if (!splashDataUrl || typeof document === 'undefined') return null;

    const splashImg = await decodeDataUrl(splashDataUrl);
    if (!splashImg || !splashImg.naturalWidth || !splashImg.naturalHeight) return null;

    // Work on a 1/8th-resolution canvas for ultra-fast smooth Gaussian-equivalent blur.
    const bw = 144;
    const bh = 107;
    const blurCanvas = document.createElement('canvas');
    blurCanvas.width = bw;
    blurCanvas.height = bh;
    const bctx = blurCanvas.getContext('2d');
    if (!bctx) return null;

    const bDrawW = bw * 3;
    const bDrawH = bDrawW * (splashImg.naturalHeight / splashImg.naturalWidth);
    const bDrawX = (bw - bDrawW) / 2;
    const bDrawY = (bh - bDrawH) / 2;
    bctx.drawImage(splashImg, bDrawX, bDrawY, bDrawW, bDrawH);

    const imgData = bctx.getImageData(0, 0, bw, bh);
    const data = imgData.data;

    const blurRadius = isModern ? 5 : 2;
    boxBlurRgba(data, bw, bh, blurRadius, 3);

    const brightness = isModern ? (isDark ? 0.25 : 0.35) : (isDark ? 0.6 : 0.7);
    const saturate = isModern ? 1.5 : 0.8;
    const contrast = isModern ? 1.25 : 1.0;

    for (let i = 0; i < data.length; i += 4) {
        let r = data[i] * brightness;
        let g = data[i + 1] * brightness;
        let b = data[i + 2] * brightness;
        if (saturate !== 1) {
            const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
            r = lum + (r - lum) * saturate;
            g = lum + (g - lum) * saturate;
            b = lum + (b - lum) * saturate;
        }
        if (contrast !== 1) {
            r = (r - 127.5) * contrast + 127.5;
            g = (g - 127.5) * contrast + 127.5;
            b = (b - 127.5) * contrast + 127.5;
        }
        data[i] = r < 0 ? 0 : r > 255 ? 255 : r;
        data[i + 1] = g < 0 ? 0 : g > 255 ? 255 : g;
        data[i + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
    }
    bctx.putImageData(imgData, 0, 0);

    const cw = Math.round(width * 0.5);
    const ch = Math.round(height * 0.5);
    const outCanvas = document.createElement('canvas');
    outCanvas.width = cw;
    outCanvas.height = ch;
    const ctx = outCanvas.getContext('2d');
    if (!ctx) return null;

    ctx.fillStyle = baseBgColor || '#181926';
    ctx.fillRect(0, 0, cw, ch);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    if (isModern) {
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.drawImage(blurCanvas, 0, 0, cw, ch);
        ctx.restore();

        if (charHex) {
            ctx.save();
            ctx.globalCompositeOperation = 'soft-light';
            ctx.globalAlpha = 0.4;
            ctx.fillStyle = charHex;
            ctx.fillRect(0, 0, cw, ch);
            ctx.restore();
        }
    } else {
        ctx.drawImage(blurCanvas, 0, 0, cw, ch);
    }

    return outCanvas.toDataURL('image/jpeg', 0.92);
}

async function captureBuildImageBlob(element) {
    const wrapper = document.querySelector('.showcase-wrapper');
    const addedClasses = [];
    let prevCharHex = null;
    if (wrapper) {
        wrapper.classList.forEach(cls => {
            if (cls.startsWith('mode-') && !element.classList.contains(cls)) {
                element.classList.add(cls);
                addedClasses.push(cls);
            }
        });
        const charHex = wrapper.style.getPropertyValue('--char-hex');
        if (charHex) {
            prevCharHex = element.style.getPropertyValue('--char-hex');
            element.style.setProperty('--char-hex', charHex);
        }
    }

    const storeFlags = getShowcaseModeFlags();
    const storeState = getShowcaseCustomization();
    storeFlags.modeClasses.trim().split(/\s+/).filter(Boolean).forEach(cls => {
        if (!element.classList.contains(cls)) {
            element.classList.add(cls);
            addedClasses.push(cls);
        }
    });

    const bgDiv = element.querySelector('.background-splash-art');
    let originalBgImage = "";
    const fetchCache = new Map();
    let splashDataUrl = null;
    let isModernExport = element.classList.contains('mode-modern') || storeFlags.isModern;
    let bakedBackdropUrl = null;
    let originalBgFilter = "";
    let originalBgBlend = "";

    try {
        if (bgDiv) {
            try {
                const computedStyle = window.getComputedStyle(bgDiv);
                const bgUrlMatch = computedStyle.backgroundImage.match(/url\(["']?([^"']*)["']?\)/);

                if (bgUrlMatch && bgUrlMatch[1]) {
                    const imgUrl = bgUrlMatch[1];
                    if (imgUrl.startsWith('data:')) {
                        splashDataUrl = imgUrl;
                    } else if (!imgUrl.startsWith('blob:')) {
                        originalBgImage = bgDiv.style.backgroundImage;
                        splashDataUrl = await fetchAsDataUrl(imgUrl, fetchCache);
                        if (splashDataUrl) {
                            bgDiv.style.backgroundImage = `url('${splashDataUrl}')`;
                        }
                    }
                }
            } catch (e) {
                console.warn("Le fond n'a pas pu être chargé (export continu sans fond) :", e);
            }
        }

        const isDarkExport = element.classList.contains('mode-dark') || storeFlags.isDark;
        const hasNoBgSplashExport = element.classList.contains('mode-no-bg-splash') || storeFlags.hasNoBgSplash;
        const exportWidth = 1153;
        const exportHeight = 856;

        // Pre-inline & decode all visible <img> elements so Safari iOS doesn't drop decoding="async" icons inside SVG foreignObject.
        const imgElements = Array.from(element.querySelectorAll('img')).filter(img => {
            if (img.style.display === 'none') return false;
            return window.getComputedStyle(img).display !== 'none';
        });
        const inlinedImageMap = new Map();
        const uniqueImgSrcs = new Set();
        imgElements.forEach(img => {
            const src = img.currentSrc || img.src;
            if (src && !src.startsWith('data:') && !src.startsWith('blob:')) {
                uniqueImgSrcs.add(src);
            }
        });
        await Promise.all(Array.from(uniqueImgSrcs).map(async (src) => {
            const dataUrl = await fetchAsDataUrl(src, fetchCache);
            if (dataUrl) {
                inlinedImageMap.set(src, dataUrl);
                await decodeDataUrl(dataUrl);
            }
        }));

        const resolvedCharHex = element.style.getPropertyValue('--char-hex') || storeState.activeHex || '';
        const baseBgColor = window.getComputedStyle(element).backgroundColor || '#181926';
        bakedBackdropUrl = (!hasNoBgSplashExport && bgDiv && splashDataUrl)
            ? await bakeBackdropLayer({
                splashDataUrl,
                baseBgColor,
                isModern: isModernExport,
                isDark: isDarkExport,
                charHex: resolvedCharHex,
                width: exportWidth,
                height: exportHeight
            })
            : null;

        if (bgDiv && isModernExport && !bakedBackdropUrl) {
            originalBgFilter = bgDiv.style.filter;
            originalBgBlend = bgDiv.style.mixBlendMode;
            const brightness = isDarkExport ? '0.25' : '0.35';
            bgDiv.style.setProperty('filter', `blur(40px) brightness(${brightness}) saturate(1.5) contrast(1.25)`, 'important');
            bgDiv.style.setProperty('mix-blend-mode', 'screen', 'important');
        }

        await new Promise(r => setTimeout(r, 50));
        element.classList.add('export-mode');

        let domtoimage = window.domtoimage;
        if (!domtoimage) {
            const mod = await import('dom-to-image-more');
            domtoimage = mod.default || mod;
        }

        const dataUrl = await domtoimage.toPng(element, {
            bgcolor: null,
            scale: 2,
            width: exportWidth,
            height: exportHeight,
            style: {
                width: `${exportWidth}px`,
                height: `${exportHeight}px`,
                overflow: 'visible',
                margin: '0',
                padding: '0'
            },
            adjustClonedNode: (originalNode, clonedNode, after) => {
                if (after && clonedNode && clonedNode.tagName === 'IMG') {
                    clonedNode.removeAttribute('decoding');
                    clonedNode.decoding = 'sync';
                    clonedNode.removeAttribute('loading');
                    const origSrc = (originalNode && (originalNode.currentSrc || originalNode.src)) || clonedNode.getAttribute('src');
                    if (origSrc && inlinedImageMap.has(origSrc)) {
                        clonedNode.setAttribute('src', inlinedImageMap.get(origSrc));
                        clonedNode.removeAttribute('crossorigin');
                    }
                }
            },
            filter: (node) => {
                if (node.nodeType === 1) {
                    const display = window.getComputedStyle(node).display;
                    if (display === 'none') {
                        return false;
                    }
                }
                return true;
            },
            onclone: (clonedElement) => {
                const hasNoShadow = clonedElement.classList.contains('mode-no-shadow') || storeFlags.hasNoShadow;
                const isGlowShadow = clonedElement.classList.contains('mode-glow-shadow') || storeFlags.isGlowShadow;
                const hasSquareCorners = clonedElement.classList.contains('mode-square-corners') || storeFlags.isSquareCorners;
                const hasNoBorder = clonedElement.classList.contains('mode-no-border') || storeFlags.hasNoBorder;
                const hasNoRarity = clonedElement.classList.contains('mode-no-rarity') || storeFlags.hasNoRarity;
                const hasNoDeadDim = clonedElement.classList.contains('mode-no-dead-dim') || storeFlags.hasNoDeadDim;
                const isDeadDimStrike = clonedElement.classList.contains('mode-strike-dead-dim') || storeFlags.isDeadDimStrike;

                const isModern = isModernExport || clonedElement.classList.contains('mode-modern');

                // 1. OMBRES : supprimer box-shadow si no-shadow, ou appliquer lueur colorée si glow en mode classique
                if (hasNoShadow) {
                    clonedElement.style.setProperty('box-shadow', 'none', 'important');
                    clonedElement.querySelectorAll('*').forEach(el => {
                        el.style.setProperty('box-shadow', 'none', 'important');
                    });
                } else if (isGlowShadow && !isModern) {
                    const charHex = clonedElement.style.getPropertyValue('--char-hex') || storeState.activeHex || '#ffffff';
                    clonedElement.querySelectorAll(
                        '.card, .character-portrait-container, .showcase-area-base-stats, .showcase-area-score, .showcase-area-skills, .showcase-area-combat-stats, .buff-category-card, .artifact-card, .weapon-card, .buffs-card'
                    ).forEach(el => {
                        el.style.setProperty('box-shadow', `0 0 14px 0 ${toRgba(charHex, 0.3)}, rgba(255, 255, 255, 0.3) 0px 0px 2px inset`, 'important');
                    });
                }

                // 2. ANGLES CARRÉS : border-radius à 0 sur la fiche et toutes les cartes
                if (hasSquareCorners) {
                    clonedElement.style.setProperty('border-radius', '0', 'important');
                    clonedElement.querySelectorAll(
                        '.card, .character-portrait-container, .showcase-area-container, .showcase-area-base-stats, .showcase-area-score, .showcase-area-skills, .showcase-area-combat-stats, .buff-category-card, .item-img, .weapon-stats-row, .artifact-card, .weapon-card, .buffs-card'
                    ).forEach(el => {
                        el.style.setProperty('border-radius', '0', 'important');
                    });
                }

                // 3. SANS BORDURES : border-color transparent sur les cartes
                if (hasNoBorder) {
                    clonedElement.querySelectorAll(
                        '.card, .character-portrait-container, .showcase-area-base-stats, .showcase-area-score, .showcase-area-skills, .showcase-area-combat-stats, .buff-category-card, .artifact-card, .weapon-card, .buffs-card'
                    ).forEach(el => {
                        el.style.setProperty('border-color', 'transparent', 'important');
                    });
                }

                // 4. SANS RARETÉ / GRADE
                if (hasNoRarity) {
                    clonedElement.querySelectorAll('.item-img').forEach(el => {
                        el.style.setProperty('border', 'none', 'important');
                    });
                    const scoreBox = clonedElement.querySelector('.showcase-area-score');
                    if (scoreBox) {
                        if (hasNoBorder) {
                            scoreBox.style.setProperty('border-color', 'transparent', 'important');
                        } else {
                            scoreBox.style.setProperty('border', '1px solid var(--char-card-border, rgba(255, 255, 255, 0.4))', 'important');
                        }
                    }
                    clonedElement.querySelectorAll('.artifact-card .artifact-set-name, .item-header .artifact-set-name').forEach(el => {
                        el.style.setProperty('color', 'rgba(255, 255, 255, 0.6)', 'important');
                    });
                    clonedElement.querySelectorAll('.showcase-area-score .score-grade-value, .showcase-area-combat-stats .stat-row.is-buffed p:last-of-type').forEach(el => {
                        el.style.setProperty('color', 'var(--text-always-white, #ffffff)', 'important');
                    });
                }

                // 5. STATS INUTILES (GRISÉES / BARRÉES / NORMALES)
                if (hasNoDeadDim) {
                    clonedElement.querySelectorAll('.substat-row.dead').forEach(el => {
                        el.style.setProperty('opacity', '1', 'important');
                        el.querySelectorAll('p').forEach(p => p.style.removeProperty('text-decoration'));
                    });
                } else if (isDeadDimStrike) {
                    clonedElement.querySelectorAll('.substat-row.dead').forEach(el => {
                        el.style.setProperty('opacity', '0.45', 'important');
                        el.querySelectorAll('p').forEach(p => {
                            p.style.setProperty('text-decoration', 'line-through', 'important');
                            p.style.setProperty('text-decoration-thickness', '1.5px', 'important');
                        });
                    });
                } else {
                    clonedElement.querySelectorAll('.substat-row.dead').forEach(el => {
                        el.style.setProperty('opacity', '0.4', 'important');
                        el.querySelectorAll('p').forEach(p => p.style.removeProperty('text-decoration'));
                    });
                }

                // 5b. POINTS DE ROLLS SUBSTATS (Masqués / Colorisés / Blancs)
                const isRollDotsColored = clonedElement.classList.contains('mode-colored-roll-dots') || storeFlags.isRollDotsColored;
                const hasNoRollDots = clonedElement.classList.contains('mode-no-roll-dots') || storeFlags.hasNoRollDots;

                if (hasNoRollDots) {
                    clonedElement.querySelectorAll('.substat-rolls-indicator').forEach(el => {
                        el.style.setProperty('display', 'none', 'important');
                    });
                } else if (isRollDotsColored) {
                    clonedElement.querySelectorAll('.substat-roll-dot').forEach(el => {
                        const dotColor = el.style.getPropertyValue('--dot-color');
                        if (dotColor) {
                            el.style.setProperty('background-color', dotColor, 'important');
                        }
                    });
                }

                // 6. BACKDROP SPLASH + MODE MODERNE
                const bgSplash = clonedElement.querySelector('.background-splash-art');
                const modernTint = clonedElement.querySelector('.modern-splash-tint');
                if (bakedBackdropUrl && bgSplash && !hasNoBgSplashExport) {
                    bgSplash.style.setProperty('background-image', 'none', 'important');
                    bgSplash.style.setProperty('filter', 'none', 'important');
                    bgSplash.style.setProperty('mix-blend-mode', 'normal', 'important');
                    bgSplash.style.setProperty('clip-path', 'none', 'important');
                    const backdropImg = document.createElement('img');
                    backdropImg.src = bakedBackdropUrl;
                    backdropImg.decoding = 'sync';
                    backdropImg.alt = '';
                    backdropImg.style.cssText = 'position:absolute; inset:0; width:100%; height:100%; object-fit:fill; display:block; pointer-events:none;';
                    bgSplash.replaceChildren(backdropImg);
                    if (modernTint) {
                        modernTint.style.setProperty('display', 'none', 'important');
                        modernTint.style.setProperty('opacity', '0', 'important');
                    }
                } else if (isModern) {
                    if (bgSplash) {
                        const brightness = isDarkExport ? '0.25' : '0.35';
                        bgSplash.style.setProperty('filter', `blur(40px) brightness(${brightness}) saturate(1.5) contrast(1.25)`, 'important');
                        bgSplash.style.setProperty('mix-blend-mode', 'screen', 'important');
                    }

                    if (modernTint) {
                        modernTint.style.setProperty('opacity', '0.4', 'important');
                        modernTint.style.setProperty('visibility', 'visible', 'important');
                        modernTint.style.setProperty('mix-blend-mode', 'soft-light', 'important');
                        const charHex = clonedElement.style.getPropertyValue('--char-hex') || storeState.activeHex;
                        if (charHex) {
                            modernTint.style.setProperty('background', charHex, 'important');
                        }
                    }
                } else if (modernTint) {
                    modernTint.style.setProperty('opacity', '0', 'important');
                    modernTint.style.setProperty('visibility', 'hidden', 'important');
                }

                if (isModern) {
                    // Arrondis adoucis (10px) si non angles carrés
                    if (!hasSquareCorners) {
                        clonedElement.style.setProperty('border-radius', '10px', 'important');
                        clonedElement.querySelectorAll(
                            '.card, .character-portrait-container, .showcase-area-container, .showcase-area-base-stats, .showcase-area-score, .showcase-area-skills, .showcase-area-combat-stats, .buff-category-card, .artifact-card, .weapon-card, .buffs-card'
                        ).forEach(el => {
                            el.style.setProperty('border-radius', '10px', 'important');
                        });
                    }

                    // Micro-biseau supérieur (Glass highlight) et ombres sur les cartes
                    const modernCards = clonedElement.querySelectorAll(
                        '.card, .character-portrait-container, .showcase-area-base-stats, .showcase-area-skills, .showcase-area-combat-stats, .buff-category-card, .artifact-card, .weapon-card, .buffs-card'
                    );
                    const charHex = clonedElement.style.getPropertyValue('--char-hex') || storeState.activeHex || '#ffffff';
                    modernCards.forEach(el => {
                        if (hasNoShadow) {
                            el.style.setProperty('box-shadow', 'inset 0 1px 0 0 rgba(255, 255, 255, 0.15)', 'important');
                        } else if (isGlowShadow) {
                            el.style.setProperty('box-shadow', `0 0 14px 0 ${toRgba(charHex, 0.3)}, inset 0 1px 0 0 rgba(255, 255, 255, 0.15)`, 'important');
                        } else {
                            el.style.setProperty('box-shadow', 'rgb(0, 0, 0) 1px 1px 6px, inset 0 1px 0 0 rgba(255, 255, 255, 0.15)', 'important');
                        }
                    });

                    // Lueur diffuse sur le badge de score (sans spread négatif qui bave sur iOS Safari)
                    const scoreBox = clonedElement.querySelector('.showcase-area-score');
                    if (scoreBox) {
                        if (!hasNoRarity) {
                            const gradeColor = scoreBox.style.getPropertyValue('--grade-color') || scoreBox.style.borderColor || '#ffd700';
                            const gradeGlow = toRgba(gradeColor, 0.24);
                            if (hasNoShadow) {
                                scoreBox.style.setProperty('box-shadow', `0 0 8px 0 ${gradeGlow}, inset 0 1px 0 0 rgba(255, 255, 255, 0.2)`, 'important');
                            } else if (isGlowShadow) {
                                scoreBox.style.setProperty('box-shadow', `0 0 12px 0 ${toRgba(charHex, 0.28)}, 0 0 8px 0 ${gradeGlow}, inset 0 1px 0 0 rgba(255, 255, 255, 0.2)`, 'important');
                            } else {
                                scoreBox.style.setProperty('box-shadow', `rgb(0, 0, 0) 1px 1px 6px, 0 0 8px 0 ${gradeGlow}, inset 0 1px 0 0 rgba(255, 255, 255, 0.2)`, 'important');
                            }
                        } else {
                            if (hasNoShadow) {
                                scoreBox.style.setProperty('box-shadow', 'inset 0 1px 0 0 rgba(255, 255, 255, 0.15)', 'important');
                            } else if (isGlowShadow) {
                                scoreBox.style.setProperty('box-shadow', `0 0 12px 0 ${toRgba(charHex, 0.28)}, inset 0 1px 0 0 rgba(255, 255, 255, 0.15)`, 'important');
                            } else {
                                scoreBox.style.setProperty('box-shadow', 'rgb(0, 0, 0) 1px 1px 6px, inset 0 1px 0 0 rgba(255, 255, 255, 0.15)', 'important');
                            }
                        }
                    }
                }

                // Ensure every <img> inside clonedElement is decoded before SVG serialization.
                const clonedImgs = Array.from(clonedElement.querySelectorAll('img'));
                return Promise.race([
                    Promise.all(clonedImgs.map(img => {
                        if (typeof img.decode === 'function') {
                            return img.decode().catch(() => { });
                        }
                        if (img.complete) return Promise.resolve();
                        return new Promise(res => {
                            img.onload = res;
                            img.onerror = res;
                        });
                    })),
                    new Promise(res => setTimeout(res, 2000))
                ]);
            }
        });

        return dataUrlToBlob(dataUrl);
    } finally {
        element.classList.remove('export-mode');
        addedClasses.forEach(cls => element.classList.remove(cls));
        if (prevCharHex !== null) {
            if (prevCharHex) {
                element.style.setProperty('--char-hex', prevCharHex);
            } else {
                element.style.removeProperty('--char-hex');
            }
        }
        if (bgDiv && originalBgImage) {
            bgDiv.style.backgroundImage = originalBgImage;
        }
        if (bgDiv && isModernExport && !bakedBackdropUrl) {
            if (originalBgFilter) {
                bgDiv.style.filter = originalBgFilter;
            } else {
                bgDiv.style.removeProperty('filter');
            }
            if (originalBgBlend) {
                bgDiv.style.mixBlendMode = originalBgBlend;
            } else {
                bgDiv.style.removeProperty('mix-blend-mode');
            }
        }
    }
}

export async function exportBuildAsImage() {
    if (isCapturingBuildImage) return;
    const element = document.querySelector('.top-row');
    if (!element) return alert(t('error.noBuild'));

    const btns = Array.from(document.querySelectorAll('button[onclick="exportBuildAsImage()"]'));
    isCapturingBuildImage = true;
    setButtonsBusy(btns);

    try {
        // Use a Blob URL instead of a multi-MB data: URI so iOS Safari's download sheet works reliably.
        const blob = await captureBuildImageBlob(element);

        const nameEl = document.querySelector('.showcase-area-base-stats h2');
        const charName = nameEl ? nameEl.innerText.trim() : 'Genshin_Build';

        const uidInput = document.getElementById('uidInput');
        const uid = uidInput ? uidInput.value.trim() : '';

        const fileName = uid ? `Build_${charName}_${uid}.png` : `Build_${charName}.png`;

        const objectUrl = URL.createObjectURL(blob);
        if (lastExportRevokeTimer) {
            clearTimeout(lastExportRevokeTimer);
        }
        if (lastExportObjectUrl) {
            URL.revokeObjectURL(lastExportObjectUrl);
        }
        lastExportObjectUrl = objectUrl;
        lastExportRevokeTimer = setTimeout(() => {
            if (lastExportObjectUrl === objectUrl) {
                URL.revokeObjectURL(objectUrl);
                lastExportObjectUrl = null;
            }
        }, 300000);

        const link = document.createElement('a');
        link.download = fileName;
        link.href = objectUrl;
        link.style.display = 'none';
        document.body.appendChild(link);
        link.click();
        link.remove();
    } catch (error) {
        console.error('Erreur export dom-to-image :', error);
        alert(t('error.exportFail'));
    } finally {
        isCapturingBuildImage = false;
        restoreButtons(btns);
    }
}

export async function copyBuildAsImage() {
    if (isCapturingBuildImage) return;
    const element = document.querySelector('.top-row');
    if (!element) return alert(t('error.noBuild'));

    const btns = Array.from(document.querySelectorAll('button[onclick="copyBuildAsImage()"]'));
    if (!navigator.clipboard?.write || typeof window.ClipboardItem === 'undefined') {
        showCopyButtonFeedback(btns, false, t('export.copyUnsupported'));
        return;
    }

    isCapturingBuildImage = true;
    setButtonsBusy(btns);

    // Start capture synchronously so ClipboardItem receives Promise<Blob> within the user gesture (required by Safari/iOS).
    const blobPromise = captureBuildImageBlob(element);

    try {
        try {
            const item = new ClipboardItem({ 'image/png': blobPromise });
            await navigator.clipboard.write([item]);
        } catch (clipboardErr) {
            // Fallback for older Chromium versions that do not accept Promise<Blob> in ClipboardItem.
            if (clipboardErr instanceof TypeError) {
                const blob = await blobPromise;
                await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
            } else {
                await blobPromise.catch(() => {});
                throw clipboardErr;
            }
        }
        showCopyButtonFeedback(btns, true, t('export.copied'));
    } catch (error) {
        console.error('Erreur copie image presse-papiers :', error);
        showCopyButtonFeedback(btns, false, t('export.copyFail'));
    } finally {
        isCapturingBuildImage = false;
    }
}

if (typeof window !== 'undefined') {
    window.exportBuildAsImage = exportBuildAsImage;
    window.copyBuildAsImage = copyBuildAsImage;
}
