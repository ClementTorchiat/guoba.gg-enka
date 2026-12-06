#!/usr/bin/env node
/**
 * Outil CLI de recherche dans data/characters/*.json
 *
 * Exemples :
 *   npm run find-team Alyosha
 *   npm run find-team Sandrone
 *   npm run find-team set:NoblesseOblige
 *   npm run find-team role:Support element:electro
 *   npm run find-team -- --set NoblesseOblige --team-only
 *   npm run find-team -- --weapon XiphosMoonlight
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const CHARS_DIR = path.join(ROOT_DIR, 'data', 'characters');
const ALIASES_PATH = path.join(ROOT_DIR, 'src', 'data', 'teammate_name_aliases.json');
const SETS_MAP_PATH = path.join(ROOT_DIR, 'src', 'data', 'set_name_mapping.json');
const WEAPONS_MAP_PATH = path.join(ROOT_DIR, 'src', 'data', 'weapon_name_mapping.json');

/**
 * Normalise une chaîne (minuscules, sans accents, espaces/underscores unifiés)
 * pour rendre la recherche tolérante aux fautes de casse ou d'accents.
 */
export function normalizeText(value) {
    return String(value ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[_-]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

function loadJsonSafe(filePath, fallback = {}) {
    try {
        return JSON.parse(fs.readFileSync(filePath, 'utf8'));
    } catch {
        return fallback;
    }
}

/**
 * Construit les dictionnaires de recherche (alias de personnages, sets, armes)
 * afin de pouvoir chercher aussi bien par clé interne ("MarionetteNew", "NoblesseOblige")
 * que par nom FR/EN ("Sandrone", "Ancien rituel royal").
 */
export function loadReferenceDictionaries(rootDir = ROOT_DIR) {
    const aliases = loadJsonSafe(path.join(rootDir, 'src', 'data', 'teammate_name_aliases.json'), {});
    const setFrToKey = loadJsonSafe(path.join(rootDir, 'src', 'data', 'set_name_mapping.json'), {});
    const weaponFrToKey = loadJsonSafe(path.join(rootDir, 'src', 'data', 'weapon_name_mapping.json'), {});

    // Clé interne -> ensemble de libellés associés (clé, nom FR, nom EN, alias inverses)
    const characterLabelsByKey = new Map();
    const labelGroupByNormalized = new Map();

    const registerCharTerms = (key, labels) => {
        const allTerms = new Set([key, ...labels].filter(Boolean));
        if (!characterLabelsByKey.has(key)) characterLabelsByKey.set(key, new Set());
        for (const t of allTerms) characterLabelsByKey.get(key).add(t);

        for (const t of allTerms) {
            const norm = normalizeText(t);
            if (!labelGroupByNormalized.has(norm)) labelGroupByNormalized.set(norm, new Set());
            for (const other of allTerms) labelGroupByNormalized.get(norm).add(other);
        }
    };

    for (const [key, entry] of Object.entries(aliases)) {
        const labels = [];
        if (entry?.fr) labels.push(entry.fr);
        if (entry?.en) labels.push(entry.en);
        registerCharTerms(key, labels);
    }

    // Relie les clés qui partagent le même nom FR ou EN (ex: "Yae" <-> "Yae_Miko", "Shougun" <-> "Shogun_Raiden")
    for (const [key, entry] of Object.entries(aliases)) {
        const frNorm = entry?.fr ? normalizeText(entry.fr) : null;
        const enNorm = entry?.en ? normalizeText(entry.en) : null;
        const related = new Set([key]);
        if (frNorm && labelGroupByNormalized.has(frNorm)) {
            for (const t of labelGroupByNormalized.get(frNorm)) related.add(t);
        }
        if (enNorm && labelGroupByNormalized.has(enNorm)) {
            for (const t of labelGroupByNormalized.get(enNorm)) related.add(t);
        }
        characterLabelsByKey.set(key, related);
    }

    // Set key -> FR label
    const setKeyToFr = new Map();
    for (const [frName, setKey] of Object.entries(setFrToKey)) {
        setKeyToFr.set(setKey, frName);
    }

    // Weapon key -> FR label
    const weaponKeyToFr = new Map();
    for (const [frName, weaponKey] of Object.entries(weaponFrToKey)) {
        weaponKeyToFr.set(weaponKey, frName);
    }

    return {
        aliases,
        characterLabelsByKey,
        setFrToKey,
        setKeyToFr,
        weaponFrToKey,
        weaponKeyToFr,
    };
}

function matchesTerm(candidate, query, { exact = false } = {}) {
    const normCandidate = normalizeText(candidate);
    const normQuery = normalizeText(query);
    if (!normQuery) return true;
    if (!normCandidate) return false;
    return exact ? normCandidate === normQuery : normCandidate.includes(normQuery);
}

function matchesCharacterName(rawName, query, dicts, { exact = false } = {}) {
    if (!rawName) return false;
    const candidates = new Set([rawName]);
    const related = dicts.characterLabelsByKey.get(rawName);
    if (related) {
        for (const label of related) candidates.add(label);
    }
    for (const candidate of candidates) {
        if (matchesTerm(candidate, query, { exact })) return true;
    }
    return false;
}

function matchesSetKey(rawSetKey, query, dicts, { exact = false } = {}) {
    if (!rawSetKey) return false;
    const cleanKey = rawSetKey.split(':')[0];
    if (matchesTerm(cleanKey, query, { exact })) return true;
    const frName = dicts.setKeyToFr.get(cleanKey);
    if (frName && matchesTerm(frName, query, { exact })) return true;
    return false;
}

function matchesWeaponKey(rawWeaponKey, query, dicts, { exact = false } = {}) {
    if (!rawWeaponKey) return false;
    if (matchesTerm(rawWeaponKey, query, { exact })) return true;
    const frName = dicts.weaponKeyToFr.get(rawWeaponKey);
    if (frName && matchesTerm(frName, query, { exact })) return true;
    return false;
}

/**
 * Localise la ligne approximative (1-indexée) d'une occurrence dans un fichier JSON
 * dans la portée d'un build donné, pour produire des liens cliquables fichier:ligne.
 */
function findLineInBuild(rawLines, buildKey, searchPatterns, startFromLine = 0) {
    // 1. Trouver le début du bloc du build
    const buildHeaderPattern = `"${buildKey}"`;
    let buildStart = startFromLine;
    for (let i = startFromLine; i < rawLines.length; i++) {
        if (rawLines[i].includes(buildHeaderPattern)) {
            buildStart = i;
            break;
        }
    }

    // 2. Chercher les motifs dans le bloc du build
    for (let i = buildStart; i < rawLines.length; i++) {
        const line = rawLines[i];
        if (searchPatterns.every((p) => line.includes(p))) {
            return i + 1;
        }
    }
    return buildStart + 1;
}

function findTeamMemberLine(rawLines, buildKey, member, usedLines) {
    const buildHeaderPattern = `"${buildKey}"`;
    let buildStart = 0;
    for (let i = 0; i < rawLines.length; i++) {
        if (rawLines[i].includes(buildHeaderPattern)) {
            buildStart = i;
            break;
        }
    }

    // Trouver le début du tableau "team": [
    let teamStart = buildStart;
    for (let i = buildStart; i < rawLines.length; i++) {
        if (rawLines[i].includes('"team"')) {
            teamStart = i;
            break;
        }
    }

    const names = Array.isArray(member.name) ? member.name : member.name ? [member.name] : [];
    const primaryNeedle = names[0] ? `"${names[0]}"` : member.artifact ? `"${member.artifact}"` : member.weapon ? `"${member.weapon}"` : member.role ? `"${member.role}"` : null;

    if (primaryNeedle) {
        for (let i = teamStart; i < rawLines.length; i++) {
            if (rawLines[i].includes(primaryNeedle) && !usedLines.has(i + 1)) {
                usedLines.add(i + 1);
                return i + 1;
            }
        }
    }
    return teamStart + 1;
}

/**
 * Recherche dans tous les fichiers de data/characters/*.json selon les filtres fournis.
 *
 * @param {object} filters
 * @param {string} [filters.teammate]   Nom du coéquipier recherché (clé interne ou nom FR/EN)
 * @param {string} [filters.set]        Set d'artefacts (clé interne ou nom FR)
 * @param {string} [filters.weapon]     Arme d'un coéquipier (clé interne ou nom FR)
 * @param {string} [filters.role]       Rôle du coéquipier (DPS, Sub-DPS, Support, Flex, ...)
 * @param {string} [filters.element]    Élément du coéquipier (pyro, cryo, electro, ...)
 * @param {string} [filters.character]  Filtrer sur le personnage propriétaire du fichier
 * @param {boolean} [filters.exact]     Correspondance exacte (sinon partielle, insensible à la casse/accents)
 * @param {boolean} [filters.teamOnly]  Limiter --set aux coéquipiers (ignorer bestSets/goodSets)
 * @param {boolean} [filters.setsOnly]  Limiter --set à bestSets/goodSets (ignorer team[].artifact)
 * @param {object} [options]
 * @param {string} [options.rootDir]    Racine du projet
 */
export function searchCharacters(filters = {}, options = {}) {
    const rootDir = options.rootDir || ROOT_DIR;
    const charsDir = path.join(rootDir, 'data', 'characters');
    const dicts = loadReferenceDictionaries(rootDir);

    const hasTeammateFilters = Boolean(filters.teammate || filters.weapon || filters.role || filters.element);
    const hasSetFilter = Boolean(filters.set);
    const exact = Boolean(filters.exact);

    const files = fs
        .readdirSync(charsDir)
        .filter((f) => f.endsWith('.json'))
        .sort((a, b) => a.localeCompare(b));

    const results = [];

    for (const file of files) {
        const charKey = file.replace(/\.json$/, '');
        if (filters.character && !matchesCharacterName(charKey, filters.character, dicts, { exact })) {
            continue;
        }

        const absPath = path.join(charsDir, file);
        const relPath = path.relative(rootDir, absPath).split(path.sep).join('/');
        const rawText = fs.readFileSync(absPath, 'utf8');
        const rawLines = rawText.split(/\r?\n/);

        let data;
        try {
            data = JSON.parse(rawText);
        } catch (err) {
            continue;
        }

        for (const [buildKey, build] of Object.entries(data.builds || {})) {
            const buildLabel = build?.name?.fr || buildKey;
            const usedTeamLines = new Set();

            // 1. Recherche dans les coéquipiers (team[])
            if (hasTeammateFilters || (hasSetFilter && !filters.setsOnly)) {
                const team = Array.isArray(build.team) ? build.team : [];
                for (const member of team) {
                    const names = Array.isArray(member.name) ? member.name : member.name ? [member.name] : [];
                    const elements = Array.isArray(member.element) ? member.element : member.element ? [member.element] : [];

                    if (filters.teammate) {
                        const matchedName = names.some((n) => matchesCharacterName(n, filters.teammate, dicts, { exact }));
                        if (!matchedName) continue;
                    }
                    if (filters.weapon) {
                        if (!matchesWeaponKey(member.weapon, filters.weapon, dicts, { exact })) continue;
                    }
                    if (filters.role) {
                        if (!matchesTerm(member.role, filters.role, { exact })) continue;
                    }
                    if (filters.element) {
                        const matchedElem = elements.some((e) => matchesTerm(e, filters.element, { exact }));
                        if (!matchedElem) continue;
                    }
                    if (hasSetFilter) {
                        if (!matchesSetKey(member.artifact, filters.set, dicts, { exact })) continue;
                    }

                    const line = findTeamMemberLine(rawLines, buildKey, member, usedTeamLines);
                    results.push({
                        kind: 'team',
                        character: charKey,
                        file: relPath,
                        line,
                        buildKey,
                        buildLabel,
                        member,
                        team,
                    });
                }
            }

            // 2. Recherche dans bestSets / goodSets (si --set est utilisé seul ou avec --character, sans filtre spécifique coéquipier)
            if (hasSetFilter && !filters.teamOnly && !hasTeammateFilters) {
                for (const [field, tag] of [
                    ['bestSets', 'bestSet'],
                    ['goodSets', 'goodSet'],
                ]) {
                    const entries = Array.isArray(build[field]) ? build[field] : [];
                    for (const setEntry of entries) {
                        if (!matchesSetKey(setEntry, filters.set, dicts, { exact })) continue;
                        const line = findLineInBuild(rawLines, buildKey, [`"${setEntry}"`]);
                        results.push({
                            kind: tag,
                            character: charKey,
                            file: relPath,
                            line,
                            buildKey,
                            buildLabel,
                            setEntry,
                        });
                    }
                }
            }
        }
    }

    return { results, dicts };
}

/**
 * Parse les arguments CLI.
 * Supporte à la fois les flags standards (--set, --weapon, --role, --element, --char, --exact, --team-only, --sets-only, --json)
 * ET la syntaxe raccourcie clé:valeur ou clé=valeur (set:NoblesseOblige, role:Support, element:electro)
 * afin d'éviter d'avoir à taper "--" avec npm run !
 */
export function parseArgs(argv) {
    const filters = {
        teammate: '',
        set: '',
        weapon: '',
        role: '',
        element: '',
        character: '',
        exact: false,
        teamOnly: false,
        setsOnly: false,
        json: false,
        help: false,
    };

    const positional = [];

    for (let i = 0; i < argv.length; i++) {
        const arg = argv[i];

        if (arg === '-h' || arg === '--help') {
            filters.help = true;
            continue;
        }
        if (arg === '--exact' || arg === '-e') {
            filters.exact = true;
            continue;
        }
        if (arg === '--team-only') {
            filters.teamOnly = true;
            continue;
        }
        if (arg === '--sets-only') {
            filters.setsOnly = true;
            continue;
        }
        if (arg === '--json') {
            filters.json = true;
            continue;
        }

        // Flags standards --flag valeur ou --flag=valeur
        const flagMatch = arg.match(/^--(team|teammate|name|set|artifact|weapon|role|element|elem|char|character)(?:=(.*))?$/i);
        if (flagMatch) {
            const key = flagMatch[1].toLowerCase();
            const val = flagMatch[2] !== undefined ? flagMatch[2] : argv[++i] || '';
            assignFilter(filters, key, val);
            continue;
        }

        // Syntaxe raccourcie sans tirets : set:NoblesseOblige, role=Support, element:electro, ...
        const shortMatch = arg.match(/^(team|teammate|name|set|artifact|weapon|role|element|elem|char|character)[:=](.+)$/i);
        if (shortMatch) {
            assignFilter(filters, shortMatch[1].toLowerCase(), shortMatch[2]);
            continue;
        }

        // Mots-clés booléens sans tirets (pratique avec npm run sans --)
        if (arg === 'exact') {
            filters.exact = true;
            continue;
        }
        if (arg === 'team-only') {
            filters.teamOnly = true;
            continue;
        }
        if (arg === 'sets-only') {
            filters.setsOnly = true;
            continue;
        }

        positional.push(arg);
    }

    if (positional.length > 0 && !filters.teammate) {
        filters.teammate = positional.join(' ');
    }

    return filters;
}

function assignFilter(filters, key, value) {
    switch (key) {
        case 'team':
        case 'teammate':
        case 'name':
            filters.teammate = value;
            break;
        case 'set':
        case 'artifact':
            filters.set = value;
            break;
        case 'weapon':
            filters.weapon = value;
            break;
        case 'role':
            filters.role = value;
            break;
        case 'element':
        case 'elem':
            filters.element = value;
            break;
        case 'char':
        case 'character':
            filters.character = value;
            break;
    }
}

// --- Formatage terminal ---

const useColor = process.stdout.isTTY && !process.env.NO_COLOR;
const c = {
    reset: useColor ? '\x1b[0m' : '',
    bold: useColor ? '\x1b[1m' : '',
    dim: useColor ? '\x1b[2m' : '',
    cyan: useColor ? '\x1b[36m' : '',
    yellow: useColor ? '\x1b[33m' : '',
    green: useColor ? '\x1b[32m' : '',
    magenta: useColor ? '\x1b[35m' : '',
    blue: useColor ? '\x1b[34m' : '',
};

function formatDisplayName(rawName, dicts) {
    if (Array.isArray(rawName)) {
        return rawName.map((n) => formatDisplayName(n, dicts)).join(' / ');
    }
    if (!rawName) return '(vide)';
    const alias = dicts.aliases[rawName]?.fr;
    if (alias && normalizeText(alias) !== normalizeText(rawName)) {
        return `${rawName} (${alias})`;
    }
    return rawName;
}

function formatMemberSummary(member, dicts) {
    const parts = [];
    const nameStr = formatDisplayName(member.name, dicts);
    parts.push(`${c.bold}${c.yellow}${nameStr}${c.reset}`);

    const meta = [];
    if (member.role) meta.push(member.role);
    if (member.element) {
        const el = Array.isArray(member.element) ? member.element.join('/') : member.element;
        if (el) meta.push(el);
    }
    if (member.slot !== undefined) meta.push(`slot ${member.slot}`);
    if (member.cons) meta.push(`C${member.cons}`);
    if (member.artifact) {
        const frSet = dicts.setKeyToFr.get(member.artifact);
        meta.push(frSet ? `set: ${member.artifact} (${frSet})` : `set: ${member.artifact}`);
    }
    if (member.weapon) {
        const frWpn = dicts.weaponKeyToFr.get(member.weapon);
        meta.push(frWpn ? `arme: ${member.weapon} (${frWpn})` : `arme: ${member.weapon}`);
    }

    if (meta.length > 0) {
        parts.push(`${c.dim}[${meta.join(' · ')}]${c.reset}`);
    }
    return parts.join(' ');
}

function formatTeamContext(team, matchedMember) {
    const others = team
        .filter((m) => m !== matchedMember)
        .map((m) => {
            const label = Array.isArray(m.name) ? m.name.join('/') : m.name || m.role || '?';
            return m.role && m.name ? `${label} (${m.role})` : label;
        });
    return others.length > 0 ? `${c.dim}avec ${others.join(', ')}${c.reset}` : '';
}

function printHelp() {
    console.log(`
${c.bold}${c.cyan}Recherche automatisée dans data/characters/*.json${c.reset}

${c.bold}Usage :${c.reset}
  npm run find-team <coéquipier>
  npm run find-team <filtre:valeur> [...]
  node scripts/search-characters.js [options]

${c.bold}Filtres disponibles (combinables) :${c.reset}
  ${c.yellow}<nom>${c.reset}                       Coéquipier (clé interne ou nom FR/EN, ex: Alyosha, Sandrone, Raiden)
  ${c.yellow}set:<nom>${c.reset} / --set <nom>     Set d'artefacts (bestSets, goodSets et team[].artifact)
  ${c.yellow}weapon:<nom>${c.reset} / --weapon     Arme équipée par un coéquipier (team[].weapon)
  ${c.yellow}role:<rôle>${c.reset} / --role        Rôle du coéquipier (DPS, Sub-DPS, Support, Flex, Driver...)
  ${c.yellow}element:<el>${c.reset} / --element    Élément du coéquipier (pyro, hydro, electro, cryo, dendro, anemo, geo)
  ${c.yellow}char:<nom>${c.reset} / --character    Limiter la recherche à un personnage donné

${c.bold}Options :${c.reset}
  exact / --exact             Correspondance exacte (sinon partielle, insensible casse/accents)
  team-only / --team-only     Pour set:, chercher uniquement dans les équipes (team[].artifact)
  sets-only / --sets-only     Pour set:, chercher uniquement dans bestSets / goodSets
  --json                      Sortie brute au format JSON

${c.bold}Exemples :${c.reset}
  npm run find-team Alyosha
  npm run find-team Sandrone
  npm run find-team set:NoblesseOblige
  npm run find-team set:NoblesseOblige team-only
  npm run find-team role:Support element:electro
  npm run find-team weapon:Xiphos
  npm run find-team -- --set "Ancien rituel royal" --team-only
`);
}

function describeActiveFilters(filters) {
    const parts = [];
    if (filters.teammate) parts.push(`coéquipier="${filters.teammate}"`);
    if (filters.set) parts.push(`set="${filters.set}"`);
    if (filters.weapon) parts.push(`arme="${filters.weapon}"`);
    if (filters.role) parts.push(`rôle="${filters.role}"`);
    if (filters.element) parts.push(`élément="${filters.element}"`);
    if (filters.character) parts.push(`perso="${filters.character}"`);
    if (filters.exact) parts.push('exact');
    if (filters.teamOnly) parts.push('team-only');
    if (filters.setsOnly) parts.push('sets-only');
    return parts.join(', ');
}

function runCli() {
    const filters = parseArgs(process.argv.slice(2));
    const hasAnyFilter = Boolean(
        filters.teammate || filters.set || filters.weapon || filters.role || filters.element || filters.character
    );

    if (filters.help || !hasAnyFilter) {
        printHelp();
        process.exit(0);
    }

    const { results, dicts } = searchCharacters(filters);

    if (filters.json) {
        console.log(JSON.stringify(results, null, 2));
        return;
    }

    const uniqueFiles = new Set(results.map((r) => r.file));
    const filterDesc = describeActiveFilters(filters);

    console.log(
        `\n${c.bold}${c.cyan}Recherche :${c.reset} ${filterDesc}\n` +
            `${c.bold}${results.length}${c.reset} occurrence${results.length > 1 ? 's' : ''} dans ${c.bold}${uniqueFiles.size}${c.reset} fichier${uniqueFiles.size > 1 ? 's' : ''}\n`
    );

    if (results.length === 0) {
        console.log(`${c.dim}Aucun résultat trouvé dans data/characters/*.json.${c.reset}\n`);
        return;
    }

    // Regrouper par fichier pour une lecture super claire
    const byFile = new Map();
    for (const r of results) {
        if (!byFile.has(r.file)) byFile.set(r.file, []);
        byFile.get(r.file).push(r);
    }

    for (const [file, items] of byFile.entries()) {
        const charName = items[0].character;
        console.log(`${c.bold}${c.green}▸ ${charName}${c.reset} ${c.dim}(${items.length})${c.reset}`);

        for (const item of items) {
            const loc = `${c.blue}${file}:${item.line}${c.reset}`;
            const buildStr = `${c.magenta}${item.buildLabel}${c.reset}`;

            if (item.kind === 'team') {
                const summary = formatMemberSummary(item.member, dicts);
                const context = formatTeamContext(item.team, item.member);
                console.log(`  ${loc}  →  ${buildStr}`);
                console.log(`    ${summary}${context ? '  ' + context : ''}`);
            } else {
                const tag = item.kind === 'bestSet' ? `${c.green}[bestSet]${c.reset}` : `${c.yellow}[goodSet]${c.reset}`;
                const cleanKey = item.setEntry.split(':')[0];
                const frSet = dicts.setKeyToFr.get(cleanKey);
                const setLabel = frSet ? `${item.setEntry} (${frSet})` : item.setEntry;
                console.log(`  ${loc}  →  ${buildStr}  ${tag} ${c.bold}${setLabel}${c.reset}`);
            }
        }
        console.log('');
    }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
    runCli();
}
