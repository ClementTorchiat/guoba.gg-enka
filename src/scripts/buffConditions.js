// src/scripts/buffConditions.js
import CHARACTER_TAGS from '../data/character_tags.json';
import TEAMMATE_NAME_ALIASES from '../data/teammate_name_aliases.json';
import CONFIG_NAME_ALIASES_EN_TO_FR from '../data/config_name_aliases_en_to_fr.json';

function normalizeKey(str) {
    if (!str) return '';
    return String(str)
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-zA-Z0-9]/g, '')
        .toLowerCase();
}

// Index de résolution rapide : clé normalisée -> clé canonique de CHARACTER_TAGS
const CANONICAL_INDEX = new Map();

for (const canonicalKey of Object.keys(CHARACTER_TAGS)) {
    CANONICAL_INDEX.set(normalizeKey(canonicalKey), canonicalKey);
    if (canonicalKey.startsWith('Traveler_')) {
        const elem = canonicalKey.slice('Traveler_'.length);
        CANONICAL_INDEX.set(normalizeKey(`${elem} Traveler`), canonicalKey);
        CANONICAL_INDEX.set(normalizeKey(`Voyageur ${elem}`), canonicalKey);
        CANONICAL_INDEX.set(normalizeKey(`Voyageuse ${elem}`), canonicalKey);
    }
}

const FR_ELEMENT_SUFFIX = {
    Anemo: 'Anémo',
    Geo: 'Géo',
    Electro: 'Électro',
    Dendro: 'Dendro',
    Hydro: 'Hydro',
    Pyro: 'Pyro',
    Cryo: 'Cryo'
};

for (const [enElem, frElem] of Object.entries(FR_ELEMENT_SUFFIX)) {
    const key = `Traveler_${enElem}`;
    if (CHARACTER_TAGS[key]) {
        CANONICAL_INDEX.set(normalizeKey(`Voyageur ${frElem}`), key);
        CANONICAL_INDEX.set(normalizeKey(`Voyageuse ${frElem}`), key);
    }
}

for (const [aliasKey, aliasObj] of Object.entries(TEAMMATE_NAME_ALIASES)) {
    const candidates = [aliasKey, aliasObj?.en, aliasObj?.fr].filter(Boolean);
    let matchedCanonical = null;
    for (const c of candidates) {
        const found = CANONICAL_INDEX.get(normalizeKey(c));
        if (found) {
            matchedCanonical = found;
            break;
        }
    }
    if (matchedCanonical) {
        for (const c of candidates) {
            const norm = normalizeKey(c);
            if (!CANONICAL_INDEX.has(norm)) {
                CANONICAL_INDEX.set(norm, matchedCanonical);
            }
        }
    }
}

for (const [enName, frName] of Object.entries(CONFIG_NAME_ALIASES_EN_TO_FR)) {
    const matchedCanonical = CANONICAL_INDEX.get(normalizeKey(enName)) || CANONICAL_INDEX.get(normalizeKey(frName));
    if (matchedCanonical) {
        if (!CANONICAL_INDEX.has(normalizeKey(enName))) {
            CANONICAL_INDEX.set(normalizeKey(enName), matchedCanonical);
        }
        if (!CANONICAL_INDEX.has(normalizeKey(frName))) {
            CANONICAL_INDEX.set(normalizeKey(frName), matchedCanonical);
        }
    }
}

/**
 * Résout le nom canonique (clé de `character_tags.json`) d'un personnage à partir de n'importe quel nom FR/EN/interne.
 */
export function resolveCanonicalCharacterKey(name, element = null) {
    if (!name) return null;
    const raw = String(name).trim();
    if (!raw) return null;

    const norm = normalizeKey(raw);
    if (
        norm === 'playerboy' ||
        norm === 'playergirl' ||
        norm === 'traveler' ||
        norm === 'voyageur' ||
        norm === 'voyageuse'
    ) {
        if (element) {
            const cap = String(element).charAt(0).toUpperCase() + String(element).slice(1).toLowerCase();
            const travKey = `Traveler_${cap}`;
            if (CHARACTER_TAGS[travKey]) return travKey;
        }
        return null;
    }

    if (CHARACTER_TAGS[raw]) return raw;
    return CANONICAL_INDEX.get(norm) || null;
}

