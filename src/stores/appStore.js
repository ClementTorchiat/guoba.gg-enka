// src/stores/appStore.js
import { atom, computed } from 'nanostores';

// ── Helpers localStorage sécurisés ──────────────────────────
function readStorage(key) {
    if (typeof localStorage === 'undefined') return null;
    try {
        return localStorage.getItem(key);
    } catch {
        return null;
    }
}

function writeStorage(key, value) {
    if (typeof localStorage === 'undefined') return;
    try {
        localStorage.setItem(key, value);
    } catch (e) {
        console.warn(`Storage write failed for "${key}":`, e);
    }
}

function removeStorage(key) {
    if (typeof localStorage === 'undefined') return;
    try {
        localStorage.removeItem(key);
    } catch { }
}

// ── État global du compte & des données ──────────────────────
export const $userData = atom(null);            // { playerInfo, avatarInfoList, uid }
export const $characterList = atom([]);         // Array de personnages analysés
export const $selectedCharIndex = atom(0);      // Index du personnage sélectionné

// ── Store calculé pour le personnage actuellement affiché ────
export const $selectedCharacter = computed(
    [$characterList, $selectedCharIndex],
    (list, index) => (list && list[index]) ? list[index] : null
);

// ── Paramètres d'affichage et UI ─────────────────────────────
export const $sidebarSort = atom({ column: 'original', direction: 'desc' });
export const $currentLanguage = atom(
    typeof window !== 'undefined' ? (window.GUOBA_LANG || readStorage('guoba_lang') || 'fr') : 'fr'
);
export const $currentTheme = atom(
    typeof window !== 'undefined' ? ((() => { const t = readStorage('guoba_theme'); return ['abyssal', 'sea', 'wish', 'celestia', 'frostmoon'].includes(t) ? t : 'wish'; })()) : 'wish'
);
export const $recentProfiles = atom([]);

// ── Schéma & store de personnalisation de la vitrine ─────────
export const CUSTOMIZATION_SCHEMA = {
    cardDesignMode: { key: 'guoba_custom_card_design', values: ['classic', 'modern'], defaultVal: 'classic', classMap: { modern: 'mode-modern' } },
    styleMode:      { key: 'guoba_custom_style_mode',  values: ['frost', 'transparent'], defaultVal: 'frost', classMap: { transparent: 'mode-transparent' } },
    themeMode:      { key: 'guoba_custom_theme_mode',  values: ['light', 'dark'], defaultVal: 'light', classMap: { dark: 'mode-dark' } },
    bgSplashMode:   { key: 'guoba_custom_bgsplash_mode', values: ['splash', 'no-splash'], defaultVal: 'splash', classMap: { 'no-splash': 'mode-no-bg-splash' } },
    shadowMode:     { key: 'guoba_custom_shadow_mode', values: ['shadow', 'no-shadow', 'glow'], defaultVal: 'shadow', classMap: { 'no-shadow': 'mode-no-shadow', glow: 'mode-glow-shadow' } },
    borderMode:     { key: 'guoba_custom_border_mode', values: ['border', 'no-border'], defaultVal: 'border', classMap: { 'no-border': 'mode-no-border' } },
    cornerMode:     { key: 'guoba_custom_corner_mode', values: ['rounded', 'square'], defaultVal: 'rounded', classMap: { square: 'mode-square-corners' } },
    rarityMode:     { key: 'guoba_custom_rarity_mode', values: ['rarity', 'no-rarity'], defaultVal: 'rarity', classMap: { 'no-rarity': 'mode-no-rarity' } },
    rollDotsMode:   { key: 'guoba_custom_rolldots_mode', values: ['dots', 'no-dots', 'colored'], defaultVal: 'dots', classMap: { 'no-dots': 'mode-no-roll-dots', colored: 'mode-colored-roll-dots' } },
    deadDimMode:    { key: 'guoba_custom_deaddim_mode', values: ['dim', 'no-dim', 'strike'], defaultVal: 'dim', classMap: { 'no-dim': 'mode-no-dead-dim', strike: 'mode-strike-dead-dim' } },
    scoreMode:      { key: 'guoba_custom_score_mode',  values: ['ranking', 'rolls'], defaultVal: 'ranking', classMap: { rolls: 'mode-score-rolls' } },
    artScoreMode:   { key: 'guoba_custom_artscore_mode', values: ['score', 'cv'], defaultVal: 'score', classMap: { cv: 'mode-artifact-cv' } }
};

