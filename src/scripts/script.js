import {
    calculateCharacterScore,
    calculateMainStatBonus,
    scoreArtifact,
    calculateArtifactRollQuality,
    getGradeFromPoints,
    getGlobalGrade,
    getGradeColor,
    SCORING_NORMS,
    getRollDetails,
    getRollCount,
    generateScoreBar,
    calculateMaxTheoreticalScore,
    calculateRollDistribution,
    calculateDeadRolls,
    calculateRNGQuality,
    simulateDeadStatReplacements
} from './scoring.js';
import { calculateRerollMetrics } from '../components/advice/RerollAdvice.js';
import { BASE_ROLLS, MAX_ROLLS, BASE_ROLLS_4, MAX_ROLLS_4 } from './data.js';
import './mobileAccordion.js';
import { renderShowcaseComponent } from '../components/showcase/ShowcaseContainer.js';
import { renderToolbarControls } from '../components/showcase/ToolbarControls.js';
import { renderCombatStatsList, updateCombatStatsDOM, getStatBuffBreakdown } from '../components/showcase/CombatStatsList.js';
import { renderBuffsPanel, renderActiveBuffsSection, updateBuffsPanelDOM } from '../components/showcase/BuffsPanel.js';
import { updateSpiderChartDOM } from '../components/showcase/SpiderChart.js';
import {
    getEffectiveTeam,
    setCustomTeammate,
    resetCustomTeam,
    adaptTeamToOwnedBox,
    setActiveTeamUid
} from './teamCustomization.js';
import { applyConditionalBuffs } from './buffConditions.js';
import {
    openTeamCustomizerModal,
    refreshTeamCustomizerModal,
    setTeamCustomizerSlot,
    closeTeamCustomizerModal
} from '../components/showcase/TeamCustomizerModal.js';
import { initCompareModule } from '../components/showcase/CompareSpiderChart.js';
import { renderAdviceSection } from '../components/advice/AdviceSection.js';
import { renderCombatStatsAdviceCards } from '../components/advice/CombatStatsSection.js';
import { renderPlayerProfileCard } from '../components/profile/PlayerHeader.js';
import { renderEndgameBadgesRow } from '../components/profile/endgameBadges.js';
import { renderGlobalEvaluation as renderGlobalEvaluationComponent } from '../components/profile/GlobalEvaluation.js';
import { renderHomeDashboardHtml, initHomeDashboardInteractions } from '../components/home/HomeDashboard.js';
import { detectActiveServer } from './genshinTime.js';
import { renderSidebarList } from '../components/profile/Sidebar.js';
import { renderRoadmapContainer } from '../components/roadmap/RoadmapContainer.js';
import { $userData, $selectedCharIndex, setUserData, setCharacterList, selectCharacter, getRoadmapFocusChar } from '../stores/appStore.js';
import { preloadConfigsForShowcase, loadCharacterConfig } from './configLoader.js';
import { idbGet, idbSet } from './db.js';
import { loadRollTable } from './rollTableLoader.js';
import { mergeShowcaseWithSnapshots, updateSnapshotCharacter, getStoredSnapshots, getCharacterKey } from './snapshotManager.js';

import { t } from './i18n.js';
import { CACHE_KEY } from './version.js';
import { escapeHtml } from './utils/html.js';
import { createIcon, formatValueDisplay, formatStat } from './utils/statFormat.js';
import { ensureAllTooltips } from './tooltipManager.js';
import { exportBuildAsImage, copyBuildAsImage } from './exportImage.js';
import TEAMMATE_NAME_ALIASES from '../data/teammate_name_aliases.json';

const ICON_BASE_PATH = "/assets/simulator/icons/";

window.formatTopPercentage = function (rank, total) {
    if (!total || total === 0 || !rank) return "100";
    const decimals = parseInt(localStorage.getItem('guoba_ranking_decimals') || '1', 10);
    const rawPct = (rank / total) * 100;
    if (decimals === 0) {
        return Math.max(1, Math.round(rawPct)).toString();
    } else if (decimals === 1) {
        return Math.max(0.1, parseFloat(rawPct.toFixed(1))).toFixed(1);
    } else if (decimals === 2) {
        return Math.max(0.01, parseFloat(rawPct.toFixed(2))).toFixed(2);
    } else {
        return Math.max(0.001, parseFloat(rawPct.toFixed(3))).toFixed(3);
    }
};

const ICON_MAP = window.ICON_MAP;
const KEY_TO_FIGHT_PROP = window.KEY_TO_FIGHT_PROP;


const ELEMENT_DATA = window.ELEMENT_DATA;

const SUBSTAT_RANGES = window.SUBSTAT_RANGES;

const MAINSTAT_DROP_RATES = window.MAINSTAT_DROP_RATES;

const STAT_MAPPING = window.STAT_MAPPING;

const STAT_LABELS = window.STAT_LABELS;

const RESONANCE_DATA = window.RESONANCE_DATA;

const ELEMENT_COLORS = window.ELEMENT_COLORS;

const WEAPON_NAME_MAPPING = window.WEAPON_NAME_MAPPING;

const SET_NAME_MAPPING = window.SET_NAME_MAPPING;

const ARTIFACT_TYPE_MAPPING = window.ARTIFACT_TYPE_MAPPING;

const SLOT_POSSIBLE_MAIN_STATS = window.SLOT_POSSIBLE_MAIN_STATS;

let globalPersoData = [];

let sidebarSortState = { column: 'original', direction: 'desc' };

const THEME_COLORS = window.THEME_COLORS;

function updateCustomDropdownArrows() {
    ['theme-custom-menu', 'lang-custom-menu', 'build-custom-menu'].forEach(id => {
        const menu = document.getElementById(id);
        if (menu && menu.previousElementSibling) {
            const arrow = menu.previousElementSibling.querySelector('.sort-arrow');
            if (arrow) arrow.style.transform = menu.classList.contains('show') ? 'rotate(180deg)' : 'rotate(0deg)';
        }
    });
}

function toggleThemeMenu(event) {
    event.stopPropagation();
    const langMenu = document.getElementById('lang-custom-menu');
    if (langMenu) langMenu.classList.remove('show');
    document.getElementById('theme-custom-menu').classList.toggle('show');
    updateCustomDropdownArrows();
}

function toggleLangMenu(event) {
    event.stopPropagation();
    const themeMenu = document.getElementById('theme-custom-menu');
    if (themeMenu) themeMenu.classList.remove('show');
    document.getElementById('lang-custom-menu').classList.toggle('show');
    updateCustomDropdownArrows();
}

function selectCustomTheme(themeValue, themeName) {
    changeTheme(themeValue);
    document.getElementById('active-theme-text').innerText = themeName;
    document.getElementById('active-theme-dot').style.background = THEME_COLORS[themeValue];
    document.getElementById('theme-custom-menu').classList.remove('show');
    updateCustomDropdownArrows();
}
function changeTheme(themeValue) {
    document.documentElement.setAttribute('data-theme', themeValue);
    localStorage.setItem('guoba_theme', themeValue);
}

function toggleBuildMenu(event) {
    event.stopPropagation();
    const menu = document.getElementById('build-custom-menu');
    if (!menu) return;
    const btn = event.currentTarget || menu.previousElementSibling;
    const isOpen = menu.classList.contains('show');
    closeAllDataMenus();
    if (!isOpen) {
        menu.classList.add('show');
        if (btn) {
            const rect = btn.getBoundingClientRect();
            menu.style.position = 'fixed';
            menu.style.top = `${rect.bottom + 8}px`;
            menu.style.left = `${rect.left}px`;
            menu.style.width = `${rect.width}px`;
            menu.style.zIndex = '1000';
        }
    }
    updateCustomDropdownArrows();
}

function toggleErMenu(event) {
    event.stopPropagation();
    const menu = document.getElementById('er-custom-menu');
    const isOpen = menu.classList.contains('show');
    closeAllDataMenus();
    if (!isOpen) {
        menu.classList.add('show');
    }
}

function closeAllDataMenus() {
    const buildMenu = document.getElementById('build-custom-menu');
    const erMenu = document.getElementById('er-custom-menu');
    if (buildMenu) {
        buildMenu.classList.remove('show');
        buildMenu.style.position = '';
        buildMenu.style.top = '';
        buildMenu.style.left = '';
        buildMenu.style.width = '';
        buildMenu.style.zIndex = '';
    }
    if (erMenu) erMenu.classList.remove('show');
    updateCustomDropdownArrows();
}

function selectCustomBuild(charIndex, buildKey) {
    closeAllDataMenus();
    switchBuild(charIndex, buildKey);
}

function selectCustomER(charIndex, erValue) {
    closeAllDataMenus();
    updateERTarget(charIndex, erValue);
}

document.addEventListener('click', () => {
    const themeMenu = document.getElementById('theme-custom-menu');
    const langMenu = document.getElementById('lang-custom-menu');
    if (themeMenu) themeMenu.classList.remove('show');
    if (langMenu) langMenu.classList.remove('show');
    closeAllDataMenus();
    updateCustomDropdownArrows();
});

window.addEventListener('scroll', () => {
    closeAllDataMenus();
}, { passive: true });

function setupMenuHorizontalScroll() {
    const menu = document.querySelector('.main-content-menu');
    if (!menu || menu._wheelBound) return;
    menu._wheelBound = true;
    menu.addEventListener('wheel', (e) => {
        if (e.deltaY !== 0 && menu.scrollWidth > menu.clientWidth) {
            e.preventDefault();
            menu.scrollLeft += e.deltaY;
            closeAllDataMenus();
        }
    }, { passive: false });
}

function setSidebarSort(column) {
    if (sidebarSortState.column === column) {
        sidebarSortState.direction = sidebarSortState.direction === 'desc' ? 'asc' : 'desc';
    } else {
        sidebarSortState.column = column;
        sidebarSortState.direction = 'desc';
    }
    const activeCard = document.querySelector('#sidebar-list .char-card.active');
    const activeOriginalIndex = activeCard ? parseInt(activeCard.dataset.originalIndex) : -1;
    renderSidebar(activeOriginalIndex);
}

function updateSortArrows() {
    ['original', 'name', 'score'].forEach(col => {
        const arrow = document.getElementById(`arrow-${col}`);
        const section = document.getElementById(`sort-col-${col}`);
        if (!arrow || !section) return;
        const isActive = sidebarSortState.column === col;
        section.style.opacity = isActive ? '1' : '0.8';
        arrow.style.transition = 'transform 0.2s ease';
        arrow.style.transform = (isActive && sidebarSortState.direction === 'asc') ? 'rotate(180deg)' : 'rotate(0deg)';
        arrow.style.opacity = isActive ? '1' : '0.4';
    });
}

let charData = {};
let locData = {};
const apiSessionCache = {};


function getRecentProfiles() {
    const data = localStorage.getItem('guoba_recent_profiles');
    return data ? JSON.parse(data) : [];
}

function getFavoriteUid() {
    return localStorage.getItem('guoba_favorite_uid') || null;
}
function setFavoriteUid(uid) {
    if (uid) localStorage.setItem('guoba_favorite_uid', uid);
    else localStorage.removeItem('guoba_favorite_uid');
}
function toggleFavoriteProfile(uid, event) {
    if (event) event.stopPropagation();
    const discordUid = localStorage.getItem('guoba_discord_uid');
    if (discordUid === String(uid)) return;
    const current = getFavoriteUid();
    setFavoriteUid(current === uid ? null : uid);
    renderHome();
}

function saveRecentProfile(uid, playerInfo, profilePicUrl, bannerUrl) {
    let profiles = getRecentProfiles();
    profiles = profiles.filter(p => p.uid !== uid);

    profiles.unshift({
        uid: uid,
        nickname: playerInfo.nickname || t('data.unknownPlayer'),
        signature: playerInfo.signature || '',
        ar: playerInfo.level || 0,
        achievements: playerInfo.finishAchievementNum ?? null,
        abyssFloor: playerInfo.towerFloorIndex ?? null,
        abyssLevel: playerInfo.towerLevelIndex ?? null,
        abyssStars: playerInfo.towerStarIndex ?? null,
        theaterAct: playerInfo.theaterActIndex ?? null,
        theaterMode: playerInfo.theaterModeIndex ?? null,
        theaterStars: playerInfo.theaterStarIndex ?? null,
        stygianIndex: playerInfo.stygianIndex ?? null,
        stygianSec: (playerInfo.stygianSeconds > 0) ? playerInfo.stygianSeconds : null,
        stygianId: playerInfo.stygianId ?? null,
        pic: profilePicUrl,
        banner: bannerUrl || '',
        timestamp: Date.now()
    });

    if (profiles.length > 12) {
        const favUid = getFavoriteUid();
        const discordUid = localStorage.getItem('guoba_discord_uid');
        const removeIdx = profiles.map((p, i) => i).reverse().find(i => String(profiles[i].uid) !== String(favUid) && String(profiles[i].uid) !== String(discordUid));
        if (removeIdx !== undefined) profiles.splice(removeIdx, 1);
        else profiles.pop();
    }
    localStorage.setItem('guoba_recent_profiles', JSON.stringify(profiles));
}

function deleteRecentProfile(uid, event) {
    if (event) event.stopPropagation();
    if (getFavoriteUid() === uid) setFavoriteUid(null);
    let profiles = getRecentProfiles();
    profiles = profiles.filter(p => p.uid !== uid);
    localStorage.setItem('guoba_recent_profiles', JSON.stringify(profiles));
    renderHome();
}

function setMenuSkeletonState(isSkeleton) {
    const menu = document.querySelector('.main-content-menu') || document.getElementById('main-content-menu');
    if (!menu) return;
    menu.classList.toggle('is-skeleton', isSkeleton);
    if (isSkeleton) {
        menu.setAttribute('aria-busy', 'true');
    } else {
        menu.removeAttribute('aria-busy');
    }
    const lbContainer = menu.querySelector('.leaderboards-container');
    const actionsRight = menu.querySelector('.main-content-menu-actions-right');
    if (lbContainer) lbContainer.inert = isSkeleton;
    if (actionsRight) actionsRight.inert = isSkeleton;
}

