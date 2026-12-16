// src/components/home/HomeDashboard.js
// Rendu modulaire de la page d'accueil moderne (Tableau de bord 2 colonnes)

import { t, LANG } from '../../scripts/i18n.js';
import { escapeHtml } from '../../scripts/utils/html.js';
import {
    renderStygianBadgeHtml,
    renderTheaterBadgeHtml,
    renderAbyssBadgeHtml,
    renderEndgameBadgesRow
} from '../profile/endgameBadges.js';
import { getRoadmapFocusChar } from '../../stores/appStore.js';
import { getWeeklyFarmingSchedule, getLocalizedItemName, calculateCharacterAscensionCost } from '../roadmap/farmingEngine.js';
import {
    getItemIconHtml,
    renderMaterialPill
} from '../roadmap/DailyFarmingRoadmap.js';
import {
    calculateDomainRankings,
    renderDomainSplitIcon,
    getLocalizedSetName,
    getSetIcon
} from '../roadmap/DomainPlanner.js';
import ARTIFACT_DOMAINS from '../../data/artifact_domains.json';
import FARMING_DOMAINS from '../../data/farming_domains.json';
import {
    detectActiveServer,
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
const ENKA_CDN = 'https://enka.network/ui/';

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
let dashDotsFadeObserver = null;

/**
 * Formate une durée de compte à rebours pour les lecteurs d'écran via Intl.DurationFormat
 * (avec repli textuel pour les navigateurs plus anciens).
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

/**
 * Formate la date/heure locale d'ouverture de la prochaine rotation du Carnage Chtonien.
 */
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

/**
 * Rendu de la bannière de compte à rebours lorsque la prochaine rotation du Carnage
 * Chtonien n'est pas encore ouverte (ex : première semaine d'un patch).
 */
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

/**
 * Rendu du badge de compte à rebours avant le reset quotidien (04:00 heure serveur).
 */
function renderDailyResetBadge(resetInfo, serverKey, dayIdx) {
    const serverInfo = SERVERS[serverKey] || SERVERS.EU;
    const isResetSoon = resetInfo.totalMs > 0 && resetInfo.totalMs < (3 * 3600 * 1000);
    const color = isResetSoon ? 'var(--status-warning)' : 'var(--text-muted)';

    return `
        <span id="dash-reset-timer"
              data-server="${serverInfo.id}"
              data-game-day="${dayIdx}"
              title="${t('home.dailyResetTooltip', serverInfo.name)}"
              style="font-size:11px; color:${color}; display:inline-flex; align-items:center; gap:4px; white-space:nowrap; font-variant-numeric:tabular-nums;">
            <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0; opacity:0.85;">
                <circle cx="12" cy="12" r="10"></circle>
                <polyline points="12 6 12 12 16 14"></polyline>
            </svg>
            <span class="dash-reset-timer-text">${t('home.dailyResetIn', resetInfo.hours, resetInfo.minutes)}</span>
        </span>
    `;
}

function formatMora(num) {
    if (!num) return '0';
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return Math.round(num / 1000) + 'k';
    return num.toLocaleString();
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

let reactionGradientSeq = 0;

/**
 * Génère le tag HTML pour une icône d'élément.
 */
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

    // Remplacement des balises d'éléments {element} et de réactions {el1+el2} / {el1/el2}
    const renderedText = textRaw.replace(/\{(\w+)(?:\s*[+/]\s*(\w+))?\}/g, (match, el1, el2) => {
        if (el2) {
            return elementReactionIconHtml(el1, el2, 16, lang);
        }
        return elementIconHtml(el1.toLowerCase(), 13);
    });

    const tooltipText = escapeHtml(textRaw.replace(/\{(\w+)(?:\s*[+/]\s*(\w+))?\}/g, (match, el1, el2) => {
        if (el2) {
            return `${formatElemName(el1)} + ${formatElemName(el2)}`;
        }
        return formatElemName(el1);
    }));

    return `
        <span class="stygian-tip-pill ${isGood ? 'good' : 'bad'}" title="${tooltipText}" style="display:inline-flex; font-weight:normal; align-items:center; gap:5px; backdrop-filter:blur(4px); border-radius:999px; padding:2px 7px; font-size:10px; color:var(--text-always-white); line-height:1.2; max-width:100%; box-sizing:border-box; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
            <img src="${iconSrc}" alt="" style="width:13px; height:13px; object-fit:contain; flex-shrink:0;">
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
                ${boss.elements.map(el => elementIconHtml(el, 14)).join('')}
            </div>
        `;
    }
    return '';
}

/**
 * Rendu compact et calibré (hauteur uniforme) d'une carte de personnage pour le carrousel de l'accueil.
 * Organisé en 3 rangées horizontales stables pour éliminer tout décalage vertical (layout shift).
 */
function renderDashboardCharacterCard(charData, targetUid = null) {
    const rot = charData.bookRotation;
    const items = rot?.items || {};
    const cost = charData.totalCost || {};
    const hasLocked = charData.hasLockedTalents;

    // 1. Puces horizontales des aptitudes cibles
    const talentChipsHtml = (charData.talentGaps || []).map(gap => {
        const isLocked = gap.isLocked;
        const titleAttr = isLocked
            ? `${gap.talentLabel} : ${t('ui.char.level', gap.currentLvl)} ➔ ${t('ui.char.level', gap.targetLvl)} (${t('roadmap.farming.ascensionRequiredShort', gap.requiredAsc)})`
            : `${gap.talentLabel} : ${t('ui.char.level', gap.currentLvl)} ➔ ${t('ui.char.level', gap.targetLvl)}`;

        const chipBg = isLocked ? 'var(--status-info-bg)' : 'var(--shadow-subtle)';
        const chipBorder = isLocked ? '1px solid color-mix(in srgb, var(--status-info) 40%, transparent)' : '1px solid transparent';
        const targetColor = isLocked ? 'var(--status-info)' : 'var(--status-success)';

        return `
            <div style="display:inline-flex; align-items:center; gap:5px; background:${chipBg}; border:${chipBorder}; padding:2px 7px; border-radius:5px; font-size:11px; white-space:nowrap; flex-shrink:0;" title="${titleAttr}">
                ${gap.talentIcon ? `<img src="${gap.talentIcon}" alt="" style="width:14px; height:14px; object-fit:contain; border-radius:3px;">` : ''}
                <span style="color:var(--text-grey); font-size:10px;">${gap.currentLvl}</span>
                <span style="color:var(--text-grey); font-size:9px;">➔</span>
                <span style="color:${targetColor}; font-weight:normal; font-size:11px;">${gap.targetLvl}</span>
            </div>
        `;
    }).join('');

    // 2. Puces de pré-farming intégrées dans la ligne des matériaux si nécessaire
    const prefarmingPillsHtml = hasLocked ? `
        ${(charData.worldBoss?.icon && charData.ascensionCost?.boss > 0) ? `
            <div style="display:inline-flex; align-items:center; gap:4px; background:var(--status-info-bg); border:1px solid color-mix(in srgb, var(--status-info) 40%, transparent); padding:2px 6px 2px 4px; border-radius:5px; flex-shrink:0;" title="${t('roadmap.farming.toUnlockAscendWith')} : ${getLocalizedItemName(charData.worldBoss.name)} (${charData.ascensionCost.boss})">
                ${getItemIconHtml(charData.worldBoss.icon, getLocalizedItemName(charData.worldBoss.name), 'width:18px; height:18px; object-fit:contain; flex-shrink:0;')}
                <span style="font-size:11px; color:var(--status-info); font-weight:normal; line-height:1;">${charData.ascensionCost.boss}</span>
            </div>
        ` : ''}
        ${(charData.specialty?.icon && charData.ascensionCost?.specialty > 0) ? `
            <div style="display:inline-flex; align-items:center; gap:4px; background:var(--status-info-bg); border:1px solid color-mix(in srgb, var(--status-info) 40%, transparent); padding:2px 6px 2px 4px; border-radius:5px; flex-shrink:0;" title="${t('roadmap.farming.toUnlockAscendWith')} : ${getLocalizedItemName(charData.specialty.name)} (${charData.ascensionCost.specialty})">
                ${getItemIconHtml(charData.specialty.icon, getLocalizedItemName(charData.specialty.name), 'width:18px; height:18px; object-fit:contain; flex-shrink:0;')}
                <span style="font-size:11px; color:var(--status-info); font-weight:normal; line-height:1;">${charData.ascensionCost.specialty}</span>
            </div>
        ` : ''}
    ` : '';

    return `
        <div onclick="openRoadmapFromHome('${targetUid || ''}')" style="background:var(--shadow-subtle); border-radius:8px; padding:8px 10px; display:flex; flex-direction:column; gap:8px; min-height:124px; box-sizing:border-box; justify-content:space-between; cursor:pointer;" title="${t('home.openRoadmap')}">
            <!-- Rangée 1 : En-tête Personnage avec infos sous le nom -->
            <div style="display:flex; align-items:center; gap:10px; min-width:0;">
                <img src="${charData.charAvatar}" alt="${charData.charNom}" style="width:38px; height:38px; border-radius:6px; background:var(--shadow-subtle); object-fit:cover; flex-shrink:0;">
                <div style="min-width:0; display:flex; flex-direction:column; gap:2px;">
                    <div style="display:flex; align-items:center; gap:6px; min-width:0; flex-wrap:wrap;">
                        <span style="font-size:13px; font-weight:normal; color:var(--text-primary); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${charData.charNom}</span>
                        ${charData.isFocus ? `<span style="font-size:9px; background:var(--accent-blue); color:#fff; padding:1px 5px; border-radius:4px; font-weight:normal; text-transform:uppercase;">Focus</span>` : ''}
                        ${hasLocked ? `<span style="font-size:9px; background:var(--status-info-bg); color:var(--status-info); padding:1px 6px; border-radius:4px; font-weight:normal; display:inline-flex; align-items:center; gap:3px;" title="${t('roadmap.farming.preFarmingTooltip')} : ${charData.maxRequiredAscLabel || '80/90'}">${t('roadmap.farming.preFarmingBadge')}</span>` : ''}
                    </div>
                    <div style="font-size:11px; color:var(--text-grey); display:flex; align-items:center; gap:5px; margin-top:1px;">
                        <div style="display:inline-flex; align-items:center; gap:4px;">
                            ${getItemIconHtml(items.philosophy?.icon || items.guide?.icon || items.teachings?.icon, getLocalizedItemName(rot?.name), 'width:14px; height:14px; object-fit:contain; flex-shrink:0;')}
                            <span>${getLocalizedItemName(rot?.name)}</span>
                        </div>
                        <span>•</span>
                        <span style="color:var(--status-success); font-weight:normal;">${t('roadmap.farming.resinCount', cost.estimatedResin || 0)}</span>
                    </div>
                </div>
            </div>

            <!-- Rangée 2 : Aptitudes cibles (Alignées horizontalement) -->
            <div style="display:flex; align-items:center; gap:6px; min-height:24px; overflow-x:auto; scrollbar-width:none;">
                ${talentChipsHtml}
            </div>

            <!-- Rangée 3 : Matériaux requis (+ matériaux de pré-farming si verrouillé) -->
            <div style="display:flex; align-items:center; gap:5px; min-height:24px; overflow-x:auto; scrollbar-width:none;">
                ${renderMaterialPill(items.teachings?.icon, cost.teachings, getLocalizedItemName(items.teachings?.name), 'var(--rarity-2)')}
                ${renderMaterialPill(items.guide?.icon, cost.guides, getLocalizedItemName(items.guide?.name), 'var(--rarity-3)')}
                ${renderMaterialPill(items.philosophy?.icon, cost.philosophies, getLocalizedItemName(items.philosophy?.name), 'var(--rarity-4)')}
                ${renderMaterialPill(charData.weeklyBoss?.icon, cost.weeklyBoss, getLocalizedItemName(charData.weeklyBoss?.name), 'var(--rarity-5)')}
                ${cost.crown > 0 ? renderMaterialPill('UI_ItemIcon_104319', cost.crown, t('roadmap.farming.crownOfInsight'), 'var(--rarity-5)') : ''}
                ${cost.mora > 0 ? renderMaterialPill('UI_ItemIcon_202', formatMora(cost.mora), t('roadmap.farming.mora'), 'var(--status-info)') : ''}
                ${prefarmingPillsHtml}
            </div>
        </div>
    `;
}

