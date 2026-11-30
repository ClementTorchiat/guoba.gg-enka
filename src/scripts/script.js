import {
    calculateCharacterScore,
    calculateMainStatBonus,
    scoreArtifact,
    calculateArtifactRollQuality,
    getGradeFromPoints,
    getGlobalGrade,
    getGradeColor,
    SCORING_NORMS
} from './scoring.js';
import { BASE_ROLLS, MAX_ROLLS, BASE_ROLLS_4, MAX_ROLLS_4 } from './data.js';
import { renderShowcaseComponent } from '../components/showcase/ShowcaseContainer.js';
import { renderToolbarControls } from '../components/showcase/ToolbarControls.js';
import { renderCombatStatsList, updateCombatStatsDOM, getStatBuffBreakdown } from '../components/showcase/CombatStatsList.js';
import { renderBuffsPanel, updateBuffsPanelDOM } from '../components/showcase/BuffsPanel.js';
import { initCompareModule } from '../components/showcase/CompareSpiderChart.js';
import { renderAdviceSection } from '../components/advice/AdviceSection.js';
import { renderCombatStatsAdviceCards } from '../components/advice/CombatStatsSection.js';
import { renderPlayerProfileCard } from '../components/profile/PlayerHeader.js';
import { renderGlobalEvaluation as renderGlobalEvaluationComponent } from '../components/profile/GlobalEvaluation.js';
import { renderHomeDashboardHtml, initHomeDashboardInteractions } from '../components/home/HomeDashboard.js';
import { detectActiveServer } from './genshinTime.js';
import { renderSidebarList } from '../components/profile/Sidebar.js';
import { renderRoadmapContainer } from '../components/roadmap/RoadmapContainer.js';
import { setUserData, setCharacterList, selectCharacter } from '../stores/appStore.js';
import { preloadConfigsForShowcase, loadCharacterConfig } from './configLoader.js';
import { idbGet, idbSet } from './db.js';
import { loadRollTable } from './rollTableLoader.js';
import { mergeShowcaseWithSnapshots, updateSnapshotCharacter, getStoredSnapshots } from './snapshotManager.js';

import { t } from './i18n.js';
import { CACHE_KEY } from './version.js';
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

function createIcon(key) {
    const filename = ICON_MAP[key] || ICON_MAP["unknown"];
    return `<img src="${ICON_BASE_PATH}${filename}" class="stat-icon" alt="${key}" decoding="async">`;
}

const KEY_TO_FIGHT_PROP = window.KEY_TO_FIGHT_PROP;

const FLAT_STAT_KEYS = new Set(['hp', 'atk', 'def', 'eleMas']);

const _rollDetailsCache = new Map();
function getRollDetails(key, value, rarity = 5) {
    const cacheKey = `${key}|${value}|${rarity}`;
    if (_rollDetailsCache.has(cacheKey)) return _rollDetailsCache.get(cacheKey);

    const fightProp = KEY_TO_FIGHT_PROP[key];
    const table = window.ROLL_TABLE?.[String(rarity)]?.[fightProp];

    if (table) {
        const lookupKey = FLAT_STAT_KEYS.has(key)
            ? String(Math.round(value))
            : String(parseFloat(value.toFixed(1)));

        const entry = table[lookupKey];
        if (entry && entry[0]) {
            const rawRolls = entry[0];
            const rolls = FLAT_STAT_KEYS.has(key)
                ? rawRolls
                : rawRolls.map(r => parseFloat((r * 100).toFixed(2)));

            const result = { k: rolls.length, rolls };
            _rollDetailsCache.set(cacheKey, result);
            return result;
        }
    }

    const baseRollsDef = rarity === 4
        ? (window.BASE_ROLLS_4 || BASE_ROLLS_4)
        : (window.BASE_ROLLS || BASE_ROLLS);

    if (!baseRollsDef || !baseRollsDef[key]) {
        return { k: 1, rolls: [value] };
    }

    const possibleRolls = baseRollsDef[key];
    let bestMatch = { k: 1, diff: Infinity, rolls: [value] };

    function checkCombinations(k, currentSum, startIndex, depth, currentRolls) {
        if (depth === k) {
            const diff = Math.abs(currentSum - value);
            if (diff < bestMatch.diff) {
                bestMatch = { k, diff, rolls: [...currentRolls] };
            }
            return;
        }
        for (let i = startIndex; i < 4; i++) {
            currentRolls.push(possibleRolls[i]);
            checkCombinations(k, currentSum + possibleRolls[i], i, depth + 1, currentRolls);
            currentRolls.pop();
        }
    }

    for (let k = 1; k <= 6; k++) {
        checkCombinations(k, 0, 0, 0, []);
        if (bestMatch.diff < 0.15) break;
    }

    _rollDetailsCache.set(cacheKey, bestMatch);
    return bestMatch;
}

