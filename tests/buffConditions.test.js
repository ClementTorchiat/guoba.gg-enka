import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import {
    resolveCanonicalCharacterKey,
    getCharacterMeta,
    buildTeamContext,
    evaluateAutoCondition,
    applyConditionalBuffs,
    syncBuffAutoConditions,
    CHARACTER_TAGS
} from '../src/scripts/buffConditions.js';
import { getStatBuffBreakdown } from '../src/components/showcase/CombatStatsList.js';

const ROOT_DIR = path.resolve(import.meta.dirname, '..');
const CHARS_DIR = path.join(ROOT_DIR, 'data', 'characters');
const varkaConfig = JSON.parse(fs.readFileSync(path.join(CHARS_DIR, 'Varka.json'), 'utf8'));

function buildBuffsFromCharConfig(charConfig, constellations = 6) {
    const buffs = [];
    for (const group of charConfig.buffs || []) {
        const category = typeof group.category === 'string' ? group.category : group.category.fr;
        const mode = group.selectMode || 'standard';
        const filtered = (group.buffs || []).filter(b => {
            if (b.cons !== undefined && constellations < b.cons) return false;
            if (b.maxCons !== undefined && constellations > b.maxCons) return false;
            return true;
        });
        filtered.forEach((item, idx) => {
            const isActive = item.active !== undefined
                ? item.active
                : (mode === 'exclusive' ? idx === filtered.length - 1 : true);
            const obj = {
                id: `${category}_${idx}`,
                category,
                name: typeof item.label === 'string' ? item.label : item.label.fr,
                bonuses: item.stats || {},
                active: isActive,
                selectMode: mode
            };
            if (item.autoCondition) {
                obj.autoCondition = item.autoCondition;
                obj.defaultActive = isActive;
            }
            buffs.push(obj);
        });
    }
    return buffs;
}

describe('character_tags.json — intégrité & résolution des noms', () => {
    it('couvre tous les fichiers de data/characters/', () => {
        const charFiles = fs
            .readdirSync(CHARS_DIR)
            .filter(f => f.endsWith('.json'))
            .map(f => f.replace(/\.json$/, ''));

        const missing = charFiles.filter(name => !CHARACTER_TAGS[name]);
        expect(missing).toEqual([]);
    });

    it('résout les alias FR, EN, internes Enka et Voyageurs', () => {
        expect(resolveCanonicalCharacterKey('Qin')).toBe('Jean');
        expect(resolveCanonicalCharacterKey('Liuyun')).toBe('Xianyun');
        expect(resolveCanonicalCharacterKey('Shogun Raiden')).toBe('Shogun_Raiden');
        expect(resolveCanonicalCharacterKey('Raiden Shogun')).toBe('Shogun_Raiden');
        expect(resolveCanonicalCharacterKey('Wanderer')).toBe('Nomade');
        expect(resolveCanonicalCharacterKey('Emilie')).toBe('Émilie');
        expect(resolveCanonicalCharacterKey('PlayerBoy', 'cryo')).toBe('Traveler_Cryo');
        expect(resolveCanonicalCharacterKey('Voyageur Pyro')).toBe('Traveler_Pyro');

        expect(getCharacterMeta('Varka')).toEqual({
            key: 'Varka',
            region: 'mondstadt',
            tags: ['hexerei']
        });
        expect(getCharacterMeta('Columbina')).toEqual({
            key: 'Columbina',
            region: 'nodkrai',
            tags: ['moonsign']
        });
        expect(getCharacterMeta('PlayerBoy', 'cryo')).toEqual({
            key: 'Traveler_Cryo',
            region: 'other',
            tags: ['traveler', 'stellar']
        });
    });
});

