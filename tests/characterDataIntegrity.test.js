import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';

const ROOT_DIR = path.resolve(import.meta.dirname, '..');
const CHARS_DIR = path.join(ROOT_DIR, 'data', 'characters');

const setMap = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'src', 'data', 'set_name_mapping.json'), 'utf8'));
const weaponMap = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'src', 'data', 'weapon_name_mapping.json'), 'utf8'));
const teammateAliases = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'src', 'data', 'teammate_name_aliases.json'), 'utf8'));

const charFiles = fs
    .readdirSync(CHARS_DIR)
    .filter((f) => f.endsWith('.json'))
    .sort();

const VALID_SETS = new Set(Object.values(setMap));
const VALID_WEAPONS = new Set(Object.values(weaponMap));
const VALID_TEAM_NAMES = new Set([
    ...charFiles.map((f) => f.replace(/\.json$/, '')),
    ...Object.keys(teammateAliases),
    'PlayerBoy',
    'PlayerGirl',
]);
const VALID_ELEMENTS = new Set(['pyro', 'hydro', 'dendro', 'electro', 'anemo', 'cryo', 'geo', 'physical']);
const VALID_ROLES = new Set(['DPS', 'Sub-DPS', 'Support', 'Flex', 'Driver', 'Lunar', 'Hexerei', 'Stellar']);

function loadAllCharacters() {
    return charFiles.map((file) => {
        const fullPath = path.join(CHARS_DIR, file);
        const raw = fs.readFileSync(fullPath, 'utf8');
        return { file, data: JSON.parse(raw) };
    });
}

describe('data/characters — intégrité des fichiers JSON', () => {
    it('chaque fichier JSON est valide et possède des builds bien formés', () => {
        const errors = [];

        for (const file of charFiles) {
            const fullPath = path.join(CHARS_DIR, file);
            let data;
            try {
                data = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
            } catch (err) {
                errors.push(`${file}: JSON invalide (${err.message})`);
                continue;
            }

            const builds = data.builds;
            if (!builds || typeof builds !== 'object' || Object.keys(builds).length === 0) {
                errors.push(`${file}: aucun build défini`);
                continue;
            }

            for (const [buildKey, build] of Object.entries(builds)) {
                if (!build?.name?.fr || !build?.name?.en) {
                    errors.push(`${file} [${buildKey}]: champ name.fr ou name.en manquant`);
                }
                if (!build?.weights || typeof build.weights !== 'object') {
                    errors.push(`${file} [${buildKey}]: champ weights manquant`);
                }
                if (!Array.isArray(build?.bestSets)) {
                    errors.push(`${file} [${buildKey}]: bestSets doit être un tableau`);
                }
                if (!Array.isArray(build?.goodSets)) {
                    errors.push(`${file} [${buildKey}]: goodSets doit être un tableau`);
                }
            }
        }

        expect(errors).toEqual([]);
    });

    it('tous les sets de bestSets et goodSets existent dans set_name_mapping.json', () => {
        const errors = [];

        for (const { file, data } of loadAllCharacters()) {
            for (const [buildKey, build] of Object.entries(data.builds || {})) {
                for (const field of ['bestSets', 'goodSets']) {
                    for (const entry of build[field] || []) {
                        const [setKey, pieces, extra] = String(entry).split(':');
                        if (!VALID_SETS.has(setKey) || !['2', '4'].includes(pieces) || extra !== undefined) {
                            errors.push(`${file} [${buildKey}] (${field}): set invalide "${entry}"`);
                        }
                    }
                }
            }
        }

        expect(errors).toEqual([]);
    });

    it('tous les coéquipiers ont des noms, éléments, rôles et slots valides', () => {
        const errors = [];

        for (const { file, data } of loadAllCharacters()) {
            for (const [buildKey, build] of Object.entries(data.builds || {})) {
                const usedSlots = new Set();
                if (build.slot !== undefined) {
                    if (!Number.isInteger(build.slot) || build.slot < 1 || build.slot > 4) {
                        errors.push(`${file} [${buildKey}]: slot du personnage invalide (${build.slot})`);
                    }
                    usedSlots.add(build.slot);
                }

                for (const member of build.team || []) {
                    const names = Array.isArray(member.name) ? member.name : member.name ? [member.name] : [];
                    for (const name of names) {
                        if (name && !VALID_TEAM_NAMES.has(name)) {
                            errors.push(`${file} [${buildKey}]: nom de coéquipier inconnu "${name}"`);
                        }
                    }

                    const elements = Array.isArray(member.element) ? member.element : member.element ? [member.element] : [];
                    for (const el of elements) {
                        if (el && !VALID_ELEMENTS.has(el)) {
                            errors.push(`${file} [${buildKey}]: élément inconnu "${el}"`);
                        }
                    }

                    if (member.role && !VALID_ROLES.has(member.role)) {
                        errors.push(`${file} [${buildKey}]: rôle inconnu "${member.role}"`);
                    }

                    if (member.slot !== undefined) {
                        if (!Number.isInteger(member.slot) || member.slot < 1 || member.slot > 4) {
                            errors.push(`${file} [${buildKey}]: slot de coéquipier invalide (${member.slot})`);
                        } else if (usedSlots.has(member.slot)) {
                            errors.push(`${file} [${buildKey}]: slot ${member.slot} en doublon`);
                        } else {
                            usedSlots.add(member.slot);
                        }
                    }
                }
            }
        }

        expect(errors).toEqual([]);
    });

    it('tous les champs artifact et weapon des coéquipiers référencent des clés valides', () => {
        const errors = [];

        for (const { file, data } of loadAllCharacters()) {
            for (const [buildKey, build] of Object.entries(data.builds || {})) {
                for (const member of build.team || []) {
                    const label = Array.isArray(member.name) ? member.name.join('/') : member.name || '?';

                    if (member.artifact && !VALID_SETS.has(member.artifact)) {
                        const hint = VALID_WEAPONS.has(member.artifact)
                            ? ' (cette clé est une arme -> utiliser "weapon" au lieu de "artifact")'
                            : '';
                        errors.push(`${file} [${buildKey}] (${label}): artifact inconnu "${member.artifact}"${hint}`);
                    }

                    if (member.weapon && !VALID_WEAPONS.has(member.weapon)) {
                        const hint = VALID_SETS.has(member.weapon)
                            ? ' (cette clé est un set d\'artefacts -> utiliser "artifact" au lieu de "weapon")'
                            : '';
                        errors.push(`${file} [${buildKey}] (${label}): weapon inconnue "${member.weapon}"${hint}`);
                    }
                }
            }
        }

        expect(errors).toEqual([]);
    });
});