function getRollCount(key, value, rarity = 5) {
    return getRollDetails(key, value, rarity).k;
}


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
        abyssStars: playerInfo.towerStarIndex ?? null,
        theaterStars: playerInfo.theaterStarIndex ?? null,
        stygianIndex: playerInfo.stygianIndex ?? null,
        stygianSec: (playerInfo.stygianSeconds > 0) ? playerInfo.stygianSeconds : null,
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
            <div class="sk" style="width:100%; height:76px; border-radius:8px;"></div>
        `;
    }

    if (pp) {
        pp.style.display = '';
        pp.innerHTML = `
            <div class="sk" style="width:400px; height:76px; border-radius:8px;"></div>
        `;
    }

    const toolbar = document.getElementById('toolbar-controls');
    const menu = document.querySelector('.main-content-menu');
    if (menu) menu.style.display = 'flex';
    if (toolbar) {
        toolbar.innerHTML = `
            <div class="sk" style="width:350px; height:50px; border-radius:8px;"></div>
            <div style="display:flex; gap:5px; padding:5px; background:var(--bg-panel); border-radius:8px;">
                ${Array(4).fill(0).map(() =>
            `<div class="sk" style="width:40px; height:40px; border-radius:5px;"></div>`
        ).join('')}
            </div>
            <div class="sk" style="width:106px; height:50px; border-radius:8px;"></div>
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
    if (window.hideCombatStatTooltip) window.hideCombatStatTooltip();
    if (window.hideBaseStatTooltip) window.hideBaseStatTooltip();
    if (window.hideArtifactStatTooltip) window.hideArtifactStatTooltip();
    if (window.hideArtifactScoreTooltip) window.hideArtifactScoreTooltip();
    if (window.hideGlobalTooltip) window.hideGlobalTooltip();
    if (window.hideTeammateTooltip) window.hideTeammateTooltip();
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

        // Ancien proxy
        // const urlCible = `https://enka.network/api/uid/${uid}?t=${Date.now()}`;
        // const proxy = `https://corsproxy.io/?${encodeURIComponent(urlCible)}`;

        // Nouveau proxy
        const proxy = `https://guobagg.clement-torchiat.workers.dev/?uid=${uid}`;
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 30000);

        try {
            const res = await fetch(proxy, { signal: controller.signal });
            clearTimeout(timeoutId);
            if (!res.ok) {
                if (res.status === 404) throw new Error("404");
                else if (res.status === 429) throw new Error("429");
                else if (res.status === 424) throw new Error("424");
                else throw new Error("SERVER");
            }

            const data = await res.json();

            if (!data.avatarInfoList || data.avatarInfoList.length === 0) {
                alert(t('error.emptyShowcase'));
                clearSearch();

                const loader = document.getElementById('loading-msg');
                if (loader) loader.innerText = "";

                return;
            }

            // Envoi des données en tâche de fond pour mettre à jour le leaderboard (Fire and Forget)
            // On transmet enkaData en POST pour éviter que le backend ne refasse une 2ème requête vers Enka
            window.leaderboardUpdatePromise = fetch(`/api/player/${uid}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ enkaData: data })
            }).catch(e => console.log('Mise à jour du leaderboard ignorée (ou erreur) :', e));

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
            if (loader) loader.innerText = t('error.generic');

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

function formatValueDisplay(key, val) {
    if (['hp', 'atk', 'def', 'eleMas'].includes(key)) return Math.round(val).toLocaleString();
    return val.toFixed(1) + '%';
}

function formatStat(propId, value) {
    let key = STAT_MAPPING[propId];
    if (!key && (STAT_LABELS[propId] || propId === 'dmgBonus')) key = propId;
    if (!key) return { key: "unknown", value: value, label: propId, icon: createIcon("unknown") };

    let val = value;
    let isPercent = false;
    if (key.endsWith('_') || ['critRate_', 'critDMG_', 'enerRech_', 'heal_'].includes(key)) {
        isPercent = true;
        if (val < 1.0) val = val * 100;
    }

    const iconHtml = createIcon(key);

    const label = STAT_LABELS[key] || key;

    return {
        key,
        value: val,
        label,
        icon: iconHtml,
        isPercent
    };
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

function generateScoreBar(totalRolls, currentGrade, maxPossibleRolls = 45) {
    if (maxPossibleRolls <= 0) maxPossibleRolls = 45;
    const maxScale = maxPossibleRolls || 45;
    const percent = Math.min((totalRolls / maxScale) * 100, 100);

    const labels = [
        "F", "F+", "D", "D+", "C", "C+", "B", "B+", "A", "A+",
        "S", "S+", "SS", "SS+", "SSS", "SSS+", "WTF", "WTF+", `ARCHON (${maxScale})`
    ];

    const steps = labels.length - 1;
    const interval = maxScale / steps;

    let markers = labels.map((label, index) => ({
        val: parseFloat((index * interval).toFixed(2)),
        label: label
    }));

    let markersHtml = "";
    markers.forEach(m => {
        const left = (m.val / maxScale) * 100;
        markersHtml += `<div class="score-marker" style="left: ${left}%;">${m.label}</div>`;
    });

    return `
        <div class="score-bar-container">
            <div class="score-bar-track">
                ${markersHtml}
                <div class="score-cursor" style="left: ${percent}%;">
                    <div class="score-cursor-label" style="background:none; padding:0; border:none; box-shadow:none; display:flex; align-items:baseline; gap:6px; white-space:nowrap; transform: translateX(-50%); bottom: 25px;">
                        <span style="font-size:1.2rem; font-weight:normal; color:var(--accent-gold); line-height:1;">${currentGrade}</span>
                        <span style="font-size:0.85rem; color:#ddd;">(${totalRolls} Rolls)</span>
                    </div>
                </div>
            </div>
        </div>
    `;
}

function calculateMaxTheoreticalScore(persoObj, config) {
    if (!config || !config.weights || !window.MAX_ROLLS) {
        return { score: 100, totalRolls: 45 };
    }

    const forbiddenSubStats = ["heal_", "physical_dmg_"];

    const sortedSubWeights = Object.entries(config.weights)
        .filter(([key, w]) => w > 0 && !key.includes("_dmg_") && !forbiddenSubStats.includes(key))
        .sort((a, b) => b[1] - a[1]);

    if (sortedSubWeights.length === 0) return { score: 0, totalRolls: 0 };

    let maxTotalRolls = 0;

    let perfectArtefacts = persoObj.artefacts.map(art => {

        let idealMainStatKey = art.mainStat.key;

        if (art.type === "EQUIP_BRACER") {
            idealMainStatKey = "hp";
        } else if (art.type === "EQUIP_NECKLACE") {
            idealMainStatKey = "atk";
        } else {
            if (config.idealMainStats && config.idealMainStats[art.type] && config.idealMainStats[art.type].length > 0) {
                idealMainStatKey = config.idealMainStats[art.type][0];
            } else {
                const possibleMains = SLOT_POSSIBLE_MAIN_STATS[art.type] || [];
                let bestW = -1;
                possibleMains.forEach(stat => {
                    let w = config.weights[stat];
                    if (w === undefined && stat.includes("_dmg_")) w = config.weights["elemental_dmg_"];
                    w = w || 0;
                    if (w > bestW) {
                        bestW = w;
                        idealMainStatKey = stat;
                    }
                });
            }
        }

        const perfectMainStat = {
            key: idealMainStatKey,
            value: 0,
            label: STAT_LABELS[idealMainStatKey] || idealMainStatKey
        };

        const availableStats = sortedSubWeights.filter(sw => sw[0] !== perfectMainStat.key);

        const topStats = availableStats.slice(0, 4);
        let fakeSubStats = [];

        if (topStats.length > 0) {
            const bestStat = topStats[0];
            fakeSubStats.push({
                key: bestStat[0],
                value: window.MAX_ROLLS[bestStat[0]] * 6
            });
            maxTotalRolls += 6;

            for (let i = 1; i < topStats.length; i++) {
                fakeSubStats.push({
                    key: topStats[i][0],
                    value: window.MAX_ROLLS[topStats[i][0]] * 1
                });
                maxTotalRolls += 1;
            }
        }

        return { ...art, subStats: fakeSubStats, mainStat: perfectMainStat };
    });

    let fakePerso = { ...persoObj, artefacts: perfectArtefacts, isSimulation: true };
    let simulation = calculateCharacterScore(fakePerso, config);

    return {
        score: parseFloat((simulation.score / simulation.setMultiplier).toFixed(1)),
        totalRolls: parseFloat(simulation.totalRolls)
    };
}

function getCritAdvice(cr, cd, config) {
    const crWeight = (config && config.weights && config.weights['critRate_']) || 0;

    if (crWeight < 1) {
        return { color: '#888', msg: t('advice.crit.noCrit') };
    }

    const roundedCR = Math.round(cr * 10) / 10;
    const roundedCD = Math.round(cd);

    if (roundedCR > 100) return {
        color: '#ef4444',
        msg: t('advice.crit.overcap', cr.toFixed(1))
    };

    if (roundedCR === 100) return { color: '#00FFFF', msg: t('advice.crit.perfect100') };

    if (roundedCR >= 90) {
        if (roundedCD < 160) return {
            color: '#eab308',
            msg: t('advice.crit.highCDLowCR', roundedCR, roundedCD)
        };
        return { color: 'var(--accent-green)', msg: t('advice.crit.above90') };
    }

    if (roundedCR >= 80) return {
        color: 'var(--accent-green)',
        msg: t('advice.crit.above80')
    };

    if (roundedCR >= 70) {
        if (roundedCD > 200) return {
            color: '#f97316',
            msg: t('advice.crit.highCDLowCR2', roundedCD, roundedCR)
        };
        return { color: '#eab308', msg: t('advice.crit.above70') };
    }

    if (roundedCR >= 60) return {
        color: '#f97316',
        msg: t('advice.crit.above60')
    };

    return {
        color: '#ef4444',
        msg: t('advice.crit.below60')
    };
}

function getSetRecommendation(activeSets, config) {
    if (!config || !config.bestSets || config.bestSets.length === 0) return null;
    const hasBest = activeSets.some(s => config.bestSets.includes(s));
    if (hasBest) return { type: 'success', msg: t('advice.set.best') };
    const hasGood = config.goodSets && activeSets.some(s => config.goodSets.includes(s));
    const recommended = config.bestSets[0].split(':')[0];
    const hash = Object.keys(window.HASH_TO_KEY || {}).find(h => window.HASH_TO_KEY[h] === recommended);
    const recName = hash ? getText(hash) : recommended;
    if (hasGood) return { type: 'info', msg: t('advice.set.good', recName) };
    return { type: 'warning', msg: t('advice.set.bad', recName) };
}

function getMainStatAdvice(persoObj, config) {
    const slotsToCheck = ["EQUIP_SHOES", "EQUIP_RING", "EQUIP_DRESS"];
    let warnings = [];
    let slotsData = [];

    if (!config.idealMainStats) return null;

    let equippedCount = 0;

    slotsToCheck.forEach(slotType => {
        const art = persoObj.artefacts.find(a => a.type === slotType);
        const allowedMainStats = config.idealMainStats[slotType] || [];

        if (!art) {
            slotsData.push({
                type: slotType,
                isEquipped: false,
                allowedKeys: allowedMainStats
            });
            return;
        }

        equippedCount++;
        const currentKey = art.mainStat.key;
        const isOk = allowedMainStats.includes(currentKey);

        slotsData.push({
            type: slotType,
            icon: art.icon,
            currentKey: currentKey,
            isOk: isOk,
            allowedKeys: allowedMainStats,
            isEquipped: true
        });

        if (!isOk) {
            const pieceName = t('artifact.' + slotType);
            const cleanList = allowedMainStats.map(statKey => STAT_LABELS[statKey] || statKey).join(" / ");
            warnings.push({
                piece: pieceName,
                current: art.mainStat.label,
                better: cleanList
            });
        }
    });

    if (equippedCount === 0) {
        return {
            type: "info",
            title: t('advice.mainStat.title.ok'),
            msg: t('advice.mainStat.empty'),
            slotsData: [],
            isEmpty: true
        };
    }

    if (warnings.length > 0) {
        return {
            type: "critical",
            title: t('advice.mainStat.title.problem'),
            details: warnings,
            slotsData: slotsData
        };
    }

    return {
        type: "success",
        title: t('advice.mainStat.title.ok'),
        msg: t('advice.mainStat.ok'),
        slotsData: slotsData
    };
}

function getFarmDifficulty(pieceType, mainStatKey) {
    if (pieceType === "EQUIP_BRACER" || pieceType === "EQUIP_NECKLACE") {
        return { label: t('farm.easy'), color: "#3b82f6" };
    }

    const rates = MAINSTAT_DROP_RATES[pieceType];
    if (!rates || !rates[mainStatKey]) return { label: t('farm.hard'), color: "#eab308" };

    const probability = rates[mainStatKey];

    if (probability >= 19) return { label: t('farm.medium'), color: "var(--accent-green)" };
    if (probability >= 10) return { label: t('farm.hard'), color: "#eab308" };
    if (probability >= 5) return { label: t('farm.veryHard'), color: "#f97316" };
    return { label: t('farm.extreme'), color: "#ef4444" };
}

function getOffPieceAdvice(persoObj) {
    const equippedCount = persoObj.artefacts ? persoObj.artefacts.length : 0;

    if (equippedCount === 0) {
        return {
            type: "empty",
            msg: t('advice.offPiece.empty')
        };
    }

    if (equippedCount > 0 && equippedCount < 5) {
        return {
            type: "incomplete",
            msg: t('advice.offPiece.incomplete')
        };
    }

    const fullSetKey = Object.keys(persoObj.setsCounter).find(key => persoObj.setsCounter[key] === 5);

    if (fullSetKey) {
        const setPieces = persoObj.artefacts.filter(art => art.setKey === fullSetKey);
        setPieces.sort((a, b) => (a.score || 0) - (b.score || 0));
        const worstPiece = setPieces[0];

        const otherPieces = setPieces.slice(1);
        const avgSetScore = otherPieces.reduce((a, b) => a + b.score, 0) / otherPieces.length;

        const rawName = ARTIFACT_TYPE_MAPPING[worstPiece.type] || t('data.unknown');
        const hash = Object.keys(window.HASH_TO_KEY || {}).find(h => window.HASH_TO_KEY[h] === fullSetKey);
        const setNameTranslated = hash ? getText(hash) : fullSetKey;

        return {
            type: "info",
            msg: t('advice.offPiece.5of5', setNameTranslated, rawName, worstPiece.score),
            data: { offPiece: worstPiece, avgScore: avgSetScore, is5of5: true }
        };
    }

    let offPiece = null;
    let setPiecesScores = [];

    const activeSetKeys = Object.keys(persoObj.setsCounter).filter(key => persoObj.setsCounter[key] >= 2);

    persoObj.artefacts.forEach(art => {
        if (activeSetKeys.includes(art.setKey)) {
            setPiecesScores.push(art.score);
        } else {
            offPiece = art;
        }
    });

    if (setPiecesScores.length === 0) {
        return {
            type: "rainbow",
            msg: t('advice.offPiece.rainbow')
        };
    }
    if (!offPiece) return null;

    const rawName = ARTIFACT_TYPE_MAPPING[offPiece.type] || t('data.unknown');
    const avgSetScore = setPiecesScores.reduce((a, b) => a + b, 0) / setPiecesScores.length;
    const isHardMainStat = offPiece.mainStat.key.includes("dmg_") || offPiece.mainStat.key.includes("crit");

    let type = "error";
    let msg = t('advice.offPiece.bad', t('artifact.' + offPiece.type));

    if (offPiece.score > avgSetScore) {
        type = "success";
        msg = t('advice.offPiece.good', t('artifact.' + offPiece.type));
    } else if (isHardMainStat && offPiece.score > (avgSetScore * 0.8)) {
        type = "warning";
        msg = t('advice.offPiece.ok', t('artifact.' + offPiece.type));
    }

    return {
        type: type,
        msg: msg,
        data: { offPiece: offPiece, avgScore: avgSetScore, is5of5: false }
    };
}

function getTalentAdvice(persoObj, config) {
    if (!config.talents) return null;
    const target = config.talents;
    const current = { auto: 0, skill: 0, burst: 0 };

    if (persoObj.talents.length >= 3) {
        current.auto = persoObj.talents[0].level;
        current.skill = persoObj.talents[1].level;
        current.burst = persoObj.talents[2].level;
    }

    let criticals = [];
    let infos = [];

    const check = (type, label) => {
        const lvl = current[type];
        const goal = target[type];
        if (goal <= 1) return;

        const diff = goal - lvl;
        if (diff >= 2) {
            criticals.push(t('advice.talent.item', label, goal));
        } else if (diff >= 1) {
            infos.push(t('advice.talent.item', label, goal));
        }
    };

    check('auto', t('advice.talent.auto'));
    check('skill', t('advice.talent.skill'));
    check('burst', t('advice.talent.burst'));

    if (criticals.length === 0 && infos.length === 0) {
        return [{ type: "success", msg: t('advice.talent.ok') }];
    }

    let advices = [];

    const formatList = (list) => {
        if (list.length === 1) return list[0];
        if (list.length === 2) return list[0] + t('ui.and') + list[1];
        return list.slice(0, -1).join(', ') + t('ui.and') + list[list.length - 1];
    };

    if (criticals.length > 0) {
        advices.push({
            type: "critical",
            msg: t('advice.talent.critical', formatList(criticals))
        });
    }

    if (infos.length > 0) {
        advices.push({
            type: "info",
            msg: t('advice.talent.info', formatList(infos))
        });
    }

    return advices;
}

function getSetForcingAdvice(persoObj, config) {
    const equippedCount = persoObj.artefacts ? persoObj.artefacts.length : 0;

    if (equippedCount === 0) {
        return {
            type: "info",
            title: t('advice.setForce.title.ok'),
            msg: t('advice.setForce.empty'),
            status: 'empty',
            activeSets: []
        };
    }

    if (equippedCount > 0 && equippedCount < 5) {
        return {
            type: "warning",
            title: t('advice.setForce.title.ok'),
            msg: t('advice.setForce.incomplete'),
            status: 'incomplete',
            activeSets: []
        };
    }

    let active4pSet = null;

    const charLikes2p2p = config.bestSets && config.bestSets.some(setStr => setStr.includes(":2"));

    const activeSets = Object.keys(persoObj.setsCounter).filter(k => persoObj.setsCounter[k] >= 2);
    const activeSetsData = activeSets.map(setKey => {
        const hash = Object.keys(window.HASH_TO_KEY || {}).find(h => window.HASH_TO_KEY[h] === setKey);
        return { key: setKey, hash: hash, count: persoObj.setsCounter[setKey] };
    });

    for (const [setKey, count] of Object.entries(persoObj.setsCounter)) {
        if (count >= 4) {
            active4pSet = setKey;
            break;
        }
    }

    if (!active4pSet) {
        if (charLikes2p2p) {
            return {
                type: "success",
                title: t('advice.setForce.title.ok'),
                msg: t('advice.setForce.ok2p2p'),
                status: '2p2p',
                activeSets: activeSetsData
            };
        }
        return {
            type: "success",
            title: t('advice.setForce.title.ok'),
            msg: t('advice.setForce.okRainbow'),
            status: 'rainbow',
            activeSets: activeSetsData
        };
    }

    const setPieces = persoObj.artefacts.filter(a => a.setKey === active4pSet);
    const totalScore = setPieces.reduce((sum, art) => sum + art.score, 0);
    const avgScore = totalScore / setPieces.length;
    const setHash = Object.keys(window.HASH_TO_KEY || {}).find(h => window.HASH_TO_KEY[h] === active4pSet);

    if (avgScore < 25) {
        let warningMsg = t('advice.setForce.weak');
        if (charLikes2p2p) {
            warningMsg += ' ' + t('advice.setForce.weakHint2p');
        }

        return {
            type: "error",
            title: t('advice.setForce.title.warning'),
            msg: warningMsg,
            status: 'forcing',
            targetSet: { key: active4pSet, hash: setHash, avgScore: avgScore }
        };
    } else {
        const isRecommended = (
            (config.bestSets && config.bestSets.some(s => s.split(':')[0] === active4pSet)) ||
            (config.goodSets && config.goodSets.some(s => s.split(':')[0] === active4pSet))
        );

        if (!isRecommended) {
            return {
                type: "info",
                title: t('advice.setForce.title.ok'),
                msg: t('advice.setForce.okQualityOffMeta'),
                status: 'offMeta4p',
                targetSet: { key: active4pSet, hash: setHash, avgScore: avgScore }
            };
        }

        return {
            type: "success",
            title: t('advice.setForce.title.ok'),
            msg: t('advice.setForce.okQuality'),
            status: 'good4p',
            targetSet: { key: active4pSet, hash: setHash, avgScore: avgScore }
        };
    }
}

function getMetaSetAdvice(persoObj, config) {
    if (!config.bestSets || config.bestSets.length === 0) return null;

    const is2p2p = config.bestSets.every(setStr => setStr.endsWith(":2")) && config.bestSets.length >= 2;

    let equippedBest = false;
    let targetSetsData = [];
    let recommendationStr = "";

    if (is2p2p) {
        equippedBest = config.bestSets.every(setStr => {
            const [key, count] = setStr.split(":");
            return (persoObj.setsCounter[key] || 0) >= parseInt(count);
        });

        targetSetsData = config.bestSets.map(setStr => {
            const [key, count] = setStr.split(":");
            const hash = Object.keys(window.HASH_TO_KEY || {}).find(h => window.HASH_TO_KEY[h] === key);
            return {
                key: key,
                name: hash ? getText(hash) : key,
                required: parseInt(count),
                current: persoObj.setsCounter[key] || 0,
                hash: hash
            };
        });

        recommendationStr = targetSetsData.map(t => `<b>${t.name} (2p)</b>`).join(" et ");
    } else {
        const bestMatch = config.bestSets.find(setStr => {
            const [key, count] = setStr.split(":");
            return (persoObj.setsCounter[key] || 0) >= parseInt(count);
        });

        equippedBest = !!bestMatch;
        const displaySetStr = bestMatch || config.bestSets[0];
        const [displayKey, displayCountStr] = displaySetStr.split(":");
        const hash = Object.keys(window.HASH_TO_KEY || {}).find(h => window.HASH_TO_KEY[h] === displayKey);

        targetSetsData = [{
            key: displayKey,
            name: hash ? getText(hash) : displayKey,
            required: parseInt(displayCountStr) || 4,
            current: persoObj.setsCounter[displayKey] || 0,
            hash: hash
        }];

        recommendationStr = `<b>${targetSetsData[0].name} (${t('ui.setPieces', targetSetsData[0].required)})</b>`;
    }

    if (equippedBest) {
        return {
            type: "success",
            title: t('advice.metaSet.title.ok'),
            msg: t('advice.metaSet.ok'),
            targetSets: targetSetsData,
            is2p2p: is2p2p
        };
    }

    let equippedGood = false;
    if (config.goodSets) {
        equippedGood = !!config.goodSets.find(setStr => {
            const [key, count] = setStr.split(":");
            return (persoObj.setsCounter[key] || 0) >= parseInt(count);
        });
    }

    if (equippedGood) {
        return {
            type: "info",
            title: t('advice.metaSet.title.optimize'),
            msg: t('advice.metaSet.good', recommendationStr),
            targetSets: targetSetsData,
            is2p2p: is2p2p
        };
    }

    return {
        type: "warning",
        title: t('advice.metaSet.title.problem'),
        msg: t('advice.metaSet.bad', recommendationStr),
        targetSets: targetSetsData,
        is2p2p: is2p2p
    };
}

function getWeaponAdvice(persoObj) {
    if (!persoObj.weapon) return null;

    if (persoObj.weapon.level < 90) {
        return {
            type: "warning",
            title: t('advice.weapon.title'),
            msg: t('advice.weapon.low')
        };
    } else {
        return {
            type: "success",
            title: t('advice.weapon.title'),
            msg: t('advice.weapon.ok')
        };
    }
}

function getERAdvice(currentER, targetER) {
    const diff = currentER - targetER;

    if (diff >= -10 && diff <= 15) {
        return {
            type: "success",
            title: t('advice.er.title.ok'),
            msg: t('advice.er.ok', currentER.toFixed(0), targetER)
        };
    }

    if (diff < -10) {
        return {
            type: "warning",
            title: t('advice.er.title.low'),
            msg: t('advice.er.low', currentER.toFixed(0), targetER)
        };
    }

    if (diff > 15) {
        return {
            type: "info",
            title: t('advice.er.title.excess'),
            msg: t('advice.er.excess', currentER.toFixed(0), targetER)
        };
    }
}

function getLevelAdvice(persoObj) {
    if (persoObj.level >= 100) {
        return {
            type: "success",
            title: t('advice.level.title'),
            msg: t('advice.level.legendary'),
            maxLevel: 100,
            barColor: 'var(--accent-green)'
        };
    }
    if (persoObj.level >= 95) {
        return {
            type: "success",
            title: t('advice.level.title'),
            msg: t('advice.level.ascended'),
            maxLevel: 95,
            barColor: 'var(--accent-green)'
        };
    }
    if (persoObj.level >= 90) {
        return {
            type: "success",
            title: t('advice.level.title'),
            msg: t('advice.level.ok'),
            maxLevel: 90,
            barColor: 'var(--accent-green)'
        };
    }
    return {
        type: "info",
        title: t('advice.level.title'),
        msg: t('advice.level.low'),
        maxLevel: 90,
        barColor: '#ef4444'
    };
}


function calculateRollDistribution(persoObj, config) {
    if (!config || !config.weights) return { usefulCount: 0, deadCount: 0, total: 0, usefulDetails: [], deadDetails: [] };

    let usefulCount = 0;
    let deadCount = 0;

    let usefulMap = {};
    let deadMap = {};

    persoObj.artefacts.forEach(art => {
        art.subStats.forEach(sub => {
            let w = config.weights[sub.key];
            if (w === undefined && sub.key.includes("_dmg_")) w = config.weights["elemental_dmg_"];

            const rolls = getRollCount(sub.key, sub.value, art.stars || 5);

            if (rolls > 0) {
                if (w && w > 0) {
                    usefulCount += rolls;
                    usefulMap[sub.key] = (usefulMap[sub.key] || 0) + rolls;
                } else {
                    deadCount += rolls;
                    deadMap[sub.key] = (deadMap[sub.key] || 0) + rolls;
                }
            }
        });
    });

    const toSortedArray = (map) => {
        return Object.entries(map)
            .map(([key, count]) => ({
                label: STAT_LABELS[key] || key,
                count: count,
                key: key
            }))
            .sort((a, b) => b.count - a.count);
    };

    return {
        usefulCount,
        deadCount,
        total: usefulCount + deadCount,
        usefulDetails: toSortedArray(usefulMap),
        deadDetails: toSortedArray(deadMap)
    };
}

function calculateDeadRolls(persoObj, config) {
    if (!config || !config.weights) return { count: 0, details: [] };
    let deadRolls = 0;
    let deadStatsCounts = {};
    persoObj.artefacts.forEach(art => {
        art.subStats.forEach(sub => {
            let w = config.weights[sub.key];
            if (w === undefined && sub.key.includes("_dmg_")) w = config.weights["elemental_dmg_"];
            if (!w || w === 0) {
                const rolls = getRollCount(sub.key, sub.value, art.stars || 5);
                deadRolls += rolls;
                deadStatsCounts[sub.key] = (deadStatsCounts[sub.key] || 0) + rolls;
            }
        });
    });
    const details = Object.entries(deadStatsCounts)
        .filter(([_, count]) => count > 0)
        .map(([key, count]) => ({ label: STAT_LABELS[key] || key, count: count }))
        .sort((a, b) => b.count - a.count);
    return { count: deadRolls, details: details };
}

function getAllCrossCheckAdvice(charIndex) {
    const SLOT_ORDER = ["EQUIP_BRACER", "EQUIP_NECKLACE", "EQUIP_SHOES", "EQUIP_RING", "EQUIP_DRESS"];
    const currChar = globalPersoData[charIndex];
    if (!currChar || !currChar.artefacts) return SLOT_ORDER.map(() => null);

    const scoringConfig = { ...currChar.charConfig, ...(currChar.activeBuild || {}) };
    const active4pSet = Object.keys(currChar.setsCounter || {}).find(key => currChar.setsCounter[key] >= 4);
    const active4pCount = active4pSet ? currChar.setsCounter[active4pSet] : 0;

    return SLOT_ORDER.map(slotType => {
        const currArtIndex = currChar.artefacts.findIndex(a => a.type === slotType);
        if (currArtIndex === -1) return null;
        const currArt = currChar.artefacts[currArtIndex];

        let bestSwap = null;
        let maxDiff = 10;

        globalPersoData.forEach((otherChar, otherIndex) => {
            if (otherIndex === charIndex) return;

            otherChar.artefacts.forEach(otherArt => {
                if (otherArt.type !== slotType) return;

                let mWeight = scoringConfig.weights[otherArt.mainStat.key];
                if (mWeight === undefined && otherArt.mainStat.key.includes("_dmg_")) {
                    mWeight = scoringConfig.weights["elemental_dmg_"];
                }
                if (!mWeight || mWeight < 1) return;

                if (active4pSet) {
                    const isCurrArtSetPiece = (currArt.setKey === active4pSet);
                    if (isCurrArtSetPiece && active4pCount === 4) {
                        if (otherArt.setKey !== active4pSet) return;
                    }
                }

                const clonedOtherArt = JSON.parse(JSON.stringify(otherArt));
                const fakeArtefacts = currChar.artefacts.map(a => ({ ...a }));
                fakeArtefacts[currArtIndex] = clonedOtherArt;
                const fakePerso = { ...currChar, artefacts: fakeArtefacts };
                const newCurrEval = calculateCharacterScore(fakePerso, scoringConfig);
                const scoredNewArt = fakePerso.artefacts[currArtIndex];
                const diff = scoredNewArt.score - currArt.score;

                if (diff > maxDiff) {
                    if (newCurrEval.score <= currChar.evaluation.score) return;

                    maxDiff = diff;

                    const otherScoringConfig = { ...otherChar.charConfig, ...(otherChar.activeBuild || {}) };
                    const fakeOtherArtefacts = otherChar.artefacts.map(a => ({ ...a }));
                    const otherArtIndex = otherChar.artefacts.findIndex(a => a.type === slotType);
                    fakeOtherArtefacts[otherArtIndex] = JSON.parse(JSON.stringify(currArt));
                    const fakeOtherPerso = { ...otherChar, artefacts: fakeOtherArtefacts };
                    const newOtherEval = calculateCharacterScore(fakeOtherPerso, otherScoringConfig);

                    const currSubMap = {};
                    currArt.subStats.forEach(s => {
                        currSubMap[s.key] = s.value;
                    });
                    const newSubMap = {};
                    scoredNewArt.subStats.forEach(s => {
                        newSubMap[s.key] = s.value;
                    });
                    const allKeys = new Set([...Object.keys(currSubMap), ...Object.keys(newSubMap)]);
                    const deltas = [];
                    allKeys.forEach(key => {
                        const oldVal = currSubMap[key] || 0;
                        const newVal = newSubMap[key] || 0;
                        const delta = newVal - oldVal;
                        if (Math.abs(delta) < 0.01) return;
                        const label = STAT_LABELS[key] || key;
                        const isPercent = key.endsWith("_");
                        const formatted = isPercent
                            ? `${delta > 0 ? "+" : ""}${delta.toFixed(1)}% ${label}`
                            : `${delta > 0 ? "+" : ""}${Math.round(delta)} ${label}`;
                        deltas.push({ delta, formatted });
                    });
                    deltas.sort((a, b) => b.delta - a.delta);

                    bestSwap = {
                        currArt, newArt: scoredNewArt, diff, deltas,
                        currCharName: currChar.nom, currCharIcon: currChar.image,
                        otherCharName: otherChar.nom, otherCharIcon: otherChar.image,
                        currEvalOld: currChar.evaluation, currEvalNew: newCurrEval,
                        otherEvalOld: otherChar.evaluation, otherEvalNew: newOtherEval
                    };
                }
            });
        });

        return bestSwap;
    });
}

function getResinCostEstimate(pieceType, mainStatKey, currentScore) {
    const pSetAndPiece = 0.5 * 0.2;

    let pMainStat = 1.0;
    if (pieceType !== "EQUIP_BRACER" && pieceType !== "EQUIP_NECKLACE") {
        const rates = MAINSTAT_DROP_RATES[pieceType];
        if (rates && rates[mainStatKey]) {
            pMainStat = rates[mainStatKey] / 100;
        } else {
            pMainStat = 0.05;
        }
    }

    const expectedArtifacts = 1 / (pSetAndPiece * pMainStat);

    let baseResin = expectedArtifacts * 20;

    let safeScore = Math.max(10, currentScore);
    let difficultyMultiplier = Math.pow(safeScore / 20, 2.5);

    const totalResin = Math.round(baseResin * difficultyMultiplier);
    const daysOfFarm = Math.ceil(totalResin / 180);

    let formattedResin = totalResin > 1000 ? (totalResin / 1000).toFixed(1) + 'k' : totalResin;

    return {
        resin: formattedResin,
        days: daysOfFarm,
        rawResin: totalResin
    };
}

function getPriorities(persoObj) {
    if (!persoObj.artefacts || persoObj.artefacts.length === 0) return [];

    const activeSets = Object.keys(persoObj.setsCounter || {}).filter(key => persoObj.setsCounter[key] >= 2);

    const sorted = [...persoObj.artefacts].sort((a, b) => {
        const aScore = a.score !== undefined ? a.score : (a.rawScore || 0);
        const bScore = b.score !== undefined ? b.score : (b.rawScore || 0);
        if (aScore !== bScore) {
            return aScore - bScore;
        }
        const aRaw = a.rawScore !== undefined ? a.rawScore : 0;
        const bRaw = b.rawScore !== undefined ? b.rawScore : 0;
        return aRaw - bRaw;
    });

    return sorted.slice(0, 3).map(art => {
        const typeName = ARTIFACT_TYPE_MAPPING[art.type] || art.type;

        const isOffPiece = !activeSets.includes(art.setKey);

        return {
            piece: typeName,
            score: art.score,
            grade: art.grade.letter,
            color: art.grade.color,
            type: art.type,
            mainKey: art.mainStat.key,
            setName: art.setName,
            mainLabel: art.mainStat.label,
            isOffPiece: isOffPiece
        };
    });
}

function calculateRNGQuality(persoObj, config) {
    if (!config || !config.weights || !window.MAX_ROLLS) return 0;
    let totalPct = 0;
    let count = 0;
    persoObj.artefacts.forEach(art => {
        art.subStats.forEach(sub => {
            let w = config.weights[sub.key];
            if (w === undefined && sub.key.includes("_dmg_")) w = config.weights["elemental_dmg_"];
            if (w && w > 0) {
                const maxRollsRef = (art.stars === 4 && window.MAX_ROLLS_4) ? window.MAX_ROLLS_4 : window.MAX_ROLLS;
                const maxVal = maxRollsRef[sub.key];
                if (maxVal) {
                    const rolls = getRollCount(sub.key, sub.value, art.stars || 5);
                    if (rolls > 0) {
                        const theoreticalMax = rolls * maxVal;
                        totalPct += (sub.value / theoreticalMax);
                        count++;
                    }
                }
            }
        });
    });
    return count > 0 ? (totalPct / count) * 100 : 0;
}

function simulateDeadStatReplacements(persoObj, config) {
    if (!config || !config.weights) return [];
    let suggestions = [];

    persoObj.artefacts.forEach(art => {
        let deadStats = [];
        let presentStats = new Set();

        art.subStats.forEach(sub => {
            presentStats.add(sub.key);
            let w = config.weights[sub.key];
            if (w === undefined && sub.key.includes("_dmg_")) w = config.weights["elemental_dmg_"];

            if (!w || w === 0) {
                const rolls = getRollCount(sub.key, sub.value, art.stars || 5);
                if (rolls > 0) {
                    deadStats.push({
                        key: sub.key,
                        rolls: rolls,
                        label: STAT_LABELS[sub.key] || sub.key
                    });
                }
            }
        });

        if (deadStats.length === 0) return;

        const desiredStats = Object.entries(config.weights)
            .filter(([key, w]) => w > 0)
            .sort((a, b) => b[1] - a[1])
            .map(([key]) => key);

        deadStats.sort((a, b) => b.rolls - a.rolls);

        let replacements = [];
        let usedTargets = new Set(presentStats);

        deadStats.forEach(dead => {
            let targetKey = desiredStats.find(k =>
                !usedTargets.has(k) &&
                !k.includes("_dmg_") &&
                k !== art.mainStat.key
            );

            if (targetKey && SUBSTAT_RANGES[targetKey]) {
                usedTargets.add(targetKey);

                const range = SUBSTAT_RANGES[targetKey];
                const minVal = (range.min * dead.rolls).toFixed(1);
                const maxVal = (range.max * dead.rolls).toFixed(1);
                const suffix = (targetKey.endsWith('_') || targetKey === "enerRech_" || targetKey === "critRate_" || targetKey === "critDMG_") ? "%" : "";
                const targetLabel = STAT_LABELS[targetKey] || targetKey;

                replacements.push({
                    dead: `${dead.label} (${dead.rolls})`,
                    target: `${targetLabel} (${dead.rolls})`,
                    gain: `+${minVal} <span style="color:var(--text-primary); opacity:0.8; padding:0 2px;">${t('sim.range')}</span> ${maxVal}${suffix} ${targetLabel}`
                });
            }
        });

        if (replacements.length > 0) {
            const pieceName = t('artifact.' + art.type);
            const deadText = replacements.map(r => `<span style="color:#ff6b6b">${r.dead}</span>`).join(t('ui.and'));
            const targetText = replacements.map(r => `<span style="color:var(--accent-gold)">${r.target}</span>`).join(t('ui.and'));
            const gainText = replacements.map(r => `
                <div style="display: flex; flex-direction: row; align-items: center; color: var(--accent-gold); ">
                    <p style=" color: var(--text-primary); margin-right: 6px;">•</p>
                    <p>${r.gain}</p>
                </div>
            `).join('');

            suggestions.push({
                pieceName: pieceName,
                text: t('sim.replace', deadText, targetText),
                gainHtml: gainText,
                totalDeadRolls: deadStats.reduce((acc, curr) => acc + curr.rolls, 0)
            });
        }
    });

    suggestions.sort((a, b) => b.totalDeadRolls - a.totalDeadRolls);
    return suggestions;
}

function calculateRerollMetrics(artifact, config) {
    if (!config || !config.weights || !window.MAX_ROLLS) return null;

    if ((artifact.stars || 5) < 4) {
        return {
            potential: 0,
            risk: 0,
            badge: {
                text: t('reroll.na.stars', artifact.stars ?? '?'),
                color: "#6b7280"
            }
        };
    }


    if ((artifact.stars || 5) === 4) {
        return {
            potential: 0,
            risk: 0,
            badge: {
                text: t('reroll.na.stars', 4),
                color: "#6b7280"
            }
        };
    }

    if ((artifact.level || 0) < 20) {
        return {
            potential: 0,
            risk: 0,
            badge: {
                text: t('reroll.na.level', artifact.level ?? 0),
                color: "#6b7280"
            }
        };
    }

    let totalRolls = 0;
    let terrainWeights = [];
    let upgradeTokens = [];
    let maxWeightOnArtifact = 0;

    artifact.subStats.forEach(sub => {
        const rolls = getRollCount(sub.key, sub.value, artifact.stars || 5);
        totalRolls += rolls;

        let w = config.weights[sub.key];
        if (w === undefined && sub.key.includes("_dmg_")) w = config.weights["elemental_dmg_"];
        const weight = (w && w > 0) ? w : 0;

        terrainWeights.push(weight);
        if (weight > maxWeightOnArtifact) maxWeightOnArtifact = weight;

        if (rolls > 1) {
            for (let i = 0; i < rolls - 1; i++) {
                upgradeTokens.push(weight);
            }
        }
    });

    const totalTokensAvailable = Math.max(4, totalRolls - 4);
    const currentUpgradeValue = upgradeTokens.reduce((a, b) => a + b, 0);

    const sortedTerrain = [...terrainWeights].sort((a, b) => b - a);
    const top2Avg = (sortedTerrain[0] + sortedTerrain[1]) / 2;
    const bot2Avg = (sortedTerrain[2] + sortedTerrain[3]) / 2;

    const guaranteedTokens = Math.min(2, totalTokensAvailable);
    const rngTokens = totalTokensAvailable - guaranteedTokens;

    const expectedValue = (guaranteedTokens * top2Avg) + (rngTokens * ((top2Avg + bot2Avg) / 2));

    const maxTheoreticalGain = totalTokensAvailable * maxWeightOnArtifact;

    let potential = 0;
    if (maxTheoreticalGain > 0) {
        const valueGain = expectedValue - currentUpgradeValue;
        if (valueGain > 0) {
            potential = (valueGain / maxTheoreticalGain) * 100 * 2.0;
        }
    }

    let saturation = (maxTheoreticalGain > 0) ? (currentUpgradeValue / maxTheoreticalGain) : 0;
    let risk = Math.pow(saturation, 3.5) * 100;

    if (potential > 100) potential = 100;
    if (risk > 99) risk = 99;
    if (risk < 1) risk = 1;

    let badge = { text: t('reroll.neutral'), color: "var(--status-neutral)" };

    if (sortedTerrain[0] === 0 && sortedTerrain[1] === 0) {
        badge = { text: t("reroll.trash"), color: "var(--status-neutral)" };
    } else if (risk > 75) {
        badge = { text: t("reroll.tooRisky"), color: "var(--status-danger)" };
    } else if (potential > 40 && risk < 35) {
        badge = { text: t("reroll.recommended"), color: "var(--status-success)" };
    } else if (potential > 15) {
        badge = { text: t("reroll.optimizable"), color: "var(--status-warning)" };
    } else {
        badge = { text: t("reroll.notWorth"), color: "var(--status-danger)" };
    }

    return {
        potential: Math.round(potential),
        risk: Math.round(risk),
        badge: badge
    };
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
        const rarity = qualityType === "QUALITY_ORANGE" ? 5 : 4;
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

                artefacts.push({
                    type: flat.equipType,
                    setKey: setKey,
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
                    buffs.push({
                        id: `${category}_${idx}`,
                        category,
                        name,
                        bonuses: finalStats,
                        active: isActive,
                        selectMode: selectMode
                    });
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
                        buffs.push({
                            id: `${category}_${statKey}`, category,
                            name: `${STAT_LABELS[targetStat]} (+${percentDisplay} ${val.source})`,
                            bonuses: { [statKey]: val }, active: isActive, selectMode: selectMode
                        });
                        continue;
                    }
                    if (typeof val !== 'object') {
                        const valDisplay = (val < 2) ? Math.round(val * 100) + "%" : val;
                        buffs.push({
                            id: `${category}_${statKey}`, category,
                            name: `${STAT_LABELS[statKey]} (+${valDisplay})`,
                            bonuses: { [statKey]: val }, active: isActive, selectMode: selectMode
                        });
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
            updateResonanceBuffs(persoObj, activeBuild.team);
            updateTeammateBuffs(persoObj, activeBuild.team);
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
        let targetIdx = 0;
        const urlChar = new URLSearchParams(window.location.search).get('char');
        if (urlChar) {
            const found = findCharacterIndexByUrlName(globalPersoData, urlChar);
            if (found !== -1) targetIdx = found;
        }
        renderShowcase(targetIdx);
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

    updateResonanceBuffs(p, newBuild.team);
    updateTeammateBuffs(p, newBuild.team);

    const potentialMax = calculateMaxTheoreticalScore(p, newScoringConfig);
    p.evaluation = calculateCharacterScore(p, newScoringConfig, potentialMax.totalRolls);

    renderSidebar(idx);
    renderShowcase(idx);

    const effectiveUid = document.getElementById('uidInput')?.value.trim() || new URLSearchParams(window.location.search).get('uid') || '';
    if (effectiveUid) {
        updateSnapshotCharacter(effectiveUid, p);
    }
}

function updateResonanceBuffs(p, teamData) {
    if (!teamData) return;

    p.buffs = p.buffs.filter(b => b.category !== t('buff.category.resonance'));

    const guaranteed = {};
    const potential = {};

    const charElement = p.combatStats.dmgBonusKey ? p.combatStats.dmgBonusKey.replace('_dmg_', '') : null;
    if (charElement) guaranteed[charElement] = 1;

    teamData.forEach(mate => {
        if (typeof mate.element === 'string') {
            guaranteed[mate.element] = (guaranteed[mate.element] || 0) + 1;
        }
        else if (Array.isArray(mate.element)) {
            mate.element.forEach(el => {
                potential[el] = (potential[el] || 0) + 1;
            });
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

    resolveTeammateNames(teamData).forEach(mate => {
        const name = mate.name;
        const tmCons = mate.cons !== undefined ? parseInt(mate.cons) : 6;
        const categoryName = `${t('buff.category.teammate')} : ${resolveTeammateName(name, mate.element)}`;

        const tmData = window.TEAMMATE_BUFFS?.[name];
        if (tmData) {
            tmData.buffs.forEach((buffDef, idx) => {
                if (buffDef.cons !== undefined && tmCons < buffDef.cons) return;
                if (!isSlotEligible(buffDef)) return;
                p.buffs.push({
                    id: `tm_${name}_${idx}`,
                    category: categoryName,
                    source: 'teammate',
                    name: getLabel(buffDef.label),
                    bonuses: buffDef.stats,
                    active: buffDef.active ?? true,
                    selectMode: buffDef.selectMode || 'standard'
                });
            });
        }

        if (mate.weapon) {
            const wpnData = window.TEAMMATE_WEAPON_BUFFS?.[mate.weapon];
            if (wpnData) {
                const wpnBuffs = wpnData.buffs || [wpnData];
                const selectMode = wpnData.selectMode || 'standard';
                wpnBuffs.forEach((b, index) => {
                    if (!isSlotEligible(b)) return;
                    p.buffs.push({
                        id: `tm_${name}_wpn_${index}`,
                        category: categoryName,
                        source: 'teammate',
                        name: getLabel(b.label) || mate.weapon,
                        bonuses: b.stats || {},
                        active: b.active ?? true,
                        selectMode: selectMode
                    });
                });
            }
        }

        if (mate.artifact) {
            if (mate.artifact === "CelestialGift") {
                const setData = window.TEAMMATE_SET_BUFFS?.["CelestialGift"];
                if (isSlotEligible(setData)) {
                    const charActiveElem = p.combatStats.dmgBonusKey.replace('_dmg_', '');
                    const charEquipperElem = Array.isArray(mate.element) ? mate.element[0] : mate.element;

                    let dynamicBonuses = {};
                    dynamicBonuses[`${charActiveElem}_dmg_`] = 0.40;
                    if (charEquipperElem && charEquipperElem !== charActiveElem) {
                        dynamicBonuses[`${charEquipperElem}_dmg_`] = 0.40;
                    }

                    p.buffs.push({
                        id: `tm_${name}_set_celestial`,
                        category: categoryName,
                        source: 'teammate',
                        name: getLabel(window.TEAMMATE_SET_BUFFS["CelestialGift"].label),
                        bonuses: dynamicBonuses,
                        active: true,
                        selectMode: 'standard'
                    });
                }
            } else {
                const setData = window.TEAMMATE_SET_BUFFS?.[mate.artifact];
                if (setData) {
                    const setBuffs = setData.buffs || [setData];
                    const selectMode = setData.selectMode || 'standard';
                    setBuffs.forEach((b, index) => {
                        if (!isSlotEligible(b)) return;
                        p.buffs.push({
                            id: `tm_${name}_art_${index}`,
                            category: categoryName,
                            source: 'teammate',
                            name: getLabel(b.label) || mate.artifact,
                            bonuses: b.stats || {},
                            active: b.active ?? true,
                            selectMode: selectMode
                        });
                    });
                }
            }
        }
    });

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
            <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; margin: 80px 0;">
                <img src="${ICON_BASE_PATH}icon_score.webp" alt="" style="width: 64px; height: 64px; margin-bottom: 20px; filter: grayscale(100%); opacity: 0.4;">
                <h2 style="color: var(--text-primary); font-size: 24px; margin-bottom: 8px; font-weight: normal;">${t('home.empty')}</h2>
                <p style="color: var(--text-grey); font-size: 14px;">${t('home.emptyHint')}</p>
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

        const focusCharNom = (typeof window !== 'undefined' ? window.roadmapFocusCharNom : null)
            || (typeof localStorage !== 'undefined' ? localStorage.getItem('guoba_roadmap_focus_char') : null);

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

            function stygianIcon() {
                if (p.stygianIndex === null) return '';
                if (p.stygianIndex === 6 && p.stygianSec !== null && p.stygianSec < 180) {
                    return `<img src="${ICON}stygian_difficulty_6_minus_180.webp" class="pp-icon" alt="${t('ui.alt.stygian')}" decoding="async">`;
                }
                if (p.stygianIndex >= 1 && p.stygianIndex <= 6) {
                    return `<img src="${ICON}stygian_difficulty_${p.stygianIndex}.webp" class="pp-icon" alt="${t('ui.alt.stygian')}" decoding="async">`;
                }
                return '';
            }

            const row1 = [
                `<span class="pp-badge pp-badge-server pp-badge-server-${server}">${server}</span>`,
                p.achievements != null
                    ? `<span class="pp-badge pp-badge-achievements"><img src="${ICON}icon_achievements.webp" class="pp-icon" alt="${t('ui.alt.achievements')}" decoding="async">${p.achievements.toLocaleString(window.GUOBA_LANG)}</span>`
                    : '',
                p.ar ? `<span class="pp-badge pp-badge-ar">AR${p.ar}</span>` : '',
            ].filter(Boolean).join('');

            const row2Items = [
                p.stygianSec != null
                    ? `<span class="pp-badge pp-badge-stygian">${stygianIcon()}${p.stygianSec}s</span>`
                    : '',
                p.theaterStars != null
                    ? `<span class="pp-badge pp-badge-theater"><img src="${ICON}icon_theater_star.webp" class="pp-icon" alt="${t('ui.alt.theater')}" decoding="async">${p.theaterStars}</span>`
                    : '',
                p.abyssStars != null
                    ? `<span class="pp-badge pp-badge-abyss"><img src="${ICON}icon_abyss_star.webp" class="pp-icon" alt="${t('ui.alt.abyss')}" decoding="async">${p.abyssStars}</span>`
                    : '',
            ].filter(Boolean);
            const row2 = row2Items.join('');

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
                            <span class="player-profile-name">${p.nickname}</span>
                        </div>
                        ${p.signature ? `<span class="player-profile-sig">${p.signature}</span>` : ''}
                        <span class="player-profile-sig" style="opacity: 0.5;">UID: ${p.uid}</span>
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
    const displayTitle = discordName ? t('home.titleWelcome').replace('{name}', discordName) : t('home.title');

    container.innerHTML = `
        <div style="padding-left: 20px; padding-right: 20px; padding-top: 30px; display: flex; flex-direction: column; min-height: calc(100vh - 80px);">
            <div style="flex: 1;">
                ${isDashboard ? profilesContentHtml : `
                    <h2 id="home-title" style="color: var(--text-primary); font-size: 28px; margin-bottom: 10px; display: flex; align-items: safe center; flex-wrap: wrap; gap: 6px 12px; font-weight: normal;">
                        ${displayTitle}
                    </h2>
                    <p style="max-width:980px; color: var(--text-grey); font-size: 14px; margin-bottom: 30px;">${t('home.subtitle')}</p>
                    ${profilesContentHtml}
                `}
            </div>
            <div style="border-top: 1px solid rgba(255, 255, 255, 0.08); padding-top: 24px; margin-top: 40px;">
                <p style="color: var(--text-grey); font-size: 12px; margin-bottom: 16px; margin-left: 12px;">
                ${t('home.legal')} <br><br>
                ${t('home.enkaCredit')} <br>
                ${t('home.designCredit')}
            </p>    

            <div class="links" style="display: flex; flex-direction: row; margin-bottom: 12px; gap: 8px; align-items: center;">
                <a class="link-button" href="https://discord.gg/RdeuCCHZ3P" target="_blank" rel="noopener noreferrer"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" style="margin-right: 6px;"><path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.893.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/></svg>Discord</a>
                <a class="link-button-coffee" href="https://ko-fi.com/guobagg" target="_blank" rel="noopener noreferrer">
                  <img src="/assets/global/kofi.webp" alt="${t('ui.alt.kofi')}" width="20" height="20">${t('ui.coffee')}
                </a>    
                <div style="margin-left: auto; display: flex; gap: 8px;">
                    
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
            
            <div style="display: flex; justify-content: flex-end; gap: 8px; margin-bottom: 48px; margin-right: 2px;">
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

function getOrCreateTooltip(id) {
    let el = document.getElementById(id);
    if (!el && typeof document !== 'undefined') {
        el = document.createElement('div');
        el.id = id;
        document.body.appendChild(el);
    }
    return el;
}

function ensureAllTooltips() {
    if (typeof document === 'undefined') return;
    getOrCreateTooltip('global-tooltip');
    getOrCreateTooltip('combat-stat-tooltip');
    getOrCreateTooltip('artifact-stat-tooltip');
    getOrCreateTooltip('artifact-score-tooltip');
    getOrCreateTooltip('base-stat-tooltip');
    getOrCreateTooltip('teammate-tooltip');
}

ensureAllTooltips();

window.showGlobalTooltip = function (element, text, color) {
    const tooltip = getOrCreateTooltip('global-tooltip');
    if (!tooltip || !element) return;
    tooltip.innerHTML = text;
    tooltip.style.setProperty('--tooltip-color', color || 'var(--accent-gold)');

    tooltip.classList.remove('placement-top', 'placement-bottom');

    const rect = element.getBoundingClientRect();
    const tWidth = tooltip.offsetWidth || 180;
    const tHeight = tooltip.offsetHeight || 34;
    const gap = 8;
    const padding = 12;

    const spaceBelow = window.innerHeight - rect.bottom;
    const placeTop = spaceBelow < (tHeight + gap + 10) && rect.top > (tHeight + gap);

    const top = placeTop ? (rect.top - tHeight - gap) : (rect.bottom + gap);
    tooltip.classList.add(placeTop ? 'placement-top' : 'placement-bottom');

    const elemCenterX = rect.left + rect.width / 2;
    let left = elemCenterX;
    const halfWidth = tWidth / 2;

    if (left - halfWidth < padding) {
        left = padding + halfWidth;
    } else if (left + halfWidth > window.innerWidth - padding) {
        left = window.innerWidth - padding - halfWidth;
    }

    const arrowX = Math.max(12, Math.min(tWidth - 12, elemCenterX - (left - halfWidth)));
    tooltip.style.setProperty('--arrow-left', arrowX + 'px');

    tooltip.style.left = left + 'px';
    tooltip.style.top = top + 'px';

    tooltip.style.visibility = 'visible';
    tooltip.style.opacity = '1';
    tooltip.style.transform = 'translate(-50%, 0)';
};

window.hideGlobalTooltip = function () {
    const tooltip = document.getElementById('global-tooltip');
    if (tooltip) {
        const isTop = tooltip.classList.contains('placement-top');
        tooltip.style.visibility = 'hidden';
        tooltip.style.opacity = '0';
        tooltip.style.transform = isTop ? 'translate(-50%, -4px)' : 'translate(-50%, 4px)';
    }
};

const ELEMENT_COLORS_MAP = {
    pyro: '#ef7a35',
    hydro: '#4bc3f7',
    dendro: '#a5c83b',
    electro: '#b07ce8',
    anemo: '#74c2a8',
    cryo: '#98c8d8',
    geo: '#e2b34a'
};

function formatBuffStatBadge(statKey, val) {
    const isFr = (window.GUOBA_LANG !== 'en');
    const STAT_SHORT = {
        atk: isFr ? 'ATQ' : 'ATK',
        atk_: isFr ? 'ATQ' : 'ATK',
        hp: isFr ? 'PV' : 'HP',
        hp_: isFr ? 'PV' : 'HP',
        def: isFr ? 'DÉF' : 'DEF',
        def_: isFr ? 'DÉF' : 'DEF',
        eleMas: isFr ? 'ME' : 'EM',
        enerRech_: isFr ? 'RE' : 'ER',
        critRate_: isFr ? 'TC' : 'CR',
        critDMG_: isFr ? 'DC' : 'CD',
        elemental_dmg_: isFr ? 'DGT Élém.' : 'Elem. DMG',
        pyro_dmg_: isFr ? 'DGT Pyro' : 'Pyro DMG',
        hydro_dmg_: isFr ? 'DGT Hydro' : 'Hydro DMG',
        cryo_dmg_: isFr ? 'DGT Cryo' : 'Cryo DMG',
        electro_dmg_: isFr ? 'DGT Électro' : 'Electro DMG',
        anemo_dmg_: isFr ? 'DGT Anémo' : 'Anemo DMG',
        geo_dmg_: isFr ? 'DGT Géo' : 'Geo DMG',
        dendro_dmg_: isFr ? 'DGT Dendro' : 'Dendro DMG',
        physical_dmg_: isFr ? 'DGT Phys.' : 'Phys. DMG'
    };

    let label = STAT_SHORT[statKey] || statKey;
    let formattedVal = '';
    const isPercent = statKey.endsWith('_') || ['critRate_', 'critDMG_', 'enerRech_'].includes(statKey);

    if (isPercent) {
        const pct = (val < 1.0 && val > -1.0) ? (val * 100) : val;
        formattedVal = (pct >= 0 ? '+' : '') + pct.toFixed(1).replace('.0', '') + '%';
    } else {
        formattedVal = (val >= 0 ? '+' : '') + Math.round(val).toLocaleString();
    }

    return `<span style="display:inline-flex; align-items:center; gap:2px; font-size:10px; font-weight:normal; color:var(--accent-gold); background:rgba(255,215,0,0.12); border:none; border-radius:3px; padding:1px 5px; line-height:1.2;">${formattedVal} ${label}</span>`;
}

function resolveIconFromKey(key) {
    if (!key || !window.HASH_TO_KEY || !window.iconToNameHash) return null;
    const hash = Object.keys(window.HASH_TO_KEY).find(h => window.HASH_TO_KEY[h] === key);
    if (!hash) return null;
    for (let [icon, h] of Object.entries(window.iconToNameHash)) {
        if (String(h) === String(hash)) {
            let cleanIcon = icon.split('/').pop().replace('.png', '');
            if (cleanIcon.startsWith('UI_RelicIcon')) {
                const base = cleanIcon.substring(0, cleanIcon.lastIndexOf('_'));
                return `https://enka.network/ui/${base}_4.png`;
            } else {
                return `https://enka.network/ui/${cleanIcon}.png`;
            }
        }
    }
    return null;
}

function getLocalizedItemName(key) {
    if (!key) return '';
    if (window.HASH_TO_KEY && window.getText) {
        const hash = Object.keys(window.HASH_TO_KEY).find(h => window.HASH_TO_KEY[h] === key);
        if (hash) {
            const txt = window.getText(hash);
            if (txt) return txt;
        }
    }
    return key;
}

window.resolveIconFromKey = resolveIconFromKey;
window.getLocalizedItemName = getLocalizedItemName;

window.showTeammateTooltip = function (element) {
    if (!element) return;
    const raw = element.getAttribute('data-teammate');
    if (!raw) return;

    let data;
    try {
        data = JSON.parse(decodeURIComponent(raw));
    } catch (e) {
        return;
    }

    const tooltip = getOrCreateTooltip('teammate-tooltip');
    if (!tooltip) return;

    const lang = (window.GUOBA_LANG) || 'fr';
    const primaryElem = (data.elements && data.elements[0]) ? String(data.elements[0]).toLowerCase() : 'pyro';
    const elemColor = ELEMENT_COLORS_MAP[primaryElem] || data.color || 'var(--accent-gold)';
    tooltip.style.setProperty('--tm-color', elemColor);

    let weaponIcon = data.weaponIcon;
    let weaponName = data.weaponName;
    if (!weaponIcon && data.weaponKey) {
        weaponIcon = window.ITEM_ICON_MAP?.[data.weaponKey] || (window.resolveIconFromKey && window.resolveIconFromKey(data.weaponKey));
    }
    if (!weaponName && data.weaponKey) {
        weaponName = (window.getLocalizedItemName && window.getLocalizedItemName(data.weaponKey)) || data.weaponKey;
    }

    let artifactIcon = data.artifactIcon;
    let artifactName = data.artifactName;
    if (!artifactIcon && data.artifactKey) {
        artifactIcon = window.ITEM_ICON_MAP?.[data.artifactKey] || (window.resolveIconFromKey && window.resolveIconFromKey(data.artifactKey));
    }
    if (!artifactName && data.artifactKey) {
        artifactName = (window.getLocalizedItemName && window.getLocalizedItemName(data.artifactKey)) || data.artifactKey;
    }

    let portraitBg = data.bgStyle || '';
    if (!portraitBg) {
        portraitBg = `background: ${elemColor || '#333'};`;
    } else if (!portraitBg.endsWith(';')) {
        portraitBg += ';';
    }

    let avatarHtml = '';
    if (data.isDual && data.avatarUrl && data.secondaryAvatarUrl) {
        avatarHtml = `
            <div style="position:relative; width:44px; height:44px; border-radius:5px; overflow:hidden; ${portraitBg} border:none; box-shadow:none; flex-shrink:0;">
                <div style="position:absolute; inset:0; clip-path: polygon(0 0, 100% 0, 0 100%); z-index:2; pointer-events:none;">
                    <img src="${data.avatarUrl}" style="width:100%; height:100%; object-fit:cover;" decoding="async">
                </div>
                <div style="position:absolute; inset:0; clip-path: polygon(100% 0, 100% 100%, 0 100%); z-index:1; pointer-events:none;">
                    <img src="${data.secondaryAvatarUrl}" style="width:100%; height:100%; object-fit:cover;" decoding="async">
                </div>
                <div style="position:absolute; inset:0; background:linear-gradient(to bottom right, transparent 49.5%, var(--text-primary) 49.5%, var(--text-primary) 50.5%, transparent 50.5%); z-index:3; pointer-events:none;"></div>
            </div>
        `;
    } else {
        const imgFit = data.isArchetype ? 'object-fit:contain;' : 'object-fit:cover;';
        avatarHtml = `
            <div style="position:relative; width:44px; height:44px; border-radius:5px; overflow:hidden; ${portraitBg} border:none; box-shadow:none; flex-shrink:0;">
                <img src="${data.avatarUrl || '/assets/simulator/icons/icon_empty_slot.svg'}" style="width:100%; height:100%; ${imgFit} pointer-events:none;" decoding="async" onerror="this.src='/assets/simulator/icons/icon_unknown.webp'">
            </div>
        `;
    }

    const displayName = data.isDual
        ? `${data.resolvedName}${data.secondaryResolvedName ? ' / ' + data.secondaryResolvedName : ''}`
        : (data.resolvedName || data.role);

    const elemBadges = (data.elements || [primaryElem]).filter(Boolean).map(e => {
        const elKey = String(e).toLowerCase();
        const c = ELEMENT_COLORS_MAP[elKey] || '#888';
        const label = (window.t && window.t(`ui.char.spider.stat.${elKey}`)) || elKey.charAt(0).toUpperCase() + elKey.slice(1);
        return `
            <span style="display:inline-flex; align-items:center; gap:3px; padding:1px 6px; border-radius:4px; font-size:10px; font-weight:normal; background:color-mix(in srgb, ${c} 22%, transparent); color:${c}; border:none;">
                <img src="/assets/simulator/icons/icon_${elKey}.webp" style="width:11px; height:11px; object-fit:contain;" alt="${elKey}">
                <span>${label}</span>
            </span>
        `;
    }).join('');

    const roleBadge = data.role ? `
        <span style="display:inline-flex; align-items:center; padding:1px 6px; border-radius:4px; font-size:10px; font-weight:normal; background:rgba(255,255,255,0.08); color:rgba(255,255,255,0.85); border:none;">
            ${data.role}
        </span>
    ` : '';

    let consBadge = '';
    if (data.cons !== undefined && data.cons !== null && parseInt(data.cons) > 0) {
        const consText = (window.t && window.t('ui.teammate.constellationRec', data.cons)) || `C${data.cons} recommandé`;
        consBadge = `
            <span style="display:inline-flex; align-items:center; padding:1px 6px; border-radius:4px; font-size:10px; font-weight:normal; background:linear-gradient(135deg, rgba(255,215,0,0.25), rgba(255,160,0,0.35)); color:#ffd700; border:none;">
                ${consText}
            </span>
        `;
    }

    const buffsList = [];
    const allyNames = Array.isArray(data.names) ? data.names : (data.names ? [data.names] : []);
    const userCons = (data.cons !== null && data.cons !== undefined) ? parseInt(data.cons) : 6;

    allyNames.forEach(n => {
        if (!n) return;
        const tmData = window.TEAMMATE_BUFFS?.[n];
        if (tmData && tmData.buffs) {
            tmData.buffs.forEach(b => {
                if (b.cons !== undefined && userCons < b.cons) return;
                const lbl = typeof b.label === 'object' ? (b.label[lang] || b.label.fr || b.label.en) : b.label;
                buffsList.push({ label: lbl, stats: b.stats, slot: b.slot ?? b.targetSlot });
            });
        }
    });

    if (data.weaponKey && window.TEAMMATE_WEAPON_BUFFS?.[data.weaponKey]) {
        const wData = window.TEAMMATE_WEAPON_BUFFS[data.weaponKey];
        const wBuffs = wData.buffs || [wData];
        wBuffs.forEach(b => {
            const lbl = typeof b.label === 'object' ? (b.label[lang] || b.label.fr || b.label.en) : (b.label || weaponName);
            buffsList.push({ label: lbl, stats: b.stats, slot: b.slot ?? b.targetSlot });
        });
    }

    if (data.artifactKey && window.TEAMMATE_SET_BUFFS?.[data.artifactKey]) {
        const sData = window.TEAMMATE_SET_BUFFS[data.artifactKey];
        const sBuffs = sData.buffs || [sData];
        sBuffs.forEach(b => {
            const lbl = typeof b.label === 'object' ? (b.label[lang] || b.label.fr || b.label.en) : (b.label || artifactName);
            buffsList.push({ label: lbl, stats: b.stats, slot: b.slot ?? b.targetSlot });
        });
    }

    let buffsHtml = '';
    if (buffsList.length > 0) {
        const buffsTitle = (window.t && window.t('ui.teammate.teamBuffs')) || 'Buffs & effets apportés';
        const buffItems = buffsList.map(b => {
            let statsHtml = '';
            if (b.stats && typeof b.stats === 'object') {
                const badges = Object.entries(b.stats).map(([k, v]) => formatBuffStatBadge(k, v)).join(' ');
                if (badges) {
                    statsHtml = `<div style="display:flex; flex-wrap:wrap; gap:4px; margin-top:3px;">${badges}</div>`;
                }
            }
            const slotBadge = (b.slot !== undefined && b.slot !== null)
                ? `<span style="font-size:9px; background:rgba(255,255,255,0.15); border-radius:3px; padding:1px 4px; margin-left:4px; color:var(--text-grey);">Slot ${b.slot}</span>`
                : '';
            return `
                <div style="margin-bottom:6px; font-size:11px; line-height:1.35;">
                    <div style="color:var(--text-always-white); font-weight:normal; display:flex; align-items:flex-start; gap:5px;">
                        <span style="color:rgba(255,255,255,0.45); font-size:12px; line-height:1; margin-top:1px;">•</span>
                        <span>${b.label || ''}${slotBadge}</span>
                    </div>
                    ${statsHtml}
                </div>
            `;
        }).join('');

        buffsHtml = `
            <div style="height:1px; background:rgba(255,255,255,0.1); margin:9px 0;"></div>
            <div>
                <div style="font-size:10px; color:rgba(255,255,255,0.5); font-weight:normal; margin-bottom:7px;">
                    ${buffsTitle} (${buffsList.length})
                </div>
                <div style="display:flex; flex-direction:column;">
                    ${buffItems}
                </div>
            </div>
        `;
    }

    const configTitle = (window.t && window.t('ui.teammate.recommendedConfig')) || 'Équipement recommandé';
    const weaponLabel = (window.t && window.t('ui.teammate.weapon')) || 'Arme';
    const artifactLabel = (window.t && window.t('ui.teammate.artifact')) || 'Set d\'artéfacts';
    const unrestrictedLabel = (window.t && window.t('ui.teammate.unrestricted')) || 'Libre / Non requis';

    const weaponImgHtml = weaponIcon
        ? `<img src="${weaponIcon}" style="width:28px; height:28px; border-radius:5px; object-fit:cover; background:var(--shadow-subtle); border:none; flex-shrink:0;" alt="weapon" decoding="async">`
        : `<div style="width:28px; height:28px; border-radius:5px; background:var(--shadow-subtle); border:none; display:flex; align-items:center; justify-content:center; flex-shrink:0;"><img src="/assets/simulator/icons/icon_sword.webp" style="width:16px; height:16px; object-fit:contain; opacity:0.4;"></div>`;

    const artifactImgHtml = artifactIcon
        ? `<img src="${artifactIcon}" style="width:28px; height:28px; border-radius:5px; object-fit:cover; background:var(--shadow-subtle); border:none; flex-shrink:0;" alt="artifact" decoding="async">`
        : `<div style="width:28px; height:28px; border-radius:5px; background:var(--shadow-subtle); border:none; display:flex; align-items:center; justify-content:center; flex-shrink:0;"><img src="/assets/simulator/icons/icon_unknown.webp" style="width:16px; height:16px; object-fit:contain; opacity:0.4;"></div>`;

    tooltip.innerHTML = `
        <div style="display:flex; flex-direction:column;">
            <div style="display:flex; align-items:center; gap:10px;">
                ${avatarHtml}
                <div style="min-width:0; flex:1; display:flex; flex-direction:column; gap:3px;">
                    <div style="font-size:13.5px; font-weight:normal; color:var(--text-always-white); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                        ${displayName}
                    </div>
                    <div style="display:flex; flex-wrap:wrap; align-items:center; gap:4px;">
                        ${elemBadges}
                        ${roleBadge}
                        ${consBadge}
                    </div>
                </div>
            </div>

            <div style="height:1px; background:rgba(255,255,255,0.1); margin:9px 0;"></div>

            <div>
                <div style="font-size:10px; color:rgba(255,255,255,0.5); font-weight:normal; margin-bottom:7px;">
                    ${configTitle}
                </div>
                
                <div style="display:flex; align-items:center; gap:8px; margin-bottom:6px;">
                    ${weaponImgHtml}
                    <div style="min-width:0; flex:1;">
                        <div style="font-size:9.5px; color:rgba(255,255,255,0.4); line-height:1;">${weaponLabel}</div>
                        <div style="font-size:11.5px; font-weight:normal; color:${weaponName ? 'var(--text-always-white)' : 'rgba(255,255,255,0.45)'}; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; margin-top:2px;">
                            ${weaponName || unrestrictedLabel}
                        </div>
                    </div>
                </div>

                <div style="display:flex; align-items:center; gap:8px;">
                    ${artifactImgHtml}
                    <div style="min-width:0; flex:1;">
                        <div style="font-size:9.5px; color:rgba(255,255,255,0.4); line-height:1;">${artifactLabel}</div>
                        <div style="font-size:11.5px; font-weight:normal; color:${artifactName ? 'var(--text-always-white)' : 'rgba(255,255,255,0.45)'}; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; margin-top:2px;">
                            ${artifactName || unrestrictedLabel}
                        </div>
                    </div>
                </div>
            </div>

            ${buffsHtml}
        </div>
    `;

    tooltip.classList.remove('placement-top', 'placement-bottom');
    tooltip.style.visibility = 'hidden';
    tooltip.style.display = 'block';

    const rect = element.getBoundingClientRect();
    const tWidth = tooltip.offsetWidth || 310;
    const tHeight = tooltip.offsetHeight || 180;
    const gap = 9;
    const padding = 12;

    const spaceBelow = window.innerHeight - rect.bottom;
    const placeTop = spaceBelow < (tHeight + gap + 10) && rect.top > (tHeight + gap);

    const top = placeTop ? (rect.top - tHeight - gap) : (rect.bottom + gap);
    tooltip.classList.add(placeTop ? 'placement-top' : 'placement-bottom');

    const elemCenterX = rect.left + rect.width / 2;
    let left = elemCenterX - tWidth / 2;

    if (left < padding) {
        left = padding;
    } else if (left + tWidth > window.innerWidth - padding) {
        left = window.innerWidth - padding - tWidth;
    }

    const arrowX = Math.max(14, Math.min(tWidth - 14, elemCenterX - left));
    tooltip.style.setProperty('--arrow-left', arrowX + 'px');

    tooltip.style.left = left + 'px';
    tooltip.style.top = top + 'px';
    tooltip.style.visibility = 'visible';
    tooltip.style.opacity = '1';
    tooltip.style.transform = 'translateY(0) scale(1)';
};

window.hideTeammateTooltip = function () {
    const tooltip = document.getElementById('teammate-tooltip');
    if (tooltip) {
        tooltip.classList.remove('is-active');
        const isTop = tooltip.classList.contains('placement-top');
        tooltip.style.visibility = 'hidden';
        tooltip.style.opacity = '0';
        tooltip.style.transform = isTop ? 'translateY(-6px) scale(0.98)' : 'translateY(6px) scale(0.98)';
    }
};

window.showCombatStatTooltip = function (element, charIndex, statKey) {
    if (!element) return;

    let charIdx = charIndex;
    if (charIdx === null || charIdx === undefined || isNaN(charIdx)) {
        charIdx = element.dataset.charIndex !== undefined && element.dataset.charIndex !== ''
            ? parseInt(element.dataset.charIndex)
            : 0;
    }
    const dataList = (typeof globalPersoData !== 'undefined' && globalPersoData && globalPersoData.length > 0)
        ? globalPersoData
        : ((typeof window !== 'undefined' && window.globalPersoData) ? window.globalPersoData : []);
    const p = dataList[charIdx] || dataList[0];
    if (!p) return;

    const sKey = statKey || element.dataset.statKey;
    if (!sKey) return;

    const breakdown = getStatBuffBreakdown(p, sKey);
    if (!breakdown || !breakdown.buffs || breakdown.buffs.length === 0) {
        window.hideCombatStatTooltip();
        return;
    }

    const tooltip = getOrCreateTooltip('combat-stat-tooltip');
    if (!tooltip) return;

    const showcaseWrapper = element.closest('.showcase-wrapper');
    const charHex = (showcaseWrapper && showcaseWrapper.style.getPropertyValue('--char-hex'))
        || getComputedStyle(element).getPropertyValue('--char-hex')
        || 'var(--accent-gold)';
    tooltip.style.setProperty('--char-hex', charHex);

    const getDisplayCategory = (cat) => {
        if (!cat) return t('ui.char.buffsTitle');
        const translatedCat = t('buff.category.' + cat);
        return (translatedCat === 'buff.category.' + cat) ? cat : translatedCat;
    };

    const grouped = {};
    breakdown.buffs.forEach(b => {
        const cat = getDisplayCategory(b.category);
        if (!grouped[cat]) grouped[cat] = [];
        grouped[cat].push(b);
    });

    let buffsGroupsHtml = '';
    for (const [catName, buffsList] of Object.entries(grouped)) {
        let catBuffsRows = '';
        buffsList.forEach(b => {
            catBuffsRows += `
                <div class="stat-tooltip-buff-row" style="display: flex; justify-content: space-between; align-items: center; gap: 8px; font-size: 11px; margin-bottom: 2px;">
                    <div style="display: flex; align-items: center; gap: 5px; min-width: 0; flex: 1;">
                        <span style="color: rgba(255, 255, 255, 0.4); flex-shrink: 0; font-size: 12px; line-height: 1;">-</span>
                        <span style="color: var(--text-always-white); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${b.name}">${b.name}</span>
                    </div>
                    <span style="color: var(--accent-gold); font-weight: normal; flex-shrink: 0; white-space: nowrap; margin-left: 6px;">${b.displayValue}</span>
                </div>
            `;
        });

        buffsGroupsHtml += `
            <div class="stat-tooltip-category-group" style="margin-bottom: 6px;">
                <div style="font-size: 11px; font-weight: normal; color: rgba(255, 255, 255, 0.85); margin-bottom: 3px; display: flex; align-items: center; gap: 5px;">
                    <span style="display: inline-block; width: 4px; height: 4px; border-radius: 50%; background: currentColor; flex-shrink: 0;"></span>
                    <span style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${catName}</span>
                </div>
                <div style="display: flex; flex-direction: column; padding-left: 6px;">
                    ${catBuffsRows}
                </div>
            </div>
        `;
    }

    const tooltipHtml = `
        <div class="stat-tooltip-content" style="display: flex; flex-direction: column; gap: 6px;">
            <div style="display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid rgba(255, 255, 255, 0.15); padding-bottom: 5px;">
                <div style="display: flex; align-items: center; gap: 6px; font-weight: normal; color: var(--text-always-white); font-size: 12px;">
                    ${breakdown.statIcon}
                    <span>${breakdown.statLabel}</span>
                </div>
                <span style="font-size: 10px; color: rgba(255, 255, 255, 0.5); text-transform: uppercase; letter-spacing: 0.5px;">${t('ui.char.combatStats')}</span>
            </div>

            <div style="display: flex; justify-content: space-between; align-items: center; font-size: 11px; color: rgba(255, 255, 255, 0.7); margin-top: 2px;">
                <span>${t('ui.statTooltip.unbuffed')}</span>
                <span style="font-family: 'ShinShin', sans-serif; color: var(--text-always-white); font-weight: normal;">${breakdown.initialDisplay}</span>
            </div>

            <div style="margin-top: 4px; margin-bottom: 2px;">
                <div style="font-size: 10px; color: rgba(255, 255, 255, 0.5); margin-bottom: 6px; text-transform: uppercase; letter-spacing: 0.5px;">
                    ${t('ui.statTooltip.activeBuffs')} (${breakdown.buffs.length})
                </div>
                <div style="display: flex; flex-direction: column;">
                    ${buffsGroupsHtml}
                </div>
            </div>

            <div style="display: flex; justify-content: space-between; align-items: center; font-size: 12px; border-top: 1px solid rgba(255, 255, 255, 0.15); padding-top: 6px; margin-top: 2px;">
                <span style="font-weight: normal; color: var(--text-always-white);">${t('ui.statTooltip.buffedTotal')}</span>
                <div style="text-align: right;">
                    <span style="color: var(--text-always-white); font-weight: normal; font-size: 13px;">${breakdown.finalDisplay}</span>
                    <span style="color: rgba(255, 255, 255, 0.55); font-size: 11px; margin-left: 3px;">(${breakdown.totalGainDisplay})</span>
                </div>
            </div>
        </div>
    `;

    tooltip.innerHTML = tooltipHtml;

    tooltip.style.visibility = 'hidden';
    tooltip.style.display = 'block';
    tooltip.style.opacity = '0';
    tooltip.style.transform = 'translateY(10px) scale(0.98)';

    const rect = element.getBoundingClientRect();
    const actualRect = tooltip.getBoundingClientRect();
    const width = actualRect.width || 280;
    const height = actualRect.height || 140;

    let top = rect.top - height - 8;
    if (top < 10) {
        top = rect.bottom + 8;
    }

    let left = rect.left + (rect.width / 2) - (width / 2);
    if (left < 10) left = 10;
    if (left + width > window.innerWidth - 10) {
        left = window.innerWidth - width - 10;
    }

    tooltip.style.left = `${left}px`;
    tooltip.style.top = `${top}px`;
    tooltip.style.visibility = 'visible';
    tooltip.style.opacity = '1';
    tooltip.style.transform = 'translateY(0) scale(1)';

    // Cross-highlight in BuffsPanel
    document.querySelectorAll('.buff-row.highlighted-by-stat').forEach(el => el.classList.remove('highlighted-by-stat'));
    breakdown.buffs.forEach(b => {
        const buffEl = document.querySelector(`.equipment-area .buff-row[data-buff-index="${b.buffIndex}"]`);
        if (buffEl) {
            buffEl.classList.add('highlighted-by-stat');
        }
    });
};

window.hideCombatStatTooltip = function () {
    const tooltip = document.getElementById('combat-stat-tooltip');
    if (tooltip) {
        tooltip.style.visibility = 'hidden';
        tooltip.style.opacity = '0';
        tooltip.style.transform = 'translateY(10px) scale(0.98)';
    }
    document.querySelectorAll('.buff-row.highlighted-by-stat').forEach(el => el.classList.remove('highlighted-by-stat'));
};

window.showArtifactStatTooltip = function (element, charIndex, artIndex, subIndex) {
    if (!element) return;

    let charIdx = charIndex;
    if (charIdx === null || charIdx === undefined || isNaN(charIdx)) {
        charIdx = element.dataset.charIndex !== undefined && element.dataset.charIndex !== ''
            ? parseInt(element.dataset.charIndex)
            : 0;
    }
    const dataList = (typeof globalPersoData !== 'undefined' && globalPersoData && globalPersoData.length > 0)
        ? globalPersoData
        : ((typeof window !== 'undefined' && window.globalPersoData) ? window.globalPersoData : []);
    const p = dataList[charIdx] || dataList[0];
    if (!p || !p.artefacts) return;

    let aIdx = artIndex !== undefined ? parseInt(artIndex) : parseInt(element.dataset.artIndex || 0);
    let sIdx = subIndex !== undefined ? parseInt(subIndex) : parseInt(element.dataset.subIndex || 0);

    const art = p.artefacts[aIdx];
    if (!art || !art.subStats || !art.subStats[sIdx]) return;

    const sub = art.subStats[sIdx];
    const tooltip = getOrCreateTooltip('artifact-stat-tooltip');
    if (!tooltip) return;

    const showcaseWrapper = element.closest('.showcase-wrapper');
    const charHex = (showcaseWrapper && showcaseWrapper.style.getPropertyValue('--char-hex'))
        || getComputedStyle(element).getPropertyValue('--char-hex')
        || 'var(--accent-gold)';
    tooltip.style.setProperty('--char-hex', charHex);

    const stars = art.stars || 5;
    const pieceName = t('artifact.' + art.type);
    const statIcon = createIcon(sub.key);

    if (stars < 4) {
        tooltip.innerHTML = `
            <div class="stat-tooltip-content" style="display: flex; flex-direction: column; gap: 6px;">
                <div style="display: flex; align-items: center; justify-content: space-between; gap: 18px; border-bottom: 1px solid rgba(255, 255, 255, 0.15); padding-bottom: 5px;">
                    <div style="display: flex; align-items: center; gap: 6px; font-weight: normal; color: var(--text-always-white); font-size: 12px; white-space: nowrap;">
                        ${statIcon}
                        <span>${sub.label}</span>
                    </div>
                    <span style="font-size: 10px; color: rgba(255, 255, 255, 0.5); text-transform: uppercase; letter-spacing: 0.5px; white-space: nowrap;">${pieceName}</span>
                </div>
                <div style="font-size: 11px; color: rgba(255, 255, 255, 0.6); margin-top: 4px;">
                    ${t('analysis.s5.unavailable', stars)}
                </div>
            </div>
        `;
    } else {
        const details = (typeof window !== 'undefined' && window.getRollDetails)
            ? window.getRollDetails(sub.key, sub.value, stars)
            : (typeof getRollDetails === 'function' ? getRollDetails(sub.key, sub.value, stars) : { k: 1, rolls: [sub.value] });

        const baseRollsRef = (stars === 4
            ? ((typeof window !== 'undefined' && window.BASE_ROLLS_4) ? window.BASE_ROLLS_4 : BASE_ROLLS_4)
            : ((typeof window !== 'undefined' && window.BASE_ROLLS) ? window.BASE_ROLLS : BASE_ROLLS));
        const baseRolls = baseRollsRef?.[sub.key] || [];
        const colors = ['var(--roll-weak)', 'var(--roll-mid)', 'var(--roll-strong)', 'var(--roll-perfect)'];
        const tierNames = [
            t('analysis.s5.rollWeak'),
            t('analysis.s5.rollMed'),
            t('analysis.s5.rollStrong'),
            t('analysis.s5.rollPerfect')
        ];

        const rollsArray = (details && details.rolls && details.rolls.length > 0) ? details.rolls : [sub.value];
        const rollsCount = rollsArray.length;

        const rollsEquationHtml = rollsArray.map((rollValue, index) => {
            let tierIndex = baseRolls.indexOf(rollValue);
            if (tierIndex === -1 && baseRolls.length > 0) {
                let minDiff = Infinity;
                baseRolls.forEach((br, i) => {
                    const diff = Math.abs(br - rollValue);
                    if (diff < minDiff) {
                        minDiff = diff;
                        tierIndex = i;
                    }
                });
            }
            const color = (tierIndex >= 0 && tierIndex < colors.length) ? colors[tierIndex] : 'var(--text-always-white)';
            const displayVal = (sub.key === "atk" || sub.key === "def" || sub.key === "hp")
                ? Math.round(rollValue)
                : (typeof rollValue === 'number' ? rollValue.toFixed(1) : rollValue);
            const plusSign = (index < rollsArray.length - 1) ? ' <span style="color: rgba(255, 255, 255, 0.4); margin: 0 2px;">+</span> ' : '';
            return `<span style="color:${color}; font-weight: normal;">${displayVal}</span>${plusSign}`;
        }).join('');

        let rollsBreakdownListHtml = '';
        rollsArray.forEach((rollValue, idx) => {
            let tierIndex = baseRolls.indexOf(rollValue);
            if (tierIndex === -1 && baseRolls.length > 0) {
                let minDiff = Infinity;
                baseRolls.forEach((br, i) => {
                    const diff = Math.abs(br - rollValue);
                    if (diff < minDiff) {
                        minDiff = diff;
                        tierIndex = i;
                    }
                });
            }
            const color = (tierIndex >= 0 && tierIndex < colors.length) ? colors[tierIndex] : 'var(--text-always-white)';
            const tierLabel = (tierIndex >= 0 && tierIndex < tierNames.length) ? tierNames[tierIndex] : '';
            const displayVal = (sub.key === "atk" || sub.key === "def" || sub.key === "hp")
                ? Math.round(rollValue)
                : (typeof rollValue === 'number' ? rollValue.toFixed(1) : rollValue);

            const isPercentage = (sub.key !== "atk" && sub.key !== "def" && sub.key !== "hp" && sub.key !== "eleMas");
            const formattedRollVal = isPercentage ? `+${displayVal}%` : `+${displayVal}`;

            rollsBreakdownListHtml += `
                <div style="display: flex; justify-content: space-between; align-items: center; font-size: 11px; padding: 2px 0;">
                    <div style="display: flex; align-items: center; gap: 5px;">
                        <span style="display: inline-block; width: 6px; height: 6px; border-radius: 50%; background: ${color};"></span>
                        <span style="color: rgba(255, 255, 255, 0.85);">Roll ${idx + 1}</span>
                        ${tierLabel ? `<span style="font-size: 10px; color: ${color}; opacity: 0.9; margin-left: 2px;">(${tierLabel})</span>` : ''}
                    </div>
                    <span style="font-family: monospace; font-weight: normal; color: ${color};">${formattedRollVal}</span>
                </div>
            `;
        });

        tooltip.innerHTML = `
            <div class="stat-tooltip-content" style="display: flex; flex-direction: column; gap: 6px;">
                <div style="display: flex; align-items: center; justify-content: space-between; gap: 18px; border-bottom: 1px solid rgba(255, 255, 255, 0.15); padding-bottom: 5px;">
                    <div style="display: flex; align-items: center; gap: 6px; font-weight: normal; color: var(--text-always-white); font-size: 12px; white-space: nowrap;">
                        ${statIcon}
                        <span>${sub.label}</span>
                    </div>
                    <span style="font-size: 10px; color: rgba(255, 255, 255, 0.5); text-transform: uppercase; letter-spacing: 0.5px; white-space: nowrap;">${pieceName} (+${art.level || 0})</span>
                </div>

                <div style="display: flex; justify-content: space-between; align-items: center; font-size: 12px; margin-top: 2px;">
                    <span style="color: rgba(255, 255, 255, 0.7); font-size: 11px;">${t('analysis.s5.title')}</span>
                    <div style="display: flex; align-items: center; gap: 6px;">
                        <span style="color: var(--text-always-white); font-weight: normal; font-size: 13px;">${formatValueDisplay(sub.key, sub.value)}</span>
                        <span style="font-size: 10px; background: rgba(255, 255, 255, 0.1); color: var(--text-always-white); padding: 1px 6px; border-radius: 4px; font-weight: normal;">${t('ui.statTooltip.rollCount', rollsCount)}</span>
                    </div>
                </div>

                <div style="background: var(--shadow-subtle); border-radius: 6px; padding: 6px 8px; margin-top: 2px;">
                    <div style="font-size: 10px; color: rgba(255, 255, 255, 0.5); margin-bottom: 4px; text-transform: uppercase; letter-spacing: 0.5px;">
                        ${t('ui.statTooltip.rollBreakdown')}
                    </div>
                    <div style="font-family: monospace; font-size: 12px; line-height: 1.3;">
                        ${rollsEquationHtml}
                    </div>
                </div>

                <div style="display: flex; flex-direction: column; margin-top: 2px; border-top: 1px solid rgba(255, 255, 255, 0.1); padding-top: 4px;">
                    ${rollsBreakdownListHtml}
                </div>
            </div>
        `;
    }

    tooltip.style.visibility = 'hidden';
    tooltip.style.display = 'block';
    tooltip.style.opacity = '0';
    tooltip.style.transform = 'translateY(10px) scale(0.98)';

    const rect = element.getBoundingClientRect();
    const actualRect = tooltip.getBoundingClientRect();
    const width = actualRect.width || 260;
    const height = actualRect.height || 140;

    let top = rect.top - height - 8;
    if (top < 10) {
        top = rect.bottom + 8;
    }

    let left = rect.left + (rect.width / 2) - (width / 2);
    if (left < 10) left = 10;
    if (left + width > window.innerWidth - 10) {
        left = window.innerWidth - width - 10;
    }

    tooltip.style.left = `${left}px`;
    tooltip.style.top = `${top}px`;
    tooltip.style.visibility = 'visible';
    tooltip.style.opacity = '1';
    tooltip.style.transform = 'translateY(0) scale(1)';
};

window.hideArtifactStatTooltip = function () {
    const tooltip = document.getElementById('artifact-stat-tooltip');
    if (tooltip) {
        tooltip.style.visibility = 'hidden';
        tooltip.style.opacity = '0';
        tooltip.style.transform = 'translateY(10px) scale(0.98)';
    }
};

window.hideArtifactScoreTooltip = function () {
    const tooltip = document.getElementById('artifact-score-tooltip');
    if (tooltip) {
        tooltip.style.visibility = 'hidden';
        tooltip.style.opacity = '0';
        tooltip.style.transform = 'translateY(10px) scale(0.98)';
    }
};

window.showArtifactScoreTooltip = function (element, charIndex, artIndex) {
    if (!element) return;

    let charIdx = charIndex !== undefined ? parseInt(charIndex) : 0;
    const dataList = (typeof globalPersoData !== 'undefined' && globalPersoData && globalPersoData.length > 0)
        ? globalPersoData
        : ((typeof window !== 'undefined' && window.globalPersoData) ? window.globalPersoData : []);
    const p = dataList[charIdx] || dataList[0];
    if (!p || !p.artefacts) return;

    let aIdx = artIndex !== undefined ? parseInt(artIndex) : 0;
    const art = p.artefacts[aIdx];
    if (!art) return;

    const tooltip = getOrCreateTooltip('artifact-score-tooltip');
    if (!tooltip) return;

    const showcaseWrapper = element.closest('.showcase-wrapper');
    const charHex = (showcaseWrapper && showcaseWrapper.style.getPropertyValue('--char-hex'))
        || getComputedStyle(element).getPropertyValue('--char-hex')
        || 'var(--accent-gold)';
    tooltip.style.setProperty('--char-hex', charHex);

    const pieceName = t('artifact.' + art.type);
    const rawScore = art.rawScore !== undefined ? art.rawScore : art.score;

    tooltip.innerHTML = `
        <div class="stat-tooltip-content" style="display: flex; flex-direction: column; gap: 6px;">
            <div style="display: flex; align-items: center; justify-content: space-between; gap: 18px; border-bottom: 1px solid rgba(255, 255, 255, 0.15); padding-bottom: 5px;">
                <div style="display: flex; align-items: center; gap: 6px; color: var(--text-always-white); font-size: 12px; white-space: nowrap;">
                    <img src="/assets/simulator/icons/icon_score_white.webp" style="width: 17px; height: 17px;" alt="Score">
                    <span>${t('ui.char.score')} ${t('ui.art.rawScore.title')}</span>
                </div>
                <span style="font-size: 10px; color: rgba(255, 255, 255, 0.5); text-transform: uppercase; letter-spacing: 0.5px; white-space: nowrap;">${pieceName}</span>
            </div>
            
            <div style="font-size: 11px; color: rgba(255, 255, 255, 0.7); margin-top: 2px; line-height: 1.4;">
                ${t('ui.art.rawScore.desc')}
            </div>
            
            <div style="background: var(--shadow-subtle); border-radius: 6px; padding: 6px 8px; margin-top: 4px; display: flex; flex-direction: column; gap: 6px;">
                <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid rgba(255, 255, 255, 0.08); padding-bottom: 6px;">
                    <span style="font-size: 11px; color: rgba(255, 255, 255, 0.8);">${t('ui.art.rawScore.total')}</span>
                    <span style="font-family: monospace; font-size: 12px; color: var(--text-always-white);">${rawScore}</span>
                </div>
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <span style="font-size: 11px; color: rgba(255, 255, 255, 0.8);">${t('ui.art.rawScore.displayed')}</span>
                    <span style="font-family: monospace; font-size: 12px; color: var(--text-always-white);">${art.score}/100</span>
                </div>
            </div>
        </div>
    `;

    tooltip.style.visibility = 'hidden';
    tooltip.style.display = 'block';
    tooltip.style.opacity = '0';
    tooltip.style.transform = 'translateY(10px) scale(0.98)';

    const rect = element.getBoundingClientRect();
    const actualRect = tooltip.getBoundingClientRect();
    const width = actualRect.width || 260;
    const height = actualRect.height || 100;

    let top = rect.top - height - 8;
    if (top < 10) {
        top = rect.bottom + 8;
    }

    let left = rect.left + (rect.width / 2) - (width / 2);
    if (left < 10) left = 10;
    if (left + width > window.innerWidth - 10) {
        left = window.innerWidth - width - 10;
    }

    tooltip.style.left = `${left}px`;
    tooltip.style.top = `${top}px`;
    tooltip.style.visibility = 'visible';
    tooltip.style.opacity = '1';
    tooltip.style.transform = 'translateY(0) scale(1)';
};

function isArtifactStatMatching(artStatKey, targetBaseStatKey, dmgBonusKey) {
    if (!artStatKey || !targetBaseStatKey) return false;
    if (targetBaseStatKey === 'hp') return artStatKey === 'hp' || artStatKey === 'hp_';
    if (targetBaseStatKey === 'atk') return artStatKey === 'atk' || artStatKey === 'atk_';
    if (targetBaseStatKey === 'def') return artStatKey === 'def' || artStatKey === 'def_';
    if (targetBaseStatKey === 'eleMas') return artStatKey === 'eleMas';
    if (targetBaseStatKey === 'critRate_') return artStatKey === 'critRate_';
    if (targetBaseStatKey === 'critDMG_') return artStatKey === 'critDMG_';
    if (targetBaseStatKey === 'enerRech_') return artStatKey === 'enerRech_';
    if (targetBaseStatKey === 'heal_') return artStatKey === 'heal_';
    if (targetBaseStatKey === 'dmgBonus') {
        if (dmgBonusKey && artStatKey === dmgBonusKey) return true;
        return artStatKey.includes('dmg_');
    }
    return artStatKey === targetBaseStatKey;
}

function getBaseStatBreakdown(persoObj, statKey) {
    if (!persoObj || !persoObj.combatStats) return null;
    const s = persoObj.combatStats;
    const fp = persoObj.fightPropMap || {};
    const weapon = persoObj.weapon;
    const artefacts = persoObj.artefacts || [];
    const charName = persoObj.nom || t('ui.char.character');
    const weaponName = weapon ? weapon.name : t('ui.char.weapon');

    const formatPct = (val) => (typeof val === 'number' ? val.toFixed(1) + '%' : val);
    const formatInt = (val) => (typeof val === 'number' ? Math.round(val).toLocaleString() : val);

    const getArtifactLabel = (mainVal, subsVal, isPct = true) => {
        const fmt = isPct ? ((v) => v.toFixed(1) + '%') : ((v) => Math.round(v).toLocaleString());
        if (mainVal > 0 && subsVal > 0) {
            return `${t('ui.char.artifacts')} (${fmt(mainVal)} + ${fmt(subsVal)})`;
        }
        if (mainVal > 0) {
            return `${t('ui.char.artifacts')} (${fmt(mainVal)})`;
        }
        return `${t('ui.char.artifacts')} (${fmt(subsVal)})`;
    };

    if (statKey === 'hp') {
        const totalHp = Math.round(fp[2000] !== undefined ? fp[2000] : s.hp);
        const baseHp = Math.round(persoObj.baseStats?.hp || fp[1] || 0);

        let artHpPctMain = 0;
        let artHpPctSubs = 0;
        let flowerFlat = 0;
        let subsFlatHp = 0;

        artefacts.forEach(art => {
            if (art.mainStat) {
                if (art.mainStat.key === 'hp_') {
                    artHpPctMain += art.mainStat.value;
                } else if (art.mainStat.key === 'hp') {
                    if (art.type === 'EQUIP_BRACER') flowerFlat += art.mainStat.value;
                }
            }
            (art.subStats || []).forEach(sub => {
                if (sub.key === 'hp_') {
                    artHpPctSubs += sub.value;
                } else if (sub.key === 'hp') {
                    subsFlatHp += sub.value;
                }
            });
        });

        const artHpPct = artHpPctMain + artHpPctSubs;
        const artHpFlat = flowerFlat + subsFlatHp;

        let weaponHpPct = 0;
        if (weapon && weapon.subStat && weapon.subStat.key === 'hp_') {
            weaponHpPct = weapon.subStat.value;
        }

        const totalFlatHp = fp[2] !== undefined ? Math.round(fp[2]) : artHpFlat;
        const subsFlat = Math.max(0, totalFlatHp - Math.round(flowerFlat));

        const rawTotalHpPct = (fp[3] !== undefined)
            ? (fp[3] * 100)
            : (baseHp > 0 ? (((totalHp - totalFlatHp) / baseHp - 1) * 100) : 0);
        const totalHpPct = Math.max(0, rawTotalHpPct);
        const residualHpPct = Math.max(0, totalHpPct - artHpPct - weaponHpPct);

        return {
            statKey: 'hp',
            statLabel: t('stat.hp'),
            statIcon: createIcon('hp'),
            totalDisplay: formatInt(totalHp),
            type: 'composite',
            sections: [
                {
                    title: t('ui.statTooltip.baseStat', t('stat.hp')),
                    total: formatInt(baseHp),
                    items: [
                        { label: `${t('ui.char.character')} (${charName})`, value: formatInt(baseHp) }
                    ]
                },
                totalHpPct >= 0.1 || artHpPct > 0 || weaponHpPct > 0 ? {
                    title: t('ui.statTooltip.bonusPct', t('stat.hp_')),
                    total: `+${totalHpPct.toFixed(1)}%`,
                    items: [
                        artHpPct > 0 ? {
                            label: getArtifactLabel(artHpPctMain, artHpPctSubs, true),
                            value: `+${formatPct(artHpPct)}`
                        } : null,
                        weaponHpPct > 0 ? {
                            label: `${t('ui.char.weapon')} (${weaponName})`,
                            value: `+${formatPct(weaponHpPct)}`
                        } : null,
                        residualHpPct >= 0.1 ? {
                            label: `${t('ui.buff.set2p')} / ${t('ui.char.ascension')}`,
                            value: `+${formatPct(residualHpPct)}`
                        } : null
                    ].filter(Boolean)
                } : null,
                totalFlatHp > 0 ? {
                    title: t('ui.statTooltip.bonusFlat', t('stat.hp')),
                    total: `+${formatInt(totalFlatHp)}`,
                    items: [
                        flowerFlat > 0 ? { label: t('artifact.EQUIP_BRACER'), value: `+${formatInt(flowerFlat)}` } : null,
                        subsFlat > 0 ? { label: t('ui.statTooltip.artifactSubstats'), value: `+${formatInt(subsFlat)}` } : null
                    ].filter(Boolean)
                } : null
            ].filter(Boolean)
        };
    }

    if (statKey === 'atk') {
        const totalAtk = Math.round(fp[2001] !== undefined ? fp[2001] : s.atk);
        const totalBaseAtk = Math.round(persoObj.baseStats?.atk || fp[4] || 0);
        const weaponBaseAtk = Math.round(weapon?.baseAtk?.value || 0);
        const charBaseAtk = Math.max(0, totalBaseAtk - weaponBaseAtk);

        let artAtkPctMain = 0;
        let artAtkPctSubs = 0;
        let featherFlat = 0;
        let subsFlatAtk = 0;

        artefacts.forEach(art => {
            if (art.mainStat) {
                if (art.mainStat.key === 'atk_') {
                    artAtkPctMain += art.mainStat.value;
                } else if (art.mainStat.key === 'atk') {
                    if (art.type === 'EQUIP_NECKLACE') featherFlat += art.mainStat.value;
                }
            }
            (art.subStats || []).forEach(sub => {
                if (sub.key === 'atk_') {
                    artAtkPctSubs += sub.value;
                } else if (sub.key === 'atk') {
                    subsFlatAtk += sub.value;
                }
            });
        });

        const artAtkPct = artAtkPctMain + artAtkPctSubs;
        const artAtkFlat = featherFlat + subsFlatAtk;

        let weaponAtkPct = 0;
        if (weapon && weapon.subStat && weapon.subStat.key === 'atk_') {
            weaponAtkPct = weapon.subStat.value;
        }

        const totalFlatAtk = fp[5] !== undefined ? Math.round(fp[5]) : artAtkFlat;
        const subsFlat = Math.max(0, totalFlatAtk - Math.round(featherFlat));

        const rawTotalAtkPct = (fp[6] !== undefined)
            ? (fp[6] * 100)
            : (totalBaseAtk > 0 ? (((totalAtk - totalFlatAtk) / totalBaseAtk - 1) * 100) : 0);
        const totalAtkPct = Math.max(0, rawTotalAtkPct);
        const residualAtkPct = Math.max(0, totalAtkPct - artAtkPct - weaponAtkPct);

        return {
            statKey: 'atk',
            statLabel: t('stat.atk'),
            statIcon: createIcon('atk'),
            totalDisplay: formatInt(totalAtk),
            type: 'composite',
            sections: [
                {
                    title: t('ui.statTooltip.baseStat', t('stat.atk')),
                    total: formatInt(totalBaseAtk),
                    items: [
                        { label: `${t('ui.char.character')} (${charName})`, value: formatInt(charBaseAtk) },
                        weaponBaseAtk > 0 ? { label: `${t('ui.char.weapon')} (${weaponName})`, value: formatInt(weaponBaseAtk) } : null
                    ].filter(Boolean)
                },
                totalAtkPct >= 0.1 || artAtkPct > 0 || weaponAtkPct > 0 ? {
                    title: t('ui.statTooltip.bonusPct', t('stat.atk_')),
                    total: `+${totalAtkPct.toFixed(1)}%`,
                    items: [
                        artAtkPct > 0 ? {
                            label: getArtifactLabel(artAtkPctMain, artAtkPctSubs, true),
                            value: `+${formatPct(artAtkPct)}`
                        } : null,
                        weaponAtkPct > 0 ? {
                            label: `${t('ui.char.weapon')} (${weaponName})`,
                            value: `+${formatPct(weaponAtkPct)}`
                        } : null,
                        residualAtkPct >= 0.1 ? {
                            label: `${t('ui.buff.set2p')} / ${t('ui.char.ascension')}`,
                            value: `+${formatPct(residualAtkPct)}`
                        } : null
                    ].filter(Boolean)
                } : null,
                totalFlatAtk > 0 ? {
                    title: t('ui.statTooltip.bonusFlat', t('stat.atk')),
                    total: `+${formatInt(totalFlatAtk)}`,
                    items: [
                        featherFlat > 0 ? { label: t('artifact.EQUIP_NECKLACE'), value: `+${formatInt(featherFlat)}` } : null,
                        subsFlat > 0 ? { label: t('ui.statTooltip.artifactSubstats'), value: `+${formatInt(subsFlat)}` } : null
                    ].filter(Boolean)
                } : null
            ].filter(Boolean)
        };
    }

    if (statKey === 'def') {
        const totalDef = Math.round(fp[2002] !== undefined ? fp[2002] : s.def);
        const baseDef = Math.round(persoObj.baseStats?.def || fp[7] || 0);

        let artDefPctMain = 0;
        let artDefPctSubs = 0;
        let subsFlatDef = 0;

        artefacts.forEach(art => {
            if (art.mainStat) {
                if (art.mainStat.key === 'def_') {
                    artDefPctMain += art.mainStat.value;
                }
            }
            (art.subStats || []).forEach(sub => {
                if (sub.key === 'def_') {
                    artDefPctSubs += sub.value;
                } else if (sub.key === 'def') {
                    subsFlatDef += sub.value;
                }
            });
        });

        const artDefPct = artDefPctMain + artDefPctSubs;
        const artDefFlat = subsFlatDef;

        let weaponDefPct = 0;
        if (weapon && weapon.subStat && weapon.subStat.key === 'def_') {
            weaponDefPct = weapon.subStat.value;
        }

        const totalFlatDef = fp[8] !== undefined ? Math.round(fp[8]) : artDefFlat;
        const rawTotalDefPct = (fp[9] !== undefined)
            ? (fp[9] * 100)
            : (baseDef > 0 ? (((totalDef - totalFlatDef) / baseDef - 1) * 100) : 0);
        const totalDefPct = Math.max(0, rawTotalDefPct);
        const residualDefPct = Math.max(0, totalDefPct - artDefPct - weaponDefPct);

        return {
            statKey: 'def',
            statLabel: t('stat.def'),
            statIcon: createIcon('def'),
            totalDisplay: formatInt(totalDef),
            type: 'composite',
            sections: [
                {
                    title: t('ui.statTooltip.baseStat', t('stat.def')),
                    total: formatInt(baseDef),
                    items: [
                        { label: `${t('ui.char.character')} (${charName})`, value: formatInt(baseDef) }
                    ]
                },
                totalDefPct >= 0.1 || artDefPct > 0 || weaponDefPct > 0 ? {
                    title: t('ui.statTooltip.bonusPct', t('stat.def_')),
                    total: `+${totalDefPct.toFixed(1)}%`,
                    items: [
                        artDefPct > 0 ? {
                            label: getArtifactLabel(artDefPctMain, artDefPctSubs, true),
                            value: `+${formatPct(artDefPct)}`
                        } : null,
                        weaponDefPct > 0 ? {
                            label: `${t('ui.char.weapon')} (${weaponName})`,
                            value: `+${formatPct(weaponDefPct)}`
                        } : null,
                        residualDefPct >= 0.1 ? {
                            label: `${t('ui.buff.set2p')} / ${t('ui.char.ascension')}`,
                            value: `+${formatPct(residualDefPct)}`
                        } : null
                    ].filter(Boolean)
                } : null,
                totalFlatDef > 0 ? {
                    title: t('ui.statTooltip.bonusFlat', t('stat.def')),
                    total: `+${formatInt(totalFlatDef)}`,
                    items: [
                        { label: t('ui.statTooltip.artifactSubstats'), value: `+${formatInt(totalFlatDef)}` }
                    ]
                } : null
            ].filter(Boolean)
        };
    }

    if (statKey === 'critRate_') {
        const totalVal = fp[20] !== undefined ? (fp[20] * 100) : s.cr;
        const baseNat = 5.0;

        let weaponVal = (weapon && weapon.subStat && weapon.subStat.key === 'critRate_') ? weapon.subStat.value : 0;
        let artMainVal = 0;
        let artSubsVal = 0;

        artefacts.forEach(art => {
            if (art.mainStat && art.mainStat.key === 'critRate_') artMainVal += art.mainStat.value;
            (art.subStats || []).forEach(sub => {
                if (sub.key === 'critRate_') artSubsVal += sub.value;
            });
        });
        const artVal = artMainVal + artSubsVal;
        const residualVal = Math.max(0, totalVal - baseNat - weaponVal - artVal);

        return {
            statKey: 'critRate_',
            statLabel: t('stat.critRate_'),
            statIcon: createIcon('critRate_'),
            totalDisplay: formatPct(totalVal),
            type: 'simple',
            items: [
                { label: `${t('ui.char.base')} (${t('ui.char.character')})`, value: formatPct(baseNat) },
                weaponVal > 0 ? { label: `${t('ui.char.weapon')} (${weaponName})`, value: `+${formatPct(weaponVal)}` } : null,
                artVal > 0 ? { label: getArtifactLabel(artMainVal, artSubsVal, true), value: `+${formatPct(artVal)}` } : null,
                residualVal >= 0.1 ? { label: `${t('ui.char.ascension')} / ${t('ui.buff.set2p')}`, value: `+${formatPct(residualVal)}` } : null
            ].filter(Boolean)
        };
    }

    if (statKey === 'critDMG_') {
        const totalVal = fp[22] !== undefined ? (fp[22] * 100) : s.cd;
        const baseNat = 50.0;

        let weaponVal = (weapon && weapon.subStat && weapon.subStat.key === 'critDMG_') ? weapon.subStat.value : 0;
        let artMainVal = 0;
        let artSubsVal = 0;

        artefacts.forEach(art => {
            if (art.mainStat && art.mainStat.key === 'critDMG_') artMainVal += art.mainStat.value;
            (art.subStats || []).forEach(sub => {
                if (sub.key === 'critDMG_') artSubsVal += sub.value;
            });
        });
        const artVal = artMainVal + artSubsVal;
        const residualVal = Math.max(0, totalVal - baseNat - weaponVal - artVal);

        return {
            statKey: 'critDMG_',
            statLabel: t('stat.critDMG_'),
            statIcon: createIcon('critDMG_'),
            totalDisplay: formatPct(totalVal),
            type: 'simple',
            items: [
                { label: `${t('ui.char.base')} (${t('ui.char.character')})`, value: formatPct(baseNat) },
                weaponVal > 0 ? { label: `${t('ui.char.weapon')} (${weaponName})`, value: `+${formatPct(weaponVal)}` } : null,
                artVal > 0 ? { label: getArtifactLabel(artMainVal, artSubsVal, true), value: `+${formatPct(artVal)}` } : null,
                residualVal >= 0.1 ? { label: `${t('ui.char.ascension')} / ${t('ui.buff.set2p')}`, value: `+${formatPct(residualVal)}` } : null
            ].filter(Boolean)
        };
    }

    if (statKey === 'enerRech_') {
        const totalVal = fp[23] !== undefined ? (fp[23] * 100) : s.er;
        const baseNat = 100.0;

        let weaponVal = (weapon && weapon.subStat && weapon.subStat.key === 'enerRech_') ? weapon.subStat.value : 0;
        let artMainVal = 0;
        let artSubsVal = 0;

        artefacts.forEach(art => {
            if (art.mainStat && art.mainStat.key === 'enerRech_') artMainVal += art.mainStat.value;
            (art.subStats || []).forEach(sub => {
                if (sub.key === 'enerRech_') artSubsVal += sub.value;
            });
        });
        const artVal = artMainVal + artSubsVal;
        const residualVal = Math.max(0, totalVal - baseNat - weaponVal - artVal);

        return {
            statKey: 'enerRech_',
            statLabel: t('stat.enerRech_'),
            statIcon: createIcon('enerRech_'),
            totalDisplay: formatPct(totalVal),
            type: 'simple',
            items: [
                { label: `${t('ui.char.base')} (${t('ui.char.character')})`, value: formatPct(baseNat) },
                weaponVal > 0 ? { label: `${t('ui.char.weapon')} (${weaponName})`, value: `+${formatPct(weaponVal)}` } : null,
                artVal > 0 ? { label: getArtifactLabel(artMainVal, artSubsVal, true), value: `+${formatPct(artVal)}` } : null,
                residualVal >= 0.1 ? { label: `${t('ui.buff.set2p')} / ${t('ui.char.ascension')}`, value: `+${formatPct(residualVal)}` } : null
            ].filter(Boolean)
        };
    }

    if (statKey === 'eleMas') {
        const totalVal = Math.round(fp[28] !== undefined ? fp[28] : (s.em || s.eleMas || 0));

        let weaponVal = (weapon && weapon.subStat && weapon.subStat.key === 'eleMas') ? Math.round(weapon.subStat.value) : 0;
        let artMainVal = 0;
        let artSubsVal = 0;

        artefacts.forEach(art => {
            if (art.mainStat && art.mainStat.key === 'eleMas') artMainVal += Math.round(art.mainStat.value);
            (art.subStats || []).forEach(sub => {
                if (sub.key === 'eleMas') artSubsVal += Math.round(sub.value);
            });
        });
        const artVal = artMainVal + artSubsVal;
        const residualVal = Math.max(0, totalVal - weaponVal - artVal);

        return {
            statKey: 'eleMas',
            statLabel: t('stat.eleMas'),
            statIcon: createIcon('eleMas'),
            totalDisplay: formatInt(totalVal),
            type: 'simple',
            items: [
                weaponVal > 0 ? { label: `${t('ui.char.weapon')} (${weaponName})`, value: `+${formatInt(weaponVal)}` } : null,
                artVal > 0 ? { label: getArtifactLabel(artMainVal, artSubsVal, false), value: `+${formatInt(artVal)}` } : null,
                residualVal >= 1 ? { label: `${t('ui.buff.set2p')} / ${t('ui.char.ascension')}`, value: `+${formatInt(residualVal)}` } : null
            ].filter(Boolean)
        };
    }

    if (statKey === 'heal_') {
        const totalVal = fp[26] !== undefined ? (fp[26] * 100) : (s.hb || 0);

        let artMainVal = 0;
        artefacts.forEach(art => {
            if (art.mainStat && art.mainStat.key === 'heal_') artMainVal += art.mainStat.value;
        });
        const residualVal = Math.max(0, totalVal - artMainVal);

        return {
            statKey: 'heal_',
            statLabel: t('stat.heal_'),
            statIcon: createIcon('heal_'),
            totalDisplay: formatPct(totalVal),
            type: 'simple',
            items: [
                artMainVal > 0 ? { label: `${t('ui.char.artifacts')} (${t('artifact.EQUIP_DRESS')})`, value: `+${formatPct(artMainVal)}` } : null,
                residualVal >= 0.1 ? { label: `${t('ui.buff.set2p')} / ${t('ui.char.ascension')}`, value: `+${formatPct(residualVal)}` } : null
            ].filter(Boolean)
        };
    }

    if (statKey === 'dmgBonus') {
        const totalVal = s.dmgBonus;
        const dmgStat = formatStat(s.dmgBonusKey, s.dmgBonus / 100);

        let weaponVal = (weapon && weapon.subStat && weapon.subStat.key === s.dmgBonusKey) ? weapon.subStat.value : 0;
        let artMainVal = 0;
        artefacts.forEach(art => {
            if (art.mainStat && art.mainStat.key === s.dmgBonusKey) artMainVal += art.mainStat.value;
        });
        const residualVal = Math.max(0, totalVal - weaponVal - artMainVal);

        return {
            statKey: 'dmgBonus',
            statLabel: dmgStat.label,
            statIcon: dmgStat.icon,
            totalDisplay: formatPct(totalVal),
            type: 'simple',
            items: [
                artMainVal > 0 ? { label: `${t('ui.char.artifacts')} (${t('artifact.EQUIP_RING')})`, value: `+${formatPct(artMainVal)}` } : null,
                weaponVal > 0 ? { label: `${t('ui.char.weapon')} (${weaponName})`, value: `+${formatPct(weaponVal)}` } : null,
                residualVal >= 0.1 ? { label: `${t('ui.buff.set2p')} / ${t('ui.char.ascension')}`, value: `+${formatPct(residualVal)}` } : null
            ].filter(Boolean)
        };
    }

    return null;
}

window.showBaseStatTooltip = function (element, charIndex, statKey) {
    if (!element) return;

    let charIdx = charIndex;
    if (charIdx === null || charIdx === undefined || isNaN(charIdx)) {
        charIdx = element.dataset.charIndex !== undefined && element.dataset.charIndex !== ''
            ? parseInt(element.dataset.charIndex)
            : 0;
    }
    const dataList = (typeof globalPersoData !== 'undefined' && globalPersoData && globalPersoData.length > 0)
        ? globalPersoData
        : ((typeof window !== 'undefined' && window.globalPersoData) ? window.globalPersoData : []);
    const p = dataList[charIdx] || dataList[0];
    if (!p) return;

    const sKey = statKey || element.dataset.statKey;
    if (!sKey) return;

    const breakdown = getBaseStatBreakdown(p, sKey);
    if (!breakdown) return;

    const tooltip = getOrCreateTooltip('base-stat-tooltip');
    if (!tooltip) return;

    const showcaseWrapper = element.closest('.showcase-wrapper');
    const charHex = (showcaseWrapper && showcaseWrapper.style.getPropertyValue('--char-hex'))
        || getComputedStyle(element).getPropertyValue('--char-hex')
        || 'var(--accent-gold)';
    tooltip.style.setProperty('--char-hex', charHex);

    // Cross-highlight matching artifact main stats and substats
    const dmgBonusKey = p.combatStats?.dmgBonusKey;
    const equipArea = showcaseWrapper ? showcaseWrapper.querySelector('.equipment-area') : document.querySelector('.equipment-area');
    if (equipArea) {
        const artItems = equipArea.querySelectorAll('[data-stat-key]');
        artItems.forEach(item => {
            const itemKey = item.dataset.statKey;
            if (isArtifactStatMatching(itemKey, sKey, dmgBonusKey)) {
                item.classList.add('highlighted-by-base-stat');
            } else {
                item.classList.remove('highlighted-by-base-stat');
            }
        });
    }

    let contentHtml = '';
    if (breakdown.type === 'composite') {
        contentHtml = breakdown.sections.map(section => {
            if (!section || !section.items || section.items.length === 0) return '';
            const itemsHtml = section.items.map(item => `
                <div style="display: flex; justify-content: space-between; align-items: center; font-size: 11px; padding: 1px 0 1px 8px; color: rgba(255, 255, 255, 0.75);">
                    <div style="display: flex; align-items: center; gap: 5px; min-width: 0; flex: 1;">
                        <span style="color: rgba(255, 255, 255, 0.35); flex-shrink: 0;">•</span>
                        <span style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${item.label}</span>
                    </div>
                    <span style="font-family: 'ShinShin', sans-serif; font-weight: normal; color: rgba(255, 255, 255, 0.75); margin-left: 6px; flex-shrink: 0;">${item.value}</span>
                </div>
            `).join('');

            return `
                <div style="margin-bottom: 5px;">
                    <div style="display: flex; justify-content: space-between; align-items: center; font-size: 11px; font-weight: normal; color: rgba(255, 255, 255, 0.9); margin-bottom: 2px;">
                        <span>${section.title}</span>
                        <span style="color: var(--text-always-white); font-weight: normal; font-family: 'ShinShin', sans-serif;">${section.total}</span>
                    </div>
                    <div style="display: flex; flex-direction: column;">
                        ${itemsHtml}
                    </div>
                </div>
            `;
        }).join('');
    } else {
        const itemsHtml = (breakdown.items || []).map(item => `
            <div style="display: flex; justify-content: space-between; align-items: center; font-size: 11px; padding: 2px 0 2px 4px; color: rgba(255, 255, 255, 0.85);">
                <div style="display: flex; align-items: center; gap: 5px; min-width: 0; flex: 1;">
                    <span style="color: rgba(255, 255, 255, 0.35); flex-shrink: 0;">•</span>
                    <span style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${item.label}</span>
                </div>
                <span style="font-family: 'ShinShin', sans-serif; font-weight: normal; color: var(--text-always-white); margin-left: 6px; flex-shrink: 0;">${item.value}</span>
            </div>
        `).join('');

        contentHtml = `
            <div style="display: flex; flex-direction: column; gap: 2px; margin-top: 2px;">
                ${itemsHtml}
            </div>
        `;
    }

    tooltip.innerHTML = `
        <div class="stat-tooltip-content" style="display: flex; flex-direction: column; gap: 6px;">
            <div style="display: flex; align-items: center; justify-content: space-between; gap: 18px; border-bottom: 1px solid rgba(255, 255, 255, 0.15); padding-bottom: 5px;">
                <div style="display: flex; align-items: center; gap: 6px; font-weight: normal; color: var(--text-always-white); font-size: 12px; white-space: nowrap;">
                    ${breakdown.statIcon}
                    <span>${breakdown.statLabel}</span>
                </div>
                <span style="color: var(--text-always-white); font-weight: normal; font-size: 13px; white-space: nowrap;">${breakdown.totalDisplay}</span>
            </div>
            ${contentHtml}
        </div>
    `;

    tooltip.style.visibility = 'hidden';
    tooltip.style.display = 'block';
    tooltip.style.opacity = '0';
    tooltip.style.transform = 'translateY(10px) scale(0.98)';

    const rect = element.getBoundingClientRect();
    const actualRect = tooltip.getBoundingClientRect();
    const width = actualRect.width || 260;
    const height = actualRect.height || 140;

    let top = rect.top - height - 8;
    if (top < 10) {
        top = rect.bottom + 8;
    }

    let left = rect.left + (rect.width / 2) - (width / 2);
    if (left < 10) left = 10;
    if (left + width > window.innerWidth - 10) {
        left = window.innerWidth - width - 10;
    }

    tooltip.style.left = `${left}px`;
    tooltip.style.top = `${top}px`;
    tooltip.style.visibility = 'visible';
    tooltip.style.opacity = '1';
    tooltip.style.transform = 'translateY(0) scale(1)';
};

window.hideBaseStatTooltip = function () {
    const tooltip = document.getElementById('base-stat-tooltip');
    if (tooltip) {
        tooltip.style.visibility = 'hidden';
        tooltip.style.opacity = '0';
        tooltip.style.transform = 'translateY(10px) scale(0.98)';
    }
    document.querySelectorAll('.highlighted-by-base-stat').forEach(el => {
        el.classList.remove('highlighted-by-base-stat');
    });
};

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
    setupMenuHorizontalScroll();

    container.innerHTML = renderShowcaseComponent(p, index);
    renderToolbar(index);
    selectCharacter(index);
    updateLeaderboardRank(index);
    initCompareModule(p, index);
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

        const res = await fetch(`/api/rank/${leaderboardId}/${uid}`);
        if (!res.ok) throw new Error("Rank API returned error");
        const data = await res.json();

        if (data.rank > 0 && data.total > 0) {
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
    } catch (err) {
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

loadGameData();

function setupUidInputBinding() {
    const uidInput = document.getElementById('uidInput');
    if (uidInput && !uidInput.dataset.keyBound) {
        uidInput.dataset.keyBound = 'true';
        uidInput.focus();
        uidInput.addEventListener('keydown', function (event) {
            if (event.key === 'Enter') {
                event.preventDefault();
                fetchUserData();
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

window.exportBuildAsImage = async function () {
    const element = document.querySelector('.top-row');
    if (!element) return alert(t('error.noBuild'));

    const btns = Array.from(document.querySelectorAll('button[onclick="exportBuildAsImage()"]'));
    const originalContents = new Map();
    btns.forEach(btn => {
        originalContents.set(btn, btn.innerHTML);
        btn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="animation: spin 1s linear infinite; display: inline-block; vertical-align: middle; margin-right: 5px;"><path d="M21 12a9 9 0 1 1-6.219-8.56"></path></svg> <span style="white-space: nowrap;">${t('export.processing')}</span>`;
        btn.style.pointerEvents = 'none';
    });

    const wrapper = document.querySelector('.showcase-wrapper');
    const addedClasses = [];
    let prevCharHex = null;
    if (wrapper) {
        wrapper.classList.forEach(cls => {
            if (cls.startsWith('mode-') && !element.classList.contains(cls)) {
                element.classList.add(cls);
                addedClasses.push(cls);
            }
        });
        const charHex = wrapper.style.getPropertyValue('--char-hex');
        if (charHex) {
            prevCharHex = element.style.getPropertyValue('--char-hex');
            element.style.setProperty('--char-hex', charHex);
        }
    }

    const activeModes = [
        { key: 'guoba_custom_card_design', val: 'modern', cls: 'mode-modern' },
        { key: 'guoba_custom_shadow_mode', val: 'no-shadow', cls: 'mode-no-shadow' },
        { key: 'guoba_custom_shadow_mode', val: 'glow', cls: 'mode-glow-shadow' },
        { key: 'guoba_custom_border_mode', val: 'no-border', cls: 'mode-no-border' },
        { key: 'guoba_custom_corner_mode', val: 'square', cls: 'mode-square-corners' },
        { key: 'guoba_custom_rarity_mode', val: 'no-rarity', cls: 'mode-no-rarity' },
        { key: 'guoba_custom_rolldots_mode', val: 'no-dots', cls: 'mode-no-roll-dots' },
        { key: 'guoba_custom_rolldots_mode', val: 'colored', cls: 'mode-colored-roll-dots' },
        { key: 'guoba_custom_deaddim_mode', val: 'no-dim', cls: 'mode-no-dead-dim' },
        { key: 'guoba_custom_deaddim_mode', val: 'strike', cls: 'mode-strike-dead-dim' },
        { key: 'guoba_custom_score_mode', val: 'rolls', cls: 'mode-score-rolls' },
        { key: 'guoba_custom_artscore_mode', val: 'cv', cls: 'mode-artifact-cv' },
        { key: 'guoba_custom_bgsplash_mode', val: 'no-splash', cls: 'mode-no-bg-splash' },
        { key: 'guoba_custom_style_mode', val: 'transparent', cls: 'mode-transparent' },
        { key: 'guoba_custom_theme_mode', val: 'dark', cls: 'mode-dark' }
    ];

    activeModes.forEach(({ key, val, cls }) => {
        const isSet = (wrapper && wrapper.classList.contains(cls)) ||
            (window.customizationState && Object.values(window.customizationState).includes(val)) ||
            (typeof localStorage !== 'undefined' && localStorage.getItem(key) === val);
        if (isSet && !element.classList.contains(cls)) {
            element.classList.add(cls);
            addedClasses.push(cls);
        }
    });

    const bgDiv = element.querySelector('.background-splash-art');
    let originalBgImage = "";

    if (bgDiv) {
        try {
            const computedStyle = window.getComputedStyle(bgDiv);
            const bgUrlMatch = computedStyle.backgroundImage.match(/url\(["']?([^"']*)["']?\)/);

            if (bgUrlMatch && bgUrlMatch[1] && !bgUrlMatch[1].startsWith('data:') && !bgUrlMatch[1].startsWith('blob:')) {
                const imgUrl = bgUrlMatch[1];
                originalBgImage = bgDiv.style.backgroundImage;

                const proxyUrl = 'https://wsrv.nl/?url=' + encodeURIComponent(imgUrl) + '&output=png';

                const res = await fetch(proxyUrl);
                if (!res.ok) throw new Error("Erreur wsrv : " + res.status);

                const blob = await res.blob();
                const reader = new FileReader();

                await new Promise((resolve, reject) => {
                    reader.onloadend = resolve;
                    reader.onerror = reject;
                    reader.readAsDataURL(blob);
                });

                if (reader.result) {
                    bgDiv.style.backgroundImage = `url('${reader.result}')`;
                }
            }
        } catch (e) {
            console.warn("Le fond n'a pas pu être chargé (export continu sans fond) :", e);
        }
    }

    const isModernExport = element.classList.contains('mode-modern') ||
        (window.customizationState?.cardDesignMode === 'modern') ||
        (typeof localStorage !== 'undefined' && localStorage.getItem('guoba_custom_card_design') === 'modern');
    let originalBgFilter = "";
    let originalBgBlend = "";
    if (bgDiv && isModernExport) {
        originalBgFilter = bgDiv.style.filter;
        originalBgBlend = bgDiv.style.mixBlendMode;
        const isDarkExport = element.classList.contains('mode-dark') ||
            (window.customizationState?.themeMode === 'dark') ||
            (typeof localStorage !== 'undefined' && localStorage.getItem('guoba_custom_theme_mode') === 'dark');
        const brightness = isDarkExport ? '0.25' : '0.35';
        bgDiv.style.setProperty('filter', `blur(40px) brightness(${brightness}) saturate(1.5) contrast(1.25)`, 'important');
        bgDiv.style.setProperty('mix-blend-mode', 'screen', 'important');
    }

    await new Promise(r => setTimeout(r, 50));
    element.classList.add('export-mode');
    const exportWidth = 1153;
    const exportHeight = 856;

    let domtoimage = window.domtoimage;
    if (!domtoimage) {
        const mod = await import('dom-to-image-more');
        domtoimage = mod.default || mod;
    }

    domtoimage.toPng(element, {
        bgcolor: null,
        scale: 2,
        width: exportWidth,
        height: exportHeight,
        style: {
            width: `${exportWidth}px`,
            height: `${exportHeight}px`,
            overflow: 'visible',
            margin: '0',
            padding: '0'
        },
        filter: (node) => {
            if (node.nodeType === 1) {
                const display = window.getComputedStyle(node).display;
                if (display === 'none') {
                    return false;
                }
            }
            return true;
        },
        onclone: (clonedElement) => {
            const hasNoShadow = clonedElement.classList.contains('mode-no-shadow') ||
                (window.customizationState?.shadowMode === 'no-shadow') ||
                (typeof localStorage !== 'undefined' && localStorage.getItem('guoba_custom_shadow_mode') === 'no-shadow');

            const isGlowShadow = clonedElement.classList.contains('mode-glow-shadow') ||
                (window.customizationState?.shadowMode === 'glow') ||
                (typeof localStorage !== 'undefined' && localStorage.getItem('guoba_custom_shadow_mode') === 'glow');

            const hasSquareCorners = clonedElement.classList.contains('mode-square-corners') ||
                (window.customizationState?.cornerMode === 'square') ||
                (typeof localStorage !== 'undefined' && localStorage.getItem('guoba_custom_corner_mode') === 'square');

            const hasNoBorder = clonedElement.classList.contains('mode-no-border') ||
                (window.customizationState?.borderMode === 'no-border') ||
                (typeof localStorage !== 'undefined' && localStorage.getItem('guoba_custom_border_mode') === 'no-border');

            const hasNoRarity = clonedElement.classList.contains('mode-no-rarity') ||
                (window.customizationState?.rarityMode === 'no-rarity') ||
                (typeof localStorage !== 'undefined' && localStorage.getItem('guoba_custom_rarity_mode') === 'no-rarity');

            const hasNoDeadDim = clonedElement.classList.contains('mode-no-dead-dim') ||
                (window.customizationState?.deadDimMode === 'no-dim') ||
                (typeof localStorage !== 'undefined' && localStorage.getItem('guoba_custom_deaddim_mode') === 'no-dim');

            const isDeadDimStrike = clonedElement.classList.contains('mode-strike-dead-dim') ||
                (window.customizationState?.deadDimMode === 'strike') ||
                (typeof localStorage !== 'undefined' && localStorage.getItem('guoba_custom_deaddim_mode') === 'strike');

            const isModern = isModernExport || clonedElement.classList.contains('mode-modern');

            // 1. OMBRES : supprimer box-shadow si no-shadow, ou appliquer lueur colorée si glow en mode classique
            if (hasNoShadow) {
                clonedElement.style.setProperty('box-shadow', 'none', 'important');
                clonedElement.querySelectorAll('*').forEach(el => {
                    el.style.setProperty('box-shadow', 'none', 'important');
                });
            } else if (isGlowShadow && !isModern) {
                const charHex = clonedElement.style.getPropertyValue('--char-hex') || window.customizationState?.activeHex || '#ffffff';
                clonedElement.querySelectorAll(
                    '.card, .character-portrait-container, .showcase-area-base-stats, .showcase-area-score, .showcase-area-skills, .showcase-area-combat-stats, .buff-category-card, .artifact-card, .weapon-card, .buffs-card'
                ).forEach(el => {
                    el.style.setProperty('box-shadow', `0 0 14px 0 color-mix(in srgb, ${charHex} 30%, transparent), rgba(255, 255, 255, 0.3) 0px 0px 2px inset`, 'important');
                });
            }

            // 2. ANGLES CARRÉS : border-radius à 0 sur la fiche et toutes les cartes
            if (hasSquareCorners) {
                clonedElement.style.setProperty('border-radius', '0', 'important');
                clonedElement.querySelectorAll(
                    '.card, .character-portrait-container, .showcase-area-container, .showcase-area-base-stats, .showcase-area-score, .showcase-area-skills, .showcase-area-combat-stats, .buff-category-card, .item-img, .weapon-stats-row, .artifact-card, .weapon-card, .buffs-card'
                ).forEach(el => {
                    el.style.setProperty('border-radius', '0', 'important');
                });
            }

            // 3. SANS BORDURES : border-color transparent sur les cartes
            if (hasNoBorder) {
                clonedElement.querySelectorAll(
                    '.card, .character-portrait-container, .showcase-area-base-stats, .showcase-area-score, .showcase-area-skills, .showcase-area-combat-stats, .buff-category-card, .artifact-card, .weapon-card, .buffs-card'
                ).forEach(el => {
                    el.style.setProperty('border-color', 'transparent', 'important');
                });
            }

            // 4. SANS RARETÉ / GRADE
            if (hasNoRarity) {
                clonedElement.querySelectorAll('.item-img').forEach(el => {
                    el.style.setProperty('border', 'none', 'important');
                });
                const scoreBox = clonedElement.querySelector('.showcase-area-score');
                if (scoreBox) {
                    if (hasNoBorder) {
                        scoreBox.style.setProperty('border-color', 'transparent', 'important');
                    } else {
                        scoreBox.style.setProperty('border', '1px solid var(--char-card-border, rgba(255, 255, 255, 0.4))', 'important');
                    }
                }
                clonedElement.querySelectorAll('.artifact-card .artifact-set-name, .item-header .artifact-set-name').forEach(el => {
                    el.style.setProperty('color', 'rgba(255, 255, 255, 0.6)', 'important');
                });
                clonedElement.querySelectorAll('.showcase-area-score .score-grade-value, .showcase-area-combat-stats .stat-row.is-buffed p:last-of-type').forEach(el => {
                    el.style.setProperty('color', 'var(--text-always-white, #ffffff)', 'important');
                });
            }

            // 5. STATS INUTILES (GRISÉES / BARRÉES / NORMALES)
            if (hasNoDeadDim) {
                clonedElement.querySelectorAll('.substat-row.dead').forEach(el => {
                    el.style.setProperty('opacity', '1', 'important');
                    el.querySelectorAll('p').forEach(p => p.style.removeProperty('text-decoration'));
                });
            } else if (isDeadDimStrike) {
                clonedElement.querySelectorAll('.substat-row.dead').forEach(el => {
                    el.style.setProperty('opacity', '0.45', 'important');
                    el.querySelectorAll('p').forEach(p => {
                        p.style.setProperty('text-decoration', 'line-through', 'important');
                        p.style.setProperty('text-decoration-thickness', '1.5px', 'important');
                    });
                });
            } else {
                clonedElement.querySelectorAll('.substat-row.dead').forEach(el => {
                    el.style.setProperty('opacity', '0.4', 'important');
                    el.querySelectorAll('p').forEach(p => p.style.removeProperty('text-decoration'));
                });
            }

            // 5b. POINTS DE ROLLS SUBSTATS (Masqués / Colorisés / Blancs)
            const isRollDotsColored = clonedElement.classList.contains('mode-colored-roll-dots') ||
                (window.customizationState?.rollDotsMode === 'colored') ||
                (typeof localStorage !== 'undefined' && localStorage.getItem('guoba_custom_rolldots_mode') === 'colored');

            const hasNoRollDots = clonedElement.classList.contains('mode-no-roll-dots') ||
                (window.customizationState?.rollDotsMode === 'no-dots') ||
                (typeof localStorage !== 'undefined' && localStorage.getItem('guoba_custom_rolldots_mode') === 'no-dots');

            if (hasNoRollDots) {
                clonedElement.querySelectorAll('.substat-rolls-indicator').forEach(el => {
                    el.style.setProperty('display', 'none', 'important');
                });
            } else if (isRollDotsColored) {
                clonedElement.querySelectorAll('.substat-roll-dot').forEach(el => {
                    const dotColor = el.style.getPropertyValue('--dot-color');
                    if (dotColor) {
                        el.style.setProperty('background-color', dotColor, 'important');
                    }
                });
            }

            // 6. MODE MODERNE : Filter & blend-mode sur background-splash-art et modern-splash-tint
            if (isModernExport) {
                const bgSplash = clonedElement.querySelector('.background-splash-art');
                if (bgSplash) {
                    const isDarkExport = clonedElement.classList.contains('mode-dark') ||
                        (window.customizationState?.themeMode === 'dark') ||
                        (typeof localStorage !== 'undefined' && localStorage.getItem('guoba_custom_theme_mode') === 'dark');
                    const brightness = isDarkExport ? '0.25' : '0.35';
                    bgSplash.style.setProperty('filter', `blur(40px) brightness(${brightness}) saturate(1.5) contrast(1.25)`, 'important');
                    bgSplash.style.setProperty('mix-blend-mode', 'screen', 'important');
                }

                const modernTint = clonedElement.querySelector('.modern-splash-tint');
                if (modernTint) {
                    modernTint.style.setProperty('opacity', '0.4', 'important');
                    modernTint.style.setProperty('visibility', 'visible', 'important');
                    modernTint.style.setProperty('mix-blend-mode', 'soft-light', 'important');
                    const charHex = clonedElement.style.getPropertyValue('--char-hex') || window.customizationState?.activeHex;
                    if (charHex) {
                        modernTint.style.setProperty('background', charHex, 'important');
                    }
                }

                // Arrondis adoucis (10px) si non angles carrés
                if (!hasSquareCorners) {
                    clonedElement.style.setProperty('border-radius', '10px', 'important');
                    clonedElement.querySelectorAll(
                        '.card, .character-portrait-container, .showcase-area-container, .showcase-area-base-stats, .showcase-area-score, .showcase-area-skills, .showcase-area-combat-stats, .buff-category-card, .artifact-card, .weapon-card, .buffs-card'
                    ).forEach(el => {
                        el.style.setProperty('border-radius', '10px', 'important');
                    });
                }

                // Micro-biseau supérieur (Glass highlight) et ombres sur les cartes
                const modernCards = clonedElement.querySelectorAll(
                    '.card, .character-portrait-container, .showcase-area-base-stats, .showcase-area-skills, .showcase-area-combat-stats, .buff-category-card, .artifact-card, .weapon-card, .buffs-card'
                );
                const charHex = clonedElement.style.getPropertyValue('--char-hex') || window.customizationState?.activeHex || '#ffffff';
                modernCards.forEach(el => {
                    if (hasNoShadow) {
                        el.style.setProperty('box-shadow', 'inset 0 1px 0 0 rgba(255, 255, 255, 0.15)', 'important');
                    } else if (isGlowShadow) {
                        el.style.setProperty('box-shadow', `0 0 14px 0 color-mix(in srgb, ${charHex} 30%, transparent), inset 0 1px 0 0 rgba(255, 255, 255, 0.15)`, 'important');
                    } else {
                        el.style.setProperty('box-shadow', 'rgb(0, 0, 0) 1px 1px 6px, inset 0 1px 0 0 rgba(255, 255, 255, 0.15)', 'important');
                    }
                });

                // Lueur diffuse sur le badge de score
                const scoreBox = clonedElement.querySelector('.showcase-area-score');
                if (scoreBox) {
                    if (!hasNoRarity) {
                        const gradeColor = scoreBox.style.getPropertyValue('--grade-color') || scoreBox.style.borderColor || '#ffd700';
                        if (hasNoShadow) {
                            scoreBox.style.setProperty('box-shadow', `0 0 16px -2px color-mix(in srgb, ${gradeColor} 35%, transparent), inset 0 1px 0 0 rgba(255, 255, 255, 0.2)`, 'important');
                        } else if (isGlowShadow) {
                            scoreBox.style.setProperty('box-shadow', `0 0 14px 0 color-mix(in srgb, ${charHex} 30%, transparent), 0 0 16px -2px color-mix(in srgb, ${gradeColor} 35%, transparent), inset 0 1px 0 0 rgba(255, 255, 255, 0.2)`, 'important');
                        } else {
                            scoreBox.style.setProperty('box-shadow', `rgb(0, 0, 0) 1px 1px 6px, 0 0 16px -2px color-mix(in srgb, ${gradeColor} 35%, transparent), inset 0 1px 0 0 rgba(255, 255, 255, 0.2)`, 'important');
                        }
                    } else {
                        if (hasNoShadow) {
                            scoreBox.style.setProperty('box-shadow', 'inset 0 1px 0 0 rgba(255, 255, 255, 0.15)', 'important');
                        } else if (isGlowShadow) {
                            scoreBox.style.setProperty('box-shadow', `0 0 14px 0 color-mix(in srgb, ${charHex} 30%, transparent), inset 0 1px 0 0 rgba(255, 255, 255, 0.15)`, 'important');
                        } else {
                            scoreBox.style.setProperty('box-shadow', 'rgb(0, 0, 0) 1px 1px 6px, inset 0 1px 0 0 rgba(255, 255, 255, 0.15)', 'important');
                        }
                    }
                }
            } else {
                const modernTint = clonedElement.querySelector('.modern-splash-tint');
                if (modernTint) {
                    modernTint.style.setProperty('opacity', '0', 'important');
                    modernTint.style.setProperty('visibility', 'hidden', 'important');
                }
            }
        }
    })
        .then(function (dataUrl) {
            const nameEl = document.querySelector('.showcase-area-base-stats h2');
            const charName = nameEl ? nameEl.innerText.trim() : 'Genshin_Build';

            const uidInput = document.getElementById('uidInput');
            const uid = uidInput ? uidInput.value.trim() : '';

            const fileName = uid ? `Build_${charName}_${uid}.png` : `Build_${charName}.png`;

            const link = document.createElement('a');
            link.download = fileName;
            link.href = dataUrl;
            link.click();
        })
        .catch(function (error) {
            console.error('Erreur export dom-to-image :', error);
            alert(t('error.exportFail'));
        })
        .finally(function () {
            element.classList.remove('export-mode');
            addedClasses.forEach(cls => element.classList.remove(cls));
            if (prevCharHex !== null) {
                if (prevCharHex) {
                    element.style.setProperty('--char-hex', prevCharHex);
                } else {
                    element.style.removeProperty('--char-hex');
                }
            }
            if (bgDiv && originalBgImage) {
                bgDiv.style.backgroundImage = originalBgImage;
            }
            if (bgDiv && isModernExport) {
                if (originalBgFilter) {
                    bgDiv.style.filter = originalBgFilter;
                } else {
                    bgDiv.style.removeProperty('filter');
                }
                if (originalBgBlend) {
                    bgDiv.style.mixBlendMode = originalBgBlend;
                } else {
                    bgDiv.style.removeProperty('mix-blend-mode');
                }
            }
            btns.forEach(btn => {
                if (originalContents.has(btn)) {
                    btn.innerHTML = originalContents.get(btn);
                }
                btn.style.pointerEvents = '';
            });
        });
};

function initMainPageApp() {
    ensureAllTooltips();
    setupUidInputBinding();
    setupMenuHorizontalScroll();

    const isMainPage = window.location.pathname === '/' || window.location.pathname === '';
    if (!isMainPage) return;

    const urlParams = new URLSearchParams(window.location.search);
    const urlUid = urlParams.get('uid');
    const urlChar = urlParams.get('char');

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

            const urlView = urlParams.get('view');
            if ((urlView === 'account-review' || urlView === 'roadmap') && globalPersoData && globalPersoData.length > 0) {
                showAccountRoadmap();
            } else if (urlChar && globalPersoData && globalPersoData.length > 0) {
                const targetIndex = findCharacterIndexByUrlName(globalPersoData, urlChar);

                if (targetIndex !== -1) {
                    renderShowcase(targetIndex);
                }
            }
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
            window.userLeaderboardRanks = data.ranks;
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
    window.getRollDetails = getRollDetails;
    window.getRollCount = getRollCount;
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
    window.generateScoreBar = generateScoreBar;
    window.calculateMaxTheoreticalScore = calculateMaxTheoreticalScore;
    window.getCritAdvice = getCritAdvice;
    window.getSetRecommendation = getSetRecommendation;
    window.getMainStatAdvice = getMainStatAdvice;
    window.getFarmDifficulty = getFarmDifficulty;
    window.getOffPieceAdvice = getOffPieceAdvice;
    window.getTalentAdvice = getTalentAdvice;
    window.getSetForcingAdvice = getSetForcingAdvice;
    window.getMetaSetAdvice = getMetaSetAdvice;
    window.getWeaponAdvice = getWeaponAdvice;
    window.getERAdvice = getERAdvice;
    window.getLevelAdvice = getLevelAdvice;
    window.calculateRollDistribution = calculateRollDistribution;
    window.calculateDeadRolls = calculateDeadRolls;
    window.getAllCrossCheckAdvice = getAllCrossCheckAdvice;
    window.getResinCostEstimate = getResinCostEstimate;
    window.getPriorities = getPriorities;
    window.calculateRNGQuality = calculateRNGQuality;
    window.simulateDeadStatReplacements = simulateDeadStatReplacements;
    window.calculateRerollMetrics = calculateRerollMetrics;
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
    window.showCombatStatTooltip = showCombatStatTooltip;
    window.hideCombatStatTooltip = hideCombatStatTooltip;
    window.showArtifactStatTooltip = showArtifactStatTooltip;
    window.hideArtifactStatTooltip = hideArtifactStatTooltip;
    window.showArtifactScoreTooltip = showArtifactScoreTooltip;
    window.hideArtifactScoreTooltip = hideArtifactScoreTooltip;
    window.showBaseStatTooltip = showBaseStatTooltip;
    window.hideBaseStatTooltip = hideBaseStatTooltip;
    window.showTeammateTooltip = showTeammateTooltip;
    window.hideTeammateTooltip = hideTeammateTooltip;
    window.showShowcaseTooltip = window.showCombatStatTooltip;
}