function showSkeletonCard() {
    hideSidebarNav();
    const sidebarList = document.getElementById('sidebar-list');
    if (sidebarList) {
        sidebarList.innerHTML = Array(12).fill(0).map(() => `
            <div class="char-card">
                <div class="sk" style="width:52px; height:52px; border-radius:8px;"></div>
                <div class="char-card-container">
                    <div class="sk" style="width:90px; height:14px;"></div>
                    <div class="sk" style="width:48px; height:12px;"></div>
                </div>
            </div>
        `).join('');
    }

    const roadmapArea = document.getElementById('roadmap-sidebar-area');
    if (roadmapArea) {
        roadmapArea.style.display = 'block';
        const btn = document.getElementById('roadmapSidebarBtn');
        if (btn) btn.style.display = 'none';

        let sk = document.getElementById('roadmap-skeleton-tmp');
        if (!sk) {
            sk = document.createElement('div');
            sk.id = 'roadmap-skeleton-tmp';
            sk.className = 'sk';
            sk.style.width = '100%';
            sk.style.height = '50px';
            sk.style.borderRadius = '8px';
            sk.style.margin = '0';
            roadmapArea.appendChild(sk);
        }
        sk.style.display = 'block';
    }

    let topHeader = document.getElementById('top-header-area');
    const pp = document.getElementById('player-profile');
    if (!topHeader && pp) {
        topHeader = document.createElement('div');
        topHeader.id = 'top-header-area';
        const evalDiv = document.createElement('div');
        evalDiv.id = 'global-evaluation';
        topHeader.appendChild(evalDiv);
        pp.parentNode.insertBefore(topHeader, pp);
        topHeader.appendChild(pp);
    }
    if (topHeader) topHeader.style.display = 'flex';

    const evalContainer = document.getElementById('global-evaluation');
    if (evalContainer) {
        evalContainer.style.display = 'flex';
        evalContainer.style.flex = '1';
        evalContainer.innerHTML = `
            <div class="sk sk-eval-box" style="width:100%; height:76px; border-radius:8px;"></div>
        `;
    }

    if (pp) {
        pp.style.display = '';
        pp.innerHTML = `
            <div class="sk sk-player-profile" style="width:min(400px, 100%); height:76px; border-radius:8px;"></div>
        `;
    }

    const toolbar = document.getElementById('toolbar-controls');
    const menu = document.querySelector('.main-content-menu');
    const menuContainer = document.querySelector('.main-content-menu-container');
    if (menu) menu.style.display = 'flex';
    if (menuContainer) menuContainer.style.display = 'flex';
    setMenuSkeletonState(true);
    if (toolbar) {
        toolbar.innerHTML = `
            <div class="sk sk-toolbar-select" style="width:350px; height:50px; border-radius:8px;"></div>
            <div class="main-content-menu-team-icons sk-toolbar-team" style="display:flex; gap:5px; padding:5px; border-radius:8px;">
                ${Array(4).fill(0).map(() =>
            `<div class="sk" style="width:40px; height:40px; border-radius:5px;"></div>`
        ).join('')}
            </div>
            <div class="sk sk-toolbar-er" style="width:106px; height:50px; border-radius:8px;"></div>
        `;
    }

    const container = document.getElementById('main-container');
    if (!container) return;

    const statRows = Array(9).fill(0).map(() => `
        <div style="display:flex; align-items:center; gap:8px; height:20px;">
            <div class="sk" style="width:18px; height:18px; border-radius:50%;"></div>
            <div class="sk" style="flex:1; height:10px;"></div>
            <div class="sk" style="width:50px; height:10px;"></div>
        </div>
    `).join('');

    const combatRows = Array(5).fill(0).map(() => `
        <div style="display:flex; align-items:center; gap:8px; height:18px;">
            <div class="sk" style="width:18px; height:18px; border-radius:50%;"></div>
            <div class="sk" style="flex:1; height:10px;"></div>
            <div class="sk" style="width:55px; height:10px;"></div>
        </div>
    `).join('');

    const artifactCards = Array(5).fill(0).map(() => `
        <div style="width:240px; min-width:240px; height:280px; border:1px solid var(--border-color); border-radius:8px; padding:12px; box-sizing:border-box; display:flex; flex-direction:column; justify-content:space-between;">
            <div style="display:flex; gap:12px; align-items:center; height:50px;">
                <div class="sk" style="width:48px; height:48px; border-radius:6px;"></div>
                <div style="flex:1; display:flex; flex-direction:column; gap:6px;">
                    <div class="sk" style="height:12px; width:80%;"></div>
                    <div class="sk" style="height:10px; width:65%; background:rgba(255,177,59,0.15);"></div>
                    <div class="sk" style="height:9px;  width:30%;"></div>
                </div>
            </div>
            <div style="border-top:1px solid var(--border-color);"></div>
            <div style="display:flex; justify-content:space-between; align-items:center;">
                <div class="sk" style="height:10px; width:45%;"></div>
                <div class="sk" style="height:10px; width:28%;"></div>
            </div>
            <div style="border-top:1px solid var(--border-color);"></div>
            <div style="display:flex; flex-direction:column; gap:6px;">
                ${Array(4).fill(0).map(() => `
                    <div style="display:flex; justify-content:space-between; align-items:center;">
                        <div style="display:flex; gap:5px; align-items:center;">
                            <div class="sk" style="width:17px; height:17px; border-radius:3px;"></div>
                            <div class="sk" style="height:10px; width:75px;"></div>
                        </div>
                        <div class="sk" style="height:10px; width:35px;"></div>
                    </div>
                `).join('')}
            </div>
            <div style="border-top:1px solid var(--border-color);"></div>
            <div style="display:flex; justify-content:space-between; align-items:center;">
                <div class="sk" style="height:10px; width:45px;"></div>
                <div class="sk" style="height:10px; width:55px;"></div>
            </div>
        </div>
    `).join('');

    const buffsCard = `
        <div style="width:240px; min-width:240px; height:280px; border:1px solid var(--border-color); border-radius:8px; padding:12px; box-sizing:border-box; display:flex; flex-direction:column;">
            <div style="display:flex; flex-direction:column; gap:6px;">
                <div class="sk" style="height:14px; width:50%;"></div>
                <div class="sk" style="height:11px; width:90%;"></div>
            </div>
            <div style="margin: 9px 0px; border-top:1px solid var(--border-color);"></div>
            <div style="flex:1; display:flex; align-items:center; justify-content:center;">
                <div class="sk" style="width:160px; height:160px; border-radius:50%;"></div>
            </div>
        </div>
    `;

    container.innerHTML = `
        <div class="top-row-container">
            <div class="top-row">

                <!-- Fond neutre -->
                <div style="position:absolute; inset:0; z-index:0; background:var(--bg-card);"></div>

                <!-- Colonne gauche : portrait + arme -->
                <div style="display:flex; flex-direction:column; gap:8px; flex-shrink:0; position:relative; z-index:1;">
                    <div class="sk" style="width:350px; height:720px; border-radius:8px; border:1px solid var(--border-subtle);"></div>
                    <div class="sk" style="width:350px; height:128px; border-radius:8px; border:1px solid var(--border-subtle);"></div>
                </div>

                <!-- Colonne milieu : stats + score + skills + combat -->
                <div style="width:299px; flex-shrink:0; display:flex; flex-direction:column; gap:8px; position:relative; z-index:1;">

                    <!-- Stats de base -->
                    <div style="flex:1; border-radius:8px; border:1px solid var(--border-subtle); padding:12px; display:flex; flex-direction:column; gap:11px; background:var(--bg-panel);">
                        <div style="display:flex; justify-content:space-between; align-items:center; height:40px; margin-bottom:2px;">
                            <div style="display:flex; gap:4px; align-items:center;">
                                <div class="sk" style="width:25px; height:25px; border-radius:50%;"></div>
                                <div class="sk" style="width:29px; height:29px; border-radius:50%;"></div>
                            </div>
                            <div style="display:flex; flex-direction:column; gap:5px; align-items:flex-end;">
                                <div class="sk" style="width:60px; height:11px;"></div>
                                <div class="sk" style="width:32px; height:11px;"></div>
                            </div>
                        </div>
                        <div class="sk" style="width:55%; height:22px; border-radius:6px;"></div>
                        <div class="sk" style="width:50%; height:11px;"></div>
                        <div style="display:flex; flex-direction:column; gap:9px;">
                            ${statRows}
                        </div>
                    </div>

                    <!-- Score -->
                    <div style="border-radius:8px; border:1px solid var(--border-subtle); padding:10px 10px 8px 7px; display:flex; flex-direction:column; gap:8px; background:var(--bg-panel);">
                        <div style="display:flex; justify-content:space-between; align-items:center;">
                            <div class="sk" style="width:70px; height:12px;"></div>
                            <div class="sk" style="width:65px; height:12px;"></div>
                        </div>
                        <div class="sk" style="height:8px; width:100%; border-radius:4px;"></div>
                    </div>

                    <!-- Skills -->
                    <div style="border-radius:8px; border:1px solid var(--border-subtle); padding:10px; display:flex; justify-content:space-around; align-items:center; background:var(--bg-panel);">
                        ${Array(3).fill(0).map(() => `
                            <div style="display:flex; flex-direction:column; align-items:center; gap:8px; margin-bottom:11px;">
                                <div class="sk" style="width:64px; height:64px; border-radius:50%;"></div>
                                <div class="sk" style="width:28px; height:10px; border-radius:34px;"></div>
                            </div>
                        `).join('')}
                    </div>

                    <!-- Stats en combat -->
                    <div style="border-radius:8px; border:1px solid var(--border-subtle); padding:10px; display:flex; flex-direction:column; gap:9px; background:var(--bg-panel);">
                        ${combatRows}
                    </div>
                </div>

                <!-- Colonne droite : équipement -->
                <div class="equipment-area" style="position:relative; z-index:1;">
                    ${artifactCards}
                    ${buffsCard}
                </div>

            </div>
            <div class="customization-bar"></div>
        </div>
    `;
}

let gameDataReady = false;
let gameDataPromise = null;
let lastGameDataFetchTime = 0;

async function loadGameData(forceRefresh = false) {
    if (gameDataReady && !forceRefresh) return true;
    if (gameDataPromise && !forceRefresh) return gameDataPromise;

    gameDataPromise = (async () => {
        const loader = document.getElementById('loading-msg');
        if (loader) loader.innerText = t('error.loadingV2');
        window.iconToNameHash = {};

        const CACHE_TTL = 24 * 60 * 60 * 1000;

        try {
            const uidInput = document.getElementById('uidInput');
            const searchBtn = document.getElementById('searchBtn');
            if (uidInput) {
                uidInput.disabled = true;
                uidInput.placeholder = t('ui.search.loading');
            }
            if (searchBtn) {
                searchBtn.disabled = true;
            }

            // 1. Lecture du cache asynchrone depuis IndexedDB (sauf si rafraîchissement forcé)
            if (!forceRefresh) {
                const cached = await idbGet(CACHE_KEY);
                if (cached && (Date.now() - cached.ts < CACHE_TTL)) {
                    charData = cached.chars;
                    locData = cached.locs;
                    window.namecardsData = cached.namecards;
                    window.pfpsData = cached.pfps;
                    window.iconToNameHash = cached.iconToNameHash || {};
                    // Charge la table de rolls en tâche de fond si besoin
                    loadRollTable().catch(() => { });
                    gameDataReady = true;
                    buildHashToKey();
                    if (uidInput) {
                        uidInput.disabled = false;
                        uidInput.placeholder = t('ui.search.placeholder');
                    }
                    if (searchBtn) {
                        searchBtn.disabled = false;
                    }
                    if (loader) loader.innerText = "";
                    return true;
                }
            }

            // 2. Téléchargement des dictionnaires et de la table de rolls
            const [chars, locs, relics, namecards, pfps, weapons] = await Promise.all([
                fetch(`https://raw.githubusercontent.com/EnkaNetwork/API-docs/master/store/gi/avatars.json`).then(r => r.json()),
                fetch(`https://raw.githubusercontent.com/EnkaNetwork/API-docs/master/store/gi/locs.json`).then(r => r.json()),
                fetch(`https://raw.githubusercontent.com/EnkaNetwork/API-docs/master/store/gi/relics.json`).then(r => r.json()),
                fetch(`https://raw.githubusercontent.com/EnkaNetwork/API-docs/master/store/gi/namecards.json`).then(r => r.json()),
                fetch(`https://raw.githubusercontent.com/EnkaNetwork/API-docs/master/store/gi/pfps.json`).then(r => r.json()),
                fetch(`https://raw.githubusercontent.com/EnkaNetwork/API-docs/master/store/gi/weapons.json`).then(r => r.json()),
                loadRollTable().catch(() => { })
            ]);

            charData = chars;
            locData = locs;
            window.namecardsData = namecards;
            window.pfpsData = pfps;
            lastGameDataFetchTime = Date.now();

            // Remplissage du dictionnaire avec les Artéfacts
            if (relics && relics.Items && relics.Sets) {
                Object.values(relics.Items).forEach(item => {
                    if (item.Icon && item.SetId && relics.Sets[item.SetId]) {
                        const iconName = item.Icon.split('/').pop().replace('.png', '');
                        const nameHash = relics.Sets[item.SetId].Name;
                        if (iconName && nameHash) {
                            window.iconToNameHash[iconName] = nameHash;
                        }
                    }
                });
            }

            // Remplissage du dictionnaire avec les Armes
            if (weapons) {
                Object.values(weapons).forEach(weapon => {
                    const rawIcon = weapon.Icon || weapon.icon;
                    const iconName = rawIcon ? rawIcon.split('/').pop().replace('.png', '') : null;
                    const nameHash = weapon.NameTextMapHash || weapon.nameTextMapHash;
                    if (iconName && nameHash) {
                        window.iconToNameHash[iconName] = nameHash;
                    }
                });
            }

            // 3. Stockage natif ultra-rapide dans IndexedDB (zéro limite 5Mo)
            await idbSet(CACHE_KEY, {
                ts: Date.now(),
                chars, locs, namecards, pfps, weapons,
                iconToNameHash: window.iconToNameHash
            });

            if (loader) loader.innerText = "";
            gameDataReady = true;
            buildHashToKey();

            if (uidInput) {
                uidInput.disabled = false;
                uidInput.placeholder = t('ui.search.placeholder');
            }
            if (searchBtn) {
                searchBtn.disabled = false;
            }
            return true;
        } catch (e) {
            gameDataReady = false;
            gameDataPromise = null;
            if (loader) loader.innerText = t('error.filesErr');
            if (uidInput) {
                uidInput.placeholder = t('ui.search.error');
                uidInput.style.color = "#ef4444";
            }
            if (searchBtn) {
                searchBtn.disabled = false;
            }
            alert(t('error.gameData'));
            throw e;
        }
    })();

    return gameDataPromise;
}

