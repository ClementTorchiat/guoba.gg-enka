// src/scripts/genshinTime.js
// Moteur temporel pour Genshin Impact : gestion des fuseaux horaires par serveur,
// resets quotidiens à 04:00 heure serveur et calculs des cycles Endgame.

export const SERVERS = {
    EU: { id: 'EU', name: 'Europe', offsetHours: 1, resetUtcHour: 3 },
    NA: { id: 'NA', name: 'America', offsetHours: -5, resetUtcHour: 9 },
    Asia: { id: 'Asia', name: 'Asia', offsetHours: 8, resetUtcHour: 20 },
    TW: { id: 'TW', name: 'TW / HK / MO', offsetHours: 8, resetUtcHour: 20 },
    CN: { id: 'CN', name: 'China', offsetHours: 8, resetUtcHour: 20 }
};

export const SERVER_BY_FIRST_DIGIT = {
    '1': 'CN',
    '2': 'CN',
    '3': 'CN',
    '4': 'CN',
    '5': 'CN',
    '6': 'NA',
    '7': 'EU',
    '8': 'Asia',
    '9': 'TW'
};

/**
 * Détermine le serveur à partir d'un UID.
 */
export function getServerFromUid(uid) {
    if (!uid) return null;
    const str = String(uid).trim();
    return SERVER_BY_FIRST_DIGIT[str[0]] || null;
}

/**
 * Cascade de détection du serveur actif :
 * 1. Forçage manuel utilisateur ('guoba_forced_server')
 * 2. UID passé en argument
 * 3. UID favori ou Discord
 * 4. Premier UID des profils récents
 * 5. Fuseau horaire du navigateur (Intl API)
 * 6. Fallback final sur 'EU'
 */
export function detectActiveServer(candidateUid = null) {
    if (candidateUid) {
        const s = getServerFromUid(candidateUid);
        if (s) return s;
    }

    if (typeof localStorage !== 'undefined') {
        const forced = localStorage.getItem('guoba_forced_server');
        if (forced && SERVERS[forced]) return forced;
    }

    if (typeof localStorage !== 'undefined') {
        const favUid = localStorage.getItem('guoba_favorite_uid');
        if (favUid) {
            const s = getServerFromUid(favUid);
            if (s) return s;
        }

        const discordUid = localStorage.getItem('guoba_discord_uid');
        if (discordUid) {
            const s = getServerFromUid(discordUid);
            if (s) return s;
        }

        try {
            const recents = JSON.parse(localStorage.getItem('guoba_recent_profiles') || '[]');
            if (recents.length > 0 && recents[0].uid) {
                const s = getServerFromUid(recents[0].uid);
                if (s) return s;
            }
        } catch (_) { }
    }

    // Détection via fuseau horaire du navigateur
    try {
        const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
        if (/America|US|Canada|Argentina|Brazil|Chile|Mexico/i.test(tz)) return 'NA';
        if (/Asia|Tokyo|Shanghai|Seoul|Taipei|Singapore|Hong_Kong|Bangkok/i.test(tz)) return 'Asia';
    } catch (_) { }

    return 'EU';
}

/**
 * Enregistre le choix manuel du serveur.
 */
export function setForcedServer(serverKey) {
    if (typeof localStorage !== 'undefined') {
        if (serverKey && SERVERS[serverKey]) {
            localStorage.setItem('guoba_forced_server', serverKey);
        } else {
            localStorage.removeItem('guoba_forced_server');
        }
    }
}

/**
 * Calcule la "Date de jeu Genshin" pour le serveur donné.
 * La bascule journalière s'effectue à 04:00 heure serveur.
 * On décale donc de -4 heures pour obtenir le jour effectif en jeu.
 */
export function getGenshinGameDate(serverKey = 'EU') {
    const s = SERVERS[serverKey] || SERVERS.EU;
    const now = new Date();
    // Temps UTC en millisecondes
    const utcMs = now.getTime() + (now.getTimezoneOffset() * 60000);
    // Heure locale sur le serveur
    const serverTimeMs = utcMs + (s.offsetHours * 3600000);
    // Décalage de -4 heures pour le reset quotidien
    return new Date(serverTimeMs - (4 * 3600000));
}