/**
 * Retourne les métadonnées (région + tags/factions) d'un personnage.
 */
export function getCharacterMeta(name, element = null) {
    const key = resolveCanonicalCharacterKey(name, element);
    if (!key || !CHARACTER_TAGS[key]) {
        return { key: null, region: null, tags: [] };
    }
    const entry = CHARACTER_TAGS[key];
    return {
        key,
        region: entry.region || null,
        tags: Array.isArray(entry.tags) ? entry.tags : []
    };
}

function getCharacterElement(persoObj) {
    if (!persoObj) return null;
    const dmgKey = persoObj.combatStats?.dmgBonusKey;
    if (typeof dmgKey === 'string' && dmgKey.endsWith('_dmg_')) {
        const el = dmgKey.replace('_dmg_', '').toLowerCase();
        if (el && el !== 'physical') return el;
    }
    if (typeof persoObj.element === 'string' && persoObj.element) {
        return persoObj.element.toLowerCase();
    }
    return null;
}

function normalizeElementList(raw) {
    if (!raw) return [];
    const arr = Array.isArray(raw) ? raw : [raw];
    return [...new Set(arr.filter(Boolean).map(e => String(e).toLowerCase()))];
}

function incrementCount(map, key) {
    if (!key) return;
    map[key] = (map[key] || 0) + 1;
}

/**
 * Construit le contexte d'équipe (éléments, régions, tags/factions, ambiguïtés) pour l'évaluation des buffs.
 */
