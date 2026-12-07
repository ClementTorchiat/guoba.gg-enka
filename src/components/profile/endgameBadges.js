// src/components/profile/endgameBadges.js
// Rendu unifié des badges Endgame (Profondeurs spiralées, Théâtre de l'Imaginarium, Carnage Chtonien)
// Inspiré de la présentation en jeu et partagé entre PlayerHeader, HomeDashboard et les cartes récentes.

import { t } from '../../scripts/i18n.js';
import { escapeHtml } from '../../scripts/utils/html.js';

const ICON_PATH = '/assets/simulator/icons/';

/**
 * Normalise les champs Endgame depuis un objet `playerInfo` Enka brut
 * ou depuis un profil récent sauvegardé dans localStorage.
 */
export function extractEndgameStats(source) {
    if (!source) {
        return {
            abyssFloor: null,
            abyssLevel: null,
            abyssStars: null,
            theaterAct: null,
            theaterMode: null,
            theaterStars: null,
            theaterArcanums: 0,
            theaterMedalTier: null,
            stygianIndex: null,
            stygianSec: null,
            stygianId: null,
        };
    }

    const abyssFloor = source.towerFloorIndex ?? source.abyssFloor ?? null;
    const abyssLevel = source.towerLevelIndex ?? source.abyssLevel ?? null;
    const abyssStars = source.towerStarIndex ?? source.abyssStars ?? null;

    const theaterAct = source.theaterActIndex ?? source.theaterAct ?? null;
    const theaterMode = source.theaterModeIndex ?? source.theaterMode ?? null;
    const theaterStars = source.theaterStarIndex ?? source.theaterStars ?? null;

    const theaterArcanums =
        theaterStars != null && theaterStars >= 12 ? 2
            : theaterStars != null && theaterStars === 11 ? 1
                : 0;

    const theaterMedalTier = getTheaterMedalTier(theaterAct, theaterStars);

    const stygianIndex = source.stygianIndex ?? null;
    const rawStygianSec = source.stygianSeconds ?? source.stygianSec ?? null;
    const stygianSec = (rawStygianSec != null && rawStygianSec > 0) ? rawStygianSec : null;
    const stygianId = source.stygianId ?? null;

    return {
        abyssFloor,
        abyssLevel,
        abyssStars,
        theaterAct,
        theaterMode,
        theaterStars,
        theaterArcanums,
        theaterMedalTier,
        stygianIndex,
        stygianSec,
        stygianId,
    };
}

/**
 * Détermine le palier de médaille du Théâtre (1..5) correspondant aux icônes `theater_medal_1..5.webp`.
 * - 5 : Lunaire (11–12★ garantissant le mode Lunaire + 1 ou 2 Arcanums)
 * - 4 : Visionnaire (Actes 9–10)
 * - 3 : Difficile (Actes 7–8)
 * - 2 : Normal (Actes 4–6)
 * - 1 : Facile (Actes 1–3)
 */
export function getTheaterMedalTier(act, stars) {
    if (stars != null && stars >= 11) return 5;
    if (act != null && act > 0) {
        if (act >= 9) return 4;
        if (act >= 7) return 3;
        if (act >= 4) return 2;
        return 1;
    }
    if (stars != null && stars > 0) {
        if (stars >= 9) return 4;
        if (stars >= 7) return 3;
        if (stars >= 4) return 2;
        return 1;
    }
    return null;
}

/**
 * Retourne la balise <img> pour l'icône de difficulté du Carnage Chtonien.
 */
export function renderStygianIconHtml(stygianIndex, stygianSec) {
    if (stygianIndex === null || stygianIndex === undefined) return '';
    const alt = escapeHtml(t('ui.alt.stygian'));
    if (stygianIndex === 6 && stygianSec !== null && stygianSec < 180) {
        return `<img src="${ICON_PATH}stygian_difficulty_6_minus_180.webp" class="pp-icon" alt="${alt}" decoding="async">`;
    }
    if (stygianIndex >= 1 && stygianIndex <= 6) {
        return `<img src="${ICON_PATH}stygian_difficulty_${stygianIndex}.webp" class="pp-icon" alt="${alt}" decoding="async">`;
    }
    return '';
}

/**
 * Badge Carnage Chtonien : [icône difficulté] 255s
 */
export function renderStygianBadgeHtml(source, options = {}) {
    const { extraClass = '', allowNoTime = false } = options;
    const { stygianIndex, stygianSec } = extractEndgameStats(source);

    if (stygianSec === null && !(allowNoTime && stygianIndex !== null)) {
        return '';
    }

    const icon = renderStygianIconHtml(stygianIndex, stygianSec);
    const label = stygianSec !== null
        ? `${stygianSec}s`
        : t('ui.endgame.diff', stygianIndex);

    const tooltipParts = [t('ui.alt.stygian')];
    if (stygianIndex !== null) tooltipParts.push(t('ui.endgame.diff', stygianIndex));
    if (stygianSec !== null) tooltipParts.push(`${stygianSec}s`);
    const tooltip = escapeHtml(tooltipParts.join(' · '));

    const classes = ['pp-badge', 'pp-badge-stygian', extraClass].filter(Boolean).join(' ');
    return `<span class="${classes}" title="${tooltip}"><span class="pp-seg">${icon}${escapeHtml(label)}</span></span>`;
}