function createInitialCustomizationState() {
    const existing = (typeof window !== 'undefined' && window.customizationState) ? window.customizationState : {};
    const state = {
        activeHex: existing.activeHex || null,
        customSplashes: existing.customSplashes ? { ...existing.customSplashes } : {},
        customOffsets: existing.customOffsets ? { ...existing.customOffsets } : {},
        customOffsetsY: existing.customOffsetsY ? { ...existing.customOffsetsY } : {},
        customScales: existing.customScales ? { ...existing.customScales } : {}
    };

    for (const [field, cfg] of Object.entries(CUSTOMIZATION_SCHEMA)) {
        const stored = readStorage(cfg.key);
        const candidate = existing[field] ?? stored;
        if (candidate && cfg.values.includes(candidate)) {
            state[field] = candidate;
        } else {
            state[field] = cfg.defaultVal;
        }
    }

    // En mode moderne sans ombre explicitement choisie, le défaut visuel est sans ombre
    if (!existing.shadowMode && !readStorage(CUSTOMIZATION_SCHEMA.shadowMode.key) && state.cardDesignMode === 'modern') {
        state.shadowMode = 'no-shadow';
    }

    return state;
}

export const $showcaseCustomization = atom(createInitialCustomizationState());

function syncWindowCustomizationState(state) {
    if (typeof window !== 'undefined') {
        window.customizationState = state;
    }
}

syncWindowCustomizationState($showcaseCustomization.get());

export function getShowcaseCustomization() {
    return $showcaseCustomization.get();
}

export function setShowcaseMode(field, mode) {
    const cfg = CUSTOMIZATION_SCHEMA[field];
    if (!cfg) return $showcaseCustomization.get();
    const validMode = cfg.values.includes(mode) ? mode : cfg.defaultVal;
    writeStorage(cfg.key, validMode);
    const nextState = { ...$showcaseCustomization.get(), [field]: validMode };
    $showcaseCustomization.set(nextState);
    syncWindowCustomizationState(nextState);
    return nextState;
}

export function setShowcaseHex(hex) {
    const nextState = { ...$showcaseCustomization.get(), activeHex: hex || null };
    $showcaseCustomization.set(nextState);
    syncWindowCustomizationState(nextState);
    return nextState;
}

export function getShowcaseModeFlags() {
    const st = $showcaseCustomization.get();
    const isModern = st.cardDesignMode === 'modern';
    const isTransparent = st.styleMode === 'transparent';
    const isDark = st.themeMode === 'dark';
    const hasNoBgSplash = st.bgSplashMode === 'no-splash';
    const shadowMode = (st.shadowMode === 'no-shadow' || st.shadowMode === 'glow' || st.shadowMode === 'shadow')
        ? st.shadowMode
        : (isModern ? 'no-shadow' : 'shadow');
    const hasNoShadow = shadowMode === 'no-shadow';
    const isGlowShadow = shadowMode === 'glow';
    const hasNoBorder = st.borderMode === 'no-border';
    const isSquareCorners = st.cornerMode === 'square';
    const hasNoRarity = st.rarityMode === 'no-rarity';
    const rollDotsMode = st.rollDotsMode || 'dots';
    const hasNoRollDots = rollDotsMode === 'no-dots';
    const isRollDotsColored = rollDotsMode === 'colored';
    const deadDimMode = (st.deadDimMode === 'no-dim' || st.deadDimMode === 'strike') ? st.deadDimMode : 'dim';
    const hasNoDeadDim = deadDimMode === 'no-dim';
    const isDeadDimStrike = deadDimMode === 'strike';
    const isScoreRolls = st.scoreMode === 'rolls';
    const isArtifactCv = st.artScoreMode === 'cv';

    const modeClasses =
        `${isModern ? ' mode-modern' : ''}` +
        `${isTransparent ? ' mode-transparent' : ''}` +
        `${isDark ? ' mode-dark' : ''}` +
        `${hasNoBgSplash ? ' mode-no-bg-splash' : ''}` +
        `${hasNoShadow ? ' mode-no-shadow' : ''}` +
        `${isGlowShadow ? ' mode-glow-shadow' : ''}` +
        `${hasNoBorder ? ' mode-no-border' : ''}` +
        `${isSquareCorners ? ' mode-square-corners' : ''}` +
        `${hasNoRarity ? ' mode-no-rarity' : ''}` +
        `${hasNoRollDots ? ' mode-no-roll-dots' : ''}` +
        `${isRollDotsColored ? ' mode-colored-roll-dots' : ''}` +
        `${hasNoDeadDim ? ' mode-no-dead-dim' : ''}` +
        `${isDeadDimStrike ? ' mode-strike-dead-dim' : ''}` +
        `${isScoreRolls ? ' mode-score-rolls' : ''}` +
        `${isArtifactCv ? ' mode-artifact-cv' : ''}`;

    return {
        isModern,
        isTransparent,
        isDark,
        hasNoBgSplash,
        shadowMode,
        hasNoShadow,
        isGlowShadow,
        hasNoBorder,
        isSquareCorners,
        hasNoRarity,
        rollDotsMode,
        hasNoRollDots,
        isRollDotsColored,
        deadDimMode,
        hasNoDeadDim,
        isDeadDimStrike,
        isScoreRolls,
        isArtifactCv,
        modeClasses
    };
}

