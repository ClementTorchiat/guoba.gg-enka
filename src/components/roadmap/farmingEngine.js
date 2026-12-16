// src/components/roadmap/farmingEngine.js
import FARMING_DOMAINS from '../../data/farming_domains.json';
import CHARACTER_MATERIALS from '../../data/character_materials.json';
import WEAPON_MATERIALS from '../../data/weapon_materials.json';
import WEAPON_NAME_MAPPING from '../../data/weapon_name_mapping.json';
import CONFIG_NAME_ALIASES_EN_TO_FR from '../../data/config_name_aliases_en_to_fr.json';
import { t, LANG } from '../../scripts/i18n.js';
import { getGenshinDayIndex, detectActiveServer } from '../../scripts/genshinTime.js';

const ICON_BASE_PATH = "/assets/simulator/icons/";

/**
 * Résout le nom localisé d'un matériau ou domaine avec repli sécurisé sur l'anglais si 'fr' est vide.
 */
export function getLocalizedItemName(nameObj, currentLang = LANG, defaultVal = '') {
    if (!nameObj) return defaultVal;
    if (typeof nameObj === 'string') return nameObj;
    const current = nameObj[currentLang];
    if (current && typeof current === 'string' && current.trim().length > 0) return current;
    const fr = nameObj.fr;
    if (fr && typeof fr === 'string' && fr.trim().length > 0) return fr;
    const en = nameObj.en;
    if (en && typeof en === 'string' && en.trim().length > 0) return en;
    return defaultVal;
}

// Table universelle officielle du coût par palier de niveau d'aptitude (2 à 10)
export const TALENT_COST_PER_LEVEL = {
    2: { teachings: 3, guides: 0, philosophies: 0, weeklyBoss: 0, crown: 0, mora: 12500 },
    3: { teachings: 0, guides: 2, philosophies: 0, weeklyBoss: 0, crown: 0, mora: 17500 },
    4: { teachings: 0, guides: 4, philosophies: 0, weeklyBoss: 0, crown: 0, mora: 25000 },
    5: { teachings: 0, guides: 6, philosophies: 0, weeklyBoss: 0, crown: 0, mora: 30000 },
    6: { teachings: 0, guides: 9, philosophies: 0, weeklyBoss: 0, crown: 0, mora: 37500 },
    7: { teachings: 0, guides: 0, philosophies: 4, weeklyBoss: 1, crown: 0, mora: 120000 },
    8: { teachings: 0, guides: 0, philosophies: 6, weeklyBoss: 1, crown: 0, mora: 260000 },
    9: { teachings: 0, guides: 0, philosophies: 12, weeklyBoss: 2, crown: 0, mora: 450000 },
    10: { teachings: 0, guides: 0, philosophies: 16, weeklyBoss: 2, crown: 1, mora: 700000 }
};

// Table universelle officielle du coût en matériaux par palier d'élévation de personnage (1 à 6)
export const CHARACTER_ASCENSION_COSTS = {
    1: { boss: 0, specialty: 3, mora: 20000 },
    2: { boss: 2, specialty: 10, mora: 40000 },
    3: { boss: 4, specialty: 20, mora: 60000 },
    4: { boss: 8, specialty: 30, mora: 80000 },
    5: { boss: 12, specialty: 45, mora: 100000 },
    6: { boss: 20, specialty: 60, mora: 120000 }
};

// Libellés standards des paliers de niveau selon l'élévation
export const ASCENSION_LEVEL_LABELS = {
    0: '1',
    1: '20/40',
    2: '40/50',
    3: '50/60',
    4: '60/70',
    5: '70/80',
    6: '80/90'
};

/**
 * Calcule les matériaux d'élévation de personnage requis de fromAsc à toAsc.
 * @param {number} fromAsc 0 à 6
 * @param {number} toAsc 1 à 6
 * @returns {{ boss: number, specialty: number, mora: number }}
 */
export function calculateCharacterAscensionCost(fromAsc = 0, toAsc = 6) {
    const cur = Math.max(0, Math.min(6, parseInt(fromAsc, 10) || 0));
    const target = Math.max(cur, Math.min(6, parseInt(toAsc, 10) || 6));

    const cost = { boss: 0, specialty: 0, mora: 0 };
    if (cur >= target) return cost;

    for (let asc = cur + 1; asc <= target; asc++) {
        const step = CHARACTER_ASCENSION_COSTS[asc];
        if (step) {
            cost.boss += step.boss;
            cost.specialty += step.specialty;
            cost.mora += step.mora;
        }
    }
    return cost;
}