function toggleSearchIcon(isLoaded) {
    const searchBtn = document.getElementById('searchBtn');
    const refreshBtn = document.getElementById('refreshBtn');
    if (!searchBtn) return;

    if (isLoaded) {
        searchBtn.innerHTML = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--text-always-white)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>`;
        searchBtn.type = 'button';
        searchBtn.onclick = (e) => { e.preventDefault(); clearSearch(); };
        searchBtn.classList.add('is-clear');

        if (refreshBtn) {
            refreshBtn.style.display = 'flex';
            const currentUid = (document.getElementById('uidInput')?.value || window.globalPersoUid || '').trim();
            const storedExpiry = currentUid ? sessionStorage.getItem(`guoba_cooldown_${currentUid}`) : null;
            const remaining = storedExpiry ? Math.max(0, Math.ceil((parseInt(storedExpiry, 10) - Date.now()) / 1000)) : 0;
            if (remaining > 0) {
                refreshBtn.disabled = true;
                refreshBtn.title = t('ui.search.cooldown', remaining);
                refreshBtn.setAttribute('aria-label', t('ui.search.cooldown', remaining));
            } else {
                refreshBtn.disabled = false;
                refreshBtn.title = t('ui.refreshBtn');
                refreshBtn.setAttribute('aria-label', t('ui.refreshBtn'));
            }
        }
    } else {
        searchBtn.innerHTML = `<img src="/assets/simulator/icons/icon_search_white.svg" alt="${t('ui.searchBtn')}" style="width: 20px; height: 20px;">`;
        searchBtn.type = 'submit';
        searchBtn.onclick = null;
        searchBtn.classList.remove('is-clear');

        if (refreshBtn) {
            refreshBtn.style.display = 'none';
            refreshBtn.classList.remove('is-spinning');
            refreshBtn.disabled = false;
        }
    }
}

let searchCooldownInterval = null;

function stopSearchCooldown() {
    if (searchCooldownInterval) {
        clearInterval(searchCooldownInterval);
        searchCooldownInterval = null;
    }
    const bar = document.getElementById('searchCooldownBar');
    if (bar) bar.classList.remove('is-active');

    const refreshBtn = document.getElementById('refreshBtn');
    if (refreshBtn) {
        refreshBtn.disabled = false;
        refreshBtn.title = t('ui.refreshBtn');
        refreshBtn.setAttribute('aria-label', t('ui.refreshBtn'));
    }
}

function startSearchCooldown(expiryTimestamp) {
    stopSearchCooldown();

    const bar = document.getElementById('searchCooldownBar');
    const textEl = document.getElementById('searchCooldownText');
    const refreshBtn = document.getElementById('refreshBtn');
    if (!bar || !textEl) return;

    const tick = () => {
        const remaining = Math.max(0, Math.ceil((expiryTimestamp - Date.now()) / 1000));
        if (remaining <= 0) {
            stopSearchCooldown();
            return;
        }
        textEl.textContent = t('ui.search.cooldown', remaining);
        if (!bar.classList.contains('is-active')) {
            bar.classList.add('is-active');
        }
        if (refreshBtn) {
            refreshBtn.disabled = true;
            refreshBtn.title = t('ui.search.cooldown', remaining);
            refreshBtn.setAttribute('aria-label', t('ui.search.cooldown', remaining));
        }
    };

    tick();
    searchCooldownInterval = setInterval(tick, 1000);
}

async function refreshProfile() {
    const refreshBtn = document.getElementById('refreshBtn');
    if (refreshBtn && (refreshBtn.disabled || refreshBtn.classList.contains('is-spinning'))) return;

    const uid = (document.getElementById('uidInput')?.value || window.globalPersoUid || '').trim();
    if (!uid) return;

    const storedExpiry = sessionStorage.getItem(`guoba_cooldown_${uid}`);
    const cooldownRemaining = storedExpiry ? Math.ceil((parseInt(storedExpiry, 10) - Date.now()) / 1000) : 0;
    if (cooldownRemaining > 0) {
        startSearchCooldown(parseInt(storedExpiry, 10));
        return;
    }

    if (refreshBtn) {
        refreshBtn.classList.add('is-spinning');
        refreshBtn.disabled = true;
    }
    try {
        await fetchUserData(uid, true);
    } catch (err) {
        console.error("Erreur lors du rafraîchissement du profil :", err);
    } finally {
        if (refreshBtn) {
            refreshBtn.classList.remove('is-spinning');
            const currentExpiry = sessionStorage.getItem(`guoba_cooldown_${uid}`);
            const rem = currentExpiry ? Math.max(0, Math.ceil((parseInt(currentExpiry, 10) - Date.now()) / 1000)) : 0;
            if (rem <= 0) {
                refreshBtn.disabled = false;
                refreshBtn.title = t('ui.refreshBtn');
                refreshBtn.setAttribute('aria-label', t('ui.refreshBtn'));
            }
        }
    }
}

function clearSearch() {
    stopSearchCooldown();
    const uidInput = document.getElementById('uidInput');
    if (uidInput) uidInput.value = '';
    window.history.pushState({}, '', window.location.pathname);
    document.title = t('page.title.default');
    window.currentPlayerNickname = null;
    globalPersoData = [];
    window.globalPersoData = [];
    window.globalPersoUid = null;
    setActiveTeamUid(null);
    window.userLeaderboardRanks = {};
    window.userLeaderboardRanksUid = null;
    if (window.hideCombatStatTooltip) window.hideCombatStatTooltip();
    if (window.hideBaseStatTooltip) window.hideBaseStatTooltip();
    if (window.hideArtifactStatTooltip) window.hideArtifactStatTooltip();
    if (window.hideArtifactScoreTooltip) window.hideArtifactScoreTooltip();
    if (window.hideGlobalTooltip) window.hideGlobalTooltip();
    if (window.hideTeammateTooltip) window.hideTeammateTooltip();
    if (window.hideEnkaTooltip) window.hideEnkaTooltip();
    if (typeof preloadedSplashUrls !== 'undefined') preloadedSplashUrls.clear();
    if (typeof decodedSplashImages !== 'undefined') decodedSplashImages.clear();
    sidebarSortState = { column: 'original', direction: 'desc' };
    const sidebar = document.getElementById('sidebar-list');
    if (sidebar) sidebar.innerHTML = '';
    updateSortArrows();

    const playerProfile = document.getElementById('player-profile');
    if (playerProfile) playerProfile.innerHTML = '';

    const evalContainer = document.getElementById('global-evaluation');
    if (evalContainer) evalContainer.style.display = 'none';

    const roadmapArea = document.getElementById('roadmap-sidebar-area');
    if (roadmapArea) roadmapArea.style.display = 'none';

    const topHeader = document.getElementById('top-header-area');
    if (topHeader) topHeader.style.display = 'none';

    toggleSearchIcon(false);
    updateSidebarNavActive('home');
    showSidebarNav();

    renderHome();
}

let inflightFetchPromise = null;
let inflightUid = null;

function hasUnknownShowcaseData(data) {
    if (!data) return false;

    // 1. Détection Namecard inconnue
    const playerInfo = data.playerInfo || {};
    if (playerInfo.nameCardId) {
        const namecards = window.namecardsData || {};
        if (Object.keys(namecards).length > 0 && !namecards[String(playerInfo.nameCardId)]) {
            console.log(`[Guoba] Namecard inconnue détectée : ${playerInfo.nameCardId}`);
            return true;
        }
    }

    // 2. Détection Photo de profil (PFP) inconnue
    const pp = playerInfo.profilePicture || {};
    if (pp.id) {
        const pfps = window.pfpsData || {};
        if (Object.keys(pfps).length > 0 && !pfps[String(pp.id)]) {
            console.log(`[Guoba] PFP inconnue détectée : ${pp.id}`);
            return true;
        }
    } else if (pp.avatarId) {
        if (charData && !charData[String(pp.avatarId)]) {
            console.log(`[Guoba] PFP (Avatar) inconnu détecté : ${pp.avatarId}`);
            return true;
        }
    }

    // 3. Détection Personnage, Arme ou Set inconnu dans la vitrine
    const avatarList = data.avatarInfoList || [];
    for (const perso of avatarList) {
        // Personnage inconnu
        const charId = perso.avatarId;
        if (charId && charData && !charData[String(charId)]) {
            return true;
        }

        // Équipements (Arme et Artéfacts)
        if (perso.equipList && Array.isArray(perso.equipList)) {
            for (const item of perso.equipList) {
                const flat = item.flat;
                if (!flat) continue;

                // Arme inconnue (nom non traduit dans locData)
                if (item.weapon) {
                    if (flat.nameTextMapHash && getText(flat.nameTextMapHash) === t('data.unknown')) {
                        return true;
                    }
                }

                // Artéfact (Set inconnu : nom de set non traduit dans locData)
                if (flat.itemType === 'ITEM_RELIQUARY') {
                    const targetHash = (window.iconToNameHash && flat.icon && window.iconToNameHash[flat.icon]) || flat.setNameTextMapHash;
                    if (targetHash && getText(targetHash) === t('data.unknown')) {
                        return true;
                    }
                }
            }
        }
    }

    return false;
}

async function fetchUserData(optionalUid, forceRefresh = false) {
    const uid = (optionalUid || document.getElementById('uidInput')?.value || '').trim();
    if (!uid) return alert(t('error.noUid'));

    if (!/^\d{9,10}$/.test(uid)) {
        return alert(t('error.invalidUid'));
    }

    const isMainPage = window.location.pathname === '/' || window.location.pathname === '';
    const hasMainLayout = Boolean(document.getElementById('player-profile') && document.querySelector('.main-content-menu'));
    if (!isMainPage || !hasMainLayout) {
        const uidInput = document.getElementById('uidInput');
        if (uidInput) uidInput.value = uid;
        const form = document.getElementById('sidebar-search-form');
        if (form && !isMainPage && typeof form.requestSubmit === 'function') {
            toggleSearchIcon(false);
            form.requestSubmit();
        } else {
            window.location.href = `/?uid=${encodeURIComponent(uid)}`;
        }
        return;
    }

    if (inflightFetchPromise && inflightUid === uid) {
        return inflightFetchPromise;
    }

    inflightUid = uid;
    inflightFetchPromise = (async () => {
        if (!gameDataReady) {
            const loader = document.getElementById('loading-msg');
            if (loader) loader.innerText = t('error.loadingV2');
            try {
                await loadGameData();
            } catch (err) {
                console.error("Erreur de chargement des données du jeu :", err);
                return;
            }
        }

        const loader = document.getElementById('loading-msg');

        const storedExpiry = sessionStorage.getItem(`guoba_cooldown_${uid}`);
        const cooldownRemaining = storedExpiry ? Math.ceil((parseInt(storedExpiry, 10) - Date.now()) / 1000) : 0;

        if (!forceRefresh && apiSessionCache[uid] && cooldownRemaining > 0) {
            startSearchCooldown(parseInt(storedExpiry, 10));
            const cachedData = apiSessionCache[uid].data;
            if (window.userLeaderboardRanksUid !== uid) {
                window.userLeaderboardRanks = {};
                window.userLeaderboardRanksUid = uid;
            }
            window.currentPlayerNickname = cachedData.playerInfo.nickname || t('data.unknownPlayer');
            await preloadConfigsForShowcase(cachedData, charData, locData, window.HASH_TO_KEY);
            await processData(cachedData, uid);
            renderPlayerProfile(cachedData.playerInfo, uid);
            renderGlobalEvaluation(cachedData.playerInfo);
            toggleSearchIcon(true);
            if (typeof window.fetchSidebarRanks === 'function') window.fetchSidebarRanks(uid);
            return;
        }

        showSkeletonCard();


        if (loader) loader.innerText = t('export.processing');

        // Récupération sécurisée via le backend Hono (1 seule requête Enka côté serveur + mise à jour leaderboard)
        const apiUrl = `/api/player/${uid}?includeEnka=1`;
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 30000);

        try {
            const res = await fetch(apiUrl, { signal: controller.signal });
            clearTimeout(timeoutId);
            if (!res.ok) {
                if (res.status === 404) throw new Error("404");
                else if (res.status === 429) throw new Error("429");
                else if (res.status === 424) throw new Error("424");
                else throw new Error("SERVER");
            }

            const payload = await res.json();
            const data = payload?.enkaData || payload;

            if (!data.avatarInfoList || data.avatarInfoList.length === 0) {
                alert(t('error.emptyShowcase'));
                clearSearch();

                const loader = document.getElementById('loading-msg');
                if (loader) loader.innerText = "";

                return;
            }

            // Le leaderboard est déjà synchronisé par GET /api/player/:uid côté serveur
            window.leaderboardUpdatePromise = Promise.resolve();
            window.userLeaderboardRanks = {};
            window.userLeaderboardRanksUid = uid;

            // Lecture du TTL dynamique Enka (en secondes) et démarrage du cooldown
            const ttlSec = (typeof data.ttl === 'number' && data.ttl > 0) ? data.ttl : 60;
            const expiry = Date.now() + (ttlSec * 1000);
            sessionStorage.setItem(`guoba_cooldown_${uid}`, String(expiry));
            startSearchCooldown(expiry);

            apiSessionCache[uid] = {
                data: data,
                timestamp: Date.now(),
                ttl: ttlSec
            };

            window.currentPlayerNickname = data.playerInfo.nickname || t('data.unknownPlayer');

            // Auto-rafraîchissement Enka si un élément de la vitrine est inconnu dans le cache actuel (perso, arme, set, PFP ou namecard)
            if (hasUnknownShowcaseData(data) && (Date.now() - lastGameDataFetchTime > 5 * 60 * 1000)) {
                console.log('[Guoba] Données inconnues détectées dans la vitrine (perso, arme, set, PFP ou namecard), actualisation Enka...');
                await loadGameData(true);
            }

            // Préchargement ultra-rapide des configurations nécessaires pour le showcase
            await preloadConfigsForShowcase(data, charData, locData, window.HASH_TO_KEY);

            await processData(data, uid);
            renderPlayerProfile(data.playerInfo, uid);

            renderGlobalEvaluation(data.playerInfo);

            if (loader) loader.innerText = "";
            toggleSearchIcon(true);
            if (typeof window.fetchSidebarRanks === 'function') window.fetchSidebarRanks(uid);

        } catch (e) {
            clearTimeout(timeoutId);
            if (loader) loader.innerText = "";

            if (e.name === 'AbortError') {
                alert(t('error.timeout'));
            } else if (e.message === '404') {
                alert(t('error.notFound'));
            } else if (e.message === '429') {
                alert(t('error.rateLimit'));
            } else if (e.message === '424') {
                alert(t('error.gameMaintenance'));
            } else if (e.message === 'SERVER') {
                alert(t('error.serverDown'));
            } else {
                alert(t('error.generic'));
            }
            clearSearch();
        }
    })().finally(() => {
        if (inflightUid === uid) {
            inflightFetchPromise = null;
            inflightUid = null;
        }
    });

    return inflightFetchPromise;
}

function renderPlayerProfile(playerInfo, uid) {
    const container = document.getElementById('player-profile');
    if (!container || !playerInfo) return;
    container.style.display = '';

    const namecardsData = window.namecardsData || {};
    const namecard = namecardsData[String(playerInfo.nameCardId)];
    let bannerUrl = (namecard && namecard.Icon) ? `https://enka.network${namecard.Icon}` : '';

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

    saveRecentProfile(uid, playerInfo, profilePicUrl, bannerUrl);
    container.innerHTML = renderPlayerProfileCard(playerInfo, uid, charData);
}

function getText(hash) {
    if (!hash) return t('data.unknown');
    if (!locData) return t('data.loading');
    const lang = locData[window.GUOBA_LANG] ? window.GUOBA_LANG
        : locData["fr"] ? "fr"
            : locData["en"] ? "en"
                : Object.keys(locData)[0];
    const key = String(hash);
    const val = locData[lang] ? locData[lang][key] : null;
    if (val) {
        return val.replace(/<[^>]*>/g, "");
    }
    return t('data.unknown');
}

function getLabel(label, fallbackIndex) {
    if (label === undefined || label === null) {
        return fallbackIndex !== undefined ? `Buff ${fallbackIndex + 1}` : '';
    }
    if (typeof label === 'string') return label;
    if (typeof label === 'object') {
        return label[window.GUOBA_LANG] ?? label.fr ?? label.en ?? Object.values(label)[0] ?? '';
    }
    return String(label);
}

function buildHashToKey() {
    const dict = {};
    const frDict = locData["fr"] || {};
    for (const [hash, nom] of Object.entries(frDict)) {
        if (WEAPON_NAME_MAPPING[nom]) dict[hash] = WEAPON_NAME_MAPPING[nom];
        if (SET_NAME_MAPPING[nom]) dict[hash] = SET_NAME_MAPPING[nom];
    }
    window.HASH_TO_KEY = dict;
}

function calculateBuffedStats(baseStats, currentStats, buffsList) {
    let buffed = { ...currentStats };
    buffsList.forEach(buff => {
        if (buff.active) applyBonus(buffed, baseStats, buff.bonuses, false);
    });
    buffsList.forEach(buff => {
        if (buff.active) applyBonus(buffed, baseStats, buff.bonuses, true);
    });
    return buffed;
}

function applyBonus(buffed, baseStats, bonuses, processScaling) {
    for (const [statKey, val] of Object.entries(bonuses)) {
        if (typeof val === 'object') {
            if (!processScaling) continue;
            if (statKey.endsWith('_scaling')) {
                const targetStatRaw = statKey.replace('_bonus_scaling', '');
                const targetStat = getShortKey(targetStatRaw) || mapTargetKey(targetStatRaw);
                const sourceStat = mapTargetKey(val.source);
                if (targetStat && sourceStat) {
                    const rawValue = buffed[sourceStat] || 0;
                    const baseline = val.baseline || 0;
                    const sourceValue = Math.max(0, rawValue - baseline);
                    let bonusValue = sourceValue * val.percent;

                    if (val.max !== undefined) {
                        bonusValue = Math.min(bonusValue, val.max);
                    }

                    buffed[targetStat] = (buffed[targetStat] || 0) + bonusValue;

                    if (targetStat === "atk_") buffed.atk += baseStats.atk * bonusValue;
                    else if (targetStat === "hp_") buffed.hp += baseStats.hp * bonusValue;
                    else if (targetStat === "def_") buffed.def += baseStats.def * bonusValue;
                }
            }
        } else {
            if (processScaling) continue;
            if (statKey === "atk_") buffed.atk += baseStats.atk * val;
            else if (statKey === "atk") buffed.atk += val;
            else if (statKey === "hp_") buffed.hp += baseStats.hp * val;
            else if (statKey === "hp") buffed.hp += val;
            else if (statKey === "def_") buffed.def += baseStats.def * val;
            else if (statKey === "def") buffed.def += val;
            else if (statKey === "critRate_" || statKey === "critDMG_" || statKey === "enerRech_") {
                let shortKey = getShortKey(statKey);
                if (shortKey) buffed[shortKey] += val * 100;
            } else if (statKey === "eleMas") {
                buffed.em += val;
            } else if (statKey === buffed.dmgBonusKey || statKey === 'elemental_dmg_') {
                buffed.dmgBonus += val * 100;
            } else if (statKey.endsWith('_dmg_')) {
                buffed[statKey] = (buffed[statKey] || 0) + val * 100;
            }
        }
    }
}

function getShortKey(longKey) {
    if (longKey === "critRate_") return "cr";
    if (longKey === "critDMG_") return "cd";
    if (longKey === "enerRech_") return "er";
    return null;
}

function mapTargetKey(keyPart) {
    if (keyPart === 'atk' || keyPart === 'atk_') return keyPart;
    if (keyPart === 'hp' || keyPart === 'hp_') return keyPart;
    if (keyPart === 'def' || keyPart === 'def_') return keyPart;
    if (keyPart === 'eleMas') return 'em';
    if (keyPart === 'enerRech' || keyPart === 'enerRech_') return 'er';
    if (keyPart === 'elemental_dmg' || keyPart === 'elemental_dmg_') return 'dmgBonus';
    if (keyPart.endsWith('_dmg') || keyPart.endsWith('_dmg_')) {
        return keyPart.endsWith('_') ? keyPart : keyPart + '_';
    }
    return null;
}

function toggleBuff(charIndex, buffIndex) {
    const p = globalPersoData[charIndex];
    if (!p) return;

    const targetBuff = p.buffs[buffIndex];
    const mode = targetBuff.selectMode || 'standard';

    const willBeActive = !targetBuff.active;

    if (mode === 'exclusive') {
        if (willBeActive) {
            p.buffs.forEach(b => {
                if (b.category === targetBuff.category) b.active = false;
            });
            targetBuff.active = true;
        } else {
            targetBuff.active = false;
        }
    } else if (mode === 'cumulative') {
        const groupBuffs = p.buffs.filter(b => b.category === targetBuff.category);
        const targetIndexInGroup = groupBuffs.indexOf(targetBuff);

        if (willBeActive) {
            groupBuffs.forEach((b, idx) => {
                if (idx <= targetIndexInGroup) b.active = true;
            });
        } else {
            groupBuffs.forEach((b, idx) => {
                if (idx >= targetIndexInGroup) b.active = false;
            });
        }
    } else {
        targetBuff.active = willBeActive;
    }

    p.buffedStats = calculateBuffedStats(p.baseStats, p.combatStats, p.buffs);

    // Mise à jour 100% in-place du DOM pour supprimer tout flicker d'icônes et de composants
    updateCombatStatsDOM(p, charIndex);
    updateBuffsPanelDOM(p);

    let config = p.charConfig || {};
    if (p.activeBuild) config = { ...config, ...p.activeBuild };
    const cardsContainer = document.getElementById('combat-stats-advice-cards');
    if (cardsContainer) {
        cardsContainer.innerHTML = renderCombatStatsAdviceCards(p, config);
    }

    const statTooltip = document.getElementById('combat-stat-tooltip');
    if (statTooltip && statTooltip.style.visibility === 'visible') {
        const hoveredRow = document.querySelector('.showcase-area-combat-stats .stat-row:hover');
        if (hoveredRow && hoveredRow.dataset.statKey) {
            window.showCombatStatTooltip(hoveredRow, charIndex, hoveredRow.dataset.statKey);
        }
    }
}