export function buildTeamContext(persoObj, effectiveTeam = []) {
    const selfElement = getCharacterElement(persoObj);
    const selfName = persoObj?.nom || persoObj?.name || null;
    const selfMeta = getCharacterMeta(selfName, selfElement);

    const allyElementCounts = {};
    const teamElementCounts = {};
    const potentialAllyElements = new Set();

    const allyRegionCounts = {};
    const teamRegionCounts = {};
    const potentialAllyRegions = new Set();

    const allyTagCounts = {};
    const teamTagCounts = {};
    const potentialAllyTags = new Set();

    const allyCanonicalNames = new Set();
    const members = [];

    let knownAllyElementSlots = 0;
    let unknownElementSlots = 0;
    let unknownRegionSlots = 0;
    let unknownTagSlots = 0;
    let hasAmbiguousElements = false;
    let hasAmbiguousRegions = false;
    let hasAmbiguousTags = false;

    members.push({
        isSelf: true,
        element: selfElement,
        potentialElements: selfElement ? [selfElement] : [],
        ambiguousElement: !selfElement,
        region: selfMeta.region,
        potentialRegions: selfMeta.region ? [selfMeta.region] : [],
        ambiguousRegion: !selfMeta.region,
        tags: new Set(selfMeta.tags),
        potentialTags: new Set(selfMeta.tags),
        ambiguousTags: !selfMeta.key
    });

    if (selfElement) {
        incrementCount(teamElementCounts, selfElement);
    }
    if (selfMeta.region) {
        incrementCount(teamRegionCounts, selfMeta.region);
    }
    for (const tag of selfMeta.tags) {
        incrementCount(teamTagCounts, tag);
    }

    const team = Array.isArray(effectiveTeam) ? effectiveTeam : [];

    for (const mate of team) {
        if (!mate || typeof mate !== 'object') continue;

        // 1. Éléments du coéquipier
        const elems = normalizeElementList(mate.element);
        let singleElem = null;
        if (elems.length === 1) {
            singleElem = elems[0];
            knownAllyElementSlots++;
            incrementCount(allyElementCounts, singleElem);
            incrementCount(teamElementCounts, singleElem);
        } else if (elems.length > 1) {
            hasAmbiguousElements = true;
            unknownElementSlots++;
            elems.forEach(e => potentialAllyElements.add(e));
        } else {
            hasAmbiguousElements = true;
            unknownElementSlots++;
        }

        // 2. Identité / Région / Tags du coéquipier
        const rawNames = Array.isArray(mate.name)
            ? mate.name.filter(Boolean)
            : (typeof mate.name === 'string' && mate.name ? [mate.name] : []);

        let mateRegion = null;
        let matePotentialRegions = [];
        let mateAmbiguousRegion = false;
        const mateTags = new Set();
        const matePotentialTags = new Set();
        let mateAmbiguousTags = false;

        if (rawNames.length === 1) {
            const meta = getCharacterMeta(rawNames[0], singleElem);
            if (meta.key) {
                allyCanonicalNames.add(meta.key);
                if (meta.region) {
                    mateRegion = meta.region;
                    matePotentialRegions = [meta.region];
                    incrementCount(allyRegionCounts, meta.region);
                    incrementCount(teamRegionCounts, meta.region);
                } else {
                    mateAmbiguousRegion = true;
                    hasAmbiguousRegions = true;
                    unknownRegionSlots++;
                }
                for (const tag of meta.tags) {
                    mateTags.add(tag);
                    matePotentialTags.add(tag);
                    incrementCount(allyTagCounts, tag);
                    incrementCount(teamTagCounts, tag);
                }
            } else {
                mateAmbiguousRegion = true;
                mateAmbiguousTags = true;
                hasAmbiguousRegions = true;
                hasAmbiguousTags = true;
                unknownRegionSlots++;
                unknownTagSlots++;
            }
        } else if (rawNames.length > 1) {
            const metas = rawNames.map(n => getCharacterMeta(n, singleElem));
            const allResolved = metas.every(m => Boolean(m.key));

            // Région commune à toutes les options ?
            const uniqueRegions = [...new Set(metas.map(m => m.region).filter(Boolean))];
            if (allResolved && uniqueRegions.length === 1) {
                mateRegion = uniqueRegions[0];
                matePotentialRegions = [uniqueRegions[0]];
                incrementCount(allyRegionCounts, uniqueRegions[0]);
                incrementCount(teamRegionCounts, uniqueRegions[0]);
            } else {
                mateAmbiguousRegion = true;
                matePotentialRegions = allResolved ? uniqueRegions : [];
                hasAmbiguousRegions = true;
                unknownRegionSlots++;
                uniqueRegions.forEach(r => potentialAllyRegions.add(r));
            }

            // Tags : communs vs potentiels
            const allTagsUnion = new Set();
            metas.forEach(m => m.tags.forEach(t => allTagsUnion.add(t)));
            if (!allResolved) {
                mateAmbiguousTags = true;
                hasAmbiguousTags = true;
                unknownTagSlots++;
                allTagsUnion.forEach(t => {
                    matePotentialTags.add(t);
                    potentialAllyTags.add(t);
                });
            } else {
                for (const tag of allTagsUnion) {
                    const everyHasTag = metas.every(m => m.tags.includes(tag));
                    if (everyHasTag) {
                        mateTags.add(tag);
                        matePotentialTags.add(tag);
                        incrementCount(allyTagCounts, tag);
                        incrementCount(teamTagCounts, tag);
                    } else {
                        mateAmbiguousTags = true;
                        matePotentialTags.add(tag);
                        hasAmbiguousTags = true;
                        potentialAllyTags.add(tag);
                    }
                }
            }
        } else {
            // Slot flex sans nom de personnage
            mateAmbiguousRegion = true;
            mateAmbiguousTags = true;
            hasAmbiguousRegions = true;
            hasAmbiguousTags = true;
            unknownRegionSlots++;
            unknownTagSlots++;
        }

        members.push({
            isSelf: false,
            element: singleElem,
            potentialElements: elems,
            ambiguousElement: !singleElem,
            region: mateRegion,
            potentialRegions: matePotentialRegions,
            ambiguousRegion: mateAmbiguousRegion,
            tags: mateTags,
            potentialTags: matePotentialTags,
            ambiguousTags: mateAmbiguousTags
        });
    }

    const uniqueTeamElements = Object.keys(teamElementCounts);
    const sameElementAllies = selfElement ? (allyElementCounts[selfElement] || 0) : 0;
    const sameElementTeam = selfElement ? sameElementAllies + 1 : 0;
    const diffElementAllies = selfElement
        ? Math.max(0, knownAllyElementSlots - sameElementAllies)
        : 0;

    return {
        selfKey: selfMeta.key,
        selfElement,
        selfCons: Number(persoObj?.cons || 0),
        selfRegion: selfMeta.region,
        selfTags: new Set(selfMeta.tags),
        allyCount: team.length,
        allyElementCounts,
        teamElementCounts,
        potentialAllyElements,
        uniqueTeamElements,
        sameElementAllies,
        sameElementTeam,
        diffElementAllies,
        allyRegionCounts,
        teamRegionCounts,
        potentialAllyRegions,
        allyTagCounts,
        teamTagCounts,
        potentialAllyTags,
        allyCanonicalNames,
        members,
        hasAmbiguousElements,
        hasAmbiguousRegions,
        hasAmbiguousTags,
        unknownElementSlots,
        unknownRegionSlots,
        unknownTagSlots
    };
}

