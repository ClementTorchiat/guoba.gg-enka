// src/components/roadmap/RoadmapContainer.js
import { t } from '../../scripts/i18n.js';
import ELEMENT_COLORS from '../../data/element_colors.json';
import { renderRankingsSummary } from './RankingsSummary.js';
import { renderMaturityBarometer } from './MaturityBarometer.js';
import { renderQuickWinsPlan } from './QuickWinsPlan.js';
import { renderGlobalSwapAdvisor, renderGlobalSwapAdvisorInner } from './GlobalSwapAdvisor.js';
import { renderDomainPlanner, renderDomainPlannerInner, TARGET_GRADE_OPTIONS, DEFAULT_TARGET_GRADE, TARGET_GRADE_STORAGE_KEY, getSavedTargetGrade } from './DomainPlanner.js';
import { getGradeColor } from '../../scripts/scoring.js';
import { renderStrongboxAdvisor, renderStrongboxAdvisorInner } from './StrongboxAdvisor.js';
import { renderWorstPiecesAudit } from './WorstPiecesAudit.js';
import { renderElixirCraftAdvisor, renderElixirCraftAdvisorInner } from './ElixirCraftAdvisor.js';
import { renderNextGradeAdvisor, renderNextGradeAdvisorInner } from './NextGradeAdvisor.js';
import { renderRerollAdvisor, renderRerollAdvisorInner } from './RerollAdvisor.js';
import { renderTeamAdvisor } from './TeamAdvisor.js';
import { renderBestPiecesShowcase } from './BestPiecesShowcase.js';
import { renderDailyFarmingRoadmap, renderFarmingAccountTotalBadge } from './DailyFarmingRoadmap.js';
import './TargetPieceTooltip.js';
import {
    DEFAULT_ROADMAP_FAMILY,
    VALID_ROADMAP_FAMILIES,
    getRoadmapFamily as getActiveRoadmapFamily,
    setRoadmapFamilyState,
    setRoadmapTargetGradeState,
    setRoadmapFocusCharState,
    getRoadmapFocusChar,
    getRoadmapTargetGrade,
    getRerollGuaranteedTier,
    setRerollGuaranteedTier,
    getRoadmapRerollBudget,
    setRoadmapRerollBudget,
    getRoadmapRerollSort,
    setRoadmapRerollSort,
    getRoadmapElixirSort,
    setRoadmapElixirSort
} from '../../stores/appStore.js';

let cachedRoadmapCharacters = [];

const ROADMAP_FAMILIES = [
    { key: 'overview', labelKey: 'roadmap.tabs.overview' },
    { key: 'action-plan', labelKey: 'roadmap.tabs.actionPlan' },
    { key: 'artifacts', labelKey: 'roadmap.tabs.artifacts' }
];

function rerenderCurrentRoadmap() {
    const chars = (cachedRoadmapCharacters && cachedRoadmapCharacters.length > 0)
        ? cachedRoadmapCharacters
        : ((typeof window !== 'undefined' && window.globalPersoData) ? window.globalPersoData : []);
    const container = document.getElementById('main-container');
    if (container && chars.length > 0) {
        container.innerHTML = renderRoadmapContainer(
            chars,
            getRoadmapFocusChar(),
            getRoadmapTargetGrade(),
            getActiveRoadmapFamily()
        );
    }
}

function rerenderGlobalSwapAdvisorSection() {
    const chars = (cachedRoadmapCharacters && cachedRoadmapCharacters.length > 0)
        ? cachedRoadmapCharacters
        : ((typeof window !== 'undefined' && window.globalPersoData) ? window.globalPersoData : []);
    if (chars.length === 0) return;

    const swapsRoot = document.getElementById('roadmap-global-swap-advisor');
    if (swapsRoot) {
        swapsRoot.innerHTML = renderGlobalSwapAdvisorInner(
            chars,
            getRoadmapFocusChar()
        );
        return;
    }

    rerenderCurrentRoadmap();
}

function rerenderStrongboxAdvisorSection() {
    const chars = (cachedRoadmapCharacters && cachedRoadmapCharacters.length > 0)
        ? cachedRoadmapCharacters
        : ((typeof window !== 'undefined' && window.globalPersoData) ? window.globalPersoData : []);
    if (chars.length === 0) return;

    const strongboxRoot = document.getElementById('roadmap-strongbox-advisor');
    if (strongboxRoot) {
        strongboxRoot.innerHTML = renderStrongboxAdvisorInner(
            chars,
            getRoadmapFocusChar(),
            typeof window !== 'undefined' ? (window.roadmapStrongboxScope || 'priorities') : 'priorities',
            getRoadmapTargetGrade()
        );
        return;
    }

    rerenderCurrentRoadmap();
}

function rerenderDomainPlannerSection() {
    const chars = (cachedRoadmapCharacters && cachedRoadmapCharacters.length > 0)
        ? cachedRoadmapCharacters
        : ((typeof window !== 'undefined' && window.globalPersoData) ? window.globalPersoData : []);
    if (chars.length === 0) return;

    const domainRoot = document.getElementById('roadmap-domain-planner');
    if (domainRoot) {
        domainRoot.innerHTML = renderDomainPlannerInner(
            chars,
            getRoadmapFocusChar(),
            typeof window !== 'undefined' ? (window.roadmapDomainScope || 'priorities') : 'priorities',
            getRoadmapTargetGrade()
        );
        return;
    }

    rerenderCurrentRoadmap();
}