const PORTRAIT_FIELD_CONFIG = {
    offsetX: { mapKey: 'customOffsets', storagePrefix: 'guoba_custom_offset_', min: -200, max: 200, fallback: -35 },
    offsetY: { mapKey: 'customOffsetsY', storagePrefix: 'guoba_custom_offset_y_', min: -200, max: 200, fallback: 0 },
    scale:   { mapKey: 'customScales', storagePrefix: 'guoba_custom_scale_', min: 20, max: 300, fallback: 100 }
};

export function getPortraitCustomization(charKey, defaultOffsetX = -35) {
    const st = $showcaseCustomization.get();
    const readNum = (type, fallback) => {
        const cfg = PORTRAIT_FIELD_CONFIG[type];
        const inMem = st[cfg.mapKey]?.[charKey];
        if (typeof inMem === 'number' && !isNaN(inMem)) return inMem;
        const stored = readStorage(cfg.storagePrefix + charKey);
        if (stored !== null) {
            const parsed = Number(stored);
            if (!isNaN(parsed)) return parsed;
        }
        return fallback;
    };

    const customSplash = st.customSplashes?.[charKey] || readStorage('guoba_custom_splash_' + charKey) || null;
    return {
        offsetX: readNum('offsetX', typeof defaultOffsetX === 'number' ? defaultOffsetX : -35),
        offsetY: readNum('offsetY', 0),
        scale: readNum('scale', 100),
        customSplash
    };
}

export function setPortraitValue(type, charKey, rawValue) {
    const cfg = PORTRAIT_FIELD_CONFIG[type];
    if (!cfg || !charKey) return null;
    let next = Math.round(rawValue * 10) / 10;
    next = Math.max(cfg.min, Math.min(cfg.max, next));

    const st = $showcaseCustomization.get();
    const nextMap = { ...(st[cfg.mapKey] || {}), [charKey]: next };
    const nextState = { ...st, [cfg.mapKey]: nextMap };
    $showcaseCustomization.set(nextState);
    syncWindowCustomizationState(nextState);
    writeStorage(cfg.storagePrefix + charKey, next.toString());
    return next;
}

export function resetPortraitValue(type, charKey) {
    const cfg = PORTRAIT_FIELD_CONFIG[type];
    if (!cfg || !charKey) return;
    const st = $showcaseCustomization.get();
    const nextMap = { ...(st[cfg.mapKey] || {}) };
    delete nextMap[charKey];
    const nextState = { ...st, [cfg.mapKey]: nextMap };
    $showcaseCustomization.set(nextState);
    syncWindowCustomizationState(nextState);
    removeStorage(cfg.storagePrefix + charKey);
}

export function setPortraitSplash(charKey, dataUrl) {
    if (!charKey) return;
    const st = $showcaseCustomization.get();
    const nextSplashes = { ...(st.customSplashes || {}), [charKey]: dataUrl };
    const nextState = { ...st, customSplashes: nextSplashes };
    $showcaseCustomization.set(nextState);
    syncWindowCustomizationState(nextState);
    writeStorage('guoba_custom_splash_' + charKey, dataUrl);
}