// Table universelle des matériaux requis par palier d'élévation d'arme (selon rareté 3★, 4★, 5★)
export const WEAPON_ASCENSION_COSTS = {
    5: {
        1: { green: 5, blue: 0, purple: 0, gold: 0, mora: 10000 },
        2: { green: 0, blue: 5, purple: 0, gold: 0, mora: 20000 },
        3: { green: 0, blue: 9, purple: 0, gold: 0, mora: 30000 },
        4: { green: 0, blue: 0, purple: 5, gold: 0, mora: 45000 },
        5: { green: 0, blue: 0, purple: 9, gold: 0, mora: 55000 },
        6: { green: 0, blue: 0, purple: 0, gold: 6, mora: 65000 }
    },
    4: {
        1: { green: 3, blue: 0, purple: 0, gold: 0, mora: 5000 },
        2: { green: 0, blue: 3, purple: 0, gold: 0, mora: 15000 },
        3: { green: 0, blue: 6, purple: 0, gold: 0, mora: 20000 },
        4: { green: 0, blue: 0, purple: 3, gold: 0, mora: 30000 },
        5: { green: 0, blue: 0, purple: 6, gold: 0, mora: 35000 },
        6: { green: 0, blue: 0, purple: 0, gold: 4, mora: 45000 }
    },
    3: {
        1: { green: 2, blue: 0, purple: 0, gold: 0, mora: 5000 },
        2: { green: 0, blue: 2, purple: 0, gold: 0, mora: 10000 },
        3: { green: 0, blue: 4, purple: 0, gold: 0, mora: 15000 },
        4: { green: 0, blue: 0, purple: 2, gold: 0, mora: 20000 },
        5: { green: 0, blue: 0, purple: 4, gold: 0, mora: 25000 },
        6: { green: 0, blue: 0, purple: 0, gold: 3, mora: 30000 }
    }
};

// Indexation rapide des 24 rotations de livres et 24 rotations d'armes
const DOMAIN_BY_ID_MAP = {};
const BOOK_ROTATION_MAP = {};
const WEAPON_ROTATION_MAP = {};

if (Array.isArray(FARMING_DOMAINS)) {
    FARMING_DOMAINS.forEach(dom => {
        DOMAIN_BY_ID_MAP[dom.id] = dom;
        if (Array.isArray(dom.rotations)) {
            dom.rotations.forEach(rot => {
                const entry = {
                    domainId: dom.id,
                    domainName: dom.name,
                    region: dom.region,
                    category: dom.category,
                    days: rot.days || [],
                    name: rot.name,
                    items: rot.items
                };
                if (dom.category === 'weapon') {
                    WEAPON_ROTATION_MAP[rot.itemKey] = entry;
                } else {
                    BOOK_ROTATION_MAP[rot.itemKey] = entry;
                }
            });
        }
    });
}

// Table inverse des alias FR -> EN
const ALIASES_FR_TO_EN = {};
if (CONFIG_NAME_ALIASES_EN_TO_FR) {
    for (const [en, fr] of Object.entries(CONFIG_NAME_ALIASES_EN_TO_FR)) {
        ALIASES_FR_TO_EN[fr] = en;
        ALIASES_FR_TO_EN[fr.replace(/ /g, '_')] = en;
    }
}

/**
 * Résout les métadonnées de matériaux d'un personnage à partir de son nom.
 * @param {string} charNom 
 * @returns {Object|null}
 */
export function resolveCharacterMaterials(charNom) {
    if (!charNom) return null;

    // 1. Clé exacte
    if (CHARACTER_MATERIALS[charNom]) return CHARACTER_MATERIALS[charNom];

    // 2. Remplacement des espaces par underscores
    const withUnderscore = charNom.replace(/ /g, '_');
    if (CHARACTER_MATERIALS[withUnderscore]) return CHARACTER_MATERIALS[withUnderscore];

    // 3. Traduction inverse FR -> EN
    const enName = ALIASES_FR_TO_EN[charNom] || ALIASES_FR_TO_EN[withUnderscore];
    if (enName) {
        if (CHARACTER_MATERIALS[enName]) return CHARACTER_MATERIALS[enName];
        const enUnderscore = enName.replace(/ /g, '_');
        if (CHARACTER_MATERIALS[enUnderscore]) return CHARACTER_MATERIALS[enUnderscore];
    }

    // 4. Recherche insensible à la casse / normalisée
    const norm = charNom.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
    for (const [key, data] of Object.entries(CHARACTER_MATERIALS)) {
        const keyNorm = key.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
        if (keyNorm === norm) return data;
    }

    return null;
}

/**
 * Récupère les données complètes de rotation et domaine pour une clé de livre donnée.
 * @param {string} bookKey 
 * @returns {Object|null}
 */
export function resolveBookRotation(bookKey) {
    if (!bookKey) return null;
    return BOOK_ROTATION_MAP[bookKey] || null;
}

/**
 * Résout les métadonnées d'une arme à partir de sa clé PascalCase ou de son nom localisé.
 * @param {string} keyOrName 
 * @returns {Object|null}
 */
