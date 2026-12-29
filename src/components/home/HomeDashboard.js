// src/components/home/HomeDashboard.js
// Tableau de bord moderne pleine largeur (Hero immersif, Profils en grille,
// Programme de farm 7 jours, Cycles Endgame Frise/Cartes, Accès rapides & Sandrone)

import { t, LANG, T } from '../../scripts/i18n.js';
import { escapeHtml } from '../../scripts/utils/html.js';
import { APP_VERSION } from '../../scripts/version.js';
import {
    renderStygianBadgeHtml,
    renderTheaterBadgeHtml,
    renderAbyssBadgeHtml,
    renderEndgameBadgesRow
} from '../profile/endgameBadges.js';
import { getRoadmapFocusChar, setRoadmapFamilyState } from '../../stores/appStore.js';
import { getWeeklyFarmingSchedule, getLocalizedItemName, calculateCharacterAscensionCost } from '../roadmap/farmingEngine.js';
import { getItemIconHtml } from '../roadmap/DailyFarmingRoadmap.js';
import {
    calculateDomainRankings,
    renderDomainSplitIcon,
    getLocalizedSetName,
    getSetIcon
} from '../roadmap/DomainPlanner.js';
import { calculateAccountMaturity } from '../roadmap/MaturityBarometer.js';
import { getAccountBarometerDetails } from '../roadmap/QuickWinsPlan.js';
import { computeGlobalBadgeStats } from '../profile/GlobalEvaluation.js';
import { badgesConfig } from '../profile/badgesConfig.js';
import ELEMENT_COLORS from '../../data/element_colors.json';
import ARTIFACT_DOMAINS from '../../data/artifact_domains.json';
import FARMING_DOMAINS from '../../data/farming_domains.json';
import {
    setForcedServer,
    SERVERS,
    getEndgameCyclesInfo,
    getCountdownParts,
    getDayName,
    getGenshinDayIndex,
    getServerFromUid,
    getTimeUntilDailyReset
} from '../../scripts/genshinTime.js';

const ICON_PATH = '/assets/simulator/icons/';
const ENDGAME_VIEW_STORAGE_KEY = 'guoba_dash_endgame_view';
const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0]; // Lundi -> Dimanche
const INITIAL_PROFILES_VISIBLE = 6;

const DID_YOU_KNOW_TIPS = [
    {
        fr: "Dans la toute première version du site, le moteur de scoring était déjà fini à 95 %, alors que le reste de l'interface n'existait même pas encore.",
        en: "In the very first version of the site, the scoring engine was already 95% done, even before the rest of the interface existed."
    },
    {
        fr: "Avant l'intégration d'Enka.Network, il fallait saisir chaque artéfact et chaque sous-statistique à la main. La bonne époque.",
        en: "Before Enka.Network integration, you had to type in every single artifact and sub-stat by hand. Good times."
    },
    {
        fr: "Au tout début, les conseils, le Bilan du compte et le classement mondial n'étaient même pas sur la table. Guoba devait juste noter vos personnages, point final.",
        en: "At the very beginning, advice modules, Account Review, and global leaderboards weren't even on the table. Guoba was just supposed to score your characters, nothing more."
    },
    {
        fr: "L'échelle officielle va de F à ARCHON, mais le code cache un 20e grade baptisé « Bro... » si votre potentiel théorique tombe à zéro.",
        en: "The official scale runs from F to ARCHON, yet the code hides a 20th secret grade called \"Bro...\" if your theoretical potential drops to zero."
    },
    {
        fr: "Le Bilan du compte cache 78 badges, dont un si vous exposez Sandrone dans votre vitrine. I love her so much...",
        en: "The Account Review hides 78 badges, including one just for putting Sandrone in your showcase. I love her so much..."
    },
    {
        fr: "Sans l'API d'Enka.Network, ce site n'existerait tout simplement pas. Merci à eux de maintenir tout ça debout après chaque mise à jour du jeu.",
        en: "Without the Enka.Network API, this site simply wouldn't exist. Big thanks to them for keeping it running after every single game update."
    },
    {
        fr: "Dans les fichiers internes du jeu, Kirara s'appelle encore Momoka, Amber s'écrit Ambor et Sandrone répond au nom de MarionetteNew. J'adore maintenir ce mapping à jour.",
        en: "Inside the game's internal files, Kirara is still called Momoka, Amber is spelled Ambor, and Sandrone goes by MarionetteNew. Maintaining this mapping is always fun."
    },
    {
        fr: "À quoi bon comparer sa chance au RNG dans un classement mondial... Bon, au moins ici on compare vraiment vos stats et pas des simulations de dégâts.",
        en: "What's the point of comparing your RNG luck on a global leaderboard... Well, at least here you're actually ranked on your stats, not damage simulations."
    },
    {
        fr: "Chaque personnage du jeu possède ses propres poids de stats, ses sets et ses équipes configurés à la main. Il y a déjà plus de 130 fiches dans les dossiers.",
        en: "Every character in the game has hand-tuned stat weights, sets, and teams. There are already more than 130 config files sitting in the repo."
    },
    {
        fr: "Laisser un personnage au niveau 89 vous fait gagner un badge spécial dans le Bilan du compte. Apparemment les derniers livres d'XP coûtent trop cher.",
        en: "Leaving a character at level 89 earns you a special badge in the Account Review. Apparently those last few EXP books are too expensive."
    },
    {
        fr: "Guoba simule vos stats avec les buffs actifs, et retire automatiquement des points si vous dépassez 100 % de Taux CRIT en combat.",
        en: "Guoba simulates your stats with active buffs, and automatically docks points if you go over 100% CRIT Rate in combat."
    },
    {
        fr: "Un gros Grade avec un Score moyen veut juste dire que vous avez eu beaucoup de chance sur les mauvaises pièces.",
        en: "A high Grade with an average Score just means you got very lucky on the wrong pieces."
    },
    {
        fr: "La barre à droite de votre fiche permet de passer en mode Moderne, en thème sombre ou d'afficher la Valeur CRIT. Essayez avant d'exporter !",
        en: "The bar to the right of your card lets you switch to Modern mode, dark card theme, or Crit Value display. Try it before exporting!"
    },
    {
        fr: "Le simulateur respecte l'ordre réel de votre équipe. L'Histoire des chasseurs de dragons ne boostera jamais votre support, seulement le personnage en première position.",
        en: "The simulator respects your actual team order. Thrilling Tales of Dragon Slayers will never buff your support, only the character in Slot 1."
    },
    {
        fr: "Lier votre Discord permet de sauvegarder localement plus de personnages que votre vitrine en jeu et de comparer vos graphiques radar face aux autres joueurs.",
        en: "Linking Discord lets you save more characters locally than your in-game showcase allows and compare radar charts head to head with other players."
    },
    {
        fr: "Le Planificateur de Donjons repère les domaines où vous ne cherchez qu'un set déjà présent en Boîte Mystique, histoire de vous éviter d'y gaspiller votre résine.",
        en: "The Domain Planner flags trap domains where the only set you need is already in the Strongbox, just to stop you from throwing resin away."
    },
    {
        fr: "Le Baromètre de maturité résume votre compte sur 100 selon cinq critères concrets, des armes aux sets d'artéfacts, sans magie statistique derrière.",
        en: "The Maturity Barometer scores your account out of 100 across five concrete pillars, from weapons to artifact sets, with zero fake math behind it."
    },
    {
        fr: "Votre planning de farm s'adapte tout seul au serveur de votre UID. Le premier chiffre suffit à savoir quand votre journée bascule à 4 h du matin.",
        en: "Your farming schedule adjusts to your UID's server automatically. Just the first digit is enough to know when your day resets at 4 AM."
    },
    {
        fr: "Avant chaque ajout ou changement sur le site, l'interface est d'abord testée sur Figma. Le fichier est ÉNORME.",
        en: "Before every addition or change on the site, the interface is tested in Figma first. The file is HUGE."
    },
    {
        fr: "Bluvitae a rejoint le projet après que je lui ai présenté l'idée sur une diapositive atroce, rose fluo sur fond vert fluo.",
        en: "Bluvitae joined the project after I pitched it to her on an awful neon pink slide with a neon green background."
    },
    {
        fr: "Mettre en place les classements mondiaux m'a coûté une demi-journée entière, entre tremblements et sueurs froides.",
        en: "Setting up the global leaderboards took me half a day straight, complete with shaking hands and cold sweats."
    },
    {
        fr: "Entre nous, j'utilise le Bilan du compte quasiment tous les jours, mais je regarde très rarement les classements mondiaux.",
        en: "Between us, I use the Account Review almost every day, yet I barely ever check the global leaderboards."
    },
    {
        fr: "Une relique du tout premier code mappe encore 253 noms d'armes français à la main. Je suis sûr qu'on pourrait faire beaucoup plus simple, mais ça tient.",
        en: "A relic from the very first codebase still maps 253 French weapon names by hand. I'm sure there's a much simpler way, yet it still works."
    },
    {
        fr: "Tout le site tournait au départ en Vanilla JS pur avant la grosse refonte vers Astro en version 2.0.0. L'architecture et les performances ont enfin respiré.",
        en: "The entire site originally ran on plain Vanilla JS before the big migration to Astro in version 2.0.0. Both performance and architecture finally caught a break."
    },
    {
        fr: "Varka est un cauchemar à maintenir. Entre ses 4 archétypes d'équipe et ses passifs qui changent selon vos alliés, sa fiche fait 542 lignes à elle toute seule.",
        en: "Varka is a nightmare to maintain. Between his 4 team archetypes and passives that shift depending on his allies, his config file is 542 lines long on its own."
    },
    {
        fr: "Configurer et équilibrer un tout nouveau personnage prend environ une heure à la main, à chaque sortie.",
        en: "Mapping and tuning a brand new character by hand takes about an hour every single release."
    },
    {
        fr: "En mode Moderne, votre fiche personnage superpose 4 couches de fond, d'image floutée, de teinte et de cartes semi-transparentes pour obtenir ce rendu.",
        en: "In Modern mode, your character card stacks 4 layers of background, blurred art, color tint, and semi-transparent panels to achieve that look."
    },
    {
        fr: "Des décorations saisonnières viennent parfois habiller l'interface, comme à Noël ou pour l'anniversaire du site, juste pour rendre l'endroit plus accueillant.",
        en: "Seasonal decorations occasionally dress up the interface, like for Christmas or the site's anniversary, just to make the place feel warmer."
    },
    {
        fr: "Une bonne partie de ce site est codée tard le soir, après de longues journées de cours à l'université.",
        en: "A big chunk of this site is coded late at night, after long days of university classes."
    },
    {
        fr: "Il existe un badge VIP codé en dur pour seulement 7 personnes dans tout le jeu. Spoiler, vous n'en faites probablement pas partie.",
        en: "There is a VIP badge hardcoded for only 7 people in the entire game. Spoiler, you're probably not one of them."
    },
    {
        fr: "Entre le Donut de la Honte, Point de non-retour pour Bennett C6 et Voyageur Temporel pour les 12 derniers joueurs d'Aloy, certains badges ont été écrits avec le sourire.",
        en: "Between Donut of Shame, Point of No Return for C6 Bennett, and Time Traveler for the last 12 Aloy players, some badges were written with a grin."
    },
    {
        fr: "Le badge le plus rare du site s'appelle L'Élu de Célestia. Il demande que 100 % des rolls d'un personnage tombent sur des stats utiles. Bonne chance.",
        en: "The rarest badge on the site is Chosen of Celestia. It requires 100% of a character's rolls to land on useful stats. Good luck."
    },
    {
        fr: "J'ai passé un très mauvais moment à configurer des personnages presque inutiles comme Dori, Dahlia ou Mika. Oui, ils ont quand même eu droit à leur fiche.",
        en: "I had a rough time mapping nearly useless characters like Dori, Dahlia, or Mika. Yes, they still got their own config files."
    },
    {
        fr: "Malgré tout l'amour que je lui porte, je trouve que ma propre Furina a un build assez catastrophique. Cordonnier mal chaussé, tout ça.",
        en: "As much as I adore her, I think my own Furina has a pretty catastrophic build. The shoemaker's children always go barefoot."
    },
    {
        fr: "C'est le tout premier projet de cette ampleur que je développe. Autant dire que j'ai appris pas mal de choses dans la douleur.",
        en: "This is the very first project of this scale I have ever built. Safe to say I learned quite a few things the hard way."
    }
];

let sessionTipIndex = null;
let dashResetTimerInterval = null;
let dashStygianCountdownInterval = null;
let reactionGradientSeq = 0;

function getSavedEndgameView() {
    if (typeof localStorage === 'undefined') return 'timeline';
    const saved = localStorage.getItem(ENDGAME_VIEW_STORAGE_KEY);
    return saved === 'cards' ? 'cards' : 'timeline';
}

function saveEndgameView(view) {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(ENDGAME_VIEW_STORAGE_KEY, view === 'cards' ? 'cards' : 'timeline');
}

function formatMora(num) {
    if (!num) return '0';
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return Math.round(num / 1000) + 'k';
    return num.toLocaleString();
}

function formatShortDate(utcMs, lang = 'fr') {
    if (!utcMs) return '';
    try {
        return new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'fr-FR', {
            day: 'numeric',
            month: 'short'
        }).format(new Date(utcMs));
    } catch (_) {
        return '';
    }
}

/**
 * Formate une durée de compte à rebours pour les lecteurs d'écran via Intl.DurationFormat.
 */