function checkBounds(count, cond) {
    if (cond.exact !== undefined) return count === cond.exact;
    const hasMin = cond.min !== undefined;
    const hasMax = cond.max !== undefined;
    if (!hasMin && !hasMax) return count >= 1;
    if (hasMin && count < cond.min) return false;
    if (hasMax && count > cond.max) return false;
    return true;
}

/**
 * Vérifie si un compteur garanti dans [minPossible, maxPossible] permet de trancher la condition
 * malgré d'éventuels slots ambigus. Retourne true, false, ou null (indéterminé).
 */
function checkBoundsWithUncertainty(guaranteedCount, maxAdditional, cond) {
    const minPossible = guaranteedCount;
    const maxPossible = guaranteedCount + maxAdditional;

    if (cond.exact !== undefined) {
        if (maxAdditional === 0) return guaranteedCount === cond.exact;
        if (cond.exact < minPossible || cond.exact > maxPossible) return false;
        return null;
    }

    const minReq = cond.min !== undefined ? cond.min : (cond.max === undefined ? 1 : -Infinity);
    const maxReq = cond.max !== undefined ? cond.max : Infinity;

    if (minPossible >= minReq && maxPossible <= maxReq) return true;
    if (maxPossible < minReq || minPossible > maxReq) return false;
    return null;
}

function countMatchingElements(countsObj, elementsList) {
    return elementsList.reduce((sum, el) => sum + (countsObj[el] || 0), 0);
}

/**
 * Évalue une règle déclarative `autoCondition` sur un `teamContext`.
 * Retourne :
 * - `true` si la condition est satisfaite
 * - `false` si la condition n'est pas satisfaite
 * - `null` si indéterminée (ex. slot flex ambigu) → conserver le `active` par défaut du JSON.
 */