export function resetPortraitAll(charKey) {
    if (!charKey) return;
    const st = $showcaseCustomization.get();
    const nextState = {
        ...st,
        customSplashes: { ...(st.customSplashes || {}) },
        customOffsets: { ...(st.customOffsets || {}) },
        customOffsetsY: { ...(st.customOffsetsY || {}) },
        customScales: { ...(st.customScales || {}) }
    };
    delete nextState.customSplashes[charKey];
    delete nextState.customOffsets[charKey];
    delete nextState.customOffsetsY[charKey];
    delete nextState.customScales[charKey];
    $showcaseCustomization.set(nextState);
    syncWindowCustomizationState(nextState);

    removeStorage('guoba_custom_splash_' + charKey);
    removeStorage('guoba_custom_offset_' + charKey);
    removeStorage('guoba_custom_offset_y_' + charKey);
    removeStorage('guoba_custom_scale_' + charKey);
}

// ── Préférences de la Revue de compte (Roadmap) ──────────────
export const ROADMAP_FAMILY_STORAGE_KEY = 'guoba_roadmap_active_family';
export const DEFAULT_ROADMAP_FAMILY = 'overview';
export const VALID_ROADMAP_FAMILIES = ['overview', 'action-plan', 'artifacts'];

export const TARGET_GRADE_STORAGE_KEY = 'guoba_roadmap_target_grade';
export const TARGET_GRADE_OPTIONS = ['A', 'A+', 'S', 'S+', 'SS', 'SS+', 'SSS', 'SSS+', 'WTF', 'WTF+', 'ARCHON'];
export const DEFAULT_TARGET_GRADE = 'A+';

export const ROADMAP_FOCUS_STORAGE_KEY = 'guoba_roadmap_focus_char';

function readInitialRoadmapFamily() {
    const winVal = typeof window !== 'undefined' ? window.roadmapActiveFamily : null;
    if (winVal && VALID_ROADMAP_FAMILIES.includes(winVal)) return winVal;
    const stored = readStorage(ROADMAP_FAMILY_STORAGE_KEY);
    return (stored && VALID_ROADMAP_FAMILIES.includes(stored)) ? stored : DEFAULT_ROADMAP_FAMILY;
}

function readInitialRoadmapTargetGrade() {
    const winVal = typeof window !== 'undefined' ? window.roadmapTargetGrade : null;
    if (winVal && TARGET_GRADE_OPTIONS.includes(winVal)) return winVal;
    const stored = readStorage(TARGET_GRADE_STORAGE_KEY);
    return (stored && TARGET_GRADE_OPTIONS.includes(stored)) ? stored : DEFAULT_TARGET_GRADE;
}

function readInitialRoadmapFocusChar() {
    const winVal = typeof window !== 'undefined' ? window.roadmapFocusCharNom : null;
    if (winVal) return winVal;
    return readStorage(ROADMAP_FOCUS_STORAGE_KEY) || null;
}

export const $roadmapFamily = atom(readInitialRoadmapFamily());
export const $roadmapTargetGrade = atom(readInitialRoadmapTargetGrade());
export const $roadmapFocusChar = atom(readInitialRoadmapFocusChar());

if (typeof window !== 'undefined') {
    window.roadmapActiveFamily = $roadmapFamily.get();
    window.roadmapTargetGrade = $roadmapTargetGrade.get();
    window.roadmapFocusCharNom = $roadmapFocusChar.get();
}

export function getRoadmapFamily() {
    if (typeof window !== 'undefined' && window.roadmapActiveFamily && VALID_ROADMAP_FAMILIES.includes(window.roadmapActiveFamily)) {
        return window.roadmapActiveFamily;
    }
    return $roadmapFamily.get();
}

export function setRoadmapFamilyState(family) {
    const valid = VALID_ROADMAP_FAMILIES.includes(family) ? family : DEFAULT_ROADMAP_FAMILY;
    $roadmapFamily.set(valid);
    if (typeof window !== 'undefined') window.roadmapActiveFamily = valid;
    writeStorage(ROADMAP_FAMILY_STORAGE_KEY, valid);
    return valid;
}

export function getRoadmapTargetGrade() {
    if (typeof window !== 'undefined' && window.roadmapTargetGrade && TARGET_GRADE_OPTIONS.includes(window.roadmapTargetGrade)) {
        return window.roadmapTargetGrade;
    }
    return $roadmapTargetGrade.get();
}

