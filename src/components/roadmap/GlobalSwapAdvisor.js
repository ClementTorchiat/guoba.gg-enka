// src/components/roadmap/GlobalSwapAdvisor.js
import { t } from '../../scripts/i18n.js';
import { calculateCharacterScore } from '../../scripts/scoring.js';
import { getLocalizedSetName } from './DomainPlanner.js';
import { computeMarginalRollGains } from '../advice/CritAdvice.js';
import { getERAdvice } from '../advice/ERAdvice.js';

function getArtifactStatValue(art, statKey) {
    if (!art) return 0;
    let total = 0;
    if (art.mainStat && art.mainStat.key === statKey) {
        total += Number(art.mainStat.value) || 0;
    }
    if (Array.isArray(art.subStats)) {
        for (const sub of art.subStats) {
            if (sub && sub.key === statKey) {
                total += Number(sub.value) || 0;
            }
        }
    }
    return total;
}

function buildSwappedBuffedStats(char, oldArt, newArt) {
    if (!char?.buffedStats) return null;
    const deltaCR = getArtifactStatValue(newArt, 'critRate_') - getArtifactStatValue(oldArt, 'critRate_');
    const deltaCD = getArtifactStatValue(newArt, 'critDMG_') - getArtifactStatValue(oldArt, 'critDMG_');
    const deltaER = getArtifactStatValue(newArt, 'enerRech_') - getArtifactStatValue(oldArt, 'enerRech_');
    return {
        ...char.buffedStats,
        cr: Math.max(0, (Number(char.buffedStats.cr) || 0) + deltaCR),
        cd: Math.max(0, (Number(char.buffedStats.cd) || 0) + deltaCD),
        er: Math.max(0, (Number(char.buffedStats.er) || 100) + deltaER)
    };
}

export function getCritRatioSeverity(cr, marginal) {
    const rCR = Math.round(cr * 10) / 10;
    if (rCR > 100) return 3;
    if (rCR < 60 && marginal.crGainPct > marginal.cdGainPct * 1.2) return 2;
    if (marginal.crGainPct > marginal.cdGainPct * 1.15) return rCR < 65 ? 2 : 1;
    if (marginal.cdGainPct > marginal.crGainPct * 1.15) return rCR < 80 ? 1 : 0;
    return 0;
}

function getCritImbalanceRatio(marginal) {
    const hi = Math.max(marginal.crGainPct, marginal.cdGainPct);
    const lo = Math.min(marginal.crGainPct, marginal.cdGainPct);
    return lo > 0 ? hi / lo : Infinity;
}

export function analyzeCritImpact(char, oldStats, newStats, config) {
    if (!oldStats || !newStats) return null;
    const oldMarginal = computeMarginalRollGains(oldStats, config, char.baseStats || null);
    if (!oldMarginal.usesCrit) return null;

    const oldCR = Math.max(0, Number(oldStats.cr ?? 5));
    const oldCD = Math.max(0, Number(oldStats.cd ?? 50));
    const newCR = Math.max(0, Number(newStats.cr ?? 5));
    const newCD = Math.max(0, Number(newStats.cd ?? 50));

    if (Math.abs(newCR - oldCR) < 0.05 && Math.abs(newCD - oldCD) < 0.05) return null;

    const oldRoundedCR = Math.round(oldCR * 10) / 10;
    const newRoundedCR = Math.round(newCR * 10) / 10;

    // 1. Création ou aggravation d'un overcap TC (> 100%)
    if (newRoundedCR > 100 && newCR > oldCR + 0.05) {
        return { kind: 'crit-overcap', tone: 'danger', oldCR, newCR, oldCD, newCD };
    }

    const newMarginal = computeMarginalRollGains(newStats, config, char.baseStats || null);
    const oldSev = getCritRatioSeverity(oldCR, oldMarginal);
    const newSev = getCritRatioSeverity(newCR, newMarginal);

    // 2. Dégradation du ratio TC/DC
    if (newSev > oldSev) {
        return { kind: 'crit-ratio-worse', tone: 'warning', oldCR, newCR, oldCD, newCD };
    }
    if (newSev > 0 && newSev < 3 && newSev === oldSev) {
        const oldImbalance = getCritImbalanceRatio(oldMarginal);
        const newImbalance = getCritImbalanceRatio(newMarginal);
        if (newImbalance > oldImbalance + 0.03) {
            return { kind: 'crit-ratio-worse', tone: 'warning', oldCR, newCR, oldCD, newCD };
        }
    }

    // 3. Réduction d'un overcap TC existant
    if (oldRoundedCR > 100 && newCR < oldCR - 0.05) {
        return { kind: 'crit-overcap-reduced', tone: 'success', oldCR, newCR, oldCD, newCD };
    }

    // 4. Amélioration franche d'un ratio TC/DC déséquilibré
    if (newSev < oldSev) {
        return { kind: 'crit-ratio-better', tone: 'success', oldCR, newCR, oldCD, newCD };
    }

    return null;
}