export function evaluateAutoCondition(condition, ctx) {
    if (!condition || typeof condition !== 'object' || !ctx) return null;

    // Formes raccourcies de composition logique
    if (Array.isArray(condition.all)) {
        return evaluateAll(condition.all, ctx);
    }
    if (Array.isArray(condition.any)) {
        return evaluateAny(condition.any, ctx);
    }
    if (condition.not && typeof condition.not === 'object') {
        const inner = evaluateAutoCondition(condition.not, ctx);
        return inner === null ? null : !inner;
    }

    const type = condition.type;

    switch (type) {
        case 'all':
            return evaluateAll(condition.conditions || [], ctx);

        case 'any':
            return evaluateAny(condition.conditions || [], ctx);

        case 'not': {
            const inner = evaluateAutoCondition(condition.condition, ctx);
            return inner === null ? null : !inner;
        }

        // --- NIVEAU 1 : ÉLÉMENTS ---
        case 'selfElement': {
            const targetElems = normalizeElementList(condition.elements || condition.element);
            if (targetElems.length === 0 || !ctx.selfElement) return null;
            return targetElems.includes(ctx.selfElement);
        }

        case 'selfCons': {
            return checkBounds(ctx.selfCons, condition);
        }

        case 'hasAllyElement':
        case 'hasTeamElement': {
            const counts = type === 'hasAllyElement' ? ctx.allyElementCounts : ctx.teamElementCounts;
            const targetElems = normalizeElementList(condition.elements || condition.element);
            if (targetElems.length === 0) return null;

            const matchMode = condition.match === 'all' ? 'all' : 'any';
            const results = targetElems.map(el => {
                if ((counts[el] || 0) >= 1) return true;
                if (ctx.hasAmbiguousElements && (ctx.potentialAllyElements.size === 0 || ctx.potentialAllyElements.has(el))) {
                    return null;
                }
                return false;
            });

            if (matchMode === 'all') {
                if (results.includes(false)) return false;
                if (results.includes(null)) return null;
                return true;
            }
            if (results.includes(true)) return true;
            if (results.includes(null)) return null;
            return false;
        }

        case 'allyElementCount':
        case 'teamElementCount': {
            const counts = type === 'allyElementCount' ? ctx.allyElementCounts : ctx.teamElementCounts;
            const targetElems = normalizeElementList(condition.elements || condition.element);
            if (targetElems.length === 0) return null;
            if (type === 'teamElementCount' && !ctx.selfElement) return null;

            const guaranteed = countMatchingElements(counts, targetElems);
            const couldMatchUnknown = ctx.hasAmbiguousElements && (
                ctx.potentialAllyElements.size === 0 ||
                targetElems.some(el => ctx.potentialAllyElements.has(el))
            );
            const maxAdd = couldMatchUnknown ? ctx.unknownElementSlots : 0;
            return checkBoundsWithUncertainty(guaranteed, maxAdd, condition);
        }

        case 'uniqueElements': {
            if (!ctx.selfElement || ctx.hasAmbiguousElements) return null;
            return checkBounds(ctx.uniqueTeamElements.length, condition);
        }

        case 'sameElementAllies': {
            if (!ctx.selfElement) return null;
            const couldMatchUnknown = ctx.hasAmbiguousElements && (
                ctx.potentialAllyElements.size === 0 ||
                ctx.potentialAllyElements.has(ctx.selfElement)
            );
            const maxAdd = couldMatchUnknown ? ctx.unknownElementSlots : 0;
            return checkBoundsWithUncertainty(ctx.sameElementAllies, maxAdd, condition);
        }

        case 'sameElementTeam': {
            if (!ctx.selfElement) return null;
            const couldMatchUnknown = ctx.hasAmbiguousElements && (
                ctx.potentialAllyElements.size === 0 ||
                ctx.potentialAllyElements.has(ctx.selfElement)
            );
            const maxAdd = couldMatchUnknown ? ctx.unknownElementSlots : 0;
            return checkBoundsWithUncertainty(ctx.sameElementTeam, maxAdd, condition);
        }

        case 'diffElementAllies': {
            if (!ctx.selfElement) return null;
            const couldMatchUnknown = ctx.hasAmbiguousElements && (
                ctx.potentialAllyElements.size === 0 ||
                [...ctx.potentialAllyElements].some(el => el !== ctx.selfElement)
            );
            const maxAdd = couldMatchUnknown ? ctx.unknownElementSlots : 0;
            return checkBoundsWithUncertainty(ctx.diffElementAllies, maxAdd, condition);
        }

        // --- NIVEAU 2 : RÉGIONS & TAGS / FACTIONS ---
        case 'selfHasTag': {
            const tags = Array.isArray(condition.tags)
                ? condition.tags
                : (condition.tag ? [condition.tag] : []);
            if (tags.length === 0 || !ctx.selfKey) return null;
            return condition.match === 'all'
                ? tags.every(t => ctx.selfTags.has(t))
                : tags.some(t => ctx.selfTags.has(t));
        }

        case 'selfRegion': {
            const regions = Array.isArray(condition.regions)
                ? condition.regions
                : (condition.region ? [condition.region] : []);
            if (regions.length === 0 || !ctx.selfRegion) return null;
            return regions.includes(ctx.selfRegion);
        }

        case 'allyTagCount':
        case 'teamTagCount': {
            if (condition.excludeTag && type === 'allyTagCount') {
                const excludedTag = condition.excludeTag;
                const knownAllies = Math.max(0, ctx.allyCount - ctx.unknownTagSlots);
                const taggedAllies = ctx.allyTagCounts[excludedTag] || 0;
                const guaranteedWithoutTag = Math.max(0, knownAllies - taggedAllies);
                const couldLackTag = ctx.hasAmbiguousTags && (ctx.unknownTagSlots > 0 || ctx.potentialAllyTags.has(excludedTag));
                const maxAdd = couldLackTag ? Math.max(ctx.unknownTagSlots, ctx.potentialAllyTags.has(excludedTag) ? 1 : 0) : 0;
                return checkBoundsWithUncertainty(guaranteedWithoutTag, maxAdd, condition);
            }

            const tag = condition.tag;
            if (!tag) return null;
            if (type === 'teamTagCount' && !ctx.selfKey) return null;

            const counts = type === 'allyTagCount' ? ctx.allyTagCounts : ctx.teamTagCounts;
            const guaranteed = counts[tag] || 0;
            const couldMatchUnknown = ctx.hasAmbiguousTags && (
                ctx.unknownTagSlots > 0 || ctx.potentialAllyTags.has(tag)
            );
            const maxAdd = couldMatchUnknown ? Math.max(ctx.unknownTagSlots, ctx.potentialAllyTags.has(tag) ? 1 : 0) : 0;
            return checkBoundsWithUncertainty(guaranteed, maxAdd, condition);
        }

        case 'allyRegionCount':
        case 'teamRegionCount': {
            const counts = type === 'allyRegionCount' ? ctx.allyRegionCounts : ctx.teamRegionCounts;
            if (type === 'teamRegionCount' && !ctx.selfRegion) return null;

            if (condition.excludeRegion) {
                const excluded = condition.excludeRegion;
                const totalKnown = Object.entries(counts)
                    .filter(([reg]) => reg !== excluded)
                    .reduce((s, [, c]) => s + c, 0);
                const maxAdd = ctx.hasAmbiguousRegions ? ctx.unknownRegionSlots : 0;
                return checkBoundsWithUncertainty(totalKnown, maxAdd, condition);
            }

            const regions = Array.isArray(condition.regions)
                ? condition.regions
                : (condition.region ? [condition.region] : []);
            if (regions.length === 0) return null;

            const guaranteed = regions.reduce((sum, r) => sum + (counts[r] || 0), 0);
            const couldMatchUnknown = ctx.hasAmbiguousRegions && (
                ctx.potentialAllyRegions.size === 0 ||
                regions.some(r => ctx.potentialAllyRegions.has(r))
            );
            const maxAdd = couldMatchUnknown ? ctx.unknownRegionSlots : 0;
            return checkBoundsWithUncertainty(guaranteed, maxAdd, condition);
        }

        case 'hasTeammate': {
            const rawNames = Array.isArray(condition.names)
                ? condition.names
                : (condition.name ? [condition.name] : []);
            if (rawNames.length === 0) return null;
            const canonicalTargets = rawNames
                .map(n => resolveCanonicalCharacterKey(n))
                .filter(Boolean);
            if (canonicalTargets.length === 0) return null;
            const matchMode = condition.match === 'all' ? 'all' : 'any';
            return matchMode === 'all'
                ? canonicalTargets.every(k => ctx.allyCanonicalNames.has(k))
                : canonicalTargets.some(k => ctx.allyCanonicalNames.has(k));
        }

        case 'teamMemberMatchCount': {
            const includeSelf = condition.includeSelf !== false;
            const criteria = Array.isArray(condition.anyOf) ? condition.anyOf : [];
            if (criteria.length === 0 || !Array.isArray(ctx.members)) return null;

            const evalMemberCriterion = (member, crit) => {
                if (crit.region) {
                    if (member.region) return member.region === crit.region;
                    if (member.ambiguousRegion) {
                        if (member.potentialRegions.length > 0 && !member.potentialRegions.includes(crit.region)) {
                            return false;
                        }
                        return null;
                    }
                    return false;
                }
                if (crit.tag) {
                    if (member.tags.has(crit.tag)) return true;
                    if (member.ambiguousTags) {
                        if (member.potentialTags.size > 0 && !member.potentialTags.has(crit.tag)) {
                            return false;
                        }
                        return null;
                    }
                    return false;
                }
                if (crit.diffElementFromSelf) {
                    if (!ctx.selfElement) return null;
                    if (member.isSelf) return false;
                    if (member.element) return member.element !== ctx.selfElement;
                    if (member.ambiguousElement) {
                        if (member.potentialElements.length > 0 && member.potentialElements.every(e => e !== ctx.selfElement)) {
                            return true;
                        }
                        return null;
                    }
                    return false;
                }
                if (crit.element) {
                    const target = String(crit.element).toLowerCase();
                    if (member.element) return member.element === target;
                    if (member.ambiguousElement) {
                        if (member.potentialElements.length > 0 && !member.potentialElements.includes(target)) {
                            return false;
                        }
                        return null;
                    }
                    return false;
                }
                return false;
            };

            let guaranteed = 0;
            let uncertain = 0;

            for (const member of ctx.members) {
                if (!includeSelf && member.isSelf) continue;
                const resList = criteria.map(c => evalMemberCriterion(member, c));
                if (resList.includes(true)) guaranteed++;
                else if (resList.includes(null)) uncertain++;
            }

            return checkBoundsWithUncertainty(guaranteed, uncertain, condition);
        }

        default:
            return null;
    }
}

