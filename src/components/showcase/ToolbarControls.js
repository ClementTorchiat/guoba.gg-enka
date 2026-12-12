// src/components/showcase/ToolbarControls.js
import { t } from '../../scripts/i18n.js';
import { calculateCharacterScore, calculateMaxTheoreticalScore } from '../../scripts/scoring.js';
import { getLabel } from '../../scripts/data.js';
import { getEffectiveTeam, hasTeamAlternatives, hasSlotAlternatives, isSlotCustomized } from '../../scripts/teamCustomization.js';

const ICON_BASE_PATH = "/assets/simulator/icons/";

export function renderToolbarControls(persoObj, charIndex) {
    if (!persoObj) return '';

    if (!persoObj.charConfig || !persoObj.charConfig.builds) {
        return `<span class="main-content-menu-team" style="padding-top: 17px; padding-bottom: 14px; display:inline-block; box-sizing:border-box;">${t('ui.noArchetype')}</span>`;
    }

    const ELEMENT_COLORS = (typeof window !== 'undefined' && window.ELEMENT_COLORS) || {
        pyro: '#f87171', hydro: '#60a5fa', electro: '#c084fc', anemo: '#4ade80',
        cryo: '#93c5fd', geo: '#fcd34d', dendro: '#86efac'
    };

    const currentBuildKey = persoObj.activeBuild ? persoObj.activeBuild.key : Object.keys(persoObj.charConfig.builds)[0];
    const builds = persoObj.charConfig.builds;

    let activeBuildTextHtml = '';

    let buildOptionsHtml = Object.entries(builds).map(([key, build]) => {
        const tempConfig = { ...persoObj.charConfig, ...build };
        const clonedArtefacts = (persoObj.artefacts || []).map(a => ({ ...a }));
        const simulation = calculateCharacterScore({ artefacts: clonedArtefacts }, tempConfig);
        const potential = calculateMaxTheoreticalScore({ artefacts: persoObj.artefacts || [] }, tempConfig);

        let efficiency = 0;
        if (potential && potential.score > 0) {
            efficiency = ((simulation.score / potential.score) * 100).toFixed(1);
        }

        const isCurrent = key === currentBuildKey;
        const effText = efficiency > 0 ? ` - ${efficiency}%` : '';
        const label = `${getLabel(build.name)}${effText}`;

        if (isCurrent) {
            activeBuildTextHtml = label;
        }

        const isActiveClass = isCurrent ? 'active-item' : '';
        return `<div class="data-select-item ${isActiveClass}" onclick="selectCustomBuild(${charIndex}, '${key}')">${label}</div>`;
    }).join('');

    // Team rendering
    let teamHtml = '';
    if (persoObj.activeBuild && persoObj.activeBuild.team) {
        const effectiveTeam = getEffectiveTeam(persoObj);
        const canCustomizeTeam = hasTeamAlternatives(persoObj.activeBuild);
        const charElement = persoObj.combatStats?.dmgBonusKey ? persoObj.combatStats.dmgBonusKey.replace('_dmg_', '') : 'pyro';
        const charBg = ELEMENT_COLORS[charElement] || '#333';
        const charImg = persoObj.image ? persoObj.image.replace('Side_', '') : '';
        const charIcon = `<img src="${charImg}" style="width:40px; height:40px; border-radius:5px; border:1px solid rgba(255,255,255,0.5); box-shadow:0 0 5px rgba(0,0,0,0.5); object-fit:cover; background:${charBg}; cursor:default;" decoding="async">`;

        const resolveTeammateNameFn = (typeof window !== 'undefined' && window.resolveTeammateName) ? window.resolveTeammateName : (n => n);

        const matesItems = effectiveTeam.map((mate, mateIdx) => {
            const ARCHETYPE_ROLES = new Set(["Hexerei", "Lunar", "Stellar"]);

            const getIconUrl = (name, elem, role) => {
                if (name) return `https://enka.network/ui/UI_AvatarIcon_${name}.png`;
                if (elem) return `${ICON_BASE_PATH}icon_${elem}.webp`;
                if (ARCHETYPE_ROLES.has(role)) return `${ICON_BASE_PATH}icon_role_${role.toLowerCase()}.svg`;
                return `${ICON_BASE_PATH}icon_empty_slot.svg`;
            };

            const isDual = Array.isArray(mate.element) || Array.isArray(mate.name);
            const names = Array.isArray(mate.name) ? mate.name : (mate.name ? [mate.name] : [null]);
            const elems = Array.isArray(mate.element) ? mate.element : [mate.element];

            let bgStyle = '';
            if (isDual && elems.length >= 2) {
                const c1 = ELEMENT_COLORS[elems[0]] || '#333';
                const c2 = ELEMENT_COLORS[elems[1]] || '#333';
                bgStyle = `background: linear-gradient(135deg, ${c1} 50%, ${c2} 50%);`;
            } else {
                bgStyle = `background: ${ELEMENT_COLORS[elems[0]] || '#333'};`;
            }

            let innerHtml = '';
            const isArchetype = (ARCHETYPE_ROLES.has(mate.role) && !names[0]) || (!names[0] && !elems[0]);
            if (!isDual) {
                const url = getIconUrl(names[0], elems[0], mate.role);
                const fallback = elems[0] ? `${ICON_BASE_PATH}icon_${elems[0]}.webp` : `${ICON_BASE_PATH}icon_unknown.webp`;
                const imgStyle = (isArchetype
                    ? "width:100%; height:100%; object-fit:contain;"
                    : "width:100%; height:100%; object-fit:cover;") + " pointer-events:none;";

                innerHtml = `
                    <img src="${url}" 
                         style="${imgStyle}"
                         onerror="this.src='${fallback}'" 
                         decoding="async">
                `;
            } else {
                const url1 = getIconUrl(names[0], elems[0], mate.role);
                const fb1 = elems[0] ? `${ICON_BASE_PATH}icon_${elems[0]}.webp` : `${ICON_BASE_PATH}icon_unknown.webp`;
                const url2 = getIconUrl(names[1] || names[0], elems[1] || elems[0], mate.role);
                const fb2 = (elems[1] || elems[0]) ? `${ICON_BASE_PATH}icon_${elems[1] || elems[0]}.webp` : `${ICON_BASE_PATH}icon_unknown.webp`;

                innerHtml = `
                    <div style="position:absolute; inset:0; clip-path: polygon(0 0, 100% 0, 0 100%); z-index:2; pointer-events:none;">
                        <img src="${url1}" onerror="this.src='${fb1}'" style="width:100%; height:100%; object-fit:cover;" decoding="async">
                    </div>
                    <div style="position:absolute; inset:0; clip-path: polygon(100% 0, 100% 100%, 0 100%); z-index:1; pointer-events:none;">
                        <img src="${url2}" onerror="this.src='${fb2}'" style="width:100%; height:100%; object-fit:cover;" decoding="async">
                    </div>
                    <div style="position:absolute; inset:0; background:linear-gradient(to bottom right, transparent 49.5%, var(--text-primary) 49.5%, var(--text-primary) 50.5%, transparent 50.5%); z-index:3; pointer-events:none;"></div>
                `;
            }

            const resolveIconFromKey = (key) => {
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
            };

            const getLocalizedName = (key) => {
                if (!key || !(typeof window !== 'undefined' && window.HASH_TO_KEY)) return '';
                const hash = Object.keys(window.HASH_TO_KEY).find(h => window.HASH_TO_KEY[h] === key);
                return (hash && typeof window !== 'undefined' && window.getText) ? window.getText(hash) : key;
            };

            const weaponIcon = mate.weapon
                ? (window.ITEM_ICON_MAP?.[mate.weapon] || resolveIconFromKey(mate.weapon))
                : null;
            const artifactIcon = mate.artifact
                ? (window.ITEM_ICON_MAP?.[mate.artifact] || resolveIconFromKey(mate.artifact))
                : null;

            const weaponName = mate.weapon ? getLocalizedName(mate.weapon).replace(/"/g, '&quot;') : '';
            const artifactName = mate.artifact ? getLocalizedName(mate.artifact).replace(/"/g, '&quot;') : '';

            const weaponBadge = weaponIcon
                ? `<img src="${weaponIcon}" style="position:absolute; bottom:0; left:0; width:16px; height:16px; border-radius:4px; z-index:10; background: var(--bg-panel); pointer-events:none;" onerror="this.style.display='none'" decoding="async">`
                : '';

            const artifactBadge = artifactIcon
                ? `<img src="${artifactIcon}" style="position:absolute; bottom:0; right:0; width:16px; height:16px; border-radius:4px; z-index:10; background: var(--bg-panel); pointer-events:none;" onerror="this.style.display='none'" decoding="async">`
                : '';

            const consBadge = (mate.cons && mate.cons > 0)
                ? `<span style="position:absolute; top:1px; right:2px; font-size:9px; font-weight:normal; color:var(--text-always-white); text-shadow:0 0 3px #000; z-index:10; pointer-events:none;">C${mate.cons}</span>`
                : '';

            const formatElemLabel = (el) => {
                if (!el) return '';
                const key = String(el).toLowerCase();
                const translated = typeof t === 'function' ? t(`ui.char.spider.stat.${key}`) : '';
                return (translated && translated !== `ui.char.spider.stat.${key}`)
                    ? translated
                    : key.charAt(0).toUpperCase() + key.slice(1);
            };
            const elemName = formatElemLabel(elems[0]);
            const secondaryElemName = !names[0] && elems[1] ? formatElemLabel(elems[1]) : null;
            const resolvedName = names[0] ? resolveTeammateNameFn(names[0]) : (elemName ? `${mate.role} ${elemName}` : mate.role);
            const secondaryResolvedName = names[1] ? resolveTeammateNameFn(names[1]) : secondaryElemName;

            const slotCanCustomize = canCustomizeTeam && hasSlotAlternatives(persoObj.activeBuild, mateIdx);
            const slotCustomized = slotCanCustomize && isSlotCustomized(persoObj, mateIdx);
            const matePayload = {
                names: names,
                resolvedName: resolvedName,
                secondaryResolvedName: secondaryResolvedName,
                role: mate.role,
                elements: elems,
                cons: mate.cons || null,
                avatarUrl: getIconUrl(names[0], elems[0], mate.role),
                secondaryAvatarUrl: isDual ? getIconUrl(names[1] || names[0], elems[1] || elems[0], mate.role) : null,
                isDual: isDual,
                isArchetype: isArchetype,
                weaponKey: mate.weapon || null,
                weaponName: weaponName,
                weaponIcon: weaponIcon,
                artifactKey: mate.artifact || null,
                artifactName: artifactName,
                artifactIcon: artifactIcon,
                color: ELEMENT_COLORS[elems[0]] || '#333',
                bgStyle: bgStyle,
                canCustomize: slotCanCustomize,
                isCustomized: slotCustomized
            };
            const jsonPayload = encodeURIComponent(JSON.stringify(matePayload));

            const swapAttrs = slotCanCustomize
                ? `onclick="openTeamCustomizer(${charIndex}, ${mateIdx})" role="button" tabindex="0" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openTeamCustomizer(${charIndex}, ${mateIdx});}" aria-label="${(t('ui.teamCustom.swapAria', resolvedName) || `Remplacer ${resolvedName}`).replace(/"/g, '&quot;')}"`
                : '';
            const swapClasses = slotCanCustomize
                ? ` is-swappable${slotCustomized ? ' is-customized' : ''}`
                : '';
            const swapIconSvg = `<svg class="tcm-swap-icon" width="17" height="17" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M13.1 2.7a.85.85 0 0 1 1.45-.6l3.35 3.35a.92.92 0 0 1 0 1.3l-3.35 3.35a.85.85 0 0 1-1.45-.6V7.3H3.6a1.2 1.2 0 1 1 0-2.4h9.5V2.7Z"/><path d="M6.9 17.3a.85.85 0 0 1-1.45.6L2.1 14.55a.92.92 0 0 1 0-1.3L5.45 9.9a.85.85 0 0 1 1.45.6v2.2h9.5a1.2 1.2 0 1 1 0 2.4H6.9v2.2Z"/></svg>`;
            const swapOverlayHtml = slotCanCustomize
                ? `<span class="tm-swap-overlay" aria-hidden="true">${swapIconSvg}</span>${slotCustomized ? '<span class="tm-custom-dot" aria-hidden="true"></span>' : ''}`
                : '';

            return {
                slot: mate.slot,
                html: `
                <div class="team-mate-slot${swapClasses}"
                     data-teammate="${jsonPayload}"
                     onmouseenter="showTeammateTooltip(this)"
                     onmouseleave="hideTeammateTooltip()"
                     ${swapAttrs}
                     style="position:relative; width:40px; height:40px; border-radius:5px; ${bgStyle} overflow:hidden;">
                    ${innerHtml}
                    ${weaponBadge}
                    ${artifactBadge}
                    ${consBadge}
                    ${swapOverlayHtml}
                </div>
            `
            };
        });

        const mainItem = {
            slot: persoObj.activeBuild.slot,
            html: charIcon
        };

        const totalSlots = 4;
        const slots = new Array(totalSlots).fill(null);
        const unplaced = [];

        const resolvedMainSlot = (mainItem.slot !== undefined && mainItem.slot !== null)
            ? parseInt(mainItem.slot, 10)
            : null;

        const hasAnySlot = (resolvedMainSlot !== null && !isNaN(resolvedMainSlot)) ||
            matesItems.some(t => t && t.slot !== undefined && t.slot !== null);

        let orderedItems = [];
        if (!hasAnySlot) {
            orderedItems = [mainItem, ...matesItems];
        } else {
            if (resolvedMainSlot && resolvedMainSlot >= 1 && resolvedMainSlot <= totalSlots) {
                slots[resolvedMainSlot - 1] = mainItem;
            } else {
                unplaced.push(mainItem);
            }

            matesItems.forEach(m => {
                const s = (m.slot !== undefined && m.slot !== null) ? parseInt(m.slot, 10) : null;
                if (s && s >= 1 && s <= totalSlots && !slots[s - 1]) {
                    slots[s - 1] = m;
                } else {
                    unplaced.push(m);
                }
            });

            let unplacedIdx = 0;
            for (let i = 0; i < totalSlots; i++) {
                if (!slots[i] && unplacedIdx < unplaced.length) {
                    slots[i] = unplaced[unplacedIdx++];
                }
            }
            orderedItems = slots.filter(Boolean);
        }

        const teamSlotsHtml = orderedItems.map(item => item.html).join('');
        teamHtml = `<div class="main-content-menu-team-icons" style="display:flex; color: var(--text-primary); border: none; border-radius: 8px; padding: 5px; flex-direction: row; align-items:center; gap: 5px; background: var(--bg-panel);">${teamSlotsHtml}</div>`;
    }

    const lbId = builds[currentBuildKey].leaderboard_id || currentBuildKey;

    let allErReqs = new Set();
    Object.entries(builds).forEach(([key, b]) => {
        const buildLbId = b.leaderboard_id || key;
        if (buildLbId === lbId && b.er_req) {
            allErReqs.add(b.er_req);
        }
    });

    const sortedErReqs = Array.from(allErReqs).sort((a, b) => b - a);
    const lowestEr = sortedErReqs.length > 0 ? sortedErReqs[sortedErReqs.length - 1] : null;

    let otherErs = [];
    if (lowestEr) {
        for (let i = 1; i <= 3; i++) {
            const nextEr = lowestEr - 10 * i;
            if (nextEr >= 100) otherErs.push(nextEr);
        }
    }
    if (!sortedErReqs.includes(100) && !otherErs.includes(100)) {
        otherErs.push(100);
    }
    otherErs.sort((a, b) => b - a);

    const allBuckets = [...sortedErReqs, ...otherErs].sort((a, b) => b - a);

    let rowEr = 100;
    if (persoObj.stats && persoObj.stats.enerRech) {
        rowEr = Math.round(persoObj.stats.enerRech * 100);
    } else if (persoObj.combatStats && persoObj.combatStats.er) {
        rowEr = Math.round(persoObj.combatStats.er);
    }

    let maxBucket = 100;
    for (const b of allBuckets) {
        if (rowEr >= b) {
            maxBucket = b;
            break;
        }
    }

    let activeERTextHtml = `≥${maxBucket}% ER`;

    return `
        <div class="data-select-container main-content-menu-team" style="padding:0; border:none; background:transparent;">
            <button class="custom-dropdown-btn hover-bg-hover" onclick="toggleBuildMenu(event)" style="width: 100%; display: flex; justify-content: space-between; align-items: center; border: none; background: var(--bg-panel); color: var(--text-primary); padding: 8px 12px; border-radius: 8px; cursor: pointer; font-family: inherit; font-size: 14px; font-weight: normal; height: 100%; box-sizing: border-box;">
                <span id="active-build-text" style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis; text-align: left;">${activeBuildTextHtml}</span>
                <img src="/assets/simulator/icons/icon_arrow_down_white.svg" alt="" class="sort-arrow" style="font-size: 12px; opacity: 0.6; margin-left: 8px; flex-shrink: 0; transition: transform 0.2s ease;">
            </button>
            <div id="build-custom-menu" class="data-select-menu">
                ${buildOptionsHtml}
            </div>
        </div>

        ${teamHtml}

        <div class="data-select-container main-content-menu-er" style="padding:0; border:none; background:transparent;">
            <div style="width: 100%; display: flex; justify-content: center; align-items: center; border: none; background: var(--bg-panel); color: var(--text-primary); padding: 8px 12px; border-radius: 8px; font-family: inherit; font-size: 14px; font-weight: normal; height: 100%; box-sizing: border-box; min-width: 105px;">
                <span id="active-er-text" style="white-space: nowrap;">${activeERTextHtml}</span>
            </div>
        </div>
    `;
}