function rerenderNextGradeAdvisorSection() {
    const chars = (cachedRoadmapCharacters && cachedRoadmapCharacters.length > 0)
        ? cachedRoadmapCharacters
        : ((typeof window !== 'undefined' && window.globalPersoData) ? window.globalPersoData : []);
    if (chars.length === 0) return;

    const nextGradeRoot = document.getElementById('roadmap-next-grade-advisor');
    if (nextGradeRoot) {
        nextGradeRoot.innerHTML = renderNextGradeAdvisorInner(
            chars,
            getRoadmapFocusChar(),
            typeof window !== 'undefined' ? (window.roadmapNextGradeScope || 'all') : 'all',
            getRerollGuaranteedTier()
        );
        return;
    }

    rerenderCurrentRoadmap();
}

function rerenderElixirAdvisorSection() {
    const chars = (cachedRoadmapCharacters && cachedRoadmapCharacters.length > 0)
        ? cachedRoadmapCharacters
        : ((typeof window !== 'undefined' && window.globalPersoData) ? window.globalPersoData : []);
    if (chars.length === 0) return;

    const elixirRoot = document.getElementById('roadmap-elixir-advisor');
    if (elixirRoot) {
        elixirRoot.innerHTML = renderElixirCraftAdvisorInner(
            chars,
            getRoadmapFocusChar(),
            typeof window !== 'undefined' ? (window.roadmapElixirBudget || 'all') : 'all',
            typeof window !== 'undefined' ? (window.roadmapElixirScope || 'all') : 'all',
            getRoadmapElixirSort()
        );
        return;
    }

    rerenderCurrentRoadmap();
}

function rerenderRerollAdvisorSection() {
    const chars = (cachedRoadmapCharacters && cachedRoadmapCharacters.length > 0)
        ? cachedRoadmapCharacters
        : ((typeof window !== 'undefined' && window.globalPersoData) ? window.globalPersoData : []);
    if (chars.length === 0) return;

    const rerollRoot = document.getElementById('roadmap-reroll-advisor');
    if (rerollRoot) {
        rerollRoot.innerHTML = renderRerollAdvisorInner(
            chars,
            getRoadmapFocusChar(),
            typeof window !== 'undefined' ? (window.roadmapRerollScope || 'all') : 'all',
            getRoadmapRerollBudget(),
            getRerollGuaranteedTier(),
            getRoadmapRerollSort()
        );
        return;
    }

    rerenderCurrentRoadmap();
}

