import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
    TEAMMATE_PRESETS,
    resolveAlternativeEntry,
    hasTeamAlternatives,
    hasSlotAlternatives,
    getSlotTeamPool,
    getBuildTeamPool,
    getEffectiveTeam,
    isTeamCustomized,
    isSlotCustomized,
    setCustomTeammate,
    resetCustomTeam,
    isTeammateOwned,
    adaptTeamToOwnedBox,
    getTeammateFullKey,
    setActiveTeamUid,
    getCharBuildStorageKey,
    resetCustomTeamsMemoryCache
} from '../src/scripts/teamCustomization.js';
import { renderTeamAdvisor } from '../src/components/roadmap/TeamAdvisor.js';

const CHARS_DIR = path.resolve(process.cwd(), 'data/characters');
const SET_MAP = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'src/data/set_name_mapping.json'), 'utf8'));
const WPN_MAP = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'src/data/weapon_name_mapping.json'), 'utf8'));
const VALID_SET_KEYS = new Set(Object.values(SET_MAP));
const VALID_WPN_KEYS = new Set(Object.values(WPN_MAP));

function makeSandroneFixture() {
    const sandrone = JSON.parse(fs.readFileSync(path.join(CHARS_DIR, 'Sandrone.json'), 'utf8'));
    const buildKey = 'DPS Astroconduction';
    const build = { ...sandrone.builds[buildKey], key: buildKey };
    return {
        id: 10000141,
        nom: 'Sandrone',
        activeBuild: build,
        charConfig: sandrone
    };
}