/**
 * Renvoie l'index du jour Genshin actuel (0 = Dimanche, 1 = Lundi, ..., 6 = Samedi).
 */
export function getGenshinDayIndex(serverKey = 'EU') {
    return getGenshinGameDate(serverKey).getDay();
}

/**
 * Renvoie le nom localisé du jour.
 */
export function getDayName(dayIndex, lang = 'fr') {
    const DAYS = {
        fr: ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'],
        en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
    };
    const l = (lang === 'en') ? 'en' : 'fr';
    return DAYS[l][dayIndex] || DAYS[l][0];
}

/**
 * Calcule le temps restant avant le prochain reset quotidien (04:00 heure serveur).
 * Utilise directement l'heure UTC du reset serveur (resetUtcHour) pour éviter
 * tout décalage lié au passage à l'heure d'été/hiver du navigateur.
 */
export function getTimeUntilDailyReset(serverKey = 'EU') {
    const s = SERVERS[serverKey] || SERVERS.EU;
    const nowMs = Date.now();
    const now = new Date(nowMs);

    let nextResetMs = Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate(),
        s.resetUtcHour,
        0,
        0,
        0
    );

    if (nowMs >= nextResetMs) {
        nextResetMs += 86400000;
    }

    const diffMs = Math.max(0, nextResetMs - nowMs);
    const hours = Math.floor(diffMs / 3600000);
    const minutes = Math.floor((diffMs % 3600000) / 60000);
    const seconds = Math.floor((diffMs % 60000) / 1000);

    return { hours, minutes, seconds, totalMs: diffMs };
}

/**
 * Helper : parse une chaîne ISO "YYYY-MM-DDTHH:mm:ss" en Date locale serveur.
 */
export function parseServerDateTime(isoString) {
    if (!isoString) return null;
    const [datePart, timePart] = isoString.split('T');
    const [year, month, day] = datePart.split('-').map(Number);
    const [hours, minutes, seconds] = (timePart || '00:00:00').split(':').map(Number);
    return new Date(year, month - 1, day, hours, minutes, seconds || 0);
}

/**
 * Helper : convertit une date/heure serveur ("YYYY-MM-DDTHH:mm:ss") en timestamp UTC (ms).
 * Les serveurs Genshin utilisant des décalages UTC fixes sans heure d'été, ce calcul
 * garantit un compte à rebours exact quel que soit le fuseau horaire du navigateur.
 */
export function parseServerDateTimeToUtcMs(isoString, offsetHours = 1) {
    if (!isoString) return null;
    const [datePart, timePart] = isoString.split('T');
    const [year, month, day] = datePart.split('-').map(Number);
    const [hours, minutes, seconds] = (timePart || '00:00:00').split(':').map(Number);
    return Date.UTC(year, month - 1, day, hours, minutes, seconds || 0) - (offsetHours * 3600000);
}

/**
 * Découpe une durée en millisecondes en unités de compte à rebours + durée ISO 8601.
 */
export function getCountdownParts(diffMs) {
    const safeMs = Math.max(0, Number(diffMs) || 0);
    const totalSeconds = Math.floor(safeMs / 1000);
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    const isoDuration = `P${days}DT${hours}H${minutes}M${seconds}S`;

    return { days, hours, minutes, seconds, totalMs: safeMs, isoDuration };
}

/**
 * Calcule les bornes UTC (start, bonusEnd, end) d'une rotation du Carnage Chtonien.
 */
