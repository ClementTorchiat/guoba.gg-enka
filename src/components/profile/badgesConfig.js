import { t } from '../../scripts/i18n.js';

export const creatorUIDs = ["704449686"];
export const contributorUIDs = ["741928446", "735710141"];
export const bestieUIDs = ["741928446", "735710141", "704195929", "704155185", "719819547", "721506778", "702515706"];

// Passer à `false` pour revenir instantanément aux emojis d'origine sur tous les badges.
export const USE_CUSTOM_BADGE_ICONS = true;

const VALID_ELEMENTS = new Set(['pyro', 'hydro', 'cryo', 'electro', 'anemo', 'geo', 'dendro']);
const NO_FRIENDSHIP_AVATAR_IDS = new Set([10000005, 10000007, 10000117, 10000118]);
const ALOY_AVATAR_ID = 10000062;
const STANDARD_FIVE_STAR_AVATAR_IDS = new Set([
    10000003, // Jean
    10000016, // Diluc
    10000035, // Qiqi
    10000041, // Mona
    10000042, // Keqing
    10000069, // Tighnari
    10000079, // Dehya
    10000109  // Yumemizuki Mizuki
]);
const STANDARD_FIVE_STAR_NAMES = new Set([
    'qiqi',
    'keqing',
    'mona',
    'diluc',
    'jean',
    'dehya',
    'tighnari',
    'yumemizuki mizuki',
    'yumemizuki_mizuki',
    'mizuki'
]);

export function hasNoFriendship(p) {
    if (!p) return true;
    const rawId = p.id ?? p.avatarId;
    if (rawId !== undefined && rawId !== null && NO_FRIENDSHIP_AVATAR_IDS.has(Number(rawId))) {
        return true;
    }
    const name = String(p.nom || p.name || '').toLowerCase();
    return (
        name.includes('voyageur') ||
        name.includes('voyageuse') ||
        name.includes('traveler') ||
        name.includes('manekin') ||
        name.includes('mannequin') ||
        name.includes('playerboy') ||
        name.includes('playergirl')
    );
}

export function isStandardFiveStar(p) {
    if (!p) return false;
    const rawId = p.id ?? p.avatarId;
    if (rawId !== undefined && rawId !== null && STANDARD_FIVE_STAR_AVATAR_IDS.has(Number(rawId))) {
        return true;
    }
    const name = String(p.nom || p.name || '').trim().toLowerCase();
    return STANDARD_FIVE_STAR_NAMES.has(name);
}

function isAloy(p) {
    if (!p) return false;
    const rawId = p.id ?? p.avatarId;
    if (rawId !== undefined && rawId !== null && Number(rawId) === ALOY_AVATAR_ID) {
        return true;
    }
    const name = String(p.nom || p.name || '').trim().toLowerCase();
    return name === 'aloy';
}