describe('buffConditions — Niveau 1 (éléments)', () => {
    it('évalue allyElementCount (ex. Zibai A4 Géo / Hydro)', () => {
        const zibai = { nom: 'Zibai', combatStats: { dmgBonusKey: 'geo_dmg_' } };
        const team = [
            { name: 'Illuga', element: 'geo' },
            { name: 'Columbina', element: 'hydro' },
            { name: 'Linnea', element: 'geo' }
        ];
        const ctx = buildTeamContext(zibai, team);

        expect(evaluateAutoCondition({ type: 'allyElementCount', element: 'geo', exact: 1 }, ctx)).toBe(false);
        expect(evaluateAutoCondition({ type: 'allyElementCount', element: 'geo', exact: 2 }, ctx)).toBe(true);
        expect(evaluateAutoCondition({ type: 'allyElementCount', element: 'geo', exact: 3 }, ctx)).toBe(false);
        expect(evaluateAutoCondition({ type: 'allyElementCount', element: 'hydro', exact: 1 }, ctx)).toBe(true);
        expect(evaluateAutoCondition({ type: 'teamElementCount', element: 'geo', exact: 3 }, ctx)).toBe(true);
    });

    it('supporte plusieurs éléments cumulés (ex. Vesna A4 Cryo ou Anémo)', () => {
        const vesna = { nom: 'Vesna', combatStats: { dmgBonusKey: 'anemo_dmg_' } };
        const team = [
            { name: 'Escoffier', element: 'cryo' },
            { name: 'Kazuha', element: 'anemo' },
            { name: 'Furina', element: 'hydro' }
        ];
        const ctx = buildTeamContext(vesna, team);

        expect(evaluateAutoCondition({ type: 'allyElementCount', elements: ['cryo', 'anemo'], exact: 2 }, ctx)).toBe(true);
        expect(evaluateAutoCondition({ type: 'allyElementCount', elements: ['cryo', 'anemo'], exact: 3 }, ctx)).toBe(false);
    });

    it('évalue uniqueElements, sameElementAllies et diffElementAllies', () => {
        const lyney = { nom: 'Lyney', combatStats: { dmgBonusKey: 'pyro_dmg_' } };
        const team = [
            { name: 'Bennett', element: 'pyro' },
            { name: 'Xiangling', element: 'pyro' },
            { name: 'Kazuha', element: 'anemo' }
        ];
        const ctx = buildTeamContext(lyney, team);

        expect(evaluateAutoCondition({ type: 'uniqueElements', exact: 2 }, ctx)).toBe(true);
        expect(evaluateAutoCondition({ type: 'uniqueElements', min: 3 }, ctx)).toBe(false);
        expect(evaluateAutoCondition({ type: 'sameElementAllies', exact: 2 }, ctx)).toBe(true);
        expect(evaluateAutoCondition({ type: 'diffElementAllies', exact: 1 }, ctx)).toBe(true);
    });

    it('gère proprement les slots flex multi-éléments (retourne null si incertain, tranche si garanti)', () => {
        const varka = { nom: 'Varka', combatStats: { dmgBonusKey: 'anemo_dmg_' } };
        const flexTeam = [
            { name: 'Prune', element: 'anemo' },
            { name: 'Durin', element: 'pyro' },
            { role: 'Flex', element: ['hydro', 'cryo'] }
        ];
        const ctx = buildTeamContext(varka, flexTeam);

        // Pyro est garanti présent
        expect(evaluateAutoCondition({ type: 'hasAllyElement', element: 'pyro' }, ctx)).toBe(true);
        // Électro est impossible même avec le slot flex
        expect(evaluateAutoCondition({ type: 'hasAllyElement', element: 'electro' }, ctx)).toBe(false);
        // Hydro et Cryo sont incertains (dépendent du slot flex)
        expect(evaluateAutoCondition({ type: 'hasAllyElement', element: 'hydro' }, ctx)).toBe(null);
        expect(evaluateAutoCondition({ type: 'hasAllyElement', element: 'cryo' }, ctx)).toBe(null);
    });
});

describe('buffConditions — Niveau 2 (régions, tags/factions & logique)', () => {
    it('évalue teamTagCount pour Hexerei et Moonsign', () => {
        const varka = { nom: 'Varka', combatStats: { dmgBonusKey: 'anemo_dmg_' } };
        const hexTeam = [
            { name: 'Prune', element: 'anemo' },
            { name: 'Durin', element: 'pyro' },
            { name: 'Bennett', element: 'pyro' }
        ];
        const hexCtx = buildTeamContext(varka, hexTeam);
        expect(evaluateAutoCondition({ type: 'selfHasTag', tag: 'hexerei' }, hexCtx)).toBe(true);
        expect(evaluateAutoCondition({ type: 'teamTagCount', tag: 'hexerei', min: 2 }, hexCtx)).toBe(true);
        expect(evaluateAutoCondition({ type: 'allyTagCount', tag: 'hexerei', exact: 2 }, hexCtx)).toBe(true);

        const zibai = { nom: 'Zibai', combatStats: { dmgBonusKey: 'geo_dmg_' } };
        const nascentTeam = [
            { name: 'Zhongli', element: 'geo' },
            { name: 'Furina', element: 'hydro' },
            { name: 'Gorou', element: 'geo' }
        ];
        const nascentCtx = buildTeamContext(zibai, nascentTeam);
        expect(evaluateAutoCondition({ type: 'teamTagCount', tag: 'moonsign', exact: 1 }, nascentCtx)).toBe(true);
        expect(evaluateAutoCondition({ type: 'teamTagCount', tag: 'moonsign', min: 2 }, nascentCtx)).toBe(false);

        const ascendantTeam = [
            { name: 'Illuga', element: 'geo' },
            { name: 'Columbina', element: 'hydro' },
            { name: 'Linnea', element: 'geo' }
        ];
        const ascendantCtx = buildTeamContext(zibai, ascendantTeam);
        expect(evaluateAutoCondition({ type: 'teamTagCount', tag: 'moonsign', min: 2 }, ascendantCtx)).toBe(true);
    });

    it('évalue allyRegionCount avec region et excludeRegion (ex. Charlotte A4 / Lithic)', () => {
        const charlotte = { nom: 'Charlotte', combatStats: { dmgBonusKey: 'cryo_dmg_' } };
        const team = [
            { name: 'Furina', element: 'hydro' },
            { name: 'Neuvillette', element: 'hydro' },
            { name: 'Kazuha', element: 'anemo' }
        ];
        const ctx = buildTeamContext(charlotte, team);

        expect(evaluateAutoCondition({ type: 'allyRegionCount', region: 'fontaine', exact: 2 }, ctx)).toBe(true);
        expect(evaluateAutoCondition({ type: 'allyRegionCount', excludeRegion: 'fontaine', exact: 1 }, ctx)).toBe(true);
        expect(evaluateAutoCondition({ type: 'teamRegionCount', region: 'fontaine', exact: 3 }, ctx)).toBe(true);
    });

    it('évalue les combinateurs all / any / not (ex. Fischl Surcharge Hexerei)', () => {
        const fischl = { nom: 'Fischl', combatStats: { dmgBonusKey: 'electro_dmg_' } };
        const overloadHexTeam = [
            { name: 'Durin', element: 'pyro' },
            { name: 'Chevreuse', element: 'pyro' },
            { name: 'Bennett', element: 'pyro' }
        ];
        const ctx = buildTeamContext(fischl, overloadHexTeam);

        const hexOverloadCond = {
            all: [
                { type: 'teamTagCount', tag: 'hexerei', min: 2 },
                { type: 'hasTeamElement', element: 'pyro' }
            ]
        };
        const hexElectroChargedCond = {
            all: [
                { type: 'teamTagCount', tag: 'hexerei', min: 2 },
                { type: 'hasTeamElement', element: 'hydro' }
            ]
        };

        expect(evaluateAutoCondition(hexOverloadCond, ctx)).toBe(true);
        expect(evaluateAutoCondition(hexElectroChargedCond, ctx)).toBe(false);
        expect(evaluateAutoCondition({ not: { type: 'selfHasTag', tag: 'moonsign' } }, ctx)).toBe(true);
    });
});