/**
 * Badge Théâtre de l'Imaginarium : [médaille] 10 │ [arcanum] 2 │ [étoile] 12
 * Le segment Arcanum n'apparaît que lorsque 11★ (1 arcanum) ou 12★ (2 arcanums) sont atteints.
 */
export function renderTheaterBadgeHtml(source, options = {}) {
    const { extraClass = '', showIfEmpty = false } = options;
    const { theaterAct, theaterStars, theaterArcanums, theaterMedalTier } = extractEndgameStats(source);

    const hasAct = theaterAct != null && theaterAct > 0;
    const hasStars = theaterStars != null;

    if (!hasAct && !hasStars && !showIfEmpty) {
        return '';
    }

    const displayStars = hasStars ? theaterStars : (showIfEmpty ? 0 : null);
    const showStarsSegment = displayStars !== null;
    const showArcanumSegment = theaterArcanums > 0;
    const showActSegment = hasAct;

    // On masque le segment Acte uniquement sur les cartes très étroites si au moins un autre segment reste visible
    const actIsDetail = showActSegment && (showArcanumSegment || showStarsSegment);

    const segments = [];
    if (showActSegment) {
        const medalIcon = theaterMedalTier
            ? `<img src="${ICON_PATH}theater_medal_${theaterMedalTier}.webp" class="pp-icon pp-icon-medal" alt="${escapeHtml(t('ui.alt.theater'))}" decoding="async">`
            : '';
        segments.push({
            html: `<span class="pp-seg${actIsDetail ? ' pp-detail' : ''}">${medalIcon}${theaterAct}</span>`,
            isDetail: actIsDetail,
        });
    }

    if (showArcanumSegment) {
        segments.push({
            html: `<span class="pp-seg pp-seg-arcanum"><img src="${ICON_PATH}icon_theater_arcanum.webp" class="pp-icon pp-icon-arcanum" alt="${escapeHtml(t('ui.alt.arcanum'))}" decoding="async">${theaterArcanums}</span>`,
            isDetail: false,
        });
    }

    if (showStarsSegment) {
        segments.push({
            html: `<span class="pp-seg"><img src="${ICON_PATH}icon_theater_star.webp" class="pp-icon" alt="${escapeHtml(t('ui.alt.theater'))}" decoding="async">${displayStars}</span>`,
            isDetail: false,
        });
    }

    const innerHtml = segments.map((seg) => seg.html).join('');

    const tooltipParts = [t('ui.alt.theater')];
    if (showActSegment) tooltipParts.push(t('ui.endgame.act', theaterAct));
    if (showArcanumSegment) {
        tooltipParts.push(theaterArcanums > 1 ? t('ui.endgame.arcanums', theaterArcanums) : t('ui.endgame.arcanum', theaterArcanums));
    }
    if (showStarsSegment) tooltipParts.push(`${displayStars}★`);
    const tooltip = escapeHtml(tooltipParts.join(' · '));

    const classes = [
        'pp-badge',
        'pp-badge-theater',
        theaterArcanums === 2 ? 'pp-badge-theater-lunar' : '',
        extraClass
    ].filter(Boolean).join(' ');

    return `<span class="${classes}" title="${tooltip}">${innerHtml}</span>`;
}

/**
 * Badge Profondeurs spiralées : 12-3 │ [étoile] 36
 */
export function renderAbyssBadgeHtml(source, options = {}) {
    const { extraClass = '', showIfEmpty = false } = options;
    const { abyssFloor, abyssLevel, abyssStars } = extractEndgameStats(source);

    const hasFloor = abyssFloor != null && abyssFloor > 0 && abyssLevel != null && abyssLevel > 0;
    const hasStars = abyssStars != null;

    if (!hasFloor && !hasStars && !showIfEmpty) {
        return '';
    }

    const displayStars = hasStars ? abyssStars : (showIfEmpty ? 0 : null);
    const showStarsSegment = displayStars !== null;
    const floorIsDetail = hasFloor && showStarsSegment;

    const parts = [];
    if (hasFloor) {
        parts.push(`<span class="pp-seg${floorIsDetail ? ' pp-detail' : ''}">${abyssFloor}-${abyssLevel}</span>`);
    }
    if (showStarsSegment) {
        parts.push(`<span class="pp-seg"><img src="${ICON_PATH}icon_abyss_star.webp" class="pp-icon" alt="${escapeHtml(t('ui.alt.abyss'))}" decoding="async">${displayStars}</span>`);
    }

    const tooltipParts = [t('ui.alt.abyss')];
    if (hasFloor) tooltipParts.push(`${abyssFloor}-${abyssLevel}`);
    if (showStarsSegment) tooltipParts.push(`${displayStars}★`);
    const tooltip = escapeHtml(tooltipParts.join(' · '));

    const classes = ['pp-badge', 'pp-badge-abyss', extraClass].filter(Boolean).join(' ');
    return `<span class="${classes}" title="${tooltip}">${parts.join('')}</span>`;
}

/**
 * Rangée complète des 3 badges Endgame (Carnage, Théâtre, Abysses) pour `.player-profile-stats`.
 */
export function renderEndgameBadgesRow(source, options = {}) {
    return [
        renderStygianBadgeHtml(source, options),
        renderTheaterBadgeHtml(source, options),
        renderAbyssBadgeHtml(source, options),
    ].filter(Boolean).join('');
}
