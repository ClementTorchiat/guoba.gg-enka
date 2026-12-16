// src/components/profile/PlayerHeader.js
import { t } from '../../scripts/i18n.js';
import { escapeHtml } from '../../scripts/utils/html.js';
import { renderEndgameBadgesRow } from './endgameBadges.js';

export function renderPlayerProfileCard(playerInfo, uid, charData = {}) {
    if (!playerInfo) return '';

    const namecardsData = window.namecardsData || {};
    const namecard = namecardsData[String(playerInfo.nameCardId)];
    let bannerUrl = '';
    if (namecard && namecard.Icon) bannerUrl = `https://enka.network${namecard.Icon}`;

    let profilePicUrl = 'https://enka.network/ui/UI_AvatarIcon_PlayerBoy_Circle.png';
    const pp = playerInfo.profilePicture || {};
    if (pp.id) {
        const pfp = (window.pfpsData || {})[String(pp.id)];
        if (pfp && pfp.IconPath) profilePicUrl = `https://enka.network${pfp.IconPath}`;
    } else if (pp.avatarId && charData && charData[pp.avatarId]) {
        const info = charData[pp.avatarId];
        const getKey = (o, k) => o?.[k] !== undefined ? o[k] : o?.[k[0].toLowerCase() + k.slice(1)];
        let raw = getKey(info, 'IconName') || getKey(info, 'SideIconName') || getKey(info, 'icon');
        if (raw) {
            if (raw.startsWith('/ui/')) {
                profilePicUrl = `https://enka.network${raw.replace('UI_AvatarIcon_Side_', 'UI_AvatarIcon_').replace(/\.png$/i, '_Circle.png')}`;
            } else {
                const n = raw.replace(/^.*UI_AvatarIcon_Side_/, '').replace(/^.*UI_AvatarIcon_/, '').replace(/\.png$/i, '');
                profilePicUrl = `https://enka.network/ui/UI_AvatarIcon_${n}_Circle.png`;
            }
        }
    }

    const serverMap = {
        '1': 'CN', '2': 'CN', '3': 'CN', '4': 'CN', '5': 'TW',
        '6': 'NA', '7': 'EU', '8': 'Asia', '9': 'TW'
    };
    const server = serverMap[String(uid)[0]] || 'CN';

    const nickname = escapeHtml(playerInfo.nickname || t('data.unknownPlayer'));
    const signature = escapeHtml(playerInfo.signature || '');
    const safeUid = escapeHtml(uid);
    const ar = playerInfo.level || 0;
    const achievements = playerInfo.finishAchievementNum ?? null;

    const ICON = '/assets/simulator/icons/';

    const row1 = [
        `<span class="pp-badge pp-badge-server pp-badge-server-${server}">${server}</span>`,
        achievements !== null
            ? `<span class="pp-badge pp-badge-achievements"><img src="${ICON}icon_achievements.webp" class="pp-icon" alt="${t('ui.alt.achievements')}">${achievements.toLocaleString(window.GUOBA_LANG || 'fr')}</span>`
            : '',
        ar ? `<span class="pp-badge pp-badge-ar">AR${ar}</span>` : '',
    ].filter(Boolean).join('');

    const row2 = renderEndgameBadgesRow(playerInfo);

    return `
        <div class="player-profile-card">
            ${bannerUrl ? `<img class="player-profile-bg" src="${bannerUrl}" alt="" crossorigin="anonymous">` : `<div class="player-profile-bg"></div>`}
            <div class="player-profile-content">
                <img class="player-profile-avatar"
                     src="${profilePicUrl}" alt="Avatar"
                     crossorigin="anonymous"
                     onerror="this.src='https://enka.network/ui/UI_AvatarIcon_PlayerBoy_Circle.png'">
                <div class="player-profile-identity">
                    <div class="player-profile-name-row">
                        <span class="player-profile-name">${nickname}</span>
                    </div>
                    ${signature ? `<span class="player-profile-sig">${signature}</span>` : ''}
                    <span class="player-profile-sig" style="opacity: 0.5;">UID: ${safeUid}</span>
                </div>
                <div class="player-profile-stats">
                    <div class="pp-row">${row1}</div>
                    ${row2 ? `<div class="pp-row">${row2}</div>` : ''}
                </div>
            </div>
        </div>
    `;
}