export function resolveWeaponMaterials(keyOrName) {
    if (!keyOrName) return null;
    if (WEAPON_MATERIALS && WEAPON_MATERIALS[keyOrName]) return WEAPON_MATERIALS[keyOrName];
    if (WEAPON_NAME_MAPPING && WEAPON_NAME_MAPPING[keyOrName]) {
        const mapped = WEAPON_NAME_MAPPING[keyOrName];
        if (WEAPON_MATERIALS && WEAPON_MATERIALS[mapped]) return WEAPON_MATERIALS[mapped];
    }
    const norm = String(keyOrName).replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
    if (WEAPON_MATERIALS) {
        for (const [k, v] of Object.entries(WEAPON_MATERIALS)) {
            if (k.toLowerCase() === norm) return v;
        }
    }
    return null;
}

/**
 * Récupère les données complètes de rotation et domaine pour une clé de matériau d'arme donnée.
 * @param {string} matKey 
 * @returns {Object|null}
 */
export function resolveWeaponRotation(matKey) {
    if (!matKey) return null;
    return WEAPON_ROTATION_MAP[matKey] || null;
}

/**
 * Calcule les matériaux d'arme requis de l'élévation curAsc à tgtAsc.
 * @param {number} rarity 3, 4 ou 5
 * @param {number} fromAsc 0 à 6
 * @param {number} toAsc 1 à 6
 * @returns {Object}
 */
export function calculateWeaponCost(rarity = 4, fromAsc = 0, toAsc = 6) {
    const star = [3, 4, 5].includes(parseInt(rarity, 10)) ? parseInt(rarity, 10) : 4;
    const curAsc = Math.max(0, Math.min(6, parseInt(fromAsc, 10) || 0));
    const tgtAsc = Math.max(curAsc, Math.min(6, parseInt(toAsc, 10) || 6));

    const cost = {
        green: 0,
        blue: 0,
        purple: 0,
        gold: 0,
        mora: 0,
        estimatedResin: 0,
        estimatedRuns: 0
    };

    if (curAsc >= tgtAsc) return cost;

    const table = WEAPON_ASCENSION_COSTS[star];
    for (let asc = curAsc + 1; asc <= tgtAsc; asc++) {
        const step = table[asc];
        if (step) {
            cost.green += step.green;
            cost.blue += step.blue;
            cost.purple += step.purple;
            cost.gold += step.gold;
            cost.mora += step.mora;
        }
    }

    // Equivalent vert (3:1 pour chaque rang)
    const greenEq = cost.green + (cost.blue * 3) + (cost.purple * 9) + (cost.gold * 27);
    // Moyenne ~16.7 équivalents verts par run de 20 résines
    cost.estimatedRuns = Math.ceil(greenEq / 16.7);
    cost.estimatedResin = cost.estimatedRuns * 20;

    return cost;
}

/**
 * Analyse l'arme d'un personnage et détermine si elle nécessite des matériaux de donjon.
 * @param {Object} perso 
 * @returns {Object|null}
 */
export function getWeaponFarmingNeeds(perso) {
    if (!perso || !perso.weapon) return null;

    const w = perso.weapon;
    const wLvl = Number(w.level) || 1;
    let wAsc = w.ascension !== undefined ? Number(w.ascension) : (w.promoteLevel !== undefined ? Number(w.promoteLevel) : undefined);

    if (wAsc === undefined) {
        if (wLvl >= 80) wAsc = 6;
        else if (wLvl >= 70) wAsc = 5;
        else if (wLvl >= 60) wAsc = 4;
        else if (wLvl >= 50) wAsc = 3;
        else if (wLvl >= 40) wAsc = 2;
        else if (wLvl >= 20) wAsc = 1;
        else wAsc = 0;
    }

    // Une arme est considérée terminée si elle est niveau 90 ou (niveau >= 80 avec ascension 6)
    const isMaxed = (wLvl >= 90) || (wLvl >= 80 && wAsc >= 6);
    if (isMaxed) return null;

    const keyOrName = w.key || w.name;
    const weaponMats = resolveWeaponMaterials(keyOrName) || {};
    const rarity = weaponMats.rarity || w.stars || w.rankLevel || 4;
    const weaponRotation = resolveWeaponRotation(weaponMats.materialKey);

    const totalCost = calculateWeaponCost(rarity, wAsc, 6);

    return {
        type: 'weapon',
        charNom: perso.nom,
        charAvatar: perso.image ? perso.image.replace(/_Side_/g, '_').replace(/Side_/g, '') : '',
        weaponObj: w,
        weaponKey: w.key || w.name,
        weaponName: w.name || w.key || 'Arme',
        weaponIcon: w.icon || `${ICON_BASE_PATH}icon_weapon.svg`,
        rarity,
        currentLvl: wLvl,
        currentAsc: wAsc,
        targetLvl: 90,
        targetAsc: 6,
        weaponRotation,
        weaponMaterials: weaponMats,
        totalCost
    };
}