describe('Varka.json — adaptation automatique des passifs (A1) et constellations (C4)', () => {
    it.each([
        ['DPS Anémo/Pyro', 'Pyro'],
        ['DPS Anémo/Cryo', 'Cryo'],
        ['DPS Anémo/Électro', 'Électro'],
        ['DPS Anémo/Hydro', 'Hydro']
    ])('sélectionne uniquement A1 %s et C4 %s pour le build %s', (buildKey, expectedElemLabel) => {
        const build = varkaConfig.builds[buildKey];
        expect(build).toBeDefined();

        const perso = {
            nom: 'Varka',
            cons: 6,
            combatStats: { dmgBonusKey: 'anemo_dmg_' },
            buffs: buildBuffsFromCharConfig(varkaConfig, 6)
        };

        applyConditionalBuffs(perso, build.team);

        const a1Buffs = perso.buffs.filter(b => b.category === 'Passifs');
        const c4Buffs = perso.buffs.filter(b => b.category === 'Constellation 4');
        const c6Buffs = perso.buffs.filter(b => b.category === 'Constellation 6');

        const activeA1 = a1Buffs.filter(b => b.active);
        const activeC4 = c4Buffs.filter(b => b.active);

        expect(activeA1).toHaveLength(1);
        expect(activeA1[0].name).toContain(expectedElemLabel);

        expect(activeC4).toHaveLength(1);
        expect(activeC4[0].name).toContain(expectedElemLabel);

        // C6 n'est pas conditionnel à l'équipe : reste actif
        expect(c6Buffs).toHaveLength(1);
        expect(c6Buffs[0].active).toBe(true);
    });

    it('applique la priorité PHEC (Pyro > Hydro > Électro > Cryo) si une team custom a plusieurs éléments', () => {
        const perso = {
            nom: 'Varka',
            cons: 4,
            combatStats: { dmgBonusKey: 'anemo_dmg_' },
            buffs: buildBuffsFromCharConfig(varkaConfig, 4)
        };

        const hybridTeam = [
            { name: 'Prune', element: 'anemo' },
            { name: 'Furina', element: 'hydro' },
            { name: 'Shenhe', element: 'cryo' }
        ];

        applyConditionalBuffs(perso, hybridTeam);

        const activeA1 = perso.buffs.filter(b => b.category === 'Passifs' && b.active);
        const activeC4 = perso.buffs.filter(b => b.category === 'Constellation 4' && b.active);

        expect(activeA1).toHaveLength(1);
        expect(activeA1[0].name).toContain('Hydro');
        expect(activeC4).toHaveLength(1);
        expect(activeC4[0].name).toContain('Hydro');
    });

    it('désactive tous les buffs A1 et C4 si aucun allié PHEC n’est dans l’équipe', () => {
        const perso = {
            nom: 'Varka',
            cons: 4,
            combatStats: { dmgBonusKey: 'anemo_dmg_' },
            buffs: buildBuffsFromCharConfig(varkaConfig, 4)
        };

        const nonPhecTeam = [
            { name: 'Prune', element: 'anemo' },
            { name: 'Zhongli', element: 'geo' },
            { name: 'Nahida', element: 'dendro' }
        ];

        applyConditionalBuffs(perso, nonPhecTeam);

        expect(perso.buffs.filter(b => b.category === 'Passifs' && b.active)).toHaveLength(0);
        expect(perso.buffs.filter(b => b.category === 'Constellation 4' && b.active)).toHaveLength(0);
    });

    it('syncBuffAutoConditions réhydrate correctement un ancien snapshot archivé de Varka', () => {
        // Simule un ancien snapshot sans autoCondition, figé sur Pyro
        const legacyBuffs = buildBuffsFromCharConfig(varkaConfig, 4).map(b => {
            const clone = { ...b };
            delete clone.autoCondition;
            delete clone.defaultActive;
            return clone;
        });

        const archivedVarka = {
            nom: 'Varka',
            cons: 4,
            combatStats: { dmgBonusKey: 'anemo_dmg_' },
            buffs: legacyBuffs
        };

        syncBuffAutoConditions(archivedVarka, varkaConfig);
        applyConditionalBuffs(archivedVarka, varkaConfig.builds['DPS Anémo/Cryo'].team);

        const activeA1 = archivedVarka.buffs.filter(b => b.category === 'Passifs' && b.active);
        const activeC4 = archivedVarka.buffs.filter(b => b.category === 'Constellation 4' && b.active);

        expect(activeA1).toHaveLength(1);
        expect(activeA1[0].name).toContain('Cryo');
        expect(activeC4).toHaveLength(1);
        expect(activeC4[0].name).toContain('Cryo');
    });
});