function evaluateAll(conditions, ctx) {
    if (!Array.isArray(conditions) || conditions.length === 0) return null;
    let hasUnknown = false;
    for (const c of conditions) {
        const res = evaluateAutoCondition(c, ctx);
        if (res === false) return false;
        if (res === null) hasUnknown = true;
    }
    return hasUnknown ? null : true;
}

function evaluateAny(conditions, ctx) {
    if (!Array.isArray(conditions) || conditions.length === 0) return null;
    let hasUnknown = false;
    for (const c of conditions) {
        const res = evaluateAutoCondition(c, ctx);
        if (res === true) return true;
        if (res === null) hasUnknown = true;
    }
    return hasUnknown ? null : false;
}

/**
 * Réévalue tous les buffs portant une `autoCondition` sur `persoObj.buffs` à partir de `effectiveTeam`.
 * Respecte strictement `selectMode: "exclusive"` (au plus 1 buff actif par catégorie, dans l'ordre déclaré)
 * et `selectMode: "cumulative"`.
 * Retourne `true` si au moins un buff a changé d'état.
 */
export function applyConditionalBuffs(persoObj, effectiveTeam = []) {
    if (!persoObj || !Array.isArray(persoObj.buffs) || persoObj.buffs.length === 0) {
        return false;
    }

    const hasAnyCondition = persoObj.buffs.some(b => b && b.autoCondition);
    if (!hasAnyCondition) return false;

    const ctx = buildTeamContext(persoObj, effectiveTeam);

    // Regrouper par catégorie pour appliquer proprement exclusive / cumulative
    const byCategory = new Map();
    persoObj.buffs.forEach(buff => {
        if (!buff) return;
        const cat = buff.category || '__default__';
        if (!byCategory.has(cat)) byCategory.set(cat, []);
        byCategory.get(cat).push(buff);
    });

    let changed = false;

    for (const groupBuffs of byCategory.values()) {
        const conditionalBuffs = groupBuffs.filter(b => b.autoCondition);
        if (conditionalBuffs.length === 0) continue;

        const mode = groupBuffs[0]?.selectMode || 'standard';

        if (mode === 'exclusive') {
            const evaluated = groupBuffs.map(b => ({
                buff: b,
                result: b.autoCondition ? evaluateAutoCondition(b.autoCondition, ctx) : null
            }));

            const anyDefinitive = evaluated.some(e => e.result !== null);
            if (!anyDefinitive) {
                // Tout est indéterminé (ex. team flex ambiguë) → restaurer les défauts JSON
                for (const { buff } of evaluated) {
                    if (buff.autoCondition && buff.defaultActive !== undefined && buff.active !== buff.defaultActive) {
                        buff.active = buff.defaultActive;
                        changed = true;
                    }
                }
                continue;
            }

            // Garder uniquement le premier buff qui match (ordre de priorité déclaré, ex. Pyro > Hydro > Électro > Cryo)
            const firstMatch = evaluated.find(e => e.result === true);
            for (const { buff } of evaluated) {
                const nextActive = firstMatch ? (buff === firstMatch.buff) : false;
                if (buff.active !== nextActive) {
                    buff.active = nextActive;
                    changed = true;
                }
            }
        } else if (mode === 'cumulative') {
            let highestActiveIdx = -1;
            const evaluated = groupBuffs.map((b, idx) => {
                const res = b.autoCondition ? evaluateAutoCondition(b.autoCondition, ctx) : null;
                const resolved = res !== null ? res : (b.defaultActive !== undefined ? b.defaultActive : b.active);
                if (resolved) highestActiveIdx = idx;
                return { buff: b, resolved };
            });

            evaluated.forEach(({ buff }, idx) => {
                const nextActive = idx <= highestActiveIdx;
                if (buff.active !== nextActive) {
                    buff.active = nextActive;
                    changed = true;
                }
            });
        } else {
            for (const buff of conditionalBuffs) {
                const res = evaluateAutoCondition(buff.autoCondition, ctx);
                const nextActive = res !== null
                    ? res
                    : (buff.defaultActive !== undefined ? buff.defaultActive : buff.active);
                if (buff.active !== nextActive) {
                    buff.active = nextActive;
                    changed = true;
                }
            }
        }
    }

    return changed;
}