if (typeof window !== 'undefined') {
    window.setRoadmapFamily = function (family) {
        const validFamily = VALID_ROADMAP_FAMILIES.includes(family) ? family : DEFAULT_ROADMAP_FAMILY;
        if (getActiveRoadmapFamily() === validFamily) return;
        setRoadmapFamilyState(validFamily);
        if (typeof window.hideTargetPieceTooltip === 'function') {
            window.hideTargetPieceTooltip();
        }
        rerenderCurrentRoadmap();
        if (typeof window.matchMedia === 'function' && window.matchMedia('(max-width: 1024px)').matches) {
            const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            const scrollBehavior = reduceMotion ? 'auto' : 'smooth';
            const showcaseWrapper = document.querySelector('.main-content-showcase-wrapper');
            if (showcaseWrapper && showcaseWrapper.scrollTop > 0) {
                showcaseWrapper.scrollTo({ top: 0, behavior: scrollBehavior });
            }
            window.scrollTo({ top: 0, behavior: scrollBehavior });
        }
    };

    window.setRoadmapTargetGrade = function (grade) {
        const validGrade = setRoadmapTargetGradeState(grade);
        const chars = (cachedRoadmapCharacters && cachedRoadmapCharacters.length > 0)
            ? cachedRoadmapCharacters
            : ((typeof window !== 'undefined' && window.globalPersoData) ? window.globalPersoData : []);

        const container = document.getElementById('main-container');
        if (container && chars.length > 0) {
            container.innerHTML = renderRoadmapContainer(chars, getRoadmapFocusChar(), validGrade);
        }
    };

    window.setRoadmapFocusChar = function (charNom) {
        const nextFocus = setRoadmapFocusCharState(charNom);
        const chars = (cachedRoadmapCharacters && cachedRoadmapCharacters.length > 0)
            ? cachedRoadmapCharacters
            : ((typeof window !== 'undefined' && window.globalPersoData) ? window.globalPersoData : []);

        const container = document.getElementById('main-container');
        if (container && chars.length > 0) {
            container.innerHTML = renderRoadmapContainer(chars, nextFocus);
        }
    };

    if (!window._roadmapFocusClickListenerBound) {
        window._roadmapFocusClickListenerBound = true;
        document.addEventListener('click', (e) => {

            const dropdown = document.getElementById('roadmap-focus-dropdown-menu');
            if (dropdown && dropdown.style.display !== 'none') {
                const wrapper = e.target.closest('.roadmap-focus-selector-wrapper');
                if (!wrapper) {
                    dropdown.style.display = 'none';
                    const toggleDropdownBtn = document.querySelector('[data-action="toggle-roadmap-focus-dropdown"]');
                    if (toggleDropdownBtn) {
                        const chevron = toggleDropdownBtn.querySelector('.focus-chevron');
                        if (chevron) chevron.style.transform = 'rotate(0deg)';
                    }
                }
            }

            const targetGradeDropdown = document.getElementById('roadmap-target-grade-dropdown-menu');
            if (targetGradeDropdown && targetGradeDropdown.style.display !== 'none') {
                const wrapper = e.target.closest('.roadmap-target-grade-selector-wrapper');
                if (!wrapper) {
                    targetGradeDropdown.style.display = 'none';
                    const toggleBtn = document.querySelector('[data-action="toggle-roadmap-target-grade-dropdown"]');
                    if (toggleBtn) {
                        const chevron = toggleBtn.querySelector('.target-grade-chevron');
                        if (chevron) chevron.style.transform = 'rotate(0deg)';
                    }
                }
            }

            const toggleTargetGradeBtn = e.target.closest('[data-action="toggle-roadmap-target-grade-dropdown"]');
            if (toggleTargetGradeBtn) {
                e.preventDefault();
                e.stopPropagation();
                if (dropdown && dropdown.style.display !== 'none') {
                    dropdown.style.display = 'none';
                    const focusChevron = document.querySelector('[data-action="toggle-roadmap-focus-dropdown"] .focus-chevron');
                    if (focusChevron) focusChevron.style.transform = 'rotate(0deg)';
                }
                const dropdownMenu = document.getElementById('roadmap-target-grade-dropdown-menu');
                if (dropdownMenu) {
                    const isHidden = dropdownMenu.style.display === 'none';
                    dropdownMenu.style.display = isHidden ? 'flex' : 'none';
                    const chevron = toggleTargetGradeBtn.querySelector('.target-grade-chevron');
                    if (chevron) chevron.style.transform = isHidden ? 'rotate(180deg)' : 'rotate(0deg)';
                }
                return;
            }

            const targetGradeBtn = e.target.closest('[data-action="set-roadmap-target-grade"]');
            if (targetGradeBtn) {
                e.preventDefault();
                e.stopPropagation();
                const grade = targetGradeBtn.getAttribute('data-grade') || DEFAULT_TARGET_GRADE;
                window.setRoadmapTargetGrade(grade);
                return;
            }

            const toggleDropdownBtn = e.target.closest('[data-action="toggle-roadmap-focus-dropdown"]');
            if (toggleDropdownBtn) {
                e.preventDefault();
                e.stopPropagation();
                if (targetGradeDropdown && targetGradeDropdown.style.display !== 'none') {
                    targetGradeDropdown.style.display = 'none';
                    const gradeChevron = document.querySelector('[data-action="toggle-roadmap-target-grade-dropdown"] .target-grade-chevron');
                    if (gradeChevron) gradeChevron.style.transform = 'rotate(0deg)';
                }
                const dropdownMenu = document.getElementById('roadmap-focus-dropdown-menu');
                if (dropdownMenu) {
                    const isHidden = dropdownMenu.style.display === 'none';
                    dropdownMenu.style.display = isHidden ? 'flex' : 'none';
                    const chevron = toggleDropdownBtn.querySelector('.focus-chevron');
                    if (chevron) chevron.style.transform = isHidden ? 'rotate(180deg)' : 'rotate(0deg)';
                }
                return;
            }

            const btn = e.target.closest('[data-action="set-roadmap-focus"]');
            if (btn) {
                e.preventDefault();
                e.stopPropagation();
                const charNom = btn.getAttribute('data-char') || null;
                window.setRoadmapFocusChar(charNom);
                return;
            }

            const setDomainScopeBtn = e.target.closest('[data-action="set-domain-scope"]');
            if (setDomainScopeBtn) {
                e.preventDefault();
                e.stopPropagation();
                const scope = setDomainScopeBtn.getAttribute('data-scope') || 'priorities';
                if ((window.roadmapDomainScope || 'priorities') !== scope) {
                    window.roadmapDomainScope = scope;
                    rerenderDomainPlannerSection();
                }
                return;
            }

            const setBestPiecesModeBtn = e.target.closest('[data-action="set-best-pieces-mode"]');
            if (setBestPiecesModeBtn) {
                e.preventDefault();
                e.stopPropagation();
                const mode = setBestPiecesModeBtn.getAttribute('data-mode');
                if (window.roadmapBestPiecesMode !== mode) {
                    window.roadmapBestPiecesMode = mode;
                    const chars = (cachedRoadmapCharacters && cachedRoadmapCharacters.length > 0)
                        ? cachedRoadmapCharacters
                        : ((typeof window !== 'undefined' && window.globalPersoData) ? window.globalPersoData : []);
                    const container = document.getElementById('main-container');
                    if (container && chars.length > 0) {
                        container.innerHTML = renderRoadmapContainer(chars, window.roadmapFocusCharNom);
                    }
                }
                return;
            }

            const setWorstPiecesModeBtn = e.target.closest('[data-action="set-worst-pieces-mode"]');
            if (setWorstPiecesModeBtn) {
                e.preventDefault();
                e.stopPropagation();
                const mode = setWorstPiecesModeBtn.getAttribute('data-mode');
                if (window.roadmapWorstPiecesMode !== mode) {
                    window.roadmapWorstPiecesMode = mode;
                    const chars = (cachedRoadmapCharacters && cachedRoadmapCharacters.length > 0)
                        ? cachedRoadmapCharacters
                        : ((typeof window !== 'undefined' && window.globalPersoData) ? window.globalPersoData : []);
                    const container = document.getElementById('main-container');
                    if (container && chars.length > 0) {
                        container.innerHTML = renderRoadmapContainer(chars, window.roadmapFocusCharNom);
                    }
                }
                return;
            }

            const toggleDomainBtn = e.target.closest('[data-action="toggle-domain-all-chars"]');
            if (toggleDomainBtn) {
                e.preventDefault();
                e.stopPropagation();
                window.roadmapShowAllDomainChars = !window.roadmapShowAllDomainChars;
                const chars = (cachedRoadmapCharacters && cachedRoadmapCharacters.length > 0)
                    ? cachedRoadmapCharacters
                    : ((typeof window !== 'undefined' && window.globalPersoData) ? window.globalPersoData : []);
                const container = document.getElementById('main-container');
                if (container && chars.length > 0) {
                    container.innerHTML = renderRoadmapContainer(chars, window.roadmapFocusCharNom);
                }
                return;
            }

            const setStrongboxScopeBtn = e.target.closest('[data-action="set-strongbox-scope"]');
            if (setStrongboxScopeBtn) {
                e.preventDefault();
                e.stopPropagation();
                const scope = setStrongboxScopeBtn.getAttribute('data-scope') || 'priorities';
                if ((window.roadmapStrongboxScope || 'priorities') !== scope) {
                    window.roadmapStrongboxScope = scope;
                    rerenderStrongboxAdvisorSection();
                }
                return;
            }

            const toggleStrongboxBtn = e.target.closest('[data-action="toggle-strongbox-all-chars"]');
            if (toggleStrongboxBtn) {
                e.preventDefault();
                e.stopPropagation();
                window.roadmapShowAllStrongboxChars = !window.roadmapShowAllStrongboxChars;
                rerenderStrongboxAdvisorSection();
                return;
            }

            const elixirBudgetBtn = e.target.closest('[data-action="set-elixir-budget"]');
            if (elixirBudgetBtn) {
                e.preventDefault();
                e.stopPropagation();
                const budget = elixirBudgetBtn.getAttribute('data-budget') || 'all';
                if (String(window.roadmapElixirBudget || 'all') !== String(budget)) {
                    window.roadmapElixirBudget = budget;
                    rerenderElixirAdvisorSection();
                }
                return;
            }

            const setElixirScopeBtn = e.target.closest('[data-action="set-elixir-scope"]');
            if (setElixirScopeBtn) {
                e.preventDefault();
                e.stopPropagation();
                const scope = setElixirScopeBtn.getAttribute('data-scope') || 'all';
                if ((window.roadmapElixirScope || 'all') !== scope) {
                    window.roadmapElixirScope = scope;
                    rerenderElixirAdvisorSection();
                }
                return;
            }

            const setElixirSortBtn = e.target.closest('[data-action="set-elixir-sort"]');
            if (setElixirSortBtn) {
                e.preventDefault();
                e.stopPropagation();
                const sort = setElixirSortBtn.getAttribute('data-sort') || 'roi';
                if (String(getRoadmapElixirSort()) !== String(sort)) {
                    setRoadmapElixirSort(sort);
                    rerenderElixirAdvisorSection();
                }
                return;
            }

            const setNextGradeScopeBtn = e.target.closest('[data-action="set-next-grade-scope"]');
            if (setNextGradeScopeBtn) {
                e.preventDefault();
                e.stopPropagation();
                const scope = setNextGradeScopeBtn.getAttribute('data-scope') || 'all';
                if ((window.roadmapNextGradeScope || 'all') !== scope) {
                    window.roadmapNextGradeScope = scope;
                    rerenderNextGradeAdvisorSection();
                }
                return;
            }

            const setNextGradeTierBtn = e.target.closest('[data-action="set-next-grade-reroll-tier"]');
            if (setNextGradeTierBtn) {
                e.preventDefault();
                e.stopPropagation();
                const tier = parseInt(setNextGradeTierBtn.getAttribute('data-tier') || '2', 10);
                if (Number(getRerollGuaranteedTier()) !== tier) {
                    setRerollGuaranteedTier(tier);
                    rerenderNextGradeAdvisorSection();
                }
                return;
            }

            const setRerollScopeBtn = e.target.closest('[data-action="set-reroll-scope"]');
            if (setRerollScopeBtn) {
                e.preventDefault();
                e.stopPropagation();
                const scope = setRerollScopeBtn.getAttribute('data-scope') || 'all';
                if ((window.roadmapRerollScope || 'all') !== scope) {
                    window.roadmapRerollScope = scope;
                    rerenderRerollAdvisorSection();
                }
                return;
            }

            const setRerollBudgetBtn = e.target.closest('[data-action="set-reroll-budget"]');
            if (setRerollBudgetBtn) {
                e.preventDefault();
                e.stopPropagation();
                const budget = setRerollBudgetBtn.getAttribute('data-budget') || 'all';
                if (String(getRoadmapRerollBudget()) !== String(budget)) {
                    setRoadmapRerollBudget(budget);
                    rerenderRerollAdvisorSection();
                }
                return;
            }

            const setRerollTierBtn = e.target.closest('[data-action="set-roadmap-reroll-tier"]');
            if (setRerollTierBtn) {
                e.preventDefault();
                e.stopPropagation();
                const tier = parseInt(setRerollTierBtn.getAttribute('data-tier') || '2', 10);
                if (Number(getRerollGuaranteedTier()) !== tier) {
                    setRerollGuaranteedTier(tier);
                    rerenderRerollAdvisorSection();
                }
                return;
            }

            const setRerollSortBtn = e.target.closest('[data-action="set-reroll-sort"]');
            if (setRerollSortBtn) {
                e.preventDefault();
                e.stopPropagation();
                const sort = setRerollSortBtn.getAttribute('data-sort') || 'roi';
                if (String(getRoadmapRerollSort()) !== String(sort)) {
                    setRoadmapRerollSort(sort);
                    rerenderRerollAdvisorSection();
                }
                return;
            }

            const toggleRankingsBtn = e.target.closest('[data-action="toggle-rankings-summary-expand"]');
            if (toggleRankingsBtn) {
                e.preventDefault();
                e.stopPropagation();
                window.roadmapRankingsExpanded = !window.roadmapRankingsExpanded;
                const chars = (cachedRoadmapCharacters && cachedRoadmapCharacters.length > 0)
                    ? cachedRoadmapCharacters
                    : ((typeof window !== 'undefined' && window.globalPersoData) ? window.globalPersoData : []);
                const container = document.getElementById('main-container');
                if (container && chars.length > 0) {
                    container.innerHTML = renderRoadmapContainer(chars, window.roadmapFocusCharNom);
                }
                return;
            }

            const charCardBtn = e.target.closest('[data-action="open-character-showcase"]');
            if (charCardBtn) {
                e.preventDefault();
                e.stopPropagation();
                if (typeof window.hideTargetPieceTooltip === 'function') {
                    window.hideTargetPieceTooltip();
                }
                const indexStr = charCardBtn.getAttribute('data-char-index');
                const charNom = charCardBtn.getAttribute('data-char-nom');
                let targetIdx = indexStr !== null ? parseInt(indexStr, 10) : -1;
                const chars = (cachedRoadmapCharacters && cachedRoadmapCharacters.length > 0)
                    ? cachedRoadmapCharacters
                    : ((typeof window !== 'undefined' && window.globalPersoData) ? window.globalPersoData : []);

                if (charNom && (!chars[targetIdx] || chars[targetIdx].nom !== charNom)) {
                    targetIdx = chars.findIndex(p => p.nom === charNom);
                }

                if (targetIdx !== -1) {
                    if (typeof window.renderShowcase === 'function') {
                        window.renderShowcase(targetIdx);
                    } else if (window.$guobaStore && typeof window.$guobaStore.selectCharacter === 'function') {
                        window.$guobaStore.selectCharacter(targetIdx);
                    }

                    const scrollTarget = document.querySelector('.main-content') || document.querySelector('.main-content-showcase-wrapper') || window;
                    if (scrollTarget && typeof scrollTarget.scrollTo === 'function') {
                        scrollTarget.scrollTo({ top: 0, behavior: 'smooth' });
                    }
                    if (typeof window.scrollTo === 'function') {
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                    }

                    const activeSidebarCard = document.querySelector('#sidebar-list .char-card.active');
                    if (activeSidebarCard && typeof activeSidebarCard.scrollIntoView === 'function') {
                        activeSidebarCard.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
                    }
                }
                return;
            }

            const toggleSwapsBtn = e.target.closest('[data-action="toggle-swaps-expand"]');
            if (toggleSwapsBtn) {
                e.preventDefault();
                e.stopPropagation();
                window.roadmapSwapsExpanded = !window.roadmapSwapsExpanded;
                rerenderGlobalSwapAdvisorSection();
                return;
            }

            const toggleSwapsNoLossBtn = e.target.closest('[data-action="toggle-swaps-no-loss"]');
            if (toggleSwapsNoLossBtn) {
                e.preventDefault();
                e.stopPropagation();
                window.roadmapSwapsNoLoss = !window.roadmapSwapsNoLoss;
                rerenderGlobalSwapAdvisorSection();
                return;
            }

            const toggleSwapsRespectCritBtn = e.target.closest('[data-action="toggle-swaps-respect-crit"]');
            if (toggleSwapsRespectCritBtn) {
                e.preventDefault();
                e.stopPropagation();
                window.roadmapSwapsRespectCrit = !window.roadmapSwapsRespectCrit;
                rerenderGlobalSwapAdvisorSection();
                return;
            }

            const toggleSwapsRespectERBtn = e.target.closest('[data-action="toggle-swaps-respect-er"]');
            if (toggleSwapsRespectERBtn) {
                e.preventDefault();
                e.stopPropagation();
                window.roadmapSwapsRespectER = !window.roadmapSwapsRespectER;
                rerenderGlobalSwapAdvisorSection();
                return;
            }

            const toggleOwnedTeamsBtn = e.target.closest('[data-action="toggle-roadmap-owned-teams"]');
            if (toggleOwnedTeamsBtn) {
                e.preventDefault();
                e.stopPropagation();
                window.roadmapOnlyOwnedTeams = !window.roadmapOnlyOwnedTeams;
                const chars = (cachedRoadmapCharacters && cachedRoadmapCharacters.length > 0)
                    ? cachedRoadmapCharacters
                    : ((typeof window !== 'undefined' && window.globalPersoData) ? window.globalPersoData : []);
                const container = document.getElementById('main-container');
                if (container && chars.length > 0) {
                    container.innerHTML = renderRoadmapContainer(chars, window.roadmapFocusCharNom);
                }
                return;
            }

            const toggleDuplicateTeamsBtn = e.target.closest('[data-action="toggle-roadmap-duplicate-teams"]');
            if (toggleDuplicateTeamsBtn) {
                e.preventDefault();
                e.stopPropagation();
                window.roadmapNoDuplicateTeams = !window.roadmapNoDuplicateTeams;
                const chars = (cachedRoadmapCharacters && cachedRoadmapCharacters.length > 0)
                    ? cachedRoadmapCharacters
                    : ((typeof window !== 'undefined' && window.globalPersoData) ? window.globalPersoData : []);
                const container = document.getElementById('main-container');
                if (container && chars.length > 0) {
                    container.innerHTML = renderRoadmapContainer(chars, window.roadmapFocusCharNom);
                }
                return;
            }

            const setFarmingDayBtn = e.target.closest('[data-action="set-farming-day"]');
            if (setFarmingDayBtn) {
                e.preventDefault();
                e.stopPropagation();
                const day = setFarmingDayBtn.getAttribute('data-day') || 'today';
                if (window.roadmapSelectedFarmingDay !== day) {
                    window.roadmapSelectedFarmingDay = day;
                    const chars = (cachedRoadmapCharacters && cachedRoadmapCharacters.length > 0)
                        ? cachedRoadmapCharacters
                        : ((typeof window !== 'undefined' && window.globalPersoData) ? window.globalPersoData : []);
                    const container = document.getElementById('main-container');
                    if (container && chars.length > 0) {
                        container.innerHTML = renderRoadmapContainer(chars, window.roadmapFocusCharNom);
                    }
                }
                return;
            }

            const setFarmingCategoryBtn = e.target.closest('[data-action="set-farming-category"]');
            if (setFarmingCategoryBtn) {
                e.preventDefault();
                e.stopPropagation();
                const cat = setFarmingCategoryBtn.getAttribute('data-category') || 'all';
                if (window.roadmapFarmingCategory !== cat) {
                    window.roadmapFarmingCategory = cat;
                    rerenderCurrentRoadmap();
                }
                return;
            }

            const setFamilyBtn = e.target.closest('[data-action="set-roadmap-family"]');
            if (setFamilyBtn) {
                e.preventDefault();
                e.stopPropagation();
                const family = setFamilyBtn.getAttribute('data-family') || DEFAULT_ROADMAP_FAMILY;
                window.setRoadmapFamily(family);
                return;
            }
        });
    }

    if (!window._roadmapKeyDownListenerBound) {
        window._roadmapKeyDownListenerBound = true;
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                const targetCard = document.activeElement && document.activeElement.closest && document.activeElement.closest('[data-action="open-character-showcase"]');
                if (targetCard) {
                    e.preventDefault();
                    targetCard.click();
                }
            }
        });
    }
}