/**
 * Rendu compact et calibré (hauteur uniforme) d'une carte d'arme pour le carrousel de l'accueil.
 * Organisé avec la même géométrie exacte que la carte de personnage (3 rangées stables).
 */
function renderDashboardWeaponCard(weaponData, targetUid = null) {
    const rot = weaponData.weaponRotation;
    const items = rot?.items || {};
    const cost = weaponData.totalCost || {};
    const repMat = items.gold || items.purple || items.blue || items.green;

    return `
        <div onclick="openRoadmapFromHome('${targetUid || ''}')" style="background:var(--shadow-subtle); border-radius:8px; padding:8px 10px; display:flex; flex-direction:column; gap:8px; min-height:124px; box-sizing:border-box; justify-content:space-between; cursor:pointer;" title="${t('home.openRoadmap')}">
            <!-- Rangée 1 : En-tête Arme avec infos sous le nom -->
            <div style="display:flex; align-items:center; gap:10px; min-width:0;">
                <img src="${weaponData.weaponIcon}" alt="${weaponData.weaponName}" style="width:38px; height:38px; border-radius:6px; background:var(--shadow-subtle); object-fit:contain; flex-shrink:0;">
                <div style="min-width:0; display:flex; flex-direction:column; gap:2px;">
                    <div style="display:flex; align-items:center; gap:6px; min-width:0; flex-wrap:wrap;">
                        <span style="font-size:13px; font-weight:normal; color:var(--text-primary); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${weaponData.weaponName}</span>
                        <span style="font-size:10px; color:var(--rarity-5); font-weight:normal;">${weaponData.rarity}★</span>
                        ${weaponData.isFocus ? `<span style="font-size:9px; background:var(--accent-blue); color:#fff; padding:1px 5px; border-radius:4px; font-weight:normal; text-transform:uppercase;">Focus</span>` : ''}
                    </div>
                    <div style="font-size:11px; color:var(--text-grey); display:flex; align-items:center; gap:5px; margin-top:1px; flex-wrap:wrap;">
                        ${weaponData.charNom ? `
                            <div style="display:inline-flex; align-items:center; gap:4px;">
                                ${weaponData.charAvatar ? `<img src="${weaponData.charAvatar}" alt="" style="width:14px; height:14px; border-radius:50%; object-fit:cover;">` : ''}
                                <span>${weaponData.charNom}</span>
                            </div>
                            <span>•</span>
                        ` : ''}
                        <div style="display:inline-flex; align-items:center; gap:4px;">
                            ${repMat?.icon ? getItemIconHtml(repMat.icon, getLocalizedItemName(rot?.name), 'width:14px; height:14px; object-fit:contain; flex-shrink:0;') : ''}
                            <span>${getLocalizedItemName(rot?.name)}</span>
                        </div>
                        <span>•</span>
                        <span style="color:var(--status-success); font-weight:normal;">${t('roadmap.farming.resinCount', cost.estimatedResin || 0)}</span>
                    </div>
                </div>
            </div>

            <!-- Rangée 2 : Objectif de niveau (Même hauteur que les aptitudes) -->
            <div style="display:flex; align-items:center; gap:6px; min-height:24px; overflow-x:auto; scrollbar-width:none;">
                <div style="display:inline-flex; align-items:center; gap:6px; background:var(--shadow-subtle); padding:2px 7px; border-radius:5px; font-size:11px; white-space:nowrap; flex-shrink:0;">
                    <span style="color:var(--text-grey); font-size:10px;">${t('roadmap.farming.weaponElevation')}</span>
                    <span style="color:var(--text-grey); font-size:10px;">${t('ui.char.level', weaponData.currentLvl)} (${weaponData.currentAsc}★)</span>
                    <span style="color:var(--text-grey); font-size:9px;">➔</span>
                    <span style="color:var(--status-success); font-weight:normal; font-size:11px;">${t('ui.char.level', weaponData.targetLvl)} (${weaponData.targetAsc}★)</span>
                </div>
            </div>

            <!-- Rangée 3 : Matériaux requis -->
            <div style="display:flex; align-items:center; gap:5px; min-height:24px; overflow-x:auto; scrollbar-width:none;">
                ${renderMaterialPill(items.green?.icon, cost.green, getLocalizedItemName(items.green?.name), 'var(--rarity-2)')}
                ${renderMaterialPill(items.blue?.icon, cost.blue, getLocalizedItemName(items.blue?.name), 'var(--rarity-3)')}
                ${renderMaterialPill(items.purple?.icon, cost.purple, getLocalizedItemName(items.purple?.name), 'var(--rarity-4)')}
                ${renderMaterialPill(items.gold?.icon, cost.gold, getLocalizedItemName(items.gold?.name), 'var(--rarity-5)')}
                ${cost.mora > 0 ? renderMaterialPill('UI_ItemIcon_202', formatMora(cost.mora), t('roadmap.farming.mora'), 'var(--status-info)') : ''}
            </div>
        </div>
    `;
}

/**
 * Rendu compact et calibré (hauteur uniforme 124px) d'une carte d'élévation de personnage pour le carrousel.
 * 3 rangées stables garantissant 0 layout shift.
 */