describe('CombatStatsList.getStatBuffBreakdown — cohérence tooltips DGT élémentaires (Varka)', () => {
    it('n’affiche pas le bonus Cryo de Shenhe au survol des DGT Anémo, mais bien au survol des DGT Cryo', () => {
        const perso = {
            baseStats: { atk: 1000 },
            combatStats: { atk: 2600, dmgBonusKey: 'anemo_dmg_', dmgBonus: 0, cryo_dmg_: 0 },
            buffedStats: { atk: 3500, dmgBonusKey: 'anemo_dmg_', dmgBonus: 45, cryo_dmg_: 60 },
            buffs: [
                {
                    name: 'A1 : Équipe avec Cryo',
                    category: 'Passifs',
                    active: true,
                    bonuses: {
                        elemental_dmg_bonus_scaling: { source: 'atk', percent: 0.01, max: 25 },
                        cryo_dmg_bonus_scaling: { source: 'atk', percent: 0.01, max: 25 }
                    }
                },
                {
                    name: 'Dispersion Cryo',
                    category: 'Constellation 4',
                    active: true,
                    bonuses: { anemo_dmg_: 0.2, cryo_dmg_: 0.2 }
                },
                {
                    name: 'Étreinte divine (DGT Cryo)',
                    category: 'Coéquipier : Shenhe',
                    active: true,
                    bonuses: { cryo_dmg_: 0.15 }
                }
            ]
        };

        const anemoBreakdown = getStatBuffBreakdown(perso, 'elemental_dmg_');
        expect(anemoBreakdown.buffs.map(b => b.name)).toEqual([
            'A1 : Équipe avec Cryo',
            'Dispersion Cryo'
        ]);
        expect(anemoBreakdown.buffs.map(b => b.gain)).toEqual([25, 20]);

        const cryoBreakdown = getStatBuffBreakdown(perso, 'cryo_dmg_');
        expect(cryoBreakdown.buffs.map(b => b.name)).toEqual([
            'A1 : Équipe avec Cryo',
            'Dispersion Cryo',
            'Étreinte divine (DGT Cryo)'
        ]);
        expect(cryoBreakdown.buffs.map(b => b.gain)).toEqual([25, 20, 15]);
    });

    it('n’affiche pas un buff elemental_dmg_ générique au survol d’un 2e élément non natif, mais affiche bien les buffs dynamiques', () => {
        const perso = {
            baseStats: { atk: 1000 },
            combatStats: { atk: 2600, dmgBonusKey: 'anemo_dmg_', dmgBonus: 0, electro_dmg_: 0 },
            buffedStats: { atk: 3500, dmgBonusKey: 'anemo_dmg_', dmgBonus: 125, electro_dmg_: 125 },
            buffs: [
                {
                    name: 'A1 : Équipe avec Électro',
                    category: 'Passifs',
                    active: true,
                    bonuses: {
                        elemental_dmg_bonus_scaling: { source: 'atk', percent: 0.01, max: 25 },
                        electro_dmg_bonus_scaling: { source: 'atk', percent: 0.01, max: 25 }
                    }
                },
                {
                    name: 'Dispersion Électro',
                    category: 'Constellation 4',
                    active: true,
                    bonuses: { anemo_dmg_: 0.2, electro_dmg_: 0.2 }
                },
                {
                    name: 'Don céleste',
                    category: 'Coéquipier : Fischl',
                    active: true,
                    bonuses: { anemo_dmg_: 0.4, electro_dmg_: 0.4 }
                },
                {
                    name: 'Parchemin du héros de la cité de braise',
                    category: 'Coéquipier : Iansan',
                    active: true,
                    bonuses: { anemo_dmg_: 0.4, electro_dmg_: 0.4 }
                },
                {
                    name: 'Buff générique elemental_dmg_',
                    category: 'Autre',
                    active: true,
                    bonuses: { elemental_dmg_: 0.12 }
                }
            ]
        };

        const electroBreakdown = getStatBuffBreakdown(perso, 'electro_dmg_');
        expect(electroBreakdown.buffs.map(b => b.name)).toEqual([
            'A1 : Équipe avec Électro',
            'Dispersion Électro',
            'Don céleste',
            'Parchemin du héros de la cité de braise'
        ]);
        expect(electroBreakdown.buffs.map(b => b.gain)).toEqual([25, 20, 40, 40]);
    });
});

