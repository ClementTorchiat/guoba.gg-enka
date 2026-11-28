// src/components/roadmap/ElixirCraftAdvisor.js
import { t, LANG } from '../../scripts/i18n.js';
import { getLocalizedSetName } from './DomainPlanner.js';
import { getMaxTheoreticalScoreForPiece, SCORING_NORMS, MAINSTAT_ROLL_VALUE, VARIABLE_PIECES, calculateMainStatBonus } from '../../scripts/scoring.js';
import { ICON_MAP, ICON_BASE_PATH } from '../../scripts/icons.js';
import SLOT_POSSIBLE_MAIN_STATS from '../../data/slot_possible_main_stats.json';

const ELIXIR_COSTS = {
    "EQUIP_BRACER": 1,
    "EQUIP_NECKLACE": 1,
    "EQUIP_SHOES": 2,
    "EQUIP_DRESS": 3,
    "EQUIP_RING": 4
};

const SLOT_ORDER = ["EQUIP_BRACER", "EQUIP_NECKLACE", "EQUIP_SHOES", "EQUIP_RING", "EQUIP_DRESS"];

const PIECE_SLOT_NUM = {
    "EQUIP_BRACER": "4",   // Fleur
    "EQUIP_NECKLACE": "2",  // Plume
    "EQUIP_SHOES": "5",     // Sablier
    "EQUIP_RING": "1",      // Coupe
    "EQUIP_DRESS": "3"      // Casque
};

const FIXED_MAIN = {
    "EQUIP_BRACER": "hp",
    "EQUIP_NECKLACE": "atk"
};

const VALID_SUBSTATS = ["critRate_", "critDMG_", "atk_", "hp_", "def_", "eleMas", "enerRech_"];

// Rareté naturelle du drop en donjon (1/P_drop)
const NATURAL_RARITY_MULTIPLIER = {
    "EQUIP_RING": 6.0,    // Coupe Élémentaire double crit dans le bon set (~0.04%)
    "EQUIP_DRESS": 3.5,   // Casque Crit (~0.3%)
    "EQUIP_SHOES": 2.5,   // Sablier (~0.65%)
    "EQUIP_NECKLACE": 1.0,// Plume (~2.5%)
    "EQUIP_BRACER": 1.0   // Fleur (~2.5%)
};

const BASE_RESIN_ESTIMATE = {
    "EQUIP_RING": 12000,
    "EQUIP_DRESS": 7000,
    "EQUIP_SHOES": 4500,
    "EQUIP_NECKLACE": 1200,
    "EQUIP_BRACER": 1200
};

// Valeurs moyennes de rolls de base pour estimer l'Expected Value
const AVG_BASE_ROLLS = {
    "critRate_": 3.3,
    "critDMG_": 6.6,
    "atk_": 4.96,
    "hp_": 4.96,
    "def_": 6.2,
    "eleMas": 19.75,
    "enerRech_": 5.5
};

// SVG minimaliste d'une fiole d'élixir
export function getFlaskSvg(size = 12, color = '#f59e0b') {
    const imgSize = size + 4;
    return `<img src="https://static.wikia.nocookie.net/gensin-impact/images/8/82/Item_Sanctifying_Elixir.png/revision/latest?cb=20240828021725" style="width:${imgSize}px; height:${imgSize}px; display:inline-block; vertical-align:-3px; flex-shrink:0; object-fit:contain;" alt="Elixir">`;
}

