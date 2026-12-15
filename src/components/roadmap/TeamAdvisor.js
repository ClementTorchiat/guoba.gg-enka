// src/components/roadmap/TeamAdvisor.js
import { t } from '../../scripts/i18n.js';
import { calculateCharacterScore, calculateMaxTheoreticalScore } from '../../scripts/scoring.js';
import DPS_LIST from '../../data/dps_list.json';
import CONFIG_NAME_ALIASES_EN_TO_FR from '../../data/config_name_aliases_en_to_fr.json';
import TEAMMATE_NAME_ALIASES from '../../data/teammate_name_aliases.json';
import { ALL_GAME_CHARACTERS, ENKA_ICON_MAP } from './allCharactersSetData.js';
import {
    getEffectiveTeam,
    hasTeamAlternatives,
    hasSlotAlternatives,
    getSlotTeamPool
} from '../../scripts/teamCustomization.js';

const resolveTeammate = (name, element = null) => {
    if (!name) return name;
    if (typeof window !== 'undefined' && typeof window.resolveTeammateName === 'function') {
        const res = window.resolveTeammateName(name, element);
        if (res && res !== name) return res;
    }
    if (name === "PlayerBoy" || name === "PlayerGirl" || name === "Traveler" || name === "Voyageur") {
        const elemStr = Array.isArray(element) ? element[0] : element;
        if (typeof elemStr === 'string' && elemStr) {
            const capElem = elemStr.charAt(0).toUpperCase() + elemStr.slice(1).toLowerCase();
            name = `Traveler ${capElem}`;
        }
    }
    const lang = (typeof window !== 'undefined' && window.GUOBA_LANG) || (typeof localStorage !== 'undefined' ? localStorage.getItem('guoba_lang') : null) || 'fr';
    const alias = (typeof window !== 'undefined' && window.TEAMMATE_NAME_ALIASES?.[name]) || TEAMMATE_NAME_ALIASES[name];
    if (alias) return alias[lang] ?? alias.en ?? alias.fr ?? name;
    if (lang === 'fr') {
        return CONFIG_NAME_ALIASES_EN_TO_FR[name] ?? name;
    }
    return name;
};

const getInternalName = (nom) => {
    if (!nom) return nom;
    const clean = nom.trim();
    const resolved = resolveTeammate(clean);
    const mappedNom = CONFIG_NAME_ALIASES_EN_TO_FR[resolved] || CONFIG_NAME_ALIASES_EN_TO_FR[clean] || resolved;
    const cleanUnder = mappedNom.replace(/_/g, ' ');
    const charData = ALL_GAME_CHARACTERS.find(c =>
        c.nom === mappedNom ||
        c.id === mappedNom ||
        c.nom === clean ||
        c.id === clean ||
        c.nom === cleanUnder ||
        c.id === clean.replace(/ /g, '_')
    );
    return charData ? charData.id : mappedNom;
};

const findOwnedCharacter = (name, elem, characters) => {
    if (!name || !characters || characters.length === 0) return null;
    const resolved = resolveTeammate(name, elem);
    const internal = getInternalName(resolved) || getInternalName(name);
    return characters.find(c =>
        c.nom === resolved ||
        c.nom === name ||
        c.nom?.toLowerCase() === resolved?.toLowerCase() ||
        c.nom?.toLowerCase() === name?.toLowerCase() ||
        (internal && getInternalName(c.nom) === internal)
    ) || null;
};

const ELEMENT_COLORS = (typeof window !== 'undefined' && window.ELEMENT_COLORS) || {
    pyro: '#f87171', hydro: '#60a5fa', electro: '#c084fc', anemo: '#4ade80',
    cryo: '#93c5fd', geo: '#fcd34d', dendro: '#86efac'
};