export function respectsCritConstraint(char, oldStats, newStats, config) {
    const impact = analyzeCritImpact(char, oldStats, newStats, config);
    return !impact || (impact.kind !== 'crit-overcap' && impact.kind !== 'crit-ratio-worse');
}

export function analyzeERImpact(char, oldStats, newStats) {
    if (!oldStats || !newStats) return null;
    const targetER = (char.activeBuild && char.activeBuild.er_req) ? Number(char.activeBuild.er_req) : 100;
    if (!targetER || targetER <= 100) return null;

    const oldER = Number(oldStats.er) || 100;
    const newER = Number(newStats.er) || 100;

    if (Math.abs(newER - oldER) < 0.05) return null;

    // Réutilise exactement la tolérance de -10% définie dans ERAdvice.js
    const oldAdvice = getERAdvice(oldER, targetER);
    const newAdvice = getERAdvice(newER, targetER);

    if (newER < oldER - 0.05 && newAdvice && newAdvice.type === 'warning') {
        return { kind: 'er-low', tone: 'danger', oldER, newER, targetER };
    }

    if (newER > oldER + 0.5 && oldAdvice && oldAdvice.type === 'warning') {
        return { kind: 'er-better', tone: 'success', oldER, newER, targetER };
    }

    return null;
}

export function respectsERConstraint(char, oldStats, newStats) {
    const impact = analyzeERImpact(char, oldStats, newStats);
    return !impact || impact.kind !== 'er-low';
}

export function evaluateArtifactSwap(charA, charB, slotType) {
    if (!charA?.artefacts || !charB?.artefacts) return null;

    const artIndexA = charA.artefacts.findIndex(a => a.type === slotType);
    const artIndexB = charB.artefacts.findIndex(a => a.type === slotType);
    if (artIndexA === -1 || artIndexB === -1) return null;

    const artA = charA.artefacts[artIndexA];
    const artB = charB.artefacts[artIndexB];

    if (!artA?.mainStat || !artB?.mainStat || artA.mainStat.key !== artB.mainStat.key) return null;

    if (artA.setKey && artB.setKey !== artA.setKey) {
        const countA = (charA.setsCounter && charA.setsCounter[artA.setKey]) || 0;
        if (countA === 4 || countA === 2) return null;
    }

    if (artB.setKey && artA.setKey !== artB.setKey) {
        const countB = (charB.setsCounter && charB.setsCounter[artB.setKey]) || 0;
        if (countB === 4 || countB === 2) return null;
    }

    const configA = { ...(charA.charConfig || {}), ...(charA.activeBuild || {}) };
    const configB = { ...(charB.charConfig || {}), ...(charB.activeBuild || {}) };
    const scoreA_orig = charA.evaluation?.score || 0;
    const scoreB_orig = charB.evaluation?.score || 0;

    // Échange A prend B, B prend A (avec mise à jour des stats CR/CD/ER simulées)
    const fakeArtsA = charA.artefacts.map(a => ({ ...a }));
    fakeArtsA[artIndexA] = JSON.parse(JSON.stringify(artB));
    const newBuffedA = buildSwappedBuffedStats(charA, artA, artB);
    const fakePersoA = newBuffedA
        ? { ...charA, artefacts: fakeArtsA, buffedStats: newBuffedA }
        : { ...charA, artefacts: fakeArtsA };
    const evalA_new = calculateCharacterScore(fakePersoA, configA);

    const fakeArtsB = charB.artefacts.map(b => ({ ...b }));
    fakeArtsB[artIndexB] = JSON.parse(JSON.stringify(artA));
    const newBuffedB = buildSwappedBuffedStats(charB, artB, artA);
    const fakePersoB = newBuffedB
        ? { ...charB, artefacts: fakeArtsB, buffedStats: newBuffedB }
        : { ...charB, artefacts: fakeArtsB };
    const evalB_new = calculateCharacterScore(fakePersoB, configB);

    const deltaA = Math.round((evalA_new.score - scoreA_orig) * 10) / 10;
    const deltaB = Math.round((evalB_new.score - scoreB_orig) * 10) / 10;
    const netGain = Math.round((deltaA + deltaB) * 10) / 10;

    // On ne garde que les swaps qui créent un gain net réel sans détruire l'un des deux personnages
    if (!(netGain >= 2.0 && (deltaA > 0 || deltaB > 0) && deltaA >= -5 && deltaB >= -5)) {
        return null;
    }

    return {
        artA,
        artB,
        scoredArtBForA: fakeArtsA[artIndexA],
        scoredArtAForB: fakeArtsB[artIndexB],
        configA,
        configB,
        scoreA_orig,
        scoreB_orig,
        evalA_new,
        evalB_new,
        deltaA,
        deltaB,
        netGain,
        newBuffedA,
        newBuffedB
    };
}