function getRefinedValue(val, rank) {
    if (Array.isArray(val)) {
        if (val.length === 2 && typeof val[0] === 'number') {
            return val[0] + (rank - 1) * val[1];
        } else if (val.length === 5) {
            return val[rank - 1];
        }
    }
    return val;
}

const CONFIG_NAME_ALIASES_EN_TO_FR = window.CONFIG_NAME_ALIASES_EN_TO_FR;

function resolveCharConfig(nom) {
    const charConfig = window.CHARACTER_CONFIG || {};
    const defaultConfig = window.DEFAULT_CONFIG || { weights: {}, bestSets: [], goodSets: [] };
    let safeNom = nom || "";
    if (safeNom.includes("Voyageuse")) {
        safeNom = safeNom.replace("Voyageuse", "Voyageur");
    }
    if (safeNom.includes("Manekin") || safeNom.includes("Manekina")) {
        safeNom = "Manekin";
    }
    const configKey = safeNom.replace(/\s+/g, '') || "Default";
    const aliases = window.CONFIG_NAME_ALIASES_EN_TO_FR || {};
    const norm = safeNom.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]/g, '').toLowerCase();

    return charConfig[configKey]
        || charConfig[safeNom]
        || charConfig[aliases[safeNom]]
        || charConfig[norm]
        || defaultConfig;
}

async function processData(data, uid = null) {
    if (!data.avatarInfoList) return;
    const initialUidStr = uid || document.getElementById('uidInput')?.value.trim() || new URLSearchParams(window.location.search).get('uid') || '';
    setActiveTeamUid(initialUidStr || null);
    const showcasePersos = [];

    const G_CHAR_CONFIG = window.CHARACTER_CONFIG || {};
    const G_WEAPON_PASSIVES = window.WEAPON_PASSIVES || {};
    const G_SET_PASSIVES = window.SET_PASSIVES || {};
    const G_DEFAULT_CONFIG = window.DEFAULT_CONFIG || { weights: {}, bestSets: [], goodSets: [] };
    window.ITEM_ICON_MAP = window.ITEM_ICON_MAP || {};

    data.avatarInfoList.forEach(perso => {
        const id = perso.avatarId;
        const getKey = (obj, key) => {
            if (!obj) return undefined;
            if (obj[key] !== undefined) return obj[key];
            const lowerKey = key.charAt(0).toLowerCase() + key.slice(1);
            if (obj[lowerKey] !== undefined) return obj[lowerKey];
            return undefined;
        };
        let infoKey = String(id);
        if ([10000005, 10000007, 10000117, 10000118].includes(id) && perso.skillDepotId) {
            const compoundKey = `${id}-${perso.skillDepotId}`;
            if (charData[compoundKey]) infoKey = compoundKey;
        }
        const info = charData[infoKey] || {};
        let nameHash = getKey(info, "NameTextMapHash");
        let nom = getText(nameHash);
        let iconNameRaw = getKey(info, "SideIconName")
            || getKey(info, "sideIconName")
            || getKey(info, "IconName")
            || getKey(info, "iconName")
            || getKey(info, "icon");

        const elemKey = getKey(info, "Element");
        const elemInfo = ELEMENT_DATA[elemKey] || { id: 30, key: "physical_dmg_" };

        if (!nom || nom === t('data.unknown')) {
            if (iconNameRaw) {
                const clean = iconNameRaw.replace(/\.png$/i, "");
                nom = clean.split('_').pop();
            } else {
                nom = t('data.unknown');
            }
        }

        if (nom && ([10000005, 10000007, 10000117, 10000118].includes(id) || nom.includes("Player") || nom === "Traveler" || nom === "Voyageur" || nom.includes("Voyageur") || nom.includes("Manekin"))) {
            const isFr = (window.GUOBA_LANG === 'fr' || (!window.GUOBA_LANG && document.documentElement.lang === 'fr'));
            let baseName = t('data.traveler');

            if (id === 10000117) {
                baseName = "Manekin";
            } else if (id === 10000118) {
                baseName = "Manekina";
            } else if (isFr) {
                if (id === 10000007) {
                    baseName = "Voyageuse";
                } else if (id === 10000005) {
                    baseName = "Voyageur";
                }
            }

            const elementToSuffix = {
                "Wind": "Anemo",
                "Rock": "Geo",
                "Electric": "Electro",
                "Grass": "Dendro",
                "Water": "Hydro",
                "Fire": "Pyro",
                "Ice": "Cryo"
            };
            const frElementToSuffix = {
                "Wind": "Anémo",
                "Rock": "Géo",
                "Electric": "Électro",
                "Grass": "Dendro",
                "Water": "Hydro",
                "Fire": "Pyro",
                "Ice": "Cryo"
            };

            const suffix = isFr ? frElementToSuffix[elemKey] : elementToSuffix[elemKey];

            if (suffix) {
                nom = isFr ? `${baseName} ${suffix}` : `${suffix} ${baseName}`;
            } else {
                nom = baseName;
            }
        }

        const qualityType = getKey(info, "QualityType");
        const rarity = (qualityType === "QUALITY_ORANGE" || qualityType === "QUALITY_ORANGE_SP") ? 5 : 4;
        const level = perso.propMap['4001'] ? parseInt(perso.propMap['4001'].val) : 0;
        const constellations = perso.talentIdList ? perso.talentIdList.length : 0;

        const WEAPON_TYPE_MAP = {
            "WEAPON_SWORD_ONE_HAND": "sword",
            "WEAPON_CLAYMORE": "claymore",
            "WEAPON_POLE": "pole",
            "WEAPON_BOW": "bow",
            "WEAPON_CATALYST": "catalyst"
        };
        const wTypeRaw = getKey(info, "WeaponType");
        const charWeaponKey = WEAPON_TYPE_MAP[wTypeRaw] || "unknown";


        let sideIconUrl = "https://enka.network/ui/UI_AvatarIcon_Side_Unknown.png";
        let splashUrl = "https://enka.network/ui/UI_Gacha_AvatarImg_Unknown.webp";


        if (iconNameRaw && typeof iconNameRaw === 'string') {

            if (iconNameRaw.startsWith("/ui/")) {
                sideIconUrl = `https://enka.network${iconNameRaw}`;

                let cleanName = iconNameRaw
                    .replace("/ui/", "")
                    .replace(/\.png$/i, "")
                    .replace(/\.webp$/i, "")
                    .replace("UI_AvatarIcon_Side_", "")
                    .replace("UI_AvatarIcon_", "");

                const splashExt = cleanName.includes("Mannequin") ? "png" : "webp";
                splashUrl = `https://enka.network/ui/UI_Gacha_AvatarImg_${cleanName}.${splashExt}`;
            }
            else {
                let cleanName = iconNameRaw
                    .replace(/\.png$/i, "")
                    .replace(/\.webp$/i, "")
                    .replace(/^UI_AvatarIcon_Side_/, "")
                    .replace(/^UI_AvatarIcon_/, "");

                if (!cleanName.includes("/")) {
                    sideIconUrl = `https://enka.network/ui/UI_AvatarIcon_Side_${cleanName}.png`;
                    const splashExt = cleanName.includes("Mannequin") ? "png" : "webp";
                    splashUrl = `https://enka.network/ui/UI_Gacha_AvatarImg_${cleanName}.${splashExt}`;
                }
            }
        }

        const costumeId = perso.costumeId || null;
        if (costumeId && info.Costumes && info.Costumes[costumeId]) {
            const costume = info.Costumes[costumeId];
            if (costume.SideIcon)
                sideIconUrl = `https://enka.network${costume.SideIcon}`;
            if (costume.Art)
                splashUrl = `https://enka.network${costume.Art.replace(/\.png$/i, '.webp')}`;
        }

        const talents = [];
        const skillOrder = getKey(info, "SkillOrder");
        const skillsMap = getKey(info, "Skills");

        if (skillOrder) {
            skillOrder.forEach(skillId => {
                let lvl = perso.skillLevelMap[skillId] || 0;
                let iconName = skillsMap && skillsMap[skillId] ? skillsMap[skillId] : "Skill_A_01";

                let talentUrl = "";
                if (iconName.startsWith("/ui/")) {
                    talentUrl = `https://enka.network${iconName}`;
                } else {
                    talentUrl = `https://enka.network/ui/${iconName}.png`;
                }

                talents.push({ level: lvl, icon: talentUrl });
            });
        }

        const fp = perso.fightPropMap;
        const baseStats = { hp: fp[1] || 0, atk: fp[4] || 0, def: fp[7] || 0 };
        const combatStats = {
            hp: fp[2000], atk: fp[2001], def: fp[2002], em: fp[28],
            cr: fp[20] * 100, cd: fp[22] * 100, er: fp[23] * 100,
            hb: (fp[26] || 0) * 100,
            dmgBonus: (fp[elemInfo.id] || 0) * 100,
            dmgBonusKey: elemInfo.key
        };
        if (ELEMENT_DATA) {
            Object.values(ELEMENT_DATA).forEach(el => {
                if (el.key && el.id && fp[el.id] !== undefined) {
                    combatStats[el.key] = (fp[el.id] || 0) * 100;
                }
            });
        }
        if (fp[30] !== undefined) {
            combatStats['physical_dmg_'] = (fp[30] || 0) * 100;
        }

        const artefacts = [];
        let weapon = null;
        let setsCounter = {};

        perso.equipList.forEach(item => {
            const flat = item.flat;
            if (item.weapon) {
                const main = flat.weaponStats && flat.weaponStats[0] ? formatStat(flat.weaponStats[0].appendPropId, flat.weaponStats[0].statValue) : null;
                const sub = flat.weaponStats && flat.weaponStats[1] ? formatStat(flat.weaponStats[1].appendPropId, flat.weaponStats[1].statValue) : null;
                //const weaponNameFR = getText(flat.nameTextMapHash);
                //const weaponKey = WEAPON_NAME_MAPPING[weaponNameFR] || weaponNameFR;
                const weaponKey = (window.HASH_TO_KEY && window.HASH_TO_KEY[flat.nameTextMapHash]) || flat.nameTextMapHash;

                weapon = {
                    //name: weaponNameFR,
                    id: item.itemId || null,
                    name: getText(flat.nameTextMapHash),
                    key: weaponKey,
                    level: item.weapon.level,
                    promoteLevel: item.weapon.promoteLevel || 0,
                    ascension: item.weapon.promoteLevel || 0,
                    rank: (item.weapon.affixMap ? Object.values(item.weapon.affixMap)[0] : 0) + 1,
                    icon: `https://enka.network/ui/${flat.icon}.png`,
                    baseAtk: main,
                    subStat: sub,
                    stars: flat.rankLevel
                }
                window.ITEM_ICON_MAP[weaponKey] = `https://enka.network/ui/${flat.icon}.png`;
                ;
            }
            if (flat.itemType === "ITEM_RELIQUARY") {
                let targetHash = flat.setNameTextMapHash;

                if (window.iconToNameHash && flat.icon) {
                    const newHash = window.iconToNameHash[flat.icon];
                    if (newHash) {
                        targetHash = newHash;
                    }
                }

                //const nomSetFR = getText(targetHash);
                //const setKey = SET_NAME_MAPPING[nomSetFR] || "UnknownSet";
                const setKey = (window.HASH_TO_KEY && window.HASH_TO_KEY[targetHash]) || "UnknownSet";
                setsCounter[setKey] = (setsCounter[setKey] || 0) + 1;

                const subs = [];
                if (flat.reliquarySubstats) {
                    flat.reliquarySubstats.forEach(s => {
                        subs.push(formatStat(s.appendPropId, s.statValue));
                    });
                }

                const extractedSetId = flat.setId || (flat.icon ? (String(flat.icon).match(/UI_RelicIcon_(\d+)/)?.[1] || null) : null);

                artefacts.push({
                    type: flat.equipType,
                    setKey: setKey,
                    setId: extractedSetId,
                    //setName: nomSetFR,
                    setName: getText(targetHash),
                    icon: `https://enka.network/ui/${flat.icon}.png`,
                    mainStat: formatStat(flat.reliquaryMainstat.mainPropId, flat.reliquaryMainstat.statValue),
                    subStats: subs,
                    level: item.reliquary.level - 1,
                    stars: flat.rankLevel
                });
                if (!window.ITEM_ICON_MAP[setKey]) {
                    window.ITEM_ICON_MAP[setKey] = `https://enka.network/ui/${flat.icon}.png`;
                }
            }
        });

        let buffs = [];

        const addBuffs = (sourceName, category, configData, selectMode = 'standard', weaponRank = 1) => {
            const resolveStats = (statsObj) => {
                const resolved = {};
                if (!statsObj) return resolved;
                for (const [k, v] of Object.entries(statsObj)) {
                    if (k === 'active' || k === 'condition' || k === 'autoCondition' || k === 'selectMode' || k === 'label' || k === 'cons' || k === 'maxCons') {
                        continue;
                    }
                    if (typeof v === 'object' && v.percent) {
                        resolved[k] = { ...v, percent: getRefinedValue(v.percent, weaponRank) };
                    } else {
                        resolved[k] = getRefinedValue(v, weaponRank);
                    }
                }
                return resolved;
            };

            if (Array.isArray(configData)) {
                configData.forEach((item, idx) => {
                    if (!item) return;

                    if (item.condition) {
                        const isTraveler = ([10000005, 10000007, 10000117, 10000118].includes(id) || nom === "Traveler" || nom === "Voyageur" || nom.includes("Voyageur") || nom.includes("Traveler") || nom.includes("Manekin"));
                        if (item.condition === "traveler_only" && !isTraveler) return;
                        if (item.condition === "traveler_only_r1" && (!isTraveler || weaponRank > 1)) return;
                        if (item.condition === "traveler_only_r2+" && (!isTraveler || weaponRank < 2)) return;
                    }

                    const finalStats = resolveStats(item.stats);
                    let name = getLabel(item.label, idx);
                    let isActive = item.active !== undefined ? item.active : true;
                    if (selectMode === 'exclusive' && item.active === undefined) {
                        isActive = (idx === configData.length - 1);
                    }
                    const buffObj = {
                        id: `${category}_${idx}`,
                        category,
                        name,
                        bonuses: finalStats,
                        active: isActive,
                        selectMode: selectMode
                    };
                    if (item.autoCondition) {
                        buffObj.autoCondition = item.autoCondition;
                        buffObj.defaultActive = isActive;
                    }
                    buffs.push(buffObj);
                });
            } else {
                if (configData.condition) {
                    const isTraveler = ([10000005, 10000007, 10000117, 10000118].includes(id) || nom === "Traveler" || nom === "Voyageur" || nom.includes("Voyageur") || nom.includes("Traveler") || nom.includes("Manekin"));
                    if (configData.condition === "traveler_only" && !isTraveler) return;
                    if (configData.condition === "traveler_only_r1" && (!isTraveler || weaponRank > 1)) return;
                    if (configData.condition === "traveler_only_r2+" && (!isTraveler || weaponRank < 2)) return;
                }
                const finalStats = resolveStats(configData);
                let isActive = configData.active !== undefined ? configData.active : true;
                for (const [statKey, val] of Object.entries(finalStats)) {
                    if (typeof val === 'object' && statKey.endsWith('_scaling')) {
                        const targetStat = statKey.replace('_bonus_scaling', '');
                        const percentDisplay = (val.percent * 100).toFixed(2) + "%";
                        const buffObj = {
                            id: `${category}_${statKey}`, category,
                            name: `${STAT_LABELS[targetStat]} (+${percentDisplay} ${val.source})`,
                            bonuses: { [statKey]: val }, active: isActive, selectMode: selectMode
                        };
                        if (configData.autoCondition) {
                            buffObj.autoCondition = configData.autoCondition;
                            buffObj.defaultActive = isActive;
                        }
                        buffs.push(buffObj);
                        continue;
                    }
                    if (typeof val !== 'object') {
                        const valDisplay = (val < 2) ? Math.round(val * 100) + "%" : val;
                        const buffObj = {
                            id: `${category}_${statKey}`, category,
                            name: `${STAT_LABELS[statKey]} (+${valDisplay})`,
                            bonuses: { [statKey]: val }, active: isActive, selectMode: selectMode
                        };
                        if (configData.autoCondition) {
                            buffObj.autoCondition = configData.autoCondition;
                            buffObj.defaultActive = isActive;
                        }
                        buffs.push(buffObj);
                    }
                }
            }
        };

        const rawConfig = resolveCharConfig(nom);

        let activeBuild = null;
        let scoringConfig = { ...rawConfig };

        if (rawConfig.builds) {
            let bestBuildKey = null;
            let maxEfficiency = -1;

            Object.entries(rawConfig.builds).forEach(([key, build]) => {
                const tempConfig = { ...rawConfig, ...build };

                const clonedArtefacts = artefacts.map(a => ({ ...a }));
                const simulation = calculateCharacterScore({ artefacts: clonedArtefacts }, tempConfig);

                const potential = calculateMaxTheoreticalScore({ artefacts: artefacts }, tempConfig);

                let efficiency = 0;
                if (potential && potential.score > 0) {
                    efficiency = simulation.score / potential.score;
                }

                if (efficiency > maxEfficiency) {
                    maxEfficiency = efficiency;
                    bestBuildKey = key;
                }
            });

            if (!bestBuildKey) bestBuildKey = Object.keys(rawConfig.builds)[0];
            activeBuild = rawConfig.builds[bestBuildKey];
            activeBuild.key = bestBuildKey;
            scoringConfig = { ...rawConfig, ...activeBuild };
        }

        if (weapon && G_WEAPON_PASSIVES[weapon.key]) {
            const wConfig = G_WEAPON_PASSIVES[weapon.key];
            const isAdvanced = wConfig.buffs && Array.isArray(wConfig.buffs);
            const isGrouped = isAdvanced && wConfig.buffs.length > 0 && (wConfig.buffs[0].buffs || wConfig.buffs[0].data);
            if (isGrouped) {
                wConfig.buffs.forEach(group => {
                    const list = group.data || group.buffs;
                    if (list && list.length > 0) {
                        const grpLabel = getLabel(group.category);
                        const categoryName = grpLabel ? `${weapon.name} - ${grpLabel} ${t('ui.buff.weapon')}` : `${weapon.name} ${t('ui.buff.weapon')}`;
                        addBuffs(weapon.key, categoryName, list, group.selectMode || 'standard', weapon.rank);
                    }
                });
            } else {
                const wMode = isAdvanced ? (wConfig.selectMode || 'standard') : 'standard';
                const wData = isAdvanced ? wConfig.buffs : wConfig;
                addBuffs(weapon.key, `${weapon.name} ${t('ui.buff.weapon')}`, wData, wMode, weapon.rank);
            }
        }

        if (G_SET_PASSIVES) {
            for (const [setKey, count] of Object.entries(setsCounter)) {
                if (G_SET_PASSIVES[setKey]) {
                    const setBonuses = G_SET_PASSIVES[setKey];
                    const setName = artefacts.find(a => a.setKey === setKey)?.setName || setKey;
                    const setCategory = `${setName} ${t('ui.buff.set')}`;
                    const mode = setBonuses.selectMode || 'standard';
                    if (count >= 2 && setBonuses[2]) addBuffs(setName, setCategory, setBonuses[2], mode);
                    if (count >= 4 && setBonuses[4]) addBuffs(setName, setCategory, setBonuses[4], mode);
                }
            }
        }

        if (scoringConfig.buffs) {
            scoringConfig.buffs.forEach(group => {
                const list = group.data || group.buffs;
                if (list) {
                    const filteredBuffs = list.filter(b => {
                        if (b.cons !== undefined && constellations < b.cons) return false;
                        if (b.maxCons !== undefined && constellations > b.maxCons) return false;
                        return true;
                    });
                    if (filteredBuffs.length > 0) {
                        addBuffs(nom, getLabel(group.category), filteredBuffs, group.selectMode);
                    }
                }
            });
        }

        const buffedStats = calculateBuffedStats(baseStats, combatStats, buffs);

        const persoObj = {
            id: id, nom, rarity, level, ascension: (perso.propMap && perso.propMap['1002']) ? parseInt(perso.propMap['1002'].val, 10) : 0, cons: constellations, talents,
            image: sideIconUrl, splashArt: splashUrl, combatStats, buffedStats, baseStats, fightPropMap: fp,
            weapon, artefacts, setsCounter, buffs, evaluation: null, weights: null,
            charWeapon: charWeaponKey,
            charConfig: rawConfig,
            activeBuild: activeBuild,
            costumeId: costumeId,
            friendship: (perso.fetterInfo && perso.fetterInfo.expLevel) ? perso.fetterInfo.expLevel : 0,
            skillDepotId: perso.skillDepotId || null,
            nameTextMapHash: nameHash || null
        };

        if (activeBuild && activeBuild.team) {
            const effectiveTeam = getEffectiveTeam(persoObj);
            updateResonanceBuffs(persoObj, effectiveTeam);
            updateTeammateBuffs(persoObj, effectiveTeam);
            updateConditionalBuffs(persoObj, effectiveTeam);
        }

        const potentialMax = calculateMaxTheoreticalScore(persoObj, scoringConfig);
        persoObj.evaluation = calculateCharacterScore(persoObj, scoringConfig, potentialMax.totalRolls);
        persoObj.weights = scoringConfig.weights;

        showcasePersos.push(persoObj);
    });

    const currentUidStr = uid || document.getElementById('uidInput')?.value.trim() || new URLSearchParams(window.location.search).get('uid') || '';
    globalPersoData = await mergeShowcaseWithSnapshots(currentUidStr, showcasePersos, locData);

    setUserData(data, currentUidStr);
    setCharacterList(globalPersoData);
    window.globalPersoData = globalPersoData;
    window.globalPersoUid = currentUidStr || null;
    window.lastKnownCharacters = globalPersoData;
    window.lastKnownCharactersUid = currentUidStr || null;
    if (currentUidStr) {
        idbSet(`guoba_cached_chars_${currentUidStr}`, globalPersoData).catch(() => {});
    }

    if (typeof window.updateArchivedCountLabel === 'function') {
        window.updateArchivedCountLabel();
    }

    renderSidebar();
    hideSidebarNav();
    if (globalPersoData.length > 0) {
        const urlParams = new URLSearchParams(window.location.search);
        const urlUid = urlParams.get('uid');
        const urlView = urlParams.get('view');
        const urlChar = urlParams.get('char');

        let targetIdx = 0;
        if (urlChar) {
            const found = findCharacterIndexByUrlName(globalPersoData, urlChar);
            if (found !== -1) targetIdx = found;
        }

        const isUrlRoadmap = (urlView === 'account-review' || urlView === 'roadmap') && (!urlUid || urlUid === currentUidStr);
        if (isUrlRoadmap) {
            showAccountRoadmap();
        } else {
            renderShowcase(targetIdx);
        }
        preloadSplashArts(globalPersoData, targetIdx);
    }
}