function renderDashboardAscensionCard(charData, targetUid = null) {
    const currentLang = (LANG === 'en') ? 'en' : 'fr';
    const ascCost = charData.recommendedAscensionCost || charData.fullAscensionCost || charData.ascensionCost || (typeof calculateCharacterAscensionCost === 'function' ? calculateCharacterAscensionCost(charData.currentAsc || 0, charData.targetAsc || 6) : null);
    const bossCount = ascCost?.boss || 0;
    const specCount = ascCost?.specialty || 0;
    const moraCount = ascCost?.mora || 0;

    return `
        <div onclick="openRoadmapFromHome('${targetUid || ''}')" style="background:var(--shadow-subtle); border-radius:8px; padding:8px 10px; display:flex; flex-direction:column; gap:8px; min-height:124px; box-sizing:border-box; justify-content:space-between; cursor:pointer;" title="${t('home.openRoadmap')}">
            <!-- Rangée 1 : En-tête Personnage avec nom et badges -->
            <div style="display:flex; align-items:center; gap:10px; min-width:0;">
                <img src="${charData.charAvatar}" alt="${charData.charNom}" style="width:38px; height:38px; border-radius:6px; background:var(--shadow-subtle); object-fit:cover; flex-shrink:0;">
                <div style="min-width:0; display:flex; flex-direction:column; gap:2px;">
                    <div style="display:flex; align-items:center; gap:6px; min-width:0; flex-wrap:wrap;">
                        <span style="font-size:13px; font-weight:normal; color:var(--text-primary); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${charData.charNom}</span>
                        ${charData.isFocus ? `<span style="font-size:9px; background:var(--accent-blue); color:#fff; padding:1px 5px; border-radius:4px; font-weight:normal; text-transform:uppercase;">Focus</span>` : ''}
                        <span style="font-size:9px; background:var(--status-info-bg); color:var(--status-info); padding:1px 6px; border-radius:4px; font-weight:normal;">
                            ${t('roadmap.farming.ascensionMaterialsBadge')}
                        </span>
                    </div>
                    <div style="font-size:11px; color:var(--text-grey); display:flex; align-items:center; gap:5px; margin-top:1px;">
                        ${charData.worldBoss?.icon ? getItemIconHtml(charData.worldBoss.icon, getLocalizedItemName(charData.worldBoss.name), 'width:14px; height:14px; object-fit:contain; flex-shrink:0;') : ''}
                        <span style="color:var(--text-grey); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                            ${getLocalizedItemName(charData.worldBoss?.name) || t('home.worldBossAndSpecialty')}
                        </span>
                    </div>
                </div>
            </div>

            <!-- Rangée 2 : Objectif de niveau / palier d'élévation -->
            <div style="display:flex; align-items:center; gap:6px; min-height:24px; overflow-x:auto; scrollbar-width:none;">
                <div style="display:inline-flex; align-items:center; gap:6px; background:var(--shadow-subtle); padding:2px 7px; border-radius:5px; font-size:11px; white-space:nowrap; flex-shrink:0;">
                    <span style="color:var(--text-grey); font-size:10px;">${t('ui.char.level', charData.currentLvl || 1)} (${t('roadmap.farming.ascShort', charData.currentAsc || 0)})</span>
                    <span style="color:var(--text-grey); font-size:9px;">➔</span>
                    <span style="color:var(--status-info); font-weight:normal; font-size:11px;">${t('ui.char.level', charData.targetLvlLabel || '80/90')} (${t('roadmap.farming.ascShort', charData.targetAsc || 6)})</span>
                </div>
            </div>

            <!-- Rangée 3 : Matériaux requis (Boss + Spécialité + Moras) -->
            <div style="display:flex; align-items:center; gap:5px; min-height:24px; overflow-x:auto; scrollbar-width:none;">
                ${charData.worldBoss?.icon ? renderMaterialPill(charData.worldBoss.icon, bossCount > 0 ? bossCount : '', getLocalizedItemName(charData.worldBoss.name), 'var(--rarity-5)') : ''}
                ${charData.specialty?.icon ? renderMaterialPill(charData.specialty.icon, specCount > 0 ? specCount : '', getLocalizedItemName(charData.specialty.name), 'var(--rarity-3)') : ''}
                ${moraCount > 0 ? renderMaterialPill('UI_ItemIcon_202', formatMora(moraCount), t('roadmap.farming.mora'), 'var(--status-info)') : ''}
            </div>
        </div>
    `;
}

/**
 * Rendu compact et calibré (hauteur uniforme 124px) de la slide recommandation d'artéfacts
 * pour les journées libres lorsqu'aucun personnage n'a de besoins d'élévation ou de donjons.
 * Style neutre standard (var(--shadow-subtle)).
 */
function renderDashboardFreeDayArtifactSlide(topDomain, currentLang, isFallback = false, targetUid = null) {
    const splitIconHtml = renderDomainSplitIcon(topDomain.set1?.icon, topDomain.set2?.icon, topDomain.set1?.name, topDomain.set2?.name, 30);

    const domainHeaderHtml = `
        <div style="display:flex; align-items:center; gap:12px; min-width:0; margin-bottom:4px;">
            <div style="display:inline-flex; align-items:center; gap:3px; border-radius:6px; flex-shrink:0;">
                ${splitIconHtml || `<img src="/assets/simulator/icons/icon_artifacts.svg" style="width:30px; height:30px; object-fit:contain;" alt="">`}
            </div>
            <div style="display:flex; flex-direction:column; gap:2px; min-width:0;">
                <span style="font-size:14px; font-weight:normal; color:var(--text-always-white); line-height:1.2; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                    ${topDomain.domainName}
                </span>
                <span style="font-size:11px; color:var(--text-grey); line-height:1.2; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                    ${topDomain.regionName ? `${topDomain.regionName} • ` : ''}${t('roadmap.farming.freeDayBadge')}
                </span>
            </div>
        </div>
    `;

    // Récupérer les bénéficiaires uniques parmi les deux sets
    const beneficiaries = [];
    const seen = new Set();
    [...(topDomain.set1?.chars || []), ...(topDomain.set2?.chars || [])].forEach(c => {
        const id = c.perso?.id || c.perso?.nom;
        if (id && !seen.has(id)) {
            seen.add(id);
            beneficiaries.push(c);
        }
    });

    const bothSetsUseful = topDomain.bothSetsUseful;

    return `
        ${domainHeaderHtml}
        <div onclick="openRoadmapFromHome('${targetUid || ''}')" style="background:var(--shadow-subtle); border-radius:8px; padding:8px 10px; display:flex; flex-direction:column; gap:8px; min-height:124px; box-sizing:border-box; justify-content:space-between; cursor:pointer;" title="${t('home.openRoadmap')}">
            <!-- Rangée 1 : En-tête Recommandation + Badges -->
            <div style="display:flex; flex-direction:column; gap:3px; min-width:0;">
                <div style="display:flex; align-items:center; gap:6px; min-width:0; flex-wrap:wrap;">
                    <span style="font-size:13px; font-weight:normal; color:var(--text-primary); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                        ${t('home.recommendedArtifactDomain')}
                    </span>
                    ${bothSetsUseful ? `
                        <span style="font-size:9px; background:var(--status-success-bg); color:var(--status-success); padding:1px 5px; border-radius:4px; font-weight:normal; white-space:nowrap;">
                            ${t('home.dualValue')}
                        </span>
                    ` : ''}
                </div>
                <div style="font-size:11px; color:var(--text-grey); display:flex; align-items:center; gap:5px; margin-top:1px;">
                    <span style="color:var(--text-grey); font-weight:normal;">
                        ${t('home.freeDayArtifactDesc')}
                    </span>
                </div>
            </div>

            <!-- Rangée 2 : Personnages bénéficiaires (ou indication dernier donjon si aucun) -->
            <div style="display:flex; align-items:center; gap:6px; min-height:24px; overflow-x:auto; scrollbar-width:none;">
                ${beneficiaries.length > 0 ? `
                    <span style="font-size:11px; color:var(--text-grey); flex-shrink:0;">
                        ${currentLang === 'en' ? 'For :' : 'Pour :'}
                    </span>
                    ${beneficiaries.map(c => `
                        <div style="display:inline-flex; align-items:center; gap:4px; background:var(--shadow-subtle); padding:2px 6px; border-radius:5px; font-size:11px; white-space:nowrap; flex-shrink:0;" title="${c.perso?.nom || ''} (${c.label || ''})">
                            ${c.perso?.image ? `<img src="${c.perso.image}" alt="" style="width:14px; height:14px; border-radius:50%; object-fit:cover; flex-shrink:0;">` : ''}
                            <span style="color:var(--text-primary); font-size:11px;">${c.perso?.nom || ''}</span>
                        </div>
                    `).join('')}
                ` : `
                    <div style="display:inline-flex; align-items:center; gap:6px; font-size:11px; color:var(--text-grey);">
                        <span>${currentLang === 'en' ? 'Latest artifact domain available' : 'Tout dernier donjon disponible'}</span>
                    </div>
                `}
            </div>

            <!-- Rangée 3 : Les deux sets d'artéfacts du donjon -->
            <div style="display:flex; align-items:center; gap:6px; min-height:24px; overflow-x:auto; scrollbar-width:none;">
                ${topDomain.set1?.name ? `
                    <div style="display:inline-flex; align-items:center; gap:5px; background:var(--shadow-subtle); padding:2px 8px; border-radius:5px; font-size:11px; white-space:nowrap; flex-shrink:0;" title="${topDomain.set1.name}">
                        ${topDomain.set1.icon ? `<img src="${topDomain.set1.icon}" alt="" style="width:16px; height:16px; object-fit:contain; flex-shrink:0;">` : ''}
                        <span style="color:var(--text-primary); font-size:11px;">${topDomain.set1.name}</span>
                    </div>
                ` : ''}
                ${topDomain.set2?.name ? `
                    <div style="display:inline-flex; align-items:center; gap:5px; background:var(--shadow-subtle); padding:2px 8px; border-radius:5px; font-size:11px; white-space:nowrap; flex-shrink:0;" title="${topDomain.set2.name}">
                        ${topDomain.set2.icon ? `<img src="${topDomain.set2.icon}" alt="" style="width:16px; height:16px; object-fit:contain; flex-shrink:0;">` : ''}
                        <span style="color:var(--text-primary); font-size:11px;">${topDomain.set2.name}</span>
                    </div>
                ` : ''}
            </div>
        </div>
    `;
}

/**
 * Rendu compact et calibré (hauteur uniforme) de la slide recommandation d'artéfacts
 * pendant la période du bonus Carnage Chtonien (+1 artéfact / 120 résines).
 */