/**
 * Synchronise les champs `autoCondition` et `defaultActive` des définitions JSON fraîches
 * (personnage, arme, sets d'artéfacts) vers les buffs déjà persistés d'un personnage archivé.
 */
export function syncBuffAutoConditions(persoObj, rawConfig, getLabelFn, weaponConfig = null, setPassivesMap = null) {
    if (!persoObj || !Array.isArray(persoObj.buffs)) return;

    const syncList = (list, categoryLabel, selectMode = 'standard', categoryMatchMode = 'exact') => {
        if (!Array.isArray(list) || list.length === 0) return;

        list.forEach((item, idx) => {
            if (!item) return;
            const expectedId = `${categoryLabel}_${idx}`;
            const itemName = typeof getLabelFn === 'function'
                ? getLabelFn(item.label, idx)
                : (typeof item.label === 'string' ? item.label : (item.label?.fr || item.label?.en || ''));

            const matched = persoObj.buffs.find(b => {
                if (!b || b.source === 'teammate') return false;
                if (categoryMatchMode === 'exact' && categoryLabel && b.id === expectedId) return true;
                if (categoryLabel) {
                    const catOk = categoryMatchMode === 'includes'
                        ? String(b.category || '').includes(categoryLabel)
                        : b.category === categoryLabel;
                    return catOk && b.name === itemName;
                }
                return Boolean(itemName && b.name === itemName);
            });
            if (!matched) return;

            if (item.autoCondition) {
                matched.autoCondition = item.autoCondition;
                if (matched.defaultActive === undefined) {
                    const fallbackActive = item.active !== undefined
                        ? item.active
                        : (selectMode === 'exclusive' ? idx === list.length - 1 : true);
                    matched.defaultActive = fallbackActive;
                }
            } else if (matched.autoCondition) {
                delete matched.autoCondition;
            }
        });
    };

    const constellations = Number(persoObj.cons || 0);

    // 1. Buffs du personnage
    if (rawConfig?.buffs) {
        for (const group of rawConfig.buffs) {
            const list = group.data || group.buffs;
            if (!Array.isArray(list) || list.length === 0) continue;

            const filtered = list.filter(b => {
                if (!b) return false;
                if (b.cons !== undefined && constellations < b.cons) return false;
                if (b.maxCons !== undefined && constellations > b.maxCons) return false;
                return true;
            });
            if (filtered.length === 0) continue;

            const categoryLabel = typeof getLabelFn === 'function'
                ? getLabelFn(group.category)
                : (typeof group.category === 'string' ? group.category : (group.category?.fr || group.category?.en || ''));

            syncList(filtered, categoryLabel, group.selectMode || 'standard');
        }
    }

    // 2. Buffs de l'arme équipée
    if (weaponConfig && Array.isArray(weaponConfig.buffs)) {
        const isGrouped = weaponConfig.buffs.length > 0 && (weaponConfig.buffs[0].buffs || weaponConfig.buffs[0].data);
        if (isGrouped) {
            for (const group of weaponConfig.buffs) {
                const list = group.data || group.buffs;
                const grpCat = typeof getLabelFn === 'function'
                    ? getLabelFn(group.category)
                    : (typeof group.category === 'string' ? group.category : (group.category?.fr || group.category?.en || ''));
                syncList(list, grpCat, group.selectMode || 'standard', 'includes');
            }
        } else {
            syncList(weaponConfig.buffs, '', weaponConfig.selectMode || 'standard');
        }
    }

    // 3. Buffs des sets d'artéfacts équipés
    if (setPassivesMap && persoObj.setsCounter) {
        for (const [setKey, count] of Object.entries(persoObj.setsCounter)) {
            const setBonuses = setPassivesMap[setKey];
            if (!setBonuses) continue;
            const mode = setBonuses.selectMode || 'standard';
            if (count >= 2 && Array.isArray(setBonuses[2])) syncList(setBonuses[2], '', mode);
            if (count >= 4 && Array.isArray(setBonuses[4])) syncList(setBonuses[4], '', mode);
        }
    }
}

export { CHARACTER_TAGS };
