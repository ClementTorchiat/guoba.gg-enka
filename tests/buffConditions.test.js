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