export function isLimitedFiveStar(p) {
    if (!p || p.rarity !== 5) return false;
    if (hasNoFriendship(p) || isStandardFiveStar(p) || isAloy(p)) return false;
    return true;
}
function getElementBadgeIcon(elem) {
    const clean = String(elem || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim();
    return VALID_ELEMENTS.has(clean)
        ? `/assets/simulator/icons/icon_${clean}.webp`
        : '/assets/badges/badge_perfection.svg';
}

const TIER_PRIORITY = {
    prestige: 0,
    rare: 1
};

const getPriority = (badge) => {
    if (badge.tier && badge.tier in TIER_PRIORITY) return TIER_PRIORITY[badge.tier];
    if (badge.bg.includes('107, 114, 128')) return 3;
    return 2;
};

// Tooltip par défaut si non spécifié
const defaultTooltipColor = "rgba(255, 255, 255, 0.4)";

export const badgesConfig = [
    {
        id: "creator",
        tier: "prestige",
        glowColor: "#7dd3fc",
        glowAccent: "#f8fafc",
        icon: "/assets/badges/badge_creator.svg",
        emoji: "👑",
        nameKey: "badge.creator.name",
        descKey: "badge.creator.desc",
        bg: "linear-gradient(135deg, rgba(248, 250, 252, 0.7) 0%, rgba(56, 189, 248, 0.7) 50%, rgba(248, 250, 252, 0.7) 100%)",
        condition: (s) => creatorUIDs.includes(s.uidStr)
    },
    {
        id: "contributor",
        tier: "prestige",
        glowColor: "#cbd5e1",
        glowAccent: "#94a3b8",
        icon: "/assets/badges/badge_contributor.svg",
        emoji: "🛠️",
        nameKey: "badge.contributor.name",
        descKey: "badge.contributor.desc",
        bg: "linear-gradient(135deg, #334155, #94a3b8)",
        condition: (s) => contributorUIDs.includes(s.uidStr)
    },
    {
        id: "bestie",
        tier: "prestige",
        glowColor: "#f472b6",
        glowAccent: "#fbcfe8",
        icon: "/assets/badges/badge_bestie.svg",
        emoji: "💖",
        nameKey: "badge.bestie.name",
        descKey: "badge.bestie.desc",
        bg: "linear-gradient(135deg, #fbcfe8, #e879f9, #be185d)",
        condition: (s) => bestieUIDs.includes(s.uidStr)
    },
    {
        id: "celestia",
        tier: "prestige",
        glowColor: "#fde047",
        glowAccent: "#7dd3fc",
        icon: "/assets/badges/badge_celestia.svg",
        emoji: "🕊️",
        nameKey: "badge.celestia.name",
        descKey: "badge.celestia.desc",
        bg: "linear-gradient(135deg, rgba(250, 214, 32, 0.7) 0%, rgba(255, 255, 255, 0.7) 40%, rgba(56, 189, 248, 0.7) 100%)",
        condition: (s) => s.eluDeCelestia
    },
    {
        id: "sandrone",
        tier: "rare",
        icon: "/assets/badges/badge_sandrone.svg",
        emoji: "⚙️",
        nameKey: "badge.sandrone.name",
        descKey: "badge.sandrone.desc",
        bg: "linear-gradient(135deg, #5053BB 0%, #656788 50%, #91101D 100%)",
        condition: (s) => s.hasSandrone
    },
    // Endgame Master
    {
        id: "masterEndgame",
        tier: "rare",
        icon: "/assets/badges/badge_master_endgame.svg",
        emoji: "👑",
        nameKey: "badge.masterEndgame.name",
        descKey: "badge.masterEndgame.desc",
        bg: "linear-gradient(135deg, rgba(230,190,255,0.7), rgba(154,204,255,0.7), rgba(255,204,229,0.7), rgba(253,245,169,0.7))",
        condition: (s) => s.isAbyss && s.isTheater && s.isStygian
    },
    {
        id: "abyssArchon",
        icon: "/assets/simulator/icons/icon_abyss_star.webp",
        emoji: "🏆",
        nameKey: "badge.abyssArchon.name",
        descKey: "badge.abyssArchon.desc",
        bg: "rgba(37, 51, 85, 0.6)",
        condition: (s) => s.isAbyss && !(s.isAbyss && s.isTheater && s.isStygian)
    },
    {
        id: "theaterStar",
        icon: "/assets/simulator/icons/icon_theater_star.webp",
        emoji: "🎭",
        nameKey: "badge.theaterStar.name",
        descKey: "badge.theaterStar.desc",
        bg: "rgba(82, 42, 138, 0.6)",
        condition: (s) => s.isTheater && !(s.isAbyss && s.isTheater && s.isStygian)
    },
    {
        id: "carnageKing",
        icon: "/assets/simulator/icons/stygian_difficulty_5.webp",
        emoji: "🐉",
        nameKey: "badge.carnageKing.name",
        descKey: "badge.carnageKing.desc",
        bg: "rgba(139, 45, 139, 0.6)",
        condition: (s) => s.isStygian && !s.isStygianDiff6 && !(s.isAbyss && s.isTheater && s.isStygian)
    },
    // Stygian Diff 6
    {
        id: "legend",
        tier: "prestige",
        glowColor: "#a855f7",
        glowAccent: "#facc15",
        icon: "/assets/simulator/icons/stygian_difficulty_6_minus_180.webp",
        emoji: "🌌",
        nameKey: "badge.legend.name",
        descKey: "badge.legend.desc",
        bg: "linear-gradient(135deg, rgba(30,27,75,0.8), rgba(109,40,217,0.7), rgba(250,204,21,0.6))",
        condition: (s) => s.isStygianDiff6 && s.stygianSec !== null && s.stygianSec <= 180
    },
    {
        id: "carnagePlague",
        tier: "prestige",
        glowColor: "#f87171",
        glowAccent: "#fb923c",
        icon: "/assets/simulator/icons/stygian_difficulty_6.webp",
        emoji: "🩸",
        nameKey: "badge.carnagePlague.name",
        descKey: "badge.carnagePlague.desc",
        bg: "linear-gradient(135deg, rgba(153,27,27,0.7), rgba(220,38,38,0.7))",
        condition: (s) => s.isStygianDiff6 && !(s.stygianSec !== null && s.stygianSec <= 180)
    },
    // Imaginarium Theater Lunar (12★ / 2 Arcanums)
    {
        id: "arcanaMaster",
        tier: "rare",
        icon: "/assets/simulator/icons/icon_theater_arcanum.webp",
        emoji: "🃏",
        nameKey: "badge.arcanaMaster.name",
        descKey: "badge.arcanaMaster.desc",
        bg: "linear-gradient(120deg, rgba(67, 20, 128, 0.85) 0%, rgba(139, 92, 246, 0.78) 42%, rgba(216, 180, 254, 0.82) 76%, rgba(245, 224, 255, 0.92) 100%)",
        condition: (s) => s.isTheaterLunar
    },
    {
        id: "archivist",
        tier: "prestige",
        glowColor: "#34d399",
        glowAccent: "#fde047",
        icon: "/assets/simulator/icons/icon_achievements.webp",
        emoji: "📜",
        nameKey: "badge.archivist.name",
        descKey: "badge.archivist.desc",
        bg: "linear-gradient(135deg, rgba(6, 78, 59, 0.95), rgba(16, 185, 129, 0.85), rgba(253, 224, 71, 0.85))",
        condition: (s) => s.playerInfo?.finishAchievementNum >= 1700
    },
    {
        id: "veteran",
        icon: "/assets/badges/badge_veteran.svg",
        emoji: "🏅",
        nameKey: "badge.veteran.name",
        descKey: "badge.veteran.desc",
        bg: "rgba(207, 156, 79, 0.6)",
        condition: (s) => s.playerInfo?.level === 60
    },
    {
        id: "perfection",
        tier: "prestige",
        glowColor: "#fde047",
        glowAccent: "#ffffff",
        icon: "/assets/badges/badge_perfection.svg",
        emoji: "🌟",
        nameKey: "badge.perfection.name",
        descKey: "badge.perfection.desc",
        bg: "linear-gradient(135deg, rgba(255,215,0,0.7), rgba(255,255,255,0.6))",
        condition: (s) => s.avgEff >= 95
    },
    {
        id: "oneTrick",
        icon: "/assets/badges/badge_one_trick.svg",
        emoji: "🃏",
        getName: (s) => t('badge.oneTrick.name', s.globalPersoData[0].nom),
        getDesc: (s) => t('badge.oneTrick.desc', s.globalPersoData[0].nom),
        bg: "rgba(107, 114, 128, 0.6)",
        condition: (s) => s.globalPersoData.length === 1
    },
    {
        id: "hiddenCollection",
        icon: "/assets/badges/badge_hidden_collection.svg",
        emoji: "🥷",
        nameKey: "badge.hiddenCollection.name",
        descKey: "badge.hiddenCollection.desc",
        bg: "rgba(107, 114, 128, 0.6)",
        condition: (s) => s.globalPersoData.length > 1 && s.globalPersoData.length < 12
    },
    {
        id: "narval",
        tier: "rare",
        icon: "/assets/badges/badge_narval.svg",
        emoji: "🐋",
        nameKey: "badge.narval.name",
        descKey: "badge.narval.desc",
        bg: "linear-gradient(135deg, rgba(30, 58, 138, 0.9), rgba(49, 46, 129, 0.9), rgba(167, 139, 250, 0.8))",
        condition: (s) => s.c6FiveStars > 1
    },
    {
        id: "whale",
        icon: "/assets/badges/badge_whale.svg",
        emoji: "🐳",
        nameKey: "badge.whale.name",
        descKey: "badge.whale.desc",
        bg: "rgba(59, 172, 197, 0.6)",
        condition: (s) => s.c6FiveStars === 1
    },
    {
        id: "lucky",
        icon: "/assets/badges/badge_lucky.svg",
        emoji: "🍀",
        getName: (s) => t('badge.lucky.name'),
        getDesc: (s) => t('badge.lucky.desc', s.avgRNG.toFixed(1)),
        bg: "rgba(61, 160, 97, 0.6)",
        condition: (s) => s.avgRNG > 80
    },
    {
        id: "cursed",
        icon: "/assets/badges/badge_cursed.svg",
        emoji: "🌧️",
        getName: (s) => t('badge.cursed.name'),
        getDesc: (s) => t('badge.cursed.desc', s.avgRNG.toFixed(1)),
        bg: "rgba(107, 114, 128, 0.6)",
        condition: (s) => s.avgRNG < 40 && s.validChars > 0 && !(s.avgRNG > 80)
    },
    {
        id: "og",
        tier: "prestige",
        glowColor: "#eab308",
        glowAccent: "#fef3c7",
        icon: "/assets/badges/badge_og.svg",
        emoji: "🕰️",
        nameKey: "badge.og.name",
        descKey: "badge.og.desc",
        bg: "linear-gradient(135deg, rgba(120, 113, 108, 0.9), rgba(63, 63, 70, 0.9), rgba(212, 175, 55, 0.7))",
        condition: (s) => s.uidStr.length === 9 && s.uidStr.substring(1, 3) === "00"
    },
    {
        id: "leviathan",
        tier: "prestige",
        glowColor: "#22d3ee",
        glowAccent: "#60a5fa",
        icon: "/assets/badges/badge_leviathan.svg",
        emoji: "🔱",
        nameKey: "badge.leviathan.name",
        descKey: "badge.leviathan.desc",
        bg: "linear-gradient(135deg, rgba(6,182,212,0.8), rgba(59,130,246,0.8), rgba(30,58,138,0.8))",
        condition: (s) => s.leviathan
    },
    {
        id: "stellaFortuna",
        tier: "prestige",
        glowColor: "#60a5fa",
        glowAccent: "#e0f2fe",
        icon: "/assets/badges/badge_stella_fortuna.svg",
        emoji: "💫",
        nameKey: "badge.stellaFortuna.name",
        descKey: "badge.stellaFortuna.desc",
        bg: "linear-gradient(135deg, rgba(2,6,23,0.7), rgba(37,99,235,0.7), rgba(56,189,248,0.7))",
        condition: (s) => s.level100Reached
    },
    {
        id: "holyGrail",
        tier: "prestige",
        glowColor: "#facc15",
        glowAccent: "#fef08a",
        icon: "/assets/badges/badge_holy_grail.svg",
        emoji: "🏆",
        nameKey: "badge.holyGrail.name",
        descKey: "badge.holyGrail.desc",
        bg: "linear-gradient(135deg, #a16207 0%, #facc15 50%, #a16207 100%)",
        condition: (s) => s.holyGrail
    },
    {
        id: "onsetGoblet",
        tier: "prestige",
        glowColor: "#c084fc",
        glowAccent: "#38bdf8",
        icon: "/assets/badges/badge_onset_goblet.svg",
        emoji: "🦄",
        nameKey: "badge.onsetGoblet.name",
        descKey: "badge.onsetGoblet.desc",
        bg: "linear-gradient(135deg, rgba(168, 85, 247, 0.85), rgba(56, 189, 248, 0.8), rgba(250, 204, 21, 0.85))",
        condition: (s) => s.onsetGoblet
    },
    {
        id: "eliteAbsolute",
        tier: "prestige",
        glowColor: "#38bdf8",
        glowAccent: "#fde047",
        icon: "/assets/badges/badge_elite_s.svg",
        emoji: "💎",
        nameKey: "badge.eliteAbsolute.name",
        descKey: "badge.eliteAbsolute.desc",
        bg: "linear-gradient(135deg, rgba(30, 58, 138, 0.9), rgba(56, 189, 248, 0.8), rgba(253, 224, 71, 0.85))",
        condition: (s) => s.eliteAbsolute
    },
    {
        id: "goldenRatio",
        tier: "rare",
        icon: "/assets/badges/badge_golden_ratio.svg",
        emoji: "📐",
        nameKey: "badge.goldenRatio.name",
        descKey: "badge.goldenRatio.desc",
        bg: "linear-gradient(135deg, rgba(202, 138, 4, 0.85), rgba(250, 204, 21, 0.75), rgba(30, 58, 138, 0.85))",
        condition: (s) => s.goldenRatio
    },
    {
        id: "fourStarGlory",
        tier: "rare",
        icon: "/assets/badges/badge_four_star_glory.svg",
        emoji: "⭐",
        nameKey: "badge.fourStarGlory.name",
        descKey: "badge.fourStarGlory.desc",
        bg: "linear-gradient(135deg, rgba(126, 34, 206, 0.85), rgba(192, 132, 252, 0.75), rgba(250, 204, 21, 0.75))",
        condition: (s) => s.fourStarGlory
    },
    {
        id: "hauteCouture",
        icon: "/assets/badges/badge_haute_couture.svg",
        emoji: "👗",
        nameKey: "badge.hauteCouture.name",
        descKey: "badge.hauteCouture.desc",
        bg: "linear-gradient(135deg, rgba(217, 119, 6, 0.8), rgba(236, 72, 153, 0.75))",
        condition: (s) => s.costumeCount >= 3
    },
    {
        id: "setPurist",
        tier: "rare",
        icon: "/assets/badges/badge_set_purist.svg",
        emoji: "🔷",
        nameKey: "badge.setPurist.name",
        descKey: "badge.setPurist.desc",
        bg: "linear-gradient(135deg, rgba(30, 58, 138, 0.88), rgba(56, 189, 248, 0.8), rgba(186, 230, 253, 0.8))",
        condition: (s) => s.setPurist
    },
    {
        id: "almostCrit",
        icon: "/assets/badges/badge_almost_crit.svg",
        emoji: "🎲",
        nameKey: "badge.almostCrit.name",
        descKey: "badge.almostCrit.desc",
        bg: "linear-gradient(135deg, rgba(153, 27, 27, 0.85), rgba(220, 38, 38, 0.8), rgba(251, 146, 60, 0.8))",
        condition: (s) => s.almostCrit
    },
    {
        id: "tripleCrown",
        icon: "/assets/badges/badge_triple_crown.svg",
        emoji: "👑",
        nameKey: "badge.tripleCrown.name",
        descKey: "badge.tripleCrown.desc",
        bg: "linear-gradient(135deg, rgba(251,191,36,0.8), rgba(245,158,11,0.8), rgba(217,119,6,0.8))",
        condition: (s) => s.tripleCrown
    },
    {
        id: "akasha",
        icon: "/assets/badges/badge_akasha.svg",
        emoji: "📈",
        nameKey: "badge.akasha.name",
        descKey: "badge.akasha.desc",
        bg: "linear-gradient(135deg, rgba(236,72,153,0.7), rgba(168,85,247,0.7))",
        condition: (s) => s.akashamaxxing
    },
    {
        id: "hipster",
        icon: "/assets/badges/badge_hipster.svg",
        emoji: "👓",
        nameKey: "badge.hipster.name",
        descKey: "badge.hipster.desc",
        bg: "linear-gradient(135deg, #f59e0b, #78350f)",
        condition: (s) => {
            const hipsterNames = ["Amber", "Xinyan", "Dehya", "Aloy", "Dori", "Candace"];
            return s.globalPersoData.some(p => p.level >= 90 && hipsterNames.includes(p.nom));
        }
    },
    {
        id: "asocial",
        icon: "/assets/badges/badge_asocial.svg",
        emoji: "🏃‍♂️",
        nameKey: "badge.asocial.name",
        descKey: "badge.asocial.desc",
        bg: "linear-gradient(135deg, #9ca3af, #111827)",
        condition: (s) => s.globalPersoData.some(p => p.level >= 90 && !hasNoFriendship(p) && p.friendship > 0 && p.friendship < 5)
    },
    {
        id: "forgemaster",
        icon: "/assets/badges/badge_forgemaster.svg",
        emoji: "⚒️",
        nameKey: "badge.forgemaster.name",
        descKey: "badge.forgemaster.desc",
        bg: "linear-gradient(135deg, #ef4444, #7f1d1d)",
        condition: (s) => {
            const fiveStarWeapons = s.globalPersoData.filter(p => p.weapon && (p.weapon.stars || p.weapon.rarity) === 5).length;
            return s.globalPersoData.length >= 4 && fiveStarWeapons >= s.globalPersoData.length / 2;
        }
    },
    {
        id: "plombier",
        icon: "/assets/badges/badge_plombier.svg",
        emoji: "🪠",
        nameKey: "badge.plombier.name",
        descKey: "badge.plombier.desc",
        bg: "linear-gradient(135deg, #1e3a8a, #d97706)",
        condition: (s) => s.hasFurinaWithPipe
    },
    {
        id: "raidenCatch",
        icon: "/assets/badges/badge_raiden_catch.svg",
        emoji: "🐟",
        nameKey: "badge.raidenCatch.name",
        descKey: "badge.raidenCatch.desc",
        bg: "linear-gradient(135deg, #7c3aed, #0ea5e9)",
        condition: (s) => s.hasRaidenCatch
    },
    {
        id: "zhongliTassel",
        icon: "/assets/badges/badge_zhongli_tassel.svg",
        emoji: "🪨",
        nameKey: "badge.zhongliTassel.name",
        descKey: "badge.zhongliTassel.desc",
        bg: "linear-gradient(135deg, #ca8a04, #475569)",
        condition: (s) => s.hasZhongliTassel
    },
    {
        id: "xianglingCatch",
        icon: "/assets/badges/badge_xiangling_catch.svg",
        emoji: "🌶️",
        nameKey: "badge.xianglingCatch.name",
        descKey: "badge.xianglingCatch.desc",
        bg: "linear-gradient(135deg, #ef4444, #f59e0b)",
        condition: (s) => s.hasXianglingCatch
    },
    {
        id: "magieInterdite",
        icon: "/assets/badges/badge_magie_interdite.svg",
        emoji: "📖",
        nameKey: "badge.magieInterdite.name",
        descKey: "badge.magieInterdite.desc",
        bg: "linear-gradient(135deg, #a855f7, #ec4899)",
        condition: (s) => s.hasMagieInterdite
    },
    {
        id: "bennettC6",
        icon: "/assets/badges/badge_bennett_c6.svg",
        emoji: "🔴",
        nameKey: "badge.bennettC6.name",
        descKey: "badge.bennettC6.desc",
        bg: "rgba(220, 38, 38, 0.6)",
        condition: (s) => s.hasBennettC6
    },
    {
        id: "zibaiAube",
        icon: "/assets/badges/badge_zibai_aube.svg",
        emoji: "🐴",
        nameKey: "badge.zibaiAube.name",
        descKey: "badge.zibaiAube.desc",
        bg: "linear-gradient(135deg, #54cabb, #2c786c)",
        condition: (s) => s.hasZibaiAube
    },
    {
        id: "donutHonte",
        icon: "/assets/badges/badge_donut_honte.svg",
        emoji: "🍩",
        nameKey: "badge.donutHonte.name",
        descKey: "badge.donutHonte.desc",
        bg: "linear-gradient(135deg, #ec4899, #8b5cf6)",
        condition: (s) => s.hasDonutHonte
    },
    {
        id: "creche",
        icon: "/assets/badges/badge_creche.svg",
        emoji: "🍼",
        nameKey: "badge.creche.name",
        descKey: "badge.creche.desc",
        bg: "linear-gradient(135deg, #fbcfe8, #f472b6)",
        condition: (s) => s.enfantCount >= 3
    },
    {
        id: "animalier",
        icon: "/assets/badges/badge_animalier.svg",
        emoji: "🐾",
        nameKey: "badge.animalier.name",
        descKey: "badge.animalier.desc",
        bg: "linear-gradient(135deg, #b45309, #d97706)",
        condition: (s) => s.animalCount >= 3
    },
    {
        id: "fatui",
        icon: "/assets/badges/badge_fatui.svg",
        emoji: "❄️",
        nameKey: "badge.fatui.name",
        descKey: "badge.fatui.desc",
        bg: "linear-gradient(135deg, rgba(15, 23, 42, 0.9), rgba(22, 78, 99, 0.9), rgba(8, 145, 178, 0.8))",
        condition: (s) => s.fatuiCount >= 3
    },
    {
        id: "mermonia",
        icon: "/assets/badges/badge_mermonia.svg",
        emoji: "⚖️",
        nameKey: "badge.mermonia.name",
        descKey: "badge.mermonia.desc",
        bg: "linear-gradient(135deg, rgba(20, 83, 101, 0.9) 0%, rgba(139, 131, 118, 0.95) 100%)",
        condition: (s) => s.mermoniaCount >= 3
    },
    {
        id: "hearth",
        icon: "/assets/badges/badge_hearth.svg",
        emoji: "🎩",
        nameKey: "badge.hearth.name",
        descKey: "badge.hearth.desc",
        bg: "linear-gradient(135deg, #7f1d1d, #1c1917, #f5f5f4)",
        condition: (s) => s.hearthCount >= 3
    },
    {
        id: "kamisato",
        icon: "/assets/badges/badge_kamisato.svg",
        emoji: "🪭",
        nameKey: "badge.kamisato.name",
        descKey: "badge.kamisato.desc",
        bg: "linear-gradient(135deg, #e0f2fe, #1e3a8a, #991b1b)",
        condition: (s) => s.kamisatoCount >= 3
    },
    {
        id: "arataki",
        icon: "/assets/badges/badge_arataki.svg",
        emoji: "🎸",
        nameKey: "badge.arataki.name",
        descKey: "badge.arataki.desc",
        bg: "linear-gradient(135deg, #ca8a04, #7e22ce)",
        condition: (s) => s.aratakiCount >= 2
    },
    {
        id: "adepti",
        icon: "/assets/badges/badge_adepti.svg",
        emoji: "🏔️",
        nameKey: "badge.adepti.name",
        descKey: "badge.adepti.desc",
        bg: "linear-gradient(135deg, #0f766e, #064e3b, #b45309)",
        condition: (s) => s.adeptiCount >= 3
    },
    {
        id: "sumeru",
        icon: "/assets/badges/badge_sumeru.svg",
        emoji: "🏛️",
        nameKey: "badge.sumeru.name",
        descKey: "badge.sumeru.desc",
        bg: "linear-gradient(135deg, #064e3b, #10b981, #b45309)",
        condition: (s) => s.sumeruCount === 4
    },
    {
        id: "hospital",
        icon: "/assets/simulator/icons/icon_heal_bonus.webp",
        emoji: "🏥",
        nameKey: "badge.hospital.name",
        descKey: "badge.hospital.desc",
        bg: "linear-gradient(135deg, rgba(6, 78, 59, 0.9), rgba(5, 150, 105, 0.8))",
        condition: (s) => s.healerCount >= 3
    },
    {
        id: "tourist",
        icon: "/assets/badges/badge_tourist.svg",
        emoji: "📸",
        nameKey: "badge.tourist.name",
        descKey: "badge.tourist.desc",
        bg: "linear-gradient(135deg, rgba(180, 83, 9, 0.9), rgba(3, 105, 161, 0.9))",
        condition: (s) => s.playerInfo?.level >= 55 && s.playerInfo?.finishAchievementNum > 0 && s.playerInfo?.finishAchievementNum < 1000
    },
    {
        id: "offensiveAnomaly",
        icon: "/assets/badges/badge_offensive_anomaly.svg",
        emoji: "💥",
        nameKey: "badge.offensiveAnomaly.name",
        descKey: "badge.offensiveAnomaly.desc",
        bg: "linear-gradient(135deg, rgba(153, 27, 27, 0.8), rgba(38, 38, 38, 0.9), rgba(220, 38, 38, 0.8))",
        condition: (s) => s.anomalieOffensive
    },
    {
        id: "starter",
        icon: "/assets/badges/badge_starter.svg",
        emoji: "👶",
        nameKey: "badge.starter.name",
        descKey: "badge.starter.desc",
        bg: "linear-gradient(135deg, #a7f3d0, #3b82f6)",
        condition: (s) => s.starterCount === 3
    },
    {
        id: "divine",
        icon: "/assets/badges/badge_divine.svg",
        emoji: "🏛️",
        nameKey: "badge.divine.name",
        descKey: "badge.divine.desc",
        bg: "linear-gradient(135deg, rgba(255,215,0,0.6), rgba(255,255,255,0.4))",
        condition: (s) => s.archonCount >= 4
    },
    {
        id: "allInCrit",
        icon: "/assets/simulator/icons/icon_crit_dmg.webp",
        emoji: "🎯",
        nameKey: "badge.allInCrit.name",
        descKey: "badge.allInCrit.desc",
        bg: "linear-gradient(135deg, rgba(220,38,38,0.8), rgba(249,115,22,0.8))",
        condition: (s) => s.allInCrit
    },
    {
        id: "surgical",
        icon: "/assets/simulator/icons/icon_crit_rate.webp",
        emoji: "🎯",
        nameKey: "badge.surgical.name",
        descKey: "badge.surgical.desc",
        bg: "rgba(220, 38, 38, 0.6)",
        condition: (s) => s.surgicalPrec && !s.allInCrit
    },
    {
        id: "powerPlant",
        icon: "/assets/simulator/icons/icon_er.webp",
        emoji: "⚡",
        nameKey: "badge.powerPlant.name",
        descKey: "badge.powerPlant.desc",
        bg: "rgba(207, 156, 79, 0.6)",
        condition: (s) => s.highER
    },
    {
        id: "asthmatic",
        icon: "/assets/badges/badge_asthmatic.svg",
        emoji: "😮‍💨",
        nameKey: "badge.asthmatic.name",
        descKey: "badge.asthmatic.desc",
        bg: "rgba(107, 114, 128, 0.6)",
        condition: (s) => s.asthmatic
    },
    {
        id: "alchemist",
        icon: "/assets/simulator/icons/icon_em.webp",
        emoji: "🧪",
        nameKey: "badge.alchemist.name",
        descKey: "badge.alchemist.desc",
        bg: "rgba(61, 160, 97, 0.6)",
        condition: (s) => s.alchemist
    },
    {
        id: "casino",
        icon: "/assets/badges/badge_casino.svg",
        emoji: "🎰",
        nameKey: "badge.casino.name",
        descKey: "badge.casino.desc",
        bg: "rgba(184, 63, 63, 0.6)",
        condition: (s) => s.casino
    },
    {
        id: "hpTank",
        icon: "/assets/simulator/icons/icon_hp_percent.webp",
        emoji: "🛡️",
        nameKey: "badge.hpTank.name",
        descKey: "badge.hpTank.desc",
        bg: "rgba(207, 156, 79, 0.6)",
        condition: (s) => s.hpSack
    },
    {
        id: "impostor",
        icon: "/assets/badges/badge_impostor.svg",
        emoji: "🤡",
        nameKey: "badge.impostor.name",
        descKey: "badge.impostor.desc",
        bg: "rgba(184, 63, 63, 0.6)",
        condition: (s) => s.impostor
    },
    {
        id: "qiqiCurse",
        icon: "/assets/badges/badge_qiqi_curse.svg",
        emoji: "🧟‍♀️",
        nameKey: "badge.qiqiCurse.name",
        descKey: "badge.qiqiCurse.desc",
        bg: "rgba(107, 114, 128, 0.6)",
        condition: (s) => s.qiqiCurse
    },
    {
        id: "nudist",
        icon: "/assets/badges/badge_nudist.svg",
        emoji: "🩳",
        nameKey: "badge.nudist.name",
        descKey: "badge.nudist.desc",
        bg: "rgba(107, 114, 128, 0.6)",
        condition: (s) => s.nudist
    },
    {
        id: "intern",
        icon: "/assets/badges/badge_intern.svg",
        emoji: "👶",
        nameKey: "badge.intern.name",
        descKey: "badge.intern.desc",
        bg: "rgba(107, 114, 128, 0.6)",
        condition: (s) => s.internFound
    },
    {
        id: "aloy",
        icon: "/assets/badges/badge_aloy.svg",
        emoji: "⏳",
        nameKey: "badge.aloy.name",
        descKey: "badge.aloy.desc",
        bg: "rgba(107, 114, 128, 0.6)",
        condition: (s) => s.aloyFound
    },
    {
        id: "tiersMonde",
        icon: "/assets/badges/badge_tiers_monde.svg",
        emoji: "🪵",
        nameKey: "badge.tiersMonde.name",
        descKey: "badge.tiersMonde.desc",
        bg: "rgba(139, 69, 19, 0.6)",
        condition: (s) => s.hasGhettoKing
    },
    {
        id: "89",
        icon: "/assets/badges/badge_89.svg",
        emoji: "🪙",
        nameKey: "badge.89.name",
        descKey: "badge.89.desc",
        bg: "rgba(107, 114, 128, 0.6)",
        condition: (s) => s.level89Syndrome
    },
    {
        id: "easterEgg67",
        icon: "/assets/badges/badge_67.svg",
        emoji: "👀",
        nameKey: null,
        descKey: null,
        getName: () => "67",
        getDesc: () => "SIX SEVEEEEN",
        bg: "rgba(168, 85, 247, 0.6)",
        condition: (s) => s.level67EasterEgg
    },
    {
        id: "knightsFavonius",
        icon: "/assets/badges/badge_knights_favonius.svg",
        emoji: "🛡️",
        nameKey: "badge.knightsFavonius.name",
        descKey: "badge.knightsFavonius.desc",
        bg: "linear-gradient(135deg, rgba(30, 64, 175, 0.85), rgba(147, 197, 253, 0.8), rgba(250, 204, 21, 0.75))",
        condition: (s) => s.knightsFavoniusCount >= 4
    },
    {
        id: "fontainePrisoner",
        icon: "/assets/badges/badge_fontaine_prisoner.svg",
        emoji: "⛓️",
        nameKey: "badge.fontainePrisoner.name",
        descKey: "badge.fontainePrisoner.desc",
        bg: "linear-gradient(135deg, rgba(30, 58, 138, 0.9), rgba(59, 130, 246, 0.8), rgba(250, 204, 21, 0.7))",
        condition: (s) => s.fontaineDomainCount >= 3
    },
    {
        id: "tumaini",
        icon: "/assets/badges/badge_tumaini.svg",
        emoji: "🔥",
        nameKey: "badge.tumaini.name",
        descKey: "badge.tumaini.desc",
        bg: "linear-gradient(135deg, rgba(234, 88, 12, 0.85), rgba(14, 165, 233, 0.75))",
        condition: (s) => s.natlanDomainCount >= 3
    },
    {
        id: "nouvelleLune",
        icon: "/assets/badges/badge_nouvelle_lune.svg",
        emoji: "🌙",
        nameKey: "badge.nouvelleLune.name",
        descKey: "badge.nouvelleLune.desc",
        bg: "linear-gradient(135deg, rgba(30, 27, 75, 0.9), rgba(99, 102, 241, 0.8), rgba(224, 242, 254, 0.8))",
        condition: (s) => s.nodKraiDomainCount >= 3
    },
    {
        id: "emblemFan",
        icon: "/assets/badges/badge_emblem_fan.svg",
        emoji: "👘",
        nameKey: "badge.emblemFan.name",
        descKey: "badge.emblemFan.desc",
        bg: "rgba(168, 85, 247, 0.6)",
        condition: (s) => s.emblemFan >= 3
    },
    {
        id: "twinWeapons",
        icon: "/assets/badges/badge_twin_weapons.svg",
        emoji: "⚔️",
        nameKey: "badge.twinWeapons.name",
        descKey: "badge.twinWeapons.desc",
        bg: "rgba(202, 138, 4, 0.65)",
        condition: (s) => s.twinWeapons
    },
    {
        id: "flatDefMagnet",
        icon: "/assets/badges/badge_flat_magnet.svg",
        emoji: "🧲",
        nameKey: "badge.flatDefMagnet.name",
        descKey: "badge.flatDefMagnet.desc",
        bg: "rgba(107, 114, 128, 0.65)",
        condition: (s) => s.flatDefMagnet
    },
    {
        id: "crownHoarder",
        icon: "/assets/badges/badge_crown_hoarder.svg",
        emoji: "🔒",
        nameKey: "badge.crownHoarder.name",
        descKey: "badge.crownHoarder.desc",
        bg: "rgba(107, 114, 128, 0.6)",
        condition: (s) => s.crownHoarder
    },
    {
        id: "favSect",
        icon: "/assets/badges/badge_fav_sect.svg",
        emoji: "🗡️",
        nameKey: "badge.favSect.name",
        descKey: "badge.favSect.desc",
        bg: "rgba(107, 114, 128, 0.6)",
        condition: (s) => s.favoniusCount >= 3
    },
    {
        id: "rainbow",
        icon: "/assets/badges/badge_rainbow.svg",
        emoji: "🌈",
        nameKey: "badge.rainbow.name",
        descKey: "badge.rainbow.desc",
        bg: "linear-gradient(90deg, rgba(255,0,0,0.4), rgba(255,165,0,0.4), rgba(255,255,0,0.4), rgba(0,128,0,0.4), rgba(0,0,255,0.4), rgba(75,0,130,0.4), rgba(238,130,238,0.4))",
        condition: (s) => s.rainbowFan >= s.globalPersoData.length / 3 && s.globalPersoData.length >= 3
    },
    {
        id: "pacifist",
        icon: "/assets/badges/badge_pacifist.svg",
        emoji: "🕊️",
        nameKey: "badge.pacifist.name",
        descKey: "badge.pacifist.desc",
        bg: "rgba(107, 114, 128, 0.6)",
        condition: (s) => s.pacifist
    },
    {
        id: "f2p",
        icon: "/assets/badges/badge_f2p.svg",
        emoji: "🧑‍🌾",
        nameKey: "badge.f2p.name",
        descKey: "badge.f2p.desc",
        bg: "rgba(107, 114, 128, 0.6)",
        condition: (s) => s.globalPersoData.length >= 4 && s.fourStarCount > s.globalPersoData.length / 2
    },
    {
        id: "champLeague",
        icon: "/assets/badges/badge_champ_league.svg",
        emoji: "💎",
        nameKey: "badge.champLeague.name",
        descKey: "badge.champLeague.desc",
        bg: "rgba(59, 130, 246, 0.6)",
        condition: (s) => s.globalPersoData.length >= 8 && s.fourStarCount === 0
    },
    {
        id: "bondUnbreakable",
        icon: "/assets/badges/badge_bond_unbreakable.svg",
        emoji: "🤝",
        nameKey: "badge.bondUnbreakable.name",
        descKey: "badge.bondUnbreakable.desc",
        bg: "rgba(238, 130, 238, 0.6)",
        condition: (s) => {
            const eligibleChars = (s.globalPersoData || []).filter(p => !hasNoFriendship(p));
            const eligibleCount = s.friendshipEligibleCount ?? eligibleChars.length;
            const maxCount = s.maxFriendshipCount ?? eligibleChars.filter(p => p.friendship >= 10).length;
            return eligibleCount >= 4 && maxCount === eligibleCount;
        }
    },
    {
        id: "monopoly",
        tier: "rare",
        getIcon: (s) => getElementBadgeIcon(s.monopolyElem),
        emoji: "🔮",
        getName: (s) => t('badge.monopoly.name', s.monopolyElem.charAt(0).toUpperCase() + s.monopolyElem.slice(1)),
        getDesc: (s) => t('badge.monopoly.desc'),
        bg: "linear-gradient(135deg, rgba(37,51,85,0.8), rgba(168,85,247,0.7))",
        condition: (s) => s.monopolyElem !== null
    },
    {
        id: "supremacy",
        getIcon: (s) => getElementBadgeIcon(s.supremacyElem),
        emoji: "👑",
        getName: (s) => t('badge.supremacy.name', s.supremacyElem.charAt(0).toUpperCase() + s.supremacyElem.slice(1)),
        getDesc: (s) => t('badge.supremacy.desc'),
        bg: "rgba(61, 160, 97, 0.6)",
        condition: (s) => s.supremacyElem !== null && s.monopolyElem === null
    },
    {
        id: "bruteForce",
        icon: "/assets/simulator/icons/icon_atk_percent.webp",
        emoji: "💪",
        nameKey: "badge.bruteForce.name",
        descKey: "badge.bruteForce.desc",
        bg: "rgba(220, 38, 38, 0.6)",
        condition: (s) => s.bruteForce
    },
    {
        id: "brickWall",
        icon: "/assets/simulator/icons/icon_def_percent.webp",
        emoji: "🧱",
        nameKey: "badge.brickWall.name",
        descKey: "badge.brickWall.desc",
        bg: "rgba(107, 114, 128, 0.6)",
        condition: (s) => s.brickWall
    },
    {
        id: "diogenes",
        icon: "/assets/badges/badge_diogenes.svg",
        emoji: "⛺",
        nameKey: "badge.diogenes.name",
        descKey: "badge.diogenes.desc",
        bg: "rgba(139, 69, 19, 0.6)",
        condition: (s) => s.diogenes
    }
].map(badge => ({
    ...badge,
    tier: badge.tier || "standard",
    priority: getPriority(badge),
    tooltipColor: badge.tooltipColor || badge.glowColor || defaultTooltipColor
}));