export function getActiveSwapFilters() {
    if (typeof window === 'undefined') {
        return { noLoss: false, respectCrit: false, respectER: false };
    }
    return {
        noLoss: !!window.roadmapSwapsNoLoss,
        respectCrit: !!window.roadmapSwapsRespectCrit,
        respectER: !!window.roadmapSwapsRespectER
    };
}

export function findGlobalProfitableSwaps(characters, focusCharNom = null, filters = null) {
    if (!characters || characters.length < 2) return [];

    const activeFilters = filters || { noLoss: false, respectCrit: false, respectER: false };
    const noLoss = !!activeFilters.noLoss;
    const respectCrit = !!activeFilters.respectCrit;
    const respectER = !!activeFilters.respectER;

    const SLOT_ORDER = ["EQUIP_BRACER", "EQUIP_NECKLACE", "EQUIP_SHOES", "EQUIP_RING", "EQUIP_DRESS"];
    const swapOpportunities = [];

    for (let i = 0; i < characters.length; i++) {
        const charA = characters[i];
        if (!charA.artefacts || charA.artefacts.length === 0) continue;

        for (let j = i + 1; j < characters.length; j++) {
            const charB = characters[j];
            if (!charB.artefacts || charB.artefacts.length === 0) continue;

            SLOT_ORDER.forEach(slotType => {
                const res = evaluateArtifactSwap(charA, charB, slotType);
                if (!res) return;

                const {
                    artA, artB, configA, configB,
                    scoreA_orig, scoreB_orig, evalA_new, evalB_new,
                    deltaA, deltaB, netGain, newBuffedA, newBuffedB
                } = res;

                if (noLoss && (deltaA < 0 || deltaB < 0)) return;
                if (respectCrit && (
                    !respectsCritConstraint(charA, charA.buffedStats, newBuffedA, configA) ||
                    !respectsCritConstraint(charB, charB.buffedStats, newBuffedB, configB)
                )) return;
                if (respectER && (
                    !respectsERConstraint(charA, charA.buffedStats, newBuffedA) ||
                    !respectsERConstraint(charB, charB.buffedStats, newBuffedB)
                )) return;

                const isFocusInvolved = focusCharNom && (charA.nom === focusCharNom || charB.nom === focusCharNom);
                const isFocusGain = focusCharNom && ((charA.nom === focusCharNom && deltaA > 0) || (charB.nom === focusCharNom && deltaB > 0));

                const setA_name = artA.setName || getLocalizedSetName(artA.setKey, characters) || '';
                const setB_name = artB.setName || getLocalizedSetName(artB.setKey, characters) || '';
                swapOpportunities.push({
                    charA: { nom: charA.nom, image: charA.image ? charA.image.replace(/_Side_/g, '_').replace(/Side_/g, '') : '', delta: deltaA, oldScore: scoreA_orig, newScore: evalA_new.score, isFocus: focusCharNom && charA.nom === focusCharNom },
                    charB: { nom: charB.nom, image: charB.image ? charB.image.replace(/_Side_/g, '_').replace(/Side_/g, '') : '', delta: deltaB, oldScore: scoreB_orig, newScore: evalB_new.score, isFocus: focusCharNom && charB.nom === focusCharNom },
                    slotType,
                    slotName: t('artifact.' + slotType),
                    artA: { name: setA_name, setName: setA_name, icon: artA.icon, mainStat: artA.mainStat, score: artA.score },
                    artB: { name: setB_name, setName: setB_name, icon: artB.icon, mainStat: artB.mainStat, score: artB.score },
                    netGain,
                    isFocusInvolved,
                    isFocusGain
                });
            });
        }
    }

    // Tri : priorité aux swaps bénéficiant au perso focus, puis au gain net
    swapOpportunities.sort((a, b) => {
        const bonusA = (a.isFocusGain ? 100 : (a.isFocusInvolved ? 50 : 0));
        const bonusB = (b.isFocusGain ? 100 : (b.isFocusInvolved ? 50 : 0));
        return (bonusB + b.netGain) - (bonusA + a.netGain);
    });

    return swapOpportunities;
}