function getStygianRotationBoundsUtcMs(rotation, offsetHours) {
    const startUtcMs = parseServerDateTimeToUtcMs(rotation.start, offsetHours);
    const [year, month, day] = rotation.start.split('T')[0].split('-').map(Number);

    const bonusEndUtcMs = rotation.bonusEnd
        ? parseServerDateTimeToUtcMs(rotation.bonusEnd, offsetHours)
        : Date.UTC(year, month - 1, day + 10, 3, 59, 59) - (offsetHours * 3600000);

    const endUtcMs = rotation.end
        ? parseServerDateTimeToUtcMs(rotation.end, offsetHours)
        : Date.UTC(year, month - 1, day + 34, 3, 59, 59) - (offsetHours * 3600000);

    return { startUtcMs, bonusEndUtcMs, endUtcMs };
}

/**
 * Configurations des rotations du Carnage Chtonien (Stygian Onslaught).
 * - start : date de début en heure serveur (ex: '2026-11-11T10:00:00')
 * - bonusEnd (optionnel) : date de fin du bonus d'artéfacts. Si omis, start + 10 jours jusqu'à 03:59:59.
 * - end (optionnel) : date de fin de rotation. Si omis, start + 34 jours jusqu'à 03:59:59 (5 semaines).
 * - bosses : tableau des 3 boss avec images et conseils modulaires (tips).
 *   Dans tips (en/fr) : {pyro} affiche un élément simple ; {pyro+anemo} (ou {pyro/anemo}) affiche une icône splittée de réaction.
 */
export const STYGIAN_ROTATIONS = [
    {
        id: '7.2',
        start: '2026-11-11T10:00:00',
        bonusEnd: '2026-11-21T03:59:59',
        end: '2026-12-15T03:59:59',
        bosses: [
            {
                nameFr: 'Tisseur de vagues',
                nameEn: 'Wavebinder',
                image: '/assets/endgame/boss_wavebinder.webp',
                fallbackIcon: '/assets/simulator/icons/stygian_difficulty_6.webp',
                tips: [
                    {
                        type: 'good',
                        en: 'Stellar Glimmer | {electro}',
                        fr: 'Lueur stellaire | {electro}'
                    }
                ]
            },
            {
                nameFr: 'Empereur du feu et du fer',
                nameEn: 'Emperor of Fire and Iron',
                image: '/assets/endgame/boss_emperor_fire_iron.webp',
                fallbackIcon: '/assets/simulator/icons/stygian_difficulty_6.webp',
                tips: [
                    {
                        type: 'good',
                        en: '{hydro}',
                        fr: '{hydro}'
                    },
                    {
                        type: 'bad',
                        en: '{pyro}',
                        fr: '{pyro}'
                    }
                ]
            },
            {
                nameFr: 'Gecko lunaire radiant',
                nameEn: 'Radiant Moongecko',
                image: '/assets/endgame/boss_radiant_moongecko.webp',
                fallbackIcon: '/assets/simulator/icons/stygian_difficulty_6.webp',
                tips: [
                    {
                        type: 'good',
                        en: '{geo} | Heal',
                        fr: '{geo} | Soins'
                    }
                ]
            }
        ]
    },
    {
        id: '7.3',
        start: '2026-12-23T10:00:00',
        bonusEnd: '2027-01-02T03:59:59',
        end: '2027-01-26T03:59:59',
        bosses: [
            {
                nameFr: 'Fileur de coquille chimérique',
                nameEn: 'Chimeric Shellspinner',
                image: '/assets/endgame/boss_chimera_starlutra.webp',
                fallbackIcon: '/assets/simulator/icons/stygian_difficulty_6.webp',
                tips: [
                    {
                        type: 'good',
                        en: '{cryo} | Stellar Glimmer | High-frequency',
                        fr: '{cryo} | Lueur stellaire | Haute fréquence'
                    },
                    {
                        type: 'bad',
                        en: 'Low-frequency',
                        fr: 'Basse fréquence'
                    }
                ]
            },
            {
                nameFr: 'Lame gardienne de la neige flottante',
                nameEn: 'Guardian Blade of Drifting Snow',
                image: '/assets/endgame/boss_snegurochka_contessa.webp',
                fallbackIcon: '/assets/simulator/icons/stygian_difficulty_6.webp',
                tips: [
                    {
                        type: 'good',
                        en: 'Stellar Glimmer | {pyro}',
                        fr: 'Lueur stellaire | {pyro}'
                    }
                ]
            },
            {
                nameFr: 'Loup solitaire nostalgique',
                nameEn: 'Homesick Lone Wolf',
                image: '/assets/endgame/boss_magbeast_steppenwolf.webp',
                fallbackIcon: '/assets/simulator/icons/stygian_difficulty_6.webp',
                tips: [
                    {
                        type: 'good',
                        en: '{pyro+anemo} {electro+anemo}',
                        fr: '{pyro+anemo} {electro+anemo}'
                    }
                ]
            }
        ]
    }
];

