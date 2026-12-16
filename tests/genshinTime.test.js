import { describe, it, expect } from 'vitest';
import {
    parseServerDateTimeToUtcMs,
    getCountdownParts,
    getEndgameCyclesInfo
} from '../src/scripts/genshinTime.js';
import { renderBossTipPill } from '../src/components/home/HomeDashboard.js';
import { T } from '../src/scripts/i18n.js';

describe('genshinTime — Stygian Onslaught upcoming countdown', () => {
    it('convertit correctement une date/heure serveur en timestamp UTC', () => {
        // 2026-12-23T10:00:00 en EU (UTC+1) -> 2026-12-23T09:00:00Z
        expect(parseServerDateTimeToUtcMs('2026-12-23T10:00:00', 1))
            .toBe(Date.UTC(2026, 11, 23, 9, 0, 0));

        // 2026-12-23T10:00:00 en NA (UTC-5) -> 2026-12-23T15:00:00Z
        expect(parseServerDateTimeToUtcMs('2026-12-23T10:00:00', -5))
            .toBe(Date.UTC(2026, 11, 23, 15, 0, 0));

        // 2026-12-23T10:00:00 en Asia (UTC+8) -> 2026-12-23T02:00:00Z
        expect(parseServerDateTimeToUtcMs('2026-12-23T10:00:00', 8))
            .toBe(Date.UTC(2026, 11, 23, 2, 0, 0));
    });

    it('découpe une durée en jours/heures/minutes/secondes et génère une durée ISO 8601', () => {
        const ms = ((4 * 86400) + (12 * 3600) + (35 * 60) + 8) * 1000;
        const parts = getCountdownParts(ms);

        expect(parts).toEqual({
            days: 4,
            hours: 12,
            minutes: 35,
            seconds: 8,
            totalMs: ms,
            isoDuration: 'P4DT12H35M8S'
        });

        expect(getCountdownParts(-5000)).toEqual({
            days: 0,
            hours: 0,
            minutes: 0,
            seconds: 0,
            totalMs: 0,
            isoDuration: 'P0DT0H0M0S'
        });
    });

    it('détecte isUpcoming et calcule le countdown exact avant le début de la prochaine rotation', () => {
        const rotations = [
            {
                id: '7.2',
                start: '2026-11-11T10:00:00',
                bonusEnd: '2026-11-21T03:59:59',
                end: '2026-12-15T03:59:59',
                bosses: [{ nameFr: 'Ancien', nameEn: 'Old', tips: [] }]
            },
            {
                id: '7.4',
                start: '2027-02-03T10:00:00',
                end: '2027-03-09T03:59:59',
                bosses: [{ nameFr: 'Plus tard', nameEn: 'Later', tips: [] }]
            },
            {
                id: '7.3',
                start: '2026-12-23T10:00:00',
                bonusEnd: '2027-01-02T03:59:59',
                end: '2027-01-26T03:59:59',
                bosses: [{ nameFr: 'Prochain', nameEn: 'Next', tips: [] }]
            }
        ];

        // 2026-12-18T21:24:52Z -> en EU (UTC+1) c'est 22:24:52, soit 4j 11h 35m 08s avant 2026-12-23T10:00:00 EU (09:00:00Z)
        const now = new Date(Date.UTC(2026, 11, 18, 21, 24, 52));
        const info = getEndgameCyclesInfo('EU', { now, rotations });

        expect(info.stygian.cycleId).toBe('7.3');
        expect(info.stygian.isUpcoming).toBe(true);
        expect(info.stygian.isEnded).toBe(false);
        expect(info.stygian.isBonusActive).toBe(false);
        expect(info.stygian.isNew).toBe(false);
        expect(info.stygian.cycleDaysLeft).toBe(4);
        expect(info.stygian.cycleHoursLeft).toBe(11);
        expect(info.stygian.cycleMinutesLeft).toBe(35);
        expect(info.stygian.cycleSecondsLeft).toBe(8);
        expect(info.stygian.startUtcMs).toBe(Date.UTC(2026, 11, 23, 9, 0, 0));
        expect(info.stygian.startsInMs).toBe(
            ((4 * 86400) + (11 * 3600) + (35 * 60) + 8) * 1000
        );
        expect(info.stygian.bosses).toHaveLength(1);
        expect(info.stygian.bosses[0].nameFr).toBe('Prochain');
    });

    it('bascule en actif + isNew + bonus actif dès l\'heure d\'ouverture exacte', () => {
        const rotations = [
            {
                id: '7.3',
                start: '2026-12-23T10:00:00',
                bonusEnd: '2027-01-02T03:59:59',
                end: '2027-01-26T03:59:59',
                bosses: []
            }
        ];

        // Exactement 2026-12-23T10:00:00 EU (= 09:00:00Z)
        const now = new Date(Date.UTC(2026, 11, 23, 9, 0, 0));
        const info = getEndgameCyclesInfo('EU', { now, rotations });

        expect(info.stygian.isUpcoming).toBe(false);
        expect(info.stygian.isEnded).toBe(false);
        expect(info.stygian.isNew).toBe(true);
        expect(info.stygian.isBonusActive).toBe(true);
    });

    it('passe à isEnded quand toutes les rotations configurées sont terminées', () => {
        const rotations = [
            {
                id: '7.2',
                start: '2026-11-11T10:00:00',
                end: '2026-12-15T03:59:59',
                bosses: []
            }
        ];

        const now = new Date(Date.UTC(2026, 11, 16, 12, 0, 0));
        const info = getEndgameCyclesInfo('EU', { now, rotations });

        expect(info.stygian.isUpcoming).toBe(false);
        expect(info.stygian.isEnded).toBe(true);
        expect(info.stygian.isBonusActive).toBe(false);
    });

    it('rend une pastille de réaction diagonale pour {el1+el2} et {el1/el2} avec des IDs de dégradé uniques', () => {
        const html = renderBossTipPill(
            { type: 'good', fr: '{pyro+anemo} {electro/anemo}', en: '{pyro+anemo} {electro/anemo}' },
            'fr'
        );

        expect(html).toContain('stygian-reaction-icon');
        expect(html).toContain('icon_pyro.webp');
        expect(html).toContain('icon_electro.webp');
        expect(html).toContain('icon_anemo.webp');
        expect(html).toContain('title="Pyro + Anémo Électro + Anémo"');

        const gradIds = [...html.matchAll(/id="(stygian-react-grad-\d+)"/g)].map(m => m[1]);
        expect(gradIds).toHaveLength(2);
        expect(new Set(gradIds).size).toBe(2);
    });

    it('formate correctement le temps restant (jours + heures, heures seules, moins d\'1h)', () => {
        expect(T.fr['home.remainingTime'](1, 13)).toBe('Reste 1j 13h');
        expect(T.fr['home.remainingTime'](0, 13)).toBe('Reste 13h');
        expect(T.fr['home.remainingTime'](0, 0)).toBe('Reste < 1h');

        expect(T.en['home.remainingTime'](1, 13)).toBe('1d 13h left');
        expect(T.en['home.remainingTime'](0, 13)).toBe('13h left');
        expect(T.en['home.remainingTime'](0, 0)).toBe('< 1h left');
    });
});