export function renderTeamAdvisor(characters, focusCharNom = null) {
    if (!characters || characters.length === 0) return '';

    const dpsCharacters = characters.filter(c => {
        const internal = getInternalName(c.nom);
        return DPS_LIST.includes(internal);
    });

    if (dpsCharacters.length === 0) return '';

    const resolveTeammateNameFn = resolveTeammate;

    // 1. Évaluer tous les builds de tous les DPS disponibles
    const allCandidates = [];

    dpsCharacters.forEach(c => {
        if (!c.charConfig || !c.charConfig.builds) return;
        const dpsInternal = getInternalName(c.nom);

        Object.entries(c.charConfig.builds).forEach(([buildName, buildConfig]) => {
            if (!buildConfig.team || buildConfig.team.length === 0) return;

            const tempConfig = { ...c.charConfig, ...buildConfig };
            const clonedArtefacts = (c.artefacts || []).map(a => ({ ...a }));
            const simulation = calculateCharacterScore({ artefacts: clonedArtefacts }, tempConfig);
            const potential = calculateMaxTheoreticalScore({ artefacts: c.artefacts || [] }, tempConfig);

            let efficiency = 0;
            if (potential && potential.score > 0) {
                efficiency = parseFloat(((simulation.score / potential.score) * 100).toFixed(1));
            }
            const score = efficiency;

            const resolveBuildName = (bConfig, fallbackKey) => {
                if (!bConfig || !bConfig.name) return fallbackKey;
                const lang = typeof window !== 'undefined' && window.GUOBA_LANG ? window.GUOBA_LANG : 'fr';
                return bConfig.name[lang] || bConfig.name.en || bConfig.name.fr || fallbackKey;
            };
            const translatedBuildName = resolveBuildName(buildConfig, buildName);

            const buildWithKey = buildConfig.key ? buildConfig : { ...buildConfig, key: buildName };

            allCandidates.push({
                dps: c,
                dpsInternal,
                buildName,
                buildConfig: buildWithKey,
                translatedBuildName,
                score
            });
        });
    });

    const noDuplicates = typeof window !== 'undefined' && window.roadmapNoDuplicateTeams;
    const onlyOwned = typeof window !== 'undefined' && window.roadmapOnlyOwnedTeams;

    // 2. Fonction de résolution d'une équipe contre une liste de personnages déjà bloqués
    const tryResolveTeam = (candidate, blockedInternals = new Set()) => {
        const { dps, dpsInternal, buildConfig, translatedBuildName, score } = candidate;

        // Le DPS est-il déjà utilisé ?
        const isDpsTraveler = dpsInternal.startsWith('Traveler_');
        if (blockedInternals.has(dpsInternal) || (isDpsTraveler && blockedInternals.has('__TRAVELER__'))) {
            return null;
        }

        const currentTeamInternals = new Set([dpsInternal]);
        if (isDpsTraveler) {
            currentTeamInternals.add('__TRAVELER__');
        }

        const effectiveTeam = getEffectiveTeam(dps, buildConfig);
        const rawSlots = (effectiveTeam || [])
            .map((slot, teamIdx) => ({ slot, teamIdx }))
            .filter(({ slot }) => {
                if (!slot || !slot.name) return false;
                if (Array.isArray(slot.name)) {
                    return slot.name.some(n => typeof n === 'string' && n.trim().length > 0);
                }
                return typeof slot.name === 'string' && slot.name.trim().length > 0;
            });

        const collectAvailableFromMate = (mate) => {
            if (!mate || !mate.name) return [];
            const names = Array.isArray(mate.name)
                ? mate.name.filter(n => typeof n === 'string' && n.trim().length > 0)
                : [mate.name];
            const elems = mate.element ? (Array.isArray(mate.element) ? mate.element : [mate.element]) : [];
            const available = [];

            for (let i = 0; i < names.length; i++) {
                const n = names[i];
                const e = elems[i] || elems[0];
                const resolved = resolveTeammate(n, e);
                const internal = getInternalName(resolved) || getInternalName(n);
                const isTraveler = internal.startsWith('Traveler_');

                const isBlocked = blockedInternals.has(internal) ||
                    currentTeamInternals.has(internal) ||
                    (isTraveler && (blockedInternals.has('__TRAVELER__') || currentTeamInternals.has('__TRAVELER__')));

                if (!isBlocked) {
                    const ownedChar = findOwnedCharacter(n, e, characters);
                    // Si onlyOwned est activé, seuls les personnages possédés (vitrine ou archive) sont éligibles
                    if (onlyOwned && !ownedChar) {
                        continue;
                    }
                    available.push({
                        name: n,
                        element: e,
                        role: mate.role || '',
                        internal,
                        isTraveler,
                        ownedChar,
                        inShowcase: !!ownedChar,
                        index: i
                    });
                }
            }
            return available;
        };

        // Passe 1 : résoudre en priorité les alliés directs (personnalisés ou par défaut)
        // afin d'éviter qu'un slot manquant ne vole un allié déjà prévu sur un slot suivant.
        const resolvedSlots = new Array(rawSlots.length).fill(null);
        const unresolvedIndices = [];

        for (let idx = 0; idx < rawSlots.length; idx++) {
            const { slot } = rawSlots[idx];
            const availableCandidates = collectAvailableFromMate(slot);

            if (availableCandidates.length === 0) {
                unresolvedIndices.push(idx);
                continue;
            }

            // Privilégier un personnage possédé dans la vitrine, sinon le premier choix de la liste
            const chosen = { ...(availableCandidates.find(cand => cand.inShowcase) || availableCandidates[0]), slot: slot.slot };
            resolvedSlots[idx] = chosen;
            currentTeamInternals.add(chosen.internal);
            if (chosen.isTraveler) {
                currentTeamInternals.add('__TRAVELER__');
            }
        }

        // Passe 2 : compléter les slots manquants/bloqués via les alternatives propres à chaque slot
        // (backtracking léger sur max 3 slots pour résoudre les persos polyvalents partagés entre 2 slots)
        if (unresolvedIndices.length > 0) {
            if (!hasTeamAlternatives(buildConfig)) {
                return null;
            }

            const candidatesBySlot = new Map();

            for (const idx of unresolvedIndices) {
                const { teamIdx } = rawSlots[idx];
                if (!hasSlotAlternatives(buildConfig, teamIdx)) {
                    return null;
                }

                const slotPool = getSlotTeamPool(buildConfig, teamIdx);
                const fallbackCandidates = [];
                const seenInternals = new Set();

                slotPool.forEach((mate, poolIdx) => {
                    const avail = collectAvailableFromMate(mate);
                    for (const cand of avail) {
                        if (seenInternals.has(cand.internal)) continue;
                        seenInternals.add(cand.internal);
                        fallbackCandidates.push({
                            ...cand,
                            poolIdx
                        });
                    }
                });

                if (fallbackCandidates.length === 0) {
                    return null; // Aucun équipier alternatif disponible pour ce slot
                }

                // Priorité : possédé -> ordre de priorité déclaré dans les alternatives du slot
                fallbackCandidates.sort((a, b) =>
                    ((a.inShowcase ? 0 : 1) - (b.inShowcase ? 0 : 1)) ||
                    (a.poolIdx - b.poolIdx)
                );

                candidatesBySlot.set(idx, fallbackCandidates);
            }

            const backtrack = (depth) => {
                if (depth === unresolvedIndices.length) return true;
                const idx = unresolvedIndices[depth];
                const { slot } = rawSlots[idx];
                const cands = candidatesBySlot.get(idx) || [];

                for (const cand of cands) {
                    const isUsed = currentTeamInternals.has(cand.internal) ||
                        (cand.isTraveler && currentTeamInternals.has('__TRAVELER__'));
                    if (isUsed) continue;

                    resolvedSlots[idx] = { ...cand, slot: slot.slot, isAlternative: true };
                    currentTeamInternals.add(cand.internal);
                    if (cand.isTraveler) currentTeamInternals.add('__TRAVELER__');

                    if (backtrack(depth + 1)) return true;

                    resolvedSlots[idx] = null;
                    currentTeamInternals.delete(cand.internal);
                    if (cand.isTraveler) currentTeamInternals.delete('__TRAVELER__');
                }
                return false;
            };

            if (!backtrack(0)) {
                return null;
            }
        }

        const showcaseCount = 1 + resolvedSlots.filter(s => s.inShowcase).length;

        // Simule -10% d'efficacité (uniquement dans ce module) pour chaque allié hors des 3 par défaut de `build.team`
        const defaultTeamInternals = new Set();
        (buildConfig.team || []).forEach(slot => {
            if (!slot || !slot.name) return;
            const names = Array.isArray(slot.name) ? slot.name : [slot.name];
            const elems = slot.element ? (Array.isArray(slot.element) ? slot.element : [slot.element]) : [];
            names.forEach((n, i) => {
                if (typeof n !== 'string' || !n.trim()) return;
                const e = elems[i] || elems[0];
                const resolved = resolveTeammate(n, e);
                const internal = getInternalName(resolved) || getInternalName(n);
                if (internal) defaultTeamInternals.add(internal);
            });
        });

        const nonDefaultCount = resolvedSlots.filter(s => s && !defaultTeamInternals.has(s.internal)).length;
        const altPenalty = nonDefaultCount * 10;
        const adjustedScore = parseFloat(Math.max(0, score - altPenalty).toFixed(1));

        let containsFocus = false;
        if (focusCharNom) {
            const focusInternal = getInternalName(focusCharNom);
            containsFocus = currentTeamInternals.has(focusInternal) ||
                (focusInternal.startsWith('Traveler_') && currentTeamInternals.has('__TRAVELER__'));
        }

        return {
            dps,
            dpsInternal,
            score: adjustedScore,
            rawScore: score,
            altPenalty,
            nonDefaultCount,
            showcaseCount,
            containsFocus,
            allInternalNames: Array.from(currentTeamInternals),
            build: {
                name: translatedBuildName,
                config: buildConfig,
                score: adjustedScore,
                rawScore: score,
                altPenalty,
                nonDefaultCount,
                showcaseCount,
                containsFocus,
                resolvedSlots
            }
        };
    };

    const compareResolvedTeams = (a, b) => (b.score - a.score) || (b.rawScore - a.rawScore);

    const MAX_RECOMMENDED_TEAMS = 9;
    let topTeams = [];

    if (!noDuplicates) {
        // MODE NORMAL (doublons autorisés) :
        // Résoudre tous les builds candidats, trier par efficacité ajustée puis ne retenir que le meilleur build par DPS
        const resolvedAll = allCandidates
            .map(cand => tryResolveTeam(cand, new Set()))
            .filter(Boolean)
            .sort(compareResolvedTeams);

        const dpsBestTeams = [];
        const seenDps = new Set();

        resolvedAll.forEach(resolved => {
            if (seenDps.has(resolved.dpsInternal)) return;
            dpsBestTeams.push(resolved);
            seenDps.add(resolved.dpsInternal);
        });

        // Si focusCharNom, priorité à l'équipe le contenant
        if (focusCharNom) {
            const focusIndex = dpsBestTeams.findIndex(t => t.containsFocus);
            if (focusIndex > -1) {
                const focusTeam = dpsBestTeams.splice(focusIndex, 1)[0];
                dpsBestTeams.unshift(focusTeam);
            }
        }

        topTeams = dpsBestTeams.slice(0, MAX_RECOMMENDED_TEAMS);
    } else {
        // MODE SANS DOUBLONS ("Éviter les doublons") :
        const blockedInternalNames = new Set();
        const usedDpsInternals = new Set();

        // 1. Si focusCharNom présent, on sélectionne en priorité absolue sa meilleure équipe ajustée
        if (focusCharNom) {
            const focusResolved = allCandidates
                .map(cand => tryResolveTeam(cand, new Set()))
                .filter(resolved => resolved && resolved.containsFocus)
                .sort(compareResolvedTeams);

            if (focusResolved.length > 0) {
                const bestFocus = focusResolved[0];
                topTeams.push(bestFocus);
                usedDpsInternals.add(bestFocus.dpsInternal);
                bestFocus.allInternalNames.forEach(id => blockedInternalNames.add(id));
            }
        }

        // 2. Sélection gloutonne : à chaque étape, on choisit l'équipe libre avec la meilleure efficacité ajustée
        while (topTeams.length < MAX_RECOMMENDED_TEAMS) {
            let bestNext = null;
            for (const cand of allCandidates) {
                if (usedDpsInternals.has(cand.dpsInternal)) continue; // 1 team max par DPS
                const resolved = tryResolveTeam(cand, blockedInternalNames);
                if (!resolved) continue;
                if (!bestNext || compareResolvedTeams(resolved, bestNext) < 0) {
                    bestNext = resolved;
                }
            }
            if (!bestNext) break;

            topTeams.push(bestNext);
            usedDpsInternals.add(bestNext.dpsInternal);
            bestNext.allInternalNames.forEach(id => blockedInternalNames.add(id));
        }
    }

    const renderSlot = (resolvedSlot) => {
        if (!resolvedSlot || !resolvedSlot.name) return '';
        const displayedName = resolvedSlot.name;
        const displayedElem = resolvedSlot.element;
        const inShowcase = resolvedSlot.inShowcase;
        const showcaseChar = resolvedSlot.ownedChar;

        const opacity = inShowcase ? '1' : '0.6';
        const filter = inShowcase ? 'none' : 'grayscale(70%)';

        let cleanIconKey = displayedName.replace(/_/g, ' ');
        let enkaKey = ENKA_ICON_MAP[displayedName] || ENKA_ICON_MAP[cleanIconKey] || displayedName;
        let iconPath = `https://enka.network/ui/UI_AvatarIcon_${enkaKey}.png`;
        if (showcaseChar && showcaseChar.image) {
            iconPath = showcaseChar.image.replace('Side_', '');
        }

        const bgStyle = displayedElem && ELEMENT_COLORS[displayedElem] ? `background: ${ELEMENT_COLORS[displayedElem]}` : 'background: #333';
        const resolvedDisplayName = resolveTeammate(displayedName, displayedElem);

        const clickableAttrs = (inShowcase && showcaseChar?.nom)
            ? `data-action="open-character-showcase" data-char-nom="${showcaseChar.nom.replace(/"/g, '&quot;')}" role="button" tabindex="0"`
            : '';

        return `
            <div ${clickableAttrs} style="display:flex; flex-direction:column; align-items:center; gap:4px; opacity: ${opacity}; filter: ${filter}; width:58px; min-width:0; max-width:58px; ${inShowcase && showcaseChar?.nom ? 'cursor:pointer;' : ''}" title="${(inShowcase && showcaseChar?.nom ? t('roadmap.rankings.cardTooltip', showcaseChar.nom) : resolvedDisplayName).replace(/"/g, '&quot;')}">
                <img src="${iconPath}" alt="${displayedName}" style="width:58px; height:58px; border-radius:6px; ${bgStyle}; border: 2px solid var(--border-color); object-fit:cover; pointer-events:none;" onerror="this.src='/assets/simulator/icons/icon_unknown.webp'" decoding="async">
                <span style="font-size:11px; color:var(--text-grey); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; width:100%; text-align:center; display:block; pointer-events:none;">${resolvedDisplayName}</span>
            </div>
        `;
    };

    const headerHtml = `
        <div style="display:flex; justify-content:space-between; align-items:flex-end; flex-wrap:wrap; gap:8px;">
            <div style="display:flex; flex-direction:column; gap:4px;">
                <h3 style="font-size:24px; font-weight:normal; color:var(--text-primary); margin:0;">
                    ${t('roadmap.teams.title')}
                </h3>
                <p style="font-size:13px; color:var(--text-grey); margin:0;">
                    ${t('roadmap.teams.desc')}
                </p>
            </div>
            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                <button data-action="toggle-roadmap-owned-teams" type="button" class="roadmap-filter-btn ${onlyOwned ? 'active' : ''}">
                    ${onlyOwned ? `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><polyline points="20 6 9 17 4 12"></polyline></svg>` : ''}
                    <span>${t('roadmap.teams.onlyOwned')}</span>
                </button>
                <button data-action="toggle-roadmap-duplicate-teams" type="button" class="roadmap-filter-btn ${noDuplicates ? 'active' : ''}">
                    ${noDuplicates ? `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><polyline points="20 6 9 17 4 12"></polyline></svg>` : ''}
                    <span>${t('roadmap.teams.noDuplicates')}</span>
                </button>
            </div>
        </div>
    `;

    if (topTeams.length === 0) {
        if (onlyOwned) {
            return `
                <div class="roadmap-card" style="display:flex; flex-direction:column; gap:16px;">
                    ${headerHtml}
                    <div style="padding:28px 20px; background:var(--bg-panel); border-radius:10px; border: 1px dashed var(--border-color); display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; gap:8px;">
                        <span style="font-size:14px; font-weight:500; color:var(--text-primary);">
                            ${t('roadmap.teams.emptyOwnedTitle')}
                        </span>
                        <p style="font-size:12px; color:var(--text-grey); max-width:540px; margin:0; line-height:1.5;">
                            ${t('roadmap.teams.emptyOwnedDesc')}
                        </p>
                    </div>
                </div>
            `;
        }
        return '';
    }

    return `
        <div class="roadmap-card" style="display:flex; flex-direction:column; gap:16px;">
            ${headerHtml}
            <div class="roadmap-teams-grid" style="display:grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap:12px;">
                ${topTeams.map((teamData, index) => {
        const dps = teamData.dps;
        const build = teamData.build;
        const resolvedSlots = build.resolvedSlots || [];

        const dpsElem = dps.combatStats?.dmgBonusKey ? dps.combatStats.dmgBonusKey.replace('_dmg_', '') : 'pyro';
        const dpsBg = ELEMENT_COLORS[dpsElem] || '#333';
        const dpsIconPath = dps.image ? dps.image.replace('Side_', '') : `https://enka.network/ui/UI_AvatarIcon_${dps.nom}.png`;

        const isFocusTeam = focusCharNom && build.containsFocus && index === 0;
        const cardBg = isFocusTeam ? 'var(--focus-bg)' : 'var(--bg-panel)';
        const cardBorder = isFocusTeam ? '1px solid var(--focus-border)' : '1px solid rgba(255,255,255,0)';

        return `
                        <div class="ob-grid-card${isFocusTeam ? ' roadmap-focus-active' : ''}" style="padding:16px; display:flex; flex-direction:column; gap:16px; background:${cardBg}; border-radius:10px; border: ${cardBorder}; position:relative;">
                            <div style="display:flex; justify-content:space-between; align-items:flex-start;">
                                <div style="display:flex; align-items:center; gap:8px;">
                                    <span style="font-size:14px; font-weight:normal; color:var(--text-primary);">
                                        #${index + 1} - ${dps.nom}
                                    </span>
                                    <span style="font-size:11px; padding:2px 6px; background:var(--shadow-subtle); border-radius:4px; color:var(--text-grey);">
                                        ${build.name}
                                    </span>
                                </div>
                                <div style="display:flex; align-items:center; gap:4px;">
                                    ${build.altPenalty > 0 ? (() => {
                                        const penaltyTip = t('roadmap.teams.altPenaltyTooltip', build.rawScore, build.altPenalty, build.nonDefaultCount).replace(/"/g, '&quot;');
                                        return `<span data-tooltip="${penaltyTip}" onmouseenter="if(window.showGlobalTooltip)window.showGlobalTooltip(this,this.getAttribute('data-tooltip'),'rgba(255,255,255,0.4)')" onmouseleave="if(window.hideGlobalTooltip)window.hideGlobalTooltip()" onfocus="if(window.showGlobalTooltip)window.showGlobalTooltip(this,this.getAttribute('data-tooltip'),'rgba(255,255,255,0.4)')" onblur="if(window.hideGlobalTooltip)window.hideGlobalTooltip()" tabindex="0" style="font-size:12px; font-weight:normal; color:var(--accent-gold); cursor:pointer; text-decoration:underline dotted rgba(244, 211, 148, 0.55); text-underline-offset:3px;">${build.score}%</span>`;
                                    })() : `<span style="font-size:12px; font-weight:normal; color:var(--accent-gold);">${build.score}%</span>`}
                                </div>
                            </div>
                            
                            <div style="display:flex; align-items:flex-start; gap:12px; justify-content:center;">
                                <div data-action="open-character-showcase"
                                     data-char-nom="${dps.nom.replace(/"/g, '&quot;')}"
                                     role="button"
                                     tabindex="0"
                                     title="${t('roadmap.rankings.cardTooltip', dps.nom).replace(/"/g, '&quot;')}"
                                     style="display:flex; flex-direction:column; align-items:center; gap:4px; width:58px; min-width:0; max-width:58px; cursor:pointer;">
                                    <img src="${dpsIconPath}" alt="${dps.nom}" style="width:58px; height:58px; border-radius:6px; background:${dpsBg}; border: 1px solid rgba(255, 255, 255, 0.5); object-fit:cover; pointer-events:none;" onerror="this.src='/assets/simulator/icons/icon_unknown.webp'" decoding="async">
                                    <span style="font-size:11px; color:var(--text-primary); white-space:nowrap; font-weight:normal; overflow:hidden; text-overflow:ellipsis; width:100%; text-align:center; display:block; pointer-events:none;">${resolveTeammateNameFn(dps.nom)}</span>
                                </div>
                                ${[...resolvedSlots].sort((a, b) => (a.slot || 99) - (b.slot || 99)).map(slot => renderSlot(slot)).join('')}
                            </div>
                        </div>
                    `;
    }).join('')}
            </div>
        </div>
    `;
}
