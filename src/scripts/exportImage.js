// src/scripts/exportImage.js
import { t } from './i18n.js';

export async function exportBuildAsImage() {
    const element = document.querySelector('.top-row');
    if (!element) return alert(t('error.noBuild'));

    const btns = Array.from(document.querySelectorAll('button[onclick="exportBuildAsImage()"]'));
    const originalContents = new Map();
    btns.forEach(btn => {
        originalContents.set(btn, btn.innerHTML);
        btn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="animation: spin 1s linear infinite; display: inline-block; vertical-align: middle; margin-right: 5px;"><path d="M21 12a9 9 0 1 1-6.219-8.56"></path></svg> <span style="white-space: nowrap;">${t('export.processing')}</span>`;
        btn.style.pointerEvents = 'none';
    });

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

    const activeModes = [
        { key: 'guoba_custom_card_design', val: 'modern', cls: 'mode-modern' },
        { key: 'guoba_custom_shadow_mode', val: 'no-shadow', cls: 'mode-no-shadow' },
        { key: 'guoba_custom_shadow_mode', val: 'glow', cls: 'mode-glow-shadow' },
        { key: 'guoba_custom_border_mode', val: 'no-border', cls: 'mode-no-border' },
        { key: 'guoba_custom_corner_mode', val: 'square', cls: 'mode-square-corners' },
        { key: 'guoba_custom_rarity_mode', val: 'no-rarity', cls: 'mode-no-rarity' },
        { key: 'guoba_custom_rolldots_mode', val: 'no-dots', cls: 'mode-no-roll-dots' },
        { key: 'guoba_custom_rolldots_mode', val: 'colored', cls: 'mode-colored-roll-dots' },
        { key: 'guoba_custom_deaddim_mode', val: 'no-dim', cls: 'mode-no-dead-dim' },
        { key: 'guoba_custom_deaddim_mode', val: 'strike', cls: 'mode-strike-dead-dim' },
        { key: 'guoba_custom_score_mode', val: 'rolls', cls: 'mode-score-rolls' },
        { key: 'guoba_custom_artscore_mode', val: 'cv', cls: 'mode-artifact-cv' },
        { key: 'guoba_custom_bgsplash_mode', val: 'no-splash', cls: 'mode-no-bg-splash' },
        { key: 'guoba_custom_style_mode', val: 'transparent', cls: 'mode-transparent' },
        { key: 'guoba_custom_theme_mode', val: 'dark', cls: 'mode-dark' }
    ];

    activeModes.forEach(({ key, val, cls }) => {
        const isSet = (wrapper && wrapper.classList.contains(cls)) ||
            (window.customizationState && Object.values(window.customizationState).includes(val)) ||
            (typeof localStorage !== 'undefined' && localStorage.getItem(key) === val);
        if (isSet && !element.classList.contains(cls)) {
            element.classList.add(cls);
            addedClasses.push(cls);
        }
    });

    const bgDiv = element.querySelector('.background-splash-art');
    let originalBgImage = "";

    if (bgDiv) {
        try {
            const computedStyle = window.getComputedStyle(bgDiv);
            const bgUrlMatch = computedStyle.backgroundImage.match(/url\(["']?([^"']*)["']?\)/);

            if (bgUrlMatch && bgUrlMatch[1] && !bgUrlMatch[1].startsWith('data:') && !bgUrlMatch[1].startsWith('blob:')) {
                const imgUrl = bgUrlMatch[1];
                originalBgImage = bgDiv.style.backgroundImage;

                const proxyUrl = 'https://wsrv.nl/?url=' + encodeURIComponent(imgUrl) + '&output=png';

                const res = await fetch(proxyUrl);
                if (!res.ok) throw new Error("Erreur wsrv : " + res.status);

                const blob = await res.blob();
                const reader = new FileReader();

                await new Promise((resolve, reject) => {
                    reader.onloadend = resolve;
                    reader.onerror = reject;
                    reader.readAsDataURL(blob);
                });

                if (reader.result) {
                    bgDiv.style.backgroundImage = `url('${reader.result}')`;
                }
            }
        } catch (e) {
            console.warn("Le fond n'a pas pu être chargé (export continu sans fond) :", e);
        }
    }

    const isModernExport = element.classList.contains('mode-modern') ||
        (window.customizationState?.cardDesignMode === 'modern') ||
        (typeof localStorage !== 'undefined' && localStorage.getItem('guoba_custom_card_design') === 'modern');
    let originalBgFilter = "";
    let originalBgBlend = "";
    if (bgDiv && isModernExport) {
        originalBgFilter = bgDiv.style.filter;
        originalBgBlend = bgDiv.style.mixBlendMode;
        const isDarkExport = element.classList.contains('mode-dark') ||
            (window.customizationState?.themeMode === 'dark') ||
            (typeof localStorage !== 'undefined' && localStorage.getItem('guoba_custom_theme_mode') === 'dark');
        const brightness = isDarkExport ? '0.25' : '0.35';
        bgDiv.style.setProperty('filter', `blur(40px) brightness(${brightness}) saturate(1.5) contrast(1.25)`, 'important');
        bgDiv.style.setProperty('mix-blend-mode', 'screen', 'important');
    }

    try {
        await new Promise(r => setTimeout(r, 50));
        element.classList.add('export-mode');
        const exportWidth = 1153;
        const exportHeight = 856;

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
            const hasNoShadow = clonedElement.classList.contains('mode-no-shadow') ||
                (window.customizationState?.shadowMode === 'no-shadow') ||
                (typeof localStorage !== 'undefined' && localStorage.getItem('guoba_custom_shadow_mode') === 'no-shadow');

            const isGlowShadow = clonedElement.classList.contains('mode-glow-shadow') ||
                (window.customizationState?.shadowMode === 'glow') ||
                (typeof localStorage !== 'undefined' && localStorage.getItem('guoba_custom_shadow_mode') === 'glow');

            const hasSquareCorners = clonedElement.classList.contains('mode-square-corners') ||
                (window.customizationState?.cornerMode === 'square') ||
                (typeof localStorage !== 'undefined' && localStorage.getItem('guoba_custom_corner_mode') === 'square');

            const hasNoBorder = clonedElement.classList.contains('mode-no-border') ||
                (window.customizationState?.borderMode === 'no-border') ||
                (typeof localStorage !== 'undefined' && localStorage.getItem('guoba_custom_border_mode') === 'no-border');

            const hasNoRarity = clonedElement.classList.contains('mode-no-rarity') ||
                (window.customizationState?.rarityMode === 'no-rarity') ||
                (typeof localStorage !== 'undefined' && localStorage.getItem('guoba_custom_rarity_mode') === 'no-rarity');

            const hasNoDeadDim = clonedElement.classList.contains('mode-no-dead-dim') ||
                (window.customizationState?.deadDimMode === 'no-dim') ||
                (typeof localStorage !== 'undefined' && localStorage.getItem('guoba_custom_deaddim_mode') === 'no-dim');

            const isDeadDimStrike = clonedElement.classList.contains('mode-strike-dead-dim') ||
                (window.customizationState?.deadDimMode === 'strike') ||
                (typeof localStorage !== 'undefined' && localStorage.getItem('guoba_custom_deaddim_mode') === 'strike');

            const isModern = isModernExport || clonedElement.classList.contains('mode-modern');

            // 1. OMBRES : supprimer box-shadow si no-shadow, ou appliquer lueur colorée si glow en mode classique
            if (hasNoShadow) {
                clonedElement.style.setProperty('box-shadow', 'none', 'important');
                clonedElement.querySelectorAll('*').forEach(el => {
                    el.style.setProperty('box-shadow', 'none', 'important');
                });
            } else if (isGlowShadow && !isModern) {
                const charHex = clonedElement.style.getPropertyValue('--char-hex') || window.customizationState?.activeHex || '#ffffff';
                clonedElement.querySelectorAll(
                    '.card, .character-portrait-container, .showcase-area-base-stats, .showcase-area-score, .showcase-area-skills, .showcase-area-combat-stats, .buff-category-card, .artifact-card, .weapon-card, .buffs-card'
                ).forEach(el => {
                    el.style.setProperty('box-shadow', `0 0 14px 0 color-mix(in srgb, ${charHex} 30%, transparent), rgba(255, 255, 255, 0.3) 0px 0px 2px inset`, 'important');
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
            const isRollDotsColored = clonedElement.classList.contains('mode-colored-roll-dots') ||
                (window.customizationState?.rollDotsMode === 'colored') ||
                (typeof localStorage !== 'undefined' && localStorage.getItem('guoba_custom_rolldots_mode') === 'colored');

            const hasNoRollDots = clonedElement.classList.contains('mode-no-roll-dots') ||
                (window.customizationState?.rollDotsMode === 'no-dots') ||
                (typeof localStorage !== 'undefined' && localStorage.getItem('guoba_custom_rolldots_mode') === 'no-dots');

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

            // 6. MODE MODERNE : Filter & blend-mode sur background-splash-art et modern-splash-tint
            if (isModernExport) {
                const bgSplash = clonedElement.querySelector('.background-splash-art');
                if (bgSplash) {
                    const isDarkExport = clonedElement.classList.contains('mode-dark') ||
                        (window.customizationState?.themeMode === 'dark') ||
                        (typeof localStorage !== 'undefined' && localStorage.getItem('guoba_custom_theme_mode') === 'dark');
                    const brightness = isDarkExport ? '0.25' : '0.35';
                    bgSplash.style.setProperty('filter', `blur(40px) brightness(${brightness}) saturate(1.5) contrast(1.25)`, 'important');
                    bgSplash.style.setProperty('mix-blend-mode', 'screen', 'important');
                }

                const modernTint = clonedElement.querySelector('.modern-splash-tint');
                if (modernTint) {
                    modernTint.style.setProperty('opacity', '0.4', 'important');
                    modernTint.style.setProperty('visibility', 'visible', 'important');
                    modernTint.style.setProperty('mix-blend-mode', 'soft-light', 'important');
                    const charHex = clonedElement.style.getPropertyValue('--char-hex') || window.customizationState?.activeHex;
                    if (charHex) {
                        modernTint.style.setProperty('background', charHex, 'important');
                    }
                }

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
                const charHex = clonedElement.style.getPropertyValue('--char-hex') || window.customizationState?.activeHex || '#ffffff';
                modernCards.forEach(el => {
                    if (hasNoShadow) {
                        el.style.setProperty('box-shadow', 'inset 0 1px 0 0 rgba(255, 255, 255, 0.15)', 'important');
                    } else if (isGlowShadow) {
                        el.style.setProperty('box-shadow', `0 0 14px 0 color-mix(in srgb, ${charHex} 30%, transparent), inset 0 1px 0 0 rgba(255, 255, 255, 0.15)`, 'important');
                    } else {
                        el.style.setProperty('box-shadow', 'rgb(0, 0, 0) 1px 1px 6px, inset 0 1px 0 0 rgba(255, 255, 255, 0.15)', 'important');
                    }
                });

                // Lueur diffuse sur le badge de score
                const scoreBox = clonedElement.querySelector('.showcase-area-score');
                if (scoreBox) {
                    if (!hasNoRarity) {
                        const gradeColor = scoreBox.style.getPropertyValue('--grade-color') || scoreBox.style.borderColor || '#ffd700';
                        if (hasNoShadow) {
                            scoreBox.style.setProperty('box-shadow', `0 0 16px -2px color-mix(in srgb, ${gradeColor} 35%, transparent), inset 0 1px 0 0 rgba(255, 255, 255, 0.2)`, 'important');
                        } else if (isGlowShadow) {
                            scoreBox.style.setProperty('box-shadow', `0 0 14px 0 color-mix(in srgb, ${charHex} 30%, transparent), 0 0 16px -2px color-mix(in srgb, ${gradeColor} 35%, transparent), inset 0 1px 0 0 rgba(255, 255, 255, 0.2)`, 'important');
                        } else {
                            scoreBox.style.setProperty('box-shadow', `rgb(0, 0, 0) 1px 1px 6px, 0 0 16px -2px color-mix(in srgb, ${gradeColor} 35%, transparent), inset 0 1px 0 0 rgba(255, 255, 255, 0.2)`, 'important');
                        }
                    } else {
                        if (hasNoShadow) {
                            scoreBox.style.setProperty('box-shadow', 'inset 0 1px 0 0 rgba(255, 255, 255, 0.15)', 'important');
                        } else if (isGlowShadow) {
                            scoreBox.style.setProperty('box-shadow', `0 0 14px 0 color-mix(in srgb, ${charHex} 30%, transparent), inset 0 1px 0 0 rgba(255, 255, 255, 0.15)`, 'important');
                        } else {
                            scoreBox.style.setProperty('box-shadow', 'rgb(0, 0, 0) 1px 1px 6px, inset 0 1px 0 0 rgba(255, 255, 255, 0.15)', 'important');
                        }
                    }
                }
            } else {
                const modernTint = clonedElement.querySelector('.modern-splash-tint');
                if (modernTint) {
                    modernTint.style.setProperty('opacity', '0', 'important');
                    modernTint.style.setProperty('visibility', 'hidden', 'important');
                }
            }
        }
        });

        const nameEl = document.querySelector('.showcase-area-base-stats h2');
        const charName = nameEl ? nameEl.innerText.trim() : 'Genshin_Build';

        const uidInput = document.getElementById('uidInput');
        const uid = uidInput ? uidInput.value.trim() : '';

        const fileName = uid ? `Build_${charName}_${uid}.png` : `Build_${charName}.png`;

        const link = document.createElement('a');
        link.download = fileName;
        link.href = dataUrl;
        link.click();
    } catch (error) {
        console.error('Erreur export dom-to-image :', error);
        alert(t('error.exportFail'));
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
        if (bgDiv && isModernExport) {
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
        btns.forEach(btn => {
            if (originalContents.has(btn)) {
                btn.innerHTML = originalContents.get(btn);
            }
            btn.style.pointerEvents = '';
        });
    }
}

if (typeof window !== 'undefined') {
    window.exportBuildAsImage = exportBuildAsImage;
}