function renderRoadmapFamilyContent(characters, focusCharNom, targetGrade, activeFamily, dottedDivider) {
    if (activeFamily === 'action-plan') {
        return `
            <!-- Plan d'action par paliers (Quick Wins) + Total Compte -->
            ${renderQuickWinsPlan(
            characters,
            focusCharNom,
            renderFarmingAccountTotalBadge(
                characters,
                focusCharNom,
                typeof window !== 'undefined' ? (window.roadmapFarmingCategory || 'all') : 'all'
            )
        )}

            <!-- Feuille de Route Quotidienne & Calendrier Hebdomadaire -->
            ${renderDailyFarmingRoadmap(
            characters,
            focusCharNom,
            typeof window !== 'undefined' ? (window.roadmapSelectedFarmingDay || 'today') : 'today',
            typeof window !== 'undefined' ? (window.roadmapFarmingCategory || 'all') : 'all'
        )}

            ${dottedDivider}

            <!-- Proche du Palier Suivant -->
            ${renderNextGradeAdvisor(
            characters,
            focusCharNom,
            typeof window !== 'undefined' ? (window.roadmapNextGradeScope || 'all') : 'all'
        )}

            ${dottedDivider}

            <!-- Optimiseur de Swaps Croisés -->
            ${renderGlobalSwapAdvisor(characters, focusCharNom)}
        `;
    }

    if (activeFamily === 'artifacts') {
        return `
            <!-- Deux colonnes pour Donjons & Synthèse Mystique -->
            <div class="roadmap-split-grid" style="display:grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 400px), 1fr)); gap:40px;">
                <!-- Planificateur de Donjons -->
                ${renderDomainPlanner(characters, focusCharNom, typeof window !== 'undefined' ? (window.roadmapDomainScope || 'priorities') : 'priorities', targetGrade)}

                <!-- Conseiller de Synthèse Mystique -->
                ${renderStrongboxAdvisor(characters, focusCharNom, typeof window !== 'undefined' ? (window.roadmapStrongboxScope || 'priorities') : 'priorities', targetGrade)}
            </div>

            <!-- Conseiller d'Élixir Sanctifiant (Transmutateur) -->
            ${renderElixirCraftAdvisor(
            characters,
            focusCharNom,
            typeof window !== 'undefined' ? (window.roadmapElixirBudget || 'all') : 'all',
            typeof window !== 'undefined' ? (window.roadmapElixirScope || 'all') : 'all'
        )}

            ${dottedDivider}

            <!-- Conseiller de Reroll Global -->
            ${renderRerollAdvisor(
            characters,
            focusCharNom,
            typeof window !== 'undefined' ? (window.roadmapRerollScope || 'all') : 'all'
        )}
        `;
    }

    // Vue d'ensemble (défaut)
    return `
        <!-- Résumé des classements -->
        ${renderRankingsSummary(characters, focusCharNom)}

        ${dottedDivider}

        <!-- Baromètre de Maturité Globale -->
        ${renderMaturityBarometer(characters, focusCharNom)}

        ${dottedDivider}

        <!-- Deux colonnes pour Meilleures & Pires Pièces -->
        <div class="roadmap-split-grid" style="display:grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 400px), 1fr)); gap:40px;">
            <!-- Hall of Fame (Meilleures Pièces) -->
            ${renderBestPiecesShowcase(characters, focusCharNom)}

            <!-- Audit des Maillons Faibles -->
            ${renderWorstPiecesAudit(characters, focusCharNom)}
        </div>

        ${dottedDivider}

        <!-- Equipes Recommandées -->
        ${renderTeamAdvisor(characters, focusCharNom)}
    `;
}

