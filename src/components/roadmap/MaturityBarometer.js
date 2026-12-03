// src/components/roadmap/MaturityBarometer.js
import { t } from '../../scripts/i18n.js';
import { calculateMaxTheoreticalScore, getGradeColor } from '../../scripts/scoring.js';
import { getCharacterAscension, getRecommendedCharacterAscension, hasOptimalArtifactSet } from './farmingEngine.js';
import { computeAccountRngAudit } from '../../scripts/artifactProbability.js';

export function calculateAccountMaturity(characters) {
    if (!characters || characters.length === 0) {
        return {
            globalIndex: 0,
            avgScore: 0,
            avgGrade: '?',
            gradeColor: '#999',
            metrics: {
                weapons: { cur: 0, total: 0, pct: 0 },
                levels: { cur: 0, total: 0, pct: 0 },
                talents: { cur: 0, total: 0, pct: 0 },
                mainstats: { cur: 0, total: 0, pct: 0 },
                sets: { cur: 0, total: 0, pct: 0 }
            }
        };
    }

    const totalChars = characters.length;
    let weaponMaxCount = 0;
    let charMaxLevelCount = 0;
    let totalTalentsChecked = 0;
    let talentsMetTarget = 0;
    let totalMainStatsChecked = 0;
    let mainStatsOptimal = 0;
    let optimalSetsCount = 0;
    let sumScores = 0;
    let totalCurrentRolls = 0;
    let totalMaxRolls = 0;
    let validScoreChars = 0;

    characters.forEach(perso => {
        const score = perso.evaluation?.score || 0;
        sumScores += score;

        const config = perso.activeBuild ? { ...perso.charConfig, ...perso.activeBuild } : (perso.charConfig || {});

        if (perso.evaluation && perso.evaluation.score) {
            const pot = calculateMaxTheoreticalScore(perso, config);
            const maxRolls = (pot && pot.totalRolls > 0) ? pot.totalRolls : 45;
            const currentRolls = parseFloat(perso.evaluation.totalRolls) || 0;

            totalCurrentRolls += currentRolls;
            totalMaxRolls += parseFloat(maxRolls);
            validScoreChars++;
        }

        // 1. Arme Niv. 90
        if (perso.weapon && (perso.weapon.level >= 90 || (perso.weapon.level >= 80 && perso.weapon.ascension >= 6))) {
            weaponMaxCount++;
        }

        // 2. Niveau recommandé (basé sur aptitudes, scalings et rôle)
        const targets = (config.talents && typeof config.talents.auto === 'number')
            ? config.talents
            : (config.talents?.target || config.talents || { auto: 1, skill: 8, burst: 8 });
        const pAsc = getCharacterAscension(perso);
        const { targetAsc } = getRecommendedCharacterAscension(perso, config, targets);
        if (pAsc >= targetAsc) {
            charMaxLevelCount++;
        }

        // 3. Aptitudes
        const keyMap = { auto: 0, skill: 1, burst: 2 };
        if (perso.talents && perso.talents.length >= 3) {
            Object.entries(keyMap).forEach(([k, idx]) => {
                const targetLvl = targets[k] || 1;
                if (targetLvl > 1) { // Ne compte que les aptitudes utiles
                    totalTalentsChecked++;
                    const currentLvl = perso.talents[idx]?.level || 1;
                    if (currentLvl >= targetLvl) {
                        talentsMetTarget++;
                    }
                }
            });
        }

        // 4. Main Stats
        const validSlots = ['EQUIP_SHOES', 'EQUIP_RING', 'EQUIP_DRESS'];
        const idealMainStats = config.idealMainStats || {};
        if (perso.artefacts && perso.artefacts.length > 0) {
            perso.artefacts.forEach(art => {
                if (validSlots.includes(art.type)) {
                    totalMainStatsChecked++;
                    const ideals = idealMainStats[art.type] || [];
                    const currentKey = art.mainStat?.key;
                    if (ideals.includes(currentKey) || (config.weights && (config.weights[currentKey] || 0) >= 0.75)) {
                        mainStatsOptimal++;
                    }
                }
            });
        }

        // 5. Sets optimaux (4p ou 2p+2p dans bestSets/goodSets)
        if (hasOptimalArtifactSet(perso, config)) {
            optimalSetsCount++;
        }
    });

    const weaponsPct = totalChars > 0 ? Math.round((weaponMaxCount / totalChars) * 100) : 0;
    const levelsPct = totalChars > 0 ? Math.round((charMaxLevelCount / totalChars) * 100) : 0;
    const talentsPct = totalTalentsChecked > 0 ? Math.round((talentsMetTarget / totalTalentsChecked) * 100) : 100;
    const mainstatsPct = totalMainStatsChecked > 0 ? Math.round((mainStatsOptimal / totalMainStatsChecked) * 100) : 100;
    const setsPct = totalChars > 0 ? Math.round((optimalSetsCount / totalChars) * 100) : 0;

    // Calcul de l'indice de maturité globale (sur 100)
    const globalIndex = Math.round(
        (weaponsPct * 0.20) +
        (levelsPct * 0.15) +
        (talentsPct * 0.25) +
        (mainstatsPct * 0.20) +
        (setsPct * 0.20)
    );

    const avgScore = totalChars > 0 ? (sumScores / totalChars).toFixed(1) : 0;

    // 1. Récupération prioritaire depuis la Note Globale (#global-evaluation) si présente dans le DOM
    let avgGrade = null;
    let gradeColor = null;

    if (typeof document !== 'undefined') {
        const evalContainer = document.getElementById('global-evaluation');
        if (evalContainer) {
            const gradeEl = evalContainer.querySelector('p[style*="font-size: 42px"], p[style*="font-size:42px"]');
            if (gradeEl && gradeEl.textContent.trim()) {
                avgGrade = gradeEl.textContent.trim();
                gradeColor = gradeEl.style.color || getGradeColor(avgGrade);
            }
        }
    }

    // 2. Calcul rigoureusement identique à GlobalEvaluation en secours
    if (!avgGrade && validScoreChars > 0 && totalMaxRolls > 0) {
        const labels = [
            "F", "F+", "D", "D+", "C", "C+", "B", "B+", "A", "A+",
            "S", "S+", "SS", "SS+", "SSS", "SSS+", "WTF", "WTF+", "ARCHON"
        ];
        const steps = labels.length - 1;
        const globalInterval = totalMaxRolls / steps;

        for (let i = steps; i >= 0; i--) {
            const threshold = i * globalInterval;
            if (totalCurrentRolls >= threshold - (0.05 * validScoreChars)) {
                avgGrade = labels[i];
                gradeColor = getGradeColor(labels[i]);
                break;
            }
        }
    }

    if (!avgGrade) {
        avgGrade = 'F';
        gradeColor = getGradeColor('F');
    }

    let maturityColor = 'var(--status-success)';
    if (globalIndex >= 70) maturityColor = 'var(--status-success)';
    else if (globalIndex >= 40) maturityColor = 'var(--status-warning)';
    else maturityColor = 'var(--status-danger)';

    return {
        globalIndex,
        maturityColor,
        avgScore,
        avgGrade,
        gradeColor,
        metrics: {
            weapons: { cur: weaponMaxCount, total: totalChars, pct: weaponsPct },
            levels: { cur: charMaxLevelCount, total: totalChars, pct: levelsPct },
            talents: { cur: talentsMetTarget, total: totalTalentsChecked, pct: talentsPct },
            mainstats: { cur: mainStatsOptimal, total: totalMainStatsChecked, pct: mainstatsPct },
            sets: { cur: optimalSetsCount, total: totalChars, pct: setsPct }
        }
    };
}