function findCharacterIndexByUrlName(characters, urlChar) {
    if (!characters || !urlChar) return -1;
    const cleanUrl = urlChar.toLowerCase().replace(/_/g, ' ').trim();
    return characters.findIndex(p => {
        if (!p || !p.nom) return false;
        const cleanNom = p.nom.toLowerCase().trim();
        if (cleanNom === cleanUrl) return true;
        if (cleanNom.replace(/[^a-z0-9]/g, '') === cleanUrl.replace(/[^a-z0-9]/g, '')) return true;
        if (cleanUrl.includes('traveler') || cleanUrl.includes('voyageur')) {
            const elems = ['anemo', 'geo', 'electro', 'dendro', 'hydro', 'pyro', 'cryo'];
            for (const el of elems) {
                if (cleanUrl.includes(el) && cleanNom.normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes(el)) return true;
            }
        }
        if (cleanUrl.includes('manekin') && cleanNom.includes('manekin')) return true;
        return false;
    });
}

const preloadedSplashUrls = new Set();
const decodedSplashImages = new Map();

function preloadSplashArts(characters, activeIndex = 0) {
    if (!characters || characters.length === 0 || typeof window === 'undefined') return;

    // 1. Priorité immédiate : Splash art du personnage actif (High priority + GPU decode)
    const activeChar = characters[activeIndex];
    const activeSplash = activeChar?.splashArt;
    if (activeSplash && !activeSplash.includes('Unknown') && !preloadedSplashUrls.has(activeSplash)) {
        preloadedSplashUrls.add(activeSplash);
        const priorityImg = new Image();
        priorityImg.fetchPriority = 'high';
        priorityImg.src = activeSplash;
        decodedSplashImages.set(activeSplash, priorityImg);
        if ('decode' in priorityImg) {
            priorityImg.decode().catch(() => { });
        }
    }

    // 2. Préchargement et pré-décodage GPU en arrière-plan des autres personnages (jusqu'à 12 persos)
    const queue = [];
    characters.forEach((p, idx) => {
        if (idx !== activeIndex && p.splashArt && !p.splashArt.includes('Unknown') && !preloadedSplashUrls.has(p.splashArt)) {
            preloadedSplashUrls.add(p.splashArt);
            queue.push(p.splashArt);
        }
    });

    if (queue.length === 0) return;

    const runIdlePreload = () => {
        queue.forEach((url, i) => {
            setTimeout(async () => {
                const img = new Image();
                img.fetchPriority = 'low';
                img.src = url;
                decodedSplashImages.set(url, img);
                if ('decode' in img) {
                    try {
                        await img.decode();
                    } catch (e) {
                        // Ignore decode aborts on rapid navigation
                    }
                }
            }, i * 80);
        });
    };

    if ('requestIdleCallback' in window) {
        window.requestIdleCallback(() => runIdlePreload(), { timeout: 2000 });
    } else {
        setTimeout(runIdlePreload, 150);
    }
}

function renderSidebar(activeOriginalIndex = 0) {
    renderSidebarList(globalPersoData, activeOriginalIndex, sidebarSortState, (charIdx) => {
        renderShowcase(charIdx);
    });
    updateSortArrows();

    const roadmapArea = document.getElementById('roadmap-sidebar-area');
    if (roadmapArea) {
        roadmapArea.style.display = (globalPersoData && globalPersoData.length > 0) ? 'block' : 'none';
        const btn = document.getElementById('roadmapSidebarBtn');
        if (btn) btn.style.display = 'flex';
        const sk = document.getElementById('roadmap-skeleton-tmp');
        if (sk) sk.style.display = 'none';
    }
}

function renderToolbar(index) {
    const p = globalPersoData[index];
    const container = document.getElementById('toolbar-controls');
    if (!container || !p) return;
    container.innerHTML = renderToolbarControls(p, index);
}

function switchBuild(charIndex, buildKey) {
    const idx = parseInt(charIndex, 10);

    const p = globalPersoData[idx];
    if (!p) return;

    const newBuild = p.charConfig.builds[buildKey];
    if (!newBuild) return;

    p.activeBuild = newBuild;
    p.activeBuild.key = buildKey;

    const newScoringConfig = { ...p.charConfig, ...newBuild };
    p.weights = newScoringConfig.weights;

    const effectiveTeam = getEffectiveTeam(p);
    updateResonanceBuffs(p, effectiveTeam);
    updateTeammateBuffs(p, effectiveTeam);
    updateConditionalBuffs(p, effectiveTeam);

    const potentialMax = calculateMaxTheoreticalScore(p, newScoringConfig);
    p.evaluation = calculateCharacterScore(p, newScoringConfig, potentialMax.totalRolls);

    renderSidebar(idx);
    renderShowcase(idx);

    const effectiveUid = document.getElementById('uidInput')?.value.trim() || new URLSearchParams(window.location.search).get('uid') || '';
    if (effectiveUid) {
        updateSnapshotCharacter(effectiveUid, p);
    }
}

function applyCustomTeamUpdate(charIndex) {
    const idx = parseInt(charIndex, 10);
    const p = globalPersoData[idx];
    if (!p || !p.activeBuild) return;

    const effectiveTeam = getEffectiveTeam(p);
    updateResonanceBuffs(p, effectiveTeam);
    updateTeammateBuffs(p, effectiveTeam);
    updateConditionalBuffs(p, effectiveTeam);

    renderToolbar(idx);
    updateCombatStatsDOM(p, idx);
    updateSpiderChartDOM(p);

    const activeBuffsEl = document.getElementById('active-buffs-section');
    if (activeBuffsEl) {
        const wrapper = document.createElement('div');
        wrapper.innerHTML = renderActiveBuffsSection(p, idx);
        const newSection = wrapper.querySelector('#active-buffs-section');
        if (newSection) {
            activeBuffsEl.replaceWith(newSection);
        }
    }

    let config = p.charConfig || {};
    if (p.activeBuild) config = { ...config, ...p.activeBuild };
    const cardsContainer = document.getElementById('combat-stats-advice-cards');
    if (cardsContainer) {
        cardsContainer.innerHTML = renderCombatStatsAdviceCards(p, config);
    }

    refreshTeamCustomizerModal(p, globalPersoData);
}

function openTeamCustomizer(charIndex, slotIndex = 0) {
    const idx = parseInt(charIndex, 10);
    const p = globalPersoData[idx];
    if (!p) return;
    openTeamCustomizerModal(p, idx, parseInt(slotIndex, 10) || 0, globalPersoData);
}

function selectTeamCustomizerSlot(charIndex, slotIndex) {
    const idx = parseInt(charIndex, 10);
    const p = globalPersoData[idx];
    if (!p) return;
    setTeamCustomizerSlot(p, idx, parseInt(slotIndex, 10) || 0, globalPersoData);
}

function selectCustomTeammate(charIndex, slotIndex, candidateKey) {
    const idx = parseInt(charIndex, 10);
    const p = globalPersoData[idx];
    if (!p) return;
    if (setCustomTeammate(p, parseInt(slotIndex, 10), candidateKey)) {
        applyCustomTeamUpdate(idx);
    }
}

function resetCustomTeamAction(charIndex) {
    const idx = parseInt(charIndex, 10);
    const p = globalPersoData[idx];
    if (!p) return;
    if (resetCustomTeam(p)) {
        applyCustomTeamUpdate(idx);
    }
}

function adaptCustomTeamToBox(charIndex) {
    const idx = parseInt(charIndex, 10);
    const p = globalPersoData[idx];
    if (!p) return;
    if (adaptTeamToOwnedBox(p, globalPersoData) > 0) {
        applyCustomTeamUpdate(idx);
    }
}

function closeTeamCustomizer() {
    closeTeamCustomizerModal();
}

function updateResonanceBuffs(p, teamData) {
    if (!teamData) return;

    p.buffs = p.buffs.filter(b => b.category !== t('buff.category.resonance'));

    const guaranteed = {};
    const potential = {};

    const charElement = p.combatStats.dmgBonusKey ? p.combatStats.dmgBonusKey.replace('_dmg_', '') : null;
    if (charElement) guaranteed[charElement] = 1;

    teamData.forEach(mate => {
        if (typeof mate.element === 'string' && mate.element) {
            const el = mate.element.toLowerCase();
            guaranteed[el] = (guaranteed[el] || 0) + 1;
        }
        else if (Array.isArray(mate.element)) {
            const uniqueElems = [...new Set(mate.element.filter(Boolean).map(el => String(el).toLowerCase()))];
            if (uniqueElems.length === 1) {
                const el = uniqueElems[0];
                guaranteed[el] = (guaranteed[el] || 0) + 1;
            } else if (uniqueElems.length > 1) {
                uniqueElems.forEach(el => {
                    potential[el] = (potential[el] || 0) + 1;
                });
            }
        }
    });

    Object.keys(RESONANCE_DATA).forEach(elem => {
        const countG = guaranteed[elem] || 0;
        const countP = potential[elem] || 0;
        const total = countG + countP;

        if (total >= 2) {
            const resData = RESONANCE_DATA[elem];
            const isActive = resData.active !== undefined ? resData.active : (countG >= 2);

            p.buffs.push({
                id: `res_${elem}`,
                category: t('buff.category.resonance'),
                name: resData.name,
                bonuses: resData.stats,
                active: isActive,
                selectMode: 'standard'
            });
        }
    });

    p.buffedStats = calculateBuffedStats(p.baseStats, p.combatStats, p.buffs);
}

function resolveTeammateName(name, element = null) {
    if (name === "PlayerBoy" || name === "PlayerGirl" || name === "Traveler" || name === "Voyageur") {
        if (element) {
            const capElem = element.charAt(0).toUpperCase() + element.slice(1).toLowerCase();
            name = `Traveler ${capElem}`;
        }
    }

    const lang = (typeof window !== 'undefined' && window.GUOBA_LANG) || (typeof localStorage !== 'undefined' ? localStorage.getItem('guoba_lang') : null) || 'fr';
    const alias = (typeof window !== 'undefined' && window.TEAMMATE_NAME_ALIASES?.[name]) || TEAMMATE_NAME_ALIASES?.[name];
    if (alias) return alias[lang] ?? alias.en ?? alias.fr ?? name;

    if (lang === 'fr') {
        const CONFIG_ALIASES = (typeof window !== 'undefined' && window.CONFIG_NAME_ALIASES_EN_TO_FR) || CONFIG_NAME_ALIASES_EN_TO_FR || {};
        return CONFIG_ALIASES[name] ?? name;
    }
    return name;
}

function resolveTeammateNames(teamData) {
    return teamData.filter(mate => typeof mate.name === 'string');
}