export function setRoadmapTargetGradeState(grade) {
    const valid = TARGET_GRADE_OPTIONS.includes(grade) ? grade : DEFAULT_TARGET_GRADE;
    $roadmapTargetGrade.set(valid);
    if (typeof window !== 'undefined') window.roadmapTargetGrade = valid;
    writeStorage(TARGET_GRADE_STORAGE_KEY, valid);
    return valid;
}

export function getRoadmapFocusChar() {
    if (typeof window !== 'undefined' && window.roadmapFocusCharNom !== undefined) {
        return window.roadmapFocusCharNom;
    }
    return $roadmapFocusChar.get();
}

export function setRoadmapFocusCharState(charNom) {
    const next = charNom || null;
    $roadmapFocusChar.set(next);
    if (typeof window !== 'undefined') window.roadmapFocusCharNom = next;
    if (next) writeStorage(ROADMAP_FOCUS_STORAGE_KEY, next);
    else removeStorage(ROADMAP_FOCUS_STORAGE_KEY);
    return next;
}

// ── Préférences de Reroll (Poussière d'illumination) ─────────
export const REROLL_TIER_STORAGE_KEY = 'guoba_reroll_guaranteed_tier';
export const VALID_REROLL_TIERS = [2, 3, 4];
export const DEFAULT_REROLL_TIER = 2;

export const ROADMAP_REROLL_BUDGET_KEY = 'guoba_roadmap_reroll_budget';
export const VALID_REROLL_BUDGETS = ['all', '1', '2'];

export const ROADMAP_REROLL_SORT_KEY = 'guoba_roadmap_reroll_sort';
export const VALID_REROLL_SORTS = ['roi', 'gain', 'safety'];

export const ROADMAP_ELIXIR_SORT_KEY = 'guoba_roadmap_elixir_sort';
export const VALID_ELIXIR_SORTS = ['roi', 'gain', 'safety'];

export const ADVICE_PRIORITIES_SORT_KEY = 'guoba_advice_priorities_sort';
export const VALID_ADVICE_PRIORITIES_SORTS = ['roi', 'score'];

function readInitialRerollTier() {
    const stored = parseInt(readStorage(REROLL_TIER_STORAGE_KEY), 10);
    return VALID_REROLL_TIERS.includes(stored) ? stored : DEFAULT_REROLL_TIER;
}

export const $rerollGuaranteedTier = atom(readInitialRerollTier());
export const $roadmapRerollBudget = atom(
    VALID_REROLL_BUDGETS.includes(readStorage(ROADMAP_REROLL_BUDGET_KEY)) ? readStorage(ROADMAP_REROLL_BUDGET_KEY) : 'all'
);
export const $roadmapRerollSort = atom(
    VALID_REROLL_SORTS.includes(readStorage(ROADMAP_REROLL_SORT_KEY)) ? readStorage(ROADMAP_REROLL_SORT_KEY) : 'roi'
);
export const $roadmapElixirSort = atom(
    VALID_ELIXIR_SORTS.includes(readStorage(ROADMAP_ELIXIR_SORT_KEY)) ? readStorage(ROADMAP_ELIXIR_SORT_KEY) : 'roi'
);
export const $advicePrioritiesSort = atom(
    VALID_ADVICE_PRIORITIES_SORTS.includes(readStorage(ADVICE_PRIORITIES_SORT_KEY)) ? readStorage(ADVICE_PRIORITIES_SORT_KEY) : 'roi'
);

export function getRerollGuaranteedTier() {
    return $rerollGuaranteedTier.get();
}

export function setRerollGuaranteedTier(tier) {
    const parsed = parseInt(tier, 10);
    const valid = VALID_REROLL_TIERS.includes(parsed) ? parsed : DEFAULT_REROLL_TIER;
    $rerollGuaranteedTier.set(valid);
    writeStorage(REROLL_TIER_STORAGE_KEY, String(valid));
    return valid;
}

export function getRoadmapRerollBudget() {
    if (typeof window !== 'undefined' && window.roadmapRerollBudget && VALID_REROLL_BUDGETS.includes(String(window.roadmapRerollBudget))) {
        return String(window.roadmapRerollBudget);
    }
    return $roadmapRerollBudget.get();
}

export function setRoadmapRerollBudget(budget) {
    const str = String(budget);
    const valid = VALID_REROLL_BUDGETS.includes(str) ? str : 'all';
    $roadmapRerollBudget.set(valid);
    if (typeof window !== 'undefined') window.roadmapRerollBudget = valid;
    writeStorage(ROADMAP_REROLL_BUDGET_KEY, valid);
    return valid;
}