function renderDashboardStygianSlide(topDomain, cycles, currentLang, isFallback = false, targetUid = null) {
    const splitIconHtml = renderDomainSplitIcon(topDomain.set1?.icon, topDomain.set2?.icon, topDomain.set1?.name, topDomain.set2?.name, 30);

    const domainHeaderHtml = `
        <div style="display:flex; align-items:center; gap:12px; min-width:0; margin-bottom:4px;">
            <div style="display:inline-flex; align-items:center; gap:3px; border-radius:6px; flex-shrink:0;">
                ${splitIconHtml || `<img src="/assets/endgame/disturbance_outbreak.png" style="width:30px; height:30px; object-fit:contain;" alt="">`}
            </div>
            <div style="display:flex; flex-direction:column; gap:2px; min-width:0;">
                <span style="font-size:14px; font-weight:normal; color:var(--text-always-white); line-height:1.2; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                    ${topDomain.domainName}
                </span>
                <span style="font-size:11px; color:var(--text-grey); line-height:1.2; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                    ${t('home.stygianOnslaught')}
                </span>
            </div>
        </div>
    `;

    // Récupérer les bénéficiaires uniques parmi les deux sets
    const beneficiaries = [];
    const seen = new Set();
    [...(topDomain.set1?.chars || []), ...(topDomain.set2?.chars || [])].forEach(c => {
        const id = c.perso?.id || c.perso?.nom;
        if (id && !seen.has(id)) {
            seen.add(id);
            beneficiaries.push(c);
        }
    });

    const bothSetsUseful = topDomain.bothSetsUseful;

    return `
        ${domainHeaderHtml}
        <div onclick="openRoadmapFromHome('${targetUid || ''}')" style="background:rgba(139, 45, 139, 0.4); border-radius:8px; padding:8px 10px; display:flex; flex-direction:column; gap:8px; min-height:124px; box-sizing:border-box; justify-content:space-between; cursor:pointer;" title="${t('home.openRoadmap')}">
            <!-- Rangée 1 : En-tête Carnage + Badges + Bonus temps -->
            <div style="display:flex; align-items:center; gap:10px; min-width:0;">
                <img src="/assets/endgame/disturbance_outbreak.png" alt="Carnage Chtonien" style="width:38px; height:38px; object-fit:contain; flex-shrink:0; background:var(--shadow-subtle); border-radius:6px; padding:3px; box-sizing:border-box;">
                <div style="min-width:0; display:flex; flex-direction:column; gap:2px;">
                    <div style="display:flex; align-items:center; gap:6px; min-width:0; flex-wrap:wrap;">
                        <span style="font-size:13px; font-weight:normal; color:var(--text-primary); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                            ${currentLang === 'en' ? 'Recommended Domain' : 'Donjon d\'artéfacts conseillé'}
                        </span>
                        ${bothSetsUseful ? `
                            <span style="font-size:9px; background:var(--status-success-bg); color:var(--status-success); padding:1px 5px; border-radius:4px; font-weight:normal; white-space:nowrap;">
                                ${currentLang === 'en' ? 'Dual Value' : 'Double rentabilité'}
                            </span>
                        ` : ''}
                    </div>
                    <div style="font-size:11px; color:var(--text-grey); display:flex; align-items:center; gap:5px; margin-top:1px;">
                        <span style="color:var(--text-grey); font-weight:normal;">
                            ${t('home.remainingTime', cycles.stygian.bonusDaysLeft, cycles.stygian.bonusHoursLeft)}
                        </span>
                        <span>•</span>
                        <span style="color:var(--text-grey);">
                            ${t('home.stygianBonusDesc')}
                        </span>
                    </div>
                </div>
            </div>

            <!-- Rangée 2 : Personnages bénéficiaires (ou indication dernier donjon si aucun) -->
            <div style="display:flex; align-items:center; gap:6px; min-height:24px; overflow-x:auto; scrollbar-width:none;">
                ${beneficiaries.length > 0 ? `
                    <span style="font-size:11px; color:var(--text-grey); flex-shrink:0;">
                        ${currentLang === 'en' ? 'For :' : 'Pour :'}
                    </span>
                    ${beneficiaries.map(c => `
                        <div style="display:inline-flex; align-items:center; gap:4px; background:var(--shadow-subtle); padding:2px 6px; border-radius:5px; font-size:11px; white-space:nowrap; flex-shrink:0;" title="${c.perso?.nom || ''} (${c.label || ''})">
                            ${c.perso?.image ? `<img src="${c.perso.image}" alt="" style="width:14px; height:14px; border-radius:50%; object-fit:cover; flex-shrink:0;">` : ''}
                            <span style="color:var(--text-primary); font-size:11px;">${c.perso?.nom || ''}</span>
                        </div>
                    `).join('')}
                ` : `
                    <div style="display:inline-flex; align-items:center; gap:6px; font-size:11px; color:var(--text-grey);">
                        <span>${currentLang === 'en' ? 'Latest artifact domain available' : 'Tout dernier donjon disponible'}</span>
                    </div>
                `}
            </div>

            <!-- Rangée 3 : Les deux sets d'artéfacts du donjon -->
            <div style="display:flex; align-items:center; gap:6px; min-height:24px; overflow-x:auto; scrollbar-width:none;">
                ${topDomain.set1?.name ? `
                    <div style="display:inline-flex; align-items:center; gap:5px; background:var(--shadow-subtle); padding:2px 8px; border-radius:5px; font-size:11px; white-space:nowrap; flex-shrink:0;" title="${topDomain.set1.name}">
                        ${topDomain.set1.icon ? `<img src="${topDomain.set1.icon}" alt="" style="width:16px; height:16px; object-fit:contain; flex-shrink:0;">` : ''}
                        <span style="color:var(--text-primary); font-size:11px;">${topDomain.set1.name}</span>
                    </div>
                ` : ''}
                ${topDomain.set2?.name ? `
                    <div style="display:inline-flex; align-items:center; gap:5px; background:var(--shadow-subtle); padding:2px 8px; border-radius:5px; font-size:11px; white-space:nowrap; flex-shrink:0;" title="${topDomain.set2.name}">
                        ${topDomain.set2.icon ? `<img src="${topDomain.set2.icon}" alt="" style="width:16px; height:16px; object-fit:contain; flex-shrink:0;">` : ''}
                        <span style="color:var(--text-primary); font-size:11px;">${topDomain.set2.name}</span>
                    </div>
                ` : ''}
            </div>
        </div>
    `;
}

/**
 * Construit les diapositives du carrousel de farming pour le jour actif.
 * Format compact et calibré à hauteur stable dédié au tableau de bord.
 */