const CHECK_ICON_SVG = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;"><polyline points="20 6 9 17 4 12"></polyline></svg>`;

export function renderGlobalSwapAdvisorInner(characters, focusCharNom = null, filters = null) {
    const activeFilters = filters || getActiveSwapFilters();
    const hasActiveFilters = activeFilters.noLoss || activeFilters.respectCrit || activeFilters.respectER;

    const swaps = findGlobalProfitableSwaps(characters, focusCharNom, activeFilters);
    const unfilteredCount = (swaps.length === 0 && hasActiveFilters)
        ? findGlobalProfitableSwaps(characters, focusCharNom, { noLoss: false, respectCrit: false, respectER: false }).length
        : 0;

    const isExpanded = typeof window !== 'undefined' ? !!window.roadmapSwapsExpanded : false;
    const shouldShowToggle = swaps.length > 6;
    const visibleSwaps = (!isExpanded && shouldShowToggle) ? swaps.slice(0, 6) : swaps;

    return `
            <div style="display:flex; justify-content:space-between; align-items:flex-end; flex-wrap:wrap; gap:8px;">
                <div>
                    <div style="display:flex; align-items:center; gap:8px;">
                        <h3 style="font-size:24px; font-weight:normal; color:var(--text-primary); margin:0;">${t('roadmap.swaps.title')}</h3>
                    </div>
                    <p style="font-size:12px; color:var(--text-grey); margin:4px 0 0 0;">${t('roadmap.swaps.desc')}</p>
                </div>
                <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                    <button data-action="toggle-swaps-no-loss"
                            type="button"
                            class="roadmap-filter-btn ${activeFilters.noLoss ? 'active' : ''}"
                            title="${t('roadmap.swaps.filterNoLossTooltip').replace(/"/g, '&quot;')}">
                        ${activeFilters.noLoss ? CHECK_ICON_SVG : ''}
                        <span>${t('roadmap.swaps.filterNoLoss')}</span>
                    </button>
                    <button data-action="toggle-swaps-respect-crit"
                            type="button"
                            class="roadmap-filter-btn ${activeFilters.respectCrit ? 'active' : ''}"
                            title="${t('roadmap.swaps.filterRespectCritTooltip').replace(/"/g, '&quot;')}">
                        ${activeFilters.respectCrit ? CHECK_ICON_SVG : ''}
                        <span>${t('roadmap.swaps.filterRespectCrit')}</span>
                    </button>
                    <button data-action="toggle-swaps-respect-er"
                            type="button"
                            class="roadmap-filter-btn ${activeFilters.respectER ? 'active' : ''}"
                            title="${t('roadmap.swaps.filterRespectERTooltip').replace(/"/g, '&quot;')}">
                        ${activeFilters.respectER ? CHECK_ICON_SVG : ''}
                        <span>${t('roadmap.swaps.filterRespectER')}</span>
                    </button>
                </div>
            </div>

            ${swaps.length === 0 ? (unfilteredCount > 0 ? `
                <div style="padding:20px; background:var(--bg-panel); border:1px dashed var(--border-color); border-radius:8px; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; gap:6px;">
                    <span style="font-size:13px; color:var(--text-primary);">${t('roadmap.swaps.noFilteredSwaps')}</span>
                    <span style="font-size:11px; color:var(--text-grey);">${t('roadmap.swaps.hiddenByFilters', unfilteredCount)}</span>
                </div>
            ` : `
                <div style="padding:16px; background:var(--status-success-bg); border:1px dashed color-mix(in srgb, var(--status-success) 30%, transparent); border-radius:8px; color:var(--status-success); font-size:13px; text-align:center;">
                    ${t('roadmap.swaps.noSwaps')}
                </div>
            `) : `
                <div class="roadmap-swaps-grid">
                    ${visibleSwaps.map(swap => {
        const setA = swap.artA.setName;
        const setB = swap.artB.setName;
        const setLabel = (setA === setB)
            ? setA
            : (setA && setB ? `${setA} / ${setB}` : (setA || setB || ''));

        return `
                            <div style="background:var(--bg-panel); border-radius:8px; padding:6px; display:flex; flex-direction:column; justify-content:space-between; gap:6px; box-sizing:border-box; min-width:0; height:100%;">
                                <!-- En-tête : Pièce (slot + set) & Gain Net -->
                                <div style="display:flex; justify-content:space-between; align-items:center; min-height:30px; gap:8px;">
                                    <div style="display:flex; align-items:center; gap:8px; min-width:0; flex:1;">
                                        ${swap.artA.icon || swap.artB.icon ? `
                                            <img src="${swap.artA.icon || swap.artB.icon}" alt="${swap.slotName}" style="width:28px; height:28px; border-radius:4px; object-fit:contain; background:var(--shadow-subtle); flex-shrink:0;">
                                        ` : ''}
                                        <div style="min-width:0; display:flex; flex-direction:column;">
                                            <span style="font-size:13px; font-weight:normal; color:var(--text-primary); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                                                ${swap.slotName}
                                            </span>
                                            <span style="font-size:10px; font-weight:normal; color:var(--text-grey); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${setLabel}">
                                                ${setLabel}
                                            </span>
                                        </div>
                                    </div>
                                    <div style="display:flex; align-items:center; gap:6px; flex-shrink:0;">
                                        ${swap.isFocusGain ? `
                                            <span style="font-size:9px; font-weight:normal; padding:1px 6px; border-radius:4px; background:var(--focus-bg-pill); color:var(--focus-text); border:none; white-space:nowrap;">
                                                ${t('roadmap.swaps.focusGain', focusCharNom)}
                                            </span>
                                        ` : ''}
                                        <span style="font-size:9px; font-weight:normal; color:var(--status-success); background:var(--status-success-bg); padding:1px 6px; border-radius:4px; border:none; white-space:nowrap;">
                                            +${swap.netGain} pts net
                                        </span>
                                    </div>
                                </div>

                                <!-- Sous-carte : Personnages & Évolution de score -->
                                <div class="roadmap-swap-compare" style="background:var(--shadow-subtle); border-radius:6px; padding:8px 12px; display:grid; grid-template-columns:minmax(0, 1fr) auto minmax(0, 1fr); align-items:center; gap:8px; min-width:0;">
                                    <!-- Perso A + ligne -->
                                    <div style="display:flex; align-items:center; gap:10px; min-width:0;">
                                        <div data-action="open-character-showcase"
                                             data-char-nom="${swap.charA.nom.replace(/"/g, '&quot;')}"
                                             role="button"
                                             tabindex="0"
                                             title="${t('roadmap.rankings.cardTooltip', swap.charA.nom).replace(/"/g, '&quot;')}"
                                             style="display:flex; align-items:center; gap:8px; min-width:0; cursor:pointer;">
                                            <img src="${swap.charA.image}" alt="${swap.charA.nom}" style="width:38px; height:38px; border-radius:6px; object-fit:cover; flex-shrink:0; background:var(--bg-panel); pointer-events:none;" onerror="this.src='/assets/simulator/icons/icon_unknown.webp'">
                                            <div style="min-width:0; overflow:hidden; pointer-events:none;">
                                                <div style="font-size:13px; font-weight:normal; color:${swap.charA.isFocus ? 'var(--focus-text)' : 'var(--text-primary)'}; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                                                    ${swap.charA.nom}
                                                </div>
                                                <div style="font-size:11px; font-weight:normal; color:${swap.charA.delta >= 0 ? 'var(--status-success)' : 'var(--status-danger)'}; white-space:nowrap;">
                                                    ${swap.charA.delta >= 0 ? '+' : ''}${swap.charA.delta} pts
                                                </div>
                                            </div>
                                        </div>
                                        <div style="flex:1; min-width:8px; height:1px; background:var(--divider-subtle);"></div>
                                    </div>

                                    <!-- Icône d'échange centrale -->
                                    <div style="width:28px; height:28px; border-radius:50%; background:var(--bg-panel); display:flex; align-items:center; justify-content:center; color:var(--text-grey); flex-shrink:0;">
                                        <svg style="width:15px; height:15px; opacity:0.9;" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                                        </svg>
                                    </div>

                                    <!-- Ligne + Perso B -->
                                    <div style="display:flex; align-items:center; justify-content:flex-end; gap:10px; min-width:0;">
                                        <div style="flex:1; min-width:8px; height:1px; background:var(--divider-subtle);"></div>
                                        <div data-action="open-character-showcase"
                                             data-char-nom="${swap.charB.nom.replace(/"/g, '&quot;')}"
                                             role="button"
                                             tabindex="0"
                                             title="${t('roadmap.rankings.cardTooltip', swap.charB.nom).replace(/"/g, '&quot;')}"
                                             style="display:flex; align-items:center; justify-content:flex-end; gap:8px; min-width:0; text-align:right; cursor:pointer;">
                                            <div style="min-width:0; overflow:hidden; pointer-events:none;">
                                                <div style="font-size:13px; font-weight:normal; color:${swap.charB.isFocus ? 'var(--focus-text)' : 'var(--text-primary)'}; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                                                    ${swap.charB.nom}
                                                </div>
                                                <div style="font-size:11px; font-weight:normal; color:${swap.charB.delta >= 0 ? 'var(--status-success)' : 'var(--status-danger)'}; white-space:nowrap;">
                                                    ${swap.charB.delta >= 0 ? '+' : ''}${swap.charB.delta} pts
                                                </div>
                                            </div>
                                            <img src="${swap.charB.image}" alt="${swap.charB.nom}" style="width:38px; height:38px; border-radius:6px; object-fit:cover; flex-shrink:0; background:var(--bg-panel); pointer-events:none;" onerror="this.src='/assets/simulator/icons/icon_unknown.webp'">
                                        </div>
                                    </div>
                                </div>
                            </div>
                        `;
    }).join('')}
                </div>

                ${shouldShowToggle ? `
                    <div style="display:flex; justify-content:center; margin-top:6px;">
                        <button data-action="toggle-swaps-expand"
                                type="button"
                                class="button-unlink hover-bg-hover"
                                style="display:inline-flex; align-items:center; gap:8px; padding:8px 18px; border-radius:8px; font-size:12px; font-weight:normal; cursor:pointer; background:var(--bg-panel); color:var(--text-primary); transition:all 0.2s ease;">
                            <span>${isExpanded ? t('roadmap.swaps.showLess') : t('roadmap.swaps.showAll', swaps.length)}</span>
                            <svg style="width:14px; height:14px; transition:transform 0.25s ease; transform:${isExpanded ? 'rotate(180deg)' : 'rotate(0deg)'};" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"></path>
                            </svg>
                        </button>
                    </div>
                ` : ''}
            `}
    `;
}

export function renderGlobalSwapAdvisor(characters, focusCharNom = null, filters = null) {
    return `
        <div id="roadmap-global-swap-advisor" class="roadmap-card" style="display:flex; flex-direction:column; gap:16px;">
            ${renderGlobalSwapAdvisorInner(characters, focusCharNom, filters)}
        </div>
    `;
}
