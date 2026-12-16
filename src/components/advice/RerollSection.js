// src/components/advice/RerollSection.js
import { t } from '../../scripts/i18n.js';
import { calculateRerollMetrics, getDustSvg, renderRerollTierSelector, renderMathInfoTooltipIcon, renderLockedSubstatsBadges } from './RerollAdvice.js';
import { $selectedCharacter, getRerollGuaranteedTier, setRerollGuaranteedTier } from '../../stores/appStore.js';
import { isMobileSectionOpen, getMobileAccordionClass, renderMobileAccordionHeader } from '../../scripts/mobileAccordion.js';

function renderRerollCardsHtml(persoObj, config, tier) {
    if (!persoObj || !persoObj.artefacts) return '';

    return persoObj.artefacts.map(art => {
        const metrics = calculateRerollMetrics(art, config, tier);
        if (!metrics) return '';

        const pieceName = t('artifact.' + art.type);
        const isApplicable = (art.stars || 5) >= 5 && (art.level || 0) >= 20;
        const deltaStr = isApplicable && metrics.targetSubs.length > 0
            ? t('analysis.s6.expectedDelta', metrics.expectedDeltaScore100)
            : '';

        return `
            <div style="width: 100%; min-width: 0; box-sizing: border-box; background:var(--bg-panel); padding:12px; border-radius:8px; border-left: 3px solid ${metrics.badge.color}; display:flex; flex-direction:column; justify-content:space-between;">
                <div style="min-width:0;">
                    <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:10px; min-width:0;">
                        <div style="display:flex; align-items:center; gap:10px; min-width:0; flex:1;">
                            <img src="${art.icon}" style="width:42px; height:42px; border-radius:8px; background-color: var(--shadow-subtle); flex-shrink:0;" alt="">
                            <div style="display:flex; flex-direction:column; justify-content:center; gap: 3px; min-width:0; flex:1;">
                                <p style="font-size:12px; color:var(--text-primary); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; margin:0;">
                                    ${pieceName}
                                </p>
                                <p style="font-size:12px; color:${art.grade?.color || 'var(--text-primary)'}; opacity:0.9; margin:0; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                                    ${art.score} (${art.grade?.letter || '?'})
                                </p>
                            </div>
                        </div>
                        <span title="${t('roadmap.reroll.costLabel', metrics.dustCost)}" style="display:inline-flex; align-items:center; gap:3px; padding:2px 6px; border-radius:999px; font-size:10px; color:var(--text-grey); background:var(--shadow-subtle); flex-shrink:0;">
                            ${metrics.dustCost}${getDustSvg(10)}
                        </span>
                    </div>

                    ${isApplicable && metrics.targetSubs.length > 0 ? `
                        <div style="display:flex; flex-direction:column; gap:4px; background:var(--shadow-subtle); padding:6px 8px; border-radius:6px; margin-bottom:10px;">
                            <span style="color:var(--text-grey); font-size:10px;">${t('roadmap.reroll.lockSubstats')}</span>
                            ${renderLockedSubstatsBadges(metrics.targetSubs, { wrap: true })}
                        </div>
                    ` : ''}

                    <div style="margin-bottom:8px;">
                        <div style="display:flex; justify-content:space-between; font-size:12px; color:var(--text-grey); margin-bottom: 4px;">
                            <p style="margin:0;">${t('analysis.s6.gainPotential')}</p>
                            <p style="color:${metrics.upgradeChance >= 55 ? 'var(--status-success)' : 'var(--text-primary)'}; margin:0;">${metrics.upgradeChance}%</p>
                        </div>
                        <div style="width:100%; height:4px; background:var(--bg-track); border-radius:2px;">
                            <div style="width:${metrics.upgradeChance}%; height:100%; background:linear-gradient(90deg, #3b82f6, var(--status-success)); border-radius:2px;"></div>
                        </div>
                    </div>

                    <div style="margin-bottom:8px;">
                        <div style="display:flex; justify-content:space-between; font-size:12px; color:var(--text-grey); margin-bottom: 4px;">
                            <p style="margin:0;">${t('analysis.s6.lossRisk')}</p>
                            <p style="color:${metrics.regressionRisk >= 60 ? 'var(--status-danger)' : 'var(--text-primary)'}; margin:0;">${metrics.regressionRisk}%</p>
                        </div>
                        <div style="width:100%; height:4px; background:var(--bg-track); border-radius:2px;">
                            <div style="width:${metrics.regressionRisk}%; height:100%; background:linear-gradient(90deg, var(--status-warning), var(--status-danger)); border-radius:2px;"></div>
                        </div>
                    </div>
                    ${deltaStr ? `<p style="font-size:11px; color:${metrics.expectedDeltaScore100 > 0 ? 'var(--status-success)' : 'var(--text-grey)'}; margin:0 0 10px 0; text-align:right;">${deltaStr}</p>` : '<div style="margin-bottom:10px;"></div>'}
                </div>

                <p style="text-align:center; background:${metrics.badge.bg || 'var(--status-neutral-bg)'}; color:${metrics.badge.color}; padding:4px; border-radius:4px; font-size:12px; border:1px solid color-mix(in srgb, ${metrics.badge.color} 30%, transparent); margin:0;">
                    ${metrics.badge.text}
                </p>
            </div>
        `;
    }).join('');
}