function updateTeammateBuffs(p, teamData) {
    if (!teamData) return;

    p.buffs = p.buffs.filter(b => b.source !== 'teammate');

    // Déterminer le slot du personnage actuellement évalué (p)
    let currentCharSlot = 1;
    if (p.activeBuild && p.activeBuild.slot !== undefined && p.activeBuild.slot !== null) {
        currentCharSlot = parseInt(p.activeBuild.slot, 10);
    } else if (Array.isArray(teamData)) {
        const takenSlots = new Set(
            teamData
                .map(m => (m && m.slot !== undefined && m.slot !== null) ? parseInt(m.slot, 10) : null)
                .filter(s => s !== null && !isNaN(s))
        );
        if (takenSlots.size > 0) {
            for (let s = 1; s <= 4; s++) {
                if (!takenSlots.has(s)) {
                    currentCharSlot = s;
                    break;
                }
            }
        }
    }

    const isSlotEligible = (buffDef) => {
        if (!buffDef) return true;
        const targetSlot = buffDef.slot ?? buffDef.targetSlot;
        if (targetSlot === undefined || targetSlot === null) return true;
        const allowedSlots = Array.isArray(targetSlot)
            ? targetSlot.map(s => parseInt(s, 10))
            : [parseInt(targetSlot, 10)];
        return allowedSlots.includes(currentCharSlot);
    };

    const NON_STACKABLE_TEAMMATE_WEAPONS = new Set([
        "ThrillingTalesOfDragonSlayers"
    ]);
    const NON_STACKABLE_TEAMMATE_SETS = new Set([
        "NoblesseOblige",
        "TenacityOfTheMillelith",
        "ScrollOfTheHeroOfCinderCity",
        "Instructor",
        "CelestialGift",
        "SilkenMoonsSerenade"
    ]);
    const activeNonStackableWeapons = new Set();
    const activeNonStackableSets = new Set();
    const nonStackableSuffix = ` (${t('buff.nonStackable') || 'non cumulable'})`;

    resolveTeammateNames(teamData).forEach(mate => {
        const name = mate.name;
        const tmCons = mate.cons !== undefined ? parseInt(mate.cons) : 6;
        const categoryName = `${t('buff.category.teammate')} : ${resolveTeammateName(name, mate.element)}`;

        const tmData = window.TEAMMATE_BUFFS?.[name];
        if (tmData) {
            tmData.buffs.forEach((buffDef, idx) => {
                if (buffDef.cons !== undefined && tmCons < buffDef.cons) return;
                if (!isSlotEligible(buffDef)) return;
                const tmBuffObj = {
                    id: `tm_${name}_${idx}`,
                    category: categoryName,
                    source: 'teammate',
                    name: getLabel(buffDef.label),
                    bonuses: buffDef.stats,
                    active: buffDef.active ?? true,
                    selectMode: buffDef.selectMode || 'standard'
                };
                if (buffDef.autoCondition) {
                    tmBuffObj.autoCondition = buffDef.autoCondition;
                    tmBuffObj.defaultActive = buffDef.active ?? true;
                }
                p.buffs.push(tmBuffObj);
            });
        }

        if (mate.weapon) {
            const wpnData = window.TEAMMATE_WEAPON_BUFFS?.[mate.weapon];
            if (wpnData) {
                const wpnBuffs = wpnData.buffs || [wpnData];
                const selectMode = wpnData.selectMode || 'standard';
                const isNonStackable = NON_STACKABLE_TEAMMATE_WEAPONS.has(mate.weapon);
                const isDuplicate = isNonStackable && activeNonStackableWeapons.has(mate.weapon);
                let activatedAny = false;
                wpnBuffs.forEach((b, index) => {
                    if (!isSlotEligible(b)) return;
                    const baseActive = b.active ?? true;
                    const finalActive = isDuplicate ? false : baseActive;
                    if (finalActive) activatedAny = true;
                    const baseName = getLabel(b.label) || mate.weapon;
                    const tmWpnBuffObj = {
                        id: `tm_${name}_wpn_${index}`,
                        category: categoryName,
                        source: 'teammate',
                        name: isDuplicate ? `${baseName}${nonStackableSuffix}` : baseName,
                        bonuses: b.stats || {},
                        active: finalActive,
                        selectMode: selectMode
                    };
                    if (!isDuplicate && b.autoCondition) {
                        tmWpnBuffObj.autoCondition = b.autoCondition;
                        tmWpnBuffObj.defaultActive = finalActive;
                    }
                    p.buffs.push(tmWpnBuffObj);
                });
                if (isNonStackable && activatedAny) {
                    activeNonStackableWeapons.add(mate.weapon);
                }
            }
        }

        if (mate.artifact) {
            const isNonStackable = NON_STACKABLE_TEAMMATE_SETS.has(mate.artifact);
            const isDuplicate = isNonStackable && activeNonStackableSets.has(mate.artifact);

            const setData = window.TEAMMATE_SET_BUFFS?.[mate.artifact];
            if (setData?.isDynamicElementBuff) {
                if (isSlotEligible(setData)) {
                    const charActiveElem = p.combatStats.dmgBonusKey.replace('_dmg_', '');
                    const charEquipperElem = Array.isArray(mate.element) ? mate.element[0] : mate.element;

                    let dynamicBonuses = {};
                    const bonusAmount = setData.bonusValue ?? 0.40;
                    dynamicBonuses[`${charActiveElem}_dmg_`] = bonusAmount;
                    if (charEquipperElem && charEquipperElem !== charActiveElem) {
                        dynamicBonuses[`${charEquipperElem}_dmg_`] = bonusAmount;
                    }

                    const baseName = getLabel(setData.label);
                    const finalActive = !isDuplicate;
                    const dynBuffObj = {
                        id: `tm_${name}_set_${mate.artifact.toLowerCase()}`,
                        category: categoryName,
                        source: 'teammate',
                        name: isDuplicate ? `${baseName}${nonStackableSuffix}` : baseName,
                        bonuses: dynamicBonuses,
                        active: finalActive,
                        selectMode: 'standard'
                    };
                    if (!isDuplicate && setData.autoCondition) {
                        dynBuffObj.autoCondition = setData.autoCondition;
                        dynBuffObj.defaultActive = finalActive;
                    }
                    p.buffs.push(dynBuffObj);
                    if (isNonStackable && finalActive) {
                        activeNonStackableSets.add(mate.artifact);
                    }
                }
            } else if (setData) {
                    const setBuffs = setData.buffs || [setData];
                    const selectMode = setData.selectMode || 'standard';
                    let activatedAny = false;
                    setBuffs.forEach((b, index) => {
                        if (!isSlotEligible(b)) return;
                        const baseActive = b.active ?? true;
                        const finalActive = isDuplicate ? false : baseActive;
                        if (finalActive) activatedAny = true;
                        const baseName = getLabel(b.label) || mate.artifact;
                        const tmSetBuffObj = {
                            id: `tm_${name}_art_${index}`,
                            category: categoryName,
                            source: 'teammate',
                            name: isDuplicate ? `${baseName}${nonStackableSuffix}` : baseName,
                            bonuses: b.stats || {},
                            active: finalActive,
                            selectMode: selectMode
                        };
                        if (!isDuplicate && b.autoCondition) {
                            tmSetBuffObj.autoCondition = b.autoCondition;
                            tmSetBuffObj.defaultActive = finalActive;
                        }
                        p.buffs.push(tmSetBuffObj);
                    });
                if (isNonStackable && activatedAny) {
                    activeNonStackableSets.add(mate.artifact);
                }
            }
        }
    });

    p.buffedStats = calculateBuffedStats(p.baseStats, p.combatStats, p.buffs);
}

function updateConditionalBuffs(p, teamData) {
    if (!p || !teamData) return;
    applyConditionalBuffs(p, teamData);
    p.buffedStats = calculateBuffedStats(p.baseStats, p.combatStats, p.buffs);
}

function enrichTeammateIcons() {
    if (!window.ITEM_ICON_MAP) return;
    for (const key of Object.keys(window.TEAMMATE_WEAPON_BUFFS || {})) {
        if (!window.TEAMMATE_WEAPON_BUFFS[key]._icon && window.ITEM_ICON_MAP[key]) {
            window.TEAMMATE_WEAPON_BUFFS[key]._icon = window.ITEM_ICON_MAP[key];
        }
    }
    for (const key of Object.keys(window.TEAMMATE_SET_BUFFS || {})) {
        if (!window.TEAMMATE_SET_BUFFS[key]._icon && window.ITEM_ICON_MAP[key]) {
            window.TEAMMATE_SET_BUFFS[key]._icon = window.ITEM_ICON_MAP[key];
        }
    }
}

function updateERTarget(index, val) {
    const p = globalPersoData[index];
    if (p.activeBuild) {
        p.activeBuild.er_req = parseInt(val);
        renderShowcase(index);
    }
}

const STATIC_PAGES = ['about', 'team', 'privacy'];

function navigateToPage(page) {
    if (page === 'home') { window.location.href = '/'; return; }
    if (!STATIC_PAGES.includes(page)) { window.location.href = '/'; return; }
    window.location.href = `/${page}`;
}

function renderStaticPage(page) {
    const menu = document.querySelector('.main-content-menu');
    setMenuSkeletonState(false);
    if (menu) menu.style.display = 'none';

    const playerProfile = document.getElementById('player-profile');
    if (playerProfile) playerProfile.innerHTML = '';

    const evalContainer = document.getElementById('global-evaluation');
    if (evalContainer) evalContainer.style.display = 'none';

    const topHeader = document.getElementById('top-header-area');
    if (topHeader) topHeader.style.display = 'none';

    const container = document.getElementById('main-container');
    if (!container) return;

    const content = window.PAGE_CONTENTS && window.PAGE_CONTENTS[page];

    container.innerHTML = content ? content() : `<div style="padding:40px;color:var(--text-grey);">${t('error.pageNotFound')}</div>`;
    const pageTitle = t('nav.' + page);
    document.title = `${pageTitle || page} — guoba.gg`;

    updateSidebarNavActive(page);
    showSidebarNav();
}

function showSidebarNav() {
    const nav = document.getElementById('sidebar-static-nav');
    if (nav) nav.style.display = 'flex';
    const charSidebar = document.querySelector('.sidebar-characters');
    if (charSidebar) charSidebar.style.display = 'none';
    const userAccount = document.getElementById('user-account-wrapper');
    if (userAccount) userAccount.style.display = 'block';
    const sidebar = document.querySelector('.sidebar');
    if (sidebar) sidebar.classList.remove('sidebar-collapsed');
    const icon = document.getElementById('sidebar-collapse-icon');
    if (icon) icon.style.transform = 'rotate(90deg)';
}

function hideSidebarNav() {
    const nav = document.getElementById('sidebar-static-nav');
    if (nav) nav.style.display = 'none';
    const userAccount = document.getElementById('user-account-wrapper');
    if (userAccount) userAccount.style.display = 'none';
    const charSidebar = document.querySelector('.sidebar-characters');
    if (charSidebar) charSidebar.style.display = 'flex';
}



function updateSidebarNavActive(activePage) {
    const targetHref = activePage === 'home' ? '/' : `/${activePage}`;
    document.querySelectorAll('.snav-item').forEach(item => {
        const href = item.getAttribute('href');
        item.classList.toggle('snav-item--active', href === targetHref);
    });
}

