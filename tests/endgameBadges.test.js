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
import {
    badgesConfig,
    USE_CUSTOM_BADGE_ICONS,
    hasNoFriendship,
    isStandardFiveStar,
    isLimitedFiveStar
} from '../src/components/profile/badgesConfig.js';
import { computeGlobalBadgeStats } from '../src/components/profile/GlobalEvaluation.js';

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

    it('asocial badge ignores Traveler and Manekin/Manekina (no friendship system)', () => {
        const asocialBadge = badgesConfig.find(b => b.id === 'asocial');
        expect(asocialBadge).toBeDefined();

        // Traveler (boy/girl) & Manekin/Manekina at level 90 should NOT trigger "L'Asocial"
        const noFriendshipChars = [
            { id: 10000005, nom: 'Voyageur Pyro', level: 90, friendship: 0 },
            { id: 10000007, nom: 'Voyageuse Dendro', level: 90, friendship: 0 },
            { id: 10000117, nom: 'Manekin Anémo', level: 90, friendship: 0 },
            { id: 10000118, nom: 'Manekina Hydro', level: 90, friendship: 0 },
            { id: 10000005, nom: 'Pyro Traveler', level: 90, friendship: 1 },
            { id: 10000117, nom: 'Manekin', level: 90, friendship: 1 },
            { nom: 'Voyageuse Géo', level: 90, friendship: 0 },
            { nom: 'Anemo Traveler', level: 90, friendship: 1 },
            { nom: 'Manekina', level: 90, friendship: 0 }
        ];
        expect(asocialBadge.condition({ globalPersoData: noFriendshipChars })).toBe(false);

        // Normal characters at level 90 with friendship >= 5 or missing (0) should NOT trigger
        expect(asocialBadge.condition({
            globalPersoData: [
                { id: 10000089, nom: 'Furina', level: 90, friendship: 5 },
                { id: 10000087, nom: 'Neuvillette', level: 90, friendship: 10 },
                { id: 10000052, nom: 'Shogun Raiden', level: 90, friendship: 0 }
            ]
        })).toBe(false);

        // Normal character at level 90 with friendship 1..4 MUST trigger
        expect(asocialBadge.condition({
            globalPersoData: [
                { id: 10000005, nom: 'Voyageur Pyro', level: 90, friendship: 0 },
                { id: 10000089, nom: 'Furina', level: 90, friendship: 3 }
            ]
        })).toBe(true);
    });

    it('standard/limited 5-star helpers exclude Traveler, Manekin/Manekina, Aloy and all 8 standard 5-stars (incl. Mizuki)', () => {
        const standardChars = [
            { id: 10000003, nom: 'Jean', rarity: 5, cons: 6 },
            { id: 10000016, nom: 'Diluc', rarity: 5, cons: 6 },
            { id: 10000035, nom: 'Qiqi', rarity: 5, cons: 6 },
            { id: 10000041, nom: 'Mona', rarity: 5, cons: 6 },
            { id: 10000042, nom: 'Keqing', rarity: 5, cons: 6 },
            { id: 10000069, nom: 'Tighnari', rarity: 5, cons: 6 },
            { id: 10000079, nom: 'Dehya', rarity: 5, cons: 6 },
            { id: 10000109, nom: 'Yumemizuki Mizuki', rarity: 5, cons: 6 },
            { nom: 'Mizuki', rarity: 5, cons: 6 }
        ];
        for (const char of standardChars) {
            expect(isStandardFiveStar(char), `${char.nom} should be standard 5*`).toBe(true);
            expect(isLimitedFiveStar(char), `${char.nom} must NOT be limited 5*`).toBe(false);
        }

        const nonLimitedChars = [
            { id: 10000005, nom: 'Voyageur Pyro', rarity: 5, cons: 6 },
            { id: 10000007, nom: 'Voyageuse Dendro', rarity: 5, cons: 6 },
            { id: 10000117, nom: 'Manekin Anémo', rarity: 5, cons: 6 },
            { id: 10000118, nom: 'Manekina Hydro', rarity: 5, cons: 6 },
            { id: 10000062, nom: 'Aloy', rarity: 5, cons: 6 },
            { id: 10000032, nom: 'Bennett', rarity: 4, cons: 6 }
        ];
        for (const char of nonLimitedChars) {
            expect(isLimitedFiveStar(char), `${char.nom} must NOT be limited 5*`).toBe(false);
        }

        const limitedChar = { id: 10000089, nom: 'Furina', rarity: 5, cons: 6 };
        expect(isStandardFiveStar(limitedChar)).toBe(false);
        expect(isLimitedFiveStar(limitedChar)).toBe(true);
    });

    it('bondUnbreakable badge ignores Traveler and Manekin/Manekina while requiring >= 4 eligible chars at friendship 10', () => {
        const bondBadge = badgesConfig.find(b => b.id === 'bondUnbreakable');
        expect(bondBadge).toBeDefined();

        // 4 normal chars at friendship 10 + Traveler & Manekin (friendship 0) => MUST trigger
        const showcaseWithTraveler = [
            { id: 10000089, nom: 'Furina', friendship: 10 },
            { id: 10000087, nom: 'Neuvillette', friendship: 10 },
            { id: 10000052, nom: 'Shogun Raiden', friendship: 10 },
            { id: 10000030, nom: 'Zhongli', friendship: 10 },
            { id: 10000005, nom: 'Voyageur Pyro', friendship: 0 },
            { id: 10000118, nom: 'Manekina Hydro', friendship: 0 }
        ];
        expect(hasNoFriendship(showcaseWithTraveler[4])).toBe(true);
        expect(hasNoFriendship(showcaseWithTraveler[5])).toBe(true);
        expect(bondBadge.condition({
            globalPersoData: showcaseWithTraveler,
            friendshipEligibleCount: 4,
            maxFriendshipCount: 4
        })).toBe(true);

        // Only 3 eligible chars + Traveler => must NOT trigger (< 4 eligible)
        expect(bondBadge.condition({
            globalPersoData: showcaseWithTraveler.slice(0, 3).concat(showcaseWithTraveler[4]),
            friendshipEligibleCount: 3,
            maxFriendshipCount: 3
        })).toBe(false);

        // 4 eligible chars where one is friendship 9 + Traveler => must NOT trigger
        expect(bondBadge.condition({
            globalPersoData: [
                { id: 10000089, nom: 'Furina', friendship: 10 },
                { id: 10000087, nom: 'Neuvillette', friendship: 10 },
                { id: 10000052, nom: 'Shogun Raiden', friendship: 10 },
                { id: 10000030, nom: 'Zhongli', friendship: 9 },
                { id: 10000005, nom: 'Voyageur Pyro', friendship: 0 }
            ],
            friendshipEligibleCount: 4,
            maxFriendshipCount: 3
        })).toBe(false);
    });

    it('computeGlobalBadgeStats fixes impostor, archons (Raiden FR/EN), celestia, asthmatic, rainbow, diogenes, lvl 95/100, tourist, and updated lists', () => {
        const getActiveIds = (playerInfo, chars) => {
            const stats = computeGlobalBadgeStats(playerInfo, chars, '701234567');
            return badgesConfig.filter(b => b.condition(stats)).map(b => b.id);
        };

        // 1. Impostor: Flower/Plume ignored; Sands/Goblet/Circlet with weight 0 triggers
        const baseWeights = {
            hp: 0, atk: 0, hp_: 0, def_: 0, atk_: 0.8, critRate_: 1, critDMG_: 1, pyro_dmg_: 1, enerRech_: 0
        };
        const cleanFlowerPlumeStats = computeGlobalBadgeStats({}, [{
            id: 10000106, nom: 'Mavuika', rarity: 5, level: 90, cons: 0, friendship: 10,
            weights: baseWeights,
            charConfig: { weights: baseWeights, er_req: 100 },
            combatStats: { er: 100, cr: 60, cd: 200, atk: 2000, def: 800, hp: 18000, em: 100, dmgBonusKey: 'pyro_dmg_' },
            artefacts: [
                { type: 'EQUIP_BRACER', level: 20, stars: 5, mainStat: { key: 'hp', value: 4780 }, subStats: [{ key: 'critRate_', value: 10 }] },
                { type: 'EQUIP_NECKLACE', level: 20, stars: 5, mainStat: { key: 'atk', value: 311 }, subStats: [{ key: 'critDMG_', value: 20 }] }
            ],
            setsCounter: { ObsidianCodex: 2 }
        }]);
        expect(cleanFlowerPlumeStats.impostor).toBe(false);
        expect(cleanFlowerPlumeStats.asthmatic).toBe(false); // Mavuika has enerRech_: 0 / er_req: 100
        expect(cleanFlowerPlumeStats.eluDeCelestia).toBe(false); // Only 2 artifacts, not 5 +20!

        const impostorStats = computeGlobalBadgeStats({}, [{
            id: 10000106, nom: 'Mavuika', rarity: 5, level: 90, cons: 0, friendship: 10,
            weights: baseWeights,
            charConfig: { weights: baseWeights, er_req: 100 },
            artefacts: [
                { type: 'EQUIP_RING', level: 20, stars: 5, mainStat: { key: 'def_', value: 58.3 }, subStats: [] }
            ]
        }]);
        expect(impostorStats.impostor).toBe(true);

        // 2. Celestia triggers ONLY when all 5 artifacts are +20 and 0 dead rolls
        const fivePerfectArts = ['EQUIP_BRACER', 'EQUIP_NECKLACE', 'EQUIP_SHOES', 'EQUIP_RING', 'EQUIP_DRESS'].map(type => ({
            type, level: 20, stars: 5, mainStat: { key: 'atk_', value: 46.6 },
            subStats: [{ key: 'critRate_', value: 10.5 }, { key: 'critDMG_', value: 21.0 }]
        }));
        const celestiaStats = computeGlobalBadgeStats({}, [{
            id: 10000106, nom: 'Mavuika', rarity: 5, level: 90, cons: 0, friendship: 10,
            weights: baseWeights,
            charConfig: { weights: baseWeights },
            artefacts: fivePerfectArts
        }]);
        expect(celestiaStats.eluDeCelestia).toBe(true);

        // 3. Asthmatic triggers when ER is needed (enerRech_ > 0 & er_req > 100) and ER == 100
        const erNeededStats = computeGlobalBadgeStats({}, [{
            id: 10000023, nom: 'Xiangling', rarity: 4, level: 90, cons: 6, friendship: 10,
            weights: { enerRech_: 0.8 },
            activeBuild: { er_req: 200 },
            combatStats: { er: 100, cr: 50, cd: 120, atk: 1500, def: 700, hp: 15000, em: 100 }
        }]);
        expect(erNeededStats.asthmatic).toBe(true);

        // 4. Archons count Shogun Raiden (FR), Raiden Shogun (EN), and Anastasya
        const archonFrStats = computeGlobalBadgeStats({}, [
            { id: 10000022, nom: 'Venti', rarity: 5, level: 90 },
            { id: 10000030, nom: 'Zhongli', rarity: 5, level: 90 },
            { id: 10000052, nom: 'Shogun Raiden', rarity: 5, level: 90 },
            { id: 10000073, nom: 'Nahida', rarity: 5, level: 90 }
        ]);
        expect(archonFrStats.archonCount).toBe(4);
        const archonEnStats = computeGlobalBadgeStats({}, [
            { id: 10000022, nom: 'Venti', rarity: 5, level: 90 },
            { id: 10000030, nom: 'Zhongli', rarity: 5, level: 90 },
            { id: 10000052, nom: 'Raiden Shogun', rarity: 5, level: 90 },
            { id: 10000089, nom: 'Furina', rarity: 5, level: 90 }
        ]);
        expect(archonEnStats.archonCount).toBe(4);
        const archonAnastasyaChars = [
            { id: 10000073, nom: 'Nahida', rarity: 5, level: 90 },
            { id: 10000089, nom: 'Furina', rarity: 5, level: 90 },
            { id: 10000106, nom: 'Mavuika', rarity: 5, level: 90 },
            { id: 10000149, nom: 'Anastasya', rarity: 5, level: 90 }
        ];
        expect(computeGlobalBadgeStats({}, archonAnastasyaChars).archonCount).toBe(4);
        expect(getActiveIds({}, archonAnastasyaChars)).toContain('divine');

        // 5. Level 95/100 support for asocial, hipster, tiersMonde
        const lvl100Ids = getActiveIds({}, [{
            id: 10000021, nom: 'Amber', rarity: 4, level: 100, cons: 6, friendship: 2,
            weapon: { stars: 3, rank: 5, key: 'SharpshootersOath', name: 'Serment de l’archer' }
        }]);
        expect(lvl100Ids).toContain('hipster');
        expect(lvl100Ids).toContain('asocial');
        expect(lvl100Ids).toContain('tiersMonde');

        // 6. Rainbow ignores naked characters (0 artifacts)
        const nakedStats = computeGlobalBadgeStats({}, [
            { id: 10000089, nom: 'Furina', rarity: 5, level: 90, artefacts: [], setsCounter: {} },
            { id: 10000087, nom: 'Neuvillette', rarity: 5, level: 90, artefacts: [], setsCounter: {} },
            { id: 10000030, nom: 'Zhongli', rarity: 5, level: 90, artefacts: [], setsCounter: {} }
        ]);
        expect(nakedStats.rainbowFan).toBe(0);

        // 7. Tourist ignores finishAchievementNum === 0 (hidden/missing)
        const touristHiddenIds = getActiveIds({ level: 60, finishAchievementNum: 0 }, [
            { id: 10000089, nom: 'Furina', rarity: 5, level: 90, friendship: 10 }
        ]);
        expect(touristHiddenIds).not.toContain('tourist');
        const touristRealIds = getActiveIds({ level: 60, finishAchievementNum: 500 }, [
            { id: 10000089, nom: 'Furina', rarity: 5, level: 90, friendship: 10 }
        ]);
        expect(touristRealIds).toContain('tourist');

        // 8. Diogenes excludes Traveler and intentional meta 3* (TTDS, Zhongli BlackTassel, Zibai HarbingerOfDawn)
        const diogenesSafeStats = computeGlobalBadgeStats({}, [
            { id: 10000005, nom: 'Voyageur Pyro', rarity: 5, level: 90, weapon: { stars: 3, key: 'CoolSteel' } },
            { id: 10000030, nom: 'Zhongli', rarity: 5, level: 90, weapon: { stars: 3, key: 'BlackTassel' } },
            { id: 10000041, nom: 'Mona', rarity: 5, level: 90, weapon: { stars: 3, key: 'ThrillingTalesOfDragonSlayers' } },
            { id: 10000126, nom: 'Zibai', rarity: 5, level: 90, weapon: { stars: 3, key: 'HarbingerOfDawn' } }
        ]);
        expect(diogenesSafeStats.diogenes).toBe(false);
        expect(diogenesSafeStats.hasGhettoKing).toBe(true); // tiersMonde still triggers

        // 9. Updated thematic lists: Columbina (Fatui), Kuki/Sayu/Dori (Healers), Aino (Enfant), Xilonen/Ororon/Varesa (Animal)
        const thematicStats = computeGlobalBadgeStats({}, [
            { id: 10000125, nom: 'Columbina', rarity: 5, level: 90 },
            { id: 10000096, nom: 'Arlecchino', rarity: 5, level: 90 },
            { id: 10000033, nom: 'Tartaglia', rarity: 5, level: 90 },
            { id: 10000065, nom: 'Kuki Shinobu', rarity: 4, level: 90 },
            { id: 10000053, nom: 'Sayu', rarity: 4, level: 90 },
            { id: 10000068, nom: 'Dori', rarity: 4, level: 90 },
            { id: 10000121, nom: 'Aino', rarity: 4, level: 90 },
            { id: 10000103, nom: 'Xilonen', rarity: 5, level: 90 },
            { id: 10000105, nom: 'Ororon', rarity: 4, level: 90 },
            { id: 10000111, nom: 'Varesa', rarity: 5, level: 90 }
        ]);
        expect(thematicStats.fatuiCount).toBe(3);
        expect(thematicStats.healerCount).toBe(3);
        expect(thematicStats.enfantCount).toBe(3); // Sayu, Dori, Aino
        expect(thematicStats.animalCount).toBe(3); // Xilonen, Ororon, Varesa
    });

    it('triggers all 14 new badges with exact conditions and rejects non-matching cases', () => {
        const getActiveIds = (chars) => {
            const stats = computeGlobalBadgeStats({}, chars, '701234567');
            return badgesConfig.filter(b => b.condition(stats)).map(b => b.id);
        };

        // 1. Miracle On-Set (onsetGoblet): 4p on-set elemental goblet >= 40 CV
        const onsetGobletChar = {
            id: 10000106, nom: 'Mavuika', rarity: 5, level: 90,
            weights: { pyro_dmg_: 1, critRate_: 1, critDMG_: 1 },
            setsCounter: { ObsidianCodex: 4 },
            artefacts: [{
                type: 'EQUIP_RING', setKey: 'ObsidianCodex', level: 20, stars: 5,
                mainStat: { key: 'pyro_dmg_', value: 46.6 },
                subStats: [{ key: 'critRate_', value: 12.0 }, { key: 'critDMG_', value: 18.0 }] // 42 CV
            }]
        };
        expect(getActiveIds([onsetGobletChar])).toContain('onsetGoblet');
        // Off-set goblet >= 40 CV must NOT trigger onsetGoblet
        expect(getActiveIds([{
            ...onsetGobletChar,
            artefacts: [{ ...onsetGobletChar.artefacts[0], setKey: 'GladiatorsFinale' }]
        }])).not.toContain('onsetGoblet');

        // 2. 99% = 50% (almostCrit), Golden Ratio (goldenRatio), 5/5 Purist (setPurist), Flat DEF Magnet (flatDefMagnet), 9/9/9 (crownHoarder), 4-Star Glory (fourStarGlory)
        const activeIds = getActiveIds([
            {
                id: 10000087, nom: 'Neuvillette', rarity: 5, level: 90,
                weights: { critRate_: 1, critDMG_: 1 },
                combatStats: { cr: 63.2, cd: 200, er: 120 },
                buffedStats: { cr: 99.2, cd: 200 },
                setsCounter: { MarechausseeHunter: 5 },
                talents: [{ level: 9 }, { level: 9 }, { level: 9 }],
                artefacts: [{
                    type: 'EQUIP_BRACER', level: 20, stars: 5,
                    mainStat: { key: 'hp', value: 4780 },
                    subStats: [{ key: 'def', value: 86 }]
                }]
            },
            {
                id: 10000089, nom: 'Furina', rarity: 5, level: 90,
                weights: { critRate_: 1, critDMG_: 1 },
                combatStats: { cr: 80.5, cd: 162.0, er: 160 } // 1:2 within ±2%
            },
            {
                id: 10000023, nom: 'Xiangling', rarity: 4, level: 90,
                talents: [{ level: 10 }, { level: 10 }, { level: 10 }]
            }
        ]);
        expect(activeIds).toContain('almostCrit');
        expect(activeIds).toContain('goldenRatio');
        expect(activeIds).toContain('setPurist');
        expect(activeIds).toContain('flatDefMagnet');
        expect(activeIds).toContain('crownHoarder');
        expect(activeIds).toContain('fourStarGlory');

        // 3. Haute Couture (costumeId >= 3) & Twin Weapons (2 same 5* weapon)
        const styleAndTwins = getActiveIds([
            { id: 10000003, nom: 'Jean', rarity: 5, level: 90, costumeId: 200301, weapon: { stars: 5, key: 'MistsplitterReforged' } },
            { id: 10000002, nom: 'Kamisato Ayaka', rarity: 5, level: 90, costumeId: 200201, weapon: { stars: 5, key: 'MistsplitterReforged' } },
            { id: 10000016, nom: 'Diluc', rarity: 5, level: 90, costumeId: 201601 }
        ]);
        expect(styleAndTwins).toContain('hauteCouture');
        expect(styleAndTwins).toContain('twinWeapons');

        // 4. Elite Absolute (>= 8 chars, all S or above)
        const eightSChars = Array.from({ length: 8 }, (_, idx) => ({
            id: 10000050 + idx, nom: `Char${idx}`, rarity: 5, level: 90,
            evaluation: { grade: { letter: idx === 0 ? 'ARCHON' : 'S' } }
        }));
        expect(getActiveIds(eightSChars)).toContain('eliteAbsolute');
        eightSChars[7].evaluation = { grade: { letter: 'A+' } };
        expect(getActiveIds(eightSChars)).not.toContain('eliteAbsolute');

        // 5. Domain badges: Fontaine Prisoner, Tumaini (Natlan), Nouvelle Lune (Nod-Krai)
        const domainIds = getActiveIds([
            { id: 1, nom: 'A', setsCounter: { MarechausseeHunter: 4 } },
            { id: 2, nom: 'B', setsCounter: { GoldenTroupe: 4 } },
            { id: 3, nom: 'C', setsCounter: { GoldenTroupe: 4 } },
            { id: 4, nom: 'D', setsCounter: { ObsidianCodex: 4 } },
            { id: 5, nom: 'E', setsCounter: { ScrollOfTheHeroOfCinderCity: 4 } },
            { id: 6, nom: 'F', setsCounter: { ObsidianCodex: 4 } },
            { id: 7, nom: 'G', setsCounter: { SilkenMoonsSerenade: 4 } },
            { id: 8, nom: 'H', setsCounter: { NightOfTheSkysUnveiling: 4 } },
            { id: 9, nom: 'I', setsCounter: { SilkenMoonsSerenade: 4 } }
        ]);
        expect(domainIds).toContain('fontainePrisoner');
        expect(domainIds).toContain('tumaini');
        expect(domainIds).toContain('nouvelleLune');

        // 6. Ordre de Favonius (>= 4 knights, including Lohen & Varka)
        const knightsIds = getActiveIds([
            { id: 10000003, nom: 'Jean' },
            { id: 10000128, nom: 'Varka' },
            { id: 10000129, nom: 'Lohen' },
            { id: 10000034, nom: 'Noëlle' }
        ]);
        expect(knightsIds).toContain('knightsFavonius');
    });

    it('enforces the 3-tier rarity system (prestige, rare, standard) with glow colors and priority ordering', () => {
        const expectedPrestige = [
            'creator', 'contributor', 'bestie',
            'celestia', 'onsetGoblet', 'holyGrail', 'perfection', 'eliteAbsolute',
            'legend', 'carnagePlague',
            'leviathan', 'stellaFortuna', 'archivist', 'og'
        ];
        const expectedRare = [
            'sandrone', 'masterEndgame', 'arcanaMaster', 'narval',
            'goldenRatio', 'fourStarGlory', 'setPurist', 'monopoly'
        ];

        const prestigeBadges = badgesConfig.filter(b => b.tier === 'prestige');
        const rareBadges = badgesConfig.filter(b => b.tier === 'rare');
        const standardBadges = badgesConfig.filter(b => b.tier === 'standard');

        expect(prestigeBadges.map(b => b.id).sort()).toEqual([...expectedPrestige].sort());
        expect(rareBadges.map(b => b.id).sort()).toEqual([...expectedRare].sort());
        expect(prestigeBadges.length + rareBadges.length + standardBadges.length).toBe(badgesConfig.length);

        for (const b of prestigeBadges) {
            expect(b.priority, `Prestige badge "${b.id}" must have priority 0`).toBe(0);
            expect(b.glowColor, `Prestige badge "${b.id}" must define glowColor`).toMatch(/^#[0-9a-f]{6}$/i);
            expect(b.glowAccent, `Prestige badge "${b.id}" must define glowAccent`).toMatch(/^#[0-9a-f]{6}$/i);
            expect(b.tooltipColor).toBe(b.glowColor);
        }

        for (const b of rareBadges) {
            expect(b.priority, `Rare badge "${b.id}" must have priority 1`).toBe(1);
        }

        for (const b of standardBadges) {
            expect([2, 3]).toContain(b.priority);
        }
    });
});
