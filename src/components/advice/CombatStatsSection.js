// src/components/advice/CombatStatsSection.js
import { t } from '../../scripts/i18n.js';
import { renderCritAdvice } from './CritAdvice.js';
import { renderERAdvice } from './ERAdvice.js';
import { renderRollDistributionAdvice } from './RollDistributionAdvice.js';
import { renderOffPieceAdvice } from './OffPieceAdvice.js';
import { isMobileSectionOpen, getMobileAccordionClass, renderMobileAccordionHeader } from '../../scripts/mobileAccordion.js';

export function renderCombatStatsAdviceCards(p, config) {
    const b = p.buffedStats || p.stats || { cr: 5, cd: 50, er: 100 };
    return `
        ${renderCritAdvice(b, config, p)}
        ${renderERAdvice(p, b)}
        ${renderRollDistributionAdvice(p, config)}
        ${renderOffPieceAdvice(p)}
    `;
}

export function renderCombatStatsSection(p, config) {
    const isOpen = isMobileSectionOpen('s2');
    const headingHtml = `
            <h3 style="color:var(--text-primary); font-size:24px; margin-bottom: 12px; display: flex; align-items: center; gap: 10px; font-weight: normal;">
                <svg width="1em" height="1em" fill="var(--text-always-white)" aria-hidden="true" style="margin-bottom: 4px;" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 749.25 721.43">
                  <path d="M743.17,42.66c-7.94-29.87-21.11-39.99-25.59-42.66H171.87c10.13,33.12,26.62,115.66-5.37,242.29-16.64,65.87-32.06,97.84-44.45,123.53-17.95,37.23-31.08,64.44-36.55,176.91,6.76,.91,13.9,1.97,21.46,3.09,40.26,5.98,95.4,14.17,167.05,9.63,37.38-2.37,73.01-5.1,107.47-7.75,80.43-6.17,144.07-11.06,188.15-8.64,27.61,1.52,47.55,5.89,59.12,14.62,39.6,29.85,33.77,58.95,29.91,78.21-.26,1.3-.52,2.58-.75,3.83-1.11,5.86-6.24,10.11-12.19,10.11l-95.41-.76c.34,1.76,.74,3.5,1.22,5.24,7.28,26.9,30.02,51.44,54.79,58.36,13.17,3.68,32.57,3.87,50.82-15.64,7.21-12.99,9.83-36.14,11.46-66.23,.3-5.45,.56-11.13,.81-17.02,.22-5.17,.43-10.5,.65-15.99,2.92-73.49,7.34-184.54,48.54-323.83,20.42-69.05,41.26-164.53,24.56-227.32Zm-516.67,7.4c1.33-1.21,3.06-1.88,4.86-1.88h129.05c5.5,0,10.53,3.44,12.52,8.57,2.15,5.55,.39,11.83-4.6,16.39-1.33,1.21-3.06,1.88-4.86,1.88H234.42c-5.5,0-10.53-3.44-12.52-8.57-2.15-5.55-.39-11.83,4.6-16.39Zm55.36,158.86c-1.33,1.21-3.06,1.88-4.86,1.88h-39.54c-5.5,0-10.53-3.44-12.52-8.57-2.15-5.55-.39-11.83,4.6-16.39,1.33-1.21,3.06-1.88,4.86-1.88h39.54c5.5,0,10.53,3.44,12.52,8.57,2.15,5.55,.39,11.83-4.6,16.39Zm89.52-67.89c-1.33,1.21-3.06,1.88-4.86,1.88H237.47c-5.5,0-10.53-3.44-12.52-8.57-2.15-5.55-.39-11.83,4.6-16.39,1.33-1.21,3.06-1.88,4.86-1.88h129.05c5.5,0,10.53,3.44,12.52,8.57,2.15,5.55,.39,11.83-4.6,16.39Zm143.32-.71c-1.34,1.65-3.31,2.6-5.41,2.6h-95.3c-4.25,0-8.15-2.63-10.17-6.87-2.6-5.46-1.62-12.28,2.5-17.37,1.34-1.65,3.31-2.6,5.41-2.6h95.3c4.25,0,8.15,2.63,10.17,6.87,2.6,5.46,1.62,12.28-2.5,17.37Z"/>
                  <path d="M527.21,649.43c-.19-.99-.33-1.98-.48-2.96-.8-5.09-1.14-10.18-1.03-15.27,.43-20.33,7.99-40.55,22.37-59.33,2.7-3.52,5.45-6.75,8.14-9.67-3.49-.07-7.1-.11-10.82-.11-43.62-.03-101.93,4.44-162.11,9.06-34.53,2.65-70.24,5.39-107.78,7.77-15.63,.99-30.47,1.39-44.57,1.36-52.73-.11-94.83-6.36-127.43-11.2-58.51-8.69-79.45-10.43-93.2,14.53-16.55,30.03-9.54,58.76-3.89,73.21,9.61,24.58,26.4,39.91,37.93,43.75,9.9,3.3,64.49-.1,117.28-3.39,57.26-3.56,126.26-7.86,188.79-7.86,50.41,0,96.61,2.79,129.11,11,46.57,11.76,76.33,18.77,98.1,21.11-24.99-15.3-44.79-42.66-50.41-72.01Z"/>
                  <path d="M363.47,68.49c.17,0,.33-.06,.46-.18-.12,.11-.29,.18-.46,.18Z"/>
                  <path d="M614.61,572.46c-5.11-3.85-14.12-6.46-26.19-8.1-7.79,6.06-32.71,27.48-38.18,57.2l86.36,.69c2.86-15.61,3.12-30.86-21.99-49.79Z"/>
                </svg>
                ${t('analysis.s2.title')}
            </h3>`;

    return `
        <div class="${getMobileAccordionClass('s2')}" data-accordion-key="s2">
            ${renderMobileAccordionHeader(headingHtml, isOpen)}
            <div class="mobile-accordion-body">
            <p class="mobile-accordion-desc" style="border-left: 3px solid var(--text-grey); padding-left: 12px; color: var(--text-grey); font-size: 16px; margin-bottom: 24px;">${t('analysis.s2.desc')}</p>
            
            <div id="combat-stats-advice-cards" class="advice-grid-4" style="display:grid; grid-template-columns: repeat(4, 1fr); gap:20px; align-items:stretch;">
                ${renderCombatStatsAdviceCards(p, config)}
            </div>
            </div>
        </div>
    `;
}
