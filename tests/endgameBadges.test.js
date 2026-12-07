import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
    extractEndgameStats,
    getTheaterMedalTier,
    renderAbyssBadgeHtml,
    renderTheaterBadgeHtml,
    renderStygianBadgeHtml,
    renderEndgameBadgesRow
} from '../src/components/profile/endgameBadges.js';
import { badgesConfig, USE_CUSTOM_BADGE_ICONS } from '../src/components/profile/badgesConfig.js';

describe('endgameBadges — extraction, theater medals & rendering', () => {
    it('extracts normalized stats from raw Enka playerInfo and saved recent profiles', () => {
        const fromEnka = extractEndgameStats({
            towerFloorIndex: 12,
            towerLevelIndex: 3,
            towerStarIndex: 36,
            theaterActIndex: 10,
            theaterModeIndex: 134,
            theaterStarIndex: 12,
            stygianIndex: 5,
            stygianSeconds: 255,
            stygianId: 5269013
        });

        expect(fromEnka).toEqual({
            abyssFloor: 12,
            abyssLevel: 3,
            abyssStars: 36,
            theaterAct: 10,
            theaterMode: 134,
            theaterStars: 12,
            theaterArcanums: 2,
            theaterMedalTier: 5,
            stygianIndex: 5,
            stygianSec: 255,
            stygianId: 5269013
        });

        const fromSaved = extractEndgameStats({
            abyssFloor: 11,
            abyssLevel: 2,
            abyssStars: 30,
            theaterAct: 8,
            theaterStars: 7,
            stygianIndex: 6,
            stygianSec: 170
        });

        expect(fromSaved.abyssFloor).toBe(11);
        expect(fromSaved.abyssLevel).toBe(2);
        expect(fromSaved.theaterArcanums).toBe(0);
        expect(fromSaved.theaterMedalTier).toBe(3);
    });

    it('maps theater medal tiers accurately from Easy (1) to Lunar (5)', () => {
        expect(getTheaterMedalTier(3, 3)).toBe(1);
        expect(getTheaterMedalTier(6, 5)).toBe(2);
        expect(getTheaterMedalTier(8, 8)).toBe(3);
        expect(getTheaterMedalTier(10, 10)).toBe(4);
        expect(getTheaterMedalTier(10, 11)).toBe(5);
        expect(getTheaterMedalTier(10, 12)).toBe(5);
        expect(getTheaterMedalTier(null, null)).toBeNull();
    });

    it('renders full Lunar 12-star Theater badge with medal 5, 2 arcanums, stars and lunar class', () => {
        const html = renderTheaterBadgeHtml({
            theaterActIndex: 10,
            theaterStarIndex: 12
        });

        expect(html).toContain('pp-badge-theater-lunar');
        expect(html).toContain('theater_medal_5.webp');
        expect(html).toContain('icon_theater_arcanum.webp');
        expect(html).toContain('icon_theater_star.webp');
        expect(html).toContain('>10<');
        expect(html).toContain('>2<');
        expect(html).toContain('>12<');
    });

    it('renders 11-star Theater badge with 1 arcanum and without full-lunar class', () => {
        const html = renderTheaterBadgeHtml({
            theaterActIndex: 10,
            theaterStarIndex: 11
        });

        expect(html).not.toContain('pp-badge-theater-lunar');
        expect(html).toContain('theater_medal_5.webp');
        expect(html).toContain('icon_theater_arcanum.webp');
        expect(html).toContain('>1<');
        expect(html).toContain('>11<');
    });

    it('omits arcanum segment for <= 10 stars and hides Theater badge when not played', () => {
        const visionaryHtml = renderTheaterBadgeHtml({
            theaterActIndex: 10,
            theaterStarIndex: 10
        });
        expect(visionaryHtml).toContain('theater_medal_4.webp');
        expect(visionaryHtml).not.toContain('icon_theater_arcanum.webp');

        const act3Html = renderTheaterBadgeHtml({
            theaterActIndex: 3,
            theaterStarIndex: 3
        });
        expect(act3Html).toContain('theater_medal_1.webp');
        expect(act3Html).not.toContain('icon_theater_arcanum.webp');

        expect(renderTheaterBadgeHtml({})).toBe('');
        const emptyWidgetHtml = renderTheaterBadgeHtml({}, { showIfEmpty: true, extraClass: 'pp-badge-widget' });
        expect(emptyWidgetHtml).toContain('pp-badge-widget');
        expect(emptyWidgetHtml).toContain('icon_theater_star.webp');
        expect(emptyWidgetHtml).toContain('>0<');
    });

    it('renders Abyss badge with floor-level when present and gracefully falls back for legacy profiles', () => {
        const fullHtml = renderAbyssBadgeHtml({
            towerFloorIndex: 12,
            towerLevelIndex: 3,
            towerStarIndex: 36
        });
        expect(fullHtml).toContain('12-3');
        expect(fullHtml).not.toContain('pp-sep');
        expect(fullHtml).toContain('icon_abyss_star.webp');
        expect(fullHtml).toContain('>36<');

        const legacyHtml = renderAbyssBadgeHtml({ abyssStars: 33 });
        expect(legacyHtml).not.toContain('12-3');
        expect(legacyHtml).toContain('>33<');
    });

    it('renders Stygian badge with <180s icon for Diff 6 and handles allowNoTime for widget', () => {
        const fastDiff6 = renderStygianBadgeHtml({ stygianIndex: 6, stygianSeconds: 150 });
        expect(fastDiff6).toContain('stygian_difficulty_6_minus_180.webp');
        expect(fastDiff6).toContain('150s');

        const diff5 = renderStygianBadgeHtml({ stygianIndex: 5, stygianSeconds: 255 });
        expect(diff5).toContain('stygian_difficulty_5.webp');
        expect(diff5).toContain('255s');

        expect(renderStygianBadgeHtml({ stygianIndex: 4, stygianSeconds: 0 })).toBe('');
        const noTimeWidget = renderStygianBadgeHtml({ stygianIndex: 4, stygianSeconds: 0 }, { allowNoTime: true });
        expect(noTimeWidget).toContain('stygian_difficulty_4.webp');
        expect(noTimeWidget).toContain('Diff. 4');
    });

    it('renders combined endgame row omitting missing modes cleanly', () => {
        const nokaptRow = renderEndgameBadgesRow({
            towerFloorIndex: 12,
            towerLevelIndex: 3,
            towerStarIndex: 36,
            stygianIndex: 6,
            stygianSeconds: 300
        });
        expect(nokaptRow).toContain('pp-badge-stygian');
        expect(nokaptRow).not.toContain('pp-badge-theater');
        expect(nokaptRow).toContain('pp-badge-abyss');
    });
});