export function renderRoadmapContainer(
    characters,
    focusCharNom = (typeof window !== 'undefined' ? window.roadmapFocusCharNom : null),
    targetGrade = getSavedTargetGrade(),
    activeFamily = getActiveRoadmapFamily()
) {
    if (characters && characters.length > 0) {
        cachedRoadmapCharacters = characters;
    }

    if (!characters || characters.length === 0) {
        return `
            <div style="display:flex; flex-direction:column; align-items:center; justify-content:center; padding:60px 20px; text-align:center;">
                <p style="font-size:16px; color:var(--text-grey);">${t('roadmap.noCharacters')}</p>
            </div>
        `;
    }

    const validActiveFamily = VALID_ROADMAP_FAMILIES.includes(activeFamily) ? activeFamily : DEFAULT_ROADMAP_FAMILY;
    const count = characters.length;
    const dottedDivider = `
        <div style="margin: auto 10px; flex-grow: 1; width: unset; min-width: unset; background: none; border-color: var(--dotted-line); border-style: dashed; border-width: 1px 0 0; display: flex; clear: both;"></div>
    `;

    const activeGradeColor = getGradeColor(targetGrade);
    const activeFocusChar = focusCharNom ? characters.find(c => c.nom === focusCharNom) : null;
    const focusCharHex = (() => {
        if (!activeFocusChar) return null;
        const cfg = activeFocusChar.activeBuild
            ? { ...(activeFocusChar.charConfig || {}), ...activeFocusChar.activeBuild }
            : (activeFocusChar.charConfig || {});
        const skinOverride = (cfg.skins && activeFocusChar.costumeId && cfg.skins[activeFocusChar.costumeId])
            ? cfg.skins[activeFocusChar.costumeId]
            : null;
        const elemKey = (cfg.element || activeFocusChar.element || '').toLowerCase();
        return skinOverride?.color || cfg.color || ELEMENT_COLORS[elemKey] || null;
    })();

    return `
        <div class="roadmap-main-wrapper" style="${focusCharHex ? `--focus-char-hex: ${focusCharHex}; ` : ''}display:flex; flex-direction:column; gap:40px; width:100%; max-width:1400px; margin:0 auto; padding-bottom:8px;">          
            <div class="roadmap-header" style="padding:20px 20px 0 20px; display:flex; flex-direction:column; margin-bottom: -15px;">
                <div style="display:flex; justify-content:space-between; align-items:flex-end; flex-wrap:wrap; gap:8px; border-bottom:1px solid var(--text-primary); padding-bottom:20px;">
                    <div>
                        <h2 style="color:var(--text-primary); font-size:32px; display:flex; align-items:center; gap:10px; font-weight:normal; margin:0 0 5px 0;">
                            ${t('roadmap.page.title')}
                        </h2>
                        <p style="font-size:14px; color:var(--text-grey); margin:0;">
                            ${t('roadmap.page.subtitle', count)}
                        </p>
                    </div>

                    <!-- Sélecteurs : Objectif de Grade + Focus Personnage -->
                    <div class="roadmap-header-controls" style="display:flex; align-items:center; flex-wrap:wrap; gap:14px;">

                    <!-- Sélecteur d'Objectif de Grade -->
                    <div class="roadmap-target-grade-selector-wrapper" style="position:relative; display:flex; align-items:center; gap:8px;">
                        <span style="font-size:11px; color:var(--text-grey); margin-right:2px;">
                            ${t('roadmap.targetGrade.label')}
                        </span>

                        <button data-action="toggle-roadmap-target-grade-dropdown"
                                type="button"
                                class="hover-bg-hover"
                                style="display:inline-flex; align-items:center; gap:6px; height:36px; padding:0 12px; box-sizing:border-box; border-radius:8px; font-size:12px; cursor:pointer; transition:all 0.2s ease; border:1px solid transparent; background:var(--bg-panel); color:var(--text-always-white); box-shadow:none;">
                            <span style="color:${activeGradeColor}; pointer-events:none; white-space:nowrap;">≥ ${targetGrade}</span>
                            <svg class="target-grade-chevron" style="width:14px; height:14px; transition:transform 0.2s ease; margin-left:2px; opacity:0.8; pointer-events:none;" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"></path></svg>
                        </button>

                        <div id="roadmap-target-grade-dropdown-menu" style="display:none; position:absolute; top:calc(100% + 8px); right:0; z-index:50; background:var(--bg-panel, #1a1a1a); border-radius:12px; padding:5px; box-shadow:0 10px 30px rgba(0,0,0,0.8); width:max-content; min-width:300px; backdrop-filter:blur(10px); transform: scale(0.85); transform-origin: top right;">
                            <div style="display:grid; grid-template-columns:repeat(3, minmax(92px, 1fr)); gap:5px; width:100%;">
                                ${TARGET_GRADE_OPTIONS.map(gradeOption => {
        const isSelected = targetGrade === gradeOption;
        const gColor = getGradeColor(gradeOption);
        return `
                                    <div class="char-card ${isSelected ? 'active' : ''}"
                                         data-action="set-roadmap-target-grade"
                                         data-grade="${gradeOption}"
                                         style="margin:0; justify-content:center; padding:8px 10px; min-height:unset; white-space:nowrap;">
                                        <span style="font-size:13px; color:${gColor}; font-weight:normal; pointer-events:none; white-space:nowrap;">≥ ${gradeOption}</span>
                                    </div>
                                    `;
    }).join('')}
                            </div>
                        </div>
                    </div>

                    <!-- Sélecteur de Focus Personnage -->
                    <div class="roadmap-focus-selector-wrapper" style="position:relative; display:flex; align-items:center; gap:8px;">
                    <span style="font-size:11px; color:var(--text-grey); margin-right:2px;">
                        ${t('roadmap.focus.label')}
                    </span>
                    
                    <!-- Trigger Button -->
                    ${(() => {
            const activeChar = characters.find(c => c.nom === focusCharNom);
            if (activeChar) {
                return `
                            <button data-action="toggle-roadmap-focus-dropdown"
                                    type="button"
                                    class="hover-bg-hover roadmap-focus-active"
                                    style="display:inline-flex; align-items:center; gap:6px; height:36px; padding:3px 12px 3px 4px; box-sizing:border-box; border-radius:8px; font-size:12px; cursor:pointer; transition:all 0.2s ease; border:1px solid var(--focus-border); background:var(--focus-bg); color:var(--text-primary); box-shadow:none; backdrop-filter:blur(4px);">
                                <img src="${activeChar.image ? activeChar.image.replace(/_Side_/g, '_').replace(/Side_/g, '') : ''}" alt="${activeChar.nom}" style="width:26px; height:26px; border-radius:6px; object-fit:cover; pointer-events:none;" onerror="this.src='/assets/simulator/icons/icon_unknown.webp'">
                                <span style="white-space:nowrap; pointer-events:none;">${activeChar.nom}</span>
                                <svg class="focus-chevron" style="width:14px; height:14px; transition:transform 0.2s ease; margin-left:4px; opacity:0.6; pointer-events:none;" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"></path></svg>
                            </button>
                            `;
            } else {
                return `
                            <button data-action="toggle-roadmap-focus-dropdown"
                                    type="button"
                                    class="hover-bg-hover"
                                    style="display:inline-flex; align-items:center; gap:6px; height:36px; padding:0 14px; box-sizing:border-box; border-radius:8px; font-size:12px; cursor:pointer; transition:all 0.2s ease; border:1px solid transparent; background: var(--bg-panel); color:var(--text-always-white); box-shadow:none;">
                                <span style="pointer-events:none;">${t('roadmap.focus.all')}</span>
                                <svg class="focus-chevron" style="width:14px; height:14px; transition:transform 0.2s ease; margin-left:4px; opacity:0.8; pointer-events:none;" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"></path></svg>
                            </button>
                            `;
            }
        })()}

                    <!-- Dropdown Menu -->
                    <div id="roadmap-focus-dropdown-menu" style="display:none; position:absolute; top:calc(100% + 8px); right:0; z-index:50; background:var(--bg-panel, #1a1a1a); border-radius:12px; padding:5px; box-shadow:0 10px 30px rgba(0,0,0,0.8); width:max-content; min-width:320px; max-width:480px; max-height:450px; overflow-y:auto; backdrop-filter:blur(10px); transform: scale(0.85); transform-origin: top right;">
                        
                        <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(200px, 1fr)); gap:5px; width:100%;">
                            <!-- Option: Tous les personnages -->
                            <div class="char-card ${!focusCharNom ? 'active' : ''}"
                                 data-action="set-roadmap-focus"
                                 data-char=""
                                 style="margin:0;">
                                <div class="char-card-avatar" style="display:flex; justify-content:center; align-items:center; flex-shrink:0;">
                                    <svg style="width:26px; height:26px; color:var(--text-always-white); opacity:0.8;" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"></path></svg>
                                </div>
                                <div class="char-card-container">
                                    <p class="char-card-name" style="margin:0; font-weight:normal;">${t('roadmap.focus.all')}</p>
                                </div>
                            </div>
                            
                            <!-- Grille des personnages : Vitrine + Séparateur Réserve si persos archivés -->
                            ${(() => {
            const showcaseChars = characters.filter(c => !c.isArchived);
            const archivedChars = characters.filter(c => c.isArchived);

            const renderCard = (c) => {
                const isSelected = focusCharNom === c.nom;
                return `
                                    <div class="char-card ${isSelected ? 'active' : ''}"
                                         data-action="set-roadmap-focus"
                                         data-char="${c.nom}"
                                         title="${c.nom}"
                                         style="margin:0;">
                                        <img src="${c.image}" alt="${c.nom}" class="char-card-avatar" style="object-fit:cover; pointer-events:none;" onerror="this.src='/assets/simulator/icons/icon_unknown.webp'">
                                        <div class="char-card-container">
                                            <p class="char-card-name" style="margin:0; font-weight:normal; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${c.nom}</p>
                                        </div>
                                    </div>
                                `;
            };

            return `
                                ${showcaseChars.map(renderCard).join('')}
                                ${archivedChars.length > 0 ? `
                                    <div style="grid-column: 1 / -1; display:flex; align-items:center; gap:24px; margin: 8px 0 4px 0; padding: 0 4px;">
                                        <div style="flex:1; height:1px; background:var(--text-always-white);"></div>
                                        <span style="font-size:12px; color:var(--text-always-white); letter-spacing:0.8px; font-weight:normal;">
                                            ${t('roadmap.focus.reserveTitle')}
                                        </span>
                                        <div style="flex:1; height:1px; background:var(--text-always-white);"></div>
                                    </div>
                                    ${archivedChars.map(renderCard).join('')}
                                ` : ''}
                            `;
        })()}
                        </div>
                    </div>
                    </div>
                </div>

                <!-- Subheader de navigation par familles -->
                <div class="roadmap-subnav-group" role="tablist" aria-label="${t('roadmap.page.title')}">
                    ${ROADMAP_FAMILIES.map(f => {
            const isSelected = validActiveFamily === f.key;
            return `
                        <button data-action="set-roadmap-family"
                                data-family="${f.key}"
                                type="button"
                                role="tab"
                                aria-selected="${isSelected ? 'true' : 'false'}"
                                class="roadmap-subnav-item ${isSelected ? 'active' : ''}">
                            <span>${t(f.labelKey)}</span>
                        </button>
                        `;
        }).join('')}
                </div>
            </div>

            ${renderRoadmapFamilyContent(characters, focusCharNom, targetGrade, validActiveFamily, dottedDivider)}
            
        </div>
    `;
}