describe('teamCustomization — presets, swaps, persistence & box adaptation', () => {
    beforeEach(() => {
        resetCustomTeamsMemoryCache();
    });

    it('resolves string presets, preset overrides, and inline objects cleanly', () => {
        const fromPreset = resolveAlternativeEntry('Anastasya_SubDPS');
        expect(fromPreset).toMatchObject({
            name: 'Anastasya',
            element: 'cryo',
            artifact: 'HeartOfTheFurnace',
            weapon: 'BreezeborneRefrain'
        });

        const withOverride = resolveAlternativeEntry({
            preset: 'Sucrose_VV_TTDS',
            weapon: 'SacrificialFragments'
        });
        expect(withOverride).toMatchObject({
            name: 'Sucrose',
            artifact: 'ViridescentVenerer',
            weapon: 'SacrificialFragments'
        });

        const inline = resolveAlternativeEntry({
            role: 'Support',
            name: 'Diona',
            element: 'cryo',
            artifact: 'NoblesseOblige'
        });
        expect(inline.name).toBe('Diona');
    });

    it('never mutates build.team when customizing slots and supports clean reset', () => {
        const perso = makeSandroneFixture();
        const originalSnapshot = JSON.stringify(perso.activeBuild.team);

        expect(hasTeamAlternatives(perso.activeBuild)).toBe(true);
        expect(isTeamCustomized(perso)).toBe(false);

        const pool = getBuildTeamPool(perso.activeBuild);
        const mitya = pool.find(m => m.name === 'Mitya');
        expect(mitya).toBeDefined();

        expect(setCustomTeammate(perso, 2, mitya._key)).toBe(true);
        expect(JSON.stringify(perso.activeBuild.team)).toBe(originalSnapshot);
        expect(isTeamCustomized(perso)).toBe(true);
        expect(isSlotCustomized(perso, 2)).toBe(true);
        expect(isSlotCustomized(perso, 0)).toBe(false);

        const effective = getEffectiveTeam(perso);
        expect(effective.map(m => m.name)).toEqual(['Yae', 'Odette', 'Mitya']);

        expect(resetCustomTeam(perso)).toBe(true);
        expect(isTeamCustomized(perso)).toBe(false);
        expect(getEffectiveTeam(perso).map(m => m.name)).toEqual(['Yae', 'Odette', 'Danica']);
    });

    it('prevents cross-slot duplicates cleanly when selecting a shared alternative already used in another slot', () => {
        const mavuikaData = JSON.parse(fs.readFileSync(path.join(CHARS_DIR, 'Mavuika.json'), 'utf8'));
        const buildKey = 'DPS Fonte';
        const mavuika = {
            id: 10000106,
            nom: 'Mavuika',
            activeBuild: { ...mavuikaData.builds[buildKey], key: buildKey },
            charConfig: mavuikaData
        };

        // Put Iansan into slot 1 (Xilonen's slot)
        const slot1Pool = getSlotTeamPool(mavuika.activeBuild, 1);
        const iansanSlot1 = slot1Pool.find(m => m.name === 'Iansan');
        expect(iansanSlot1).toBeDefined();
        expect(setCustomTeammate(mavuika, 1, iansanSlot1._key)).toBe(true);
        expect(getEffectiveTeam(mavuika).map(m => m.name)).toEqual(['Citlali', 'Iansan', 'Bennett']);

        // Now put Iansan into slot 2 (Bennett's slot) -> slot 1 must reset to Xilonen (Bennett is not valid in slot 1)
        const slot2Pool = getSlotTeamPool(mavuika.activeBuild, 2);
        const iansanSlot2 = slot2Pool.find(m => m.name === 'Iansan');
        expect(iansanSlot2).toBeDefined();
        expect(setCustomTeammate(mavuika, 2, iansanSlot2._key)).toBe(true);

        const names = getEffectiveTeam(mavuika).map(m => m.name);
        expect(names).toEqual(['Citlali', 'Xilonen', 'Iansan']);
        expect(new Set(names).size).toBe(3);
    });

    it('isolates persisted custom teams per UID so viewing another profile never leaks or overwrites', () => {
        const perso = makeSandroneFixture();
        const slot2Pool = getSlotTeamPool(perso.activeBuild, 2);
        const mitya = slot2Pool.find(m => m.name === 'Mitya');
        const qiqi = slot2Pool.find(m => m.name === 'Qiqi');

        setActiveTeamUid('700000001');
        expect(getCharBuildStorageKey(perso)).toBe('700000001::10000141::DPS Astroconduction');
        expect(setCustomTeammate(perso, 2, mitya._key)).toBe(true);
        expect(getEffectiveTeam(perso).map(m => m.name)).toEqual(['Yae', 'Odette', 'Mitya']);

        // Switch to another UID -> sees default team, untouched
        setActiveTeamUid('700000002');
        expect(isTeamCustomized(perso)).toBe(false);
        expect(getEffectiveTeam(perso).map(m => m.name)).toEqual(['Yae', 'Odette', 'Danica']);

        // Customizing UID B must NOT overwrite UID A
        expect(setCustomTeammate(perso, 2, qiqi._key)).toBe(true);
        expect(getEffectiveTeam(perso).map(m => m.name)).toEqual(['Yae', 'Odette', 'Qiqi']);

        setActiveTeamUid('700000001');
        expect(getEffectiveTeam(perso).map(m => m.name)).toEqual(['Yae', 'Odette', 'Mitya']);
    });

    it('detects owned characters via display names and aliases and adapts team to box', () => {
        const perso = makeSandroneFixture();
        const ownedBox = [
            { nom: 'Sandrone', image: '/ui/UI_AvatarIcon_Side_MarionetteNew.png' },
            { nom: 'Yae Miko', image: '/ui/UI_AvatarIcon_Side_Yae.png' },
            { nom: 'Fischl', image: '/ui/UI_AvatarIcon_Side_Fischl.png' },
            { nom: 'Diona', image: '/ui/UI_AvatarIcon_Side_Diona.png' }
        ];

        expect(isTeammateOwned({ name: 'Yae', element: 'electro' }, ownedBox)).toBe(true);
        expect(isTeammateOwned({ name: 'Danica', element: 'electro' }, ownedBox)).toBe(false);

        const replaced = adaptTeamToOwnedBox(perso, ownedBox);
        expect(replaced).toBe(2);

        const adaptedNames = getEffectiveTeam(perso).map(m => m.name);
        expect(adaptedNames[0]).toBe('Yae');
        expect(adaptedNames).toContain('Diona');
        expect(adaptedNames).toContain('Fischl');
        expect(new Set(adaptedNames).size).toBe(3);
    });

    it('validates all presets in teammate_presets.json and all per-slot alternatives across character files', () => {
        for (const [presetKey, preset] of Object.entries(TEAMMATE_PRESETS)) {
            expect(preset.name, `Preset ${presetKey} missing name`).toBeTruthy();
            expect(preset.element, `Preset ${presetKey} missing element`).toBeTruthy();
            if (preset.artifact) {
                expect(VALID_SET_KEYS.has(preset.artifact), `Invalid artifact ${preset.artifact} in preset ${presetKey}`).toBe(true);
            }
            if (preset.weapon) {
                expect(VALID_WPN_KEYS.has(preset.weapon), `Invalid weapon ${preset.weapon} in preset ${presetKey}`).toBe(true);
            }
        }

        const charFiles = fs.readdirSync(CHARS_DIR).filter(f => f.endsWith('.json'));
        let customizableBuildCount = 0;

        for (const file of charFiles) {
            const data = JSON.parse(fs.readFileSync(path.join(CHARS_DIR, file), 'utf8'));
            for (const [buildKey, build] of Object.entries(data.builds || {})) {
                if (!hasTeamAlternatives(build)) continue;
                customizableBuildCount++;
                (build.team || []).forEach((slot, idx) => {
                    if (!hasSlotAlternatives(build, idx)) return;
                    const rawAlts = Array.isArray(slot.alternatives) ? slot.alternatives : [];
                    for (const entry of rawAlts) {
                        const resolved = resolveAlternativeEntry(entry);
                        expect(resolved, `Unresolved alternative ${JSON.stringify(entry)} in ${file}:${buildKey}[${idx}]`).not.toBeNull();
                        if (resolved.artifact) {
                            expect(VALID_SET_KEYS.has(resolved.artifact), `Invalid artifact ${resolved.artifact} in ${file}:${buildKey}[${idx}]`).toBe(true);
                        }
                        if (resolved.weapon) {
                            expect(VALID_WPN_KEYS.has(resolved.weapon), `Invalid weapon ${resolved.weapon} in ${file}:${buildKey}[${idx}]`).toBe(true);
                        }
                    }
                    const slotPool = getSlotTeamPool(build, idx);
                    const keys = slotPool.map(p => getTeammateFullKey(p));
                    expect(new Set(keys).size).toBe(keys.length);
                });
            }
        }

        expect(customizableBuildCount).toBeGreaterThanOrEqual(5);
    });
});

