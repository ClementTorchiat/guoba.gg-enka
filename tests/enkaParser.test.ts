import { describe, it, expect, vi, afterEach } from 'vitest';
import { parseEnkaData } from '../src/server/enkaParser.ts';

afterEach(() => {
    vi.restoreAllMocks();
});

describe('enkaParser — parseEnkaData offline resolution', () => {
    it('returns empty array on null, empty, or malformed payloads', async () => {
        expect(await parseEnkaData(null)).toEqual([]);
        expect(await parseEnkaData({})).toEqual([]);
        expect(await parseEnkaData({ playerInfo: { nickname: 'Test' } })).toEqual([]);
    });

    it('parses standard avatar, weapon refinement, fightProps, and artifacts offline via local snapshots', async () => {
        const fetchSpy = vi.spyOn(globalThis, 'fetch');

        const payload = {
            avatarInfoList: [
                {
                    avatarId: 10000002, // Ayaka in enka_avatars_min.json
                    propMap: { '4001': { val: '90' } },
                    talentIdList: [21, 22],
                    fightPropMap: {
                        '20': 0.425,   // 42.5% CR
                        '22': 2.412,   // 241.2% CD
                        '23': 1.35,    // 135% ER
                        '28': 40,
                        '46': 0.616,   // Cryo DMG
                        '2000': 19500,
                        '2001': 2100,
                        '2002': 820
                    },
                    equipList: [
                        {
                            flat: {
                                itemType: 'ITEM_WEAPON',
                                icon: 'UI_EquipIcon_Sword_Narukami.png'
                            },
                            weapon: {
                                level: 90,
                                affixMap: { '111509': 2 } // R3
                            }
                        },
                        {
                            flat: {
                                itemType: 'ITEM_RELIQUARY',
                                equipType: 'EQUIP_BRACER',
                                icon: 'UI_RelicIcon_15025_1.png', // present in enka_relics_min.json
                                rankLevel: 5,
                                reliquaryMainstat: {
                                    mainPropId: 'FIGHT_PROP_HP',
                                    statValue: 4780
                                },
                                reliquarySubstats: [
                                    { appendPropId: 'FIGHT_PROP_CRITICAL', statValue: 10.5 },
                                    { appendPropId: 'FIGHT_PROP_CRITICAL_HURT', statValue: 21.0 },
                                    { appendPropId: 'FIGHT_PROP_ATTACK_PERCENT', statValue: 5.8 },
                                    { appendPropId: 'FIGHT_PROP_CHARGE_EFFICIENCY', statValue: 6.5 }
                                ]
                            }
                        }
                    ]
                }
            ]
        };

        const result = await parseEnkaData(payload);

        expect(fetchSpy).not.toHaveBeenCalled();
        expect(result).toHaveLength(1);

        const ayaka = result[0];
        expect(ayaka.id).toBe('10000002');
        expect(ayaka.name).toBe('Ayaka');
        expect(ayaka.element).toBe('Ice');
        expect(ayaka.cons).toBe(2);
        expect(ayaka.weapon).toEqual({
            icon: 'UI_EquipIcon_Sword_Narukami',
            level: 90,
            refinement: 3
        });
        expect(ayaka.buffedStats.cr).toBeCloseTo(42.5, 2);
        expect(ayaka.stats.critRate).toBeCloseTo(0.425, 4);
        expect(ayaka.stats.dmgBonus).toBeCloseTo(0.616, 3);

        expect(ayaka.artefacts).toHaveLength(1);
        expect(ayaka.artefacts[0].type).toBe('EQUIP_BRACER');
        expect(ayaka.artefacts[0].setKey).not.toBe('UnknownSet');
        expect(ayaka.artefacts[0].mainStat).toEqual({ key: 'hp', value: 4780 });
        expect(ayaka.artefacts[0].subStats).toEqual([
            { key: 'critRate_', value: 10.5 },
            { key: 'critDMG_', value: 21.0 },
            { key: 'atk_', value: 5.8 },
            { key: 'enerRech_', value: 6.5 }
        ]);
    });

    it('resolves Traveler and Manekin compound skillDepotId avatars accurately', async () => {
        const fetchSpy = vi.spyOn(globalThis, 'fetch');

        const payload = {
            avatarInfoList: [
                { avatarId: 10000005, skillDepotId: 504, equipList: [], fightPropMap: {} },
                { avatarId: 10000117, skillDepotId: 11702, equipList: [], fightPropMap: {} }
            ]
        };

        const result = await parseEnkaData(payload);
        expect(fetchSpy).not.toHaveBeenCalled();
        expect(result).toHaveLength(2);
        expect(result[0].name).toBe('Traveler_Anemo');
        expect(result[0].element).toBe('Wind');
        expect(result[1].name).toBe('Manekin');
        expect(result[1].element).toBe('Fire');
    });
});