function renderRerollInnerHtml(persoObj, config, tier) {
    const rerollCards = renderRerollCardsHtml(persoObj, config, tier);
    const isOpen = isMobileSectionOpen('s6');
    const headingHtml = `
                <h3 style="color:var(--text-primary); font-size:24px; margin-bottom: 12px; display: flex; align-items: center; gap: 10px; font-weight: normal;">
                    <svg width="1em" height="1em" fill="var(--text-always-white)" aria-hidden="true" style="margin-bottom: 4px;" viewBox="0 0 182 171" xmlns="http://www.w3.org/2000/svg">
                        <g clip-path="url(#clip0_976_912)">
                        <path d="M13.0645 1.08594C23.3112 1.84257 29.7244 6.67809 33.6514 11.5215C37.2843 16.0024 38.7966 20.5009 39.1836 21.8076L39.2832 22.1631L40.9121 28.5283L42.8799 28.3301L43.21 21.7598V21.7559C43.2204 21.5271 43.339 19.0575 43.2441 15.9238C43.1672 13.3828 42.9482 10.3437 42.3955 7.69531C46.6228 8.93647 54.0464 11.3693 61.0088 14.9092C65.0046 16.9408 68.8092 19.3177 71.7646 22.0146C74.7256 24.7168 76.7615 27.6732 77.3682 30.8574L78.7676 38.1934L81.9287 29.1182C85.7723 32.3671 93.9013 40.8642 96.4238 56.291C96.4467 56.4476 96.4673 56.6058 96.4893 56.7715C96.5113 56.9379 96.5348 57.1133 96.5605 57.2891C96.6389 57.8472 96.7079 58.4259 96.7783 59.0098L98.7217 59.1992C99.2843 57.4711 99.9174 55.4264 100.408 53.625C100.623 52.8382 100.81 52.0894 100.955 51.4297C102.731 53.3484 105.099 56.2924 107.618 59.6094C110.739 63.719 114.038 68.3291 116.631 72.0908C115.723 76.1862 114.917 80.8624 114.626 85.4873C112.677 84.6836 109.724 83.3589 106.271 81.4678C105.651 78.2197 103.091 76.1876 100.501 74.9414C97.9073 73.6937 95.0668 73.1216 93.4268 72.8721C93.3371 72.8005 93.2438 72.7286 93.1465 72.6484L93.1455 72.6475L91.0156 70.8975L91.0146 70.8965L89.9336 70.0088C88.6877 68.7667 87.0647 67.3076 85.1562 65.6924L84.3115 64.9824C75.1109 57.3026 59.8493 46.2576 46.9131 37.1494C40.4398 32.5917 34.5393 28.5129 30.2578 25.5732C28.1173 24.1036 26.381 22.9183 25.1797 22.1006C24.5791 21.6918 24.1118 21.3741 23.7949 21.1592C23.6369 21.052 23.5159 20.9701 23.4346 20.915C23.394 20.8876 23.3624 20.8665 23.3418 20.8525L23.3125 20.833L23.3105 20.8311L22.1455 22.4561L88.3945 72.793L88.457 72.8809L88.4619 72.8877L90.2393 75.3359L90.2402 75.3379C90.2503 75.3531 90.2602 75.3663 90.2656 75.374C90.2768 75.3897 90.2892 75.4068 90.2988 75.4199C90.3223 75.4518 90.3436 75.4806 90.3779 75.5273C90.4134 75.5757 90.4559 75.6372 90.5068 75.709C90.6837 77.2338 91.124 79.7677 92.207 82.1768C93.302 84.6124 95.1208 87.058 98.1123 88.0684C99.1693 90.1136 100.086 92.1465 100.693 93.9844C94.8014 94.2342 79.9421 95.098 70.8896 97.666C66.0998 95.3933 60.4951 91.5634 56.5264 88.6699L54.8984 87.4688C54.2511 86.9808 53.6759 86.5437 53.2012 86.1777C53.0973 86.0975 52.9979 86.0193 52.9023 85.9453L53.9717 85.2881L51.6494 84.7188C46.1424 83.3681 42.4466 80.6943 40.1006 78.2803C40.8642 78.483 41.661 78.6631 42.4668 78.7969C44.5377 79.1407 46.7817 79.206 48.6934 78.5098C50.4506 77.8696 51.745 76.6799 52.4785 74.9883C53.3563 72.9643 52.8298 71.3891 52.1621 70.4385C51.1464 68.9784 49.238 68.147 47.3037 67.6416C46.0379 67.3109 44.6611 67.0957 43.3135 66.958C44.0461 66.0672 44.55 65.1531 44.8916 64.3672C45.1713 63.7236 45.3462 63.1583 45.4521 62.749C45.5052 62.5442 45.5412 62.3771 45.5645 62.2578C45.5761 62.1982 45.585 62.1501 45.5908 62.1152C45.5937 62.0978 45.596 62.0831 45.5977 62.0723C45.5985 62.067 45.5991 62.0622 45.5996 62.0586C45.5999 62.0568 45.6004 62.0551 45.6006 62.0537V62.0498L45.6016 62.0469L45.6816 61.4668L45.4385 60.9414L45.4355 60.9336L44.7344 59.4727C37.5009 44.6303 30.455 37.6423 23.918 34.6943C17.1505 31.6427 11.1345 33.0259 6.58984 34.0547L6.58203 34.0566L6.57324 34.0586C6.13366 34.166 5.70449 34.264 5.28613 34.3516L5.27734 34.3535C4.51988 34.5192 3.69134 34.6313 2.96484 34.5869C2.22043 34.5413 1.7476 34.3424 1.49219 34.0596C1.25269 33.7918 1.08775 33.3471 1.03223 32.7275C1.01381 32.5217 1.00822 32.3089 1.01367 32.0957C2.96643 32.7526 4.71506 32.8782 6.25098 32.3193L6.25195 32.3203C8.83968 31.3803 9.87334 28.867 10.626 27.1328C10.9443 26.409 11.215 25.7943 11.5166 25.3076C11.8214 24.8159 12.0731 24.5994 12.2754 24.5176L12.2744 24.5166C13.605 23.9825 14.7654 24.2262 15.6416 24.6357C16.5328 25.0524 17.0807 25.6232 17.0811 25.623L17.0859 25.6279L17.0908 25.6338L21.834 30.6963L20.5127 23.8896C18.7687 14.9001 15.06 5.66786 13.0645 1.08594Z"/>
                        <path d="M99.373 82.1074C100.82 83.0219 102.224 83.8531 103.56 84.6025C108.065 87.1281 111.827 88.7475 113.971 89.5908C114.175 89.6713 114.358 89.7377 114.523 89.7998C114.527 90.0388 114.533 90.274 114.538 90.5029L114.539 90.5166C114.555 90.9448 114.572 91.3716 114.596 91.7939C114.333 91.7752 114.073 91.7577 113.816 91.7422C113.367 91.7115 112.901 91.691 112.419 91.6904C111.925 91.6801 111.431 91.6802 110.918 91.6904H110.504L108.742 91.751L108.583 93.502C108.538 94.1139 108.519 94.579 108.519 95.1602C108.519 95.5083 108.518 95.9398 108.539 96.4053C108.601 97.774 108.767 99.5311 109.206 101.372L109.254 101.528C110.278 105.73 112.364 108.861 115.453 110.578C114.901 111.28 114.319 112.135 113.786 113.139L113.312 114.119C111.592 114.356 107.983 114.751 103.93 114.594C99.4869 114.421 94.677 113.591 91.2139 111.316L90.2227 110.638C84.4852 106.765 76.8635 103.469 71.9883 101.552C72.4688 101.416 74.1523 100.995 74.1523 100.995C79.6403 99.7328 86.863 98.9669 92.7764 98.5176C98.3373 98.1489 103.324 97.9395 103.324 97.9395L105.672 97.8799L105.23 95.5723C104.682 92.6329 103.185 89.1775 101.484 85.918C100.806 84.6129 100.088 83.3293 99.373 82.1074Z" />
                        <path d="M155.28 147.46C155.66 149.51 156.17 153.52 155.26 156.87C159.4 158.66 174.15 165.22 181.79 170.59C181.75 170.5 181.7 170.4 181.65 170.31L165.88 153.45C165.88 153.45 175.33 162.34 180.65 168.34C177.05 161.16 171.97 150.75 170.97 147.12C169.59 146.64 165.92 145.23 163.22 143.09L163.85 148.16L155.27 147.45L155.28 147.46Z" />
                        <path d="M133.961 116.355C134.608 116.406 135.361 116.42 136.195 116.366C137.179 118.439 138.841 120.557 140.789 122.584C142.965 124.848 145.56 127.063 148.123 129.056C152.852 132.731 157.535 135.691 159.427 136.851L160.426 144.873L151.397 144.134C150.876 141.943 149.72 139.626 148.265 137.359C146.629 134.812 144.571 132.255 142.478 129.91C138.709 125.689 134.774 122.101 132.855 120.414C133.375 119.176 133.744 117.822 133.961 116.355Z" />
                        <path d="M124.345 72.1318L124.347 72.1348C125.297 74.008 126.342 76.0804 127.45 78.3369V78.3447L127.654 78.7617C129.411 82.3391 130.264 86.737 130.642 90.7021C130.918 93.6017 130.931 96.1884 130.889 97.918C130.236 98.0957 129.582 98.3121 128.928 98.5713C128.492 97.7498 127.905 96.8727 127.115 96.0098C126.012 94.7996 124.698 93.849 123.253 93.0762L121.243 92.1572C120.724 90.9853 120.149 89.8957 119.51 89.0684V88.415C119.616 85.6637 119.703 84.4163 119.838 83.1875C120.232 79.4 121.403 73.6998 121.737 72.2637C122.03 71.007 122.329 69.8112 122.623 68.6982C123.139 69.7363 123.711 70.8783 124.345 72.1318Z" />
                        <path d="M112.544 95.6582C113.739 95.6855 114.818 95.7829 115.801 95.9209C118.734 96.5375 121.443 97.7607 122.668 98.627C124.812 101.488 125.191 102.895 125.191 102.895L125.372 106.22L128.218 104.496C131.494 102.938 134.312 102.347 137.934 102.738C141.242 103.771 143.552 106.477 144.676 108.081C142.476 110.319 140.251 111.426 138.336 111.953L136.054 112.354C135.09 112.427 134.282 112.369 132.773 112.104L130.298 111.324L130.181 113.919C130.114 115.511 129.85 116.907 129.433 118.14C128.418 120.28 126.498 122.419 124.718 123.795C122.484 124.39 118.768 124.753 116.309 124.552C115.525 121.45 115.805 118.895 116.47 116.884L117.843 114.029C119.409 112.043 120.186 111.326 120.186 111.326L123.608 108.725L119.408 107.784C116.282 107.092 114.558 104.769 113.601 102.064C112.785 99.7601 112.577 97.2943 112.544 95.6582Z" />
                        </g>
                        <defs><clipPath id="clip0_976_912"><rect width="181.79" height="170.59" fill="var(--text-always-white)"/></clipPath></defs>
                    </svg>
                    ${t('analysis.s6.title')}
                    ${renderMathInfoTooltipIcon('analysis.s6.mathTooltip')}
                </h3>`;

    return `
        <div class="reroll-header-row" style="display:flex; justify-content:space-between; align-items:flex-end; flex-wrap:wrap; gap:12px; margin-bottom: 20px;">
            <div class="reroll-header-left">
                ${renderMobileAccordionHeader(headingHtml, isOpen)}
                <p class="mobile-accordion-desc" style="border-left: 3px solid var(--text-grey); padding-left: 12px; color: var(--text-grey); font-size: 16px; margin: 0;">${t('analysis.s6.desc')}</p>
            </div>
            <div class="mobile-accordion-extra" style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                <span style="font-size:12px; color:var(--text-grey);">${t('analysis.s6.tierLabel')}</span>
                ${renderRerollTierSelector(tier, 'set-showcase-reroll-tier')}
            </div>
        </div>

        <div class="mobile-accordion-body">
            <div class="advice-grid-5" style="display:grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap:15px; width:100%; box-sizing:border-box;">
                ${rerollCards}
            </div>
        </div>
    `;
}

if (typeof window !== 'undefined' && !window._showcaseRerollTierBound) {
    window._showcaseRerollTierBound = true;
    document.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-action="set-showcase-reroll-tier"]');
        if (!btn) return;
        e.preventDefault();
        e.stopPropagation();

        const nextTier = parseInt(btn.getAttribute('data-tier') || '2', 10);
        const currentTier = getRerollGuaranteedTier();
        if (nextTier === currentTier) return;

        const savedTier = setRerollGuaranteedTier(nextTier);
        const root = document.getElementById('showcase-reroll-section');
        const perso = $selectedCharacter.get();
        if (root && perso) {
            const effectiveConfig = { ...(perso.charConfig || {}), ...(perso.activeBuild || {}) };
            root.innerHTML = renderRerollInnerHtml(perso, effectiveConfig, savedTier);
        }
    });
}

export function renderRerollSection(persoObj, config) {
    if (!persoObj || !persoObj.artefacts) return '';
    const activeTier = getRerollGuaranteedTier();
    return `
        <div id="showcase-reroll-section" class="${getMobileAccordionClass('s6')}" data-accordion-key="s6">
            ${renderRerollInnerHtml(persoObj, config, activeTier)}
        </div>
    `;
}
