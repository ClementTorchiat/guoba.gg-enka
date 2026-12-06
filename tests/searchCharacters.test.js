import { describe, it, expect } from 'vitest';
import { parseArgs, searchCharacters, normalizeText } from '../scripts/search-characters.js';

describe('scripts/search-characters — recherche automatisée', () => {
    it('normalise les accents, la casse et les underscores', () => {
        expect(normalizeText('Émilie')).toBe('emilie');
        expect(normalizeText('Yae_Miko')).toBe('yae miko');
        expect(normalizeText('Ancien rituel royal')).toBe('ancien rituel royal');
    });

    it('parse les arguments positionnels, les flags -- et la syntaxe clé:valeur', () => {
        expect(parseArgs(['Alyosha'])).toMatchObject({ teammate: 'Alyosha' });
        expect(parseArgs(['set:NoblesseOblige', 'team-only'])).toMatchObject({
            set: 'NoblesseOblige',
            teamOnly: true,
        });
        expect(parseArgs(['--role', 'Support', '--element=electro', '--exact'])).toMatchObject({
            role: 'Support',
            element: 'electro',
            exact: true,
        });
        expect(parseArgs(['role:Sub-DPS', 'element:cryo', 'char:Alyosha'])).toMatchObject({
            role: 'Sub-DPS',
            element: 'cryo',
            character: 'Alyosha',
        });
    });

    it('trouve Alyosha comme coéquipier dans Traveler_Cryo.json avec son numéro de ligne', () => {
        const { results } = searchCharacters({ teammate: 'Alyosha' });
        const travelerMatch = results.find((r) => r.character === 'Traveler_Cryo');
        expect(travelerMatch).toBeDefined();
        expect(travelerMatch.kind).toBe('team');
        expect(travelerMatch.file).toBe('data/characters/Traveler_Cryo.json');
        expect(travelerMatch.line).toBeGreaterThan(1);
        expect(travelerMatch.member.name).toBe('Alyosha');
    });

    it('résout les alias FR/EN <-> clés Enka (Sandrone <-> MarionetteNew)', () => {
        const byFr = searchCharacters({ teammate: 'Sandrone' }).results;
        const byInternal = searchCharacters({ teammate: 'MarionetteNew' }).results;

        expect(byFr.length).toBeGreaterThan(0);
        expect(byFr.map((r) => `${r.file}:${r.buildKey}`)).toEqual(
            byInternal.map((r) => `${r.file}:${r.buildKey}`)
        );
    });

    it('trouve aussi les coéquipiers stockés dans un tableau (slots Flex)', () => {
        const { results } = searchCharacters({ teammate: 'Xingqiu' });
        const hasArrayMatch = results.some((r) => Array.isArray(r.member.name) && r.member.name.includes('Xingqiu'));
        expect(hasArrayMatch).toBe(true);
    });

    it('filtre par set (par clé interne ou nom FR) avec options teamOnly et setsOnly', () => {
        const allNoblesse = searchCharacters({ set: 'Ancien rituel royal' }).results;
        const teamOnly = searchCharacters({ set: 'NoblesseOblige', teamOnly: true }).results;
        const setsOnly = searchCharacters({ set: 'NoblesseOblige', setsOnly: true }).results;

        expect(allNoblesse.length).toBeGreaterThan(0);
        expect(teamOnly.length).toBeGreaterThan(0);
        expect(setsOnly.length).toBeGreaterThan(0);
        expect(teamOnly.every((r) => r.kind === 'team')).toBe(true);
        expect(setsOnly.every((r) => r.kind === 'bestSet' || r.kind === 'goodSet')).toBe(true);
        expect(allNoblesse.length).toBe(teamOnly.length + setsOnly.length);
    });

    it('combine plusieurs filtres (rôle + élément)', () => {
        const { results } = searchCharacters({ role: 'Support', element: 'electro', exact: true });
        expect(results.length).toBeGreaterThan(0);
        for (const r of results) {
            expect(r.kind).toBe('team');
            expect(r.member.role).toBe('Support');
            const elems = Array.isArray(r.member.element) ? r.member.element : [r.member.element];
            expect(elems).toContain('electro');
        }
    });
});