function buildDailyFarmingSlides(characters = [], activeServer = 'EU', focusCharNom = null, cycles = null, targetUid = null) {
    const currentLang = (LANG === 'en') ? 'en' : 'fr';
    const resolvedFocus = focusCharNom || getRoadmapFocusChar();
    const resolvedCycles = cycles || getEndgameCyclesInfo(activeServer);

    // On passe null comme filtre de focus à getWeeklyFarmingSchedule afin de récupérer TOUS les besoins du jour,
    // puis on priorise le personnage focus en tête des diapositives.
    const schedule = getWeeklyFarmingSchedule(characters, null, 'all', activeServer);
    const dayIdx = schedule.todayIndex;
    const dayData = schedule.scheduleByDay[dayIdx] || schedule.scheduleByDay[1];

    const slides = [];

    // 0. Carte spéciale Recommandation Artéfacts (Carnage Chtonien : +1 artéfact / 120 résines)
    // Insérée en Slide #1 pendant les 10 jours du bonus actif
    if (resolvedCycles?.stygian?.isBonusActive) {
        let topDomain = null;
        let isFallback = false;

        // Évaluation via le Planificateur de Domaines si des personnages sont disponibles
        if (characters && characters.length > 0) {
            const domainRankings = calculateDomainRankings(characters, resolvedFocus, 'priorities');
            if (domainRankings && domainRankings.length > 0) {
                topDomain = domainRankings[0];
            }
        }

        // Si aucun besoin spécifique ou vitrine vide, fallback sur le tout dernier donjon sorti
        if (!topDomain && ARTIFACT_DOMAINS && ARTIFACT_DOMAINS.length > 0) {
            isFallback = true;
            const lastDom = ARTIFACT_DOMAINS[ARTIFACT_DOMAINS.length - 1];
            const set1Key = lastDom.sets[0];
            const set2Key = lastDom.sets[1];
            topDomain = {
                domain: lastDom,
                domainName: lastDom.name[currentLang] || lastDom.name['fr'] || lastDom.name['en'] || lastDom.id,
                regionName: lastDom.region[currentLang] || lastDom.region['fr'] || lastDom.region['en'] || '',
                set1: { key: set1Key, name: getLocalizedSetName(set1Key, characters), icon: getSetIcon(set1Key, characters), chars: [] },
                set2: { key: set2Key, name: getLocalizedSetName(set2Key, characters), icon: getSetIcon(set2Key, characters), chars: [] },
                bothSetsUseful: false,
                efficiencyKey: 'veryHigh'
            };
        }

        if (topDomain) {
            slides.push({
                type: 'stygian-artifact',
                html: renderDashboardStygianSlide(topDomain, resolvedCycles, currentLang, isFallback, targetUid)
            });
        }
    }

    // 1. Personnages ayant des besoins d'aptitudes aujourd'hui
    if (dayData && dayData.characters && dayData.characters.length > 0) {
        // Taguer isFocus et mettre les personnages Focus en tête
        const charList = dayData.characters.map(c => ({
            ...c,
            isFocus: resolvedFocus ? (c.charNom === resolvedFocus) : false
        }));
        charList.sort((a, b) => (b.isFocus ? 1 : 0) - (a.isFocus ? 1 : 0));

        charList.forEach(char => {
            const rot = char.bookRotation;
            const items = rot?.items || {};

            const domainHeaderHtml = `
                <div style="display:flex; align-items:center; gap:12px; min-width:0; margin-bottom:4px;">
                    <div style="display:inline-flex; align-items:center; gap:3px; background:var(--shadow-subtle); border-radius:6px; padding:3px 6px; flex-shrink:0;">
                        ${getItemIconHtml(items.teachings?.icon, getLocalizedItemName(items.teachings?.name), 'width:24px; height:24px; object-fit:contain;')}
                        ${getItemIconHtml(items.guide?.icon, getLocalizedItemName(items.guide?.name), 'width:24px; height:24px; object-fit:contain;')}
                        ${getItemIconHtml(items.philosophy?.icon, getLocalizedItemName(items.philosophy?.name), 'width:24px; height:24px; object-fit:contain;')}
                    </div>
                    <div style="display:flex; flex-direction:column; gap:2px; min-width:0;">
                        <span style="font-size:14px; font-weight:normal; color:var(--text-always-white); line-height:1.2; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                            ${getLocalizedItemName(rot?.name)}
                        </span>
                        <span style="font-size:11px; color:var(--text-grey); line-height:1.2; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                            ${getLocalizedItemName(rot?.domainName)} • ${getLocalizedItemName(rot?.region)}
                        </span>
                    </div>
                </div>
            `;

            slides.push({
                type: 'character',
                html: `
                    ${domainHeaderHtml}
                    ${renderDashboardCharacterCard(char, targetUid)}
                `
            });
        });
    }

    // 2. Armes ayant des besoins d'élévation aujourd'hui
    if (dayData && dayData.weapons && dayData.weapons.length > 0) {
        const weaponList = dayData.weapons.map(w => ({
            ...w,
            isFocus: resolvedFocus ? (w.charNom === resolvedFocus) : false
        }));
        weaponList.sort((a, b) => (b.isFocus ? 1 : 0) - (a.isFocus ? 1 : 0));

        weaponList.forEach(w => {
            const rot = w.weaponRotation;
            const items = rot?.items || {};

            const domainHeaderHtml = `
                <div style="display:flex; align-items:center; gap:12px; min-width:0; margin-bottom:4px;">
                    <div style="display:inline-flex; align-items:center; gap:3px; background:var(--shadow-subtle); border-radius:6px; padding:3px 6px; flex-shrink:0;">
                        ${getItemIconHtml(items.green?.icon, getLocalizedItemName(items.green?.name), 'width:24px; height:24px; object-fit:contain;')}
                        ${getItemIconHtml(items.blue?.icon, getLocalizedItemName(items.blue?.name), 'width:24px; height:24px; object-fit:contain;')}
                        ${getItemIconHtml(items.purple?.icon, getLocalizedItemName(items.purple?.name), 'width:24px; height:24px; object-fit:contain;')}
                        ${getItemIconHtml(items.gold?.icon, getLocalizedItemName(items.gold?.name), 'width:24px; height:24px; object-fit:contain;')}
                    </div>
                    <div style="display:flex; flex-direction:column; gap:2px; min-width:0;">
                        <span style="font-size:14px; font-weight:normal; color:var(--text-always-white); line-height:1.2; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                            ${getLocalizedItemName(rot?.name)}
                        </span>
                        <span style="font-size:11px; color:var(--text-grey); line-height:1.2; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                            ${getLocalizedItemName(rot?.domainName)} • ${getLocalizedItemName(rot?.region)}
                        </span>
                    </div>
                </div>
            `;

            slides.push({
                type: 'weapon',
                html: `
                    ${domainHeaderHtml}
                    ${renderDashboardWeaponCard(w, targetUid)}
                `
            });
        });
    }

    // 3. Journée libre : si aucun besoin de personnage/arme enregistré pour aujourd'hui
    const hasCharOrWeaponNeeds = slides.some(s => s.type === 'character' || s.type === 'weapon');
    if (!hasCharOrWeaponNeeds) {
        // A. Personnages nécessitant une élévation de niveau / boss mondial (Option A : 1 slide par personnage)
        const charactersNeedingAscension = schedule?.charactersNeedingAscension || [];
        if (charactersNeedingAscension.length > 0) {
            const sortedAscChars = charactersNeedingAscension.map(c => ({
                ...c,
                isFocus: resolvedFocus ? (c.charNom === resolvedFocus) : false
            }));
            sortedAscChars.sort((a, b) => (b.isFocus ? 1 : 0) - (a.isFocus ? 1 : 0));

            sortedAscChars.forEach(char => {
                const domainHeaderHtml = `
                    <div style="display:flex; align-items:center; gap:12px; min-width:0; margin-bottom:4px;">
                        <div style="display:inline-flex; align-items:center; gap:3px; background:var(--shadow-subtle); border-radius:6px; padding:3px 6px; flex-shrink:0;">
                            ${char.worldBoss?.icon ? getItemIconHtml(char.worldBoss.icon, getLocalizedItemName(char.worldBoss.name), 'width:24px; height:24px; object-fit:contain;') : ''}
                            ${char.specialty?.icon ? getItemIconHtml(char.specialty.icon, getLocalizedItemName(char.specialty.name), 'width:24px; height:24px; object-fit:contain;') : ''}
                        </div>
                        <div style="display:flex; flex-direction:column; gap:2px; min-width:0;">
                            <span style="font-size:14px; font-weight:normal; color:var(--text-always-white); line-height:1.2; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                                ${getLocalizedItemName(char.worldBoss?.name) || t('roadmap.farming.ascensionMaterialsBadge')}
                            </span>
                            <span style="font-size:11px; color:var(--text-grey); line-height:1.2; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                                ${t('roadmap.farming.freeDayBadge')} • ${t('home.worldBossAndSpecialty')}
                            </span>
                        </div>
                    </div>
                `;

                slides.push({
                    type: 'ascension',
                    html: `
                        ${domainHeaderHtml}
                        ${renderDashboardAscensionCard(char, targetUid)}
                    `
                });
            });
        }

        // B. Recommandation intelligente du donjon d'artéfacts le plus rentable en alternative (ou en carte unique si 0 élévation)
        // Vérification anti-doublon stricte : ajoutée uniquement si aucune carte d'artéfacts n'est déjà présente (Carnage ou autre)
        const hasArtifactSlideAlready = slides.some(s => s.type === 'stygian-artifact' || s.type === 'freeday-artifact');
        if (!hasArtifactSlideAlready) {
            let topDomain = null;
            let isFallback = false;

            if (characters && characters.length > 0) {
                const domainRankings = calculateDomainRankings(characters, resolvedFocus, 'priorities');
                if (domainRankings && domainRankings.length > 0) {
                    topDomain = domainRankings[0];
                }
            }

            if (!topDomain && ARTIFACT_DOMAINS && ARTIFACT_DOMAINS.length > 0) {
                isFallback = true;
                const lastDom = ARTIFACT_DOMAINS[ARTIFACT_DOMAINS.length - 1];
                const set1Key = lastDom.sets[0];
                const set2Key = lastDom.sets[1];
                topDomain = {
                    domain: lastDom,
                    domainName: lastDom.name[currentLang] || lastDom.name['fr'] || lastDom.name['en'] || lastDom.id,
                    regionName: lastDom.region[currentLang] || lastDom.region['fr'] || lastDom.region['en'] || '',
                    set1: { key: set1Key, name: getLocalizedSetName(set1Key, characters), icon: getSetIcon(set1Key, characters), chars: [] },
                    set2: { key: set2Key, name: getLocalizedSetName(set2Key, characters), icon: getSetIcon(set2Key, characters), chars: [] },
                    bothSetsUseful: false,
                    efficiencyKey: 'veryHigh'
                };
            }

            if (topDomain) {
                slides.push({
                    type: 'freeday-artifact',
                    html: renderDashboardFreeDayArtifactSlide(topDomain, currentLang, isFallback, targetUid)
                });
            }
        }
    }

    // 4. Fallback ultime : si aucune slide n'a pu être générée (ex. vitrine complètement vide)
    if (slides.length === 0) {
        FARMING_DOMAINS.forEach(dom => {
            const matchingRot = (dom.rotations || []).find(r => dayIdx === 0 || (r.days && r.days.includes(dayIdx)));
            if (matchingRot) {
                const rotItems = matchingRot.items || {};
                const isTalent = dom.category === 'talent';
                const domName = getLocalizedItemName(dom.name, currentLang, dom.id);
                const regName = getLocalizedItemName(dom.region, currentLang, '');
                const bookName = (dayIdx === 0)
                    ? (isTalent ? t('roadmap.farming.allBooksAvailable') : t('roadmap.farming.allMaterialsAvailable'))
                    : getLocalizedItemName(matchingRot.name, currentLang, '');

                const previewIconsHtml = isTalent ? `
                    ${getItemIconHtml(rotItems.teachings?.icon, '', 'width:24px; height:24px; object-fit:contain;')}
                    ${getItemIconHtml(rotItems.guide?.icon, '', 'width:24px; height:24px; object-fit:contain;')}
                    ${getItemIconHtml(rotItems.philosophy?.icon, '', 'width:24px; height:24px; object-fit:contain;')}
                ` : `
                    ${getItemIconHtml(rotItems.green?.icon, '', 'width:24px; height:24px; object-fit:contain;')}
                    ${getItemIconHtml(rotItems.blue?.icon, '', 'width:24px; height:24px; object-fit:contain;')}
                    ${getItemIconHtml(rotItems.purple?.icon, '', 'width:24px; height:24px; object-fit:contain;')}
                    ${getItemIconHtml(rotItems.gold?.icon, '', 'width:24px; height:24px; object-fit:contain;')}
                `;

                slides.push({
                    type: 'domain',
                    html: `
                        <div style="display:flex; align-items:center; gap:12px; min-width:0; margin-bottom:4px;">
                            <div style="display:inline-flex; align-items:center; gap:3px; background:var(--shadow-subtle); border-radius:6px; padding:3px 6px; flex-shrink:0;">
                                ${previewIconsHtml}
                            </div>
                            <div style="display:flex; flex-direction:column; gap:2px; min-width:0;">
                                <span style="font-size:14px; font-weight:normal; color:var(--text-always-white); line-height:1.2; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                                    ${bookName}
                                </span>
                                <span style="font-size:11px; color:var(--text-grey); line-height:1.2; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                                    ${domName} • ${regName}
                                </span>
                            </div>
                        </div>
                        <div style="background:var(--shadow-subtle); border-radius:8px; padding:10px; display:flex; flex-direction:column; justify-content:center; gap:8px; min-height:124px; box-sizing:border-box;">
                            <div style="display:flex; align-items:center; justify-content:space-between; gap:10px;">
                                <span style="font-size:13px; color:var(--text-primary);">${isTalent ? t('roadmap.farming.catTalents') : t('roadmap.farming.catWeapons')}</span>
                                <span style="font-size:11px; color:var(--text-grey);">${regName}</span>
                            </div>
                            <span style="font-size:11px; color:var(--text-muted);">
                                ${dayIdx === 0 ? (t('roadmap.farming.freeDaySubtitle') || 'Tous les donjons sont ouverts') : domName}
                            </span>
                        </div>
                    `
                });
            }
        });
    }

    return slides;
}