/**
 * Calcule les matériaux exacts requis pour faire progresser une aptitude de fromLvl à toLvl.
 * @param {number} fromLvl 
 * @param {number} toLvl 
 * @returns {Object}
 */
export function calculateTalentCost(fromLvl, toLvl) {
    const cur = Math.max(1, parseInt(fromLvl, 10) || 1);
    const target = Math.min(10, parseInt(toLvl, 10) || 1);

    const cost = {
        teachings: 0,
        guides: 0,
        philosophies: 0,
        weeklyBoss: 0,
        crown: 0,
        mora: 0,
        equivalentPhilosophies: 0,
        estimatedResin: 0,
        estimatedRuns: 0
    };

    if (cur >= target) return cost;

    for (let lvl = cur + 1; lvl <= target; lvl++) {
        const step = TALENT_COST_PER_LEVEL[lvl];
        if (step) {
            cost.teachings += step.teachings;
            cost.guides += step.guides;
            cost.philosophies += step.philosophies;
            cost.weeklyBoss += step.weeklyBoss;
            cost.crown += step.crown;
            cost.mora += step.mora;
        }
    }

    const eqPhil = cost.philosophies + (cost.guides / 3) + (cost.teachings / 9);
    cost.equivalentPhilosophies = Math.round(eqPhil * 10) / 10;
    cost.estimatedResin = Math.ceil(eqPhil * 18);
    cost.estimatedRuns = Math.ceil(cost.estimatedResin / 20);

    return cost;
}

/**
 * Retourne le palier d'élévation minimal requis pour atteindre un niveau de talent donné.
 * @param {number} talentLvl 
 * @returns {{ asc: number, minCharLvl: number, label: string }}
 */
export function getRequiredAscensionForTalentLevel(talentLvl) {
    const target = parseInt(talentLvl, 10) || 1;
    if (target <= 1) return { asc: 0, minCharLvl: 1, label: ASCENSION_LEVEL_LABELS[0] };
    if (target <= 2) return { asc: 2, minCharLvl: 40, label: ASCENSION_LEVEL_LABELS[2] };
    if (target <= 4) return { asc: 3, minCharLvl: 50, label: ASCENSION_LEVEL_LABELS[3] };
    if (target <= 6) return { asc: 4, minCharLvl: 60, label: ASCENSION_LEVEL_LABELS[4] };
    if (target <= 8) return { asc: 5, minCharLvl: 70, label: ASCENSION_LEVEL_LABELS[5] };
    return { asc: 6, minCharLvl: 80, label: ASCENSION_LEVEL_LABELS[6] };
}

/**
 * Retourne le niveau d'aptitude maximal déblocable pour une phase d'élévation donnée (0 à 6).
 * @param {number} ascension 
 * @returns {number}
 */
export function getMaxTalentLevelForAscension(ascension) {
    const asc = Math.max(0, Math.min(6, parseInt(ascension, 10) || 0));
    if (asc < 2) return 1;
    if (asc === 2) return 2;
    if (asc === 3) return 4;
    if (asc === 4) return 6;
    if (asc === 5) return 8;
    return 10;
}

/**
 * Détermine si un personnage porte un set d'artéfacts optimal (4p ou 2p+2p présent dans bestSets/goodSets).
 * @param {Object} perso
 * @param {Object} config
 * @returns {boolean}
 */
export function hasOptimalArtifactSet(perso, config = {}) {
    if (!perso) return false;
    const setsCounter = perso.setsCounter || {};
    const allRecommended = [...(config?.bestSets || []), ...(config?.goodSets || [])];
    if (allRecommended.length === 0) {
        return Object.values(setsCounter).some(count => count >= 4);
    }

    const matchesEntry = (key, count) => allRecommended.some(entry => entry === `${key}:${count}` || entry === key);
    const active4pKeys = Object.keys(setsCounter).filter(k => setsCounter[k] >= 4);
    if (active4pKeys.some(k => matchesEntry(k, 4))) {
        return true;
    }

    const active2pKeys = Object.keys(setsCounter).filter(k => setsCounter[k] >= 2 && setsCounter[k] < 4);
    if (active2pKeys.length >= 2 && active2pKeys.every(k => matchesEntry(k, 2))) {
        return true;
    }

    return false;
}

/**
 * Détermine l'élévation réelle ou estimée du personnage (0 à 6) avec repli sécurisé sur son niveau.
 * @param {Object} perso 
 * @returns {number}
 */