function formatCountdownAriaLabel(parts, lang = 'fr') {
    const locale = lang === 'en' ? 'en-US' : 'fr-FR';
    const durationObj = {};
    if (parts.days > 0) durationObj.days = parts.days;
    if (parts.days > 0 || parts.hours > 0) durationObj.hours = parts.hours;
    durationObj.minutes = parts.minutes;
    durationObj.seconds = parts.seconds;

    if (typeof Intl !== 'undefined' && typeof Intl.DurationFormat === 'function') {
        try {
            return new Intl.DurationFormat(locale, { style: 'long' }).format(durationObj);
        } catch (_) { }
    }

    const dayUnit = lang === 'en' ? 'd' : 'j';
    const chunks = [];
    if (parts.days > 0) chunks.push(`${parts.days}${dayUnit}`);
    if (parts.days > 0 || parts.hours > 0) chunks.push(`${parts.hours}h`);
    chunks.push(`${parts.minutes}m`);
    chunks.push(`${parts.seconds}s`);
    return chunks.join(' ');
}

function formatStygianStartDate(startUtcMs, lang = 'fr') {
    if (!startUtcMs) return '';
    try {
        return new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'fr-FR', {
            weekday: 'short',
            day: 'numeric',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit'
        }).format(new Date(startUtcMs));
    } catch (_) {
        return '';
    }
}

function renderStygianUpcomingBanner(stygian, currentLang = 'fr', isStandalone = false) {
    const parts = getCountdownParts(stygian.startsInMs);
    const dayUnit = currentLang === 'en' ? 'd' : 'j';
    const ariaLabel = `${t('home.stygianStartsIn')} ${formatCountdownAriaLabel(parts, currentLang)}`;
    const pad2 = (n) => String(n).padStart(2, '0');

    return `
        <div class="stygian-upcoming-banner${isStandalone ? ' is-standalone' : ''}">
            <div class="stygian-upcoming-label">
                <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0; opacity:0.9;" aria-hidden="true">
                    <circle cx="12" cy="12" r="10"></circle>
                    <polyline points="12 6 12 12 16 14"></polyline>
                </svg>
                <span>${t('home.stygianStartsIn')}</span>
            </div>
            <time id="dash-stygian-countdown"
                  class="stygian-countdown-grid"
                  data-start-utc-ms="${stygian.startUtcMs || ''}"
                  data-lang="${currentLang}"
                  datetime="${parts.isoDuration}"
                  aria-label="${escapeHtml(ariaLabel)}">
                <span class="stygian-countdown-unit" data-unit="days" style="${parts.days > 0 ? '' : 'display:none;'}">
                    <span class="stygian-countdown-num">${parts.days}</span><span class="stygian-countdown-suffix">${dayUnit}</span>
                </span>
                <span class="stygian-countdown-unit" data-unit="hours">
                    <span class="stygian-countdown-num">${pad2(parts.hours)}</span><span class="stygian-countdown-suffix">h</span>
                </span>
                <span class="stygian-countdown-unit" data-unit="minutes">
                    <span class="stygian-countdown-num">${pad2(parts.minutes)}</span><span class="stygian-countdown-suffix">m</span>
                </span>
                <span class="stygian-countdown-unit" data-unit="seconds">
                    <span class="stygian-countdown-num">${pad2(parts.seconds)}</span><span class="stygian-countdown-suffix">s</span>
                </span>
            </time>
        </div>
    `;
}

function renderDailyResetBadge(resetInfo, serverKey, dayIdx) {
    const serverInfo = SERVERS[serverKey] || SERVERS.EU;
    const isResetSoon = resetInfo.totalMs > 0 && resetInfo.totalMs < (3 * 3600 * 1000);
    const color = isResetSoon ? 'var(--status-warning)' : 'var(--text-muted)';

    return `
        <span id="dash-reset-timer"
              class="dash-reset-pill"
              data-server="${serverInfo.id}"
              data-game-day="${dayIdx}"
              title="${escapeHtml(t('home.dailyResetTooltip', serverInfo.name))}"
              style="color:${color};">
            <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0; opacity:0.85;" aria-hidden="true">
                <circle cx="12" cy="12" r="10"></circle>
                <polyline points="12 6 12 12 16 14"></polyline>
            </svg>
            <span class="dash-reset-timer-text">${t('home.dailyResetIn', resetInfo.hours, resetInfo.minutes)}</span>
        </span>
    `;
}

const ELEMENT_META = {
    pyro:    { icon: 'icon_pyro.webp',    color: '#FF9955', labelFr: 'Pyro',    labelEn: 'Pyro' },
    hydro:   { icon: 'icon_hydro.webp',   color: '#4CC2F1', labelFr: 'Hydro',   labelEn: 'Hydro' },
    cryo:    { icon: 'icon_cryo.webp',    color: '#99F0FF', labelFr: 'Cryo',    labelEn: 'Cryo' },
    electro: { icon: 'icon_electro.webp', color: '#B380FF', labelFr: 'Électro', labelEn: 'Electro' },
    anemo:   { icon: 'icon_anemo.webp',   color: '#74F2CE', labelFr: 'Anémo',   labelEn: 'Anemo' },
    geo:     { icon: 'icon_geo.webp',     color: '#F5C75B', labelFr: 'Géo',     labelEn: 'Geo' },
    dendro:  { icon: 'icon_dendro.webp',  color: '#A5E04F', labelFr: 'Dendro',  labelEn: 'Dendro' }
};

function elementIconHtml(elemKey, size = 18) {
    const clean = String(elemKey || '').toLowerCase().trim();
    const meta = ELEMENT_META[clean] || ELEMENT_META.pyro;
    return `<img src="${ICON_PATH}${meta.icon}" alt="${clean}" style="width:${size}px; height:${size}px; object-fit:contain; flex-shrink:0;">`;
}

/**
 * Génère une icône combinée diagonale représentant une réaction entre deux éléments
 * (ex: {pyro+anemo} -> Pyro en haut-gauche / slash dégradé / Anémo en bas-droite).
 */
export function elementReactionIconHtml(el1Key, el2Key, size = 16, lang = 'fr') {
    const k1 = String(el1Key || '').toLowerCase().trim();
    const k2 = String(el2Key || '').toLowerCase().trim();
    const m1 = ELEMENT_META[k1];
    const m2 = ELEMENT_META[k2];
    if (!m1 || !m2) {
        return elementIconHtml(k1 || k2, Math.max(13, size - 3));
    }

    const width = Math.round(size * 1.38);
    const iconSize = Math.round(size * 0.8);
    const gradId = `stygian-react-grad-${++reactionGradientSeq}`;
    const label1 = lang === 'en' ? m1.labelEn : m1.labelFr;
    const label2 = lang === 'en' ? m2.labelEn : m2.labelFr;
    const ariaLabel = `${label1} + ${label2}`;

    return `
        <span class="stygian-reaction-icon" style="width:${width}px; height:${size}px;" role="img" aria-label="${escapeHtml(ariaLabel)}" title="${escapeHtml(ariaLabel)}">
            <span class="stygian-reaction-half is-first">
                <img src="${ICON_PATH}${m1.icon}" alt="" style="width:${iconSize}px; height:${iconSize}px;">
            </span>
            <span class="stygian-reaction-half is-second">
                <img src="${ICON_PATH}${m2.icon}" alt="" style="width:${iconSize}px; height:${iconSize}px;">
            </span>
            <svg class="stygian-reaction-slash" viewBox="0 0 22 16" aria-hidden="true">
                <defs>
                    <linearGradient id="${gradId}" x1="0%" y1="100%" x2="100%" y2="0%">
                        <stop offset="0%" stop-color="${m1.color}" />
                        <stop offset="100%" stop-color="${m2.color}" />
                    </linearGradient>
                </defs>
                <polygon points="15.3,0.5 11.8,8.3 7.1,15.5 10.6,7.7" fill="url(#${gradId})" />
            </svg>
        </span>
    `.trim();
}

/**
 * Rendu modulaire d'une pastille (pill) de conseil pour un boss du Carnage.
 * Supporte : 👍 / 👎, texte, éléments simples {hydro}, ou réactions splittées {pyro+anemo} / {pyro/anemo}.
 */
export function renderBossTipPill(tip, lang = 'fr') {
    const isGood = tip.type !== 'bad';
    const iconSrc = isGood ? '/assets/endgame/stygian_good.png' : '/assets/endgame/stygian_bad.png';
    const textRaw = (lang === 'en' ? (tip.en || tip.text) : (tip.fr || tip.text || tip.en)) || '';

    const formatElemName = (el) => {
        const meta = ELEMENT_META[String(el || '').toLowerCase().trim()];
        if (!meta) return el;
        return lang === 'en' ? meta.labelEn : meta.labelFr;
    };

    const renderedText = textRaw.replace(/\{(\w+)(?:\s*[+/]\s*(\w+))?\}/g, (match, el1, el2) => {
        if (el2) {
            return elementReactionIconHtml(el1, el2, 16, lang);
        }
        return elementIconHtml(el1.toLowerCase(), 14);
    });

    const tooltipText = escapeHtml(textRaw.replace(/\{(\w+)(?:\s*[+/]\s*(\w+))?\}/g, (match, el1, el2) => {
        if (el2) {
            return `${formatElemName(el1)} + ${formatElemName(el2)}`;
        }
        return formatElemName(el1);
    }));

    return `
        <span class="stygian-tip-pill ${isGood ? 'good' : 'bad'}" title="${tooltipText}">
            <img src="${iconSrc}" alt="" style="width:14px; height:14px; object-fit:contain; flex-shrink:0;">
            ${renderedText ? `<span style="display:inline-flex; align-items:center; gap:4px; overflow:hidden; text-overflow:ellipsis;">${renderedText}</span>` : ''}
        </span>
    `;
}

function renderBossTips(boss, lang) {
    if (boss.tips && boss.tips.length > 0) {
        return boss.tips.map(tip => renderBossTipPill(tip, lang)).join('');
    }
    if (boss.elements && boss.elements.length > 0) {
        return `
            <div style="display:flex; gap:4px; align-items:center;">
                ${boss.elements.map(el => elementIconHtml(el, 15)).join('')}
            </div>
        `;
    }
    return '';
}

function renderRemainingTimeBadge(daysLeft, hoursLeft, isEndingSoon) {
    if (isEndingSoon) {
        return `
            <span class="dash-time-badge is-urgent">
                <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;" aria-hidden="true">
                    <circle cx="12" cy="12" r="10"></circle>
                    <polyline points="12 6 12 12 16 14"></polyline>
                </svg>
                ${t('home.remainingTime', daysLeft, hoursLeft)}
            </span>
        `;
    }
    return `
        <span class="dash-time-badge">
            ${t('home.remainingTime', daysLeft, hoursLeft)}
        </span>
    `;
}

/**
 * Tuile matériau carrée inspirée Genshin Track, en langage Guoba (--shadow-subtle + filet bas de rareté).
 */
function renderDashMaterialTile(iconName, count, label = '', rarityColor = 'var(--rarity-4)') {
    if (count !== '' && count !== null && count !== undefined && count <= 0) return '';
    const imgHtml = getItemIconHtml(iconName, label, 'width:26px; height:26px; object-fit:contain; flex-shrink:0;');
    if (!imgHtml) return '';

    return `
        <div class="dash-mat-tile" style="--mat-rarity:${rarityColor};" title="${escapeHtml(label)}">
            ${imgHtml}
            ${count !== '' && count !== null && count !== undefined ? `<span class="dash-mat-qty">${escapeHtml(String(count))}</span>` : ''}
        </div>
    `;
}

/**
 * Résout le personnage phare (Focus prioritaire, sinon meilleur score) pour habiller le Hero.
 */
function resolveHeroVisual(characters, focusCharNom, activeProfile) {
    let heroChar = null;
    if (characters && characters.length > 0) {
        if (focusCharNom) {
            heroChar = characters.find(c => c.nom === focusCharNom) || null;
        }
        if (!heroChar) {
            heroChar = [...characters].sort((a, b) => (parseFloat(b.evaluation?.score) || 0) - (parseFloat(a.evaluation?.score) || 0))[0] || null;
        }
    }

    let splashUrl = '';
    let hexColor = '';

    if (heroChar) {
        const cfg = heroChar.activeBuild
            ? { ...(heroChar.charConfig || {}), ...heroChar.activeBuild }
            : (heroChar.charConfig || {});
        const skinOverride = (cfg.skins && heroChar.costumeId && cfg.skins[heroChar.costumeId])
            ? cfg.skins[heroChar.costumeId]
            : null;
        const elemKey = (cfg.element || heroChar.element || '').toLowerCase();
        hexColor = skinOverride?.color || cfg.color || ELEMENT_COLORS[elemKey] || '';
        splashUrl = heroChar.splashArt
            || (heroChar.image ? heroChar.image.replace(/_Side/g, '').replace('/UI_AvatarIcon_', '/UI_Gacha_AvatarImg_') : '');
    } else if (activeProfile?.banner) {
        splashUrl = activeProfile.banner;
    }

    return { heroChar, splashUrl, hexColor };
}

/**
 * Résout le meilleur donjon d'artéfacts (via DomainPlanner ou fallback dernier donjon).
 */
function resolveTopArtifactDomain(characters, focusCharNom, currentLang) {
    if (characters && characters.length > 0) {
        const rankings = calculateDomainRankings(characters, focusCharNom, 'priorities');
        if (rankings && rankings.length > 0) {
            return { domain: rankings[0], isFallback: false };
        }
    }
    if (ARTIFACT_DOMAINS && ARTIFACT_DOMAINS.length > 0) {
        const lastDom = ARTIFACT_DOMAINS[ARTIFACT_DOMAINS.length - 1];
        const set1Key = lastDom.sets[0];
        const set2Key = lastDom.sets[1];
        return {
            isFallback: true,
            domain: {
                domain: lastDom,
                domainName: lastDom.name[currentLang] || lastDom.name['fr'] || lastDom.name['en'] || lastDom.id,
                regionName: lastDom.region[currentLang] || lastDom.region['fr'] || lastDom.region['en'] || '',
                set1: { key: set1Key, name: getLocalizedSetName(set1Key, characters), icon: getSetIcon(set1Key, characters), chars: [] },
                set2: { key: set2Key, name: getLocalizedSetName(set2Key, characters), icon: getSetIcon(set2Key, characters), chars: [] },
                bothSetsUseful: false,
                efficiencyKey: 'veryHigh'
            }
        };
    }
    return { domain: null, isFallback: true };
}

