// src/components/advice/CrossCheckAdvice.js
import { t } from '../../scripts/i18n.js';
import { getLocalizedSetName } from '../roadmap/DomainPlanner.js';
import {
    evaluateArtifactSwap,
    analyzeCritImpact,
    analyzeERImpact
} from '../roadmap/GlobalSwapAdvisor.js';

function escapeAttr(str) {
    return String(str || '')
        .replace(/\\/g, '\\\\')
        .replace(/'/g, "\\'")
        .replace(/"/g, '&quot;');
}

function formatImpactBadge(impact, ownerName, isOtherChar) {
    if (!impact) return null;
    const suffix = isOtherChar ? ` (${ownerName})` : '';
    const who = ownerName || '';

    switch (impact.kind) {
        case 'crit-overcap':
            return {
                kind: impact.kind,
                tone: 'danger',
                label: `${t('analysis.s3.swap.badgeOvercap')}${suffix}`,
                tooltip: t('analysis.s3.swap.tooltipOvercap', who, impact.oldCR.toFixed(1), impact.newCR.toFixed(1))
            };
        case 'crit-ratio-worse':
            return {
                kind: impact.kind,
                tone: 'warning',
                label: `${t('analysis.s3.swap.badgeCritWorse')}${suffix}`,
                tooltip: t('analysis.s3.swap.tooltipCritChange', who, impact.oldCR.toFixed(1), impact.oldCD.toFixed(1), impact.newCR.toFixed(1), impact.newCD.toFixed(1))
            };
        case 'crit-overcap-reduced':
            return {
                kind: impact.kind,
                tone: 'success',
                label: `${t('analysis.s3.swap.badgeOvercapReduced')}${suffix}`,
                tooltip: t('analysis.s3.swap.tooltipOvercapReduced', who, impact.oldCR.toFixed(1), impact.newCR.toFixed(1))
            };
        case 'crit-ratio-better':
            return {
                kind: impact.kind,
                tone: 'success',
                label: `${t('analysis.s3.swap.badgeCritBetter')}${suffix}`,
                tooltip: t('analysis.s3.swap.tooltipCritChange', who, impact.oldCR.toFixed(1), impact.oldCD.toFixed(1), impact.newCR.toFixed(1), impact.newCD.toFixed(1))
            };
        case 'er-low':
            return {
                kind: impact.kind,
                tone: 'danger',
                label: `${t('analysis.s3.swap.badgeERLow')}${suffix}`,
                tooltip: t('analysis.s3.swap.tooltipERChange', who, Math.round(impact.oldER), Math.round(impact.newER), Math.round(impact.targetER))
            };
        case 'er-better':
            return {
                kind: impact.kind,
                tone: 'success',
                label: `${t('analysis.s3.swap.badgeERBetter')}${suffix}`,
                tooltip: t('analysis.s3.swap.tooltipERChange', who, Math.round(impact.oldER), Math.round(impact.newER), Math.round(impact.targetER))
            };
        default:
            return null;
    }
}

export function getAllCrossCheckAdvice(charIndex, characters = null) {
    const globalPersoData = Array.isArray(characters)
        ? characters
        : ((typeof window !== 'undefined' && window.globalPersoData) || []);
    const SLOT_ORDER = ["EQUIP_BRACER", "EQUIP_NECKLACE", "EQUIP_SHOES", "EQUIP_RING", "EQUIP_DRESS"];
    const currChar = globalPersoData[charIndex];
    if (!currChar || !currChar.artefacts) return SLOT_ORDER.map(() => null);

    return SLOT_ORDER.map(slotType => {
        let bestSwap = null;

        globalPersoData.forEach((otherChar, otherIndex) => {
            if (otherIndex === charIndex) return;
            if (!otherChar || !otherChar.artefacts || otherChar.artefacts.length === 0) return;

            const res = evaluateArtifactSwap(currChar, otherChar, slotType);
            if (!res) return;

            // Sur la fiche d'un personnage, on ne propose que les échanges qui améliorent ce personnage
            if (res.deltaA <= 0) return;

            const isBetter = !bestSwap
                || res.netGain > bestSwap.netGain
                || (res.netGain === bestSwap.netGain && res.deltaA > bestSwap.deltaCurr);

            if (!isBetter) return;

            const currArt = res.artA;
            const scoredNewArt = res.scoredArtBForA;

            const currSubMap = {};
            (currArt.subStats || []).forEach(s => {
                currSubMap[s.key] = s.value;
            });
            const newSubMap = {};
            (scoredNewArt.subStats || []).forEach(s => {
                newSubMap[s.key] = s.value;
            });
            const allKeys = new Set([...Object.keys(currSubMap), ...Object.keys(newSubMap)]);
            const deltas = [];
            allKeys.forEach(key => {
                const oldVal = currSubMap[key] || 0;
                const newVal = newSubMap[key] || 0;
                const delta = newVal - oldVal;
                if (Math.abs(delta) < 0.01) return;
                const label = t('stat.' + key);
                const isPercent = key.endsWith("_");
                const formatted = isPercent
                    ? `${delta > 0 ? "+" : ""}${delta.toFixed(1)}% ${label}`
                    : `${delta > 0 ? "+" : ""}${Math.round(delta)} ${label}`;
                deltas.push({ delta, formatted });
            });
            deltas.sort((a, b) => b.delta - a.delta);

            const badges = [
                formatImpactBadge(analyzeCritImpact(currChar, currChar.buffedStats, res.newBuffedA, res.configA), currChar.nom, false),
                formatImpactBadge(analyzeERImpact(currChar, currChar.buffedStats, res.newBuffedA), currChar.nom, false),
                formatImpactBadge(analyzeCritImpact(otherChar, otherChar.buffedStats, res.newBuffedB, res.configB), otherChar.nom, true),
                formatImpactBadge(analyzeERImpact(otherChar, otherChar.buffedStats, res.newBuffedB), otherChar.nom, true)
            ].filter(Boolean);

            const setCurrName = currArt.setName || getLocalizedSetName(currArt.setKey, globalPersoData) || '';
            const setNewName = res.artB.setName || getLocalizedSetName(res.artB.setKey, globalPersoData) || '';
            const setLabel = (setCurrName === setNewName)
                ? setCurrName
                : (setCurrName && setNewName ? `${setCurrName} / ${setNewName}` : (setCurrName || setNewName || ''));

            bestSwap = {
                slotType,
                slotName: t('artifact.' + slotType),
                setLabel,
                currArt,
                newArt: scoredNewArt,
                diff: res.deltaA,
                deltaCurr: res.deltaA,
                deltaOther: res.deltaB,
                netGain: res.netGain,
                deltas,
                badges,
                currCharName: currChar.nom,
                currCharIcon: currChar.image ? currChar.image.replace(/_Side_/g, '_').replace(/Side_/g, '') : '',
                otherCharName: otherChar.nom,
                otherCharIcon: otherChar.image ? otherChar.image.replace(/_Side_/g, '_').replace(/Side_/g, '') : '',
                otherCharIndex: otherIndex,
                currEvalOld: currChar.evaluation || { score: 0, grade: { color: '#888' } },
                currEvalNew: res.evalA_new,
                otherEvalOld: otherChar.evaluation || { score: 0, grade: { color: '#888' } },
                otherEvalNew: res.evalB_new
            };
        });

        return bestSwap;
    });
}

function getBadgeStyle(tone) {
    if (tone === 'danger') {
        return {
            color: 'var(--status-danger)',
            bg: 'color-mix(in srgb, var(--status-danger) 15%, transparent)'
        };
    }
    if (tone === 'warning') {
        return {
            color: 'var(--status-warning)',
            bg: 'color-mix(in srgb, var(--status-warning) 15%, transparent)'
        };
    }
    return {
        color: 'var(--status-success)',
        bg: 'var(--status-success-bg)'
    };
}

export function renderCrossCheckAdvice(charIndex, characters = null) {
    const crossChecks = getAllCrossCheckAdvice(charIndex, characters);
    const hasAnySwap = crossChecks.some(s => s !== null);
    if (!hasAnySwap) return '';

    const SLOT_NAMES = [
        t('artifact.EQUIP_BRACER'),
        t('artifact.EQUIP_NECKLACE'),
        t('artifact.EQUIP_SHOES'),
        t('artifact.EQUIP_RING'),
        t('artifact.EQUIP_DRESS')
    ];

    const cards = crossChecks.map((swap, idx) => {
        if (!swap) {
            return `
                <div class="advice-crosscheck-card" style="flex: 1; min-width: 200px; background:var(--bg-panel); border-radius:8px; padding:11px; display:flex; flex-direction:column; gap:9px; border-top:2px solid #3a3b42; box-sizing:border-box; opacity:0.4; align-items:center; justify-content:center; min-height:160px;">
                    <div style="font-size:22px; color:#444;">✗</div>
                    <p style="font-size:11px; color:#888; text-align:center; line-height:1.5; margin:0;">${t('analysis.s3.noSwapOn', SLOT_NAMES[idx])}</p>
                </div>`;
        }

        const deltasHtml = swap.deltas.map(d => `
            <div style="display:flex; align-items:center; gap:5px; font-size:11px; color:${d.delta > 0 ? 'var(--status-success)' : 'var(--status-danger)'};">
                <div style="width:6px; height:6px; border-radius:50%; flex-shrink:0; background:${d.delta > 0 ? 'var(--status-success)' : 'var(--status-danger)'};"></div>
                ${d.formatted}
            </div>`).join('');

        const hasDangerBadge = swap.badges.some(b => b.tone === 'danger');
        const hasWarningBadge = swap.badges.some(b => b.tone === 'warning');
        const hasSuccessBadge = swap.badges.some(b => b.tone === 'success');
        const borderTopColor = hasDangerBadge
            ? 'var(--status-danger)'
            : (hasWarningBadge
                ? 'var(--status-warning)'
                : ((hasSuccessBadge || swap.deltaOther >= 0) ? 'var(--status-success)' : 'var(--status-info)'));

        const badgesHtml = swap.badges.length > 0 ? `
            <div style="display:flex; flex-wrap:wrap; gap:4px;">
                ${swap.badges.map(b => {
            const st = getBadgeStyle(b.tone);
            const tip = escapeAttr(b.tooltip);
            return `
                        <span style="font-size:10px; line-height:1.2; padding:2px 6px; border-radius:4px; color:${st.color}; background:${st.bg}; border:none; cursor:pointer; white-space:nowrap; max-width:100%; overflow:hidden; text-overflow:ellipsis;"
                              aria-label="${b.tooltip.replace(/"/g, '&quot;')}"
                              onmouseenter="if(typeof showGlobalTooltip==='function') showGlobalTooltip(this, '${tip}', '${st.color}')"
                              onmouseleave="if(typeof hideGlobalTooltip==='function') hideGlobalTooltip()">
                            ${b.label}
                        </span>`;
        }).join('')}
            </div>` : '';

        const fmtDelta = (val) => `${val >= 0 ? '+' : ''}${val} pts`;
        const openOtherJs = `if(typeof window.renderShowcase==='function') window.renderShowcase(${swap.otherCharIndex});`;
        const openOtherTooltip = t('roadmap.rankings.cardTooltip', swap.otherCharName).replace(/"/g, '&quot;');

        return `
            <div class="advice-crosscheck-card" style="flex: 1; min-width: 210px; background:var(--bg-panel); border-radius:8px; padding:11px; display:flex; flex-direction:column; justify-content:space-between; gap:9px; border-top:2px solid ${borderTopColor}; box-sizing:border-box;">
                <div style="display:flex; flex-direction:column; gap:9px;">
                    <!-- En-tête : Emplacement / Set + Gain net -->
                    <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:6px; min-width:0;">
                        <div style="min-width:0; display:flex; flex-direction:column;">
                            <span style="font-size:12px; color:var(--text-primary); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${swap.slotName}</span>
                            ${swap.setLabel ? `<span style="font-size:10px; color:var(--text-grey); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${swap.setLabel.replace(/"/g, '&quot;')}">${swap.setLabel}</span>` : ''}
                        </div>
                        <span style="font-size:9px; color:var(--status-success); background:var(--status-success-bg); padding:2px 6px; border-radius:4px; white-space:nowrap; flex-shrink:0;">
                            +${swap.netGain} pts net
                        </span>
                    </div>

                    <!-- Visuel d'échange -->
                    <div style="display:flex; align-items:center; justify-content:space-between; gap:6px; padding:2px 4px;">
                        <div style="position:relative; flex-shrink:0;">
                            <img src="${swap.currArt.icon || ''}" alt="${swap.slotName}" style="width:48px; height:48px; border-radius:8px; background-color:var(--shadow-subtle); object-fit:contain;">
                            <img src="${swap.currCharIcon}" alt="${swap.currCharName}" style="position:absolute; bottom:-4px; right:-4px; width:26px; height:26px; border-radius:50%; border:1.5px solid var(--bg-panel); object-fit:cover; background:var(--bg-panel);" onerror="this.src='/assets/simulator/icons/icon_unknown.webp'">
                        </div>
                        <svg style="width:16px; height:16px; color:var(--text-grey); opacity:0.85; flex-shrink:0;" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                        </svg>
                        <div style="position:relative; flex-shrink:0; cursor:pointer;"
                             role="button"
                             tabindex="0"
                             title="${openOtherTooltip}"
                             onclick="${openOtherJs}">
                            <img src="${swap.newArt.icon || ''}" alt="${swap.slotName}" style="width:48px; height:48px; border-radius:8px; background-color:var(--shadow-subtle); object-fit:contain;">
                            <img src="${swap.otherCharIcon}" alt="${swap.otherCharName}" style="position:absolute; bottom:-4px; right:-4px; width:26px; height:26px; border-radius:50%; border:1.5px solid var(--bg-panel); object-fit:cover; background:var(--bg-panel);" onerror="this.src='/assets/simulator/icons/icon_unknown.webp'">
                        </div>
                    </div>

                    <div style="width:100%; height:1px; background:var(--divider-subtle);"></div>

                    <!-- Deltas de sous-stats -->
                    <div style="display:flex; flex-direction:column; gap:4px;">${deltasHtml}</div>

                    ${badgesHtml}
                </div>

                <!-- Pied de carte : Impact score sur les deux personnages -->
                <div style="display:flex; flex-direction:column; gap:5px; padding-top:8px; border-top:1px solid var(--divider-subtle);">
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; font-size:11px;">
                        <span style="color:var(--text-primary); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; min-width:0;">${swap.currCharName}</span>
                        <span style="white-space:nowrap; flex-shrink:0; display:inline-flex; align-items:center; gap:4px;">
                            <span style="color:var(--text-grey); font-size:10px;">${swap.currEvalOld.score} → ${swap.currEvalNew.score}</span>
                            <span style="color:var(--status-success);">${fmtDelta(swap.deltaCurr)}</span>
                        </span>
                    </div>
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; font-size:11px; cursor:pointer;"
                         role="button"
                         tabindex="0"
                         title="${openOtherTooltip}"
                         onclick="${openOtherJs}">
                        <span style="color:var(--text-grey); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; min-width:0;">${swap.otherCharName}</span>
                        <span style="white-space:nowrap; flex-shrink:0; display:inline-flex; align-items:center; gap:4px;">
                            <span style="color:var(--text-grey); font-size:10px;">${swap.otherEvalOld.score} → ${swap.otherEvalNew.score}</span>
                            <span style="color:${swap.deltaOther >= 0 ? 'var(--status-success)' : 'var(--status-danger)'};">${fmtDelta(swap.deltaOther)}</span>
                        </span>
                    </div>
                </div>
            </div>`;
    });

    return `
        <div style="grid-column:1/-1; display:flex; flex-direction:column; gap:12px; margin-top: 24px; margin-bottom: 20px;">
            <p style="font-size:12px; color:var(--text-grey); text-transform:uppercase; letter-spacing:0.05em; margin:0;">${t('analysis.s3.p3.title')}</p>
            <p style="font-size: 14px; color:#ccc; line-height: 1.5; margin:0;">${t('analysis.s3.swap.desc')}</p>
        </div>
        <div class="advice-crosscheck-row" style="grid-column:1/-1; width:100%; box-sizing:border-box; display:flex; flex-wrap:nowrap; gap:15px; overflow-x:auto;">
            ${cards.join('')}
        </div>
    `;
}