export function getCharacterAscension(perso) {
    if (!perso) return 0;
    const rawAsc = perso.ascension !== undefined ? Number(perso.ascension) : (perso.promoteLevel !== undefined ? Number(perso.promoteLevel) : undefined);
    const lvl = Number(perso.level) || 1;

    if (rawAsc !== undefined && !isNaN(rawAsc) && rawAsc > 0) {
        return Math.min(6, Math.max(0, rawAsc));
    }
    // Repli logique basé sur le niveau du personnage si ascension absente
    if (lvl > 80) return 6;
    if (lvl >= 80 && rawAsc === 6) return 6;
    if (lvl >= 71) return 5;
    if (lvl >= 61) return 4;
    if (lvl >= 51) return 3;
    if (lvl >= 41) return 2;
    if (lvl >= 21) return 1;
    return (rawAsc !== undefined && !isNaN(rawAsc)) ? rawAsc : 0;
}

/**
 * Détermine l'élévation recommandée pour un personnage selon ses aptitudes cibles,
 * ses scalers de statistiques (PV, DÉF, EM) et son rôle dans la meta.
 * @param {Object} perso
 * @param {Object} config
 * @param {Object} targets { auto, skill, burst }
 * @returns {{ targetAsc: number, targetLvlLabel: string, reason: string }}
 */
export function getRecommendedCharacterAscension(perso, config = {}, targets = {}) {
    if (!perso) return { targetAsc: 6, targetLvlLabel: '80/90', reason: 'default' };

    // 1. Dérogation explicite dans la configuration du personnage (JSON)
    const explicitAsc = config.recommendedAscension ?? config.recommendedAsc ?? config.targetAsc;
    if (typeof explicitAsc === 'number' && explicitAsc >= 1 && explicitAsc <= 6) {
        return {
            targetAsc: explicitAsc,
            targetLvlLabel: ASCENSION_LEVEL_LABELS[explicitAsc] || '80/90',
            reason: 'explicit_config'
        };
    }
    const explicitLvl = config.recommendedLevel ?? config.recommendedLvl ?? config.targetLevel;
    if (typeof explicitLvl === 'number') {
        if (explicitLvl > 80) return { targetAsc: 6, targetLvlLabel: '80/90', reason: 'explicit_config' };
        if (explicitLvl > 70) return { targetAsc: 5, targetLvlLabel: '70/80', reason: 'explicit_config' };
        if (explicitLvl > 60) return { targetAsc: 4, targetLvlLabel: '60/70', reason: 'explicit_config' };
    }

    // 2. Base déduite des aptitudes cibles (plancher minimum universel = Ascension 4 pour le passif A4)
    const maxTargetTalent = Math.max(
        Number(targets?.auto) || 1,
        Number(targets?.skill) || 1,
        Number(targets?.burst) || 1
    );

    let targetAsc = 4; // Minimum 60/70 pour débloquer le passif A4
    let reason = 'support_a4';

    if (maxTargetTalent >= 9) {
        targetAsc = 6;
        reason = 'talents_high';
    } else if (maxTargetTalent >= 7) {
        targetAsc = 5;
        reason = 'talents_mid';
    }

    // Si l'élévation 6 est déjà requise par les aptitudes, nul besoin de tester les scalings
    if (targetAsc >= 6) {
        return {
            targetAsc: 6,
            targetLvlLabel: ASCENSION_LEVEL_LABELS[6],
            reason
        };
    }

    // 3. Détection des cas justifiant le palier 6 (80/90) indépendamment des aptitudes
    const weights = config.weights || {};
    const element = (perso.element || '').toLowerCase();
    const charNom = (perso.nom || '').trim().toLowerCase();

    // a. Buffers d'ATQ de base brute (Bennett, Sara dont le buff dépend strictement de l'ATQ de base)
    if (charNom.includes('bennett') || charNom.includes('sara')) {
        return {
            targetAsc: 6,
            targetLvlLabel: ASCENSION_LEVEL_LABELS[6],
            reason: 'base_atk_buffer'
        };
    }

    // b. Scalers PV & DÉF (le gain de base profite grandement de l'élévation 6)
    const hpWeight = Math.max(Number(weights.hp_) || 0, Number(weights.hp) || 0);
    const defWeight = Math.max(Number(weights.def_) || 0, Number(weights.def) || 0);
    if (hpWeight >= 0.6 || defWeight >= 0.6) {
        return {
            targetAsc: 6,
            targetLvlLabel: ASCENSION_LEVEL_LABELS[6],
            reason: 'hp_or_def_scaler'
        };
    }

    // c. Réactions transformatives & EM (Swirl Anemo, Hyperbloom / Burgeon triggers)
    const emWeight = Number(weights.eleMas) || 0;
    if (element === 'anemo' && emWeight >= 0.4) {
        return {
            targetAsc: 6,
            targetLvlLabel: ASCENSION_LEVEL_LABELS[6],
            reason: 'anemo_swirl'
        };
    } else if (['electro', 'pyro', 'dendro'].includes(element) && emWeight >= 0.6) {
        return {
            targetAsc: 6,
            targetLvlLabel: ASCENSION_LEVEL_LABELS[6],
            reason: 'transformative_reaction'
        };
    }

    // d. Personnages incontournables nécessitant le palier max pour les réactions ou passifs même avec aptitudes basses
    const LEVEL_90_PRIORITY_NAMES = [
        'kazuha', 'sucrose', 'venti',
        'shinobu', 'nilou', 'nahida', 'alhaitham', 'cyno', 'tighnari'
    ];
    if (LEVEL_90_PRIORITY_NAMES.some(n => charNom.includes(n))) {
        return {
            targetAsc: 6,
            targetLvlLabel: ASCENSION_LEVEL_LABELS[6],
            reason: 'meta_level90_synergy'
        };
    }

    return {
        targetAsc,
        targetLvlLabel: ASCENSION_LEVEL_LABELS[targetAsc] || '70/80',
        reason
    };
}

