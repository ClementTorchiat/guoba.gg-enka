// src/scripts/teamCustomization.js
import TEAMMATE_PRESETS from '../data/teammate_presets.json';
import TEAMMATE_NAME_ALIASES from '../data/teammate_name_aliases.json';

export const CUSTOM_TEAMS_STORAGE_KEY = 'guoba_custom_teams_v1';

let memoryStore = null;
let activeTeamUid = null;

export function setActiveTeamUid(uid) {
    activeTeamUid = uid ? String(uid).trim() : null;
}

export function getActiveTeamUid() {
    if (activeTeamUid) return activeTeamUid;
    if (typeof window !== 'undefined' && window.globalPersoUid) {
        return String(window.globalPersoUid).trim();
    }
    return 'global';
}

function readCustomTeamsMap() {
    if (memoryStore !== null) return memoryStore;
    if (typeof localStorage === 'undefined') {
        memoryStore = {};
        return memoryStore;
    }
    try {
        const raw = localStorage.getItem(CUSTOM_TEAMS_STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : {};
        memoryStore = (parsed && typeof parsed === 'object') ? parsed : {};
    } catch {
        memoryStore = {};
    }
    return memoryStore;
}

function writeCustomTeamsMap(map) {
    memoryStore = map;
    if (typeof localStorage === 'undefined') return;
    try {
        localStorage.setItem(CUSTOM_TEAMS_STORAGE_KEY, JSON.stringify(map));
    } catch (e) {
        console.warn('Failed to persist custom teams:', e);
    }
}

export function resetCustomTeamsMemoryCache() {
    memoryStore = null;
    activeTeamUid = null;
}

function normalizeName(value) {
    return String(value ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[_-]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

export function getTeammateIdentityKey(mate) {
    if (!mate) return '';
    const namePart = Array.isArray(mate.name) ? mate.name.join('|') : (mate.name || '');
    const elemPart = Array.isArray(mate.element) ? mate.element.join('|') : (mate.element || '');
    return `${namePart}::${elemPart}::${mate.role || ''}`;
}

export function getTeammateFullKey(mate) {
    if (!mate) return '';
    return `${getTeammateIdentityKey(mate)}::${mate.artifact || ''}::${mate.weapon || ''}::${mate.cons || ''}`;
}

/**
 * Résout une entrée de `teamAlternatives` (clé de preset, objet `{ preset, ...overrides }`, ou objet inline).
 */
export function resolveAlternativeEntry(entry) {
    if (!entry) return null;
    if (typeof entry === 'string') {
        const preset = TEAMMATE_PRESETS[entry];
        return preset ? { ...preset, _presetKey: entry } : null;
    }
    if (typeof entry === 'object') {
        if (entry.preset && TEAMMATE_PRESETS[entry.preset]) {
            const { preset, ...overrides } = entry;
            return { ...TEAMMATE_PRESETS[preset], ...overrides, _presetKey: preset };
        }
        if (entry.name || entry.element || entry.role) {
            return { ...entry };
        }
    }
    return null;
}

function stripMateMeta(mate) {
    if (!mate || typeof mate !== 'object') return mate;
    const { alternatives, _isDefault, _defaultIndex, _key, _presetKey, ...cleanMate } = mate;
    return cleanMate;
}

export function hasSlotAlternatives(build, slotIndex) {
    if (!build || !Array.isArray(build.team)) return false;
    const slot = build.team[slotIndex];
    if (!slot) return false;
    if (Array.isArray(slot.alternatives) && slot.alternatives.length > 0) return true;
    if (Array.isArray(build.teamAlternatives) && build.teamAlternatives.length > 0) {
        if (Array.isArray(build.teamAlternatives[slotIndex])) {
            return build.teamAlternatives[slotIndex].length > 0;
        }
        return !build.teamAlternatives.some(entry => Array.isArray(entry));
    }
    return false;
}

export function hasTeamAlternatives(build) {
    if (!build || !Array.isArray(build.team)) return false;
    return build.team.some((_, idx) => hasSlotAlternatives(build, idx));
}

/**
 * Retourne le pool d'alliés autorisés pour un slot précis (allié par défaut du slot + ses alternatives résolues),
 * dans l'ordre de priorité déclaré et dédupliqué par identité complète.
 */
export function getSlotTeamPool(build, slotIndex) {
    if (!build || !Array.isArray(build.team)) return [];
    const defaultMate = build.team[slotIndex];
    if (!defaultMate) return [];

    const pool = [];
    const seen = new Set();

    const addItem = (raw, isDefault, defaultIndex = -1) => {
        const resolved = isDefault ? stripMateMeta(raw) : resolveAlternativeEntry(raw);
        if (!resolved) return;
        const clean = stripMateMeta(resolved);
        const key = getTeammateFullKey(clean);
        if (seen.has(key)) return;
        seen.add(key);
        pool.push({
            ...clean,
            _isDefault: isDefault,
            _defaultIndex: defaultIndex,
            _key: key
        });
    };

    addItem(defaultMate, true, slotIndex);

    if (Array.isArray(defaultMate.alternatives) && defaultMate.alternatives.length > 0) {
        defaultMate.alternatives.forEach(entry => addItem(entry, false, -1));
    } else if (Array.isArray(build.teamAlternatives) && build.teamAlternatives.length > 0) {
        if (Array.isArray(build.teamAlternatives[slotIndex])) {
            build.teamAlternatives[slotIndex].forEach(entry => addItem(entry, false, -1));
        } else if (!build.teamAlternatives.some(entry => Array.isArray(entry))) {
            // Rétrocompatibilité : ancien format plat `teamAlternatives` partagé sur tous les slots
            build.team.forEach((m, idx) => addItem(m, true, idx));
            build.teamAlternatives.forEach(entry => addItem(entry, false, -1));
        }
    }

    return pool;
}

/**
 * Retourne l'union dédupliquée des pools de tous les slots du build.
 */
export function getBuildTeamPool(build) {
    if (!build || !Array.isArray(build.team)) return [];
    const pool = [];
    const seen = new Set();

    build.team.forEach((_, idx) => {
        getSlotTeamPool(build, idx).forEach(item => {
            if (seen.has(item._key)) return;
            seen.add(item._key);
            pool.push(item);
        });
    });

    return pool;
}

export function getCharBuildStorageKey(persoObj, buildOverride = null, uidOverride = null) {
    const build = buildOverride || persoObj?.activeBuild;
    if (!persoObj || !build) return null;
    const uid = uidOverride ? String(uidOverride).trim() : getActiveTeamUid();
    const charId = persoObj.id || persoObj.nom || 'unknown';
    const buildKey = build.key || build.leaderboard_id || build.name?.fr || 'default';
    return `${uid}::${charId}::${buildKey}`;
}

/**
 * Retourne l'équipe effective (défaut avec éventuels overrides utilisateur),
 * sans jamais muter `build.team`.
 */
export function getEffectiveTeam(persoObj, buildOverride = null) {
    const build = buildOverride || persoObj?.activeBuild;
    if (!build || !Array.isArray(build.team)) return [];
    if (!hasTeamAlternatives(build)) return build.team;

    const storageKey = getCharBuildStorageKey(persoObj, build);
    const map = readCustomTeamsMap();
    const savedOverrides = storageKey ? map[storageKey] : null;
    if (!savedOverrides || typeof savedOverrides !== 'object') {
        return build.team.map(m => stripMateMeta(m));
    }

    return build.team.map((defaultMate, idx) => {
        const cleanDefault = stripMateMeta(defaultMate);
        const overrideKey = savedOverrides[idx];
        if (!overrideKey) return cleanDefault;
        const slotPool = getSlotTeamPool(build, idx);
        const matched = slotPool.find(item => item._key === overrideKey);
        if (!matched) return cleanDefault;
        const cleanMate = stripMateMeta(matched);
        // Conserve le slot positionnel d'origine pour les buffs directionnels (ex: TTDS -> slot 1)
        if (defaultMate.slot !== undefined && cleanMate.slot === undefined) {
            cleanMate.slot = defaultMate.slot;
        }
        return cleanMate;
    });
}

export function isSlotCustomized(persoObj, mateIndex, buildOverride = null) {
    const build = buildOverride || persoObj?.activeBuild;
    if (!build || !Array.isArray(build.team) || !hasSlotAlternatives(build, mateIndex)) return false;
    const defaultMate = build.team[mateIndex];
    if (!defaultMate) return false;
    const effective = getEffectiveTeam(persoObj, build);
    const currentMate = effective[mateIndex];
    if (!currentMate) return false;
    return getTeammateFullKey(defaultMate) !== getTeammateFullKey(currentMate);
}

export function isTeamCustomized(persoObj, buildOverride = null) {
    const build = buildOverride || persoObj?.activeBuild;
    if (!build || !Array.isArray(build.team) || !hasTeamAlternatives(build)) return false;
    return build.team.some((_, idx) => isSlotCustomized(persoObj, idx, build));
}

/**
 * Définit l'allié choisi sur le slot `mateIndex`.
 * Si le même personnage (même nom interne) est déjà présent sur un autre slot,
 * échange les 2 slots si compatible, sinon réinitialise l'autre slot vers son premier allié libre.
 */
export function setCustomTeammate(persoObj, mateIndex, candidateKey, buildOverride = null) {
    const build = buildOverride || persoObj?.activeBuild;
    if (!build || !Array.isArray(build.team) || !hasSlotAlternatives(build, mateIndex)) return false;
    if (mateIndex < 0 || mateIndex >= build.team.length) return false;

    const slotPool = getSlotTeamPool(build, mateIndex);
    const candidate = slotPool.find(item => item._key === candidateKey);
    if (!candidate) return false;

    const storageKey = getCharBuildStorageKey(persoObj, build);
    if (!storageKey) return false;

    const currentEffective = getEffectiveTeam(persoObj, build);
    const nextKeys = currentEffective.map(m => getTeammateFullKey(m));

    // Vérifier si le personnage choisi est déjà dans un autre slot (par nom interne principal)
    const candidateName = Array.isArray(candidate.name) ? candidate.name[0] : candidate.name;
    const existingIdx = candidateName
        ? currentEffective.findIndex((m, i) => {
            if (i === mateIndex) return false;
            const mName = Array.isArray(m.name) ? m.name[0] : m.name;
            return mName && mName === candidateName;
        })
        : -1;

    if (existingIdx !== -1) {
        const prevTargetKey = nextKeys[mateIndex];
        const otherPool = getSlotTeamPool(build, existingIdx);
        nextKeys[mateIndex] = candidate._key;

        if (otherPool.some(item => item._key === prevTargetKey)) {
            nextKeys[existingIdx] = prevTargetKey;
        } else {
            const occupiedNames = new Set();
            currentEffective.forEach((m, i) => {
                if (i === existingIdx) return;
                const n = i === mateIndex ? candidateName : (Array.isArray(m.name) ? m.name[0] : m.name);
                if (n) occupiedNames.add(n);
            });
            const replacement = otherPool.find(item => {
                const n = Array.isArray(item.name) ? item.name[0] : item.name;
                return !n || !occupiedNames.has(n);
            }) || otherPool[0];
            if (replacement) nextKeys[existingIdx] = replacement._key;
        }
    } else {
        nextKeys[mateIndex] = candidate._key;
    }

    const map = { ...readCustomTeamsMap() };
    const nextOverrides = {};
    let hasDiff = false;

    build.team.forEach((defMate, idx) => {
        const defKey = getTeammateFullKey(defMate);
        if (nextKeys[idx] && nextKeys[idx] !== defKey) {
            nextOverrides[idx] = nextKeys[idx];
            hasDiff = true;
        }
    });

    if (hasDiff) {
        map[storageKey] = nextOverrides;
    } else {
        delete map[storageKey];
    }

    writeCustomTeamsMap(map);
    return true;
}

export function resetCustomTeam(persoObj, buildOverride = null) {
    const build = buildOverride || persoObj?.activeBuild;
    const storageKey = getCharBuildStorageKey(persoObj, build);
    if (!storageKey) return false;
    const map = { ...readCustomTeamsMap() };
    if (map[storageKey]) {
        delete map[storageKey];
        writeCustomTeamsMap(map);
        return true;
    }
    return false;
}

function getAllNamesForInternalKey(internalName) {
    const names = new Set();
    if (!internalName) return names;
    names.add(normalizeName(internalName));
    const alias = TEAMMATE_NAME_ALIASES[internalName];
    if (alias?.fr) names.add(normalizeName(alias.fr));
    if (alias?.en) names.add(normalizeName(alias.en));
    return names;
}

/**
 * Vérifie si un coéquipier est présent dans la liste de personnages possédés (vitrine + réserve).
 */
export function isTeammateOwned(mate, ownedCharactersList = []) {
    if (!mate || !Array.isArray(ownedCharactersList) || ownedCharactersList.length === 0) return false;
    const rawNames = Array.isArray(mate.name) ? mate.name : (mate.name ? [mate.name] : []);
    if (rawNames.length === 0) return false;

    const targetNorms = new Set();
    rawNames.forEach(n => {
        getAllNamesForInternalKey(n).forEach(v => targetNorms.add(v));
    });

    const mateElem = Array.isArray(mate.element) ? mate.element[0] : mate.element;

    return ownedCharactersList.some(c => {
        if (!c) return false;
        const cNom = normalizeName(c.nom || '');
        const cImageKey = c.image
            ? normalizeName(String(c.image).split('/').pop().replace(/^UI_AvatarIcon_(Side_)?/i, '').replace(/\.png$/i, ''))
            : '';

        // Cas particulier du Voyageur : vérifier aussi l'élément
        if (rawNames.some(n => String(n).startsWith('Player'))) {
            const isTraveler = cNom.includes('voyageur') || cNom.includes('voyageuse') || cNom.includes('traveler') || cImageKey.startsWith('player');
            if (!isTraveler) return false;
            if (!mateElem) return true;
            const charElem = c.combatStats?.dmgBonusKey ? c.combatStats.dmgBonusKey.replace('_dmg_', '').toLowerCase() : '';
            return !charElem || charElem === String(mateElem).toLowerCase();
        }

        if (cNom && targetNorms.has(cNom)) return true;
        if (cImageKey && targetNorms.has(cImageKey)) return true;
        return false;
    });
}

/**
 * Remplace automatiquement les alliés non possédés par les premières alternatives possédées du slot.
 * Utilise un backtracking léger sur les slots non possédés pour éviter qu'un perso polyvalent
 * (ex: Iansan) ne bloque un autre slot qui n'a que lui en option.
 * Retourne le nombre de slots remplacés.
 */
export function adaptTeamToOwnedBox(persoObj, ownedCharactersList = [], buildOverride = null) {
    const build = buildOverride || persoObj?.activeBuild;
    if (!build || !Array.isArray(build.team) || !hasTeamAlternatives(build)) return 0;

    const effective = getEffectiveTeam(persoObj, build);
    const nextKeys = effective.map(m => getTeammateFullKey(m));

    const lockedNames = new Set();
    const unownedSlots = [];

    effective.forEach((mate, idx) => {
        const mateName = Array.isArray(mate.name) ? mate.name[0] : mate.name;
        if (isTeammateOwned(mate, ownedCharactersList) || !hasSlotAlternatives(build, idx)) {
            if (mateName) lockedNames.add(mateName);
        } else {
            unownedSlots.push(idx);
        }
    });

    if (unownedSlots.length === 0) return 0;

    // Préparer les candidats possédés (dans l'ordre de priorité du slot) pour chaque slot à adapter
    const candidatesBySlot = new Map();
    const adaptableSlots = [];

    unownedSlots.forEach(idx => {
        const slotPool = getSlotTeamPool(build, idx);
        const ownedCands = slotPool.filter(alt => {
            const altName = Array.isArray(alt.name) ? alt.name[0] : alt.name;
            return altName && !lockedNames.has(altName) && isTeammateOwned(alt, ownedCharactersList);
        });
        if (ownedCands.length > 0) {
            candidatesBySlot.set(idx, ownedCands);
            adaptableSlots.push(idx);
        } else {
            // Slot non remplaçable : verrouiller son nom actuel pour ne pas le dupliquer ailleurs
            const mateName = Array.isArray(effective[idx]?.name) ? effective[idx].name[0] : effective[idx]?.name;
            if (mateName) lockedNames.add(mateName);
        }
    });

    if (adaptableSlots.length === 0) return 0;

    // Backtracking léger (max 3 slots) : privilégie le maximum de slots couverts, puis l'ordre de priorité
    let bestAssignment = null;
    let bestCount = 0;

    const search = (depth, used, current) => {
        if (depth === adaptableSlots.length) {
            const count = current.size;
            if (count > bestCount) {
                bestCount = count;
                bestAssignment = new Map(current);
            }
            return count === adaptableSlots.length;
        }

        const slotIdx = adaptableSlots[depth];
        const cands = candidatesBySlot.get(slotIdx) || [];

        for (const cand of cands) {
            const altName = Array.isArray(cand.name) ? cand.name[0] : cand.name;
            if (used.has(altName)) continue;
            used.add(altName);
            current.set(slotIdx, cand);
            const perfect = search(depth + 1, used, current);
            if (perfect) return true;
            current.delete(slotIdx);
            used.delete(altName);
        }

        // Permet aussi de laisser ce slot inchangé si aucun candidat libre n'est compatible
        return search(depth + 1, used, current);
    };

    search(0, new Set(lockedNames), new Map());

    if (!bestAssignment || bestAssignment.size === 0) return 0;

    let replaced = 0;
    bestAssignment.forEach((chosen, idx) => {
        if (nextKeys[idx] !== chosen._key) {
            nextKeys[idx] = chosen._key;
            replaced++;
        }
    });

    if (replaced === 0) return 0;

    const storageKey = getCharBuildStorageKey(persoObj, build);
    const map = { ...readCustomTeamsMap() };
    const nextOverrides = {};
    let hasDiff = false;

    build.team.forEach((defMate, idx) => {
        const defKey = getTeammateFullKey(defMate);
        if (nextKeys[idx] && nextKeys[idx] !== defKey) {
            nextOverrides[idx] = nextKeys[idx];
            hasDiff = true;
        }
    });

    if (hasDiff) map[storageKey] = nextOverrides;
    else delete map[storageKey];

    writeCustomTeamsMap(map);
    return replaced;
}

export { TEAMMATE_PRESETS };