// Détermination de l'icône exacte de la pièce selon son slot (Fleur, Plume, Sablier, Coupe, Casque)
export function getArtifactPieceIcon(setKey, slotType, characters = []) {
    if (!setKey) return null;
    const cleanKey = setKey.split(':')[0];
    const pieceNum = PIECE_SLOT_NUM[slotType] || '4';

    // 1. Chercher un artéfact exact de ce slot dans les persos
    if (characters && Array.isArray(characters)) {
        for (const p of characters) {
            const exactMatch = (p.artefacts || []).find(a => a.setKey === cleanKey && a.type === slotType);
            if (exactMatch && exactMatch.icon) return exactMatch.icon;
        }
        // 2. Sinon chercher n'importe quel artéfact de ce set et ajuster le suffixe du slot
        for (const p of characters) {
            const anyMatch = (p.artefacts || []).find(a => a.setKey === cleanKey && a.icon);
            if (anyMatch && anyMatch.icon) {
                const base = anyMatch.icon.substring(0, anyMatch.icon.lastIndexOf('_'));
                return `${base}_${pieceNum}.png`;
            }
        }
    }

    // 3. Chercher dans ITEM_ICON_MAP
    if (typeof window !== 'undefined' && window.ITEM_ICON_MAP && window.ITEM_ICON_MAP[cleanKey]) {
        const url = window.ITEM_ICON_MAP[cleanKey];
        if (url.includes('_')) {
            const base = url.substring(0, url.lastIndexOf('_'));
            return `${base}_${pieceNum}.png`;
        }
        return url;
    }

    // 4. Fallback via iconToNameHash si disponible
    if (typeof window !== 'undefined' && window.iconToNameHash && window.HASH_TO_KEY) {
        const targetHash = Object.keys(window.HASH_TO_KEY).find(h => window.HASH_TO_KEY[h] === cleanKey);
        if (targetHash) {
            for (const [icon, hash] of Object.entries(window.iconToNameHash)) {
                if (String(hash) === String(targetHash)) {
                    const base = icon.substring(0, icon.lastIndexOf('_'));
                    return `https://enka.network/ui/${base}_${pieceNum}.png`;
                }
            }
        }
    }

    return null;
}