const SETS_DIR = path.join(ROOT_DIR, 'data', 'sets');
const WEAPONS_DIR = path.join(ROOT_DIR, 'data', 'weapons');

const VALID_CONDITION_TYPES = new Set([
    'all', 'any', 'not',
    'selfElement', 'selfCons',
    'hasAllyElement', 'hasTeamElement',
    'allyElementCount', 'teamElementCount',
    'uniqueElements', 'sameElementAllies', 'sameElementTeam', 'diffElementAllies',
    'selfHasTag', 'selfRegion',
    'allyTagCount', 'teamTagCount',
    'allyRegionCount', 'teamRegionCount',
    'hasTeammate', 'teamMemberMatchCount'
]);

function assertValidAutoCondition(cond, origin) {
    if (!cond || typeof cond !== 'object') {
        throw new Error(`${origin}: autoCondition invalide`);
    }
    if (Array.isArray(cond.all)) {
        cond.all.forEach((c, i) => assertValidAutoCondition(c, `${origin}.all[${i}]`));
        return;
    }
    if (Array.isArray(cond.any)) {
        cond.any.forEach((c, i) => assertValidAutoCondition(c, `${origin}.any[${i}]`));
        return;
    }
    if (cond.not) {
        assertValidAutoCondition(cond.not, `${origin}.not`);
        return;
    }
    if (!VALID_CONDITION_TYPES.has(cond.type)) {
        throw new Error(`${origin}: type autoCondition inconnu "${cond.type}"`);
    }
    if (Array.isArray(cond.conditions)) {
        cond.conditions.forEach((c, i) => assertValidAutoCondition(c, `${origin}.conditions[${i}]`));
    }
    if (cond.condition) {
        assertValidAutoCondition(cond.condition, `${origin}.condition`);
    }
}

function buildBuffsFromList(list, category, selectMode = 'standard') {
    return list.map((item, idx) => {
        const isActive = item.active !== undefined
            ? item.active
            : (selectMode === 'exclusive' ? idx === list.length - 1 : true);
        const obj = {
            id: `${category}_${idx}`,
            category,
            name: typeof item.label === 'string' ? item.label : (item.label?.fr || String(idx)),
            bonuses: item.stats || {},
            active: isActive,
            selectMode
        };
        if (item.autoCondition) {
            obj.autoCondition = item.autoCondition;
            obj.defaultActive = isActive;
        }
        return obj;
    });
}