/**
 * Construit le HTML complet de la page d'accueil moderne.
 */
export function renderHomeDashboardHtml(data) {
    const {
        profiles = [],
        linkedUid = null,
        favoriteUid = null,
        activeServer = 'EU',
        characters = [],
        discordName = ''
    } = data;

    const currentLang = (LANG === 'en') ? 'en' : 'fr';
    const dayIdx = getGenshinDayIndex(activeServer);
    const dayName = getDayName(dayIdx, currentLang);
    const dailyReset = getTimeUntilDailyReset(activeServer);
    const cycles = getEndgameCyclesInfo(activeServer);

    // Résolution du profil mis en vedette (uniquement si un compte Discord est lié ou si un favori a été défini)
    const featuredProfile = (linkedUid && profiles.find(p => String(p.uid) === String(linkedUid)))
        || (favoriteUid && profiles.find(p => String(p.uid) === String(favoriteUid)))
        || null;

    // Profil actif pour les données contextuelles des widgets (Endgame, farming)
    const activeProfile = featuredProfile || profiles[0] || null;

    const focusCharNom = data.focusCharNom || getRoadmapFocusChar();
    const slides = buildDailyFarmingSlides(characters, activeServer, focusCharNom, cycles, activeProfile?.uid);

    // Autres comptes récents (en excluant le compte mis en vedette s'il existe, tout en gardant le favori en tête)
    const remainingProfiles = featuredProfile
        ? profiles.filter(p => String(p.uid) !== String(featuredProfile.uid))
        : profiles;
    const otherProfiles = favoriteUid
        ? [
            ...remainingProfiles.filter(p => String(p.uid) === String(favoriteUid)),
            ...remainingProfiles.filter(p => String(p.uid) !== String(favoriteUid))
        ]
        : remainingProfiles;

    // La région est considérée comme déjà déterminée si l'utilisateur est connecté avec un compte lié ou favori
    const isServerDetermined = Boolean(
        (linkedUid && getServerFromUid(linkedUid)) ||
        (favoriteUid && getServerFromUid(favoriteUid))
    );

    const greetingTitle = discordName
        ? t('home.titleWelcome').replace('{name}', escapeHtml(discordName))
        : t('home.title');

    // ─────────────────────────────────────────────────────────────
    // WIDGET 1 : CARROUSEL « AUJOURD'HUI »
    // ─────────────────────────────────────────────────────────────
    const hasSlides = slides.length > 0;
    const slidesHtml = hasSlides ? slides.map((s, idx) => `
        <div class="dash-farming-slide ${idx === 0 ? 'active' : ''}" data-slide-index="${idx}" style="display: ${idx === 0 ? 'flex' : 'none'}; flex-direction:column; gap:8px;">
            ${s.html}
        </div>
    `).join('') : `
        <div style="color:var(--text-grey); font-size:13px; padding:12px 0;">
            ${t('home.emptyToday')}
        </div>
    `;

    // ─────────────────────────────────────────────────────────────
    // WIDGET 2 : CYCLES ENDGAME (CARNAGE, THÉÂTRE, ABYSSES)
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

    function renderRemainingTimeBadge(daysLeft, hoursLeft, isEndingSoon) {
        if (isEndingSoon) {
            return `
                <span style="font-size:11px; color:var(--status-warning); font-weight:normal; white-space:nowrap; display:inline-flex; align-items:center; gap:4px;">
                    <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="var(--status-warning)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;">
                        <circle cx="12" cy="12" r="10"></circle>
                        <polyline points="12 6 12 12 16 14"></polyline>
                    </svg>
                    ${t('home.remainingTime', daysLeft, hoursLeft)}
                </span>
            `;
        }
        return `
            <span style="font-size:11px; color:var(--text-muted); font-weight:normal; white-space:nowrap; display:inline-flex; align-items:center; gap:4px;">
                ${t('home.remainingTime', daysLeft, hoursLeft)}
            </span>
        `;
    }

    // Détection des modes récemment réinitialisés (< 24h) pour le badge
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

    const endgameWidgetHtml = `
        <div class="dash-widget dash-endgame-widget" style="background:var(--bg-panel); border-radius:8px; padding: 12px; display:flex; flex-direction:column; gap:12px;">
            <div style="display:flex; justify-content:space-between; align-items:center;">
                <h3 style="margin:0; font-size:15px; color:var(--text-primary); font-weight:normal; display:flex; align-items:center; gap:8px; justify-content: space-between; width: 100%;">
                    <span>${t('home.endgameCycles')}</span>
                    ${cycles.hasRecentReset ? `
                        <span class="dynamic-i18n" data-fr="${newBadgeLabelFr}" data-en="${newBadgeLabelEn}" style="background: ${newBadgeBg}; color: var(--text-always-white); border: 1px solid var(--border-subtle); font-family: 'ShinShin', sans-serif; font-size: 10px; padding: 2px 6px; border-radius: 4px; line-height: 1.2; letter-spacing: 0.3px; white-space: nowrap;">
                            ${newBadgeLabel}
                        </span>
                    ` : ''}
                </h3>
            </div>

            <!-- CARTE CARNAGE CHTONIEN -->
            <div style="background:var(--shadow-subtle); border-radius:6px; padding:12px; display:flex; flex-direction:column; gap:10px; position:relative; overflow:hidden;">
                <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                    <div style="display:flex; align-items:center; gap:6px; min-width:0;">
                        <span style="font-size:13px; color:var(--text-primary); font-weight:normal;">${t('home.stygianOnslaught')}</span>
                        ${cycles.stygian.isUpcoming ? `
                            <span class="stygian-upcoming-badge">${t('home.stygianUpcomingBadge')}</span>
                        ` : ''}
                    </div>
                    ${cycles.stygian.isUpcoming ? `
                        <span style="font-size:11px; color:var(--text-muted); font-weight:normal; white-space:nowrap;" title="${t('home.stygianUpcomingTooltip', cycles.serverName)}">
                            ${formatStygianStartDate(cycles.stygian.startUtcMs, currentLang)}
                        </span>
                    ` : cycles.stygian.isEnded ? `
                        <span style="font-size:11px; color:var(--text-muted); font-weight:normal; white-space:nowrap;">
                            ${t('home.stygianEnded')}
                        </span>
                    ` : renderRemainingTimeBadge(cycles.stygian.cycleDaysLeft, cycles.stygian.cycleHoursLeft, isStygianEndingSoon)}
                </div>

                <!-- COMPTE À REBOURS AVANT OUVERTURE (Première semaine d'un patch) -->
                ${cycles.stygian.isUpcoming ? renderStygianUpcomingBanner(cycles.stygian, currentLang, cycles.stygian.bosses.length === 0) : ''}

                <!-- BANNIÈRE BONUS D'ARTÉFACTS (Jours 1 à 10) -->
                ${cycles.stygian.isBonusActive ? `
                    <div style="background: rgba(139, 45, 139, 0.4); border-radius: 6px; padding: 4px 10px 4px 4px; display: flex; align-items: center; justify-content: space-between; gap: 8px;">
                        <div style="display:flex; align-items:center; gap:8px; min-width:0;">
                            <img src="/assets/endgame/disturbance_outbreak.png" alt="" style="width:28px; height:28px; object-fit:contain; flex-shrink:0;">
                            <div style="min-width:0;">
                                <div style="font-size:11px; color:var(--text-always-white); font-weight:normal; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                                    ${t('home.stygianBonusBadge')}
                                </div>
                            </div>
                        </div>
                        <span style="font-size:10px; color:var(--text-always-white); background:rgba(139, 45, 139, 0.6); border: 1px solid var(--border-subtle); padding:1px 6px; border-radius:4px; white-space:nowrap;">
                            ${t('home.remainingTime', cycles.stygian.bonusDaysLeft, cycles.stygian.bonusHoursLeft)}
                        </span>
                    </div>
                ` : ''}

                <!-- LES 3 BOSS EN DUEL AVEC L'IMAGE DU BOSS EN FOND -->
                ${cycles.stygian.bosses.length > 0 ? `
                    <div class="${cycles.stygian.isUpcoming ? 'stygian-boss-grid-upcoming' : (cycles.stygian.isEnded ? 'stygian-boss-grid-ended' : '')}" style="display:flex; justify-content:space-between; gap:8px; margin-top:2px;">
                        ${cycles.stygian.bosses.map(boss => `
                            <div class="stygian-boss-card" style="position:relative; flex:1; min-width:0; border-radius:6px; overflow:hidden; min-height:96px; display:flex; flex-direction:column; justify-content:space-between; align-items:center; padding:8px 6px; text-align:center; box-sizing:border-box;">
                                <!-- IMAGE DE FOND DU BOSS -->
                                <img src="${boss.image || boss.fallbackIcon}" alt="" style="position:absolute; inset:0; width:100%; height:100%; object-fit:cover; pointer-events:none; z-index:0;" onerror="this.style.display='none'">
                                <!-- OVERLAY SOMBRE DÉGRADÉ POUR LA LISIBILITÉ -->
                                <div style="position:absolute; inset:0; background:linear-gradient(180deg, rgba(15, 17, 23, 0.45) 0%, rgba(15, 17, 23, 0.85) 100%); pointer-events:none; z-index:1;"></div>

                                <!-- NOM DU BOSS EN HAUT -->
                                <div style="position:relative; z-index:2; width:100%;">
                                    <span style="font-size:11px; font-weight:normal; color:var(--text-always-white); line-height:1.2; text-shadow:0 1px 4px rgba(0,0,0,0.9); display:block; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${currentLang === 'en' ? boss.nameEn : boss.nameFr}">
                                        ${currentLang === 'en' ? boss.nameEn : boss.nameFr}
                                    </span>
                                </div>

                                <!-- CONSEILS / PILLS EN BAS -->
                                <div style="position:relative; z-index:2; display:flex; flex-direction:row; flex-wrap:wrap; justify-content:center; align-items:center; gap:4px; width:100%; margin-top:6px;">
                                    ${renderBossTips(boss, currentLang)}
                                </div>
                            </div>
                        `).join('')}
                    </div>
                ` : ''}

                ${stygianWidgetBadgeHtml ? `
                    <div style="display:flex; justify-content:space-between; align-items:center; border-top:1px solid var(--divider-subtle); padding-top:10px; margin-top:2px; font-size:12px;">
                        <span style="color:var(--text-grey);">${t('home.stygianRecord')} :</span>
                        ${stygianWidgetBadgeHtml}
                    </div>
                ` : ''}
            </div>

            <!-- DEUX SOUS-CARTES : ABYSSES & THÉÂTRE -->
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
                <!-- PROFONDEURS SPIRALÉES -->
                <div style="background:var(--shadow-subtle); border-radius:6px; padding:10px 12px; display:flex; flex-direction:column; justify-content:space-between; gap:8px;">
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
                        <span style="font-size:12px; color:var(--text-primary);">${t('home.spiralAbyss')}</span>
                    </div>
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap;">
                        ${abyssWidgetBadgeHtml}
                        ${renderRemainingTimeBadge(cycles.abyss.daysLeft, cycles.abyss.hoursLeft, isAbyssEndingSoon)}
                    </div>
                </div>

                <!-- THÉÂTRE DE L'IMAGINARIUM -->
                <div style="background:var(--shadow-subtle); border-radius:6px; padding:10px 12px; display:flex; flex-direction:column; justify-content:space-between; gap:8px;">
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
                        <span style="font-size:12px; color:var(--text-primary);">${t('home.imaginariumTheater')}</span>
                        <div style="display:flex; gap:3px; flex-shrink:0;" title="${t('home.requiredElements')}">
                            ${cycles.theater.elements.map(el => elementIconHtml(el, 13)).join('')}
                        </div>
                    </div>
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap;">
                        ${theaterWidgetBadgeHtml}
                        ${renderRemainingTimeBadge(cycles.theater.daysLeft, cycles.theater.hoursLeft, isTheaterEndingSoon)}
                    </div>
                </div>
            </div>
        </div>
    `;

    // ─────────────────────────────────────────────────────────────
    // WIDGET 3 : LE SAVIEZ-VOUS ?
    // ─────────────────────────────────────────────────────────────
    if (sessionTipIndex === null) {
        sessionTipIndex = Math.floor(Math.random() * DID_YOU_KNOW_TIPS.length);
    }
    const randomTip = DID_YOU_KNOW_TIPS[sessionTipIndex];
    const tipText = currentLang === 'en' ? randomTip.en : randomTip.fr;

    const didYouKnowWidgetHtml = `
        <div class="dash-widget dash-tip-widget" style="background:var(--bg-panel); border-radius:8px; padding:12px; display:flex; flex-direction:column; gap:10px; position:relative; overflow:hidden;">
            <!-- COG VECTORIEL EN FOND EN BAS À DROITE (COUPÉ PAR LA CARTE) -->
            <img src="/assets/home/cog.svg" alt="" style="position:absolute; right:-25px; bottom:-45px; width:125px; height:125px; object-fit:contain; opacity:0.07; pointer-events:none; user-select:none; z-index:0;">

            <div style="display:flex; align-items:center; gap:10px; position:relative; z-index:1;">
                <img src="/assets/home/sandrone_idea.webp" alt="Sandrone" style="width:38px; height:38px; object-fit:contain; flex-shrink:0;">
                <div style="display:flex; flex-direction:column; gap:1px;">
                    <h3 style="margin:0; font-size:15px; color:var(--text-primary); font-weight:normal; line-height:1.2;">${t('home.didYouKnow')}</h3>
                    <span style="font-size:11px; color:var(--text-muted); line-height:1.2;">${t('home.didYouKnowSubtitle')}</span>
                </div>
            </div>
            <p style="margin:0; font-size:13px; color:var(--text-grey); line-height:1.5; position:relative; z-index:1;">
                ${tipText}
            </p>
        </div>
    `;

    // ─────────────────────────────────────────────────────────────
    // COLONNE GAUCHE : CARTES DE PROFILS
    // ─────────────────────────────────────────────────────────────
    function renderProfileCard(p, isPinned = false) {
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
            <div class="recent-account-card-wrapper ${isDiscord ? 'discord-card-wrapper' : (isFav ? 'fav-card-wrapper' : '')}" onclick="document.getElementById('uidInput').value = '${p.uid}'; fetchUserData();" style="width: 100%; flex-shrink: 0; box-sizing: border-box; cursor: pointer;">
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

    const featuredHtml = featuredProfile ? renderProfileCard(featuredProfile, true) : '';
    const otherCardsHtml = otherProfiles.map(p => renderProfileCard(p, false)).join('');

    return `
        <div class="dash-page" style="display: flex; flex-direction: column; width: 100%; box-sizing: border-box;">
            <h2 id="home-title" style="color: var(--text-primary); font-size: 26px; margin: 0 0 14px 0; display: flex; align-items: safe center; flex-wrap: wrap; gap: 6px 12px; font-weight: normal;">
                ${greetingTitle}
            </h2>

            <div class="dash-container" style="display: flex; gap: 20px; width: 100%; box-sizing: border-box;">
                <!-- COLONNE GAUCHE : PROFILS RÉCENTS -->
                <div class="dash-col-left" style="flex: 1.15; min-width: 0; display: flex; flex-direction: column; gap: 20px;">
                    ${featuredHtml ? `
                        <div class="dash-left-top" style="padding: 10px; margin: -10px -10px 0 -10px;">
                            ${featuredHtml}
                        </div>
                    ` : ''}

                    ${otherCardsHtml ? `
                        <div class="dash-left-bottom" style="flex: 1; min-height: 0; display: flex; flex-direction: column; gap: 12px;">
                            ${featuredProfile ? `
                                <h3 class="dash-recent-header" style="color: var(--text-grey); font-size: 15px; margin: 0 0 4px 0; font-weight: normal; flex-shrink: 0;">
                                    ${t('home.recentProfiles')}
                                </h3>
                            ` : ''}
                            <div class="dash-recent-list-wrapper" style="flex: 1; min-height: 0; position: relative;">
                                <div class="dash-recent-list" style="display: flex; flex-direction: column; gap: 14px;">
                                    ${otherCardsHtml}
                                </div>
                            </div>
                        </div>
                    ` : ''}
                </div>

                <!-- COLONNE DROITE : WIDGETS DU COCKPIT -->
                <div class="dash-col-right" style="flex: 1; min-width: 320px; display: flex; flex-direction: column; gap: 12px;">
                <!-- WIDGET 1 : AUJOURD'HUI (CARROUSEL AUTO) -->
                <div id="dash-farming-carousel" class="dash-widget" style="background:var(--bg-panel); border-radius:8px; padding:12px; display:flex; flex-direction:column; gap:12px; position:relative; min-width:0; max-width:100%; box-sizing:border-box;">
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                        <h3 style="margin:0; font-size:15px; color:var(--text-primary); font-weight:normal;">
                            <span>${t('home.today')} (${dayName.toLowerCase()})</span>
                        </h3>

                        <div style="display:flex; align-items:center; gap:8px; flex-shrink:0;">
                            ${renderDailyResetBadge(dailyReset, activeServer, dayIdx)}

                            <!-- SÉLECTEUR RAPIDE DE SERVEUR (affiché uniquement si la région n'est pas déjà déterminée) -->
                            ${!isServerDetermined ? `
                                <div class="custom-select-container" style="position:relative;">
                                    <button onclick="toggleServerQuickMenu(event)" class="link-button hover-bg-hover" style="border:none; background:var(--shadow-subtle); color:var(--text-primary); padding:2px 8px; border-radius:6px; cursor:pointer; font-size:12px; height:24px; display:flex; align-items:center; gap:4px;">
                                        <span style="font-family: 'ShinShin', sans-serif;">${activeServer}</span>
                                        <img src="${ICON_PATH}icon_arrow_down_white.svg" alt="" style="width:8px; opacity:0.6;">
                                    </button>
                                    <div id="server-quick-menu" class="custom-select-menu" style="bottom: auto !important; top: calc(100% + 4px) !important; margin-bottom: 0 !important; right: 0; left: auto; min-width: 115px; box-shadow: 0 4px 14px rgba(0, 0, 0, 0.45);">
                                        <div class="custom-select-item" onclick="switchServerManual('EU')">EU (Europe)</div>
                                        <div class="custom-select-item" onclick="switchServerManual('NA')">NA (America)</div>
                                        <div class="custom-select-item" onclick="switchServerManual('Asia')">Asia</div>
                                        <div class="custom-select-item" onclick="switchServerManual('TW')">TW / HK / MO</div>
                                        <div class="custom-select-item" onclick="switchServerManual('CN')">CN (China)</div>
                                    </div>
                                </div>
                            ` : ''}
                        </div>
                    </div>

                    <!-- SLIDES CONTAINER -->
                    <div class="dash-slides-container" style="min-height:166px; min-width:0;">
                        ${slidesHtml}
                    </div>

                    <!-- CONTRÔLES DU CARROUSEL : NAVIGATION & POINTS PROGRESSIFS -->
                    ${slides.length > 1 ? `
                        <div class="dash-carousel-controls">
                            <button type="button" class="dash-carousel-nav" onclick="prevFarmingSlide()" aria-label="${t('home.prevSlide')}" title="${t('home.prevSlide')}">
                                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                    <polyline points="15 18 9 12 15 6"></polyline>
                                </svg>
                            </button>
                            <nav class="dash-dots" aria-label="${t('home.today')}">
                                ${slides.map((_, i) => `
                                    <button type="button" class="dash-dot ${i === 0 ? 'active' : ''}" data-dot-index="${i}" onclick="goToFarmingSlide(${i})" title="${i + 1} / ${slides.length}" aria-label="${i + 1} / ${slides.length}" ${i === 0 ? 'aria-current="true"' : ''}>
                                        <span class="dash-dot-fill"></span>
                                    </button>
                                `).join('')}
                            </nav>
                            <button type="button" class="dash-carousel-nav" onclick="nextFarmingSlide()" aria-label="${t('home.nextSlide')}" title="${t('home.nextSlide')}">
                                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                    <polyline points="9 18 15 12 9 6"></polyline>
                                </svg>
                            </button>
                            ${slides.length > 10 ? `
                                <span class="dash-carousel-counter" aria-live="off">1 / ${slides.length}</span>
                            ` : ''}
                        </div>
                    ` : ''}
                </div>

                <!-- WIDGET 2 : CYCLES ENDGAME -->
                ${endgameWidgetHtml}

                <!-- WIDGET 3 : LE SAVIEZ-VOUS ? -->
                ${didYouKnowWidgetHtml}
                </div>
            </div>
        </div>
    `;
}

/**
 * Initialise les comportements interactifs du Dashboard (Carrousel automatique avec remplissage progressif).
 */
export function initHomeDashboardInteractions() {
    if (dashDotsFadeObserver) {
        dashDotsFadeObserver.disconnect();
        dashDotsFadeObserver = null;
    }

    let currentSlide = 0;
    const carousel = document.getElementById('dash-farming-carousel');
    const slides = carousel ? carousel.querySelectorAll('.dash-farming-slide') : document.querySelectorAll('.dash-farming-slide');
    const dotsContainer = carousel ? carousel.querySelector('.dash-dots') : document.querySelector('.dash-dots');
    const dots = carousel ? carousel.querySelectorAll('.dash-dot') : document.querySelectorAll('.dash-dot');
    const counterEl = carousel ? carousel.querySelector('.dash-carousel-counter') : null;

    function scrollActiveDotIntoView(index, instant = false) {
        if (!dotsContainer || dotsContainer.scrollWidth <= dotsContainer.clientWidth + 1) return;
        const styles = getComputedStyle(dotsContainer);
        const padLeft = parseFloat(styles.paddingLeft) || 0;
        const gap = parseFloat(styles.columnGap) || parseFloat(styles.gap) || 6;
        const inactiveDotWidth = 6;
        const activeDotWidth = 24;
        const dotCenter = padLeft + index * (inactiveDotWidth + gap) + activeDotWidth / 2;
        const maxScroll = Math.max(0, dotsContainer.scrollWidth - dotsContainer.clientWidth);
        const targetScrollLeft = Math.max(0, Math.min(maxScroll, dotCenter - dotsContainer.clientWidth / 2));
        const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        dotsContainer.scrollTo({
            left: targetScrollLeft,
            behavior: (instant || prefersReducedMotion) ? 'auto' : 'smooth'
        });
    }

    function showSlide(index, options = {}) {
        if (!slides || slides.length <= 1) return;
        currentSlide = (index + slides.length) % slides.length;

        slides.forEach((s, i) => {
            s.style.display = (i === currentSlide) ? 'flex' : 'none';
        });

        dots.forEach((d, i) => {
            const fill = d.querySelector('.dash-dot-fill');
            if (i === currentSlide) {
                d.classList.add('active');
                d.setAttribute('aria-current', 'true');
                if (fill) {
                    fill.style.animation = 'none';
                    void fill.offsetWidth; // Forcer le reflow pour redémarrer l'animation
                    fill.style.animation = '';
                }
            } else {
                d.classList.remove('active');
                d.removeAttribute('aria-current');
                if (fill) {
                    fill.style.animation = 'none';
                }
            }
        });

        if (counterEl) {
            counterEl.textContent = `${currentSlide + 1} / ${slides.length}`;
        }

        scrollActiveDotIntoView(currentSlide, Boolean(options.instant));
    }

    if (slides.length > 1) {
        dots.forEach((d, i) => {
            const fill = d.querySelector('.dash-dot-fill');
            if (fill) {
                fill.addEventListener('animationend', (e) => {
                    if (e.animationName === 'dashDotProgress' && i === currentSlide) {
                        showSlide(currentSlide + 1);
                    }
                });
            }
        });

        // Repli IntersectionObserver pour les bords fondus sur les navigateurs sans scroll-driven animations
        if (dotsContainer && dots.length > 1 && !(window.CSS && CSS.supports('animation-timeline', 'scroll()'))) {
            const firstDot = dots[0];
            const lastDot = dots[dots.length - 1];
            dashDotsFadeObserver = new IntersectionObserver((entries) => {
                for (const { target, intersectionRatio } of entries) {
                    dotsContainer.classList.toggle(target === firstDot ? 'more-start' : 'more-end', intersectionRatio < 1);
                }
            }, { root: dotsContainer, threshold: 1, rootMargin: '1px' });
            dashDotsFadeObserver.observe(firstDot);
            dashDotsFadeObserver.observe(lastDot);
        }

        // Démarre la première slide et son animation de progression
        showSlide(0, { instant: true });
    }

    // Rafraîchissement périodique du timer de reset quotidien + bascule auto à 04:00 heure serveur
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

    // Compte à rebours temps réel avant l'ouverture du Carnage Chtonien (état isUpcoming)
    if (dashStygianCountdownInterval) {
        clearInterval(dashStygianCountdownInterval);
        dashStygianCountdownInterval = null;
    }

    const updateStygianCountdown = () => {
        const countdownEl = document.getElementById('dash-stygian-countdown');
        if (!countdownEl) {
            if (dashStygianCountdownInterval) {
                clearInterval(dashStygianCountdownInterval);
                dashStygianCountdownInterval = null;
            }
            return;
        }

        const startUtcMs = Number(countdownEl.dataset.startUtcMs);
        if (!Number.isFinite(startUtcMs) || startUtcMs <= 0) return;

        const remainingMs = startUtcMs - Date.now();
        if (remainingMs <= 0) {
            if (dashStygianCountdownInterval) {
                clearInterval(dashStygianCountdownInterval);
                dashStygianCountdownInterval = null;
            }
            if (typeof window.renderHome === 'function') {
                window.renderHome();
            }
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
    };

    if (document.getElementById('dash-stygian-countdown')) {
        updateStygianCountdown();
        dashStygianCountdownInterval = setInterval(updateStygianCountdown, 1000);
    }

    window.goToFarmingSlide = function (idx) {
        showSlide(idx);
    };

    window.nextFarmingSlide = function () {
        showSlide(currentSlide + 1);
    };

    window.prevFarmingSlide = function () {
        showSlide(currentSlide - 1);
    };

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

    window.openRoadmapFromHome = function (targetUid) {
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
                        if (typeof window.showAccountRoadmap === 'function') window.showAccountRoadmap();
                    }, 400);
                });
            }
        }
    };
}

