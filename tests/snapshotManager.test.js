import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockDb = new Map();

vi.mock('../src/scripts/db.js', () => ({
    idbGet: vi.fn(async (key) => mockDb.has(key) ? structuredClone(mockDb.get(key)) : undefined),
    idbSet: vi.fn(async (key, value) => { mockDb.set(key, structuredClone(value)); }),
    idbDel: vi.fn(async (key) => { mockDb.delete(key); })
}));

import {
    getCharacterKey,
    getStoredSnapshots,
    saveStoredSnapshots,
    getArchivedCharacters,
    countArchivedCharacters,
    removeStoredSnapshots,
    clearStoredSnapshots
} from '../src/scripts/snapshotManager.js';

const UID = '700123456';

function buildFixtureSnapshots() {
    return {
        '10000089': { id: 10000089, nom: 'Furina', isArchived: false, inShowcase: true },
        '10000025': { id: 10000025, nom: 'Xingqiu', isArchived: true, inShowcase: false, snapshotDate: 1700000000000 },
        '10000005-508': { id: 10000005, skillDepotId: 508, nom: 'Voyageur Dendro', isArchived: true, inShowcase: false, snapshotDate: 1700000001000 },
        '10000005-502': { id: 10000005, skillDepotId: 502, nom: 'Voyageur Pyro', isArchived: true, inShowcase: false, snapshotDate: 1700000002000 },
        '10000032': { id: 10000032, nom: 'Bennett', isArchived: true, inShowcase: false, snapshotDate: 1700000003000 }
    };
}

describe('snapshotManager — selective archive removal', () => {
    beforeEach(async () => {
        mockDb.clear();
        const snapshots = buildFixtureSnapshots();
        await saveStoredSnapshots(UID, snapshots);
        mockDb.set(`guoba_cached_chars_${UID}`, Object.values(snapshots));
    });

    it('computes compound keys for Traveler variants and simple keys otherwise', () => {
        expect(getCharacterKey({ id: 10000025 })).toBe('10000025');
        expect(getCharacterKey({ id: 10000005, skillDepotId: 508 })).toBe('10000005-508');
        expect(getCharacterKey({ id: 10000005, skillDepotId: 502 })).toBe('10000005-502');
    });

    it('lists only archived characters sorted alphabetically', async () => {
        const archived = await getArchivedCharacters(UID);
        expect(archived.map(e => e.perso.nom)).toEqual([
            'Bennett',
            'Voyageur Dendro',
            'Voyageur Pyro',
            'Xingqiu'
        ]);
        expect(await countArchivedCharacters(UID)).toBe(4);
    });

    it('removes a single specific archived character without touching others', async () => {
        const res = await removeStoredSnapshots(UID, ['10000025']);
        expect(res.removedCount).toBe(1);
        expect(res.remainingCount).toBe(3);
        expect(res.removedKeys).toEqual(['10000025']);

        const stored = await getStoredSnapshots(UID);
        expect(stored['10000025']).toBeUndefined();
        expect(stored['10000089']).toBeDefined();
        expect(stored['10000032']).toBeDefined();
        expect(await countArchivedCharacters(UID)).toBe(3);

        const cachedChars = mockDb.get(`guoba_cached_chars_${UID}`);
        expect(cachedChars.map(c => getCharacterKey(c))).not.toContain('10000025');
        expect(cachedChars).toHaveLength(4);
    });

    it('removes one Traveler element variant while preserving another', async () => {
        const res = await removeStoredSnapshots(UID, ['10000005-508']);
        expect(res.removedCount).toBe(1);
        expect(res.remainingCount).toBe(3);

        const stored = await getStoredSnapshots(UID);
        expect(stored['10000005-508']).toBeUndefined();
        expect(stored['10000005-502']).toBeDefined();
    });

    it('removes multiple selected archived characters and never removes active showcase characters', async () => {
        const res = await removeStoredSnapshots(UID, ['10000089', '10000032', '10000005-502']);
        expect(res.removedCount).toBe(2);
        expect(res.remainingCount).toBe(2);

        const stored = await getStoredSnapshots(UID);
        expect(stored['10000089']).toBeDefined();
        expect(stored['10000089'].isArchived).toBe(false);
        expect(stored['10000032']).toBeUndefined();
        expect(stored['10000005-502']).toBeUndefined();
        expect(stored['10000025']).toBeDefined();
        expect(stored['10000005-508']).toBeDefined();
    });

    it('clearStoredSnapshots removes all archived characters while preserving showcase characters and syncing cache', async () => {
        const ok = await clearStoredSnapshots(UID);
        expect(ok).toBe(true);
        expect(await countArchivedCharacters(UID)).toBe(0);

        const stored = await getStoredSnapshots(UID);
        expect(Object.keys(stored)).toEqual(['10000089']);

        const cachedChars = mockDb.get(`guoba_cached_chars_${UID}`);
        expect(cachedChars.map(c => getCharacterKey(c))).toEqual(['10000089']);
    });
});
