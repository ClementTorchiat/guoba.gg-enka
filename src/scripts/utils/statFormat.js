// src/scripts/utils/statFormat.js
import { ICON_BASE_PATH, ICON_MAP } from '../icons.js';
import STAT_MAPPING from '../../data/stat_mapping.json';
import rawStatLabels from '../../data/stat_labels.json';
import { t } from '../i18n.js';

export function createIcon(key) {
    const filename = ICON_MAP[key] || ICON_MAP['unknown'];
    return `<img src="${ICON_BASE_PATH}${filename}" class="stat-icon" alt="${key}" decoding="async">`;
}

export function formatValueDisplay(key, val) {
    if (['hp', 'atk', 'def', 'eleMas'].includes(key)) return Math.round(val).toLocaleString();
    return val.toFixed(1) + '%';
}

export function formatStat(propId, value) {
    const statLabels = (typeof window !== 'undefined' && window.STAT_LABELS) ? window.STAT_LABELS : rawStatLabels;
    let key = STAT_MAPPING[propId];
    if (!key && (statLabels[propId] || propId === 'dmgBonus')) key = propId;
    if (!key) return { key: 'unknown', value: value, label: propId, icon: createIcon('unknown') };

    let val = value;
    let isPercent = false;
    if (key.endsWith('_') || ['critRate_', 'critDMG_', 'enerRech_', 'heal_'].includes(key)) {
        isPercent = true;
        if (val < 1.0) val = val * 100;
    }

    const iconHtml = createIcon(key);
    const label = statLabels[key] || t(`stat.${key}`) || key;

    return {
        key,
        value: val,
        label,
        icon: iconHtml,
        isPercent
    };
}