/**
 * Calcule les métriques clés du compte et les 2 nudges d'action pour le Hero.
 */
function buildAccountInsights(activeProfile, characters, focusCharNom, schedule, topDomainInfo, cycles, currentLang) {
    const hasChars = Array.isArray(characters) && characters.length > 0;
    let maturity = null;
    let quickWinsCount = 0;
    let firstQuickWin = null;
    let badgesUnlocked = null;
    const totalBadges = badgesConfig.length;

    if (hasChars) {
        maturity = calculateAccountMaturity(characters);
        const barometer = getAccountBarometerDetails(characters, focusCharNom);
        const allWins = [
            ...barometer.weapons.map(item => ({ kind: 'weapon', item })),
            ...barometer.levels.map(item => ({ kind: 'level', item })),
            ...barometer.talents.map(item => ({ kind: 'talent', item })),
            ...barometer.mainstats.map(item => ({ kind: 'mainstat', item })),
            ...barometer.sets.map(item => ({ kind: 'set', item }))
        ];
        quickWinsCount = allWins.length;
        // Prioriser le personnage Focus si présent dans les quick wins
        firstQuickWin = allWins.find(w => w.item.isFocus) || allWins[0] || null;

        try {
            const badgeStats = computeGlobalBadgeStats(activeProfile || {}, characters, String(activeProfile?.uid || ''), {
                avgScore: parseFloat(maturity.avgScore) || 0,
                validChars: characters.length
            });
            badgesUnlocked = badgesConfig.filter(b => b.condition(badgeStats)).length;
        } catch (_) {
            badgesUnlocked = null;
        }
    }

    const todayData = schedule?.scheduleByDay?.[schedule.todayIndex] || { characters: [], weapons: [] };
    const todayNeedsCount = (todayData.characters?.length || 0) + (todayData.weapons?.length || 0);

    // Construction des 2 nudges contextuels (max 2)
    const nudges = [];

    // Nudge 1 : Besoin prioritaire du jour (aptitude ou arme) sinon 1er Quick Win
    if (todayData.characters?.length > 0) {
        const sortedChars = [...todayData.characters].sort((a, b) => ((b.charNom === focusCharNom) ? 1 : 0) - ((a.charNom === focusCharNom) ? 1 : 0));
        const c = sortedChars[0];
        const firstGap = c.talentGaps?.[0];
        const rot = c.bookRotation;
        nudges.push({
            accent: 'var(--status-warning)',
            avatar: c.charAvatar,
            isRound: false,
            title: firstGap
                ? `${c.charNom} : ${firstGap.talentLabel} ${t('ui.char.level', firstGap.currentLvl)} ➔ ${t('ui.char.level', firstGap.targetLvl)}`
                : `${c.charNom} — ${getLocalizedItemName(rot?.name)}`,
            subtitle: `${getLocalizedItemName(rot?.name)} • ${getLocalizedItemName(rot?.domainName)}`,
            tag: t('home.nudgeTodayTag'),
            tagBg: 'var(--status-warning-bg)',
            tagColor: 'var(--status-warning)',
            family: 'action-plan'
        });
    } else if (todayData.weapons?.length > 0) {
        const sortedW = [...todayData.weapons].sort((a, b) => ((b.charNom === focusCharNom) ? 1 : 0) - ((a.charNom === focusCharNom) ? 1 : 0));
        const w = sortedW[0];
        nudges.push({
            accent: 'var(--status-warning)',
            avatar: w.weaponIcon,
            isRound: false,
            title: `${w.weaponName} : ${t('ui.char.level', w.currentLvl)} ➔ ${t('ui.char.level', w.targetLvl)}`,
            subtitle: `${w.charNom ? `${w.charNom} • ` : ''}${getLocalizedItemName(w.weaponRotation?.name)}`,
            tag: t('home.nudgeTodayTag'),
            tagBg: 'var(--status-warning-bg)',
            tagColor: 'var(--status-warning)',
            family: 'action-plan'
        });
    } else if (firstQuickWin) {
        const it = firstQuickWin.item;
        nudges.push({
            accent: 'var(--status-info)',
            avatar: it.charAvatar || it.weaponIcon || it.pieceIcon || it.setIcon || '',
            isRound: false,
            title: it.title || it.charName,
            subtitle: `${it.current || ''} ➔ ${it.target || ''}`,
            tag: t('home.nudgeQuickWinTag'),
            tagBg: 'var(--status-info-bg)',
            tagColor: 'var(--status-info)',
            family: 'action-plan'
        });
    }

    // Nudge 2 : Bonus Carnage Chtonien actif OU Donjon d'artéfacts #1
    if (cycles?.stygian?.isBonusActive && topDomainInfo?.domain) {
        const dom = topDomainInfo.domain;
        nudges.push({
            accent: '#c084fc',
            avatar: '/assets/endgame/disturbance_outbreak.png',
            isContain: true,
            title: `${t('home.stygianOnslaught')} : ${dom.domainName}`,
            subtitle: `${t('home.stygianBonusBadge')} (${t('home.remainingTime', cycles.stygian.bonusDaysLeft, cycles.stygian.bonusHoursLeft)})`,
            tag: dom.bothSetsUseful ? t('home.dualValue') : t('home.stygianBonusActive'),
            tagBg: 'rgba(139, 45, 139, 0.35)',
            tagColor: '#e9d5ff',
            family: 'artifacts'
        });
    } else if (topDomainInfo?.domain && !topDomainInfo.isFallback) {
        const dom = topDomainInfo.domain;
        nudges.push({
            accent: 'var(--status-success)',
            avatar: dom.set1?.icon || '/assets/simulator/icons/icon_artifacts.svg',
            isContain: true,
            title: `${t('home.recommendedArtifactDomain')} : ${dom.domainName}`,
            subtitle: `${dom.regionName ? `${dom.regionName} • ` : ''}${t('home.freeDayArtifactDesc')}`,
            tag: dom.bothSetsUseful ? t('home.dualValue') : t('home.nudgeDomainTag'),
            tagBg: 'var(--status-success-bg)',
            tagColor: 'var(--status-success)',
            family: 'artifacts'
        });
    }

    return {
        hasChars,
        maturity,
        quickWinsCount,
        badgesUnlocked,
        totalBadges,
        todayNeedsCount,
        nudges
    };
}

/**
 * Carte d'aptitudes aérée pour la grille 7 jours (langage Guoba : --bg-panel + border-left + tuiles --shadow-subtle).
 */
function renderFarmingCharacterCard(charData, targetUid) {
    const rot = charData.bookRotation;
    const items = rot?.items || {};
    const cost = charData.totalCost || {};
    const hasLocked = charData.hasLockedTalents;
    const accent = charData.isFocus ? 'var(--accent-gold)' : 'var(--status-info)';

    const talentChipsHtml = (charData.talentGaps || []).map(gap => {
        const isLocked = gap.isLocked;
        const titleAttr = isLocked
            ? `${gap.talentLabel} : ${t('ui.char.level', gap.currentLvl)} ➔ ${t('ui.char.level', gap.targetLvl)} (${t('roadmap.farming.ascensionRequiredShort', gap.requiredAsc)})`
            : `${gap.talentLabel} : ${t('ui.char.level', gap.currentLvl)} ➔ ${t('ui.char.level', gap.targetLvl)}`;

        return `
            <span class="dash-goal-chip${isLocked ? ' is-locked' : ''}" title="${escapeHtml(titleAttr)}">
                ${gap.talentIcon ? `<img src="${gap.talentIcon}" alt="" style="width:16px; height:16px; object-fit:contain; border-radius:3px;">` : ''}
                <span class="dash-goal-cur">${gap.currentLvl}</span>
                <span class="dash-goal-arrow">➔</span>
                <span class="dash-goal-target">${gap.targetLvl}</span>
            </span>
        `;
    }).join('');

    const matsHtml = [
        renderDashMaterialTile(items.teachings?.icon, cost.teachings, getLocalizedItemName(items.teachings?.name), 'var(--rarity-2)'),
        renderDashMaterialTile(items.guide?.icon, cost.guides, getLocalizedItemName(items.guide?.name), 'var(--rarity-3)'),
        renderDashMaterialTile(items.philosophy?.icon, cost.philosophies, getLocalizedItemName(items.philosophy?.name), 'var(--rarity-4)'),
        renderDashMaterialTile(charData.weeklyBoss?.icon, cost.weeklyBoss, getLocalizedItemName(charData.weeklyBoss?.name), 'var(--rarity-5)'),
        cost.crown > 0 ? renderDashMaterialTile('UI_ItemIcon_104319', cost.crown, t('roadmap.farming.crownOfInsight'), 'var(--rarity-5)') : '',
        cost.mora > 0 ? renderDashMaterialTile('UI_ItemIcon_202', formatMora(cost.mora), t('roadmap.farming.mora'), 'var(--status-info)') : '',
        hasLocked && charData.worldBoss?.icon && charData.ascensionCost?.boss > 0
            ? renderDashMaterialTile(charData.worldBoss.icon, charData.ascensionCost.boss, getLocalizedItemName(charData.worldBoss.name), 'var(--status-info)') : '',
        hasLocked && charData.specialty?.icon && charData.ascensionCost?.specialty > 0
            ? renderDashMaterialTile(charData.specialty.icon, charData.ascensionCost.specialty, getLocalizedItemName(charData.specialty.name), 'var(--rarity-3)') : ''
    ].filter(Boolean).join('');

    return `
        <article class="dash-farming-card" style="border-left-color:${accent};" onclick="openRoadmapFromHome('${escapeHtml(targetUid || '')}', 'action-plan')" title="${escapeHtml(t('home.openRoadmap'))}">
            <div class="dash-farming-card-head">
                <div class="dash-farming-card-id">
                    <img src="${charData.charAvatar}" alt="${escapeHtml(charData.charNom)}" class="dash-farming-avatar">
                    <div class="dash-farming-card-titles">
                        <div class="dash-farming-name-row">
                            <span class="dash-farming-name">${escapeHtml(charData.charNom)}</span>
                            ${charData.isFocus ? `<span class="dash-badge dash-badge-focus">${t('home.heroFocus')}</span>` : ''}
                            ${hasLocked ? `<span class="dash-badge dash-badge-info" title="${escapeHtml(`${t('roadmap.farming.preFarmingTooltip')} : ${charData.maxRequiredAscLabel || '80/90'}`)}">${t('roadmap.farming.preFarmingBadge')}</span>` : ''}
                        </div>
                        <div class="dash-farming-sub">
                            ${getLocalizedItemName(rot?.name)} • ${getLocalizedItemName(rot?.domainName)}
                        </div>
                    </div>
                </div>
                <span class="dash-resin-badge">${t('roadmap.farming.resinCount', cost.estimatedResin || 0)}</span>
            </div>

            <div class="dash-farming-goals">${talentChipsHtml}</div>
            <div class="dash-farming-mats">${matsHtml}</div>
        </article>
    `;
}

/**
 * Carte d'arme aérée pour la grille 7 jours.
 */
function renderFarmingWeaponCard(weaponData, targetUid) {
    const rot = weaponData.weaponRotation;
    const items = rot?.items || {};
    const cost = weaponData.totalCost || {};
    const accent = weaponData.isFocus ? 'var(--accent-gold)' : 'var(--roadmap-accent)';

    const matsHtml = [
        renderDashMaterialTile(items.green?.icon, cost.green, getLocalizedItemName(items.green?.name), 'var(--rarity-2)'),
        renderDashMaterialTile(items.blue?.icon, cost.blue, getLocalizedItemName(items.blue?.name), 'var(--rarity-3)'),
        renderDashMaterialTile(items.purple?.icon, cost.purple, getLocalizedItemName(items.purple?.name), 'var(--rarity-4)'),
        renderDashMaterialTile(items.gold?.icon, cost.gold, getLocalizedItemName(items.gold?.name), 'var(--rarity-5)'),
        cost.mora > 0 ? renderDashMaterialTile('UI_ItemIcon_202', formatMora(cost.mora), t('roadmap.farming.mora'), 'var(--status-info)') : ''
    ].filter(Boolean).join('');

    return `
        <article class="dash-farming-card" style="border-left-color:${accent};" onclick="openRoadmapFromHome('${escapeHtml(targetUid || '')}', 'action-plan')" title="${escapeHtml(t('home.openRoadmap'))}">
            <div class="dash-farming-card-head">
                <div class="dash-farming-card-id">
                    <img src="${weaponData.weaponIcon}" alt="${escapeHtml(weaponData.weaponName)}" class="dash-farming-avatar is-contain">
                    <div class="dash-farming-card-titles">
                        <div class="dash-farming-name-row">
                            <span class="dash-farming-name">${escapeHtml(weaponData.weaponName)}</span>
                            <span class="dash-badge dash-badge-rarity">${weaponData.rarity}★</span>
                            ${weaponData.isFocus ? `<span class="dash-badge dash-badge-focus">${t('home.heroFocus')}</span>` : ''}
                        </div>
                        <div class="dash-farming-sub">
                            ${weaponData.charNom ? `${escapeHtml(weaponData.charNom)} • ` : ''}${getLocalizedItemName(rot?.name)} • ${getLocalizedItemName(rot?.domainName)}
                        </div>
                    </div>
                </div>
                <span class="dash-resin-badge">${t('roadmap.farming.resinCount', cost.estimatedResin || 0)}</span>
            </div>

            <div class="dash-farming-goals">
                <span class="dash-goal-chip">
                    <span class="dash-goal-cur">${t('ui.char.level', weaponData.currentLvl)} (${weaponData.currentAsc}★)</span>
                    <span class="dash-goal-arrow">➔</span>
                    <span class="dash-goal-target">${t('ui.char.level', weaponData.targetLvl)} (${weaponData.targetAsc}★)</span>
                </span>
            </div>
            <div class="dash-farming-mats">${matsHtml}</div>
        </article>
    `;
}