async function renderHome() {
    showSidebarNav();
    updateSidebarNavActive('home');

    const playerProfile = document.getElementById('player-profile');
    if (playerProfile) playerProfile.innerHTML = '';

    const evalContainer = document.getElementById('global-evaluation');
    if (evalContainer) evalContainer.style.display = 'none';

    const roadmapArea = document.getElementById('roadmap-sidebar-area');
    if (roadmapArea) roadmapArea.style.display = 'none';

    const topHeader = document.getElementById('top-header-area');
    if (topHeader) topHeader.style.display = 'none';

    const container = document.getElementById('main-container');
    const profiles = getRecentProfiles();

    const menu = document.querySelector('.main-content-menu') || document.getElementById('main-content-menu');
    setMenuSkeletonState(false);
    if (menu) menu.style.display = 'none';

    if (!container) return;

    const homeLayout = localStorage.getItem('guoba_home_layout') || 'dashboard';
    const favUid = getFavoriteUid();
    const discordUid = localStorage.getItem('guoba_discord_uid') || null;

    let effectiveFavUid = favUid;
    if (favUid && favUid === discordUid) {
        effectiveFavUid = null;
        localStorage.removeItem('guoba_favorite_uid');
    }

    const isDashboard = (profiles.length > 0 && homeLayout === 'dashboard');

    let profilesContentHtml = '';

    if (profiles.length === 0) {
        profilesContentHtml = `
            <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 0 12px; margin: 80px 0;">
                <img src="${ICON_BASE_PATH}icon_score.webp" alt="" style="width: 64px; height: 64px; margin-bottom: 20px; filter: grayscale(100%); opacity: 0.4;">
                <h2 style="color: var(--text-primary); font-size: 24px; margin-bottom: 8px; font-weight: normal;">${t('home.empty')}</h2>
                <p style="color: var(--text-grey); font-size: 14px; margin: 0;">${t('home.emptyHint')}</p>
            </div>
        `;
    } else if (isDashboard) {
        const activeServer = detectActiveServer(discordUid || effectiveFavUid);

        const targetUid = discordUid || effectiveFavUid || (profiles[0] && profiles[0].uid);

        // Récupération des personnages du compte ciblé par le dashboard uniquement
        let characters = [];
        if (targetUid) {
            if (window.globalPersoData && window.globalPersoData.length > 0 && String(window.globalPersoUid) === String(targetUid)) {
                characters = window.globalPersoData;
            } else if (window.lastKnownCharacters && window.lastKnownCharacters.length > 0 && String(window.lastKnownCharactersUid) === String(targetUid)) {
                characters = window.lastKnownCharacters;
            } else {
                try {
                    const cached = await idbGet(`guoba_cached_chars_${targetUid}`);
                    if (cached && Array.isArray(cached) && cached.length > 0) {
                        characters = cached;
                        window.lastKnownCharacters = cached;
                        window.lastKnownCharactersUid = targetUid;
                    } else {
                        const snapshots = await getStoredSnapshots(targetUid);
                        const snapList = Object.values(snapshots || {}).filter(Boolean);
                        if (snapList.length > 0) {
                            characters = snapList;
                            window.lastKnownCharacters = snapList;
                            window.lastKnownCharactersUid = targetUid;
                        }
                    }
                } catch (err) {
                    console.warn('[Home] Erreur lecture personnages en cache:', err);
                }
            }
        }

        // Le dashboard ne comporte pas de global-evaluation en haut
        if (topHeader) topHeader.style.display = 'none';
        if (evalContainer) evalContainer.style.display = 'none';
        if (playerProfile) {
            playerProfile.innerHTML = '';
            playerProfile.style.display = '';
        }

        const focusCharNom = getRoadmapFocusChar();

        profilesContentHtml = renderHomeDashboardHtml({
            profiles,
            linkedUid: discordUid,
            favoriteUid: effectiveFavUid,
            activeServer,
            characters,
            focusCharNom,
            discordName: localStorage.getItem('guoba_discord_name') || ''
        });
    } else {
        const serverMap = {
            '1': 'CN',
            '2': 'CN',
            '3': 'CN',
            '4': 'CN',
            '5': 'TW',
            '6': 'NA',
            '7': 'EU',
            '8': 'Asia',
            '9': 'TW'
        };
        const ICON = '/assets/simulator/icons/';

        const favProfiles = profiles.filter(p => String(p.uid) === effectiveFavUid);
        const discordProfiles = profiles.filter(p => String(p.uid) === discordUid && String(p.uid) !== effectiveFavUid);
        const otherProfiles = profiles.filter(p => String(p.uid) !== effectiveFavUid && String(p.uid) !== discordUid);

        const sortedProfiles = [...discordProfiles, ...favProfiles, ...otherProfiles];

        let cardsHtml = sortedProfiles.map(p => {
            const isFav = String(p.uid) === effectiveFavUid;
            const isDiscord = String(p.uid) === discordUid;
            const server = serverMap[String(p.uid)[0]] || 'CN';

            const row1 = [
                `<span class="pp-badge pp-badge-server pp-badge-server-${server}">${server}</span>`,
                p.achievements != null
                    ? `<span class="pp-badge pp-badge-achievements"><img src="${ICON}icon_achievements.webp" class="pp-icon" alt="${t('ui.alt.achievements')}" decoding="async">${p.achievements.toLocaleString(window.GUOBA_LANG)}</span>`
                    : '',
                p.ar ? `<span class="pp-badge pp-badge-ar">AR${p.ar}</span>` : '',
            ].filter(Boolean).join('');

            const row2 = renderEndgameBadgesRow(p);

            return `
        <div class="recent-account-card-wrapper ${isDiscord ? 'discord-card-wrapper' : (isFav ? 'fav-card-wrapper' : '')}" onclick="document.getElementById('uidInput').value = '${p.uid}'; fetchUserData();">
             
            ${isDiscord ? `
            <!-- Badge Discord -->
            <div class="recent-action-btn discord-btn active" title="${t('home.discordAccount') || 'Compte Lié'}" style="display: flex; cursor: default;">
                 <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                     <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.893.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/>
                 </svg>
            </div>
            ` : `
            <!-- Bouton Favori -->
            <div onclick="toggleFavoriteProfile('${p.uid}', event)"
                 title="${isFav ? t('home.unpinAccount') : t('home.pinAccount')}"
                 class="recent-action-btn fav-btn ${isFav ? 'active' : ''}"
                 style="display: ${isFav || !effectiveFavUid ? 'flex' : 'none'};">
                 <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2" fill="${isFav ? 'currentColor' : 'none'}" stroke-linecap="round" stroke-linejoin="round">
                     <path d="M12 2 L14.5 9.5 L22 12 L14.5 14.5 L12 22 L9.5 14.5 L2 12 L9.5 9.5 Z"></path>
                 </svg>
            </div>
            `}

            <!-- Bouton Supprimer -->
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
        }).join('');
        profilesContentHtml = `
            <div style="display: flex; flex-wrap: wrap; gap: 20px; margin-left: 20px; margin-right: 20px;">
                ${cardsHtml}
            </div>
        `;
    }

    const rawSavedTheme = localStorage.getItem('guoba_theme');
    const savedTheme = ['abyssal', 'sea', 'wish', 'celestia', 'frostmoon'].includes(rawSavedTheme) ? rawSavedTheme : 'wish';
    const discordName = localStorage.getItem('guoba_discord_name');
    const displayTitle = discordName ? t('home.titleWelcome').replace('{name}', escapeHtml(discordName)) : t('home.title');

    container.innerHTML = `
        <div class="home-root" style="padding-left: 20px; padding-right: 20px; padding-top: 30px; display: flex; flex-direction: column; min-height: calc(100vh - 80px);">
            <div style="flex: 1;">
                ${isDashboard ? profilesContentHtml : `
                    <h2 id="home-title" style="color: var(--text-primary); font-size: 28px; margin-bottom: 10px; display: flex; align-items: safe center; flex-wrap: wrap; gap: 6px 12px; font-weight: normal;">
                        ${displayTitle}
                    </h2>
                    <p style="max-width:980px; color: var(--text-grey); font-size: 14px; margin-bottom: 30px;">${t('home.subtitle')}</p>
                    ${profilesContentHtml}
                `}
            </div>
            <div class="home-footer-divider" style="border-top: 1px solid rgba(255, 255, 255, 0.08); padding-top: 24px; margin-top: 40px;">
                <p class="home-legal-text" style="color: var(--text-grey); font-size: 12px; margin-bottom: 16px; margin-left: 12px;">
                ${t('home.legal')} <br><br>
                ${t('home.enkaCredit')} <br>
                ${t('home.designCredit')}
            </p>    

            <div class="links" style="display: flex; flex-direction: row; margin-bottom: 12px; gap: 8px; align-items: center;">
                <a class="link-button" href="https://discord.gg/RdeuCCHZ3P" target="_blank" rel="noopener noreferrer"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" style="margin-right: 6px;"><path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.893.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/></svg>Discord</a>
                <a class="link-button-coffee" href="https://ko-fi.com/guobagg" target="_blank" rel="noopener noreferrer">
                  <img src="/assets/global/kofi.webp" alt="${t('ui.alt.kofi')}" width="20" height="20">${t('ui.coffee')}
                </a>    
                <div class="home-footer-controls" style="margin-left: auto; display: flex; gap: 8px;">
                    
                    <div class="custom-select-container">
                        <button onclick="toggleThemeMenu(event)" class="link-button hover-bg-hover" style="width: 100%; justify-content: space-between; border:none; background: var(--bg-panel); color: var(--text-primary); padding: 0 16px 0 12px; border-radius: 8px; cursor: pointer; font-family: inherit; font-size: 14px; font-weight: normal; outline: none; height: 38px; display: flex; align-items: center;">
                            <div style="display: flex; align-items: center; gap: 8px;">
                                <span class="theme-dot" id="active-theme-dot" style="background: ${THEME_COLORS[savedTheme] || THEME_COLORS['wish']};"></span>
                                <span id="active-theme-text">${t('theme.' + savedTheme)}</span>
                            </div>
                            <img src="/assets/simulator/icons/icon_arrow_down_white.svg" alt="" class="sort-arrow" style="font-size: 12px; opacity: 0.6; margin-left: 8px; transition: transform 0.2s ease;">
                        </button>

                        <div id="theme-custom-menu" class="custom-select-menu">
                            <div class="custom-select-item" onclick="selectCustomTheme('wish', '${t('theme.wish')}')">
                                <span class="theme-dot" style="background: ${THEME_COLORS['wish']}; border-color: rgba(167, 139, 250, 0.55);"></span> ${t('theme.wish')}
                            </div>
                            <div class="custom-select-item" onclick="selectCustomTheme('celestia', '${t('theme.celestia')}')">
                                <span class="theme-dot" style="background: ${THEME_COLORS['celestia']}; border-color: rgba(211, 188, 142, 0.75);"></span> ${t('theme.celestia')}
                            </div>
                            <div class="custom-select-item" onclick="selectCustomTheme('frostmoon', '${t('theme.frostmoon')}')">
                                <span class="theme-dot" style="background: ${THEME_COLORS['frostmoon']}; border-color: rgba(134, 213, 247, 0.72);"></span> ${t('theme.frostmoon')}
                            </div>
                            <div class="custom-select-item" onclick="selectCustomTheme('abyssal', '${t('theme.abyssal')}')">
                                <span class="theme-dot" style="background: ${THEME_COLORS['abyssal']}; border-color: rgba(255, 255, 255, 0.85);"></span> ${t('theme.abyssal')}
                            </div>
                            <div class="custom-select-item" onclick="selectCustomTheme('sea', '${t('theme.sea')}')">
                                <span class="theme-dot" style="background: ${THEME_COLORS['sea']}; border-color: rgba(75, 195, 247, 0.55);"></span> ${t('theme.sea')}
                            </div>
                            <!-- <div class="custom-select-item" onclick="selectCustomTheme('dark', '${t('theme.dark')}')">
                                <span class="theme-dot" style="background: #323338;"></span> ${t('theme.dark')}
                            </div> -->
                            <!-- <div class="custom-select-item" onclick="selectCustomTheme('guild', '${t('theme.guild')}')">
                                <span class="theme-dot" style="background: #2F2620;"></span> ${t('theme.guild')}
                            </div> -->
                        </div>
                    </div>

                    <div class="custom-select-container">
                        <button onclick="toggleLangMenu(event)" class="link-button hover-bg-hover" style="justify-content: space-between; border:none; background: var(--bg-panel); color: var(--text-primary); padding: 0 12px; border-radius: 8px; cursor: pointer; font-family: inherit; font-size: 14px; font-weight: normal; outline: none; height: 38px; display: flex; align-items: center;">
                            <span>${window.GUOBA_LANG.toUpperCase()}</span>
                            <img src="/assets/simulator/icons/icon_arrow_down_white.svg" alt="" class="sort-arrow" style="font-size: 12px; opacity: 0.6; margin-left: 8px; transition: transform 0.2s ease;">
                        </button>

                        <div id="lang-custom-menu" class="custom-select-menu" style="min-width: 69px;">
                            <div class="custom-select-item" onclick="guobaSetLang('fr')">
                                FR
                            </div>
                            <div class="custom-select-item" onclick="guobaSetLang('en')">
                                EN
                            </div>
                        </div>
                    </div>

                </div>
            </div>
            
            <div class="home-footer-tech" style="display: flex; justify-content: flex-end; gap: 8px; margin-bottom: 48px; margin-right: 2px;">
                <a class="tech-logo" href="https://astro.build" target="_blank" rel="noopener noreferrer" title="Astro">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M8.358 20.162c-1.186-1.07-1.532-3.316-1.038-4.944.856 1.026 2.043 1.352 3.272 1.535 1.897.283 3.76.177 5.522-.678.202-.098.388-.229.608-.36.166.473.209.95.151 1.437-.14 1.185-.738 2.1-1.688 2.794-.38.277-.782.525-1.175.787-1.205.804-1.531 1.747-1.078 3.119l.044.148a3.158 3.158 0 0 1-1.407-1.188 3.31 3.31 0 0 1-.544-1.815c-.004-.32-.004-.642-.048-.958-.106-.769-.472-1.113-1.161-1.133-.707-.02-1.267.411-1.415 1.09-.012.053-.028.104-.045.165h.002zm-5.961-4.445s3.24-1.575 6.49-1.575l2.451-7.565c.092-.366.36-.614.662-.614.302 0 .57.248.662.614l2.45 7.565c3.85 0 6.491 1.575 6.491 1.575L16.088.727C15.93.285 15.663 0 15.303 0H8.697c-.36 0-.615.285-.784.727l-5.516 14.99z"/></svg>
                </a>
                <a class="tech-logo" href="https://hono.dev" target="_blank" rel="noopener noreferrer" title="Hono">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M12.445.002a45.529 45.529 0 0 0-5.252 8.146 8.595 8.595 0 0 1-.555-.53 27.796 27.796 0 0 0-1.205-1.542 8.762 8.762 0 0 0-1.251 2.12 20.743 20.743 0 0 0-1.448 5.88 8.867 8.867 0 0 0 .338 3.468c1.312 3.48 3.794 5.593 7.445 6.337 3.055.438 5.755-.333 8.097-2.312 2.677-2.59 3.359-5.634 2.047-9.132a33.287 33.287 0 0 0-2.988-5.59A91.34 91.34 0 0 0 12.615.053a.216.216 0 0 0-.17-.051Zm-.336 3.906a50.93 50.93 0 0 1 4.794 6.552c.448.767.817 1.57 1.108 2.41.606 2.386-.044 4.354-1.951 5.904-1.845 1.298-3.87 1.683-6.072 1.156-2.376-.737-3.75-2.335-4.121-4.794a5.107 5.107 0 0 1 .242-2.266c.358-.908.79-1.774 1.3-2.601l1.446-2.121a397.33 397.33 0 0 0 3.254-4.24Z"/></svg>
                </a>
                <a class="tech-logo" href="https://supabase.com" target="_blank" rel="noopener noreferrer" title="Supabase">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M11.9 1.036c-.015-.986-1.26-1.41-1.874-.637L.764 12.05C-.33 13.427.65 15.455 2.409 15.455h9.579l.113 7.51c.014.985 1.259 1.408 1.873.636l9.262-11.653c1.093-1.375.113-3.403-1.645-3.403h-9.642z"/></svg>
                </a>
                <a class="tech-logo" href="https://cloudflare.com" target="_blank" rel="noopener noreferrer" title="Cloudflare">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M16.5088 16.8447c.1475-.5068.0908-.9707-.1553-1.3154-.2246-.3164-.6045-.499-1.0615-.5205l-8.6592-.1123a.1559.1559 0 0 1-.1333-.0713c-.0283-.042-.0351-.0986-.021-.1553.0278-.084.1123-.1484.2036-.1562l8.7359-.1123c1.0351-.0489 2.1601-.8868 2.5537-1.9136l.499-1.3013c.0215-.0561.0293-.1128.0147-.168-.5625-2.5463-2.835-4.4453-5.5499-4.4453-2.5039 0-4.6284 1.6177-5.3876 3.8614-.4927-.3658-1.1187-.5625-1.794-.499-1.2026.119-2.1665 1.083-2.2861 2.2856-.0283.31-.0069.6128.0635.894C1.5683 13.171 0 14.7754 0 16.752c0 .1748.0142.3515.0352.5273.0141.083.0844.1475.1689.1475h15.9814c.0909 0 .1758-.0645.2032-.1553l.12-.4268zm2.7568-5.5634c-.0771 0-.1611 0-.2383.0112-.0566 0-.1054.0415-.127.0976l-.3378 1.1744c-.1475.5068-.0918.9707.1543 1.3164.2256.3164.6055.498 1.0625.5195l1.8437.1133c.0557 0 .1055.0263.1329.0703.0283.043.0351.1074.0214.1562-.0283.084-.1132.1485-.204.1553l-1.921.1123c-1.041.0488-2.1582.8867-2.5527 1.914l-.1406.3585c-.0283.0713.0215.1416.0986.1416h6.5977c.0771 0 .1474-.0489.169-.126.1122-.4082.1757-.837.1757-1.2803 0-2.6025-2.125-4.727-4.7344-4.727"/></svg>
                </a>
            </div>
        </div>
    `;

    if (isDashboard) {
        initHomeDashboardInteractions();
    }
}

window.addEventListener('homeLayoutChanged', () => {
    const isHome = document.querySelector('.snav-item--active[href="/"]');
    if (isHome) {
        renderHome();
    }
});

function renderGlobalEvaluation(playerInfo) {
    let topHeader = document.getElementById("top-header-area");
    if (!topHeader) {
        topHeader = document.createElement("div");
        topHeader.id = "top-header-area";
        const pp = document.getElementById("player-profile");
        if (pp && pp.parentNode) {
            pp.parentNode.insertBefore(topHeader, pp);
            const evalDiv = document.createElement("div");
            evalDiv.id = "global-evaluation";
            topHeader.appendChild(evalDiv);
            topHeader.appendChild(pp);
        }
    }
    if (topHeader) topHeader.style.display = "flex";
    const pp = document.getElementById("player-profile");
    if (pp) pp.style.display = "";

    const currentUidStr = document.getElementById("uidInput") ? document.getElementById("uidInput").value.trim() : "";
    renderGlobalEvaluationComponent(playerInfo, globalPersoData, currentUidStr);
}

function statLine(svg, label, val, isHighlight = false) {
    return `
        <div class="stat-row" style="filter: none; justify-content: space-between; align-items: center; display: flex; box-sizing: border-box;">
            ${svg}
            <p>${label}</p>
            <div class="dotted-line"></div> 
            <p class="stat-val" style="${isHighlight ? "color:var(--accent-gold)" : ""} ">${val}</p>
        </div>`;
}

function renderShowcase(index) {
    const p = globalPersoData[index];
    const container = document.getElementById("main-container");
    if (!container || !p) return;

    if (window.currentPlayerNickname) {
        document.title = t("page.title.char", p.nom, window.currentPlayerNickname);

        const ogTitle = t("meta.og.title.char", p.nom, window.currentPlayerNickname);
        const ogDesc = t("meta.og.description.char", p.nom);

        const updateMeta = (selector, val) => {
            const el = document.querySelector(selector);
            if (el) el.setAttribute("content", val);
        };

        updateMeta('meta[property="og:title"]', ogTitle);
        updateMeta('meta[property="og:description"]', ogDesc);
        updateMeta('meta[name="twitter:title"]', ogTitle);
        updateMeta('meta[name="twitter:description"]', ogDesc);
    }

    const currentUid = new URLSearchParams(window.location.search).get('uid') || (document.getElementById('uidInput') ? document.getElementById('uidInput').value.trim() : '');
    if (!window._isPopstate && currentUid && p && (p.nom || p.name)) {
        const charName = p.nom || p.name;
        const lang = localStorage.getItem('guoba_lang') || 'fr';
        window.history.replaceState({ uid: currentUid, char: charName }, '', `/?uid=${encodeURIComponent(currentUid)}&char=${encodeURIComponent(charName)}&lang=${lang}`);
    }

    document.querySelectorAll('#sidebar-list .char-card').forEach((card) => {
        if (parseInt(card.dataset.originalIndex) === parseInt(index)) {
            card.classList.add('active');
        } else {
            card.classList.remove('active');
        }
    });

    const roadmapBtn = document.getElementById('roadmapSidebarBtn');
    if (roadmapBtn) roadmapBtn.classList.remove('active');

    const menu = document.querySelector('.main-content-menu') || document.getElementById('main-content-menu');
    const menuContainer = document.querySelector('.main-content-menu-container') || document.getElementById('main-content-menu-container');

    if (menu) menu.style.display = 'flex';
    if (menuContainer) menuContainer.style.display = 'flex';
    setMenuSkeletonState(false);
    setupMenuHorizontalScroll();

    container.innerHTML = renderShowcaseComponent(p, index);
    renderToolbar(index);
    selectCharacter(index);
    updateLeaderboardRank(index);
    initCompareModule(p, index);
}

let activeRankRequestId = 0;
const inflightRankPromises = new Map();

function applyLeaderboardRankUI(data, leaderboardId, placeholder, badgeTop, badgeRank, link) {
    if (data && data.rank > 0 && data.total > 0) {
        const percentage = window.formatTopPercentage(data.rank, data.total);
        placeholder.innerHTML = `Top ${percentage} % - ${data.rank} / ${data.total}`;
        if (badgeTop) {
            badgeTop.innerHTML = `Top ${percentage} %`;
            badgeTop.style.opacity = '1';
        }
        if (badgeRank) {
            badgeRank.innerHTML = `${data.rank} / ${data.total}`;
            badgeRank.style.opacity = '1';
        }
        if (link) {
            const page = Math.max(1, Math.ceil(data.rank / 100));
            link.href = `/leaderboards/${leaderboardId}?page=${page}`;
        }
    } else {
        placeholder.innerHTML = `<span style="opacity: 0.5;">${t('ui.lb.unranked')}</span>`;
        if (badgeTop) {
            badgeTop.innerHTML = t('ui.lb.unranked');
            badgeTop.style.opacity = '0.5';
        }
        if (badgeRank) badgeRank.innerHTML = ``;
    }
}

async function updateLeaderboardRank(index) {
    const p = globalPersoData[index];
    if (!p) return;

    const uid = new URLSearchParams(window.location.search).get('uid') || (document.getElementById('uidInput') ? document.getElementById('uidInput').value.trim() : '');
    if (!uid) return;

    const leaderboardId = p.activeBuild ? (p.activeBuild.leaderboard_id || p.activeBuild.key) : null;
    if (!leaderboardId) return;

    const container = document.querySelector('.leaderboards-container');
    const link = document.getElementById('leaderboard-link');
    if (!container) return;

    if (link) {
        link.href = `/leaderboards/${leaderboardId}`;
    }

    const placeholder = container.querySelector('.leaderboards-placeholder');
    if (!placeholder) return;

    const badgeTop = document.querySelector('.badge-lb-top');
    const badgeRank = document.querySelector('.badge-lb-rank');

    const isComplete = p.weapon && p.artefacts && p.artefacts.length >= 5;

    if (!isComplete) {
        if (link) link.removeAttribute('href');
        placeholder.innerHTML = `<span style="opacity: 0.5;">${t('ui.lb.incomplete')}</span>`;
        if (badgeTop) {
            badgeTop.innerHTML = t('ui.lb.incomplete');
            badgeTop.style.opacity = '0.5';
        }
        if (badgeRank) badgeRank.innerHTML = ``;
        return;
    }

    const requestId = ++activeRankRequestId;

    // Réutiliser le cache local déjà chargé via /api/ranks/:uid ou un appel précédent
    if (window.userLeaderboardRanksUid === uid && window.userLeaderboardRanks && window.userLeaderboardRanks[leaderboardId]) {
        applyLeaderboardRankUI(window.userLeaderboardRanks[leaderboardId], leaderboardId, placeholder, badgeTop, badgeRank, link);
        return;
    }

    placeholder.innerHTML = `<span style="opacity: 0.5;">...</span>`;

    if (badgeTop) {
        badgeTop.innerHTML = t('ui.lb.waiting');
        badgeTop.style.opacity = '0.5';
    }
    if (badgeRank) {
        badgeRank.innerHTML = `...`;
        badgeRank.style.opacity = '0.5';
    }

    try {
        // On attend que la mise à jour en tâche de fond soit terminée avant de demander le rang (si elle est en cours)
        if (window.leaderboardUpdatePromise) {
            await window.leaderboardUpdatePromise;
        }

        const cacheKey = `${uid}:${leaderboardId}`;
        let rankPromise = inflightRankPromises.get(cacheKey);
        if (!rankPromise) {
            rankPromise = (async () => {
                const res = await fetch(`/api/rank/${leaderboardId}/${uid}`);
                if (!res.ok) throw new Error("Rank API returned error");
                return res.json();
            })().finally(() => {
                inflightRankPromises.delete(cacheKey);
            });
            inflightRankPromises.set(cacheKey, rankPromise);
        }

        const data = await rankPromise;
        if (window.userLeaderboardRanksUid === uid) {
            window.userLeaderboardRanks = window.userLeaderboardRanks || {};
            window.userLeaderboardRanks[leaderboardId] = data;
        }
        if (requestId !== activeRankRequestId) return;

        applyLeaderboardRankUI(data, leaderboardId, placeholder, badgeTop, badgeRank, link);
    } catch (err) {
        if (requestId !== activeRankRequestId) return;
        console.error(err);
        placeholder.innerHTML = `<span style="opacity: 0.5;">${t('ui.lb.error')}</span>`;
        if (badgeTop) {
            badgeTop.innerHTML = t('ui.lb.error');
            badgeTop.style.opacity = '0.5';
        }
        if (badgeRank) badgeRank.innerHTML = ``;
    }
}

function showAccountRoadmap() {
    const container = document.getElementById("main-container");
    if (!globalPersoData || globalPersoData.length === 0) {
        if (window.lastKnownCharacters && window.lastKnownCharacters.length > 0) {
            globalPersoData = window.lastKnownCharacters;
            window.globalPersoData = window.lastKnownCharacters;
            window.globalPersoUid = window.lastKnownCharactersUid || null;
            setActiveTeamUid(window.globalPersoUid);
        }
    }
    if (!container || !globalPersoData || globalPersoData.length === 0) return;

    if (window.currentPlayerNickname) {
        document.title = `${window.currentPlayerNickname} - ${t('roadmap.page.title')} - guoba.gg`;
    }

    const currentUid = new URLSearchParams(window.location.search).get('uid') || (document.getElementById('uidInput') ? document.getElementById('uidInput').value.trim() : '');
    if (!window._isPopstate && currentUid) {
        const lang = localStorage.getItem('guoba_lang') || 'fr';
        window.history.replaceState({ uid: currentUid, view: 'account-review' }, '', `/?uid=${encodeURIComponent(currentUid)}&view=account-review&lang=${lang}`);
    }

    document.querySelectorAll('#sidebar-list .char-card').forEach((card) => {
        card.classList.remove('active');
    });

    const roadmapBtn = document.getElementById('roadmapSidebarBtn');
    if (roadmapBtn) roadmapBtn.classList.add('active');

    const menu = document.querySelector('.main-content-menu') || document.getElementById('main-content-menu');
    const menuContainer = document.querySelector('.main-content-menu-container') || document.getElementById('main-content-menu-container');

    setMenuSkeletonState(false);
    if (menu) menu.style.display = 'none';
    if (menuContainer) menuContainer.style.display = 'none';

    container.innerHTML = renderRoadmapContainer(globalPersoData);

    const showcaseWrapper = document.querySelector('.main-content-showcase-wrapper');
    if (showcaseWrapper) {
        showcaseWrapper.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }
}

function syncRemovedArchivedCharacters(uid, removedKeys = null) {
    if (!uid) return;
    const activeUid = window.globalPersoUid
        || document.getElementById('uidInput')?.value.trim()
        || new URLSearchParams(window.location.search).get('uid')
        || '';

    if (!activeUid || String(activeUid).trim() !== String(uid).trim()) return;
    if (!Array.isArray(globalPersoData) || globalPersoData.length === 0) return;

    const removedKeySet = removedKeys === null
        ? null
        : new Set((Array.isArray(removedKeys) ? removedKeys : [...removedKeys]).map(String));

    const isRoadmapActive = Boolean(document.getElementById('roadmapSidebarBtn')?.classList.contains('active'));
    const activeCard = document.querySelector('#sidebar-list .char-card.active');
    const prevIdx = activeCard
        ? parseInt(activeCard.dataset.originalIndex, 10)
        : $selectedCharIndex.get();
    const prevChar = Number.isInteger(prevIdx) ? globalPersoData[prevIdx] : null;
    const prevKey = prevChar ? getCharacterKey(prevChar) : null;

    const nextList = globalPersoData.filter((p) => {
        if (!p || !p.isArchived) return true;
        if (removedKeySet === null) return false;
        return !removedKeySet.has(getCharacterKey(p));
    });

    if (nextList.length === globalPersoData.length) return;

    globalPersoData = nextList;
    setCharacterList(globalPersoData);
    window.globalPersoData = globalPersoData;
    window.lastKnownCharacters = globalPersoData;
    idbSet(`guoba_cached_chars_${activeUid}`, globalPersoData).catch(() => {});

    const storedUserData = $userData.get();
    if (storedUserData && storedUserData.playerInfo) {
        renderGlobalEvaluationComponent(storedUserData.playerInfo, globalPersoData, activeUid);
    }

    const foundIdx = prevKey ? globalPersoData.findIndex(p => getCharacterKey(p) === prevKey) : -1;
    const targetIdx = foundIdx !== -1 ? foundIdx : 0;

    renderSidebar(isRoadmapActive ? -1 : targetIdx);

    if (isRoadmapActive) {
        if (globalPersoData.length > 0) {
            showAccountRoadmap();
        }
    } else if (globalPersoData.length > 0 && (foundIdx === -1 || foundIdx !== prevIdx)) {
        renderShowcase(targetIdx);
    }
}

loadGameData();

function setupUidInputBinding() {
    const uidInput = document.getElementById('uidInput');
    if (uidInput && !uidInput.dataset.keyBound) {
        uidInput.dataset.keyBound = 'true';
        uidInput.focus();
        uidInput.addEventListener('keydown', function (event) {
            if (event.key === 'Enter') {
                const isMainPage = window.location.pathname === '/' || window.location.pathname === '';
                const hasMainLayout = Boolean(document.getElementById('player-profile') && document.querySelector('.main-content-menu'));
                if (isMainPage && hasMainLayout) {
                    event.preventDefault();
                    fetchUserData();
                }
            }
        });

        uidInput.addEventListener('input', function () {
            const val = uidInput.value.trim();
            if (/^\d{9,10}$/.test(val)) {
                const stored = sessionStorage.getItem(`guoba_cooldown_${val}`);
                const rem = stored ? Math.ceil((parseInt(stored, 10) - Date.now()) / 1000) : 0;
                if (rem > 0) {
                    startSearchCooldown(parseInt(stored, 10));
                    return;
                }
            }
            stopSearchCooldown();
        });
    }
}
setupUidInputBinding();

let hasInitializedCurrentPage = false;
document.addEventListener('astro:after-swap', () => {
    hasInitializedCurrentPage = false;
});

function initMainPageApp() {
    if (hasInitializedCurrentPage) return;
    hasInitializedCurrentPage = true;

    ensureAllTooltips();
    setupUidInputBinding();
    setupMenuHorizontalScroll();

    const isMainPage = window.location.pathname === '/' || window.location.pathname === '';
    if (!isMainPage) return;

    const urlParams = new URLSearchParams(window.location.search);
    const urlUid = urlParams.get('uid');

    const urlPage = urlParams.get('page');
    if (urlPage && STATIC_PAGES.includes(urlPage)) {
        window.location.href = `/${urlPage}`;
        return;
    }

    if (urlUid) {
        const uidInput = document.getElementById('uidInput');
        if (uidInput) uidInput.value = urlUid;

        fetchUserData(urlUid).then(() => {
            toggleSearchIcon(true);
        }).catch(err => {
            console.error("Erreur lors du chargement via URL :", err);
            const uidInput = document.getElementById('uidInput');
            if (uidInput) uidInput.value = '';
            window.history.replaceState({}, '', window.location.pathname);
            renderHome();
            const loader = document.getElementById('loading-msg');
            if (loader) {
                loader.innerText = t('error.invalidLink');
                loader.style.color = "#ef4444";
                setTimeout(() => {
                    loader.innerText = "";
                    loader.style.color = "";
                }, 5000);
            }
        });
    } else {
        if (globalPersoData && globalPersoData.length > 0) {
            clearSearch();
        } else {
            renderHome();
        }
    }
}

document.addEventListener('astro:page-load', initMainPageApp);
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initMainPageApp);
} else {
    initMainPageApp();
}

window.fetchSidebarRanks = async function (uid) {
    if (!globalPersoData) return;
    if (window.leaderboardUpdatePromise) {
        await window.leaderboardUpdatePromise;
    }
    const queries = globalPersoData.map(p => {
        const lbId = p.activeBuild ? (p.activeBuild.leaderboard_id || p.activeBuild.key) : null;
        return { leaderboard_id: lbId };
    }).filter(q => q.leaderboard_id);

    try {
        const res = await fetch(`/api/ranks/${uid}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ queries })
        });
        if (res.ok) {
            const data = await res.json();
            if (window.globalPersoUid !== uid) return;
            window.userLeaderboardRanksUid = uid;
            window.userLeaderboardRanks = { ...(window.userLeaderboardRanks || {}), ...(data.ranks || {}) };
            const activeCard = document.querySelector('#sidebar-list .char-card.active');
            const activeOriginalIndex = activeCard ? parseInt(activeCard.dataset.originalIndex) : -1;
            renderSidebar(activeOriginalIndex);

            const currentView = new URLSearchParams(window.location.search).get('view');
            if (window._isPopstate || (currentView === 'account-review' || currentView === 'roadmap')) {
                if (typeof window.setRoadmapFocusChar === 'function') {
                    window.setRoadmapFocusChar(window.roadmapFocusCharNom);
                }
            }
        }
    } catch (e) {
        console.error("Failed to fetch sidebar ranks", e);
    }
};