export function getRoadmapRerollSort() {
    if (typeof window !== 'undefined' && window.roadmapRerollSort && VALID_REROLL_SORTS.includes(String(window.roadmapRerollSort))) {
        return String(window.roadmapRerollSort);
    }
    return $roadmapRerollSort.get();
}

export function setRoadmapRerollSort(sort) {
    const str = String(sort);
    const valid = VALID_REROLL_SORTS.includes(str) ? str : 'roi';
    $roadmapRerollSort.set(valid);
    if (typeof window !== 'undefined') window.roadmapRerollSort = valid;
    writeStorage(ROADMAP_REROLL_SORT_KEY, valid);
    return valid;
}

export function getRoadmapElixirSort() {
    if (typeof window !== 'undefined' && window.roadmapElixirSort && VALID_ELIXIR_SORTS.includes(String(window.roadmapElixirSort))) {
        return String(window.roadmapElixirSort);
    }
    return $roadmapElixirSort.get();
}

export function setRoadmapElixirSort(sort) {
    const str = String(sort);
    const valid = VALID_ELIXIR_SORTS.includes(str) ? str : 'roi';
    $roadmapElixirSort.set(valid);
    if (typeof window !== 'undefined') window.roadmapElixirSort = valid;
    writeStorage(ROADMAP_ELIXIR_SORT_KEY, valid);
    return valid;
}

export function getAdvicePrioritiesSort() {
    if (typeof window !== 'undefined' && window.advicePrioritiesSort && VALID_ADVICE_PRIORITIES_SORTS.includes(String(window.advicePrioritiesSort))) {
        return String(window.advicePrioritiesSort);
    }
    return $advicePrioritiesSort.get();
}

export function setAdvicePrioritiesSort(sort) {
    const str = String(sort);
    const valid = VALID_ADVICE_PRIORITIES_SORTS.includes(str) ? str : 'roi';
    $advicePrioritiesSort.set(valid);
    if (typeof window !== 'undefined') window.advicePrioritiesSort = valid;
    writeStorage(ADVICE_PRIORITIES_SORT_KEY, valid);
    return valid;
}

if (typeof window !== 'undefined') {
    window.roadmapRerollBudget = $roadmapRerollBudget.get();
    window.roadmapRerollSort = $roadmapRerollSort.get();
    window.roadmapElixirSort = $roadmapElixirSort.get();
    window.advicePrioritiesSort = $advicePrioritiesSort.get();
}

// ── Actions de mise à jour ───────────────────────────────────

export function setUserData(data, uid) {
    $userData.set({ ...data, uid });
}

export function setCharacterList(list) {
    $characterList.set(list);
}

export function selectCharacter(index) {
    const list = $characterList.get();
    if (index >= 0 && index < list.length) {
        $selectedCharIndex.set(index);
    }
}

export function updateCharacter(index, updater) {
    const list = [...$characterList.get()];
    if (list[index]) {
        list[index] = typeof updater === 'function' ? updater(list[index]) : { ...list[index], ...updater };
        $characterList.set(list);
    }
}

export function setSidebarSort(column) {
    const current = $sidebarSort.get();
    if (current.column === column) {
        $sidebarSort.set({
            column,
            direction: current.direction === 'desc' ? 'asc' : 'desc'
        });
    } else {
        $sidebarSort.set({
            column,
            direction: column === 'name' ? 'asc' : 'desc'
        });
    }
}

// Export sur window pour rétrocompatibilité
if (typeof window !== 'undefined') {
    window.$guobaStore = {
        $userData,
        $characterList,
        $selectedCharIndex,
        $selectedCharacter,
        $sidebarSort,
        $currentLanguage,
        $currentTheme,
        $recentProfiles,
        $showcaseCustomization,
        $roadmapFamily,
        $roadmapTargetGrade,
        $roadmapFocusChar,
        $rerollGuaranteedTier,
        $roadmapRerollBudget,
        selectCharacter,
        setSidebarSort,
        updateCharacter,
        setShowcaseMode,
        getShowcaseModeFlags,
        setRoadmapFamilyState,
        setRoadmapTargetGradeState,
        setRoadmapFocusCharState,
        getRerollGuaranteedTier,
        setRerollGuaranteedTier,
        getRoadmapRerollBudget,
        setRoadmapRerollBudget
    };
}
