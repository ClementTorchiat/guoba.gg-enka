// src/scripts/mobileAccordion.js
import { t } from './i18n.js';

const STORAGE_KEY = 'guoba_mobile_open_sections';
export const MOBILE_ACCORDION_KEYS = ['buffs', 's1', 's2', 's3', 's4', 's5', 's6'];

function readOpenSet() {
    if (typeof window === 'undefined' || typeof sessionStorage === 'undefined') {
        return new Set();
    }
    try {
        const raw = sessionStorage.getItem(STORAGE_KEY);
        if (!raw) return new Set();
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
            return new Set(parsed.filter(k => typeof k === 'string'));
        }
    } catch (_) {}
    return new Set();
}

function writeOpenSet(set) {
    if (typeof window === 'undefined' || typeof sessionStorage === 'undefined') return;
    try {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(set)));
    } catch (_) {}
}

export function isMobileSectionOpen(key) {
    return readOpenSet().has(key);
}

export function hasAnyOpenMobileSection() {
    const openSet = readOpenSet();
    if (typeof document !== 'undefined') {
        const sections = document.querySelectorAll('.mobile-accordion-section[data-accordion-key]');
        if (sections.length > 0) {
            return Array.from(sections).some(el => !el.classList.contains('is-collapsed'));
        }
    }
    return openSet.size > 0;
}

export function getToggleAllLabel() {
    return hasAnyOpenMobileSection() ? t('ui.collapseAll') : t('ui.expandAll');
}

export function updateToggleAllButton() {
    if (typeof document === 'undefined') return;
    const btn = document.getElementById('mobile-accordion-toggle-all');
    if (!btn) return;
    btn.textContent = getToggleAllLabel();
}

export function renderAccordionChevron() {
    return `
        <svg class="mobile-accordion-chevron" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <polyline points="6 9 12 15 18 9"></polyline>
        </svg>
    `;
}

export function getMobileAccordionClass(key) {
    return `mobile-accordion-section${isMobileSectionOpen(key) ? '' : ' is-collapsed'}`;
}

export function renderMobileAccordionHeader(headingHtml, isOpen) {
    return `
        <div class="mobile-accordion-header" role="button" tabindex="0" aria-expanded="${isOpen ? 'true' : 'false'}" onclick="if(!event.target.closest('[onmouseenter]')) window.toggleMobileAccordion && window.toggleMobileAccordion(this)" onkeydown="if((event.key==='Enter'||event.key===' ')&&event.target===this){event.preventDefault();window.toggleMobileAccordion&&window.toggleMobileAccordion(this);}">
            ${headingHtml}
            ${renderAccordionChevron()}
        </div>
    `;
}

export function toggleMobileAccordion(triggerOrKey) {
    if (typeof document === 'undefined') return;
    const section = typeof triggerOrKey === 'string'
        ? document.querySelector(`.mobile-accordion-section[data-accordion-key="${triggerOrKey}"]`)
        : triggerOrKey?.closest?.('.mobile-accordion-section');
    if (!section) return;

    const key = section.getAttribute('data-accordion-key');
    if (!key) return;

    const willOpen = section.classList.contains('is-collapsed');
    section.classList.toggle('is-collapsed', !willOpen);

    const header = section.querySelector('.mobile-accordion-header');
    if (header) header.setAttribute('aria-expanded', willOpen ? 'true' : 'false');

    const openSet = readOpenSet();
    if (willOpen) {
        openSet.add(key);
    } else {
        openSet.delete(key);
    }
    writeOpenSet(openSet);
    updateToggleAllButton();
}

export function toggleAllMobileAccordions() {
    if (typeof document === 'undefined') return;
    const sections = Array.from(document.querySelectorAll('.mobile-accordion-section[data-accordion-key]'));
    if (sections.length === 0) return;

    const anyOpen = sections.some(el => !el.classList.contains('is-collapsed'));
    const nextOpen = !anyOpen;
    const openSet = new Set();

    sections.forEach(section => {
        const key = section.getAttribute('data-accordion-key');
        section.classList.toggle('is-collapsed', !nextOpen);
        const header = section.querySelector('.mobile-accordion-header');
        if (header) header.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
        if (nextOpen && key) openSet.add(key);
    });

    writeOpenSet(openSet);
    updateToggleAllButton();
}

if (typeof window !== 'undefined') {
    window.toggleMobileAccordion = toggleMobileAccordion;
    window.toggleAllMobileAccordions = toggleAllMobileAccordions;
}