/**
 * Carte d'élévation de personnage (Boss du monde & Spécialités) pour journée libre.
 */
function renderFarmingAscensionCard(charData, targetUid) {
    const ascCost = charData.recommendedAscensionCost
        || charData.fullAscensionCost
        || charData.ascensionCost
        || (typeof calculateCharacterAscensionCost === 'function' ? calculateCharacterAscensionCost(charData.currentAsc || 0, charData.targetAsc || 6) : null);
    const bossCount = ascCost?.boss || 0;
    const specCount = ascCost?.specialty || 0;
    const moraCount = ascCost?.mora || 0;

    const matsHtml = [
        charData.worldBoss?.icon ? renderDashMaterialTile(charData.worldBoss.icon, bossCount > 0 ? bossCount : '', getLocalizedItemName(charData.worldBoss.name), 'var(--rarity-5)') : '',
        charData.specialty?.icon ? renderDashMaterialTile(charData.specialty.icon, specCount > 0 ? specCount : '', getLocalizedItemName(charData.specialty.name), 'var(--rarity-3)') : '',
        moraCount > 0 ? renderDashMaterialTile('UI_ItemIcon_202', formatMora(moraCount), t('roadmap.farming.mora'), 'var(--status-info)') : ''
    ].filter(Boolean).join('');

    return `
        <article class="dash-farming-card" style="border-left-color:var(--status-info);" onclick="openRoadmapFromHome('${escapeHtml(targetUid || '')}', 'action-plan')" title="${escapeHtml(t('home.openRoadmap'))}">
            <div class="dash-farming-card-head">
                <div class="dash-farming-card-id">
                    <img src="${charData.charAvatar}" alt="${escapeHtml(charData.charNom)}" class="dash-farming-avatar">
                    <div class="dash-farming-card-titles">
                        <div class="dash-farming-name-row">
                            <span class="dash-farming-name">${escapeHtml(charData.charNom)}</span>
                            <span class="dash-badge dash-badge-info">${t('roadmap.farming.ascensionMaterialsBadge')}</span>
                        </div>
                        <div class="dash-farming-sub">
                            ${getLocalizedItemName(charData.worldBoss?.name) || t('home.worldBossAndSpecialty')}
                        </div>
                    </div>
                </div>
            </div>

            <div class="dash-farming-goals">
                <span class="dash-goal-chip is-locked">
                    <span class="dash-goal-cur">${t('ui.char.level', charData.currentLvl || 1)} (${t('roadmap.farming.ascShort', charData.currentAsc || 0)})</span>
                    <span class="dash-goal-arrow">➔</span>
                    <span class="dash-goal-target">${t('ui.char.level', charData.targetLvlLabel || '80/90')} (${t('roadmap.farming.ascShort', charData.targetAsc || 6)})</span>
                </span>
            </div>
            <div class="dash-farming-mats">${matsHtml}</div>
        </article>
    `;
}

/**
 * Carte recommandation d'artéfacts (Bonus Carnage actif OU Journée libre).
 */
function renderFarmingArtifactCard(topDomain, { isStygianBonus = false, cycles = null, isSpanFull = false, targetUid = null }) {
    if (!topDomain) return '';
    const splitIconHtml = renderDomainSplitIcon(topDomain.set1?.icon, topDomain.set2?.icon, topDomain.set1?.name, topDomain.set2?.name, 38);

    const beneficiaries = [];
    const seen = new Set();
    [...(topDomain.set1?.chars || []), ...(topDomain.set2?.chars || [])].forEach(c => {
        const id = c.perso?.id || c.perso?.nom;
        if (id && !seen.has(id)) {
            seen.add(id);
            beneficiaries.push(c);
        }
    });

    const accent = isStygianBonus ? '#c084fc' : 'var(--status-success)';
    const cardExtraClass = `${isStygianBonus ? ' is-stygian' : ''}${isSpanFull ? ' is-full' : ''}`;

    return `
        <article class="dash-farming-card dash-farming-artifact-card${cardExtraClass}" style="border-left-color:${accent};" onclick="openRoadmapFromHome('${escapeHtml(targetUid || '')}', 'artifacts')" title="${escapeHtml(t('home.openRoadmap'))}">
            <div class="dash-farming-card-head">
                <div class="dash-farming-card-id">
                    <div class="dash-artifact-split-wrap">
                        ${splitIconHtml || `<img src="/assets/simulator/icons/icon_artifacts.svg" style="width:36px; height:36px; object-fit:contain;" alt="">`}
                    </div>
                    <div class="dash-farming-card-titles">
                        <div class="dash-farming-name-row">
                            <span class="dash-farming-name">${escapeHtml(topDomain.domainName)}</span>
                            ${topDomain.bothSetsUseful ? `<span class="dash-badge dash-badge-success">${t('home.dualValue')}</span>` : ''}
                            ${isStygianBonus ? `<span class="dash-badge dash-badge-stygian">${t('home.stygianBonusBadge')}</span>` : ''}
                        </div>
                        <div class="dash-farming-sub">
                            ${isStygianBonus
                                ? `${t('home.stygianOnslaught')} • ${t('home.remainingTime', cycles.stygian.bonusDaysLeft, cycles.stygian.bonusHoursLeft)}`
                                : `${topDomain.regionName ? `${escapeHtml(topDomain.regionName)} • ` : ''}${t('home.freeDayArtifactDesc')}`}
                        </div>
                    </div>
                </div>
                ${isStygianBonus ? `<img src="/assets/endgame/disturbance_outbreak.png" alt="" class="dash-stygian-mark">` : ''}
            </div>

            <div class="dash-artifact-sets-row">
                ${topDomain.set1?.name ? `
                    <span class="dash-set-chip">
                        ${topDomain.set1.icon ? `<img src="${topDomain.set1.icon}" alt="" style="width:20px; height:20px; object-fit:contain;">` : ''}
                        <span>${escapeHtml(topDomain.set1.name)}</span>
                    </span>
                ` : ''}
                ${topDomain.set2?.name ? `
                    <span class="dash-set-chip">
                        ${topDomain.set2.icon ? `<img src="${topDomain.set2.icon}" alt="" style="width:20px; height:20px; object-fit:contain;">` : ''}
                        <span>${escapeHtml(topDomain.set2.name)}</span>
                    </span>
                ` : ''}
            </div>

            <div class="dash-artifact-beneficiaries">
                ${beneficiaries.length > 0 ? `
                    <span class="dash-benef-label">${t('home.forChars')}</span>
                    ${beneficiaries.slice(0, 8).map(c => `
                        <span class="dash-benef-pill" title="${escapeHtml(c.perso?.nom || '')}">
                            ${c.perso?.image ? `<img src="${c.perso.image}" alt="">` : ''}
                            <span>${escapeHtml(c.perso?.nom || '')}</span>
                        </span>
                    `).join('')}
                ` : `<span class="dash-benef-label">${t('home.latestDomainAvailable')}</span>`}
            </div>
        </article>
    `;
}

/**
 * Fallback Visiteur / sans persos : affiche les donjons ouverts ce jour-là.
 */
function renderGenericDomainsForDay(dayIdx, currentLang) {
    const cards = [];
    FARMING_DOMAINS.forEach(dom => {
        const matchingRot = (dom.rotations || []).find(r => dayIdx === 0 || (r.days && r.days.includes(dayIdx)));
        if (!matchingRot) return;
        const rotItems = matchingRot.items || {};
        const isTalent = dom.category === 'talent';
        const domName = getLocalizedItemName(dom.name, currentLang, dom.id);
        const regName = getLocalizedItemName(dom.region, currentLang, '');
        const bookName = (dayIdx === 0)
            ? (isTalent ? t('roadmap.farming.allBooksAvailable') : t('roadmap.farming.allMaterialsAvailable'))
            : getLocalizedItemName(matchingRot.name, currentLang, '');

        const matsHtml = isTalent
            ? [
                renderDashMaterialTile(rotItems.teachings?.icon, '', getLocalizedItemName(rotItems.teachings?.name), 'var(--rarity-2)'),
                renderDashMaterialTile(rotItems.guide?.icon, '', getLocalizedItemName(rotItems.guide?.name), 'var(--rarity-3)'),
                renderDashMaterialTile(rotItems.philosophy?.icon, '', getLocalizedItemName(rotItems.philosophy?.name), 'var(--rarity-4)')
            ].join('')
            : [
                renderDashMaterialTile(rotItems.green?.icon, '', getLocalizedItemName(rotItems.green?.name), 'var(--rarity-2)'),
                renderDashMaterialTile(rotItems.blue?.icon, '', getLocalizedItemName(rotItems.blue?.name), 'var(--rarity-3)'),
                renderDashMaterialTile(rotItems.purple?.icon, '', getLocalizedItemName(rotItems.purple?.name), 'var(--rarity-4)'),
                renderDashMaterialTile(rotItems.gold?.icon, '', getLocalizedItemName(rotItems.gold?.name), 'var(--rarity-5)')
            ].join('');

        cards.push(`
            <article class="dash-farming-card dash-farming-generic-card" style="border-left-color:${isTalent ? 'var(--status-info)' : 'var(--roadmap-accent)'};">
                <div class="dash-farming-card-head">
                    <div class="dash-farming-card-titles">
                        <span class="dash-farming-name">${escapeHtml(bookName)}</span>
                        <span class="dash-farming-sub">${escapeHtml(domName)} • ${escapeHtml(regName)}</span>
                    </div>
                    <span class="dash-badge dash-badge-neutral">${isTalent ? t('roadmap.farming.catTalents') : t('roadmap.farming.catWeapons')}</span>
                </div>
                <div class="dash-farming-mats">${matsHtml}</div>
            </article>
        `);
    });
    return cards.join('');
}

/**
 * Construit le contenu d'une journée (dayIdx 0..6) pour la section Programme de farm.
 */
function renderDayFarmingPanel(dayIdx, schedule, characters, focusCharNom, topDomainInfo, cycles, targetUid, currentLang) {
    const isToday = dayIdx === schedule.todayIndex;
    const hasChars = Array.isArray(characters) && characters.length > 0;

    if (!hasChars) {
        return `<div class="dash-farming-grid">${renderGenericDomainsForDay(dayIdx, currentLang)}</div>`;
    }

    const dayData = schedule.scheduleByDay?.[dayIdx] || { characters: [], weapons: [] };
    const cards = [];

    // 1. Bonus Carnage Chtonien mis en vedette uniquement sur Aujourd'hui
    if (isToday && cycles?.stygian?.isBonusActive && topDomainInfo?.domain) {
        cards.push(renderFarmingArtifactCard(topDomainInfo.domain, {
            isStygianBonus: true,
            cycles,
            isSpanFull: false,
            targetUid
        }));
    }

    // 2. Aptitudes de personnages
    const charList = (dayData.characters || []).map(c => ({
        ...c,
        isFocus: focusCharNom ? (c.charNom === focusCharNom) : false
    })).sort((a, b) => (b.isFocus ? 1 : 0) - (a.isFocus ? 1 : 0));

    charList.forEach(c => cards.push(renderFarmingCharacterCard(c, targetUid)));

    // 3. Matériaux d'armes
    const weaponList = (dayData.weapons || []).map(w => ({
        ...w,
        isFocus: focusCharNom ? (w.charNom === focusCharNom) : false
    })).sort((a, b) => (b.isFocus ? 1 : 0) - (a.isFocus ? 1 : 0));

    weaponList.forEach(w => cards.push(renderFarmingWeaponCard(w, targetUid)));

    // 4. Journée libre (aucun livre / arme ce jour-là)
    if (charList.length === 0 && weaponList.length === 0) {
        const ascChars = (schedule.charactersNeedingAscension || []).map(c => ({
            ...c,
            isFocus: focusCharNom ? (c.charNom === focusCharNom) : false
        })).sort((a, b) => (b.isFocus ? 1 : 0) - (a.isFocus ? 1 : 0));

        // Ajouter la recommandation d'artéfacts si pas déjà ajoutée par le bonus Carnage
        if (!(isToday && cycles?.stygian?.isBonusActive) && topDomainInfo?.domain) {
            cards.push(renderFarmingArtifactCard(topDomainInfo.domain, {
                isStygianBonus: false,
                cycles,
                isSpanFull: ascChars.length === 0,
                targetUid
            }));
        }

        ascChars.slice(0, 4).forEach(c => cards.push(renderFarmingAscensionCard(c, targetUid)));
    }

    if (cards.length === 0) {
        return `
            <div class="dash-empty-day-card">
                <p>${t('home.freeDayNoNeeds')}</p>
            </div>
        `;
    }

    return `<div class="dash-farming-grid">${cards.join('')}</div>`;
}

/**
 * Calcule une plage en % sur une fenêtre temporelle [winStart, winEnd].
 */