window.addEventListener("sidebarDisplayChanged", () => {
    const activeCard = document.querySelector('#sidebar-list .char-card.active');
    const activeOriginalIndex = activeCard ? parseInt(activeCard.dataset.originalIndex) : -1;
    renderSidebar(activeOriginalIndex);
});

window.addEventListener("rankingDecimalsChanged", () => {
    const activeCard = document.querySelector('#sidebar-list .char-card.active');
    const activeOriginalIndex = activeCard ? parseInt(activeCard.dataset.originalIndex) : -1;
    renderSidebar(activeOriginalIndex);

    const urlParams = new URLSearchParams(window.location.search);
    const currentView = urlParams.get('view');
    if (currentView === 'account-review' || currentView === 'roadmap') {
        renderRoadmapContainer();
    } else {
        if (activeOriginalIndex !== -1) {
            selectCharacter(activeOriginalIndex, true);
        }
    }
});

window.addEventListener('popstate', () => {
    const isMainPage = window.location.pathname === '/' || window.location.pathname === '';
    if (!isMainPage) return;

    const urlParams = new URLSearchParams(window.location.search);
    const uid = urlParams.get('uid');
    const char = urlParams.get('char');
    const view = urlParams.get('view');
    const page = urlParams.get('page');

    if (page && STATIC_PAGES.includes(page)) {
        window.location.href = `/${page}`;
        return;
    }

    if (!uid) {
        clearSearch();
        return;
    }

    if ((view === 'account-review' || view === 'roadmap') && globalPersoData.length > 0) {
        window._isPopstate = true;
        showAccountRoadmap();
        window._isPopstate = false;
    } else if (char && globalPersoData.length > 0) {
        const targetIndex = globalPersoData.findIndex(
            p => p.nom.toLowerCase() === char.toLowerCase()
        );
        if (targetIndex !== -1) {
            window._isPopstate = true;
            renderShowcase(targetIndex);
            window._isPopstate = false;
        }
    }
});

if (typeof window !== 'undefined') {
    window.createIcon = createIcon;
    window.toggleThemeMenu = toggleThemeMenu;
    window.toggleLangMenu = toggleLangMenu;
    window.selectCustomTheme = selectCustomTheme;
    window.changeTheme = changeTheme;
    window.toggleBuildMenu = toggleBuildMenu;
    window.toggleErMenu = toggleErMenu;
    window.closeAllDataMenus = closeAllDataMenus;
    window.selectCustomBuild = selectCustomBuild;
    window.selectCustomER = selectCustomER;
    window.setSidebarSort = setSidebarSort;
    window.updateSortArrows = updateSortArrows;
    window.getRecentProfiles = getRecentProfiles;
    window.getFavoriteUid = getFavoriteUid;
    window.setFavoriteUid = setFavoriteUid;
    window.toggleFavoriteProfile = toggleFavoriteProfile;
    window.saveRecentProfile = saveRecentProfile;
    window.deleteRecentProfile = deleteRecentProfile;
    window.showSkeletonCard = showSkeletonCard;
    window.loadGameData = loadGameData;
    window.toggleSearchIcon = toggleSearchIcon;
    window.clearSearch = clearSearch;
    window.refreshProfile = refreshProfile;
    window.fetchUserData = fetchUserData;
    window.renderPlayerProfile = renderPlayerProfile;
    window.getText = getText;
    window.getLabel = getLabel;
    window.buildHashToKey = buildHashToKey;
    window.formatValueDisplay = formatValueDisplay;
    window.formatStat = formatStat;
    window.calculateBuffedStats = calculateBuffedStats;
    window.applyBonus = applyBonus;
    window.getShortKey = getShortKey;
    window.mapTargetKey = mapTargetKey;
    window.toggleBuff = toggleBuff;
    window.getRefinedValue = getRefinedValue;
    window.resolveCharConfig = resolveCharConfig;
    window.processData = processData;
    window.renderSidebar = renderSidebar;
    window.renderToolbar = renderToolbar;
    window.switchBuild = switchBuild;
    window.updateResonanceBuffs = updateResonanceBuffs;
    window.resolveTeammateName = resolveTeammateName;
    window.resolveTeammateNames = resolveTeammateNames;
    window.updateTeammateBuffs = updateTeammateBuffs;
    window.updateConditionalBuffs = updateConditionalBuffs;
    window.enrichTeammateIcons = enrichTeammateIcons;
    window.updateERTarget = updateERTarget;
    window.navigateToPage = navigateToPage;
    window.renderStaticPage = renderStaticPage;
    window.showSidebarNav = showSidebarNav;
    window.hideSidebarNav = hideSidebarNav;
    window.updateSidebarNavActive = updateSidebarNavActive;
    window.renderHome = renderHome;
    window.renderGlobalEvaluation = renderGlobalEvaluation;
    window.statLine = statLine;
    window.renderShowcase = renderShowcase;
    window.showAccountRoadmap = showAccountRoadmap;
    window.showAccountReview = showAccountRoadmap;
    window.exportBuildAsImage = exportBuildAsImage;
    window.copyBuildAsImage = copyBuildAsImage;
    window.syncRemovedArchivedCharacters = syncRemovedArchivedCharacters;
    window.openTeamCustomizer = openTeamCustomizer;
    window.selectTeamCustomizerSlot = selectTeamCustomizerSlot;
    window.selectCustomTeammate = selectCustomTeammate;
    window.resetCustomTeamAction = resetCustomTeamAction;
    window.adaptCustomTeamToBox = adaptCustomTeamToBox;
    window.closeTeamCustomizer = closeTeamCustomizer;
}