export function renderMaturityBarometer(characters) {
    const data = calculateAccountMaturity(characters);
    const rng = computeAccountRngAudit(characters);
    const m = data.metrics;

    const rngColor = rng.zQuality >= 0.75
        ? 'var(--status-success)'
        : (rng.zQuality <= -0.75 ? 'var(--status-danger)' : 'var(--text-primary)');
    const rngDeltaStr = `${rng.qualityDeltaPct >= 0 ? '+' : ''}${rng.qualityDeltaPct}%`;
    const rngTooltipText = rng.hasData
        ? String(t('roadmap.maturity.rngTooltip', rng)).replace(/"/g, '&quot;')
        : '';

    const metricItems = [
        { label: t('roadmap.maturity.weapons'), cur: m.weapons.cur, total: m.weapons.total, pct: m.weapons.pct },
        { label: t('roadmap.maturity.characters'), cur: m.levels.cur, total: m.levels.total, pct: m.levels.pct },
        { label: t('roadmap.maturity.talents'), cur: m.talents.cur, total: m.talents.total, pct: m.talents.pct },
        { label: t('roadmap.maturity.mainstats'), cur: m.mainstats.cur, total: m.mainstats.total, pct: m.mainstats.pct },
        { label: t('roadmap.maturity.sets'), cur: m.sets.cur, total: m.sets.total, pct: m.sets.pct }
    ];

    return `
        <div class="roadmap-card" style="display:flex; flex-direction:column; gap:12px;">
            <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:12px;">
                <div>
                    <div style="display:flex; align-items:center; gap:8px;">
                        <h3 style="font-size:24px; font-weight:normal; color:var(--text-primary); margin:0;">${t('roadmap.maturity.title')}</h3>
                    </div>
                    <p style="font-size:12px; color:var(--text-grey); margin:4px 0 0 0;">${t('roadmap.maturity.desc')}</p>
                </div>
                
                <div style="display:flex; align-items:stretch; gap:16px; flex-wrap:wrap;">
                    <div style="padding:8px 14px; text-align:center; min-width:80px; display:flex; flex-direction:column; align-items:center; justify-content:space-between; gap:4px;">
                        <div style="font-size:11px; line-height:14px; min-height:14px; color:var(--text-grey); text-transform:uppercase; display:inline-flex; align-items:center; justify-content:center;">${t('roadmap.maturity.avgScore')}</div>
                        <div style="font-size:22px; line-height:1.15; color:var(--text-primary);">${data.avgScore} <span style="font-size:13px; font-weight:normal; color:${data.gradeColor};">(${data.avgGrade})</span></div>
                    </div>
                    
                    <div style="padding:8px 14px; text-align:center; min-width:80px; display:flex; flex-direction:column; align-items:center; justify-content:space-between; gap:4px;">
                        <div style="font-size:11px; line-height:14px; min-height:14px; color:var(--text-grey); text-transform:uppercase; display:inline-flex; align-items:center; justify-content:center;">${t('roadmap.maturity.globalIndex')}</div>
                        <div style="font-size:22px; line-height:1.15; color:${data.maturityColor};">${data.globalIndex}%</div>
                    </div>

                    ${rng.hasData ? `
                        <div style="padding:8px 14px; text-align:center; min-width:80px; display:flex; flex-direction:column; align-items:center; justify-content:space-between; gap:4px;">
                            <div style="font-size:11px; line-height:14px; min-height:14px; color:var(--text-grey); text-transform:uppercase; display:inline-flex; align-items:center; justify-content:center; gap:5px;">
                                <span>${t('roadmap.maturity.rngIndex')}</span>
                                <svg data-tooltip="${rngTooltipText}" onmouseenter="if(window.showGlobalTooltip)window.showGlobalTooltip(this,this.getAttribute('data-tooltip'),'rgba(255,255,255,0.4)')" onmouseleave="if(window.hideGlobalTooltip)window.hideGlobalTooltip()" onfocus="if(window.showGlobalTooltip)window.showGlobalTooltip(this,this.getAttribute('data-tooltip'),'rgba(255,255,255,0.4)')" onblur="if(window.hideGlobalTooltip)window.hideGlobalTooltip()" role="button" tabindex="0" aria-label="?" style="cursor:pointer; flex-shrink:0; opacity:0.75; display:block;" width="13" height="13" viewBox="0 0 15 15" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M14 7.5C14 3.91015 11.0899 1 7.5 1C3.91015 1 1 3.91015 1 7.5C1 11.0899 3.91015 14 7.5 14V15C3.35786 15 0 11.6421 0 7.5C0 3.35786 3.35786 0 7.5 0C11.6421 0 15 3.35786 15 7.5C15 11.6421 11.6421 15 7.5 15V14C11.0899 14 14 11.0899 14 7.5Z" fill="var(--text-primary)" /><path d="M9.95301 5.49967C9.84324 4.97607 9.53223 4.5997 9.03915 4.35734C8.52821 4.10547 7.97109 4.03764 7.43358 4C6.49445 4.01613 5.75831 4.35072 5.24519 5.08029C5.11582 5.26434 4.97469 5.45211 5.00387 5.69488C5.03393 5.94345 5.28004 6.07994 5.50741 5.95751C5.65464 5.87852 5.79926 5.7776 5.90902 5.65725C6.29626 5.23208 6.76321 5.0104 7.36563 5.06747C7.74676 5.10387 8.10656 5.37642 8.16449 5.68909C8.23244 6.05719 8.04296 6.35332 7.62131 6.51172C7.43532 6.58162 7.23713 6.62174 7.04765 6.6846C6.68742 6.80413 6.44915 7.02498 6.36203 7.39391C6.21524 8.01553 6.4387 8.53003 6.84074 8.99821C6.95356 9.12932 7.1095 9.19095 7.28678 9.15579C7.46276 9.12105 7.5538 8.98953 7.60433 8.83898C7.65093 8.69919 7.67881 8.55361 7.71192 8.40968C7.81167 7.97872 7.99635 7.81287 8.45721 7.73305C9.074 7.62634 9.57492 7.35958 9.82321 6.78262C10.0005 6.37069 10.0458 5.94138 9.95301 5.49967Z" fill="var(--text-primary)" /><path d="M7.21796 9.29683C6.68263 9.30096 6.31586 9.64879 6.31804 10.1501C6.32022 10.6542 6.68567 10.9971 7.22362 11C7.7546 11.0029 8.11875 10.6542 8.11745 10.1451C8.11571 9.63349 7.7546 9.29269 7.21796 9.29683Z" fill="var(--text-primary)" /></svg>
                            </div>
                            <div style="font-size:22px; line-height:1.15; color:${rngColor};">${rng.avgRollQualityPct}% <span style="font-size:13px; font-weight:normal; color:var(--text-grey);">(${rngDeltaStr})</span></div>
                        </div>
                    ` : ''}
                </div>
            </div>

            <!-- Grille des jauges de maturité -->
            <div class="roadmap-maturity-grid" style="display:grid; grid-template-columns: repeat(5, 1fr); gap:12px; margin-top:6px;">
                ${metricItems.map(item => `
                    <div style="background:var(--bg-panel); border-radius:8px; padding:12px; display:flex; flex-direction:column; gap:6px; justify-content: space-between;">
                        <div style="display:flex; justify-content:space-between; align-items:center; font-size:12px;">
                            <span style="color:var(--text-primary); font-weight:normal;">
                                ${item.label}
                            </span>
                            <span style="color:var(--text-grey); font-size:11px;">${item.cur}/${item.total}</span>
                        </div>
                        <div style="display:flex; align-items:center; gap:8px;">
                            <div style="flex:1; height:6px; background: var(--bg-track); border-radius:3px; overflow:hidden; position:relative;">
                                <div style="position:absolute; top:0; left:0; bottom:0; width:${item.pct}%; background:linear-gradient(90deg, #3b82f6, ${item.pct >= 80 ? 'var(--status-success)' : 'var(--status-warning)'}); border-radius:3px; transition:width 0.6s ease;"></div>
                            </div>
                            <span style="font-size:11px; color:var(--text-primary); min-width:32px; text-align:right;">${item.pct}%</span>
                        </div>
                    </div>
                `).join('')}
            </div>
        </div>
    `;
}
