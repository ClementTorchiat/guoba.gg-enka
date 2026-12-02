// src/components/advice/CritAdvice.js
import { t } from '../../scripts/i18n.js';
import { BASE_ROLLS } from '../../scripts/data.js';

function getAverageRoll(statKey) {
    const arr = BASE_ROLLS[statKey];
    if (!arr || arr.length === 0) return 0;
    return arr.reduce((a, b) => a + b, 0) / arr.length;
}

const SCALING_CANDIDATES = [
    { key: 'atk_', baseKey: 'atk', statKey: 'atk' },
    { key: 'hp_', baseKey: 'hp', statKey: 'hp' },
    { key: 'def_', baseKey: 'def', statKey: 'def' }
];

/**
 * Calcule le gain relatif exact d'un roll moyen sur le multiplicateur CRIT (1 + TC * DC)
 * ainsi que sur la stat de scaling dominante (ATQ%, PV% ou DÉF%) à partir des stats actives.
 */
export function computeMarginalRollGains(b, config, baseStats = null) {
    const crWeight = config?.weights?.critRate_ || 0;
    const cdWeight = config?.weights?.critDMG_ || 0;
    if (crWeight < 1 && cdWeight < 1) {
        return { usesCrit: false, crGainPct: 0, cdGainPct: 0, scalingStat: null, hasSplit: false, hasEm: false, hasSplitOrEm: false };
    }

    const cr = Math.max(0, Number(b?.cr ?? 5));
    const cd = Math.max(0, Number(b?.cd ?? 50));
    const effCR = Math.min(100, cr);
    const critMult = 1 + (effCR / 100) * (cd / 100);

    const avgCrRoll = getAverageRoll('critRate_');
    const avgCdRoll = getAverageRoll('critDMG_');

    const nextCR = Math.min(100, effCR + avgCrRoll);
    const nextMultCR = 1 + (nextCR / 100) * (cd / 100);
    const crGainPct = critMult > 0 ? ((nextMultCR / critMult) - 1) * 100 : 0;

    const nextMultCD = 1 + (effCR / 100) * ((cd + avgCdRoll) / 100);
    const cdGainPct = critMult > 0 ? ((nextMultCD / critMult) - 1) * 100 : 0;

    let scalingStat = null;
    let hasSplit = false;
    let isPureEmScaler = false;
    const emWeight = config?.weights?.eleMas || 0;
    const hasEm = emWeight >= 0.5;

    if (b && config?.weights) {
        const weighted = baseStats
            ? SCALING_CANDIDATES
                .map(c => ({ ...c, w: config.weights[c.key] || 0 }))
                .filter(c => c.w >= 0.5 && (baseStats[c.baseKey] || 0) > 0 && (b[c.statKey] || 0) > 0)
                .sort((a, b) => b.w - a.w)
            : [];

        const top = weighted[0];
        const second = weighted[1];
        const anySignificantStat = SCALING_CANDIDATES.some(c => (config.weights[c.key] || 0) >= 0.35);

        // Split-scaling détecté si un second scaling (même < 0.5, ex: Chiori atk_: 0.4) pèse dans la config
        hasSplit = SCALING_CANDIDATES
            .filter(c => !top || c.key !== top.key)
            .some(c => (config.weights[c.key] || 0) >= 0.35);

        if (top && (!second || top.w - second.w >= 0.25)) {
            const rollPct = getAverageRoll(top.key) / 100;
            const gainPct = ((rollPct * baseStats[top.baseKey]) / b[top.statKey]) * 100;
            scalingStat = {
                key: top.key,
                label: t('advice.crit.short_' + top.key),
                fullLabel: t('stat.' + top.key),
                gainPct: parseFloat(gainPct.toFixed(2)),
                approximate: hasSplit || hasEm
            };
        } else if (!top && !anySignificantStat && hasEm && (b.em || 0) > 0) {
            // Scaler pur EM + CRIT (ex: Nefer, Mitya) sans ATQ%/PV%/DÉF%
            isPureEmScaler = true;
            const avgEmRoll = getAverageRoll('eleMas');
            const gainPct = (avgEmRoll / b.em) * 100;
            scalingStat = {
                key: 'eleMas',
                label: t('advice.crit.short_eleMas'),
                fullLabel: t('stat.eleMas'),
                gainPct: parseFloat(gainPct.toFixed(2)),
                approximate: true
            };
        }
    }

    return {
        usesCrit: true,
        crGainPct: parseFloat(crGainPct.toFixed(2)),
        cdGainPct: parseFloat(cdGainPct.toFixed(2)),
        scalingStat,
        hasSplit,
        hasEm,
        isPureEmScaler,
        hasSplitOrEm: hasSplit || hasEm
    };
}