function computeTimelineBar(startMs, endMs, winStart, winEnd) {
    if (!startMs || !endMs || endMs <= winStart || startMs >= winEnd) return null;
    const total = winEnd - winStart;
    const clampedStart = Math.max(winStart, startMs);
    const clampedEnd = Math.min(winEnd, endMs);
    const leftPct = ((clampedStart - winStart) / total) * 100;
    const widthPct = Math.max(2, ((clampedEnd - clampedStart) / total) * 100);
    return { leftPct: leftPct.toFixed(2), widthPct: widthPct.toFixed(2) };
}

/**
 * Rendu de la frise temporelle Endgame (30 jours : J-6 -> J+24) inspirée d'EndfieldTools.
 */
function renderEndgameTimelineHtml(cycles, badges, currentLang) {
    const DAY_MS = 86400000;
    const nowMs = cycles.nowUtcMs || Date.now();
    const winStart = nowMs - (6 * DAY_MS);
    const winEnd = nowMs + (24 * DAY_MS);
    const todayPct = ((nowMs - winStart) / (winEnd - winStart)) * 100;

    // 6 jalons de dates répartis sur la fenêtre de 30 jours
    const tickRatios = [0, 0.2, 0.4, 0.6, 0.8, 1];
    const ticksHtml = tickRatios.map((ratio, idx) => {
        const ms = winStart + ratio * (winEnd - winStart);
        const isNearToday = Math.abs(ratio * 100 - todayPct) < 6;
        return `<span class="${isNearToday ? 'is-today' : ''}${idx === tickRatios.length - 1 ? ' is-last' : ''}">${formatShortDate(ms, currentLang)}</span>`;
    }).join('');

    // Piste 1 : Carnage Chtonien
    const stygBar = computeTimelineBar(cycles.stygian?.startUtcMs, cycles.stygian?.endUtcMs, winStart, winEnd);
    const stygBonusBar = (cycles.stygian?.startUtcMs && cycles.stygian?.bonusEndUtcMs)
        ? computeTimelineBar(cycles.stygian.startUtcMs, cycles.stygian.bonusEndUtcMs, winStart, winEnd)
        : null;

    let stygBarHtml = '';
    if (stygBar) {
        let bonusInnerPct = 0;
        if (stygBonusBar) {
            const barStart = Math.max(winStart, cycles.stygian.startUtcMs);
            const barEnd = Math.min(winEnd, cycles.stygian.endUtcMs);
            const bonusEndClamped = Math.min(barEnd, cycles.stygian.bonusEndUtcMs);
            if (bonusEndClamped > barStart && barEnd > barStart) {
                bonusInnerPct = Math.max(0, Math.min(100, ((bonusEndClamped - barStart) / (barEnd - barStart)) * 100));
            }
        }
        const stygStatusLabel = cycles.stygian.isUpcoming
            ? `${t('home.stygianUpcomingBadge')} • ${formatShortDate(cycles.stygian.startUtcMs, currentLang)}`
            : (cycles.stygian.isBonusActive
                ? `${t('home.stygianBonusBadge')} (${t('home.remainingTime', cycles.stygian.bonusDaysLeft, cycles.stygian.bonusHoursLeft)})`
                : t('home.remainingTime', cycles.stygian.cycleDaysLeft, cycles.stygian.cycleHoursLeft));
        const stygRightLabel = !cycles.stygian.isUpcoming && !cycles.stygian.isEnded && cycles.stygian.isBonusActive
            ? t('home.remainingTime', cycles.stygian.cycleDaysLeft, cycles.stygian.cycleHoursLeft)
            : '';

        stygBarHtml = `
            <div class="dash-tl-bar dash-tl-bar-stygian${cycles.stygian.isUpcoming ? ' is-upcoming' : ''}"
                 style="left:${stygBar.leftPct}%; width:${stygBar.widthPct}%; --bonus-stop:${bonusInnerPct.toFixed(1)}%;">
                <span class="dash-tl-bar-label">${stygStatusLabel}</span>
                ${stygRightLabel ? `<span class="dash-tl-bar-right">${stygRightLabel}</span>` : ''}
            </div>
        `;
    } else {
        stygBarHtml = `<div class="dash-tl-empty">${t('home.stygianEnded')}</div>`;
    }

    // Piste 2 : Théâtre de l'Imaginarium (+ aperçu prochaine saison)
    const theaterBar = computeTimelineBar(cycles.theater?.startUtcMs, cycles.theater?.endUtcMs, winStart, winEnd);
    const nextTheaterStart = cycles.theater?.endUtcMs ? cycles.theater.endUtcMs + 1000 : null;
    const nextTheaterEnd = nextTheaterStart ? nextTheaterStart + (30 * DAY_MS) : null;
    const nextTheaterBar = computeTimelineBar(nextTheaterStart, nextTheaterEnd, winStart, winEnd);

    // Piste 3 : Profondeurs Spiralées (+ aperçu prochaine rotation)
    const abyssBar = computeTimelineBar(cycles.abyss?.startUtcMs, cycles.abyss?.endUtcMs, winStart, winEnd);
    const nextAbyssStart = cycles.abyss?.endUtcMs ? cycles.abyss.endUtcMs + 1000 : null;
    const nextAbyssEnd = nextAbyssStart ? nextAbyssStart + (30 * DAY_MS) : null;
    const nextAbyssBar = computeTimelineBar(nextAbyssStart, nextAbyssEnd, winStart, winEnd);

    const periodTitle = `${formatShortDate(winStart, currentLang)} — ${formatShortDate(winEnd, currentLang)}`;

    return `
        <div class="dash-timeline-card">
            <div class="dash-timeline-head">
                <div class="dash-timeline-title-wrap">
                    <span class="dash-badge dash-badge-gold">${periodTitle}</span>
                    <span class="dash-timeline-title">${t('home.endgameTimelineTitle')}</span>
                </div>
                <div class="dash-timeline-legend">
                    <span class="dash-tl-legend-item"><span class="dash-tl-swatch is-bonus"></span>${t('home.endgameBonusLegend')}</span>
                    <span class="dash-tl-legend-item"><span class="dash-tl-swatch is-today"></span>${t('home.today')}</span>
                </div>
            </div>

            <div class="dash-timeline-scroll">
                <div class="dash-timeline-body">
                    <div class="dash-tl-axis">${ticksHtml}</div>
                    <div class="dash-tl-today-line" style="left:calc(200px + (100% - 200px) * ${(todayPct / 100).toFixed(4)});"></div>

                    <!-- Piste 1 : Carnage Chtonien -->
                    <div class="dash-tl-row">
                        <div class="dash-tl-meta">
                            <span class="dash-tl-name">${t('home.stygianOnslaught')}</span>
                            <div class="dash-tl-record">${badges.stygian || `<span class="dash-tl-norecord">${t('home.endgameNoRecord')}</span>`}</div>
                        </div>
                        <div class="dash-tl-track">${stygBarHtml}</div>
                    </div>

                    <!-- Piste 2 : Théâtre de l'Imaginarium -->
                    <div class="dash-tl-row">
                        <div class="dash-tl-meta">
                            <span class="dash-tl-name">${t('home.imaginariumTheater')}</span>
                            <div class="dash-tl-record">
                                ${badges.theater}
                                <span class="dash-tl-elems" title="${escapeHtml(t('home.requiredElements'))}">
                                    ${(cycles.theater?.elements || []).map(el => elementIconHtml(el, 14)).join('')}
                                </span>
                            </div>
                        </div>
                        <div class="dash-tl-track">
                            ${theaterBar ? `
                                <div class="dash-tl-bar dash-tl-bar-theater" style="left:${theaterBar.leftPct}%; width:${theaterBar.widthPct}%;">
                                    <span class="dash-tl-bar-label">${t('home.remainingTime', cycles.theater.daysLeft, cycles.theater.hoursLeft)}</span>
                                </div>
                            ` : ''}
                            ${nextTheaterBar ? `
                                <div class="dash-tl-bar dash-tl-bar-next" style="left:${nextTheaterBar.leftPct}%; width:${nextTheaterBar.widthPct}%;">
                                    <span class="dash-tl-bar-label">
                                        ${t('home.endgameNextSeason')}
                                        ${cycles.theater?.nextElements ? `<span class="dash-tl-next-elems">${cycles.theater.nextElements.map(el => elementIconHtml(el, 12)).join('')}</span>` : ''}
                                    </span>
                                </div>
                            ` : ''}
                        </div>
                    </div>

                    <!-- Piste 3 : Profondeurs Spiralées -->
                    <div class="dash-tl-row">
                        <div class="dash-tl-meta">
                            <span class="dash-tl-name">${t('home.spiralAbyss')}</span>
                            <div class="dash-tl-record">${badges.abyss}</div>
                        </div>
                        <div class="dash-tl-track">
                            ${abyssBar ? `
                                <div class="dash-tl-bar dash-tl-bar-abyss" style="left:${abyssBar.leftPct}%; width:${abyssBar.widthPct}%;">
                                    <span class="dash-tl-bar-label">${t('home.remainingTime', cycles.abyss.daysLeft, cycles.abyss.hoursLeft)}</span>
                                </div>
                            ` : ''}
                            ${nextAbyssBar ? `
                                <div class="dash-tl-bar dash-tl-bar-next" style="left:${nextAbyssBar.leftPct}%; width:${nextAbyssBar.widthPct}%;">
                                    <span class="dash-tl-bar-label">${t('home.endgameNextSeason')}</span>
                                </div>
                            ` : ''}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
}

/**
 * Rendu des 3 cartes Boss du Carnage Chtonien en pleine largeur.
 */
function renderStygianBossesGrid(cycles, currentLang) {
    if (!cycles.stygian?.bosses || cycles.stygian.bosses.length === 0) return '';
    const stateClass = cycles.stygian.isUpcoming
        ? ' is-upcoming'
        : (cycles.stygian.isEnded ? ' is-ended' : '');

    return `
        <div class="dash-bosses-grid${stateClass}">
            ${cycles.stygian.bosses.map(boss => {
        const bossName = currentLang === 'en' ? boss.nameEn : boss.nameFr;
        return `
                    <div class="stygian-boss-card dash-boss-card">
                        <img src="${boss.image || boss.fallbackIcon}" alt="" class="dash-boss-bg" onerror="this.style.display='none'">
                        <div class="dash-boss-overlay"></div>
                        <div class="dash-boss-name" title="${escapeHtml(bossName)}">${escapeHtml(bossName)}</div>
                        <div class="dash-boss-tips">${renderBossTips(boss, currentLang)}</div>
                    </div>
                `;
    }).join('')}
        </div>
    `;
}

/**
 * Rendu complet de la page d'accueil moderne (Dashboard pleine largeur).
 */
export function renderHomeDashboardHtml(data) {
    const {
        profiles = [],
        linkedUid = null,
        favoriteUid = null,
        activeServer = 'EU',
        characters = [],
        discordName = ''
    } = data || {};

    const currentLang = (LANG === 'en') ? 'en' : 'fr';
    const dayIdx = getGenshinDayIndex(activeServer);
    const dayName = getDayName(dayIdx, currentLang);
    const dayShortNames = (T[currentLang]?.['home.dayShort']) || ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
    const serverInfo = SERVERS[activeServer] || SERVERS.EU;
    const dailyReset = getTimeUntilDailyReset(activeServer);
    const cycles = getEndgameCyclesInfo(activeServer);
    const endgameView = getSavedEndgameView();

    const featuredProfile = (linkedUid && profiles.find(p => String(p.uid) === String(linkedUid)))
        || (favoriteUid && profiles.find(p => String(p.uid) === String(favoriteUid)))
        || null;
    const activeProfile = featuredProfile || profiles[0] || null;
    const hasProfiles = profiles.length > 0;

    // Ordre des profils : Discord lié -> Favori -> Autres récents
    const sortedProfiles = (() => {
        const seen = new Set();
        const ordered = [];
        const pushUnique = (p) => {
            if (p && !seen.has(String(p.uid))) {
                seen.add(String(p.uid));
                ordered.push(p);
            }
        };
        if (linkedUid) pushUnique(profiles.find(p => String(p.uid) === String(linkedUid)));
        if (favoriteUid) pushUnique(profiles.find(p => String(p.uid) === String(favoriteUid)));
        profiles.forEach(pushUnique);
        return ordered;
    })();

    const isServerDetermined = Boolean(
        (linkedUid && getServerFromUid(linkedUid)) ||
        (favoriteUid && getServerFromUid(favoriteUid))
    );

    const focusCharNom = data.focusCharNom || getRoadmapFocusChar();
    const schedule = getWeeklyFarmingSchedule(characters, null, 'all', activeServer);
    const topDomainInfo = resolveTopArtifactDomain(characters, focusCharNom, currentLang);
    const heroVisual = resolveHeroVisual(characters, focusCharNom, activeProfile);
    const insights = buildAccountInsights(activeProfile, characters, focusCharNom, schedule, topDomainInfo, cycles, currentLang);

    const serverQuickSelectHtml = !isServerDetermined ? `
        <div class="custom-select-container" style="position:relative;">
            <button type="button" onclick="toggleServerQuickMenu(event)" class="dash-server-btn" title="${escapeHtml(t('home.serverSelect'))}">
                <span>${activeServer}</span>
                <img src="${ICON_PATH}icon_arrow_down_white.svg" alt="" style="width:9px; opacity:0.65;">
            </button>
            <div id="server-quick-menu" class="custom-select-menu" style="bottom: auto !important; top: calc(100% + 4px) !important; margin-bottom: 0 !important; right: 0; left: auto; min-width: 125px; box-shadow: 0 4px 14px rgba(0, 0, 0, 0.45);">
                <div class="custom-select-item" onclick="switchServerManual('EU')">EU (Europe)</div>
                <div class="custom-select-item" onclick="switchServerManual('NA')">NA (America)</div>
                <div class="custom-select-item" onclick="switchServerManual('Asia')">Asia</div>
                <div class="custom-select-item" onclick="switchServerManual('TW')">TW / HK / MO</div>
                <div class="custom-select-item" onclick="switchServerManual('CN')">CN (China)</div>
            </div>
        </div>
    ` : '';

    // ─────────────────────────────────────────────────────────────
    // BLOC 1 : HERO IMMERSIF + NUDGES D'ACTION
    // ─────────────────────────────────────────────────────────────
    let heroHtml = '';
    if (hasProfiles) {
        const displayName = discordName || activeProfile?.nickname || '';
        const eyebrowGreeting = displayName
            ? t('home.welcomeBack', escapeHtml(displayName))
            : t('home.title');

        const summaryParts = [];
        if (insights.hasChars) {
            if (insights.todayNeedsCount > 0) {
                summaryParts.push(t('home.heroSummaryNeeds', insights.todayNeedsCount));
            } else {
                summaryParts.push(t('home.heroSummaryFree'));
            }
        }
        if (cycles.stygian?.isBonusActive) {
            summaryParts.push(t('home.heroSummaryBonus'));
        }

        const metricsHtml = insights.hasChars && insights.maturity ? `
            <div class="dash-hero-metrics">
                <div class="dash-hero-metric">
                    <span class="dash-hero-metric-val" style="color:${insights.maturity.gradeColor};">${escapeHtml(insights.maturity.avgGrade)}</span>
                    <span class="dash-hero-metric-label">${t('home.heroStatGrade')}</span>
                </div>
                <div class="dash-hero-metric">
                    <span class="dash-hero-metric-val" style="color:${insights.maturity.maturityColor};">${insights.maturity.globalIndex}%</span>
                    <span class="dash-hero-metric-label">${t('home.heroStatMaturity')}</span>
                </div>
                <div class="dash-hero-metric">
                    <span class="dash-hero-metric-val">${characters.length}</span>
                    <span class="dash-hero-metric-label">${t('home.heroStatChars')}</span>
                </div>
                <div class="dash-hero-metric">
                    <span class="dash-hero-metric-val" style="color:var(--accent-gold);">${insights.badgesUnlocked !== null ? `${insights.badgesUnlocked} / ${insights.totalBadges}` : insights.quickWinsCount}</span>
                    <span class="dash-hero-metric-label">${insights.badgesUnlocked !== null ? t('home.heroStatBadges') : t('home.heroStatQuickWins')}</span>
                </div>
            </div>
        ` : `
            <div class="dash-hero-metrics">
                ${activeProfile?.ar ? `
                    <div class="dash-hero-metric">
                        <span class="dash-hero-metric-val">AR${activeProfile.ar}</span>
                        <span class="dash-hero-metric-label">${t('home.heroStatAr')}</span>
                    </div>
                ` : ''}
                ${activeProfile?.achievements != null ? `
                    <div class="dash-hero-metric">
                        <span class="dash-hero-metric-val" style="color:var(--accent-gold);">${activeProfile.achievements.toLocaleString(currentLang)}</span>
                        <span class="dash-hero-metric-label">${t('home.heroStatAchievements')}</span>
                    </div>
                ` : ''}
                <div class="dash-hero-metric">
                    <span class="dash-hero-metric-val">${profiles.length}</span>
                    <span class="dash-hero-metric-label">${t('home.heroStatAccounts')}</span>
                </div>
            </div>
        `;

        heroHtml = `
            <section class="dash-hero-section">
                <div class="dash-hero" style="${heroVisual.hexColor ? `--dash-hero-hex:${heroVisual.hexColor};` : ''}">
                    ${heroVisual.splashUrl ? `<img class="dash-hero-splash" src="${heroVisual.splashUrl}" alt="" crossorigin="anonymous" onerror="this.style.display='none'">` : ''}
                    <div class="dash-hero-scrim"></div>

                    <div class="dash-hero-content">
                        <div class="dash-hero-top">
                            <div class="dash-hero-heading">
                                <div class="dash-hero-eyebrow">
                                    <span class="dash-hero-greeting">${eyebrowGreeting}</span>
                                    ${focusCharNom ? `<span class="dash-hero-sep">•</span><span class="dash-hero-focus">${t('home.heroFocus')} : <strong>${escapeHtml(focusCharNom)}</strong></span>` : ''}
                                </div>
                                <h1 id="home-title" class="dash-hero-title">
                                    ${t('home.dayOnServer', dayName, serverInfo.name)}
                                </h1>
                                ${summaryParts.length > 0 ? `<p class="dash-hero-summary">${summaryParts.join(' ')}</p>` : ''}
                            </div>

                            <div class="dash-hero-actions">
                                ${activeProfile?.uid ? `
                                    <button type="button" class="dash-btn-primary" onclick="document.getElementById('uidInput').value = '${escapeHtml(String(activeProfile.uid))}'; fetchUserData();">
                                        <span>${t('home.heroOpenShowcase')}</span>
                                        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                            <line x1="5" y1="12" x2="19" y2="12"></line>
                                            <polyline points="12 5 19 12 12 19"></polyline>
                                        </svg>
                                    </button>
                                    <button type="button" class="dash-btn-secondary" onclick="openRoadmapFromHome('${escapeHtml(String(activeProfile.uid))}', 'overview')">
                                        ${t('home.heroOpenReview')}
                                    </button>
                                ` : ''}
                            </div>
                        </div>

                        ${metricsHtml}
                    </div>
                </div>

                ${insights.nudges.length > 0 ? `
                    <div class="dash-nudges-grid">
                        ${insights.nudges.map(nudge => `
                            <button type="button"
                                    class="dash-nudge"
                                    style="border-left-color:${nudge.accent};"
                                    onclick="openRoadmapFromHome('${escapeHtml(String(activeProfile?.uid || ''))}', '${nudge.family}')">
                                ${nudge.avatar ? `<img src="${nudge.avatar}" alt="" class="dash-nudge-avatar${nudge.isContain ? ' is-contain' : ''}" onerror="this.style.display='none'">` : ''}
                                <div class="dash-nudge-texts">
                                    <span class="dash-nudge-title">${nudge.title}</span>
                                    <span class="dash-nudge-sub">${nudge.subtitle}</span>
                                </div>
                                <span class="dash-nudge-tag" style="background:${nudge.tagBg}; color:${nudge.tagColor};">${nudge.tag}</span>
                            </button>
                        `).join('')}
                    </div>
                ` : ''}
            </section>
        `;
    } else {
        // État Visiteur (0 compte dans les récents)
        heroHtml = `
            <section class="dash-hero-section">
                <div class="dash-hero dash-hero-visitor">
                    <div class="dash-hero-scrim"></div>
                    <div class="dash-hero-content">
                        <div class="dash-hero-heading" style="max-width:660px;">
                            <div class="dash-hero-eyebrow">
                                <span class="dash-hero-greeting">${t('home.heroVisitorTag')}</span>
                            </div>
                            <h1 id="home-title" class="dash-hero-title">${t('home.heroVisitorTitle')}</h1>
                            <p class="dash-hero-summary">${t('home.heroVisitorDesc')}</p>
                        </div>

                        <form id="dash-hero-uid-form" class="dash-visitor-form">
                            <input type="text"
                                   id="dash-hero-uid-input"
                                   class="dash-visitor-input"
                                   inputmode="numeric"
                                   autocomplete="off"
                                   placeholder="${escapeHtml(t('home.heroUidPlaceholder'))}"
                                   aria-label="${escapeHtml(t('home.heroUidPlaceholder'))}">
                            <button type="submit" class="dash-btn-primary">${t('home.heroAnalyzeBtn')}</button>
                        </form>

                        <div class="dash-hero-metrics">
                            <div class="dash-hero-metric">
                                <span class="dash-hero-metric-val">130+</span>
                                <span class="dash-hero-metric-label">${t('home.heroVisitorChars')}</span>
                            </div>
                            <div class="dash-hero-metric">
                                <span class="dash-hero-metric-val" style="color:var(--accent-gold);">${badgesConfig.length}</span>
                                <span class="dash-hero-metric-label">${t('home.heroVisitorBadges')}</span>
                            </div>
                            <div class="dash-hero-metric">
                                <span class="dash-hero-metric-val" style="color:var(--status-success);">100%</span>
                                <span class="dash-hero-metric-label">${t('home.heroVisitorRealStats')}</span>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        `;
    }

    // ─────────────────────────────────────────────────────────────
    // BLOC 2 : PROFILS RÉCENTS EN GRILLE HORIZONTALE
    // ─────────────────────────────────────────────────────────────
    function renderProfileCard(p) {
        const isDiscord = String(p.uid) === String(linkedUid);
        const isFav = String(p.uid) === String(favoriteUid);
        const server = getServerFromUid(p.uid) || 'EU';

        const row1 = [
            `<span class="pp-badge pp-badge-server pp-badge-server-${server}">${server}</span>`,
            p.achievements != null
                ? `<span class="pp-badge pp-badge-achievements"><img src="${ICON_PATH}icon_achievements.webp" class="pp-icon" alt="${t('ui.alt.achievements')}" decoding="async">${p.achievements.toLocaleString(currentLang)}</span>`
                : '',
            p.ar ? `<span class="pp-badge pp-badge-ar">AR${p.ar}</span>` : '',
        ].filter(Boolean).join('');

        const row2 = renderEndgameBadgesRow(p);

        return `
            <div class="recent-account-card-wrapper ${isDiscord ? 'discord-card-wrapper' : (isFav ? 'fav-card-wrapper' : '')}" onclick="document.getElementById('uidInput').value = '${p.uid}'; fetchUserData();">
                ${isDiscord ? `
                    <div class="recent-action-btn discord-btn active" title="${t('home.discordAccount') || 'Compte Lié'}" style="display: flex; cursor: default;">
                        <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                            <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.893.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/>
                        </svg>
                    </div>
                ` : `
                    <div onclick="toggleFavoriteProfile('${p.uid}', event)"
                         title="${isFav ? t('home.unpinAccount') : t('home.pinAccount')}"
                         class="recent-action-btn fav-btn ${isFav ? 'active' : ''}"
                         style="display: ${isFav || !favoriteUid ? 'flex' : 'none'};">
                         <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2" fill="${isFav ? 'currentColor' : 'none'}" stroke-linecap="round" stroke-linejoin="round">
                             <path d="M12 2 L14.5 9.5 L22 12 L14.5 14.5 L12 22 L9.5 14.5 L2 12 L9.5 9.5 Z"></path>
                         </svg>
                    </div>
                `}

                <div onclick="deleteRecentProfile('${p.uid}', event)"
                     class="recent-action-btn del-btn"
                     ${isDiscord ? 'style="display: none;"' : ''}>
                     <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round">
                         <line x1="18" y1="6" x2="6" y2="18"></line>
                         <line x1="6" y1="6" x2="18" y2="18"></line>
                     </svg>
                </div>

                <div class="player-profile-card" style="margin: 0; width: 100%; height: 100%; box-sizing: border-box; pointer-events: none;">
                    ${p.banner ? `<img class="player-profile-bg" src="${p.banner}" alt="" crossorigin="anonymous">` : `<div class="player-profile-bg"></div>`}
                    <div class="player-profile-content">
                        <img class="player-profile-avatar" src="${p.pic}" alt="${t('ui.alt.avatar')}" crossorigin="anonymous" onerror="this.src='https://enka.network/ui/UI_AvatarIcon_PlayerBoy_Circle.png'" decoding="async">
                        <div class="player-profile-identity">
                            <div class="player-profile-name-row">
                                <span class="player-profile-name">${escapeHtml(p.nickname)}</span>
                                <span class="player-profile-uid">${escapeHtml(p.uid)}</span>
                            </div>
                            ${p.signature ? `<span class="player-profile-sig" title="${escapeHtml(p.signature)}">${escapeHtml(p.signature)}</span>` : ''}
                        </div>
                        <div class="player-profile-stats">
                            <div class="pp-row">${row1}</div>
                            ${row2 ? `<div class="pp-row">${row2}</div>` : ''}
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    const hasHiddenProfiles = sortedProfiles.length > INITIAL_PROFILES_VISIBLE;
    const profilesSectionHtml = hasProfiles ? `
        <section class="dash-profiles-section">
            <div class="dash-profiles-head">
                <div class="dash-profiles-title-row">
                    <h2 class="dash-recent-header">${t('home.recentProfiles')}</h2>
                    <span class="dash-count-pill">${t('home.profilesCount', sortedProfiles.length)}</span>
                </div>
                ${hasHiddenProfiles ? `
                    <button type="button" id="dash-profiles-toggle" class="dash-btn-ghost" data-expanded="false" data-label-more="${escapeHtml(t('home.showAllProfiles', sortedProfiles.length))}" data-label-less="${escapeHtml(t('home.showLessProfiles'))}">
                        ${t('home.showAllProfiles', sortedProfiles.length)}
                    </button>
                ` : ''}
            </div>
            <div id="dash-profiles-grid" class="dash-profiles-grid">
                ${sortedProfiles.map((p, idx) => `
                    <div class="dash-profile-slot${idx >= INITIAL_PROFILES_VISIBLE ? ' is-extra' : ''}">
                        ${renderProfileCard(p)}
                    </div>
                `).join('')}
            </div>
        </section>
    ` : '';

    // ─────────────────────────────────────────────────────────────
    // BLOC 3 : PROGRAMME DE FARM 7 JOURS (Genshin Track × Guoba)
    // ─────────────────────────────────────────────────────────────
    const dayButtonsHtml = DAY_ORDER.map(d => {
        const isSelected = d === dayIdx;
        const isToday = d === dayIdx;
        const daySchedule = schedule.scheduleByDay?.[d] || { characters: [], weapons: [] };
        const hasNeeds = insights.hasChars
            ? ((daySchedule.characters?.length || 0) + (daySchedule.weapons?.length || 0) > 0)
            : true;
        const fullLabel = getDayName(d, currentLang);

        return `
            <button type="button"
                    class="dash-day-btn${isSelected ? ' active' : ''}${isToday ? ' is-today' : ''}"
                    role="tab"
                    id="dash-day-tab-${d}"
                    aria-selected="${isSelected ? 'true' : 'false'}"
                    aria-controls="dash-day-panel-${d}"
                    tabindex="${isSelected ? '0' : '-1'}"
                    data-day-idx="${d}"
                    data-day-label="${escapeHtml(fullLabel)}">
                <span class="dash-day-short">${escapeHtml(dayShortNames[d] || fullLabel.slice(0, 3))}</span>
                <span class="dash-day-dots" aria-hidden="true">
                    ${hasNeeds ? `<span class="dash-day-dot is-need"></span>` : ''}
                    ${isToday ? `<span class="dash-day-dot is-today"></span>` : ''}
                </span>
            </button>
        `;
    }).join('');

    const dayPanelsHtml = DAY_ORDER.map(d => {
        const isSelected = d === dayIdx;
        return `
            <div id="dash-day-panel-${d}"
                 class="dash-day-panel${isSelected ? ' active' : ''}"
                 role="tabpanel"
                 aria-labelledby="dash-day-tab-${d}"
                 ${isSelected ? '' : 'hidden'}>
                ${renderDayFarmingPanel(d, schedule, characters, focusCharNom, topDomainInfo, cycles, activeProfile?.uid, currentLang)}
            </div>
        `;
    }).join('');

    const farmingSectionHtml = `
        <section class="dash-section dash-farming-section">
            <div class="dash-section-head">
                <div class="dash-section-heading">
                    <h3 class="dash-section-title">
                        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="dash-section-icon" aria-hidden="true">
                            <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                            <line x1="16" y1="2" x2="16" y2="6"></line>
                            <line x1="8" y1="2" x2="8" y2="6"></line>
                            <line x1="3" y1="10" x2="21" y2="10"></line>
                        </svg>
                        <span>${t('home.farmingTitle')}</span>
                        <span id="dash-active-day-pill" class="dash-section-pill">${escapeHtml(dayName)} • ${activeServer}</span>
                    </h3>
                    <p class="dash-section-desc">
                        ${insights.hasChars ? t('home.farmingSubtitle') : t('home.farmingSubtitleVisitor')}
                    </p>
                </div>

                <div class="dash-section-controls">
                    ${renderDailyResetBadge(dailyReset, activeServer, dayIdx)}
                    ${serverQuickSelectHtml}
                    ${activeProfile?.uid ? `
                        <button type="button" class="dash-btn-ghost" onclick="openRoadmapFromHome('${escapeHtml(String(activeProfile.uid))}', 'action-plan')">
                            ${t('home.fullSchedule')} →
                        </button>
                    ` : ''}
                </div>
            </div>

            <div class="dash-day-strip" role="tablist" aria-label="${escapeHtml(t('home.farmingTitle'))}">
                ${dayButtonsHtml}
            </div>

            <div class="dash-day-panels">
                ${dayPanelsHtml}
            </div>
        </section>
    `;

    // ─────────────────────────────────────────────────────────────
    // BLOC 4 : CYCLES ENDGAME (Frise Timeline / Cartes Panoramiques)
    // ─────────────────────────────────────────────────────────────
    const stygianWidgetBadgeHtml = renderStygianBadgeHtml(activeProfile, {
        extraClass: 'pp-badge-widget',
        allowNoTime: true
    });
    const abyssWidgetBadgeHtml = renderAbyssBadgeHtml(activeProfile, {
        extraClass: 'pp-badge-widget',
        showIfEmpty: true
    });
    const theaterWidgetBadgeHtml = renderTheaterBadgeHtml(activeProfile, {
        extraClass: 'pp-badge-widget',
        showIfEmpty: true
    });

    const isStygianEndingSoon = !cycles.stygian?.isUpcoming && !cycles.stygian?.isEnded && (cycles.stygian?.cycleDaysLeft ?? 99) < 3;
    const isAbyssEndingSoon = (cycles.abyss?.daysLeft ?? 99) < 3;
    const isTheaterEndingSoon = (cycles.theater?.daysLeft ?? 99) < 3;

    const newResetModesFr = [];
    const newResetModesEn = [];
    let newBadgeBg = '#3c5ccd';

    if (cycles.recentResets?.stygian) {
        newResetModesFr.push('Carnage Chtonien');
        newResetModesEn.push('Stygian Onslaught');
        newBadgeBg = 'rgba(139, 45, 139, 0.6)';
    }
    if (cycles.recentResets?.theater) {
        newResetModesFr.push('Théâtre de l\'Imaginarium');
        newResetModesEn.push('Imaginarium Theater');
        newBadgeBg = 'rgba(82, 42, 138, 0.6)';
    }
    if (cycles.recentResets?.abyss) {
        newResetModesFr.push('Profondeurs Spiralées');
        newResetModesEn.push('Spiral Abyss');
        newBadgeBg = 'rgba(37, 51, 85, 0.6)';
    }

    const newBadgeLabelFr = newResetModesFr.length > 0 ? `Nouveau - ${newResetModesFr.join(', ')}` : 'Nouveau !';
    const newBadgeLabelEn = newResetModesEn.length > 0 ? `New - ${newResetModesEn.join(', ')}` : 'New!';
    const newBadgeLabel = currentLang === 'en' ? newBadgeLabelEn : newBadgeLabelFr;

    const bossesGridHtml = renderStygianBossesGrid(cycles, currentLang);
    const upcomingBannerHtml = cycles.stygian?.isUpcoming
        ? renderStygianUpcomingBanner(cycles.stygian, currentLang, cycles.stygian.bosses.length === 0)
        : '';

    const timelineViewHtml = `
        ${renderEndgameTimelineHtml(cycles, { stygian: stygianWidgetBadgeHtml, theater: theaterWidgetBadgeHtml, abyss: abyssWidgetBadgeHtml }, currentLang)}
        ${upcomingBannerHtml}
        ${bossesGridHtml}
    `;

    const cardsViewHtml = `
        <div class="dash-endgame-card dash-endgame-stygian-card">
            <div class="dash-endgame-card-head">
                <div class="dash-endgame-title-row">
                    <span class="dash-endgame-card-title">${t('home.stygianOnslaught')}</span>
                    ${cycles.stygian.isUpcoming ? `<span class="stygian-upcoming-badge">${t('home.stygianUpcomingBadge')}</span>` : ''}
                    ${cycles.stygian.isBonusActive ? `<span class="dash-badge dash-badge-stygian">${t('home.stygianBonusBadge')} • ${t('home.remainingTime', cycles.stygian.bonusDaysLeft, cycles.stygian.bonusHoursLeft)}</span>` : ''}
                </div>
                <div class="dash-endgame-meta-row">
                    ${stygianWidgetBadgeHtml ? `<span class="dash-endgame-record-inline">${stygianWidgetBadgeHtml}</span>` : ''}
                    ${cycles.stygian.isUpcoming
                        ? `<span class="dash-time-badge" title="${escapeHtml(t('home.stygianUpcomingTooltip', cycles.serverName))}">${formatStygianStartDate(cycles.stygian.startUtcMs, currentLang)}</span>`
                        : (cycles.stygian.isEnded
                            ? `<span class="dash-time-badge">${t('home.stygianEnded')}</span>`
                            : renderRemainingTimeBadge(cycles.stygian.cycleDaysLeft, cycles.stygian.cycleHoursLeft, isStygianEndingSoon))}
                </div>
            </div>
            ${upcomingBannerHtml}
            ${bossesGridHtml}
        </div>

        <div class="dash-endgame-pair-grid">
            <div class="dash-endgame-card dash-endgame-mini-card" style="border-left-color:#60a5fa;">
                <div class="dash-endgame-card-head">
                    <span class="dash-endgame-card-title">${t('home.spiralAbyss')}</span>
                    ${renderRemainingTimeBadge(cycles.abyss.daysLeft, cycles.abyss.hoursLeft, isAbyssEndingSoon)}
                </div>
                <div class="dash-endgame-mini-foot">
                    ${abyssWidgetBadgeHtml}
                </div>
            </div>

            <div class="dash-endgame-card dash-endgame-mini-card" style="border-left-color:#c084fc;">
                <div class="dash-endgame-card-head">
                    <span class="dash-endgame-card-title">${t('home.imaginariumTheater')}</span>
                    ${renderRemainingTimeBadge(cycles.theater.daysLeft, cycles.theater.hoursLeft, isTheaterEndingSoon)}
                </div>
                <div class="dash-endgame-mini-foot">
                    ${theaterWidgetBadgeHtml}
                    <div class="dash-theater-elems" title="${escapeHtml(t('home.requiredElements'))}">
                        ${(cycles.theater.elements || []).map(el => elementIconHtml(el, 16)).join('')}
                    </div>
                </div>
            </div>
        </div>
    `;

    const endgameSectionHtml = `
        <section class="dash-section dash-endgame-section">
            <div class="dash-section-head">
                <div class="dash-section-heading">
                    <h3 class="dash-section-title">
                        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="dash-section-icon" aria-hidden="true">
                            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
                        </svg>
                        <span>${t('home.endgameCycles')}</span>
                        ${cycles.hasRecentReset ? `
                            <span class="dash-endgame-new-badge dynamic-i18n" data-fr="${escapeHtml(newBadgeLabelFr)}" data-en="${escapeHtml(newBadgeLabelEn)}" style="background:${newBadgeBg};">
                                ${newBadgeLabel}
                            </span>
                        ` : (cycles.stygian?.isBonusActive ? `<span class="dash-badge dash-badge-stygian">${t('home.stygianBonusActive')}</span>` : '')}
                    </h3>
                    <p class="dash-section-desc">${t('home.endgameSubtitle')}</p>
                </div>

                <div class="dash-section-controls">
                    <div class="roadmap-segmented-group dash-endgame-toggle" role="tablist" aria-label="${escapeHtml(t('home.endgameCycles'))}">
                        <button type="button" class="roadmap-segmented-item${endgameView === 'timeline' ? ' active' : ''}" data-endgame-view="timeline" role="tab" aria-selected="${endgameView === 'timeline' ? 'true' : 'false'}">
                            ${t('home.endgameViewTimeline')}
                        </button>
                        <button type="button" class="roadmap-segmented-item${endgameView === 'cards' ? ' active' : ''}" data-endgame-view="cards" role="tab" aria-selected="${endgameView === 'cards' ? 'true' : 'false'}">
                            ${t('home.endgameViewCards')}
                        </button>
                    </div>
                </div>
            </div>

            <div id="dash-endgame-view-timeline" class="dash-endgame-view${endgameView === 'timeline' ? ' active' : ''}" ${endgameView === 'timeline' ? '' : 'hidden'}>
                ${timelineViewHtml}
            </div>
            <div id="dash-endgame-view-cards" class="dash-endgame-view${endgameView === 'cards' ? ' active' : ''}" ${endgameView === 'cards' ? '' : 'hidden'}>
                ${cardsViewHtml}
            </div>
        </section>
    `;

    // ─────────────────────────────────────────────────────────────
    // BLOC 5 : ACCÈS RAPIDES + SANDRONE (LE SAVIEZ-VOUS ?)
    // ─────────────────────────────────────────────────────────────
    if (sessionTipIndex === null) {
        sessionTipIndex = Math.floor(Math.random() * DID_YOU_KNOW_TIPS.length);
    }
    const randomTip = DID_YOU_KNOW_TIPS[sessionTipIndex];
    const tipText = currentLang === 'en' ? randomTip.en : randomTip.fr;
    const domainSubLabel = topDomainInfo?.domain?.domainName || t('home.quickAccessDomainsFallback');

    const bottomSectionHtml = `
        <section class="dash-bottom-grid">
            <div class="dash-shortcut-card">
                <div class="dash-bottom-head">
                    <h3>${t('home.quickAccessTitle')}</h3>
                    <span>${t('home.quickAccessSubtitle')}</span>
                </div>

                <div class="dash-shortcuts-grid">
                    ${activeProfile?.uid ? `
                        <button type="button" class="dash-shortcut-tile" onclick="openRoadmapFromHome('${escapeHtml(String(activeProfile.uid))}', 'overview')">
                            <span class="dash-shortcut-icon" style="color:var(--accent-gold);">
                                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 2l2.4 7.4L22 12l-7.6 2.6L12 22l-2.4-7.4L2 12l7.6-2.6z"/></svg>
                            </span>
                            <span class="dash-shortcut-texts">
                                <span class="dash-shortcut-title">${t('home.quickAccessRoadmap')}</span>
                                <span class="dash-shortcut-sub">${t('home.quickAccessRoadmapDesc', insights.quickWinsCount)}</span>
                            </span>
                            ${insights.quickWinsCount > 0 ? `<span class="dash-shortcut-dot" aria-hidden="true"></span>` : ''}
                        </button>

                        <button type="button" class="dash-shortcut-tile" onclick="openRoadmapFromHome('${escapeHtml(String(activeProfile.uid))}', 'artifacts')">
                            <span class="dash-shortcut-icon" style="color:#c084fc;">
                                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5"/></svg>
                            </span>
                            <span class="dash-shortcut-texts">
                                <span class="dash-shortcut-title">${t('home.quickAccessDomains')}</span>
                                <span class="dash-shortcut-sub">${escapeHtml(domainSubLabel)}</span>
                            </span>
                        </button>
                    ` : ''}

                    <a class="dash-shortcut-tile" href="/leaderboards">
                        <span class="dash-shortcut-icon" style="color:#60a5fa;">
                            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M8 21h8M12 17v4M7 4h10v6a5 5 0 0 1-10 0V4z"/></svg>
                        </span>
                        <span class="dash-shortcut-texts">
                            <span class="dash-shortcut-title">${t('home.quickAccessLeaderboards')}</span>
                            <span class="dash-shortcut-sub">${t('home.quickAccessLeaderboardsDesc')}</span>
                        </span>
                    </a>

                    <a class="dash-shortcut-tile" href="/changelog">
                        <span class="dash-shortcut-icon" style="color:var(--status-success);">
                            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                        </span>
                        <span class="dash-shortcut-texts">
                            <span class="dash-shortcut-title">${t('home.quickAccessChangelog', APP_VERSION)}</span>
                            <span class="dash-shortcut-sub">${t('home.quickAccessChangelogDesc')}</span>
                        </span>
                    </a>
                </div>
            </div>

            <div class="dash-tip-card">
                <img src="/assets/home/cog.svg" alt="" class="dash-tip-cog" aria-hidden="true">
                <div class="dash-tip-head">
                    <div class="dash-tip-identity">
                        <img src="/assets/home/sandrone_idea.webp" alt="Sandrone" class="dash-tip-avatar">
                        <div>
                            <h3>${t('home.didYouKnow')}</h3>
                            <span>${t('home.didYouKnowSubtitle')}</span>
                        </div>
                    </div>
                    <button type="button" id="dash-reroll-tip-btn" class="dash-tip-reroll" title="${escapeHtml(t('home.nextTip'))}" aria-label="${escapeHtml(t('home.nextTip'))}">
                        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <polyline points="23 4 23 10 17 10"></polyline>
                            <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path>
                        </svg>
                    </button>
                </div>
                <p id="dash-tip-text" class="dash-tip-text">${tipText}</p>
                <div class="dash-tip-foot">
                    <span id="dash-tip-counter">${t('home.tipCounter', sessionTipIndex + 1, DID_YOU_KNOW_TIPS.length)}</span>
                </div>
            </div>
        </section>
    `;

    const dottedDivider = `<div class="dash-dotted-divider" aria-hidden="true"></div>`;

    return `
        <div class="dash-page">
            ${heroHtml}
            ${profilesSectionHtml}
            ${dottedDivider}
            ${farmingSectionHtml}
            ${dottedDivider}
            ${endgameSectionHtml}
            ${dottedDivider}
            ${bottomSectionHtml}
        </div>
    `;
}