/**
 * Configurations des saisons du Théâtre de l'Imaginarium.
 * Le Théâtre resetant le 1er de chaque mois à 04:00 (Server Time),
 * les rotations sont indexées par mois "YYYY-MM".
 * Tu peux ajouter les mois futurs à l'avance !
 */
export const THEATER_SCHEDULES = [
    {
        month: '2026-11', // Novembre 2026
        elements: ['hydro', 'electro', 'geo']
    },
    {
        month: '2026-12', // Décembre 2026
        elements: ['pyro', 'hydro', 'geo']
    },
    {
        month: '2027-01', // Janvier 2027
        elements: ['electro', 'cryo', 'anemo']
    }
];

/**
 * Calcule les états et comptes à rebours des 3 modes Endgame :
 * 1. Carnage Chtonien (Stygian Onslaught) avec détection du bonus 1-10 jours
 * 2. Théâtre de l'Imaginarium (Reset le 1er du mois à 04:00)
 * 3. Profondeurs Spiralées (Reset le 16 du mois à 04:00)
 */
export function getEndgameCyclesInfo(serverKey = 'EU', options = {}) {
    const s = SERVERS[serverKey] || SERVERS.EU;
    const now = options.now instanceof Date ? options.now : new Date();
    const nowUtcMs = now.getTime();
    const utcMs = nowUtcMs + (now.getTimezoneOffset() * 60000);
    const serverNow = new Date(utcMs + (s.offsetHours * 3600000));
    const serverTimeMs = serverNow.getTime();
    const rotations = Array.isArray(options.rotations) ? options.rotations : STYGIAN_ROTATIONS;

    // ─────────────────────────────────────────────────────────────
    // 1. Théâtre de l'Imaginarium (du 1er 04:00 au 1er du mois suivant 03:59:59)
    // ─────────────────────────────────────────────────────────────
    let theaterStart;
    if (serverNow.getDate() > 1 || (serverNow.getDate() === 1 && serverNow.getHours() >= 4)) {
        theaterStart = new Date(serverNow.getFullYear(), serverNow.getMonth(), 1, 4, 0, 0);
    } else {
        theaterStart = new Date(serverNow.getFullYear(), serverNow.getMonth() - 1, 1, 4, 0, 0);
    }
    const theaterEnd = new Date(theaterStart.getFullYear(), theaterStart.getMonth() + 1, 1, 3, 59, 59);
    const theaterDiffMs = Math.max(0, theaterEnd.getTime() - serverTimeMs);
    const theaterDays = Math.floor(theaterDiffMs / 86400000);
    const theaterHours = Math.floor((theaterDiffMs % 86400000) / 3600000);
    const theaterStartUtcMs = Date.UTC(theaterStart.getFullYear(), theaterStart.getMonth(), theaterStart.getDate(), 4, 0, 0) - (s.offsetHours * 3600000);
    const theaterEndUtcMs = Date.UTC(theaterEnd.getFullYear(), theaterEnd.getMonth(), theaterEnd.getDate(), 3, 59, 59) - (s.offsetHours * 3600000);

    // Éléments du Théâtre de la saison en cours (et suivante si configurée)
    const currentYearMonth = `${theaterStart.getFullYear()}-${String(theaterStart.getMonth() + 1).padStart(2, '0')}`;
    const nextMonthDate = new Date(theaterStart.getFullYear(), theaterStart.getMonth() + 1, 1);
    const nextYearMonth = `${nextMonthDate.getFullYear()}-${String(nextMonthDate.getMonth() + 1).padStart(2, '0')}`;
    const activeTheater = THEATER_SCHEDULES.find(t => t.month === currentYearMonth);
    const nextTheater = THEATER_SCHEDULES.find(t => t.month === nextYearMonth);
    const theaterElements = activeTheater ? activeTheater.elements : ['pyro', 'hydro', 'geo'];
    const theaterNextElements = nextTheater ? nextTheater.elements : null;

    // ─────────────────────────────────────────────────────────────
    // 2. Profondeurs Spiralées (Reset le 16 du mois à 04:00 -> fin le 16 à 03:59:59)
    // ─────────────────────────────────────────────────────────────
    let abyssStart;
    if (serverNow.getDate() > 16 || (serverNow.getDate() === 16 && serverNow.getHours() >= 4)) {
        abyssStart = new Date(serverNow.getFullYear(), serverNow.getMonth(), 16, 4, 0, 0);
    } else {
        abyssStart = new Date(serverNow.getFullYear(), serverNow.getMonth() - 1, 16, 4, 0, 0);
    }
    const abyssEnd = new Date(abyssStart.getFullYear(), abyssStart.getMonth() + 1, 16, 3, 59, 59);
    const abyssDiffMs = Math.max(0, abyssEnd.getTime() - serverTimeMs);
    const abyssDays = Math.floor(abyssDiffMs / 86400000);
    const abyssHours = Math.floor((abyssDiffMs % 86400000) / 3600000);
    const abyssStartUtcMs = Date.UTC(abyssStart.getFullYear(), abyssStart.getMonth(), abyssStart.getDate(), 4, 0, 0) - (s.offsetHours * 3600000);
    const abyssEndUtcMs = Date.UTC(abyssEnd.getFullYear(), abyssEnd.getMonth(), abyssEnd.getDate(), 3, 59, 59) - (s.offsetHours * 3600000);

    // ─────────────────────────────────────────────────────────────
    // 3. Carnage Chtonien (Stygian Onslaught)
    // Résolution dynamique de la rotation active parmi STYGIAN_ROTATIONS
    // ─────────────────────────────────────────────────────────────
    let activeRotation = rotations.find(r => {
        const { startUtcMs, endUtcMs } = getStygianRotationBoundsUtcMs(r, s.offsetHours);
        return nowUtcMs >= startUtcMs && nowUtcMs <= endUtcMs;
    });

    let isUpcoming = false;
    let isEnded = false;

    // Si aucune rotation en cours, chercher la prochaine à venir (la plus proche chronologiquement)
    if (!activeRotation) {
        const upcomingRotations = rotations
            .map(r => ({ rotation: r, startUtcMs: parseServerDateTimeToUtcMs(r.start, s.offsetHours) }))
            .filter(item => item.startUtcMs > nowUtcMs)
            .sort((a, b) => a.startUtcMs - b.startUtcMs);

        if (upcomingRotations.length > 0) {
            activeRotation = upcomingRotations[0].rotation;
            isUpcoming = true;
        } else if (rotations.length > 0) {
            // Fallback sur la dernière connue
            activeRotation = rotations[rotations.length - 1];
            isEnded = true;
        }
    }

    let isBonusActive = false;
    let bonusDaysLeft = 0;
    let bonusHoursLeft = 0;
    let cycleDaysLeft = 0;
    let cycleHoursLeft = 0;
    let cycleMinutesLeft = 0;
    let cycleSecondsLeft = 0;
    let startsInMs = 0;
    let startUtcMs = null;
    let bonusEndUtcMs = null;
    let endUtcMs = null;
    let startServerIso = null;
    let bosses = [];

    if (activeRotation) {
        bosses = activeRotation.bosses || [];
        startServerIso = activeRotation.start || null;
        const bounds = getStygianRotationBoundsUtcMs(activeRotation, s.offsetHours);
        startUtcMs = bounds.startUtcMs;
        bonusEndUtcMs = bounds.bonusEndUtcMs;
        endUtcMs = bounds.endUtcMs;

        if (isUpcoming) {
            startsInMs = Math.max(0, bounds.startUtcMs - nowUtcMs);
            const parts = getCountdownParts(startsInMs);
            cycleDaysLeft = parts.days;
            cycleHoursLeft = parts.hours;
            cycleMinutesLeft = parts.minutes;
            cycleSecondsLeft = parts.seconds;
        } else if (!isEnded) {
            isBonusActive = nowUtcMs < bounds.bonusEndUtcMs;
            if (isBonusActive) {
                const bonusDiffMs = Math.max(0, bounds.bonusEndUtcMs - nowUtcMs);
                bonusDaysLeft = Math.floor(bonusDiffMs / 86400000);
                bonusHoursLeft = Math.floor((bonusDiffMs % 86400000) / 3600000);
            }

            const cycleDiffMs = Math.max(0, bounds.endUtcMs - nowUtcMs);
            const parts = getCountdownParts(cycleDiffMs);
            cycleDaysLeft = parts.days;
            cycleHoursLeft = parts.hours;
            cycleMinutesLeft = parts.minutes;
            cycleSecondsLeft = parts.seconds;
        }
    }

    // ─────────────────────────────────────────────────────────────
    // 4. Détection des resets récents (< 24 heures)
    // ─────────────────────────────────────────────────────────────
    const ONE_DAY_MS = 24 * 3600 * 1000;

    // Théâtre : dernier reset le 1er du mois à 04:00 (Server Time)
    const timeSinceTheaterReset = serverTimeMs - theaterStart.getTime();
    const isTheaterNew = timeSinceTheaterReset >= 0 && timeSinceTheaterReset < ONE_DAY_MS;

    // Abysses : dernier reset le 16 du mois à 04:00 (Server Time)
    const timeSinceAbyssReset = serverTimeMs - abyssStart.getTime();
    const isAbyssNew = timeSinceAbyssReset >= 0 && timeSinceAbyssReset < ONE_DAY_MS;

    // Carnage : rotation active ayant commencé il y a moins de 24 heures
    let isStygianNew = false;
    if (activeRotation && !isUpcoming && !isEnded && startUtcMs !== null) {
        const timeSinceStygianStart = nowUtcMs - startUtcMs;
        isStygianNew = timeSinceStygianStart >= 0 && timeSinceStygianStart < ONE_DAY_MS;
    }

    const hasRecentReset = isTheaterNew || isAbyssNew || isStygianNew;

    return {
        server: s.id,
        serverName: s.name,
        nowUtcMs,
        serverOffsetHours: s.offsetHours,
        hasRecentReset,
        recentResets: {
            theater: isTheaterNew,
            abyss: isAbyssNew,
            stygian: isStygianNew
        },
        theater: {
            daysLeft: theaterDays,
            hoursLeft: theaterHours,
            elements: theaterElements,
            nextElements: theaterNextElements,
            startUtcMs: theaterStartUtcMs,
            endUtcMs: theaterEndUtcMs,
            isNew: isTheaterNew
        },
        abyss: {
            daysLeft: abyssDays,
            hoursLeft: abyssHours,
            startUtcMs: abyssStartUtcMs,
            endUtcMs: abyssEndUtcMs,
            isNew: isAbyssNew
        },
        stygian: {
            cycleId: activeRotation?.id || '',
            isBonusActive,
            isUpcoming,
            isEnded,
            isNew: isStygianNew,
            bonusDaysLeft,
            bonusHoursLeft,
            cycleDaysLeft,
            cycleHoursLeft,
            cycleMinutesLeft,
            cycleSecondsLeft,
            startsInMs,
            startUtcMs,
            bonusEndUtcMs,
            endUtcMs,
            startServerIso,
            bosses
        }
    };
}