describe('Déploiement global des autoCondition — intégrité & scénarios réels', () => {
    it('toutes les autoCondition des JSON (characters, sets, weapons) sont syntaxiquement et sémantiquement valides', () => {
        let count = 0;

        for (const f of fs.readdirSync(CHARS_DIR).filter(x => x.endsWith('.json'))) {
            const d = JSON.parse(fs.readFileSync(path.join(CHARS_DIR, f), 'utf8'));
            for (const g of d.buffs || []) {
                for (const b of (g.buffs || g.data || [])) {
                    if (b.autoCondition) {
                        assertValidAutoCondition(b.autoCondition, `characters/${f}`);
                        count++;
                    }
                }
            }
        }

        for (const f of fs.readdirSync(SETS_DIR).filter(x => x.endsWith('.json'))) {
            const d = JSON.parse(fs.readFileSync(path.join(SETS_DIR, f), 'utf8'));
            for (const k of ['2', '4']) {
                const arr = Array.isArray(d[k]) ? d[k] : [];
                for (const b of arr) {
                    if (b.autoCondition) {
                        assertValidAutoCondition(b.autoCondition, `sets/${f}`);
                        count++;
                    }
                }
            }
        }

        for (const f of fs.readdirSync(WEAPONS_DIR).filter(x => x.endsWith('.json'))) {
            const d = JSON.parse(fs.readFileSync(path.join(WEAPONS_DIR, f), 'utf8'));
            const list = Array.isArray(d.buffs) ? d.buffs : [];
            for (const item of list) {
                const sub = item.buffs || item.data;
                if (Array.isArray(sub)) {
                    for (const b of sub) {
                        if (b.autoCondition) {
                            assertValidAutoCondition(b.autoCondition, `weapons/${f}`);
                            count++;
                        }
                    }
                } else if (item.autoCondition) {
                    assertValidAutoCondition(item.autoCondition, `weapons/${f}`);
                    count++;
                }
            }
        }

        expect(count).toBeGreaterThanOrEqual(80);
    });

    it('Vesna A4 choisit le palier base en C0–C3 et le palier C4 en C4+ selon les alliés Cryo/Anémo', () => {
        const vesnaCfg = JSON.parse(fs.readFileSync(path.join(CHARS_DIR, 'Vesna.json'), 'utf8'));
        const defaultTeam = vesnaCfg.builds['DPS Astrodispersion'].team; // Anastasya(cryo), Vodyanitsa(hydro), Odette(cryo) => 2 Cryo/Anemo

        const vesnaC0 = {
            nom: 'Vesna',
            cons: 0,
            combatStats: { dmgBonusKey: 'anemo_dmg_' },
            buffs: buildBuffsFromCharConfig(vesnaCfg, 0)
        };
        applyConditionalBuffs(vesnaC0, defaultTeam);
        const activeC0 = vesnaC0.buffs.filter(b => b.category.startsWith('A4') && b.active);
        expect(activeC0).toHaveLength(1);
        expect(activeC0[0].name).toBe('2 alliés Cryo ou Anémo');

        const vesnaC4 = {
            nom: 'Vesna',
            cons: 4,
            combatStats: { dmgBonusKey: 'anemo_dmg_' },
            buffs: buildBuffsFromCharConfig(vesnaCfg, 4)
        };
        applyConditionalBuffs(vesnaC4, defaultTeam);
        const activeC4 = vesnaC4.buffs.filter(b => b.category.startsWith('A4') && b.active);
        expect(activeC4).toHaveLength(1);
        expect(activeC4[0].name).toBe('2 alliés Cryo ou Anémo (C4)');
    });

    it('Navia A4 reste au palier 2 (40% ATQ) même avec 3 alliés PHEC', () => {
        const naviaCfg = JSON.parse(fs.readFileSync(path.join(CHARS_DIR, 'Navia.json'), 'utf8'));
        const list = naviaCfg.buffs[0].data;
        const navia = {
            nom: 'Navia',
            cons: 0,
            combatStats: { dmgBonusKey: 'geo_dmg_' },
            buffs: buildBuffsFromList(list, 'Passifs', 'exclusive')
        };
        applyConditionalBuffs(navia, [
            { name: 'Furina', element: 'hydro' },
            { name: 'Bennett', element: 'pyro' },
            { name: 'Xiangling', element: 'pyro' }
        ]);
        const active = navia.buffs.filter(b => b.active);
        expect(active).toHaveLength(1);
        expect(active[0].name).toContain('2 alliés');
    });

    it('Fischl et Cyno adaptent leurs buffs Hexerei / Radiance selon le build choisi', () => {
        const fischlCfg = JSON.parse(fs.readFileSync(path.join(CHARS_DIR, 'Fischl.json'), 'utf8'));
        const fischl = {
            nom: 'Fischl',
            cons: 6,
            combatStats: { dmgBonusKey: 'electro_dmg_' },
            buffs: buildBuffsFromCharConfig(fischlCfg, 6)
        };
        applyConditionalBuffs(fischl, fischlCfg.builds['Sub-DPS Surcharge Hexerei'].team);
        expect(fischl.buffs.filter(b => b.active).map(b => b.name)).toEqual([
            'Hexerei : Nocturne fantomatique (Surcharge - ATQ%)',
            'C6 Hexerei : Oiseau de la nuit éternelle (Surcharge - ATQ%)'
        ]);

        applyConditionalBuffs(fischl, fischlCfg.builds['Sub-DPS Suractivation'].team);
        expect(fischl.buffs.filter(b => b.active)).toHaveLength(0);

        const cynoCfg = JSON.parse(fs.readFileSync(path.join(CHARS_DIR, 'Cyno.json'), 'utf8'));
        const cyno = {
            nom: 'Cyno',
            cons: 1,
            combatStats: { dmgBonusKey: 'electro_dmg_' },
            buffs: buildBuffsFromCharConfig(cynoCfg, 1)
        };
        applyConditionalBuffs(cyno, cynoCfg.builds['DPS Exubérance'].team);
        expect(cyno.buffs[0].active).toBe(false);
        applyConditionalBuffs(cyno, cynoCfg.builds['DPS Astroconduction'].team);
        expect(cyno.buffs[0].active).toBe(true);
    });

    it('Sets clés (GildedDreams, NightOfTheSkysUnveiling, CelestialGift, ADayCarvedFromRisingWinds, Scroll) s’adaptent exactement', () => {
        const gd = JSON.parse(fs.readFileSync(path.join(SETS_DIR, 'GildedDreams.json'), 'utf8'));
        const persoGD = {
            nom: 'Alhaitham',
            combatStats: { dmgBonusKey: 'dendro_dmg_' },
            buffs: buildBuffsFromList(gd['4'], 'Rêve doré (Set)', gd.selectMode)
        };
        applyConditionalBuffs(persoGD, [
            { name: 'Nahida', element: 'dendro' },
            { name: 'Yelan', element: 'hydro' },
            { name: 'Kuki_Shinobu', element: 'electro' }
        ]);
        expect(persoGD.buffs.findIndex(b => b.active)).toBe(2); // 1 même + 2 diff

        const notsu = JSON.parse(fs.readFileSync(path.join(SETS_DIR, 'NightOfTheSkysUnveiling.json'), 'utf8'));
        const persoMoonsign = {
            nom: 'Zibai',
            combatStats: { dmgBonusKey: 'geo_dmg_' },
            buffs: buildBuffsFromList(notsu['4'], 'Nuit (Set)', notsu.selectMode)
        };
        applyConditionalBuffs(persoMoonsign, [
            { name: 'Zhongli', element: 'geo' },
            { name: 'Furina', element: 'hydro' },
            { name: 'Gorou', element: 'geo' }
        ]);
        expect(persoMoonsign.buffs.map(b => b.active)).toEqual([true, false]); // Lueur Naissante (1)

        applyConditionalBuffs(persoMoonsign, [
            { name: 'Illuga', element: 'geo' },
            { name: 'Columbina', element: 'hydro' },
            { name: 'Linnea', element: 'geo' }
        ]);
        expect(persoMoonsign.buffs.map(b => b.active)).toEqual([false, true]); // Lueur Ascendante (2+)

        const cg = JSON.parse(fs.readFileSync(path.join(SETS_DIR, 'CelestialGift.json'), 'utf8'));
        const varkaCG = {
            nom: 'Varka',
            combatStats: { dmgBonusKey: 'anemo_dmg_' },
            buffs: buildBuffsFromList(cg['4'], 'Don céleste (Set)', cg.selectMode)
        };
        applyConditionalBuffs(varkaCG, [
            { name: 'Bennett', element: 'pyro' },
            { name: 'Xiangling', element: 'pyro' },
            { name: 'Faruzan', element: 'anemo' }
        ]);
        expect(varkaCG.buffs.map(b => b.active)).toEqual([true, false]); // 1 Hexerei -> 20%
        applyConditionalBuffs(varkaCG, [
            { name: 'Durin', element: 'pyro' },
            { name: 'Bennett', element: 'pyro' },
            { name: 'Faruzan', element: 'anemo' }
        ]);
        expect(varkaCG.buffs.map(b => b.active)).toEqual([false, true]); // 2 Hexerei -> 40%

        const scroll = JSON.parse(fs.readFileSync(path.join(SETS_DIR, 'ScrollOfTheHeroOfCinderCity.json'), 'utf8'));
        const bennettScroll = {
            nom: 'Bennett',
            combatStats: { dmgBonusKey: 'pyro_dmg_' },
            buffs: buildBuffsFromList(scroll['4'], 'Parchemin (Set)', scroll.selectMode)
        };
        applyConditionalBuffs(bennettScroll, [{ name: 'Furina', element: 'hydro' }]);
        expect(bennettScroll.buffs.map(b => b.active)).toEqual([true, false]);

        const travPyroScroll = {
            nom: 'Voyageur Pyro',
            combatStats: { dmgBonusKey: 'pyro_dmg_' },
            buffs: buildBuffsFromList(scroll['4'], 'Parchemin (Set)', scroll.selectMode)
        };
        applyConditionalBuffs(travPyroScroll, [{ name: 'Furina', element: 'hydro' }]);
        expect(travPyroScroll.buffs.map(b => b.active)).toEqual([true, true]);
    });

    it('Armes clés (TheFirstGreatMagic, WaveridingWhirl, AthameArtis, WintersHeavyHeart) s’adaptent exactement', () => {
        const tfgm = JSON.parse(fs.readFileSync(path.join(WEAPONS_DIR, 'TheFirstGreatMagic.json'), 'utf8'));
        const lyney = {
            nom: 'Lyney',
            combatStats: { dmgBonusKey: 'pyro_dmg_' },
            buffs: buildBuffsFromList(tfgm.buffs, 'TFGM', tfgm.selectMode)
        };
        applyConditionalBuffs(lyney, [
            { name: 'Furina', element: 'hydro' },
            { name: 'Kazuha', element: 'anemo' },
            { name: 'Zhongli', element: 'geo' }
        ]);
        expect(lyney.buffs.map(b => b.active)).toEqual([true, false, false]); // 1 Pyro (lui seul)

        applyConditionalBuffs(lyney, [
            { name: 'Bennett', element: 'pyro' },
            { name: 'Xiangling', element: 'pyro' },
            { name: 'Kazuha', element: 'anemo' }
        ]);
        expect(lyney.buffs.map(b => b.active)).toEqual([false, false, true]); // 3 Pyro

        const wwh = JSON.parse(fs.readFileSync(path.join(WEAPONS_DIR, 'WaveridingWhirl.json'), 'utf8'));
        const mualani = {
            nom: 'Mualani',
            combatStats: { dmgBonusKey: 'hydro_dmg_' },
            buffs: buildBuffsFromList(wwh.buffs, 'WWH', wwh.selectMode)
        };
        applyConditionalBuffs(mualani, [
            { name: 'Mavuika', element: 'pyro' },
            { name: 'Xilonen', element: 'geo' },
            { name: 'Sucrose', element: 'anemo' }
        ]);
        expect(mualani.buffs.map(b => b.active)).toEqual([true, true, false]); // 1 Hydro (Mualani)

        applyConditionalBuffs(mualani, [
            { name: 'Furina', element: 'hydro' },
            { name: 'Mavuika', element: 'pyro' },
            { name: 'Xilonen', element: 'geo' }
        ]);
        expect(mualani.buffs.map(b => b.active)).toEqual([true, true, true]); // 2 Hydro

        const athame = JSON.parse(fs.readFileSync(path.join(WEAPONS_DIR, 'AthameArtis.json'), 'utf8'));
        const durin = {
            nom: 'Durin',
            combatStats: { dmgBonusKey: 'pyro_dmg_' },
            buffs: buildBuffsFromList(athame.buffs, 'Athame', athame.selectMode)
        };
        applyConditionalBuffs(durin, [
            { name: 'Bennett', element: 'pyro' },
            { name: 'Xiangling', element: 'pyro' },
            { name: 'Kazuha', element: 'anemo' }
        ]);
        expect(durin.buffs.map(b => b.active)).toEqual([true, false]); // 1 Hexerei -> 20%
        applyConditionalBuffs(durin, [
            { name: 'Varka', element: 'anemo' },
            { name: 'Bennett', element: 'pyro' },
            { name: 'Kazuha', element: 'anemo' }
        ]);
        expect(durin.buffs.map(b => b.active)).toEqual([false, true]); // 2 Hexerei -> 35%

        const whh = JSON.parse(fs.readFileSync(path.join(WEAPONS_DIR, 'WintersHeavyHeart.json'), 'utf8'));
        const whhBuffs = [
            ...buildBuffsFromList(whh.buffs[0].buffs, 'WHH_Cryo', 'exclusive'),
            ...buildBuffsFromList(whh.buffs[1].buffs, 'WHH_Electro', 'exclusive'),
            ...buildBuffsFromList(whh.buffs[2].buffs, 'WHH_Radiance', 'exclusive')
        ];
        const mitya = {
            nom: 'Mitya',
            combatStats: { dmgBonusKey: 'electro_dmg_' },
            buffs: whhBuffs
        };
        // Avec Radiance (Mitya stellar + Odette cryo + Danica electro) => seul groupe 2 actif (3 Cryo/Électro)
        applyConditionalBuffs(mitya, [
            { name: 'Odette', element: 'cryo' },
            { name: 'Danica', element: 'electro' },
            { name: 'Kazuha', element: 'anemo' }
        ]);
        expect(mitya.buffs.filter(b => b.category === 'WHH_Cryo' && b.active)).toHaveLength(0);
        expect(mitya.buffs.filter(b => b.category === 'WHH_Electro' && b.active)).toHaveLength(0);
        expect(mitya.buffs.filter(b => b.category === 'WHH_Radiance' && b.active).map(b => b.name)).toEqual(['3 Alliés Cryo ou Électro']);

        // Sans Radiance (aucun Cryo) => groupes normaux actifs (2 Électro), Radiance off
        applyConditionalBuffs(mitya, [
            { name: 'Fischl', element: 'electro' },
            { name: 'Nahida', element: 'dendro' },
            { name: 'Kazuha', element: 'anemo' }
        ]);
        expect(mitya.buffs.filter(b => b.category === 'WHH_Cryo' && b.active)).toHaveLength(0);
        expect(mitya.buffs.filter(b => b.category === 'WHH_Electro' && b.active).map(b => b.name)).toEqual(['2 Alliés Électro']);
        expect(mitya.buffs.filter(b => b.category === 'WHH_Radiance' && b.active)).toHaveLength(0);

        const cb = JSON.parse(fs.readFileSync(path.join(WEAPONS_DIR, 'ChainBreaker.json'), 'utf8'));
        const chasca = {
            nom: 'Chasca',
            combatStats: { dmgBonusKey: 'anemo_dmg_' },
            buffs: buildBuffsFromList(cb.buffs, 'ChainBreaker', cb.selectMode)
        };
        // Chasca (Natlan) + Mavuika (Natlan + Pyro) + Citlali (Natlan + Cryo) + Bennett (Pyro) => 4 stacks sans double-comptage
        applyConditionalBuffs(chasca, [
            { name: 'Mavuika', element: 'pyro' },
            { name: 'Citlali', element: 'cryo' },
            { name: 'Bennett', element: 'pyro' }
        ]);
        expect(chasca.buffs.map(b => b.active)).toEqual([false, false, false, true]);

        // Ganyu (Liyue, Cryo) + Shenhe (Liyue, Cryo) + Escoffier (Fontaine, Cryo) + Furina (Fontaine, Hydro) => 1 stack
        const ganyu = {
            nom: 'Ganyu',
            combatStats: { dmgBonusKey: 'cryo_dmg_' },
            buffs: buildBuffsFromList(cb.buffs, 'ChainBreaker', cb.selectMode)
        };
        applyConditionalBuffs(ganyu, [
            { name: 'Shenhe', element: 'cryo' },
            { name: 'Escoffier', element: 'cryo' },
            { name: 'Furina', element: 'hydro' }
        ]);
        expect(ganyu.buffs.map(b => b.active)).toEqual([true, false, false, false]);

        // Mono-Pyro hors Natlan => 0 stack
        const lyneyCB = {
            nom: 'Lyney',
            combatStats: { dmgBonusKey: 'pyro_dmg_' },
            buffs: buildBuffsFromList(cb.buffs, 'ChainBreaker', cb.selectMode)
        };
        applyConditionalBuffs(lyneyCB, [
            { name: 'Bennett', element: 'pyro' },
            { name: 'Xiangling', element: 'pyro' },
            { name: 'Dehya', element: 'pyro' }
        ]);
        expect(lyneyCB.buffs.map(b => b.active)).toEqual([false, false, false, false]);
    });
});