/**
 * Analyse un personnage et détermine l'ensemble de ses besoins en aptitudes et en élévation.
 * @param {Object} perso 
 * @returns {Object|null}
 */
export function getCharacterFarmingNeeds(perso) {
    if (!perso) return null;

    const charNom = perso.nom || '';
    const config = perso.activeBuild ? { ...perso.charConfig, ...perso.activeBuild } : (perso.charConfig || {});
    const matData = resolveCharacterMaterials(charNom) || {};
    const bookRotation = resolveBookRotation(matData.talentBookKey);

    const targets = (config.talents && typeof config.talents.auto === 'number')
        ? config.talents
        : (config.talents?.target || config.talents || { auto: 1, skill: 8, burst: 8 });

    const keyMap = ['auto', 'skill', 'burst'];
    const talentGaps = [];

    const totalCost = {
        teachings: 0,
        guides: 0,
        philosophies: 0,
        weeklyBoss: 0,
        crown: 0,
        mora: 0,
        estimatedResin: 0,
        estimatedRuns: 0
    };

    const pLvl = perso.level || 1;
    const pAsc = getCharacterAscension(perso);
    const maxTalentPossibleNow = getMaxTalentLevelForAscension(pAsc);

    keyMap.forEach((key, index) => {
        let currentLvl = 1;
        let talentIcon = null;

        if (Array.isArray(perso.talents) && perso.talents[index]) {
            currentLvl = Number(perso.talents[index].level) || 1;
            talentIcon = perso.talents[index].icon || null;
        } else if (perso.talents && typeof perso.talents[key] === 'number') {
            currentLvl = Number(perso.talents[key]) || 1;
        } else if (Array.isArray(perso.skills) && perso.skills[index]) {
            currentLvl = Number(perso.skills[index].level) || 1;
            talentIcon = perso.skills[index].icon || null;
        }

        const targetLvl = targets[key] || 1;

        if (targetLvl > 1 && currentLvl < targetLvl) {
            const stepCost = calculateTalentCost(currentLvl, targetLvl);

            totalCost.teachings += stepCost.teachings;
            totalCost.guides += stepCost.guides;
            totalCost.philosophies += stepCost.philosophies;
            totalCost.weeklyBoss += stepCost.weeklyBoss;
            totalCost.crown += stepCost.crown;
            totalCost.mora += stepCost.mora;

            const talentLabel = t(`talents.${key}`) || t(`ui.talent.${key}`) || t(`advice.talent.${key}`) || key;
            const req = getRequiredAscensionForTalentLevel(targetLvl);
            const isLocked = (pAsc < req.asc);
            const canProgressPartially = (currentLvl < maxTalentPossibleNow && isLocked);
            const fullyLocked = (currentLvl >= maxTalentPossibleNow && isLocked);

            talentGaps.push({
                talentIndex: index,
                talentKey: key,
                talentLabel,
                talentIcon,
                currentLvl,
                targetLvl,
                cost: stepCost,
                requiredAsc: req.asc,
                requiredCharLvl: req.minCharLvl,
                requiredCharLvlLabel: req.label,
                isLocked,
                canProgressPartially,
                fullyLocked
            });
        }
    });

    const eqPhil = totalCost.philosophies + (totalCost.guides / 3) + (totalCost.teachings / 9);
    totalCost.estimatedResin = Math.ceil(eqPhil * 18);
    totalCost.estimatedRuns = Math.ceil(totalCost.estimatedResin / 20);

    const hasLockedTalents = talentGaps.some(g => g.isLocked);
    const allTalentsFullyLocked = (talentGaps.length > 0 && talentGaps.every(g => g.fullyLocked));
    const maxRequiredAsc = talentGaps.reduce((max, g) => Math.max(max, g.requiredAsc || 0), 0);
    const maxRequiredAscLabel = ASCENSION_LEVEL_LABELS[maxRequiredAsc] || '80/90';

    const { targetAsc, targetLvlLabel, reason: targetReason } = getRecommendedCharacterAscension(perso, config, targets);
    const recommendedAscensionCost = calculateCharacterAscensionCost(pAsc, targetAsc);
    const fullAscensionCost = calculateCharacterAscensionCost(pAsc, 6);
    const ascensionCost = hasLockedTalents ? calculateCharacterAscensionCost(pAsc, maxRequiredAsc) : { boss: 0, specialty: 0, mora: 0 };

    // Un personnage nécessite une élévation s'il n'a pas encore atteint son palier cible recommandé
    const needsAscension = (pAsc < targetAsc);
    const hasTalentNeeds = (talentGaps.length > 0 && bookRotation !== null);

    return {
        type: 'character',
        persoId: perso.id || perso.avatarId || null,
        skillDepotId: perso.skillDepotId || null,
        charNom,
        charAvatar: perso.image ? perso.image.replace(/_Side_/g, '_').replace(/Side_/g, '') : '',
        element: perso.element || '',
        bookRotation,
        weeklyBoss: matData.weeklyBoss || null,
        worldBoss: matData.worldBoss || null,
        specialty: matData.specialty || null,
        commonMat: matData.commonMat || null,
        talentGaps,
        totalCost,
        hasTalentNeeds,
        needsAscension,
        currentLvl: pLvl,
        currentAsc: pAsc,
        targetAsc,
        targetLvlLabel,
        targetReason,
        maxTalentPossibleNow,
        hasLockedTalents,
        allTalentsFullyLocked,
        maxRequiredAsc,
        maxRequiredAscLabel,
        ascensionCost,
        recommendedAscensionCost,
        fullAscensionCost
    };
}