describe('TeamAdvisor — integration with teamCustomization & teamAlternatives', () => {
    const prevWindow = globalThis.window;

    beforeEach(() => {
        resetCustomTeamsMemoryCache();
        globalThis.window = {
            GUOBA_LANG: 'fr',
            roadmapOnlyOwnedTeams: false,
            roadmapNoDuplicateTeams: false
        };
    });

    afterEach(() => {
        if (prevWindow === undefined) {
            delete globalThis.window;
        } else {
            globalThis.window = prevWindow;
        }
    });

    function makeDpsCharacter(fileName, nom, id, dmgBonusKey) {
        const charConfig = JSON.parse(fs.readFileSync(path.join(CHARS_DIR, fileName), 'utf8'));
        const firstBuildKey = Object.keys(charConfig.builds)[0];
        const activeBuild = { ...charConfig.builds[firstBuildKey], key: firstBuildKey };
        return {
            id,
            nom,
            image: `/ui/UI_AvatarIcon_Side_${nom}.png`,
            combatStats: { dmgBonusKey },
            artefacts: [],
            activeBuild,
            charConfig
        };
    }

    it('uses user-customized teammates from storage in Recommended Teams', () => {
        const sandrone = makeDpsCharacter('Sandrone.json', 'Sandrone', 10000141, 'cryo_dmg_');
        const pool = getBuildTeamPool(sandrone.activeBuild);
        const qiqi = pool.find(m => m.name === 'Qiqi');
        expect(qiqi).toBeDefined();

        expect(setCustomTeammate(sandrone, 2, qiqi._key)).toBe(true);

        const html = renderTeamAdvisor([sandrone]);
        expect(html).toContain('Sandrone');
        expect(html).toContain('Qiqi');
        expect(html).not.toContain('alt="Danica"');
    });

    it('fills missing default slots from teamAlternatives in declared priority order without stealing owned slots', () => {
        globalThis.window.roadmapOnlyOwnedTeams = true;

        const sandrone = makeDpsCharacter('Sandrone.json', 'Sandrone', 10000141, 'cryo_dmg_');
        // Default team: Yae (electro), Odette (cryo), Danica (electro)
        // teamAlternatives order: Mitya > Alyosha > Anastasya > Qiqi > Diona > Fischl > ...
        // User owns Yae, Odette, Alyosha, Fischl -> missing Danica must be replaced by Alyosha (not Fischl)
        const characters = [
            sandrone,
            { nom: 'Yae Miko', image: '/ui/UI_AvatarIcon_Side_Yae.png', artefacts: [] },
            { nom: 'Odette', image: '/ui/UI_AvatarIcon_Side_Odette.png', artefacts: [] },
            { nom: 'Alyosha', image: '/ui/UI_AvatarIcon_Side_Alyosha.png', artefacts: [] },
            { nom: 'Fischl', image: '/ui/UI_AvatarIcon_Side_Fischl.png', artefacts: [] }
        ];

        const html = renderTeamAdvisor(characters);
        expect(html).toContain('Sandrone');
        expect(html).toContain('Yae Miko');
        expect(html).toContain('Odette');
        expect(html).toContain('Alyosha');
        expect(html).not.toContain('alt="Danica"');
        expect(html).not.toContain('alt="Fischl"');
    });

    it('substitutes blocked teammates via teamAlternatives when noDuplicates is enabled', () => {
        globalThis.window.roadmapNoDuplicateTeams = true;

        // Give Sandrone a higher-scoring artifact so Sandrone is picked first and blocks Yae, Odette, Danica
        const sandrone = makeDpsCharacter('Sandrone.json', 'Sandrone', 10000141, 'cryo_dmg_');
        sandrone.artefacts = [{
            slot: 'EQUIP_BRACER',
            set: 'EpochalAdvent',
            rarity: 5,
            level: 20,
            mainStat: { key: 'hp', value: 4780 },
            subStats: [
                { key: 'critRate_', value: 15 },
                { key: 'critDMG_', value: 30 },
                { key: 'atk_', value: 15 }
            ]
        }];

        // Anastasya DPS Astroconduction shares Danica (and potentially Yae/Odette) — with teamAlternatives,
        // Anastasya should still get a full duplicate-free team instead of being dropped!
        const anastasya = makeDpsCharacter('Anastasya.json', 'Anastasya', 10000149, 'cryo_dmg_');

        const html = renderTeamAdvisor([sandrone, anastasya]);
        expect(html).toContain('#1 - Sandrone');
        expect(html).toContain('#2 - Anastasya');

        // Ensure Danica is not rendered twice across the two cards
        const danicaMatches = html.match(/alt="Danica"/g) || [];
        expect(danicaMatches.length).toBeLessThanOrEqual(1);
    });

    it('applies -10% simulated efficiency per non-default ally for ranking in TeamAdvisor only', () => {
        const makeFlower = (cr, cd, atk) => ({
            slot: 'EQUIP_BRACER',
            set: 'EpochalAdvent',
            rarity: 5,
            level: 20,
            mainStat: { key: 'hp', value: 4780 },
            subStats: [
                { key: 'critRate_', value: cr },
                { key: 'critDMG_', value: cd },
                { key: 'atk_', value: atk }
            ]
        });

        // Sandrone has a slightly stronger flower than Vesna, so normally Sandrone is #1
        const sandrone = makeDpsCharacter('Sandrone.json', 'Sandrone', 10000141, 'cryo_dmg_');
        sandrone.artefacts = [makeFlower(15, 30, 15)];

        const vesna = makeDpsCharacter('Vesna.json', 'Vesna', 10000145, 'anemo_dmg_');
        vesna.artefacts = [makeFlower(14, 28, 14)];

        const baselineHtml = renderTeamAdvisor([sandrone, vesna]);
        expect(baselineHtml).toContain('#1 - Sandrone');
        expect(baselineHtml).toContain('#2 - Vesna');

        // Replacing 1 default ally on Sandrone with an alternative (Qiqi in slot 2) applies -10% in TeamAdvisor
        // so Vesna (default team, 0 penalty) overtakes Sandrone!
        const slot2Pool = getSlotTeamPool(sandrone.activeBuild, 2);
        const qiqi = slot2Pool.find(m => m.name === 'Qiqi');
        expect(setCustomTeammate(sandrone, 2, qiqi._key)).toBe(true);
        const penalizedHtml = renderTeamAdvisor([sandrone, vesna]);
        expect(penalizedHtml).toContain('#1 - Vesna');
        expect(penalizedHtml).toContain('#2 - Sandrone');
        expect(penalizedHtml).toContain('− 10%');
    });

    it('never recommends Mavuika Melt without a Cryo slot and solves shared alternatives via backtracking', () => {
        globalThis.window.roadmapOnlyOwnedTeams = true;

        const mavuika = makeDpsCharacter('Mavuika.json', 'Mavuika', 10000106, 'pyro_dmg_');

        // Case 1: Only Iansan, Kazuha, Sucrose owned -> NO Cryo applicator for slot 0 -> Mavuika Melt must NOT be recommended!
        const noCryoHtml = renderTeamAdvisor([
            mavuika,
            { nom: 'Iansan', image: '/ui/UI_AvatarIcon_Side_Iansan.png', artefacts: [] },
            { nom: 'Kaedehara Kazuha', image: '/ui/UI_AvatarIcon_Side_Kazuha.png', artefacts: [] },
            { nom: 'Sucrose', image: '/ui/UI_AvatarIcon_Side_Sucrose.png', artefacts: [] }
        ]);
        expect(noCryoHtml).not.toContain('DPS Fonte');

        // Case 2: Rosaria (Cryo slot 0) + Kazuha (slot 1) + Iansan (shared slot 1 & 2, only option for slot 2)
        // Backtracking must assign Rosaria -> slot 0, Kazuha -> slot 1, Iansan -> slot 2!
        const withCryoHtml = renderTeamAdvisor([
            mavuika,
            { nom: 'Rosaria', image: '/ui/UI_AvatarIcon_Side_Rosaria.png', artefacts: [] },
            { nom: 'Kaedehara Kazuha', image: '/ui/UI_AvatarIcon_Side_Kazuha.png', artefacts: [] },
            { nom: 'Iansan', image: '/ui/UI_AvatarIcon_Side_Iansan.png', artefacts: [] }
        ]);
        expect(withCryoHtml).toContain('DPS Fonte');
        expect(withCryoHtml).toContain('Rosaria');
        expect(withCryoHtml).toContain('Kaedehara Kazuha');
        expect(withCryoHtml).toContain('Iansan');
    });
});