/**
 * Initialise les interactions du Dashboard (onglets 7 jours, bascule Frise/Cartes,
 * recherche UID visiteur, expand profils, reroll Sandrone et timers temps réel).
 */
export function initHomeDashboardInteractions() {
    const currentLang = (LANG === 'en') ? 'en' : 'fr';

    // 1. Formulaire UID Visiteur dans le Hero
    const visitorForm = document.getElementById('dash-hero-uid-form');
    if (visitorForm) {
        visitorForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const heroInput = document.getElementById('dash-hero-uid-input');
            const uid = heroInput ? heroInput.value.trim() : '';
            if (!uid) return;
            const sidebarInput = document.getElementById('uidInput');
            if (sidebarInput) sidebarInput.value = uid;
            if (typeof window.fetchUserData === 'function') {
                window.fetchUserData();
            }
        });
    }

    // 2. Bouton Afficher tous / moins les profils
    const profilesToggle = document.getElementById('dash-profiles-toggle');
    const profilesGrid = document.getElementById('dash-profiles-grid');
    if (profilesToggle && profilesGrid) {
        profilesToggle.addEventListener('click', () => {
            const expanded = profilesToggle.dataset.expanded === 'true';
            const next = !expanded;
            profilesToggle.dataset.expanded = String(next);
            profilesGrid.classList.toggle('is-expanded', next);
            profilesToggle.textContent = next
                ? (profilesToggle.dataset.labelLess || t('home.showLessProfiles'))
                : (profilesToggle.dataset.labelMore || '');
        });
    }

    // 3. Onglets 7 jours de farm (+ navigation clavier flèches / Début / Fin)
    const dayButtons = Array.from(document.querySelectorAll('.dash-day-btn[data-day-idx]'));
    const dayPill = document.getElementById('dash-active-day-pill');
    const activeServer = document.getElementById('dash-reset-timer')?.dataset.server || 'EU';

    function selectDayTab(targetBtn, focusBtn = false) {
        const targetIdx = targetBtn.dataset.dayIdx;
        dayButtons.forEach(btn => {
            const isActive = btn === targetBtn;
            btn.classList.toggle('active', isActive);
            btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
            btn.setAttribute('tabindex', isActive ? '0' : '-1');
        });
        document.querySelectorAll('.dash-day-panel').forEach(panel => {
            const isMatch = panel.id === `dash-day-panel-${targetIdx}`;
            panel.classList.toggle('active', isMatch);
            panel.hidden = !isMatch;
        });
        if (dayPill && targetBtn.dataset.dayLabel) {
            dayPill.textContent = `${targetBtn.dataset.dayLabel} • ${activeServer}`;
        }
        if (focusBtn) targetBtn.focus();
    }

    dayButtons.forEach((btn, i) => {
        btn.addEventListener('click', () => selectDayTab(btn, false));
        btn.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowRight') {
                e.preventDefault();
                selectDayTab(dayButtons[(i + 1) % dayButtons.length], true);
            } else if (e.key === 'ArrowLeft') {
                e.preventDefault();
                selectDayTab(dayButtons[(i - 1 + dayButtons.length) % dayButtons.length], true);
            } else if (e.key === 'Home') {
                e.preventDefault();
                selectDayTab(dayButtons[0], true);
            } else if (e.key === 'End') {
                e.preventDefault();
                selectDayTab(dayButtons[dayButtons.length - 1], true);
            }
        });
    });

    // 4. Bascule Endgame : Frise vs Cartes
    const endgameButtons = Array.from(document.querySelectorAll('[data-endgame-view]'));
    const timelinePanel = document.getElementById('dash-endgame-view-timeline');
    const cardsPanel = document.getElementById('dash-endgame-view-cards');

    endgameButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const view = btn.dataset.endgameView === 'cards' ? 'cards' : 'timeline';
            saveEndgameView(view);
            endgameButtons.forEach(b => {
                const active = b.dataset.endgameView === view;
                b.classList.toggle('active', active);
                b.setAttribute('aria-selected', active ? 'true' : 'false');
            });
            if (timelinePanel) {
                timelinePanel.classList.toggle('active', view === 'timeline');
                timelinePanel.hidden = view !== 'timeline';
            }
            if (cardsPanel) {
                cardsPanel.classList.toggle('active', view === 'cards');
                cardsPanel.hidden = view !== 'cards';
            }
        });
    });

    // 5. Reroll anecdote Sandrone
    const rerollBtn = document.getElementById('dash-reroll-tip-btn');
    const tipTextEl = document.getElementById('dash-tip-text');
    const tipCounterEl = document.getElementById('dash-tip-counter');
    if (rerollBtn && tipTextEl) {
        rerollBtn.addEventListener('click', () => {
            let nextIdx = Math.floor(Math.random() * DID_YOU_KNOW_TIPS.length);
            if (DID_YOU_KNOW_TIPS.length > 1 && nextIdx === sessionTipIndex) {
                nextIdx = (sessionTipIndex + 1) % DID_YOU_KNOW_TIPS.length;
            }
            sessionTipIndex = nextIdx;
            const tip = DID_YOU_KNOW_TIPS[sessionTipIndex];
            tipTextEl.textContent = currentLang === 'en' ? tip.en : tip.fr;
            if (tipCounterEl) {
                tipCounterEl.textContent = t('home.tipCounter', sessionTipIndex + 1, DID_YOU_KNOW_TIPS.length);
            }
        });
    }

    // 6. Timer de reset quotidien + bascule auto à 04:00 heure serveur
    if (dashResetTimerInterval) {
        clearInterval(dashResetTimerInterval);
        dashResetTimerInterval = null;
    }

    const updateDailyResetTimer = () => {
        const timerEl = document.getElementById('dash-reset-timer');
        if (!timerEl) {
            if (dashResetTimerInterval) {
                clearInterval(dashResetTimerInterval);
                dashResetTimerInterval = null;
            }
            return;
        }

        const serverKey = timerEl.dataset.server || 'EU';
        const renderedGameDay = Number(timerEl.dataset.gameDay);
        const currentGameDay = getGenshinDayIndex(serverKey);

        if (!Number.isNaN(renderedGameDay) && currentGameDay !== renderedGameDay) {
            if (dashResetTimerInterval) {
                clearInterval(dashResetTimerInterval);
                dashResetTimerInterval = null;
            }
            if (typeof window.renderHome === 'function') {
                window.renderHome();
            }
            return;
        }

        const resetInfo = getTimeUntilDailyReset(serverKey);
        const textEl = timerEl.querySelector('.dash-reset-timer-text');
        if (textEl) {
            textEl.textContent = t('home.dailyResetIn', resetInfo.hours, resetInfo.minutes);
        }
        const isResetSoon = resetInfo.totalMs > 0 && resetInfo.totalMs < (3 * 3600 * 1000);
        timerEl.style.color = isResetSoon ? 'var(--status-warning)' : 'var(--text-muted)';
    };

    if (document.getElementById('dash-reset-timer')) {
        dashResetTimerInterval = setInterval(updateDailyResetTimer, 30000);
    }

    // 7. Compte à rebours temps réel avant l'ouverture du Carnage Chtonien (état isUpcoming)
    if (dashStygianCountdownInterval) {
        clearInterval(dashStygianCountdownInterval);
        dashStygianCountdownInterval = null;
    }

    const updateStygianCountdown = () => {
        const countdownEls = document.querySelectorAll('#dash-stygian-countdown, .stygian-countdown-grid[data-start-utc-ms]');
        if (!countdownEls.length) {
            if (dashStygianCountdownInterval) {
                clearInterval(dashStygianCountdownInterval);
                dashStygianCountdownInterval = null;
            }
            return;
        }

        let shouldReload = false;
        countdownEls.forEach(countdownEl => {
            const startUtcMs = Number(countdownEl.dataset.startUtcMs);
            if (!Number.isFinite(startUtcMs) || startUtcMs <= 0) return;

            const remainingMs = startUtcMs - Date.now();
            if (remainingMs <= 0) {
                shouldReload = true;
                return;
            }

            const lang = countdownEl.dataset.lang === 'en' ? 'en' : 'fr';
            const parts = getCountdownParts(remainingMs);
            const pad2 = (n) => String(n).padStart(2, '0');

            countdownEl.setAttribute('datetime', parts.isoDuration);
            countdownEl.setAttribute('aria-label', `${t('home.stygianStartsIn')} ${formatCountdownAriaLabel(parts, lang)}`);

            const daysUnit = countdownEl.querySelector('[data-unit="days"]');
            if (daysUnit) {
                daysUnit.style.display = parts.days > 0 ? '' : 'none';
                const num = daysUnit.querySelector('.stygian-countdown-num');
                if (num) num.textContent = String(parts.days);
            }
            const hoursNum = countdownEl.querySelector('[data-unit="hours"] .stygian-countdown-num');
            if (hoursNum) hoursNum.textContent = pad2(parts.hours);
            const minutesNum = countdownEl.querySelector('[data-unit="minutes"] .stygian-countdown-num');
            if (minutesNum) minutesNum.textContent = pad2(parts.minutes);
            const secondsNum = countdownEl.querySelector('[data-unit="seconds"] .stygian-countdown-num');
            if (secondsNum) secondsNum.textContent = pad2(parts.seconds);
        });

        if (shouldReload) {
            if (dashStygianCountdownInterval) {
                clearInterval(dashStygianCountdownInterval);
                dashStygianCountdownInterval = null;
            }
            if (typeof window.renderHome === 'function') {
                window.renderHome();
            }
        }
    };

    if (document.querySelector('.stygian-countdown-grid[data-start-utc-ms]')) {
        updateStygianCountdown();
        dashStygianCountdownInterval = setInterval(updateStygianCountdown, 1000);
    }

    // 8. Helpers globaux conservés
    window.toggleServerQuickMenu = function (e) {
        e.stopPropagation();
        const m = document.getElementById('server-quick-menu');
        if (m) m.classList.toggle('show');
    };

    window.switchServerManual = function (serverKey) {
        setForcedServer(serverKey);
        if (typeof window.renderHome === 'function') {
            window.renderHome();
        }
    };

    window.openRoadmapFromHome = function (targetUid, family = null) {
        if (family) {
            setRoadmapFamilyState(family);
        }
        const hasLoadedTarget = window.globalPersoData && window.globalPersoData.length > 0
            && (!targetUid || String(window.globalPersoUid) === String(targetUid));
        if (typeof window.showAccountRoadmap === 'function' && hasLoadedTarget) {
            window.showAccountRoadmap();
        } else if (targetUid) {
            const inp = document.getElementById('uidInput');
            if (inp) inp.value = targetUid;
            if (typeof window.fetchUserData === 'function') {
                window.fetchUserData().then(() => {
                    setTimeout(() => {
                        if (family) setRoadmapFamilyState(family);
                        if (typeof window.showAccountRoadmap === 'function') window.showAccountRoadmap();
                    }, 400);
                });
            }
        }
    };
}