/**
 * Construit la feuille de route hebdomadaire complète (du Lundi au Dimanche) pour les aptitudes et les armes.
 * @param {Array} characters 
 * @param {string|null} focusCharNom 
 * @param {string} categoryFilter 'all' | 'talents' | 'weapons'
 * @returns {Object}
 */
export function getWeeklyFarmingSchedule(characters = [], focusCharNom = null, categoryFilter = 'all', serverKey = null) {
    const activeServer = serverKey || detectActiveServer();
    const todayIndex = getGenshinDayIndex(activeServer);

    const DAY_NAMES = {
        fr: ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'],
        en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
    };
    const currentLang = (LANG === 'en') ? 'en' : 'fr';

    // 1. Analyse des aptitudes des personnages
    const analyzedChars = (characters || []).map(p => {
        const needs = getCharacterFarmingNeeds(p);
        if (needs) {
            needs.isFocus = focusCharNom ? (p.nom === focusCharNom) : false;
        }
        return needs;
    }).filter(Boolean);

    const charactersWithTalentNeeds = analyzedChars.filter(p => {
        if (focusCharNom) return p.isFocus && p.hasTalentNeeds;
        return p.hasTalentNeeds;
    });

    const charactersNeedingAscension = analyzedChars.filter(p => {
        if (focusCharNom) return p.isFocus && p.needsAscension;
        return p.needsAscension;
    });

    // 2. Analyse des armes équipées
    const analyzedWeapons = (characters || []).map(p => {
        const needs = getWeaponFarmingNeeds(p);
        if (needs) {
            needs.isFocus = focusCharNom ? (p.nom === focusCharNom) : false;
        }
        return needs;
    }).filter(Boolean);

    const weaponsWithNeeds = analyzedWeapons.filter(w => {
        if (focusCharNom) return w.isFocus;
        return true;
    });

    // 3. Structure des 7 jours (0 à 6)
    const scheduleByDay = [0, 1, 2, 3, 4, 5, 6].map(dayIdx => {
        const isToday = (dayIdx === todayIndex);
        const dayLabel = DAY_NAMES[currentLang][dayIdx];
        const isSunday = (dayIdx === 0);

        // Personnages d'aptitudes pour ce jour
        let charsForDay = [];
        if (isSunday) {
            charsForDay = charactersWithTalentNeeds;
        } else {
            charsForDay = charactersWithTalentNeeds.filter(p => {
                const days = p.bookRotation?.days || [];
                return days.includes(dayIdx);
            });
        }

        // Armes pour ce jour
        let weaponsForDay = [];
        if (isSunday) {
            weaponsForDay = weaponsWithNeeds;
        } else {
            weaponsForDay = weaponsWithNeeds.filter(w => {
                const days = w.weaponRotation?.days || [];
                return days.includes(dayIdx);
            });
        }

        // Regroupement par domaine
        const talentDomainsMap = {};
        charsForDay.forEach(p => {
            const rot = p.bookRotation;
            if (!rot) return;
            const domId = rot.domainId;

            if (!talentDomainsMap[domId]) {
                const rawDom = DOMAIN_BY_ID_MAP[domId];
                const sundayItems = isSunday && rawDom?.rotations
                    ? rawDom.rotations.map(r => r.items?.philosophy).filter(Boolean)
                    : [];

                talentDomainsMap[domId] = {
                    domainId: domId,
                    domainName: getLocalizedItemName(rot.domainName, currentLang, domId),
                    region: getLocalizedItemName(rot.region, currentLang, ''),
                    bookName: isSunday
                        ? t('roadmap.farming.allBooksAvailable')
                        : getLocalizedItemName(rot.name, currentLang, ''),
                    category: 'talent',
                    items: rot.items || {},
                    sundayItems,
                    characters: [],
                    isSunday
                };
            }
            talentDomainsMap[domId].characters.push(p);
        });

        const weaponDomainsMap = {};
        weaponsForDay.forEach(w => {
            const rot = w.weaponRotation;
            if (!rot) return;
            const domId = rot.domainId;

            if (!weaponDomainsMap[domId]) {
                const rawDom = DOMAIN_BY_ID_MAP[domId];
                const sundayItems = isSunday && rawDom?.rotations
                    ? rawDom.rotations.map(r => r.items?.gold).filter(Boolean)
                    : [];

                weaponDomainsMap[domId] = {
                    domainId: domId,
                    domainName: getLocalizedItemName(rot.domainName, currentLang, domId),
                    region: getLocalizedItemName(rot.region, currentLang, ''),
                    bookName: isSunday
                        ? t('roadmap.farming.allMaterialsAvailable')
                        : getLocalizedItemName(rot.name, currentLang, ''),
                    category: 'weapon',
                    items: rot.items || {},
                    sundayItems,
                    weapons: [],
                    isSunday
                };
            }
            weaponDomainsMap[domId].weapons.push(w);
        });

        // Filtrage selon categoryFilter ('all', 'talents', 'weapons')
        let includedDomains = [];
        if (categoryFilter === 'weapons') {
            includedDomains = Object.values(weaponDomainsMap);
        } else if (categoryFilter === 'talents') {
            includedDomains = Object.values(talentDomainsMap);
        } else {
            includedDomains = [...Object.values(talentDomainsMap), ...Object.values(weaponDomainsMap)];
        }

        let dayTotalResin = 0;
        let dayTotalMora = 0;

        if (categoryFilter !== 'weapons') {
            charsForDay.forEach(p => {
                dayTotalResin += p.totalCost?.estimatedResin || 0;
                dayTotalMora += p.totalCost?.mora || 0;
            });
        }
        if (categoryFilter !== 'talents') {
            weaponsForDay.forEach(w => {
                dayTotalResin += w.totalCost?.estimatedResin || 0;
                dayTotalMora += w.totalCost?.mora || 0;
            });
        }

        return {
            dayIndex: dayIdx,
            dayName: dayLabel,
            isToday,
            isSunday,
            characters: charsForDay,
            weapons: weaponsForDay,
            domains: includedDomains,
            totalResin: dayTotalResin,
            totalMora: dayTotalMora,
            runsCount: Math.ceil(dayTotalResin / 20)
        };
    });

    const weekOrdered = [
        scheduleByDay[1], // Lundi
        scheduleByDay[2], // Mardi
        scheduleByDay[3], // Mercredi
        scheduleByDay[4], // Jeudi
        scheduleByDay[5], // Vendredi
        scheduleByDay[6], // Samedi
        scheduleByDay[0]  // Dimanche
    ];

    const todaySchedule = scheduleByDay[todayIndex];

    // Totaux compte selon le filtre
    let totalAccountResin = 0;
    let totalAccountMora = 0;

    if (categoryFilter !== 'weapons') {
        charactersWithTalentNeeds.forEach(p => {
            totalAccountResin += p.totalCost?.estimatedResin || 0;
            totalAccountMora += p.totalCost?.mora || 0;
        });
    }
    if (categoryFilter !== 'talents') {
        weaponsWithNeeds.forEach(w => {
            totalAccountResin += w.totalCost?.estimatedResin || 0;
            totalAccountMora += w.totalCost?.mora || 0;
        });
    }

    return {
        todayIndex,
        todaySchedule,
        weekSchedule: weekOrdered,
        scheduleByDay,
        allCharactersWithNeeds: charactersWithTalentNeeds,
        charactersNeedingAscension,
        allWeaponsWithNeeds: weaponsWithNeeds,
        totalAccountResin,
        totalAccountMora,
        totalAccountRuns: Math.ceil(totalAccountResin / 20)
    };
}