export function getElixirCraftRecommendations(characters, focusCharNom = null, budgetFilter = 'all') {
    if (!characters || characters.length === 0) return [];

    const recommendations = [];

    characters.forEach(perso => {
        const config = perso.activeBuild ? { ...perso.charConfig, ...perso.activeBuild } : (perso.charConfig || {});
        if (!config || !config.weights) return;

        const isFocus = focusCharNom && perso.nom === focusCharNom;
        const weights = config.weights || {};

        // Nom du build actif
        const buildName = perso.activeBuild?.name?.[LANG]
            || perso.activeBuild?.name?.['fr']
            || perso.activeBuild?.name?.['en']
            || (typeof perso.activeBuild?.name === 'string' ? perso.activeBuild.name : null);

        // Set optimal pour ce personnage (priorité au BestSet déjà majoritairement équipé, sinon bestSets[0])
        const setsCounter = perso.setsCounter || {};
        const bestSetKeys = (config.bestSets || []).map(s => s.split(':')[0]);
        let targetSetKey = bestSetKeys[0] || (perso.artefacts?.[0]?.setKey || 'GladiatorsFinale');
        if (bestSetKeys.length > 1) {
            let bestEquippedCount = 0;
            bestSetKeys.forEach(k => {
                const cnt = setsCounter[k] || 0;
                if (cnt >= 2 && cnt > bestEquippedCount) {
                    bestEquippedCount = cnt;
                    targetSetKey = k;
                }
            });
        }

        const setName = getLocalizedSetName(targetSetKey, characters);

        SLOT_ORDER.forEach(slotType => {
            const cost = ELIXIR_COSTS[slotType] || 1;

            // Filtre par budget
            if (budgetFilter !== 'all' && String(cost) !== String(budgetFilter)) {
                return;
            }

            const pieceIcon = getArtifactPieceIcon(targetSetKey, slotType, characters);

            // Pièce actuellement équipée
            const curArt = (perso.artefacts || []).find(a => a.type === slotType);
            const curScoreRaw = curArt ? (curArt.rawScore !== undefined ? curArt.rawScore : (curArt.score || 0)) : 0;
            const curScore100 = curArt ? (curArt.score || 0) : 0;
            const curGrade = curArt?.grade?.letter || '?';
            const curGradeColor = curArt?.grade?.color || '#888';

            // 1. Détermination de la Stat Principale Cible
            let mainStatKey = 'atk';
            if (FIXED_MAIN[slotType]) {
                mainStatKey = FIXED_MAIN[slotType];
            } else {
                const idealStats = (config.idealMainStats && config.idealMainStats[slotType]) || [];
                if (idealStats.length > 0) {
                    mainStatKey = idealStats[0];
                } else {
                    const possible = SLOT_POSSIBLE_MAIN_STATS[slotType] || [];
                    const best = possible
                        .map(k => ({ key: k, w: weights[k] || (k.includes('_dmg_') ? (weights['elemental_dmg_'] || 0) : 0) }))
                        .sort((a, b) => b.w - a.w)[0];
                    mainStatKey = best ? best.key : 'atk_';
                }
            }

            let mainWeight = weights[mainStatKey];
            if (mainWeight === undefined && mainStatKey.includes('_dmg_')) {
                mainWeight = weights['elemental_dmg_'];
            }
            mainWeight = mainWeight || 0;

            // 2. Détermination des 2 Substats Choisies (Anti-Chevauchement avec MainStat)
            const availableSubs = VALID_SUBSTATS
                .filter(k => k !== mainStatKey && (weights[k] || 0) > 0)
                .map(k => ({ key: k, w: weights[k] || 0 }))
                .sort((a, b) => b.w - a.w);

            // Fallback si moins de 2 substats pondérées
            if (availableSubs.length < 2) {
                const fallbackPool = ["enerRech_", "atk_", "hp_", "critRate_", "critDMG_"];
                fallbackPool.forEach(fb => {
                    if (fb !== mainStatKey && !availableSubs.some(s => s.key === fb) && availableSubs.length < 2) {
                        availableSubs.push({ key: fb, w: weights[fb] || 0.1 });
                    }
                });
            }

            const chosenSub1 = availableSubs[0] || { key: 'critRate_', w: 1 };
            const chosenSub2 = availableSubs[1] || { key: 'critDMG_', w: 1 };

            // 3. Calcul de l'Expected Value (Score Espéré Moyen à +20 dans les métriques de scoreArtifact)
            let baseMainScore = 0;
            if (mainWeight > 0) {
                baseMainScore += MAINSTAT_ROLL_VALUE * (SCORING_NORMS[mainStatKey] || 1) * mainWeight;
            }

            // Valeur des 2 substats choisies garanties au niveau 0
            const rollVal1 = AVG_BASE_ROLLS[chosenSub1.key] || 5.0;
            const norm1 = SCORING_NORMS[chosenSub1.key] || 1;
            const w1 = chosenSub1.w || 1;
            const ptsPerRoll1 = rollVal1 * norm1 * w1;

            const rollVal2 = AVG_BASE_ROLLS[chosenSub2.key] || 5.0;
            const norm2 = SCORING_NORMS[chosenSub2.key] || 1;
            const w2 = chosenSub2.w || 1;
            const ptsPerRoll2 = rollVal2 * norm2 * w2;

            // Score des substats initiales à +0 (2 substats BiS choisies + résiduel utile des 2 autres)
            const avgBiSRollPts = (ptsPerRoll1 + ptsPerRoll2) / 2;
            const baseSubScore = ptsPerRoll1 + ptsPerRoll2 + (avgBiSRollPts * 0.5);

            // Contribution des 5 rolls d'amélioration (+4 à +20) :
            // ~2.5 rolls dans les 2 substats BiS choisies + ~0.8 roll résiduel utile
            const upgradeScore = (2.5 * avgBiSRollPts) + (0.8 * avgBiSRollPts * 0.6);

            const expectedScoreRaw = parseFloat((baseMainScore + baseSubScore + upgradeScore).toFixed(1));
            const deltaScoreRaw = parseFloat((expectedScoreRaw - curScoreRaw).toFixed(1));

            // Si la pièce actuelle est déjà aussi bonne ou meilleure que le craft espéré, ne pas recommander ce craft
            if (deltaScoreRaw < 1.0) {
                return;
            }

            // Probabilité de surclassement
            let upgradeChance = 95;
            if (curScoreRaw >= 42) upgradeChance = 25;
            else if (curScoreRaw >= 35) upgradeChance = 50;
            else if (curScoreRaw >= 28) upgradeChance = 75;
            else if (curScoreRaw >= 20) upgradeChance = 90;

            // Score d'Efficacité ROI pondéré par la rareté naturelle de drop
            const rarityFactor = NATURAL_RARITY_MULTIPLIER[slotType] || 1.0;
            const rawRoi = cost > 0 ? (deltaScoreRaw / cost) : 0;
            const roiComposite = parseFloat((rawRoi * rarityFactor).toFixed(1));

            // Estimation de résine économisée
            const baseResin = BASE_RESIN_ESTIMATE[slotType] || 2000;
            const savedResin = Math.max(800, Math.round(baseResin * (deltaScoreRaw / 20)));

            // Détermination du verdict
            let verdict = 'moderate';
            let verdictColor = 'var(--status-warning)';
            let verdictBg = 'var(--status-warning-bg)';
            if (roiComposite >= 30 || (deltaScoreRaw >= 16 && cost <= 2)) {
                verdict = 'exceptional';
                verdictColor = 'var(--status-success)';
                verdictBg = 'var(--status-success-bg)';
            } else if (roiComposite >= 18 || deltaScoreRaw >= 10) {
                verdict = 'high';
                verdictColor = 'var(--status-success)';
                verdictBg = 'var(--status-success-bg)';
            } else if (upgradeChance >= 80 && deltaScoreRaw >= 5) {
                verdict = 'safe';
                verdictColor = 'var(--status-success)';
                verdictBg = 'var(--status-success-bg)';
            }

            // Conversion en score / 100 pour l'affichage
            const maxScore = getMaxTheoreticalScoreForPiece(slotType, mainStatKey, config);
            const expectedScore100 = parseFloat(((expectedScoreRaw / (maxScore || 1)) * 100).toFixed(1));
            const deltaScore100 = parseFloat((expectedScore100 - curScore100).toFixed(1));

            recommendations.push({
                persoNom: perso.nom,
                persoImage: perso.image ? perso.image.replace(/_Side_/g, '_').replace(/Side_/g, '') : '',
                buildName,
                slotType,
                slotName: t('artifact.' + slotType),
                targetSetKey,
                setName,
                pieceIcon,
                mainStatKey,
                mainStatLabel: t('stat.' + mainStatKey),
                chosenSub1: { key: chosenSub1.key, label: t('stat.' + chosenSub1.key) },
                chosenSub2: { key: chosenSub2.key, label: t('stat.' + chosenSub2.key) },
                cost,
                curScore: curScore100,
                curGrade,
                curGradeColor,
                expectedScore: expectedScore100,
                deltaScore: deltaScore100,
                upgradeChance,
                rawRoi,
                roiComposite,
                savedResin,
                verdict,
                verdictColor,
                verdictBg,
                isFocus
            });
        });
    });

    // Tri : priorité au personnage en Focus si sélectionné, puis par ROI Composite décroissant
    recommendations.sort((a, b) => {
        if (focusCharNom) {
            const focusA = a.isFocus ? 1 : 0;
            const focusB = b.isFocus ? 1 : 0;
            if (focusA !== focusB) return focusB - focusA;
        }
        return b.roiComposite - a.roiComposite;
    });

    return recommendations.slice(0, 6);
}