export function getCritAdvice(cr, cd, config, baseStats = null, fullStats = null) {
    const crWeight = config?.weights?.critRate_ || 0;
    const cdWeight = config?.weights?.critDMG_ || 0;

    if (crWeight < 1 && cdWeight < 1) {
        return { color: 'var(--status-neutral)', msg: t('advice.crit.noCrit'), marginal: null };
    }

    const statsObj = fullStats ? { ...fullStats, cr, cd } : { cr, cd };
    const marginal = computeMarginalRollGains(statsObj, config, baseStats);
    const roundedCR = Math.round(cr * 10) / 10;
    const roundedCD = Math.round(cd);
    const { crGainPct, cdGainPct, scalingStat } = marginal;

    if (roundedCR > 100) {
        return {
            color: 'var(--status-danger)',
            msg: t('advice.crit.overcap', cr.toFixed(1)),
            marginal
        };
    }

    const bestCritGain = Math.max(crGainPct, cdGainPct);

    const scalingThresholdMult = scalingStat?.approximate ? 1.35 : 1.15;
    if (scalingStat && roundedCR >= 65 && scalingStat.gainPct > bestCritGain * scalingThresholdMult) {
        return {
            color: roundedCR >= 80 ? 'var(--status-warning)' : 'var(--status-danger)',
            msg: t('advice.crit.preferScaling', scalingStat.fullLabel),
            marginal
        };
    }

    if (roundedCR >= 99.9) {
        return { color: '#00FFFF', msg: t('advice.crit.perfect100'), marginal };
    }

    if (roundedCR < 60 && crGainPct > cdGainPct * 1.2) {
        return {
            color: 'var(--status-danger)',
            msg: t('advice.crit.below60'),
            marginal
        };
    }

    if (crGainPct > cdGainPct * 1.15) {
        return {
            color: roundedCR >= 80 ? 'var(--status-warning)' : (roundedCR >= 65 ? 'var(--status-warning)' : 'var(--status-danger)'),
            msg: t('advice.crit.preferCR', roundedCR, roundedCD),
            marginal
        };
    }

    if (cdGainPct > crGainPct * 1.15) {
        if (roundedCR >= 80) {
            return {
                color: 'var(--status-success)',
                msg: t('advice.crit.preferCD'),
                marginal
            };
        }
        return {
            color: 'var(--status-warning)',
            msg: t('advice.crit.preferCDLowCR', roundedCR),
            marginal
        };
    }

    if (roundedCR >= 80) {
        return {
            color: 'var(--status-success)',
            msg: t('advice.crit.balanced'),
            marginal
        };
    }

    return {
        color: roundedCR >= 60 ? 'var(--status-warning)' : 'var(--status-danger)',
        msg: t('advice.crit.balancedClimb'),
        marginal
    };
}