describe('badgesConfig — custom icons & emoji fallback integrity', () => {
    const publicDir = path.resolve(process.cwd(), 'public');

    it('every badge defines a custom icon asset on disk and preserves its original emoji fallback', () => {
        expect(USE_CUSTOM_BADGE_ICONS).toBe(true);
        expect(badgesConfig.length).toBeGreaterThanOrEqual(79);

        const missingFiles = [];
        const invalidSvgs = [];

        for (const badge of badgesConfig) {
            expect(badge.emoji, `Badge "${badge.id}" must preserve its emoji fallback`).toBeTruthy();

            const pathsToCheck = [];
            if (typeof badge.getIcon === 'function') {
                for (const elem of ['Pyro', 'Hydro', 'Cryo', 'Électro', 'Anémo', 'Géo', 'Dendro']) {
                    pathsToCheck.push(badge.getIcon({ monopolyElem: elem, supremacyElem: elem }));
                }
            } else {
                expect(badge.icon, `Badge "${badge.id}" must define an icon path`).toMatch(/^\/assets\//);
                pathsToCheck.push(badge.icon);
            }

            for (const iconPath of pathsToCheck) {
                const diskPath = path.join(publicDir, iconPath.replace(/^\//, ''));
                if (!fs.existsSync(diskPath)) {
                    missingFiles.push(`${badge.id} -> ${iconPath}`);
                } else if (iconPath.endsWith('.svg')) {
                    const content = fs.readFileSync(diskPath, 'utf8').trim();
                    if (!content.startsWith('<svg') || !content.endsWith('</svg>')) {
                        invalidSvgs.push(iconPath);
                    }
                }
            }
        }

        expect(missingFiles).toEqual([]);
        expect(invalidSvgs).toEqual([]);
    });
});