export function renderElixirCraftAdvisor(
    characters,
    focusCharNom = null,
    budgetFilter = (typeof window !== 'undefined' ? (window.roadmapElixirBudget || 'all') : 'all'),
    scopeFilter = (typeof window !== 'undefined' ? (window.roadmapElixirScope || 'all') : 'all')
) {
    let targetCharacters = characters || [];
    if (scopeFilter === 'showcase') {
        targetCharacters = targetCharacters.filter(c => !c.isArchived);
    } else if (scopeFilter === 'reserve') {
        targetCharacters = targetCharacters.filter(c => c.isArchived);
    }

    const recs = getElixirCraftRecommendations(targetCharacters, focusCharNom, budgetFilter);

    const scopes = [
        { key: 'all', label: t('roadmap.scope.all') },
        { key: 'showcase', label: t('roadmap.scope.showcase') },
        { key: 'reserve', label: t('roadmap.scope.reserve') }
    ];

    const budgets = [
        { key: 'all', label: t('roadmap.elixir.budget.all'), count: null },
        { key: '1', label: '1', fullLabel: t('roadmap.elixir.budget.1'), count: 1 },
        { key: '2', label: '2', fullLabel: t('roadmap.elixir.budget.2'), count: 2 },
        { key: '3', label: '3', fullLabel: t('roadmap.elixir.budget.3'), count: 3 },
        { key: '4', label: '4', fullLabel: t('roadmap.elixir.budget.4'), count: 4 }
    ];

    return `
        <div class="roadmap-card" style="padding-top: 0; display:flex; flex-direction:column; gap:16px;">
            
            <!-- Header du Module avec Filtres de Portée et de Budget -->
            <div style="display:flex; flex-direction:column; align-items:flex-start; gap:12px;">
                <div>
                    <div style="display:flex; align-items:center; gap:8px;">
                        <h3 style="font-size:24px; font-weight:normal; color:var(--text-primary); margin:0;">
                            ${t('roadmap.elixir.title')}
                        </h3>
                    </div>
                    <p style="font-size:12px; color:var(--text-grey); margin:4px 0 0 0;">
                        ${t('roadmap.elixir.desc')}
                    </p>
                </div>

                <!-- Filtres : Portée (Gauche) + Séparateur + Budget (Droite) -->
                <div style="display:flex; align-items:center; gap:12px; flex-wrap:wrap;">
                    <!-- Sélecteur de Portée : Tous vs Vitrine vs Réserve -->
                    <div class="roadmap-segmented-group">
                        ${scopes.map(s => {
        const isSelected = String(scopeFilter) === String(s.key);
        return `
                            <button data-action="set-elixir-scope"
                                    data-scope="${s.key}"
                                    type="button"
                                    class="roadmap-segmented-item ${isSelected ? 'active' : ''}">
                                <span>${s.label}</span>
                            </button>
                        `;
    }).join('')}
                    </div>

                    <!-- Séparateur vertical -->
                    <div style="width:1px; height:20px; background:var(--border-color);"></div>

                    <!-- Sélecteur de Budget d'Élixirs -->
                    <div class="roadmap-segmented-group">
                        ${budgets.map(b => {
        const isSelected = String(budgetFilter) === String(b.key);
        return `
                            <button data-action="set-elixir-budget"
                                    data-budget="${b.key}"
                                    type="button"
                                    class="roadmap-segmented-item ${isSelected ? 'active' : ''}"
                                    title="${b.fullLabel || b.label}">
                                <span>${b.label}</span>
                                ${b.count ? getFlaskSvg(11) : ''}
                            </button>
                        `;
    }).join('')}
                    </div>
                </div>
            </div>

            <!-- Grille des Recommandations de Craft : 3 colonnes x 2 lignes, dimensions strictement identiques -->
            ${recs.length === 0 ? `
                <div style="padding:24px; background:var(--shadow-subtle); border-radius:8px; color:var(--text-grey); font-size:13px; text-align:center;">
                    ${t('roadmap.elixir.empty')}
                </div>
            ` : `
                <div style="display:grid; grid-template-columns: repeat(3, minmax(0, 1fr)); grid-auto-rows: 1fr; gap:12px;">
                    ${recs.map(rec => `
                        <div style="background:${rec.isFocus ? 'rgba(59,130,246,0.08)' : 'var(--bg-panel)'}; border:${rec.isFocus ? '1px solid rgba(59,130,246,0.4)' : '1px solid rgba(255,255,255,0)'}; border-radius:10px; padding:14px; display:flex; flex-direction:column; justify-content:space-between; gap:12px; position:relative; box-sizing:border-box; min-width:0; height:100%;">
                            
                            <!-- Ligne 1 : Perso + Build + Coût Élixir -->
                            <div style="display:flex; justify-content:space-between; align-items:center; border-bottom: 1px solid var(--border-color); padding-bottom: 8px; min-height: 38px; box-sizing: border-box;">
                                <div data-action="open-character-showcase"
                                     data-char-nom="${rec.persoNom.replace(/"/g, '&quot;')}"
                                     role="button"
                                     tabindex="0"
                                     title="${t('roadmap.rankings.cardTooltip', rec.persoNom).replace(/"/g, '&quot;')}"
                                     style="display:flex; align-items:center; gap:8px; min-width:0; flex:1; cursor:pointer;">
                                    <img src="${rec.persoImage}" alt="${rec.persoNom}" style="width:34px; height:34px; border-radius:6px; background:var(--shadow-subtle); flex-shrink:0; border:${rec.isFocus ? '1px solid #60a5fa' : 'none'}; object-fit:cover; pointer-events:none;" onerror="this.src='/assets/simulator/icons/icon_unknown.webp'">
                                    <div style="min-width:0; flex:1; pointer-events:none;">
                                        <div style="display:flex; align-items:center; gap:6px;">
                                            <span style="font-size:13px; font-weight:normal; color:${rec.isFocus ? '#60a5fa' : 'var(--text-primary)'}; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                                                ${rec.persoNom}
                                            </span>
                                            ${rec.isFocus ? `
                                                <span style="font-size:9px; font-weight:normal; padding:1px 6px; border-radius:4px; background:rgba(59,130,246,0.2); color:#60a5fa; border:none; flex-shrink:0; white-space:nowrap;">
                                                    ${t('roadmap.elixir.focusPriority')}
                                                </span>
                                            ` : ''}
                                        </div>
                                        <div style="font-size:10px; color:var(--text-grey); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; min-height:13px;">
                                            ${rec.buildName || '&nbsp;'}
                                        </div>
                                    </div>
                                </div>

                                <div style="display:flex; align-items:center; gap:6px; flex-shrink:0; margin-left:6px;">
                                    <!-- Badge Coût Élixirs avec SVG Minimaliste -->
                                    <span style="font-size:11px; font-weight:normal; padding:3px 8px; border-radius:6px; background:var(--shadow-subtle); color:var(--text-always-white); display:inline-flex; align-items:center; gap:4px;">
                                        <span>${rec.cost}</span>
                                        ${getFlaskSvg(12)}
                                    </span>
                                </div>
                            </div>

                            <!-- Ligne 2 : Détail du Craft Prévu (Set, Slot, Mainstat & Substats) -->
                            <div style="display:flex; flex-direction:column; gap:8px; background:var(--shadow-subtle); padding:10px; border-radius:8px; flex:1; justify-content:center;">
                                <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                                    <div style="display:flex; align-items:center; gap:8px; min-width:0; flex:1;">
                                        ${rec.pieceIcon ? `<img src="${rec.pieceIcon}" alt="${rec.setName}" style="width:28px; height:28px; border-radius:4px; background:var(--shadow-subtle); object-fit:contain; flex-shrink:0;" onerror="this.style.display='none'">` : ''}
                                        <div style="display:flex; flex-direction:column; min-width:0; flex:1;">
                                            <span style="font-size:12px; font-weight:normal; color:var(--text-primary); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                                                ${rec.slotName}
                                            </span>
                                            <span style="font-size:10px; color:var(--text-grey); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                                                ${rec.setName}
                                            </span>
                                        </div>
                                    </div>
                                    <div style="display:flex; align-items:center; gap:4px; flex-shrink:0; white-space:nowrap;">
                                        <img src="${ICON_BASE_PATH}${ICON_MAP[rec.mainStatKey] || ICON_MAP['unknown']}" style="width:14px; height:14px; flex-shrink:0;" alt="">
                                        <span style="font-size:11px; font-weight:normal; color:var(--text-primary); white-space:nowrap;">${rec.mainStatLabel}</span>
                                    </div>
                                </div>

                                <!-- Les 2 Substats Garanties -->
                                <div style="display:flex; flex-direction:column; gap:4px; font-size:11px;">
                                    <span style="color:var(--text-grey); font-size:10px;">${t('roadmap.elixir.substats')}</span>
                                    <div style="display:flex; align-items:center; gap:5px; flex-wrap:nowrap; overflow:hidden;">
                                        <span style="background:var(--status-info-bg); color:var(--status-info); padding:2px 6px; border-radius:4px; font-size:10px; font-weight:normal; display:inline-flex; align-items:center; gap:3px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; min-width:0; max-width:50%;">
                                            <img src="${ICON_BASE_PATH}${ICON_MAP[rec.chosenSub1.key] || ICON_MAP['unknown']}" style="width:10px; height:10px; flex-shrink:0;" alt="">
                                            <span style="overflow:hidden; text-overflow:ellipsis;">${rec.chosenSub1.label}</span>
                                        </span>
                                        <span style="background:var(--status-info-bg); color:var(--status-info); padding:2px 6px; border-radius:4px; font-size:10px; font-weight:normal; display:inline-flex; align-items:center; gap:3px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; min-width:0; max-width:50%;">
                                            <img src="${ICON_BASE_PATH}${ICON_MAP[rec.chosenSub2.key] || ICON_MAP['unknown']}" style="width:10px; height:10px; flex-shrink:0;" alt="">
                                            <span style="overflow:hidden; text-overflow:ellipsis;">${rec.chosenSub2.label}</span>
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <!-- Ligne 3 : Comparatif Score Actuel vs Espéré & Rentabilité -->
                            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; min-height:36px; box-sizing:border-box;">
                                <div style="display:flex; flex-direction:column; gap:2px; min-width:0;">
                                    <div style="font-size:10px; color:var(--text-grey); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                                        ${t('roadmap.elixir.currentPiece')} <span style="color:${rec.curGradeColor}; font-weight:normal;">${rec.curScore} (${rec.curGrade})</span>
                                    </div>
                                    <div style="font-size:12px; font-weight:normal; color:var(--status-success); white-space:nowrap;">
                                        ${t('roadmap.elixir.expectedGain', rec.deltaScore)}
                                    </div>
                                </div>

                                <div style="display:flex; flex-direction:column; align-items:flex-end; gap:2px; flex-shrink:0;">
                                    <span style="font-size:9px; font-weight:normal; padding:1px 6px; border-radius:4px; background:${rec.verdictBg}; color:${rec.verdictColor}; border:none; white-space:nowrap;">
                                        ${t('roadmap.elixir.verdict.' + rec.verdict)}
                                    </span>
                                    <span style="font-size:10px; color:var(--text-grey); white-space:nowrap;">
                                        ${t('roadmap.elixir.savedResin', rec.savedResin)}
                                    </span>
                                </div>
                            </div>

                        </div>
                    `).join('')}
                </div>
            `}
        </div>
    `;
}