function escapeTooltipAttr(str) {
    return String(str || '')
        .replace(/\\/g, '\\\\')
        .replace(/'/g, "\\'")
        .replace(/"/g, '&quot;');
}

function renderMarginalPillsHtml(marginal, isPerfectOrOvercap) {
    if (!marginal || !marginal.usesCrit) return '';

    const items = [
        { key: 'critRate_', label: t('advice.crit.shortCR'), fullLabel: t('stat.critRate_'), gain: marginal.crGainPct, approx: false, order: 0 },
        { key: 'critDMG_', label: t('advice.crit.shortCD'), fullLabel: t('stat.critDMG_'), gain: marginal.cdGainPct, approx: false, order: 1 }
    ];
    if (marginal.scalingStat) {
        items.push({
            key: marginal.scalingStat.key,
            label: marginal.scalingStat.label,
            fullLabel: marginal.scalingStat.fullLabel,
            gain: marginal.scalingStat.gainPct,
            approx: marginal.scalingStat.approximate,
            order: 2
        });
    }

    // Tri décroissant par gain marginal réel pour afficher un ordre de priorité visuel clair
    items.sort((a, b) => {
        if (Math.abs(b.gain - a.gain) >= 0.05) return b.gain - a.gain;
        return a.order - b.order;
    });

    let currentRank = 1;
    items.forEach((item, idx) => {
        if (idx > 0 && Math.abs(items[idx - 1].gain - item.gain) >= 0.05) {
            currentRank = idx + 1;
        }
        item.rank = item.gain > 0 ? currentRank : null;
    });

    const maxGain = Math.max(...items.map(i => i.gain));
    const summaryText = items
        .map(i => `${i.label} ${i.approx ? '~+' : '+'}${i.gain.toFixed(1)}%`)
        .join(' · ');

    const parts = [t('advice.crit.marginalTooltip', summaryText)];
    if (marginal.hasSplit) parts.push(t('advice.crit.marginalSplitHint'));
    if (marginal.isPureEmScaler) parts.push(t('advice.crit.marginalPureEmHint'));
    else if (marginal.hasEm) parts.push(t('advice.crit.marginalEmHint'));
    const tooltipJs = escapeTooltipAttr(parts.join(' '));
    const tooltipColor = 'rgba(255,255,255,0.4)';

    const questionCircleSvg = `<svg width="13" height="13" viewBox="0 0 15 15" fill="none" xmlns="http://www.w3.org/2000/svg" style="display:inline-block; vertical-align:middle; flex-shrink:0;"><path d="M14 7.5C14 3.91015 11.0899 1 7.5 1C3.91015 1 1 3.91015 1 7.5C1 11.0899 3.91015 14 7.5 14V15C3.35786 15 0 11.6421 0 7.5C0 3.35786 3.35786 0 7.5 0C11.6421 0 15 3.35786 15 7.5C15 11.6421 11.6421 15 7.5 15V14C11.0899 14 14 11.0899 14 7.5Z" fill="currentColor" /><path d="M9.95301 5.49967C9.84324 4.97607 9.53223 4.5997 9.03915 4.35734C8.52821 4.10547 7.97109 4.03764 7.43358 4C6.49445 4.01613 5.75831 4.35072 5.24519 5.08029C5.11582 5.26434 4.97469 5.45211 5.00387 5.69488C5.03393 5.94345 5.28004 6.07994 5.50741 5.95751C5.65464 5.87852 5.79926 5.7776 5.90902 5.65725C6.29626 5.23208 6.76321 5.0104 7.36563 5.06747C7.74676 5.10387 8.10656 5.37642 8.16449 5.68909C8.23244 6.05719 8.04296 6.35332 7.62131 6.51172C7.43532 6.58162 7.23713 6.62174 7.04765 6.6846C6.68742 6.80413 6.44915 7.02498 6.36203 7.39391C6.21524 8.01553 6.4387 8.53003 6.84074 8.99821C6.95356 9.12932 7.1095 9.19095 7.28678 9.15579C7.46276 9.12105 7.5538 8.98953 7.60433 8.83898C7.65093 8.69919 7.67881 8.55361 7.71192 8.40968C7.81167 7.97872 7.99635 7.81287 8.45721 7.73305C9.074 7.62634 9.57492 7.35958 9.82321 6.78262C10.0005 6.37069 10.0458 5.94138 9.95301 5.49967Z" fill="currentColor" /><path d="M7.21796 9.29683C6.68263 9.30096 6.31586 9.64879 6.31804 10.1501C6.32022 10.6542 6.68567 10.9971 7.22362 11C7.7546 11.0029 8.11875 10.6542 8.11745 10.1451C8.11571 9.63349 7.7546 9.29269 7.21796 9.29683Z" fill="currentColor" /></svg>`;

    let tagText = '';
    if (marginal.hasSplit && marginal.hasEm) tagText = t('advice.crit.tagSplitEm');
    else if (marginal.hasEm) tagText = t('advice.crit.tagEm');
    else if (marginal.hasSplit) tagText = t('advice.crit.tagSplit');

    const triggerContent = tagText
        ? `<span>${tagText}</span>${questionCircleSvg}`
        : questionCircleSvg;

    return `
        <div style="margin-top: 10px; display:flex; flex-direction:column; gap:5px; width:100%;">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:4px;">
                <span style="font-size:11px; color:var(--text-grey); white-space:nowrap;">${t('advice.crit.marginalLabel')}</span>
                <span style="display:inline-flex; align-items:center; gap:4px; font-size:9.5px; color:${marginal.hasSplitOrEm ? 'var(--status-info)' : 'var(--text-grey)'}; ${tagText ? `background:var(--status-info-bg); padding:1px 5px; border-radius:999px;` : ''} cursor:pointer;"
                      onmouseenter="showGlobalTooltip(this, '${tooltipJs}', '${tooltipColor}')"
                      onmouseleave="hideGlobalTooltip()">${triggerContent}</span>
            </div>
            <div style="display:flex; align-items:stretch; gap:5px; width:100%;">
                ${items.map(item => {
        const isCapped = isPerfectOrOvercap && item.key === 'critRate_' && item.gain === 0;
        const isBest = maxGain > 0 && item.rank === 1 && !isCapped;
        const bg = isBest ? 'var(--status-success-bg)' : 'var(--shadow-subtle)';
        const fg = isBest ? 'var(--status-success)' : (isCapped ? 'var(--text-grey)' : 'var(--text-primary)');
        const rankColor = isBest ? 'var(--status-success)' : 'var(--text-grey)';
        const border = isBest ? '1px solid color-mix(in srgb, var(--status-success) 35%, transparent)' : '1px solid transparent';
        const barPct = maxGain > 0 && item.gain > 0 ? Math.max(8, Math.round((item.gain / maxGain) * 100)) : 0;
        const barColor = isBest ? 'var(--status-success)' : 'var(--text-grey)';
        const rankLabel = isCapped ? t('advice.crit.rankMax') : (item.rank ? `#${item.rank}` : '—');
        const pillTooltip = isCapped
            ? t('advice.crit.pillTooltipCapped', item.fullLabel)
            : t('advice.crit.pillTooltip', item.fullLabel, item.approx ? '~+' : '+', item.gain.toFixed(1));
        const pillTooltipJs = escapeTooltipAttr(pillTooltip);
        return `
                    <div style="flex:1; min-width:0; background:${bg}; border:${border}; border-radius:4px; padding:4px 6px; display:flex; flex-direction:column; gap:3px; cursor:pointer;"
                         onmouseenter="showGlobalTooltip(this, '${pillTooltipJs}', '${tooltipColor}')"
                         onmouseleave="hideGlobalTooltip()">
                        <div style="display:flex; justify-content:space-between; align-items:center; gap:3px;">
                            <span style="font-size:10px; font-weight:${isBest ? '600' : '500'}; color:${fg}; white-space:nowrap;">${item.label}</span>
                            <span style="font-size:9px; color:${rankColor}; white-space:nowrap;">${rankLabel}</span>
                        </div>
                        <div style="width:100%; height:3px; background:var(--divider-subtle); border-radius:999px; overflow:hidden;">
                            <div style="width:${barPct}%; height:100%; background:${barColor}; opacity:${isBest ? '1' : '0.45'}; border-radius:999px;"></div>
                        </div>
                    </div>`;
    }).join('')}
            </div>
        </div>
    `;
}

export function renderCritAdvice(b, config, persoObj = null) {
    const baseStats = persoObj?.baseStats || null;
    const critAdvice = getCritAdvice(b.cr, b.cd, config, baseStats, b);
    const isOverOrPerfect = b.cr >= 99.9;

    return `
        <div style="flex:1; background:var(--bg-panel); padding:15px; border-radius:8px; border-left:3px solid ${critAdvice.color}; display:flex; flex-direction:column; justify-content:space-between;">
            <div style="margin-bottom: 8px;">
                <p style="font-size:12px; color:var(--text-grey); text-transform:uppercase; margin-bottom:8px;">${t('analysis.s2.critAnalysis')}</p>
                <p style="font-size:14px; color:var(--text-primary); margin:0; line-height:1.4;">${critAdvice.msg}</p>
            </div>
            
            ${critAdvice.msg !== t('advice.crit.noCrit') ? `
            <div>
                <div style="padding-left: 16px; padding-bottom: 16px; padding-top: 16px; border-top:1px dashed var(--divider-subtle);">
                    <div style="width: 100%; aspect-ratio: ${Math.max(300, b.cd) / 100}; background: var(--shadow-subtle); border-left: 1px solid var(--border-inactive); border-bottom: 1px solid var(--border-inactive); position: relative; display: flex; align-items: flex-end;">
                        
                        <span style="position:absolute; left:-18px; top:50%; font-size:10px; color:var(--text-grey); transform:translateY(-50%) rotate(-90deg); letter-spacing:1px;">CR</span>
                        <span style="position:absolute; left:-12px; top:-16px; font-size:9px; color:var(--text-grey);">100%</span>
                        
                        <span style="position:absolute; bottom:-16px; left:50%; font-size:10px; color:var(--text-grey); transform:translateX(-50%); letter-spacing:1px;">CD</span>
                        <span style="position:absolute; bottom:-16px; right:0; font-size:9px; color:var(--text-grey);">${Math.max(300, b.cd).toFixed(0)}%</span>

                        <div style="width: ${(b.cd / Math.max(300, b.cd)) * 100}%; height: ${Math.min(b.cr, 100)}%; background: ${critAdvice.color}; opacity: 0.85; border-radius: 0 3px 0 0; box-shadow: inset -1px 1px 2px rgba(255,255,255,0.3); position: relative;">
                            <span style="position:absolute; top:-16px; right:0; font-size:10px; color:var(--text-always-white); text-shadow:0 0 3px rgba(0,0,0,0.8); white-space:nowrap;">
                                ${b.cr.toFixed(1)}% / ${b.cd.toFixed(1)}%
                            </span>
                        </div>
                    </div>
                </div>
                ${renderMarginalPillsHtml(critAdvice.marginal, isOverOrPerfect)}
            </div>
            ` : `
            <div style="flex:1;"></div>
            `}
        </div>
    `;
}
