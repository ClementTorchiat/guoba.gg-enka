import { APP_VERSION, GAME_VERSION } from './version.js';

export const SUPPORTED = ['fr', 'en'];
const stored = typeof localStorage !== 'undefined' ? localStorage.getItem('guoba_lang') : null;
const browser = typeof navigator !== 'undefined' && navigator.language ? navigator.language.slice(0, 2) : 'fr';
export const LANG = SUPPORTED.includes(stored) ? stored
    : SUPPORTED.includes(browser) ? browser
        : 'fr';
if (typeof window !== 'undefined') {
    window.GUOBA_LANG = LANG;
}

// Icônes natives du site (Bluvitae / Genshin) partagées pour l'onboarding FR & EN
const OB_ICONS = {
    score: `<img src="/assets/simulator/icons/icon_score_white.webp" alt="" width="18" height="18">`,
    dice: `<img src="/assets/badges/badge_casino.svg" alt="" width="18" height="18">`,
    critRate: `<img src="/assets/simulator/icons/icon_crit_rate.webp" alt="" width="16" height="16">`,
    artifact: `<img src="/assets/simulator/icons/icon_empty_slot.svg" alt="" width="18" height="18">`,
    sword: `<img src="/assets/simulator/icons/icon_sword.webp" alt="" width="17" height="17">`,
    starTip: `<svg viewBox="0 0 365 365" width="16" height="16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M57.3418 2.53686C58.6712 -0.845623 63.458 -0.845618 64.7874 2.53687L79.6123 40.2572C80.0188 41.2917 80.8375 42.1103 81.8719 42.5169L119.592 57.3418C122.975 58.6712 122.975 63.458 119.592 64.7874L81.8719 79.6123C80.8375 80.0188 80.0188 80.8375 79.6123 81.8719L64.7874 119.592C63.458 122.975 58.6712 122.975 57.3418 119.592L42.5169 81.8719C42.1103 80.8375 41.2917 80.0188 40.2572 79.6123L2.53686 64.7874C-0.845623 63.458 -0.845618 58.6712 2.53687 57.3418L40.2572 42.5169C41.2917 42.1103 42.1103 41.2917 42.5169 40.2572L57.3418 2.53686Z" fill="currentColor"></path><path d="M185.633 24.0344C188.06 18.3853 196.069 18.3853 198.496 24.0344L245.957 134.503C246.665 136.151 247.978 137.464 249.626 138.172L360.095 185.633C365.744 188.06 365.744 196.069 360.095 198.496L249.626 245.957C247.978 246.665 246.665 247.978 245.957 249.626L198.496 360.095C196.069 365.744 188.06 365.744 185.633 360.095L138.172 249.626C137.464 247.978 136.151 246.665 134.503 245.957L24.0344 198.496C18.3853 196.069 18.3853 188.06 24.0344 185.633L134.503 138.172C136.151 137.464 137.464 136.151 138.172 134.503L185.633 24.0344Z" fill="currentColor"></path></svg>`,
    secOverview: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 754.56 635.09" width="17" height="17" fill="currentColor" aria-hidden="true"><path d="M152.14,280.13c-45.74-14.28-136.26-1.61-146.52-.11-3.56,.51-6.01,3.71-5.57,7.27,12.14,99.94,68.85,320.92,71.26,330.28,.63,2.46,2.66,4.36,5.16,4.83,13.37,2.51,27.14,3.35,39.61,3.35,21.67,0,39.4-2.54,44.21-3.3,3.24-.51,5.62-3.38,5.53-6.67l-9.07-329.54c-.08-2.82-1.93-5.27-4.61-6.11Z"/><path d="M488.13,401.94c-12.4-1.82-29-4.27-33.88-6.82,1.17-1.49,4.93-3.63,13.95-5.28,10.92-2,25.76-2.67,40.1-3.33,13.81-.63,26.86-1.22,36.89-2.92,18.83-3.19,35.46-33.57,32.35-59.1-5.24-43.06-56.32-43.96-78.05-42.34-80.25,5.97-148.87,3.48-182.59,1.46,75.26-40.96,85.34-108.22,85.34-163.28,0-27.93-13.12-54.71-36.01-73.47-14.99-12.28-32.07-19.14-42.51-17.05-15.94,3.19-15.86,22.85-15.75,50.05,.06,14.32,.12,30.55-1.81,48.27-6.65,60.81-119.62,142.3-124.43,145.74-1.72,1.23-2.72,3.15-2.74,5.26-.1,10.25-2.33,251.52,.01,300.8,2.48,52.06,63.99,53.27,118.26,54.34,3.96,.08,7.9,.16,11.81,.25,16.02,.39,30.52,.57,43.69,.57,103.31,0,123.21-11.31,127.96-22.76,5.82-14.02-6.58-25.37-14.79-32.89-1.72-1.57-3.87-3.54-5.24-5.05,1.39-.4,3.69-.88,7.41-1.28,27.88-3.04,48.73-12.29,58.71-26.06,5.97-8.24,7.89-17.69,5.7-28.09-3.43-16.28-25.07-18.72-42.47-20.67-6.32-.71-12.86-1.45-15.25-2.67-2.02-1.03-3.14-2.91-2.98-3.53,.02-.06,2.74-6.03,29.12-5.29,29.07,.81,44.26-8.82,51.87-17.05,8.52-9.21,12.42-21.88,10.97-35.66-2.25-21.35-41.26-27.09-75.67-32.15Z"/><path d="M667.93,99.97c-11.92-3.68-21.92-6.5-30.45-8.96-20.22-5.8-31.34-8.96-36.1-13.72-4.76-4.76-7.92-15.88-13.72-36.1-2.45-8.48-5.33-18.52-8.96-30.45-1.98-6.41-7.87-10.75-14.56-10.75s-12.58,4.38-14.56,10.75c-3.68,11.92-6.5,21.92-8.96,30.45-5.8,20.22-8.96,31.34-13.72,36.1-4.76,4.76-15.88,7.92-36.1,13.72-8.48,2.4-18.52,5.28-30.45,8.96-6.41,1.98-10.75,7.87-10.75,14.56s4.34,12.58,10.75,14.56c11.92,3.68,21.92,6.55,30.45,8.96,20.22,5.8,31.34,8.96,36.1,13.72,4.76,4.76,7.92,15.88,13.72,36.1,2.45,8.48,5.28,18.52,8.96,30.45,1.98,6.36,7.87,10.75,14.56,10.75h0c6.69,0,12.58-4.34,14.56-10.75,3.68-11.92,6.55-21.92,8.96-30.4,5.8-20.22,9-31.34,13.72-36.1s15.88-7.92,36.1-13.72c8.48-2.45,18.52-5.33,30.45-8.96,6.41-1.98,10.75-7.87,10.75-14.56s-4.38-12.58-10.75-14.56v-.05Z"/><path d="M747.44,466.99c-7.9-2.44-14.52-4.31-20.17-5.93-13.4-3.84-20.77-5.93-23.92-9.09-3.15-3.15-5.25-10.52-9.09-23.92-1.62-5.62-3.53-12.27-5.93-20.17-1.31-4.25-5.21-7.12-9.65-7.12s-8.34,2.9-9.65,7.12c-2.44,7.9-4.31,14.52-5.93,20.17-3.84,13.4-5.93,20.77-9.09,23.92-3.15,3.15-10.52,5.25-23.92,9.09-5.62,1.59-12.27,3.5-20.17,5.93-4.25,1.31-7.12,5.21-7.12,9.65s2.87,8.34,7.12,9.65c7.9,2.44,14.52,4.34,20.17,5.93,13.4,3.84,20.77,5.93,23.92,9.09,3.15,3.15,5.25,10.52,9.09,23.92,1.62,5.62,3.5,12.27,5.93,20.17,1.31,4.22,5.21,7.12,9.65,7.12h0c4.43,0,8.34-2.87,9.65-7.12,2.44-7.9,4.34-14.52,5.93-20.14,3.84-13.4,5.96-20.77,9.09-23.92,3.12-3.15,10.52-5.25,23.92-9.09,5.62-1.62,12.27-3.53,20.17-5.93,4.25-1.31,7.12-5.21,7.12-9.65s-2.9-8.34-7.12-9.65v-.03Z"/></svg>`,
    secAnalysis: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 749.25 721.43" width="17" height="17" fill="currentColor" aria-hidden="true"><path d="M743.17,42.66c-7.94-29.87-21.11-39.99-25.59-42.66H171.87c10.13,33.12,26.62,115.66-5.37,242.29-16.64,65.87-32.06,97.84-44.45,123.53-17.95,37.23-31.08,64.44-36.55,176.91,6.76,.91,13.9,1.97,21.46,3.09,40.26,5.98,95.4,14.17,167.05,9.63,37.38-2.37,73.01-5.1,107.47-7.75,80.43-6.17,144.07-11.06,188.15-8.64,27.61,1.52,47.55,5.89,59.12,14.62,39.6,29.85,33.77,58.95,29.91,78.21-.26,1.3-.52,2.58-.75,3.83-1.11,5.86-6.24,10.11-12.19,10.11l-95.41-.76c.34,1.76,.74,3.5,1.22,5.24,7.28,26.9,30.02,51.44,54.79,58.36,13.17,3.68,32.57,3.87,50.82-15.64,7.21-12.99,9.83-36.14,11.46-66.23,.3-5.45,.56-11.13,.81-17.02,.22-5.17,.43-10.5,.65-15.99,2.92-73.49,7.34-184.54,48.54-323.83,20.42-69.05,41.26-164.53,24.56-227.32Zm-516.67,7.4c1.33-1.21,3.06-1.88,4.86-1.88h129.05c5.5,0,10.53,3.44,12.52,8.57,2.15,5.55,.39,11.83-4.6,16.39-1.33,1.21-3.06,1.88-4.86,1.88H234.42c-5.5,0-10.53-3.44-12.52-8.57-2.15-5.55-.39-11.83,4.6-16.39Zm55.36,158.86c-1.33,1.21-3.06,1.88-4.86,1.88h-39.54c-5.5,0-10.53-3.44-12.52-8.57-2.15-5.55-.39-11.83,4.6-16.39,1.33-1.21,3.06-1.88,4.86-1.88h39.54c5.5,0,10.53,3.44,12.52,8.57,2.15,5.55,.39,11.83-4.6,16.39Zm89.52-67.89c-1.33,1.21-3.06,1.88-4.86,1.88H237.47c-5.5,0-10.53-3.44-12.52-8.57-2.15-5.55-.39-11.83,4.6-16.39,1.33-1.21,3.06-1.88,4.86-1.88h129.05c5.5,0,10.53,3.44,12.52,8.57,2.15,5.55,.39,11.83-4.6,16.39Zm143.32-.71c-1.34,1.65-3.31,2.6-5.41,2.6h-95.3c-4.25,0-8.15-2.63-10.17-6.87-2.6-5.46-1.62-12.28,2.5-17.37,1.34-1.65,3.31-2.6,5.41-2.6h95.3c4.25,0,8.15,2.63,10.17,6.87,2.6,5.46,1.62,12.28-2.5,17.37Z"/><path d="M527.21,649.43c-.19-.99-.33-1.98-.48-2.96-.8-5.09-1.14-10.18-1.03-15.27,.43-20.33,7.99-40.55,22.37-59.33,2.7-3.52,5.45-6.75,8.14-9.67-3.49-.07-7.1-.11-10.82-.11-43.62-.03-101.93,4.44-162.11,9.06-34.53,2.65-70.24,5.39-107.78,7.77-15.63,.99-30.47,1.39-44.57,1.36-52.73-.11-94.83-6.36-127.43-11.2-58.51-8.69-79.45-10.43-93.2,14.53-16.55,30.03-9.54,58.76-3.89,73.21,9.61,24.58,26.4,39.91,37.93,43.75,9.9,3.3,64.49-.1,117.28-3.39,57.26-3.56,126.26-7.86,188.79-7.86,50.41,0,96.61,2.79,129.11,11,46.57,11.76,76.33,18.77,98.1,21.11-24.99-15.3-44.79-42.66-50.41-72.01Z"/><path d="M614.61,572.46c-5.11-3.85-14.12-6.46-26.19-8.1-7.79,6.06-32.71,27.48-38.18,57.2l86.36,.69c2.86-15.61,3.12-30.86-21.99-49.79Z"/></svg>`,
    secPlan: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 827 754" width="17" height="17" fill="currentColor" aria-hidden="true"><path d="M516.366 94.2002C543.104 89.196 578.89 86.7057 623.411 87.0322V261.93C623.411 263.163 623.574 265.105 624.502 267.271C627.3 273.775 633.434 277.869 640.271 277.869C644.517 277.869 648.684 276.26 651.859 273.259L687.471 239.613L725.277 265.187C734.135 271.179 746.365 267.604 750.573 257.258C751.502 254.904 751.602 253.058 751.602 252.09V93.834C768.961 95.2766 785.817 96.6407 796.852 97.6162V608.779H494.302C483.963 608.779 473.685 613.928 466.071 618.668V115C468.757 111.59 473.751 107.719 482.235 103.968C490.777 100.191 502.094 96.8713 516.366 94.2002Z"/><path fill-rule="evenodd" clip-rule="evenodd" d="M241.396 87.1367C290.199 86.3788 329.067 88.8567 357.618 94.2002C371.89 96.8713 383.207 100.191 391.749 103.968C400.234 107.719 405.227 111.59 407.913 115V618.668C400.3 613.928 390.022 608.779 379.683 608.779H88.1328V97.4033C99.1881 96.1598 115.98 94.3944 136.295 92.668L237.966 87.1943L241.396 87.1367ZM255.372 128.07C252.915 121.31 243.355 121.31 240.897 128.07L213.95 202.208C213.172 204.35 211.484 206.037 209.343 206.815L135.205 233.762C128.445 236.219 128.445 245.78 135.205 248.237L209.343 275.185C211.484 275.963 213.172 277.65 213.95 279.792L240.897 353.93C243.355 360.69 252.915 360.69 255.372 353.93L282.319 279.792C283.098 277.65 284.785 275.963 286.927 275.185L361.064 248.237C367.825 245.78 367.825 236.219 361.064 233.762L286.927 206.815C284.785 206.037 283.098 204.35 282.319 202.208L255.372 128.07Z"/><path d="M476.133 674.5C462.933 684.5 444.633 686.667 437.133 686.5C429.643 686.668 411.369 684.501 398.187 674.501C388.7 667.304 395.191 666.501 376.717 666.501C358.242 666.501 130.559 669.001 114.581 667.001C110.087 666.439 95.1078 651.001 87.6183 644.501C82.2036 639.802 78.8278 636.927 77.4908 635.801C77.2639 635.61 77.1328 635.33 77.1328 635.033V630.501C77.1328 629.949 77.5805 629.501 78.1328 629.501H376.891C378.435 629.501 379.981 629.63 381.469 630.046C389.538 632.299 406.168 639.717 423.152 656.001C424.65 657.437 428.645 657.001 428.645 647.501V113.5C429.477 113 432.339 112 437.133 112C441.933 112 444.799 113 445.633 113.5V647.5C445.633 657 449.633 657.436 451.133 656C468.145 639.712 484.802 632.295 492.88 630.043C494.366 629.629 495.91 629.5 497.452 629.5H796.633C797.185 629.5 797.633 629.948 797.633 630.5V635.032C797.633 635.328 797.501 635.609 797.274 635.8C795.935 636.926 792.555 639.801 787.133 644.5C779.633 651 764.633 666.438 760.133 667C744.133 669 516.133 666.5 497.633 666.5C479.133 666.5 485.633 667.303 476.133 674.5Z"/></svg>`,
    secIdeal: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 719" width="17" height="17" fill="currentColor" aria-hidden="true"><path d="M405.85 503.18C405.69 502.99 405.34 502.66 404.77 502.62L318.72 496.92C314.18 496.62 309.92 494.07 308.01 489.94C305.97 485.52 306.75 480.45 309.97 476.87L522.79 239.9C523.01 239.66 523.13 239.34 523.13 239.02V44.99C523.13 20.14 502.99 0 478.14 0H44.99C20.14 0 0 20.14 0 44.99V653.06C0 677.91 20.14 698.05 44.99 698.05H305.24C305.61 698.05 305.95 697.91 306.2 697.64C338.85 662.84 395.97 590.83 406.17 504.19C406.22 503.73 406.03 503.38 405.85 503.17V503.18ZM280.15 438.88C277.64 447.04 270.11 452.61 261.57 452.61C253.04 452.61 245.5 447.04 243 438.88C238.33 423.68 234.67 410.88 231.57 400.02C224.19 374.21 220.12 359.98 214.05 353.92C207.99 347.85 193.76 343.78 167.93 336.39C157.07 333.28 144.27 329.62 129.06 324.94C120.9 322.43 115.33 314.9 115.33 306.36C115.33 297.82 120.9 290.29 129.06 287.78C144.27 283.11 157.08 279.44 167.93 276.35C193.76 268.96 207.98 264.9 214.04 258.84C220.1 252.77 224.17 238.55 231.55 212.72C234.65 201.87 238.31 189.06 242.98 173.85C245.49 165.69 253.02 160.12 261.56 160.12C270.1 160.12 277.63 165.69 280.14 173.85C284.81 189.05 288.48 201.86 291.59 212.72C298.99 238.55 303.06 252.78 309.12 258.84C315.18 264.9 329.4 268.97 355.21 276.35C366.07 279.46 378.87 283.11 394.08 287.78C402.23 290.29 407.81 297.82 407.81 306.36C407.81 314.9 402.24 322.43 394.08 324.94C378.88 329.62 366.08 333.28 355.22 336.39C329.41 343.79 315.18 347.85 309.12 353.92C303.06 359.99 298.98 374.21 291.59 400.03C288.48 410.88 284.82 423.68 280.14 438.88H280.15Z"/><path d="M668.757 476.087L644.437 474.474L643.637 474.433C629.316 473.847 615.332 480.928 607.608 493.807C599.136 507.93 566.822 558.704 514.948 605.574L510.002 609.968C508.284 611.471 506.63 612.907 505.007 614.291C474.763 640.044 444.268 658.982 413.725 671.5C408.031 673.799 403.775 675.39 399.513 676.862L384.174 681.636C378.393 683.23 372.597 684.602 366.789 685.757C399.265 643.339 435.941 581.225 444.478 508.714C445.753 497.773 442.503 486.941 435.51 478.529C428.525 470.126 418.334 464.877 407.349 464.143L375.169 462.011L544.394 273.579L668.757 476.087Z"/></svg>`,
    secReroll: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 182 171" width="17" height="17" fill="currentColor" aria-hidden="true"><path d="M13.0645 1.08594C23.3112 1.84257 29.7244 6.67809 33.6514 11.5215C37.2843 16.0024 38.7966 20.5009 39.1836 21.8076L40.9121 28.5283L42.8799 28.3301L43.21 21.7598C43.2204 21.5271 43.339 19.0575 43.2441 15.9238C43.1672 13.3828 42.9482 10.3437 42.3955 7.69531C46.6228 8.93647 54.0464 11.3693 61.0088 14.9092C65.0046 16.9408 68.8092 19.3177 71.7646 22.0146C74.7256 24.7168 76.7615 27.6732 77.3682 30.8574L78.7676 38.1934L81.9287 29.1182C85.7723 32.3671 93.9013 40.8642 96.4238 56.291L96.7783 59.0098L98.7217 59.1992C99.2843 57.4711 99.9174 55.4264 100.408 53.625L100.955 51.4297C102.731 53.3484 105.099 56.2924 107.618 59.6094C110.739 63.719 114.038 68.3291 116.631 72.0908C115.723 76.1862 114.917 80.8624 114.626 85.4873C112.677 84.6836 109.724 83.3589 106.271 81.4678C105.651 78.2197 103.091 76.1876 100.501 74.9414C97.9073 73.6937 95.0668 73.1216 93.4268 72.8721L89.9336 70.0088C88.6877 68.7667 87.0647 67.3076 85.1562 65.6924C75.1109 57.3026 59.8493 46.2576 46.9131 37.1494L23.3105 20.8311L22.1455 22.4561L88.3945 72.793L90.5068 75.709C90.6837 77.2338 91.124 79.7677 92.207 82.1768C93.302 84.6124 95.1208 87.058 98.1123 88.0684C99.1693 90.1136 100.086 92.1465 100.693 93.9844C94.8014 94.2342 79.9421 95.098 70.8896 97.666C66.0998 95.3933 60.4951 91.5634 56.5264 88.6699L52.9023 85.9453L53.9717 85.2881L51.6494 84.7188C46.1424 83.3681 42.4466 80.6943 40.1006 78.2803C42.4668 78.7969 46.7817 79.206 48.6934 78.5098C50.4506 77.8696 51.745 76.6799 52.4785 74.9883C53.3563 72.9643 52.8298 71.3891 52.1621 70.4385C51.1464 68.9784 49.238 68.147 47.3037 67.6416C46.0379 67.3109 44.6611 67.0957 43.3135 66.958C44.0461 66.0672 44.55 65.1531 44.8916 64.3672L45.6816 61.4668L44.7344 59.4727C37.5009 44.6303 30.455 37.6423 23.918 34.6943C17.1505 31.6427 11.1345 33.0259 6.58984 34.0547L5.27734 34.3535C2.96484 34.5869 1.7476 34.3424 1.49219 34.0596C1.03223 33.3471 1.00822 32.3089 1.01367 32.0957C2.96643 32.7526 4.71506 32.8782 6.25098 32.3193C8.83968 31.3803 9.87334 28.867 10.626 27.1328C11.5166 25.3076 12.0731 24.5994 12.2754 24.5176C13.605 23.9825 14.7654 24.2262 15.6416 24.6357C16.5328 25.0524 17.0807 25.6232 17.0811 25.623L21.834 30.6963L20.5127 23.8896C18.7687 14.9001 15.06 5.66786 13.0645 1.08594Z"/><path d="M99.373 82.1074C103.56 84.6025 111.827 88.7475 114.523 89.7998L114.596 91.7939C113.367 91.7115 112.419 91.6904 110.504 91.6904L108.742 91.751L108.519 95.1602C108.601 97.774 108.767 99.5311 109.254 101.528C110.278 105.73 112.364 108.861 115.453 110.578L113.312 114.119C111.592 114.356 107.983 114.751 103.93 114.594C99.4869 114.421 94.677 113.591 91.2139 111.316C84.4852 106.765 76.8635 103.469 71.9883 101.552C79.6403 99.7328 86.863 98.9669 92.7764 98.5176L105.672 97.8799L105.23 95.5723C104.682 92.6329 103.185 89.1775 99.373 82.1074Z"/><path d="M155.28 147.46C155.66 149.51 156.17 153.52 155.26 156.87C159.4 158.66 174.15 165.22 181.79 170.59L165.88 153.45C165.88 153.45 175.33 162.34 180.65 168.34C177.05 161.16 171.97 150.75 170.97 147.12C169.59 146.64 165.92 145.23 163.22 143.09L163.85 148.16L155.27 147.45Z"/><path d="M133.961 116.355C134.608 116.406 135.361 116.42 136.195 116.366C137.179 118.439 138.841 120.557 140.789 122.584C145.56 127.063 152.852 132.731 159.427 136.851L160.426 144.873L151.397 144.134C150.876 141.943 149.72 139.626 148.265 137.359C144.571 132.255 138.709 125.689 132.855 120.414C133.375 119.176 133.744 117.822 133.961 116.355Z"/><path d="M124.345 72.1318C125.297 74.008 126.342 76.0804 127.654 78.7617C129.411 82.3391 130.264 86.737 130.642 90.7021C130.918 93.6017 130.931 96.1884 130.889 97.918L128.928 98.5713C128.492 97.7498 127.905 96.8727 127.115 96.0098C126.012 94.7996 124.698 93.849 123.253 93.0762L121.243 92.1572L119.51 89.0684V88.415C119.616 85.6637 119.703 84.4163 119.838 83.1875C120.232 79.4 121.737 72.2637 122.623 68.6982Z"/><path d="M112.544 95.6582C115.801 95.9209 121.443 97.7607 122.668 98.627C124.812 101.488 125.191 102.895 125.191 102.895L125.372 106.22L128.218 104.496C131.494 102.938 134.312 102.347 137.934 102.738C141.242 103.771 143.552 106.477 144.676 108.081C142.476 110.319 140.251 111.426 138.336 111.953L136.054 112.354L130.298 111.324L130.181 113.919C130.114 115.511 129.85 116.907 129.433 118.14C128.418 120.28 126.498 122.419 124.718 123.795C122.484 124.39 118.768 124.753 116.309 124.552C115.525 121.45 115.805 118.895 116.47 116.884L117.843 114.029L123.608 108.725L119.408 107.784C116.282 107.092 114.558 104.769 113.601 102.064C112.785 99.7601 112.577 97.2943 112.544 95.6582Z"/></svg>`,
    roadmap: `<svg width="17" height="17" viewBox="0 0 26 26" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d="M12.2465 5.26137C12.4541 4.49144 13.5462 4.49138 13.7536 5.26137L15.119 10.3301C15.1913 10.5987 15.4008 10.8089 15.6694 10.8812L20.7388 12.2458C21.5088 12.4532 21.5087 13.5461 20.7388 13.7536L15.6694 15.119C15.4009 15.1913 15.1914 15.401 15.119 15.6694L13.7536 20.7388C13.5462 21.5089 12.454 21.5088 12.2465 20.7388L10.8812 15.6694C10.8089 15.401 10.5991 15.1914 10.3308 15.119L5.26137 13.7536C4.49115 13.5463 4.49115 12.4532 5.26137 12.2458L10.3308 10.8812C10.5992 10.8087 10.8089 10.5985 10.8812 10.3301L12.2465 5.26137ZM12.9997 11.0482C11.9222 11.0483 11.0484 11.9222 11.0482 12.9997C11.0482 14.0774 11.922 14.9511 12.9997 14.9513C14.0774 14.9512 14.9513 14.0775 14.9513 12.9997C14.951 11.9221 14.0773 11.0483 12.9997 11.0482Z" fill="currentColor"></path><path d="M7.98592 16.4469C8.09727 16.1969 8.42502 16.1359 8.61864 16.3295L9.7263 17.4379C9.92001 17.6317 9.85927 17.9595 9.6089 18.0707L7.61543 18.9557C7.28894 19.1007 6.9553 18.7677 7.1001 18.4412L7.98592 16.4469Z" fill="currentColor"></path><path d="M17.4372 16.3295C17.6308 16.1359 17.9586 16.1969 18.0699 16.4469L18.9557 18.4412C19.1005 18.7677 18.7669 19.1007 18.4404 18.9557L16.4469 18.0707C16.1966 17.9595 16.1358 17.6317 16.3295 17.4379L17.4372 16.3295Z" fill="currentColor"></path><path d="M7.1001 7.61543C6.95505 7.28886 7.28886 6.95505 7.61543 7.1001L9.6089 7.98515C9.85927 8.09635 9.92001 8.42417 9.7263 8.61788L8.61864 9.7263C8.42498 9.91996 8.0972 9.85911 7.98592 9.6089L7.1001 7.61543Z" fill="currentColor"></path><path d="M18.4404 7.1001C18.767 6.95505 19.1008 7.28886 18.9557 7.61543L18.0699 9.6089C17.9586 9.85911 17.6309 9.91996 17.4372 9.7263L16.3295 8.61788C16.1358 8.42417 16.1966 8.09635 16.4469 7.98515L18.4404 7.1001Z" fill="currentColor"></path><path fill-rule="evenodd" clip-rule="evenodd" d="M12.2465 0.577666C12.4539 -0.192555 13.5463 -0.192555 13.7536 0.577666L14.0631 1.7303C19.4653 2.23329 23.7639 6.53302 24.2684 11.9347L25.4225 12.2465C26.1925 12.4541 26.1925 13.5462 25.4225 13.7536L24.2691 14.0639C23.7656 19.4665 19.4659 23.7652 14.0631 24.2684L13.7536 25.4225C13.5462 26.1925 12.4541 26.1925 12.2465 25.4225L11.9355 24.2684C6.18375 23.7316 1.68161 18.8925 1.68151 13.0005C1.68151 7.08181 6.22427 2.22439 12.0133 1.7242L12.2465 0.577666ZM13.0005 3.24274C7.61143 3.24274 3.24274 7.61143 3.24274 13.0005C3.24285 18.3894 7.61149 22.7582 13.0005 22.7582C18.3895 22.7582 22.7581 18.3894 22.7582 13.0005C22.7582 7.61143 18.3895 3.24274 13.0005 3.24274Z" fill="currentColor"></path><path d="M1.72954 11.9363C1.69691 12.2863 1.67999 12.6411 1.67998 12.9997C1.67999 13.3582 1.69693 13.7132 1.72954 14.0631L0.577666 13.7536C-0.192555 13.5463 -0.192555 12.4539 0.577666 12.2465L1.72954 11.9363Z" fill="currentColor"></path></svg>`,
    leaderboards: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 469.11 402.49" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M313.04,77.24c-9.19-2.82-16.78-4.99-23.47-6.91-17.32-4.95-26.01-7.44-30.94-12.37-4.93-4.93-7.42-13.62-12.38-30.95-1.92-6.69-4.09-14.28-6.92-23.48C238.69,1.43,236.75,0,234.55,0s-4.13,1.43-4.78,3.53c-2.82,9.2-4.99,16.78-6.91,23.48-4.95,17.33-7.44,26.02-12.37,30.95-4.93,4.93-13.62,7.41-30.95,12.37-6.69,1.91-14.28,4.08-23.48,6.91-2.1,.64-3.53,2.58-3.53,4.78s1.43,4.14,3.53,4.78c9.2,2.83,16.78,5,23.48,6.92,17.33,4.96,26.02,7.45,30.95,12.38,4.93,4.93,7.41,13.62,12.37,30.94,1.91,6.69,4.08,14.28,6.91,23.47,.65,2.1,2.58,3.53,4.78,3.53h0c2.19,0,4.13-1.43,4.78-3.53,2.83-9.19,5-16.78,6.92-23.47,4.96-17.32,7.45-26.01,12.38-30.94s13.62-7.42,30.94-12.38c6.69-1.92,14.28-4.09,23.47-6.92,2.1-.65,3.53-2.58,3.53-4.78s-1.43-4.13-3.53-4.78Z"></path><g><path d="M130.16,309.05v-48.67c0-7.98-6.47-14.45-14.45-14.45H14.51c-7.98,0-14.45,6.47-14.45,14.45v40.73c0,2.18,0,4.37,0,6.55v21.82c-.03,9.41-.1,18.82,0,28.23v30.23c0,7.98,6.47,14.45,14.45,14.45H53.55c7.58,.13,15.16,.13,22.73,0h39.42c7.98,0,14.45-6.47,14.45-14.45v-48.7c.07-10.06,.07-20.13,0-30.19Z"></path><path d="M469.03,345.63v-33.14c0-7.98-6.47-14.45-14.45-14.45h-101.2c-7.98,0-14.45,6.47-14.45,14.45v23.63c-.03,.61-.05,1.22-.05,1.83-.03,8.25-.1,16.51,.02,24.76,0,.28,.02,.55,.03,.83v24.4c0,7.98,6.47,14.45,14.45,14.45h101.2c7.98,0,14.45-6.47,14.45-14.45v-31.75c.12-3.51,.12-7.04,0-10.55Z"></path><path d="M285.14,193.8h-101.2c-7.98,0-14.45,6.47-14.45,14.45v24.8c0,.17-.01,.33-.01,.5-.05,21.28-.01,42.57,0,63.85,0,16.45-.1,32.91-.05,49.36,.01,3.59,.04,7.19,.07,10.78v30.29c0,7.98,6.47,14.45,14.45,14.45h33.68c11.11,.27,22.23,.27,33.34,0h34.18c7.98,0,14.45-6.47,14.45-14.45V208.25c0-7.98-6.47-14.45-14.45-14.45Z"></path></g></svg>`,
    worldCompass: `<svg width="18" height="18" viewBox="0 0 388 388" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M34.5654 228.481C48.0202 290.734 97.0345 339.749 159.287 353.204L172.92 387.77C81.9713 378.047 9.72168 305.798 0 214.85L34.5654 228.481Z" fill="currentColor"></path><path d="M387.771 214.85C378.049 305.799 305.8 378.048 214.851 387.77L228.482 353.204C290.736 339.749 339.75 290.735 353.205 228.481L387.771 214.85Z" fill="currentColor"></path><path d="M241.403 146.367L361.886 193.885L241.403 241.402L193.886 361.885L146.368 241.402L25.8857 193.885L146.368 146.367L193.886 25.8848L241.403 146.367Z" fill="currentColor"></path><path d="M159.287 34.5645C97.0351 48.0198 48.0207 97.0341 34.5654 159.286L0 172.919C9.72208 81.9706 81.9716 9.72213 172.92 0L159.287 34.5645Z" fill="currentColor"></path><path d="M214.851 0C305.799 9.72172 378.048 81.9703 387.771 172.919L353.205 159.286C339.75 97.0336 290.735 48.0192 228.482 34.5645L214.851 0Z" fill="currentColor"></path></svg>`,
    privacyShield: `<svg width="16" height="16" viewBox="0 0 267 291" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d="M133.5 0C239.1 0 266.5 9.33333 267 14V173C267 190.5 192.5 260 133.5 290.5C74.5 260 0 190.5 0 173V14C0.5 9.33333 27.9 0 133.5 0ZM133.5 24C56.3 24 34.6667 30 33.5 33V157.5C33.5 170 92 226.5 133.5 248V24Z" fill="currentColor"></path></svg>`
};

// ─────────────────────────────────────────────────────────
//  DICTIONNAIRES
// ─────────────────────────────────────────────────────────
export const T = {

    // ══════════════════════════════════════════════════════
    //  FRANÇAIS
    // ══════════════════════════════════════════════════════
    fr: {
        // ── Titres de page (Meta) ─────────────────────────────
        "page.title.default": "guoba.gg — Compagnon Genshin Impact",
        "page.title.char": (char, player) => `${char} de ${player} - guoba.gg`,
        "meta.description": "guoba.gg est un outil d'analyse de builds et de statistiques pour Genshin Impact. Évaluez vos artéfacts, optimisez vos personnages...",
        "meta.keywords": "Genshin Impact, build, compagnon, artéfacts, enka network, UID, statistiques",
        "meta.og.title.char": (char, player) => `Build de ${char} (${player}) - guoba.gg`,
        "meta.og.description.char": (char) => `Découvrez l'analyse complète du build, l'efficacité des artéfacts et les conseils d'optimisation pour ${char}.`,
        "meta.locale": "fr_FR",

        // ── Labels de stats ───────────────────────────────
        "stat.hp": "PV",
        "stat.hp_": "PV %",
        "stat.atk": "ATQ",
        "stat.atk_": "ATQ %",
        "stat.def": "DÉF",
        "stat.def_": "DÉF %",
        "stat.eleMas": "Maîtrise élémentaire",
        "stat.enerRech_": "Recharge d'énergie",
        "stat.critRate_": "Taux CRIT",
        "stat.critDMG_": "DGT CRIT",
        "stat.heal_": "Bonus de Soins",
        "stat.pyro_dmg_": "Bonus de DGT Pyro",
        "stat.hydro_dmg_": "Bonus de DGT Hydro",
        "stat.cryo_dmg_": "Bonus de DGT Cryo",
        "stat.electro_dmg_": "Bonus de DGT Électro",
        "stat.anemo_dmg_": "Bonus de DGT Anémo",
        "stat.geo_dmg_": "Bonus de DGT Géo",
        "stat.dendro_dmg_": "Bonus de DGT Dendro",
        "stat.physical_dmg_": "Bonus de DGT Physiques",

        // ── Types d'artéfacts ─────────────────────────────
        "artifact.EQUIP_BRACER": "Fleur de la vie",
        "artifact.EQUIP_NECKLACE": "Plume de la mort",
        "artifact.EQUIP_SHOES": "Sables du temps",
        "artifact.EQUIP_RING": "Coupe d'éonothème",
        "artifact.EQUIP_DRESS": "Diadème de Logos",

        // ── Résonances élémentaires ───────────────────────
        "buff.category.resonance": "Résonance",
        "resonance.pyro": "Flammes de la ferveur (Pyro)",
        "resonance.hydro": "Eau médicinale (Hydro)",
        "resonance.dendro": "Liane de la sagesse (Dendro)",
        "resonance.electro": "Tonnerre puissant (Électro)",
        "resonance.cryo": "Glace brisée (Cryo)",
        "resonance.geo": "Roc inamovible (Géo)",
        "resonance.anemo": "Vents de la célérité (Anémo)",

        "ui.setPieces": (n) => `${n} pièces`,
        // ── Sidebar & navigation ──────────────────────────
        "ui.sidebar.collapse": "Réduire la barre latérale",
        "ui.mobile.menu": "Ouvrir le menu",
        "ui.mobile.closeMenu": "Fermer le menu",
        "ui.version": (ver, gi) => `Ver. ${ver} - Astro Build (GI Ver. ${gi})`,
        "ui.search.placeholder": "Entrez votre UID...",
        "ui.search.loading": "Chargement des données…",
        "ui.search.error": "Erreur de chargement — rechargez la page",
        "ui.search.cooldown": (sec) => `Synchronisation possible dans ${sec}s`,
        "ui.col.name": "Nom",
        "ui.col.score": "Score",
        "ui.col.portrait": "Ordre vitrine",
        "ui.col.sortByName": "Trier par nom",
        "ui.col.sortByScore": "Trier par score",
        "sidebar.archivedTitle": "Archivés",
        "sidebar.archivedBadge": "Archivé",

        // ── Toolbar & menu principal ──────────────────────
        "ui.noArchetype": "Aucun archétype disponible",
        "ui.exportBtn": "Exporter image",
        "ui.copyImageBtn": "Copier l'image",
        "ui.helpBtn": "Mode d'emploi",
        "ui.searchBtn": "Rechercher",
        "ui.refreshBtn": "Actualiser le profil",
        "ui.coffee": "Offrir un café",

        // ── Fiche personnage ──────────────────────────────
        "ui.char.level": (n) => `Niv. ${n}`,
        "ui.char.baseStats": "Statistiques de base",
        "ui.char.combatStats": "Statistiques de combat",
        "ui.char.skills": "Aptitudes",
        "ui.talent.auto": "Attaque Normale",
        "ui.talent.skill": "Compétence",
        "ui.talent.burst": "Déchaînement",
        "ui.char.score": "Score",
        "ui.char.totalRolls": "Rolls totaux",
        "ui.char.buffsTitle": "Buffs actifs",
        "ui.char.buffsHint": "Cochez pour appliquer les passifs et buffs de votre personnage, de ses alliés et des résonances de l'équipe.",
        "ui.char.spiderTitle": "Graph de combat",
        "ui.char.spiderHint": "Proportion entre stats de base et stats de combat.",
        "ui.char.spider.stat.atk": "ATQ",
        "ui.char.spider.stat.hp": "PV",
        "ui.char.spider.stat.def": "DÉF",
        "ui.char.spider.stat.cr": "TC",
        "ui.char.spider.stat.cd": "DC",
        "ui.char.spider.stat.em": "ME",
        "ui.char.spider.stat.er": "RE",
        "ui.char.spider.stat.phys": "Phys.",
        "ui.char.spider.stat.pyro": "Pyro",
        "ui.char.spider.stat.hydro": "Hydro",
        "ui.char.spider.stat.dendro": "Dendro",
        "ui.char.spider.stat.electro": "Électro",
        "ui.char.spider.stat.anemo": "Anémo",
        "ui.char.spider.stat.cryo": "Cryo",
        "ui.char.spider.stat.geo": "Géo",
        "ui.char.spider.stat.heal": "Soins",
        "ui.char.buffsMoved": "Les buffs actifs ont été déplacés ci-dessous.",
        "ui.buff.weapon": "(Arme)",
        "ui.buff.set": "(Set)",
        "ui.buff.groupEffect": "Effet de groupe",
        "ui.char.character": "Personnage",
        "ui.char.weapon": "Arme",
        "ui.char.artifacts": "Artéfacts",
        "ui.char.base": "De base",
        "ui.char.ascension": "Élévation",
        "ui.buff.set2p": "Bonus 2p",
        "buff.category.Passifs": "Passifs",
        "buff.category.Constellations": "Constellations",
        "buff.category.Résonance": "Résonance",
        "buff.category.teammate": "Équipe",
        "buff.nonStackable": "non cumulable",
        "ui.teammate.recommendedConfig": "Équipement recommandé",
        "ui.teammate.weapon": "Arme",
        "ui.teammate.artifact": "Set d'artéfacts",
        "ui.teammate.unrestricted": "Libre",
        "ui.teammate.teamBuffs": "Buffs & effets apportés",
        "ui.teammate.constellationReq": (c) => `C${c} requis`,
        "ui.teammate.constellationRec": (c) => `C${c} recommandée`,
        "ui.teamCustom.modalTitle": "Personnaliser l'équipe",
        "ui.teamCustom.sidebarBetaBadge": "Bêta",
        "ui.teamCustom.sidebarBetaTooltip": "Personnalisation d'équipe disponible en bêta : cliquez sur un allié dans la barre d'outils pour adapter l'équipe à votre box.",
        "ui.teamCustom.customBadge": "Modifiée",
        "ui.teamCustom.customizeBtn": "Personnaliser l'équipe",
        "ui.teamCustom.mainChar": "Personnage",
        "ui.teamCustom.replacingHint": (name) => `Remplacer <strong>${name}</strong> par :`,
        "ui.teamCustom.adaptToBox": "Adapter à ma box",
        "ui.teamCustom.reset": "Par défaut",
        "ui.teamCustom.statusActive": "Actuel",
        "ui.teamCustom.statusInTeam": "Échanger",
        "ui.teamCustom.statusDefault": "Par défaut",
        "ui.teamCustom.statusOwned": "Possédé",
        "ui.teamCustom.tooltipHint": "Cliquer pour remplacer cet allié",
        "ui.teamCustom.swapAria": (name) => `Remplacer ${name} dans l'équipe`,
        "ui.teamCustom.localNote": "Simulation locale uniquement : vos statistiques et buffs s'ajustent en direct sans modifier votre classement mondial.",
        "ui.statTooltip.unbuffed": "Sans buffs",
        "ui.statTooltip.activeBuffs": "Buffs actifs",
        "ui.statTooltip.buffedTotal": "Total sous buffs",
        "ui.statTooltip.baseStat": (stat) => `${stat} de base`,
        "ui.statTooltip.bonusPct": (stat) => (stat && /^[aeioué]/i.test(stat)) ? `Bonus d'${stat}` : `Bonus de ${stat}`,
        "ui.statTooltip.bonusFlat": (stat) => (stat && /^[aeioué]/i.test(stat)) ? `Bonus d'${stat} flat` : `Bonus de ${stat} flat`,
        "ui.statTooltip.artifactSubstats": "Substats des artéfacts",
        "ui.statTooltip.rollCount": (c) => `${c} roll${c > 1 ? 's' : ''}`,
        "ui.statTooltip.rollBreakdown": "Décomposition des rolls",
        "ui.compare.title": "Comparaison Détaillée",
        "ui.compare.subtitle": (hostChar, guestChar, playerName) => `- Votre ${guestChar} vs ${hostChar} de ${playerName}`,
        "ui.compare.desc": "Voici un aperçu des différences de statistiques entre votre personnage et celui inspecté.",
        "ui.compare.graphTitle": "Comparaison graphique",
        "ui.compare.graphDesc": 'Votre build en <span style="color:#4dabf7;">bleu pointillé</span>',
        "ui.compare.player": "ce joueur",
        "ui.compare.character": "personnage",
        "ui.compare.weapon": "Arme",
        "ui.compare.artifacts": "Artéfacts",
        "ui.compare.constellation": "Constellation",

        // ── Artéfacts ─────────────────────────────────────
        "ui.art.baseAtk": "ATQ de base",
        "ui.art.score": "Score",
        "ui.art.rawScore.title": "Brut",
        "ui.art.rawScore.desc": "Le score brut est celui qui alimente le calcul du score du personnage.",
        "ui.art.rawScore.total": "Score brut réel :",
        "ui.art.rawScore.displayed": "Score affiché :",

        // ── Personnalisation ──────────────────────────────
        "custom.title": "Personnalisation",
        "custom.image.change": "Changer l'image du personnage",
        "custom.image.label": "Image",
        "custom.image.reset": "Réinitialiser l'image et le cadrage",
        "custom.offsetX.title": "Décalage horizontal du portrait",
        "custom.offsetX.left": "Déplacer vers la gauche",
        "custom.offsetX.current": "Position horizontale actuelle",
        "custom.offsetX.right": "Déplacer vers la droite",
        "custom.offsetX.reset": "Réinitialiser la position horizontale",
        "custom.offsetY.title": "Décalage vertical du portrait",
        "custom.offsetY.up": "Déplacer vers le haut",
        "custom.offsetY.current": "Position verticale actuelle",
        "custom.offsetY.down": "Déplacer vers le bas",
        "custom.offsetY.reset": "Réinitialiser la position verticale",
        "custom.scale.title": "Zoom / Échelle du portrait",
        "custom.scale.down": "Dézoomer",
        "custom.scale.current": "Zoom actuel",
        "custom.scale.up": "Zoomer",
        "custom.scale.reset": "Réinitialiser le zoom",
        "custom.color.change": "Changer la couleur",
        "custom.color.reset": "Réinitialiser la couleur",
        "custom.colorpicker.title": "Sélectionner la couleur",
        "custom.colorpicker.close": "Fermer",
        "custom.colorpicker.selected": "Couleur sélectionnée",
        "custom.colorpicker.eyedropper": "Pipette",
        "custom.colorpicker.resetTitle": "Revenir à la couleur officielle",
        "custom.colorpicker.reset": "Réinitialiser",
        "custom.colorpicker.done": "Terminé",
        "custom.style.frost": "Frost",
        "custom.style.transparent": "Transparent",
        "custom.theme.light": "Light",
        "custom.theme.dark": "Dark",
        "custom.bgsplash.on": "Fond illustré",
        "custom.bgsplash.off": "Fond uni",
        "custom.shadow.on": "Avec ombres",
        "custom.shadow.glow": "Aura colorée",
        "custom.shadow.off": "Sans ombres",
        "custom.border.on": "Avec bordures",
        "custom.border.off": "Sans bordures",
        "custom.corner.rounded": "Angles arrondis",
        "custom.corner.square": "Angles carrés",
        "custom.rarity.on": "Avec couleurs de rareté et grade",
        "custom.rarity.off": "Sans couleurs de rareté et grade",
        "custom.rolldots.on": "Afficher les points de rolls",
        "custom.rolldots.colored": "Coloriser les points de rolls",
        "custom.rolldots.off": "Masquer les points de rolls",
        "custom.deaddim.on": "Griser les stats inutiles",
        "custom.deaddim.strike": "Barrer les stats inutiles",
        "custom.deaddim.off": "Ne pas griser les stats inutiles",
        "custom.score.ranking": "Classement",
        "custom.score.rolls": "Rolls totaux",
        "custom.artscore.score": "Score",
        "custom.artscore.cv": "Crit Value",
        "custom.design.classic": "Classique",
        "custom.design.modern": "Moderne",
        "artifact.default": "Artéfact",

        // ── Évaluation globale ────────────────────────────
        "ui.lb.waiting": "En attente...",
        "ui.lb.unranked": "Non classé",
        "ui.lb.incomplete": "Build incomplet",
        "ui.lb.error": "Erreur",
        "ui.eval.globalGrade": "Note Globale",
        "ui.eval.efficiency": "Efficacité",
        "ui.eval.score": "Score",
        "ui.eval.badges": "Badges et titres",
        "ui.eval.noBadge": "Aucun fait marquant détecté...",

        // ── Page d'accueil (comptes récents) ─────────────
        "home.event.halloween": "Joyeux Halloween !",
        "home.event.christmas": "Joyeux Noël !",
        "home.event.easter": "Joyeuses Pâques !",
        "home.event.anniversary": "Joyeux Anniversaire au site !",
        "home.event.lanternrite": "Joyeux Festival des lanternes !",
        "home.title": "Comptes récents",
        "home.titleWelcome": "Bienvenue, {name} !",
        "home.recentProfiles": "Comptes consultés récemment",
        "home.subtitle": "Sélectionnez un compte précédemment analysé pour le recharger instantanément (jusqu'à 12 comptes à la fois).",
        "home.empty": "Aucun compte chargé",
        "home.emptyHint": "Entrez un UID Genshin Impact dans la barre latérale pour commencer l'analyse.",
        "home.pinAccount": "Épingler ce compte",
        "home.unpinAccount": "Retirer des favoris",
        "home.discordAccount": "Compte Discord lié",
        "home.legal": "Ce site est un projet de fan indépendant et n'est en aucun cas affilié à, parrainé ou approuvé par HoYoverse. <br>Tous les contenus et actifs liés aux jeux sont la propriété exclusive de HoYoverse.",
        "home.enkaCredit": "Ce projet s'appuie sur l'API fournie par <a href='https://enka.network' style='color: inherit; text-decoration: underline;'>Enka.Network</a>, que nous remercions chaleureusement pour leur contribution indispensable à la communauté.",
        "home.designCredit": "Design de la fiche personnage inspiré par Fribbels HSR Optimizer.",
        "home.madeWithAstro": "Fait avec Astro",

        // ── Mobile ───────────────────────────────────────
        "mobile.title": "Version Mobile Non Disponible",
        "mobile.body": "L'interface de ce compagnon a été conçue exclusivement pour les ordinateurs afin de garantir la meilleure expérience possible et d'afficher toutes les statistiques correctement.",
        "mobile.wip": "Une version mobile du site est actuellement en cours de création.",
        "mobile.hint": "Pour l'instant, veuillez y accéder depuis un ordinateur.",

        // ── Erreurs & alertes ─────────────────────────────
        "error.noUid": "UID manquant",
        "error.invalidUid": "L'UID doit être un nombre de 9 ou 10 chiffres.\nVérifiez votre identifiant en jeu (Menu Paimon > Profil).",
        "error.dataLoading": "Les données du jeu sont encore en cours de chargement.\nPatientez quelques secondes puis réessayez.",
        "error.emptyShowcase": "La vitrine de ce compte est vide ou privée !\nVeuillez ajouter des personnages et activer l'option 'Afficher les détails des personnages' en jeu.",
        "error.timeout": "La requête a expiré (délai de 30 s dépassé).\nEnka Network ou le proxy est peut-être surchargé. Réessayez dans quelques instants.",
        "error.notFound": "Aucun compte trouvé pour cet UID (404).\nVérifiez que l'identifiant est correct.",
        "error.rateLimit": "Trop de requêtes envoyées (429 — Rate Limit).\nPatientez quelques secondes avant de réessayer.",
        "error.gameMaintenance": "Les serveurs de Genshin Impact sont actuellement en maintenance ou viennent d'être mis à jour (424).\nL'API Enka se synchronise avec le jeu, veuillez réessayer plus tard.\nVos profils enregistrés et le simulateur restent pleinement accessibles !",
        "error.serverDown": "Le serveur Enka ou le proxy est temporairement indisponible.\nRéessayez dans quelques minutes.",
        "error.generic": "Impossible de récupérer les données.\nVérifiez votre connexion ou réessayez plus tard.",
        "error.gameData": "Impossible de charger les données du jeu (GitHub ou réseau indisponible).\nVeuillez recharger la page.",
        "error.noBuild": "Aucun build affiché !",
        "error.exportFail": "Erreur lors de la création de l'image.",
        "error.invalidLink": "Lien invalide ou compte introuvable.",
        "error.filesErr": "Erreur Fichiers.",
        "error.loadingV2": "Chargement V2 (Indexation)...",
        "error.pageNotFound": "Page introuvable.",

        // ── Export image ──────────────────────────────────
        "export.processing": "Traitement...",
        "export.copied": "Image copiée !",
        "export.copyFail": "Impossible de copier l'image.",
        "export.copyUnsupported": "Copie d'image non supportée sur ce navigateur.",

        // ── Section Analyse & Conseils — Titres ──────────
        "analysis.title": (nom) => `${nom} - Analyse & conseils`,
        "ui.expandAll": "Tout ouvrir",
        "ui.collapseAll": "Tout fermer",
        "analysis.s1.title": "Vue d'ensemble",
        "analysis.s1.desc": "Évaluez la qualité de vos sous-stats et ayez un aperçu réel du potentiel de vos artéfacts actuels.",
        "analysis.s1.buildEff": "Efficacité du Build",
        "analysis.s1.rngFactor": "Facteur Chance (RNG)",
        "analysis.s1.maxScore": "Score Potentiel Max",

        "analysis.s2.title": "Analyse stratégique",
        "analysis.s2.desc": "Identifiez les déséquilibres majeurs de votre build et assurez-vous que votre pièce hors-set apporte un vrai bonus.",
        "analysis.s2.critAnalysis": "Analyse de taux critique",
        "analysis.s2.rollDist": "Répartition des Rolls",
        "analysis.s2.usefulRolls": (n) => `${n} Utiles`,
        "analysis.s2.deadRolls": (n) => `${n} Morts`,
        "analysis.s2.usefulStats": "Stats Utiles",
        "analysis.s2.deadStats": "Stats Inutiles",
        "analysis.s2.noDeadStats": "Aucune !",
        "analysis.s2.offPiece": "Analyse Pièce Hors-Set",
        "ui.art.offPiece": "Off-Set",
        "analysis.offPiece.replaceable": "Remplaçable",
        "analysis.offPiece.offSet": "Hors-Set",
        "analysis.offPiece.setAvg": "Moy. Set",

        "analysis.s3.title": "Plan d'action",
        "analysis.s3.desc": "Votre feuille de route prioritaire avec les corrections urgentes à appliquer et les artéfacts à remplacer.",
        "analysis.s3.p1.title": "Conseils généraux",
        "analysis.s3.noSwap": "Aucun échange avantageux détecté",
        "analysis.s3.talentPriority": "Priorité des Aptitudes",
        "analysis.s3.mainStatTitle": "Problème Statistique Principale",
        "analysis.s3.mainStatOk": "Statistiques Principales",
        "analysis.s3.top3": "Top 3 des artéfacts à changer par ordre de priorité",
        "analysis.top3.mathTooltip": "Classement par priorité réelle : les problèmes structurels (slot vide, mauvaise stat principale, artéfact 4★ ou non maxé) passent en premier, suivis du meilleur retour sur résine (marge de progression divisée par l'effort médian exact calculé selon les taux réels de drop, le 80/20 3-liner/4-liner et vos poids de build). Le levier recommandé (Remodelage, Élixir, Hors-set ou Farm) est évalué automatiquement.",
        "analysis.top3.sortRoi": "Priorité ROI",
        "analysis.top3.sortRoiHint": "Classe par urgence structurelle puis meilleur rapport gain / résine estimée.",
        "analysis.top3.sortScore": "Pire score",
        "analysis.top3.sortScoreHint": "Classe simplement du score le plus bas au plus élevé.",
        "analysis.top3.endgameBanner": "Build déjà très solide : ces 3 pièces sont déjà excellentes, les gains restants sont marginaux (optimisation endgame).",
        "analysis.top3.emptyTarget": "Stat visée",
        "analysis.top3.resinImmediate": "Gain immédiat (0 Résine)",
        "analysis.top3.tooltip.dropRate": (rate) => `Probabilité d'obtention de cette stat principale : ${rate}%`,
        "analysis.top3.tooltip.fixed": "Stat principale fixe ou garantie",
        "analysis.top3.tooltip.difficultyImmediate": "Pièce déjà valide : montez-la simplement au niveau +20.",
        "analysis.top3.tooltip.difficultyWithDrop": (resin, rate) => `Difficulté globale pour dépasser cette pièce (~${resin} Résines médianes ; taux de la main stat : ${rate}%).`,
        "analysis.top3.tooltip.difficultyFixed": (resin) => `Difficulté globale pour dépasser cette pièce (~${resin} Résines médianes ; main stat fixe).`,
        "analysis.top3.tooltip.resin": "Estimation basée sur une génération naturelle de 180 Résines par jour.",
        "analysis.top3.tooltip.resinExact": (probPct) => `Horizon médian exact (50% de chance d'amélioration) basé sur les taux réels du donjon (~${probPct}% par run de 20 Résines, 180 Résines/j).`,
        "analysis.top3.tooltip.resinImmediate": "Montez simplement cette pièce au niveau +20 pour profiter de ses rolls restants sans farmer.",
        "analysis.top3.reason.empty": "Slot vide",
        "analysis.top3.reason.wrongMain": (target) => `Mauvaise main stat → ${target}`,
        "analysis.top3.reason.lowRarity": (stars) => `Artéfact ${stars}★`,
        "analysis.top3.reason.underleveled": (lvl) => `Non maxé (+${lvl})`,
        "analysis.top3.reason.fiveOfFive": "5/5 set → remplaçable en hors-set",
        "analysis.top3.reason.weakOffPiece": "Hors-set faible",
        "analysis.top3.reason.badRolls": "Bon potentiel mal rollé",
        "analysis.top3.reason.quickWin": "Quick win (Fleur/Plume)",
        "analysis.top3.reason.endgame": "Optimisation endgame",
        "analysis.top3.reason.substats": "Substats à améliorer",
        "analysis.top3.action.equip": "Équiper une pièce",
        "analysis.top3.action.level": (lvl) => `Monter +${lvl} → +20`,
        "analysis.top3.action.swap5of5": "Passer en hors-set",
        "analysis.top3.action.swapOffPiece": "Swap hors-set",
        "analysis.top3.action.reroll": (chance) => `Remodelage (${chance}%)`,
        "analysis.top3.action.elixir": (cost) => `Élixir (${cost})`,
        "analysis.top3.action.strongbox": "Synthèse Mystique",
        "analysis.top3.action.domainEfficient": "Donjon rentable",
        "analysis.top3.action.domainOnly": "Donjon uniquement",
        "analysis.top3.action.farmDomain": "Farm donjon",
        "analysis.top3.actionTooltip.equip": "Aucun artéfact équipé sur ce slot : équipez en priorité une pièce avec la stat principale recommandée.",
        "analysis.top3.actionTooltip.level": (lvl) => `Cette pièce 5★ possède la bonne stat principale mais n'est que niveau +${lvl}. Montez-la +20 avant de chercher un remplacement.`,
        "analysis.top3.actionTooltip.swap5of5": "Vous portez 5 pièces du même set : remplacez celle-ci gratuitement par votre meilleure pièce hors-set de l'inventaire sans casser le bonus 4p.",
        "analysis.top3.actionTooltip.swapOffPiece": "C'est votre pièce hors-set : vous pouvez la remplacer par n'importe quelle excellente pièce de n'importe quel set dans votre inventaire.",
        "analysis.top3.actionTooltip.reroll": (chance, delta, cost, tier) => `Le Remodelage (Poussière d'illumination) est rentable : ${chance}% de chance d'amélioration (${delta >= 0 ? '+' : ''}${delta} pts espérés) pour ${cost} Poussière(s) au palier ${tier}+ garantis.`,
        "analysis.top3.actionTooltip.elixir": (chance, delta, savedResin, cost) => `Bon candidat au Transmutateur (Élixir Sanctifiant, coût : ${cost}) : ${chance}% de chance d'amélioration (${delta >= 0 ? '+' : ''}${delta} pts espérés), soit ~${savedResin} Résines économisées.`,
        "analysis.top3.actionTooltip.strongboxBoss": (setName) => `Set de boss sans donjon dédié : utilisez la Synthèse Mystique pour obtenir des pièces de ${setName} sans dépenser de résine sur des boss.`,
        "analysis.top3.actionTooltip.strongboxDeadDomain": (domainName, otherSetName, setName) => `Donjon peu rentable (${domainName}) : personne dans votre vitrine n'a besoin de ${otherSetName}. Privilégiez la Synthèse Mystique pour ${setName} et farmez un donjon plus rentable.`,
        "analysis.top3.actionTooltip.domainEfficientWithBox": (domainName, setName, otherSetName) => `Le donjon ${domainName} est doublement rentable (${setName} et ${otherSetName} sont utiles dans votre vitrine). Le farm direct en donjon est idéal, avec la Synthèse Mystique en complément.`,
        "analysis.top3.actionTooltip.domainEfficientOnly": (domainName, setName, otherSetName) => `Le donjon ${domainName} est doublement rentable (${setName} et ${otherSetName} sont utiles dans votre vitrine). Ce set n'étant pas encore en Synthèse Mystique, farmez le donjon directement.`,
        "analysis.top3.actionTooltip.domainOnly": (setName, domainName) => `${setName} n'est pas encore disponible en Synthèse Mystique : seul le donjon ${domainName} permet d'obtenir cette pièce.`,
        "analysis.top3.actionTooltip.farmGeneric": "Farmez ce set en donjon pour améliorer vos substats.",
        "analysis.top3.subMetric.delta": (delta) => `${delta >= 0 ? '+' : ''}${delta} pts esp.`,
        "analysis.top3.subMetric.chance": (chance) => `${chance}% d'upgrade`,
        "analysis.top3.thisPiece": "Cette pièce",
        "analysis.top3.globalAvg": "Moy. Globale",
        "analysis.s3.noPriority": "Rien à signaler, excellent travail.",
        "analysis.s3.resinEst": (resin, days) => `~${resin} Résines (${days} jours)`,
        "analysis.s3.mainStatDetail": (piece, better, current) =>
            `Sur <b style="color: #aaa;">${piece}</b>, visez <span style="color:var(--accent-gold); font-weight:bold;">${better}</span> (Actuellement : <span style="color:var(--accent-gold);">${current}</span>).`,
        "analysis.s3.p2.title": "Ce qu'il faut viser",
        "analysis.s3.p3.title": "Échange avantageux",
        "analysis.s3.swap.desc": "Repère les échanges d'artéfacts avantageux avec vos autres personnages sans casser vos bonus de sets ni dégrader fortement le personnage prêteur. Les badges vous alertent en cas d'impact notable sur le ratio CRIT ou la Recharge d'énergie.",
        "analysis.s3.swap.badgeOvercap": "Overcap TC",
        "analysis.s3.swap.badgeCritWorse": "Ratio TC/DC ↓",
        "analysis.s3.swap.badgeOvercapReduced": "Overcap TC ↓",
        "analysis.s3.swap.badgeCritBetter": "Ratio CRIT ↑",
        "analysis.s3.swap.badgeERLow": "ER basse",
        "analysis.s3.swap.badgeERBetter": "ER ↑",
        "analysis.s3.swap.tooltipOvercap": (who, oldCr, newCr) => `${who} : Taux CRIT ${oldCr}% → ${newCr}% (dépassement > 100 %)`,
        "analysis.s3.swap.tooltipOvercapReduced": (who, oldCr, newCr) => `${who} : Overcap Taux CRIT réduit (${oldCr}% → ${newCr}%)`,
        "analysis.s3.swap.tooltipCritChange": (who, oldCr, oldCd, newCr, newCd) => `${who} : Ratio CRIT ${oldCr}% / ${oldCd}% → ${newCr}% / ${newCd}%`,
        "analysis.s3.swap.tooltipERChange": (who, oldEr, newEr, targetEr) => `${who} : ER ${oldEr}% → ${newEr}% (recommandée : ${targetEr}%)`,
        "analysis.s3.lvl.1": "Niv. 1",
        "analysis.s3.lvl.max": (n) => `Niv. ${n}`,
        "analysis.s3.lvl.current": (n) => `Actuellement : Niv. ${n}`,

        "analysis.s4.title": "Projection idéale",
        "analysis.s4.desc": "Visualisez vos artéfacts sous leur meilleur jour : remplacements des stats inutiles et rolls portés à leur maximum.",
        "analysis.s4.replace": (dead, target) => `Remplacer ${dead} par ${target} :`,
        "analysis.s4.optimal": "Déjà optimal",
        "analysis.s4.totalGains": "Résumé des gains potentiels",

        "analysis.s5.title": "Détails des rolls",
        "analysis.s5.desc": "Lisez dans le code source du jeu et découvrez exactement quelle qualité de statistiques vous avez obtenue.",
        "analysis.s5.unavailable": (stars) => `Artéfact ${stars}★ — Analyse indisponible`,
        "analysis.s5.rollWeak": "Jet faible",
        "analysis.s5.rollMed": "Jet moyen",
        "analysis.s5.rollStrong": "Jet fort",
        "analysis.s5.rollPerfect": "Jet parfait",
        "analysis.s5a.title": "Remplacement des stats inutiles",
        "analysis.s5a.desc": "Chaque statistique inutile est convertie en la statistique utile la plus précieuse disponible, avec le même nombre de rolls.",
        "analysis.s5b.title": "Rolls au maximum",
        "analysis.s5b.desc": "Même répartition de rolls que vos artéfacts actuels, mais chaque roll individuel remplacé par sa valeur maximale possible.",
        "analysis.s5b.unavailable": (stars) => `Artéfact ${stars}★ — Analyse indisponible`,

        "analysis.s6.title": "Simulateur de reroll",
        "analysis.s6.desc": "Évaluez s'il est rentable de remodeler les rolls de vos artéfacts (Poussière d'illumination) selon les probabilités réelles.",
        "analysis.s6.mathTooltip": "Plutôt que de recourir à un échantillonnage aléatoire, ce module construit la distribution de probabilité analytique exacte de chaque artéfact 5★ +20 en dissociant d'abord la contribution invariante de ses rolls initiaux (+0) de la fraction redistribuable issue de ses améliorations (+4 à +20), tout en inférant s'il provient d'une pièce à 3 lignes (4 améliorations) ou à 4 lignes (5 améliorations). En verrouillant automatiquement les deux substats les mieux pondérées pour votre build, le moteur applique la loi exacte du plancher de garantie K = max(G, Binomial(N, 0,5)) propre au palier sélectionné (2+, 3+ ou 4+ garantis), puis convolue l'ensemble des répartitions combinatoires avec les quatre paliers équiprobables de qualité de roll (70 %, 80 %, 90 % et 100 %) afin d'en déduire rigoureusement la probabilité d'amélioration, le risque de régression et l'espérance de gain sur 100.",
        "analysis.s6.gainPotential": "Chances de gain",
        "analysis.s6.lossRisk": "Risque de perte",
        "analysis.s6.tierLabel": "Palier garanti :",
        "analysis.s6.tier2": "2+ garantis",
        "analysis.s6.tier3": "3+ garantis",
        "analysis.s6.tier4": "4+ garantis",
        "analysis.s6.tierHint2": "Remodelage standard : au moins 2 améliorations garanties sur les 2 substats choisies.",
        "analysis.s6.tierHint3": "Remodelage avancé (paliers 1 et 2 / 6 et 12 poussières) : au moins 3 améliorations garanties sur les 2 substats choisies.",
        "analysis.s6.tierHint4": "Remodelage décrété (palier 3 / 18 poussières) : au moins 4 améliorations garanties sur les 2 substats choisies.",
        "analysis.s6.expectedDelta": (delta) => `Espérance : ${delta >= 0 ? '+' : ''}${delta} pts`,

        // ── Messages des fonctions de conseil ─────────────
        // getCritAdvice
        "advice.crit.noCrit": "Ce personnage ne dépend pas des statistiques critiques.",
        "advice.crit.overcap": (cr) => `Taux CRIT excédentaire (${cr}%). Le surplus a été déduit de votre score global.`,
        "advice.crit.perfect100": "Taux CRIT parfait. Misez absolument tout sur les DGT CRIT.",
        "advice.crit.highCDLowCR": (cr, cd) => `Taux CRIT excellent (${cr}%), mais vos DGT CRIT (${cd}%) sont trop faibles. Rééquilibrez !`,
        "advice.crit.above90": "Taux CRIT largement suffisant (plus de 90%). Cherchez un maximum de DGT CRIT.",
        "advice.crit.above80": "Taux CRIT suffisant (plus de 80%). En obtenir plus est utile, mais le DGT CRIT devient prioritaire.",
        "advice.crit.highCDLowCR2": (cd, cr) => `Vous avez beaucoup de DGT CRIT (${cd}%) mais votre Taux CRIT (${cr}%) est trop bas pour en profiter !`,
        "advice.crit.above70": "Taux CRIT passable (plus de 70%). Essayez de vous rapprocher des 80%.",
        "advice.crit.above60": "Taux CRIT insuffisant (plus de 60%). Vos grosses attaques rateront trop souvent leur coup critique.",
        "advice.crit.below60": "Taux CRIT largement insuffisant (moins de 60%). Fixez ce problème d'urgence avant de chercher d'autres stats.",
        "advice.crit.preferCR": (cr, cd) => `Déséquilibre vers les DGT CRIT (${cr}% / ${cd}%) : priorisez désormais le Taux CRIT.`,
        "advice.crit.preferCD": () => `Équilibre CRIT sain : priorisez désormais les DGT CRIT.`,
        "advice.crit.preferCDLowCR": (cr) => `Ratio encore perfectible (${cr}% TC) : montez le DGT CRIT tout en visant 80%+ TC.`,
        "advice.crit.balanced": () => `Ratio CRIT optimal : Taux CRIT et DGT CRIT apportent un gain équivalent.`,
        "advice.crit.balancedClimb": () => `Ratio CRIT équilibré : continuez d'augmenter TC et DC ensemble.`,
        "advice.crit.preferScaling": (statName) => `Saturation CRIT détectée : un roll de ${statName} devient plus rentable que du CRIT.`,
        "advice.crit.marginalLabel": "Priorité (+1 roll)",
        "advice.crit.marginalTooltip": (summary) => `Ordre de rentabilité calculé sur votre multiplicateur Base × CRIT (hors réactions et bonus plats) : ${summary}.`,
        "advice.crit.pillTooltip": (statName, prefix, pct) => `1 roll moyen de ${statName} : ${prefix}${pct}% de DGT estimés (multiplicateur Base × CRIT).`,
        "advice.crit.pillTooltipCapped": (statName) => `${statName} au plafond (100%) : aucun gain CRIT supplémentaire.`,
        "advice.crit.rankMax": "Cap",
        "advice.crit.marginalEmHint": "Ce build repose aussi sur la Maîtrise Élémentaire pour ses réactions, non chiffrée ici.",
        "advice.crit.marginalPureEmHint": "Scaler EM pur : ~EM estime l'apport relatif d'un roll sur votre EM totale (hors courbe non linéaire des réactions).",
        "advice.crit.marginalSplitHint": "Personnage en split-scaling : l'impact réel dépend aussi de sa statistique secondaire.",
        "advice.crit.tagEm": "EM",
        "advice.crit.tagSplit": "Split",
        "advice.crit.tagSplitEm": "Split/EM",
        "advice.crit.shortCR": "TC",
        "advice.crit.shortCD": "DC",
        "advice.crit.short_atk_": "ATQ%",
        "advice.crit.short_hp_": "PV%",
        "advice.crit.short_def_": "DÉF%",
        "advice.crit.short_eleMas": "EM",

        // getSetRecommendation
        "advice.set.best": "Vous utilisez le meilleur set recommandé !",
        "advice.set.good": (name) => `Set correct, mais <b>${name} (4p)</b> serait optimal.`,
        "advice.set.bad": (name) => `Set non optimal. Visez <b>${name} (4p)</b> pour maximiser les dégâts.`,

        // getMainStatAdvice
        "advice.mainStat.title.ok": "Statistiques Principales",
        "advice.mainStat.ok": "Votre sablier, votre coupe et votre diadème ont tous les trois une statistique principale optimale.",
        "advice.mainStat.title.problem": "Problème Statistique Principale",
        "advice.mainStat.empty": "Aucun artéfact équipé.",

        // getOffPieceAdvice
        "advice.offPiece.empty": "Aucun artéfact équipé.",
        "advice.offPiece.incomplete": "Équipez complètement votre personnage pour évaluer la pertinence de sa pièce hors-set.",
        "advice.offPiece.rainbow": "Équipez votre personnage d'un set 4p ou 2p/2p pour avoir des conseils sur votre pièce hors-set.",
        "advice.offPiece.5of5": (setName, piece, score) =>
            `Vous utilisez 5 pièces du set <b>${setName}</b>. Votre <b style="color: #aaa;">${piece}</b> étant statistiquement la plus faible (Score: ${score}), vous devriez la remplacer par une meilleure pièce hors-set.`,
        "advice.offPiece.good": (piece) => `Excellente pièce hors-set <b style="color: #aaa;">(${piece})</b>. Cette dernière porte votre build vers le haut.`,
        "advice.offPiece.ok": (piece) => `Votre pièce hors-set <b style="color: #aaa;">(${piece})</b> suffit pour l'instant en vue de la rareté de sa stat principale.`,
        "advice.offPiece.bad": (piece) => `Votre pièce hors-set <b style="color: #aaa;">(${piece})</b> est sous la moyenne du score de votre build. Vous devriez en chercher une autre dans votre inventaire ou permettre à une autre pièce d'être hors-set.`,

        // getTalentAdvice
        "advice.talent.title": "Aptitudes",
        "advice.talent.ok": "Vos aptitudes sont au niveau recommandé.",
        "advice.talent.critical": (str) => `Améliorer ${str} est important pour ce personnage.`,
        "advice.talent.info": (str) => `Améliorer ${str} est recommandé pour ce personnage.`,
        "advice.talent.item": (label, lvl) => `votre <b style="color: #aaa;">${label}</b> au niv ${lvl}`,
        "advice.talent.auto": "Attaque Normale",
        "advice.talent.skill": "Compétence",
        "advice.talent.burst": "Déchaînement",
        "talents.auto": "Attaque Normale",
        "talents.skill": "Compétence",
        "talents.burst": "Déchaînement",

        // getSetForcingAdvice
        "advice.setForce.title.ok": "Pas de forçage de set d'artéfacts",
        "advice.setForce.title.warning": "Forçage de set d'artéfacts",
        "advice.setForce.ok2p2p": "Set d'artéfacts 2 pièces / 2 pièces optimal et de bonne qualité.",
        "advice.setForce.okRainbow": "Vous utilisez un build arc-en-ciel.",
        "advice.setForce.okQuality": "Set d'artéfacts optimal et de bonne qualité.",
        "advice.setForce.weak": "Vous forcez un set d'artéfacts de 4 pièces avec des artéfacts faibles. Vous devriez essayer une alternative.",
        "advice.setForce.weakHint2p": "Ce personnage fonctionne très bien en set d'artéfacts 2 pièces / 2 pièces, n'hésitez pas à casser votre set d'artéfacts actuel pour de meilleures stats.",
        "advice.setForce.okQualityOffMeta": "Vos artéfacts sont de bonne qualité, mais ce set 4 pièces n'est pas recommandé pour ce personnage.",
        "advice.setForce.empty": "Aucun artéfact équipé.",
        "advice.setForce.incomplete": "Équipez complètement votre personnage pour évaluer la pertinence de vos bonus de set.",

        // getMetaSetAdvice
        "advice.metaSet.title.ok": "Choix du set d'artéfacts",
        "advice.metaSet.title.optimize": "Optimisation du set d'artéfacts",
        "advice.metaSet.title.problem": "Problème de set d'artéfacts",
        "advice.metaSet.ok": "Vous utilisez l'un des meilleurs sets d'artéfacts recommandés pour ce personnage.",
        "advice.metaSet.good": (rec) => `Votre set actuel est correct, mais pour maximiser le build, le set d'artéfacts recommandé est : ${rec}.`,
        "advice.metaSet.bad": (rec) => `Votre set d'artéfacts actuel ne correspond pas aux standards du personnage. Vous devriez opter pour le set d'artéfacts ${rec}.`,

        // getWeaponAdvice
        "advice.weapon.title": "Niveau de l'arme",
        "advice.weapon.none": "Aucune arme équipée.",
        "advice.weapon.low": "Améliorez votre arme au niveau 90 pour maximiser son ATQ de base et sa statistique additionnelle.",
        "advice.weapon.ok": "Votre arme est au niveau maximum.",

        // getRNGAdvice / RollEfficiency
        "advice.rng.title": "Qualité des rolls",
        "advice.rng.low": (pct) => `L'efficacité moyenne de vos rolls est faible (${pct}%). Vous perdez des statistiques potentielles.`,
        "advice.rng.medium": (pct) => `L'efficacité moyenne de vos rolls est correcte (${pct}%).`,
        "advice.rng.good": (pct) => `L'efficacité moyenne de vos rolls est bonne (${pct}%).`,
        "advice.rng.high": (pct) => `L'efficacité moyenne de vos rolls est excellente (${pct}%). Très peu de pertes de valeur.`,
        "advice.rng.efficiency": "Efficacité des rolls",

        // getERAdvice
        "advice.er.title.ok": "Recharge d'Énergie",
        "advice.er.title.low": "Manque de Recharge d'Énergie",
        "advice.er.title.excess": "Excès de Recharge d'Énergie",
        "advice.er.ok": (cur, tgt) => `Votre ER (${cur}%) est idéale pour cet archétype (Cible : ${tgt}%).`,
        "advice.er.low": (cur, tgt) => `Vous avez ${cur}% d'ER, mais cet archétype demande environ <b>${tgt}%</b>. Vos rotations risquent de bloquer.`,
        "advice.er.excess": (cur, tgt) => `Vous avez ${cur}% d'ER, ce qui est bien au-dessus du nécessaire (${tgt}%). Essayez de troquer de l'ER contre d'autres stats.`,
        "advice.er.target": "Cible :",

        // getLevelAdvice
        "advice.level.title": "Niveau du Personnage",
        "advice.level.low": "Améliorez votre personnage au niveau 90 pour maximiser ses statistiques.",
        "advice.level.ok": "Votre personnage est au niveau 90.",
        "advice.level.ascended": "Niveau 95 atteint grâce à une Masterless Stella Fortuna. Vous avez dépassé le cap standard de 90 !",
        "advice.level.legendary": "Niveau 100 atteint grâce à 3 Masterless Stella Fortuna. Bien joué !",

        // getFarmDifficulty
        "farm.easy": "Facile",
        "farm.medium": "Relativement facile",
        "farm.hard": "Relativement difficile",
        "farm.veryHard": "Difficile",
        "farm.extreme": "Très difficile",

        // calculateRerollMetrics badges
        "reroll.na.stars": (stars) => `Artéfact ${stars}★ — Non applicable`,
        "reroll.na.level": (lvl) => `Niveau ${lvl}/20 — Montez l'artéfact avant d'analyser`,
        "reroll.neutral": "Neutre",
        "reroll.trash": "Reroll pas pertinent",
        "reroll.tooRisky": "Trop risqué",
        "reroll.recommended": "Reroll recommandé",
        "reroll.optimizable": "Optimisable",
        "reroll.notWorth": "Peu rentable",

        // simulateDeadStatReplacements
        "sim.title": "Optimisation des substats mortes",
        "sim.replace": (dead, target) => `Remplacer ${dead} par ${target} :`,
        "sim.range": "à",
        "ui.and": " et ",

        // ── Onboarding ────────────────────────────────────
        "ob.step": (cur, tot) => `Étape ${cur} / ${tot}`,
        "ob.prev": "Précédent",
        "ob.next": "Suivant",
        "ob.finish": "C'est parti !",
        "ob.close": "Fermer le tutoriel",
        "ob.screenshot": "Screenshot à venir",

        "ob.s1.title": "Préparez votre vitrine",
        "ob.s2.title": "Score & Grade : deux lectures",
        "ob.s3.title": "Lisez votre build d'un coup d'œil",
        "ob.s4.title": "Vérifiez vos Buffs Actifs",
        "ob.s5.title": "La section Analyse & Conseils",
        "ob.s6.title": "Le Bilan de compte (Roadmap)",
        "ob.s7.title": "Les Classements (Leaderboards)",

        // ── Badges (nom, description) ──────────────────────
        "badge.masterEndgame.name": "Maître de l'Endgame",
        "badge.masterEndgame.desc": "A conquis les Abysses, le Théâtre et le Carnage. Respect absolu.",
        "badge.abyssArchon.name": "Archon des Abysses",
        "badge.abyssArchon.desc": "A obtenu 36 étoiles dans les Profondeurs spiralées.",
        "badge.theaterStar.name": "Étoile du Théâtre",
        "badge.theaterStar.desc": "A brillé dans le Théâtre de l'Imaginarium.",
        "badge.carnageKing.name": "Roi du Carnage",
        "badge.carnageKing.desc": "A vaincu les pires horreurs du Carnage Chtonien.",
        "badge.legend.name": "Mythe Vivant",
        "badge.legend.desc": "Carnage Chtonien Difficulté 6 complété en moins de 180s. Vous avez officiellement 'fini' le jeu.",
        "badge.carnagePlague.name": "Fléau du Carnage",
        "badge.carnagePlague.desc": "Difficulté 6 du Carnage Chtonien complétée. Les monstres vous craignent.",
        "badge.arcanaMaster.name": "Oracle des Arcanes",
        "badge.arcanaMaster.desc": "12 étoiles et 2 Arcanums au Théâtre de l'Imaginarium. Les cartes de Barbeloth n'ont plus aucun secret pour vous.",
        "badge.veteran.name": "Vétéran Endurci",
        "badge.veteran.desc": "Niveau d'aventure 60 atteint. Il est temps d'aller toucher de l'herbe.",
        "badge.perfection.name": "Perfection Inatteignable",
        "badge.perfection.desc": "Plus de 95% d'efficacité moyenne. Vos artéfacts n'ont aucun défaut.",
        "badge.oneTrick.name": (nom) => `${nom} One Trick`,
        "badge.oneTrick.desc": (nom) => `Votre vitrine entière est dédiée à ${nom}.`,
        "badge.hiddenCollection.name": "Collection Cachée",
        "badge.hiddenCollection.desc": "Moins de 12 personnages exposés. Vous gardez vos secrets.",
        "badge.whale.name": "Baleine",
        "badge.whale.desc": "Un personnage 5 étoiles temporaire C6 détecté.",
        "badge.narval.name": "Le Narval",
        "badge.narval.desc": "Plusieurs personnages 5 étoiles temporaires C6 détectés. Vous êtes un actionnaire HoyoVerse ou quoi ?",
        "badge.lucky.name": "Touché par la Grâce",
        "badge.lucky.desc": (rng) => `RNG moyenne exceptionnelle (${rng}%). Le jeu vous aime.`,
        "badge.cursed.name": "Maudit par la RNG",
        "badge.cursed.desc": (rng) => `RNG moyenne catastrophique (${rng}%).`,
        "badge.divine.name": "Réunion Divine",
        "badge.divine.desc": "Votre vitrine rassemble au moins 4 Archons. Le Mont Olympe vous envie.",
        "badge.tripleCrown.name": "Triple Couronne",
        "badge.tripleCrown.desc": "Vous avez investi 3 couronnes sur un même personnage. Dévouement royal.",
        "badge.leviathan.name": "Léviathan",
        "badge.leviathan.desc": "Personnage 5★ temporaire C6 avec arme 5★ R5 détecté. Merci de financer le jeu !",
        "badge.allInCrit.name": "All-in Crit",
        "badge.allInCrit.desc": "Plus de 300% de DGT CRIT détecté. Si ça critique, ça désintègre.",
        "badge.surgical.name": "Précision Chirurgicale",
        "badge.surgical.desc": "100% de Taux Critique atteint. Vous ne laissez aucune place au hasard.",
        "badge.bruteForce.name": "Le Bourrin",
        "badge.bruteForce.desc": "Plus de 3500 d'ATQ. Frapper fort est la seule tactique que vous connaissez.",
        "badge.brickWall.name": "Mur de Briques",
        "badge.brickWall.desc": "Plus de 3500 de DEF. Inébranlable et incassable.",
        "badge.diogenes.name": "Le Clochard Céleste",
        "badge.diogenes.desc": "Un personnage 5 étoiles avec une arme de 3 étoiles ou moins. Mais pourquoi ?",
        "badge.powerPlant.name": "Centrale Électrique",
        "badge.powerPlant.desc": "Au moins un perso dépasse les 200% d'ER. Déchaînement infini !",
        "badge.asthmatic.name": "Asthmatique",
        "badge.asthmatic.desc": "Exactement 100% d'ER sur un perso. Vous courez après les particules.",
        "badge.alchemist.name": "Alchimiste",
        "badge.alchemist.desc": "Plus de 1000 de ME détecté. Les réactions sont votre religion.",
        "badge.casino.name": "Casino Impact",
        "badge.casino.desc": "Ratio Crit extrême sur un DPS (<40% TC / >200% DC).",
        "badge.hpTank.name": "Increvable",
        "badge.hpTank.desc": "Au moins un personnage dépasse les 60 000 PV !",
        "badge.impostor.name": "Imposteur",
        "badge.impostor.desc": "Une de vos pièces d'artéfact a une stat principale totalement inadaptée.",
        "badge.qiqiCurse.name": "Malédiction de la Perma",
        "badge.qiqiCurse.desc": "Personnage de la bannière permanente C6 détecté. On respecte la douleur des 50/50 perdus.",
        "badge.nudist.name": "En Grève",
        "badge.nudist.desc": "Ce personnage HL refuse de travailler tant qu'il n'aura pas d'artéfacts.",
        "badge.intern.name": "Le Stagiaire",
        "badge.intern.desc": "Ce personnage de bas niveau s'est perdu dans votre vitrine.",
        "badge.aloy.name": "Voyageur Temporel",
        "badge.aloy.desc": "Aloy détectée. Vous êtes l'un des 12 derniers joueurs à vous souvenir d'elle.",
        "badge.tiersMonde.name": "Tiers-Monde",
        "badge.tiersMonde.desc": "Un personnage niveau 90 avec une arme 3★. Si c'est bête mais que ça marche...",
        "badge.akasha.name": "Akashamaxxing",
        "badge.akasha.desc": "Vous avez bourré les stats critiques sur un personnage qui n'en a pas besoin. Tout pour le Top 1%, rien pour l'équipe.",
        "badge.hipster.name": "Le Hipster",
        "badge.hipster.desc": "La tier-list ? Connais pas. Vous jouez ce que vous aimez, et vous le jouez bien.",
        "badge.asocial.name": "L'Asocial",
        "badge.asocial.desc": "Personnage maxé Niveau 90, mais avec un niveau d'affinité en dessous de 5.",
        "badge.forgemaster.name": "Forge Ambulante",
        "badge.forgemaster.desc": "Au moins la moitié de vos personnages affichés utilisent une arme 5 étoiles.",
        "badge.holyGrail.name": "Le Saint Graal",
        "badge.holyGrail.desc": "Possède un artéfact dépassant les 50 de Valeur Critique (CV). Une véritable relique divine.",
        "badge.89.name": "89 Enjoyer",
        "badge.89.desc": "On économise les leçons du héros jusqu'au bout !",
        "badge.emblemFan.name": "Accro à l'Emblème",
        "badge.emblemFan.desc": "Vous passez trop de temps dans le domaine de Momiji.",
        "badge.favSect.name": "Secte de Favonius",
        "badge.favSect.desc": "La moitié de l'équipe a une arme de Favonius. Bonjour les particules blanches !",
        "badge.rainbow.name": "Artiste Arc-en-ciel",
        "badge.rainbow.desc": "Une bonne partie de votre vitrine n'a aucun bonus 4 pièces !",
        "badge.pacifist.name": "Pacifiste",
        "badge.pacifist.desc": "Un personnage haut niveau mais avec des aptitudes utiles non montées.",
        "badge.f2p.name": "F2P By The Way",
        "badge.f2p.desc": "La majorité de votre vitrine est composée de 4 étoiles.",
        "badge.champLeague.name": "Ligue des Champions",
        "badge.champLeague.desc": "Aucun 4 étoiles. Seule l'élite a le droit de figurer sur votre profil.",
        "badge.bondUnbreakable.name": "Lien Indéfectible",
        "badge.bondUnbreakable.desc": "Niveau d'affinité 10 sur toute la vitrine. Vous aimez vraiment vos persos.",
        "badge.monopoly.name": (elem) => `Monopole ${elem}`,
        "badge.monopoly.desc": "Vitrine 100% mono-élément. Les autres éléments n'existent pas pour vous.",
        "badge.supremacy.name": (elem) => `Suprématie ${elem}`,
        "badge.supremacy.desc": "La majorité de votre vitrine partage cet élément.",
        "badge.archivist.name": "Érudit d'Irminsul",
        "badge.archivist.desc": "Plus de 1700 succès déverrouillés. Teyvat n'a absolument plus aucun secret pour vous.",
        "badge.fatui.name": "Exécuteur Fatui",
        "badge.fatui.desc": "La vitrine rassemble au moins trois Exécuteurs. Une véritable réunion de famille de Snezhnaya.",
        "badge.hospital.name": "Hôpital de Teyvat",
        "badge.hospital.desc": "Votre vitrine est une véritable clinique. Vous refusez catégoriquement de voir vos personnages perdre le moindre PV.",
        "badge.tourist.name": "Touriste",
        "badge.tourist.desc": "Niveau d'Aventure élevé, mais moins de 1000 succès. Vous jouez au jeu au moins ?",
        "badge.xianglingCatch.name": "Guoba, get them !",
        "badge.xianglingCatch.desc": "La cuisinière équipée de La Prise est de sortie.",
        "badge.magieInterdite.name": "Magie Interdite",
        "badge.magieInterdite.desc": "Histoire des chasseurs de dragon équipée. L'arme ultime des supports qui savent ce qu'ils font.",
        "badge.bennettC6.name": "Point de non-retour",
        "badge.bennettC6.desc": "Vous avez activé la C6 de Bennett. Le point rouge a finalement eu raison de vous.",
        "badge.donutHonte.name": "Le Donut de la Honte",
        "badge.donutHonte.desc": "Vous avez équipé une arme 'Donut' (Lueur ou Splendeur) sur un personnage. C'était l'arme 5 étoiles de la bannière ou c'est un choix douteux ?",
        "badge.zibaiAube.name": "Adepte Poney Blanc",
        "badge.zibaiAube.desc": "Zibai équipé du Messager de l'Aube. Un choix d'initié.",
        "badge.creche.name": "Crèche",
        "badge.creche.desc": "Votre vitrine compte de nombreux enfants. L'équipe d'exploration la plus mignonne de Teyvat.",
        "badge.animalier.name": "Refuge Animalier",
        "badge.animalier.desc": "Trop d'animaux (ou de personnes avec des oreilles d'animaux) dans cette vitrine. Pensez à acheter des croquettes.",
        "badge.celestia.name": "L'Élu de Célestia",
        "badge.celestia.desc": "Absolument tous les rolls d'un personnage sont tombés sur des statistiques utiles. Vous avez vaincu les mathématiques.",
        "badge.offensiveAnomaly.name": "Anomalie Offensive",
        "badge.offensiveAnomaly.desc": "0 Maîtrise Élémentaire, 100% de Recharge d'Énergie, avec 5 artéfacts +20 sur un personnage. La brutalité pure.",
        "badge.og.name": "OG",
        "badge.og.desc": "Votre UID indique que vous étiez là dès les premiers jours du jeu. Un véritable vétéran de la première heure.",
        "badge.starter.name": "Starter Pack",
        "badge.starter.desc": "Amber, Kaeya et Lisa sont réunis dans votre vitrine. Une loyauté indéfectible aux racines de l'aventure.",
        "badge.plombier.name": "Plomberie Dramatique",
        "badge.plombier.desc": "Furina équipée du 'Passeur du Fleuve cendré'. Un choix d'accessoire... audacieux pour une idole.",
        "badge.sandrone.name": "Sceau du Créateur",
        "badge.sandrone.desc": "Vous avez placé Sandrone dans votre vitrine. Le créateur du site valide officiellement vos excellents goûts.",
        "badge.creator.name": "Le Créateur",
        "badge.creator.desc": "Le cerveau derrière ce site. Coucou c'est moi !",
        "badge.contributor.name": "Contributeur",
        "badge.contributor.desc": "A aidé à forger cet outil. La communauté vous remercie !",
        "badge.bestie.name": "Bestie !",
        "badge.bestie.desc": "Ami(e) VIP du créateur. Un statut hautement privilégié.",
        "badge.raidenCatch.name": "La Pêche à l'Éternité",
        "badge.raidenCatch.desc": "La toute-puissante Shogun se bat avec une fourche à poisson. L'éternité attendra, il y a des poissons à attraper.",
        "badge.zhongliTassel.name": "L'Archon Fauché",
        "badge.zhongliTassel.desc": "Le créateur des Moras est tellement fauché qu'il utilise une lance 3 étoiles tueuse de blobs.",
        "badge.hearth.name": "Foyer de l'Âtre",
        "badge.hearth.desc": "Père et ses enfants sont réunis. Le Foyer de l'Âtre ne laisse jamais les siens derrière.",
        "badge.kamisato.name": "Commission Yashiro",
        "badge.kamisato.desc": "L'illustre Clan Kamisato au grand complet. L'élégance, le devoir, et quelqu'un pour passer le balai.",
        "badge.arataki.name": "Gang Arataki",
        "badge.arataki.desc": "Le glorieux Gang Arataki est dans la place ! Heureusement que Shinobu est là pour gérer le budget.",
        "badge.adepti.name": "Adeptes de Liyue",
        "badge.adepti.desc": "Les êtres illuminés veillent sur votre vitrine. L'héritage de Liyue est entre de bonnes mains.",
        "badge.sumeru.name": "Amis de Sumeru",
        "badge.sumeru.desc": "Le quatuor de l'Académie est réuni. Préparez-vous pour des disputes de loyer et des blagues douteuses.",
        "badge.mermonia.name": "Palais Mermonia",
        "badge.mermonia.desc": "La Cour de Fontaine est en session. La justice sera rendue avec la plus grande des théâtralités.",
        "badge.stellaFortuna.name": "Stella Fortuna",
        "badge.stellaFortuna.desc": "A dépensé 3 Masterless Stella Fortuna sur un personnage pour l'amener au niveau 100. La chance (ou le portefeuille) sourit aux audacieux.",
        "badge.onsetGoblet.name": "Miracle On-Set",
        "badge.onsetGoblet.desc": "Possède une Coupe élémentaire on-set (4 pièces) dépassant les 40 de Valeur Critique (CV). Une relique quasi mythique.",
        "badge.almostCrit.name": "99% = 50%",
        "badge.almostCrit.desc": "Un DPS bloqué entre 98% et 99,9% de Taux Critique. On sait tous que le prochain Déchaînement ne va pas crit.",
        "badge.goldenRatio.name": "Le Ratio d'Or",
        "badge.goldenRatio.desc": "Un DPS atteint l'équilibre parfait du ratio 1:2 (TC/DC à ±2% près, avec ≥60% TC). La perfection mathématique.",
        "badge.setPurist.name": "Puriste du 5/5",
        "badge.setPurist.desc": "Un personnage équipé de 5 pièces du même set. Les pièces hors-set ? Connais pas.",
        "badge.flatDefMagnet.name": "Aimant à DEF Flat",
        "badge.flatDefMagnet.desc": "Possède un artéfact +20 avec au moins 80 de DEF plate. La douleur a un chiffre.",
        "badge.hauteCouture.name": "Haute Couture",
        "badge.hauteCouture.desc": "Au moins 3 personnages portent une tenue alternative. Chiori valide officiellement votre garde-robe.",
        "badge.crownHoarder.name": "Syndrome du 9/9/9",
        "badge.crownHoarder.desc": "Un personnage bloqué à 9/9/9 d'aptitudes. Vous gardez vos couronnes pour « plus tard » depuis la 1.0.",
        "badge.fourStarGlory.name": "Gloire aux 4★",
        "badge.fourStarGlory.desc": "Un personnage 4 étoiles niveau 90+ et Triple Couronné. Pas besoin d'être 5★ pour régner.",
        "badge.eliteAbsolute.name": "Élite Absolue",
        "badge.eliteAbsolute.desc": "Au moins 8 personnages exposés et aucun build en dessous du rang S. L'excellence incarnée.",
        "badge.fontainePrisoner.name": "Prisonnier de Fontaine",
        "badge.fontainePrisoner.desc": "Au moins 3 personnages en 4 pièces Chasseur de la Maréchaussée ou Troupe Dorée. Vous avez élu domicile au donjon de Fontaine.",
        "badge.tumaini.name": "Tumaini",
        "badge.tumaini.desc": "Au moins 3 personnages en 4 pièces Codex d'obsidienne ou Parchemin du héros de la Cité de braise. Natlan coule dans vos veines.",
        "badge.nouvelleLune.name": "Nouvelle Lune",
        "badge.nouvelleLune.desc": "Au moins 3 personnages en 4 pièces Sérénade de la lune soyeuse ou Nuit de la révélation céleste. Béni par la lune de Nod-Krai.",
        "badge.twinWeapons.name": "Jumeaux d'Armes",
        "badge.twinWeapons.desc": "Au moins 2 personnages équipent exactement la même arme 5★. Pourquoi raffiner quand on peut équiper toute l'équipe ?",
        "badge.knightsFavonius.name": "Ordre de Favonius",
        "badge.knightsFavonius.desc": "Au moins 4 Chevaliers de Favonius réunis dans votre vitrine. Mondstadt peut dormir sur ses deux oreilles.",

        // ── Accessibilité (Balises Alt) ───────────────────
        "ui.alt.achievements": "Succès",
        "ui.alt.theater": "Théâtre de l'Imaginarium",
        "ui.alt.arcanum": "Arcanum",
        "ui.alt.abyss": "Profondeurs spiralées",
        "ui.alt.stygian": "Carnage Chtonien",
        "ui.alt.kofi": "Icône Ko-fi",
        "ui.alt.weapon": "Arme",
        "ui.alt.avatar": "Avatar du joueur",
        "ui.endgame.act": (n) => `Acte ${n}`,
        "ui.endgame.arcanum": (n) => `${n} Arcanum`,
        "ui.endgame.arcanums": (n) => `${n} Arcanums`,
        "ui.endgame.diff": (n) => `Diff. ${n}`,

        // ── getText fallbacks ─────────────────────────────
        "data.unknown": "Inconnu",
        "data.loading": "Chargement...",
        "data.unknownPlayer": "Joueur inconnu",
        "data.traveler": "Voyageur",

        // ── Thèmes ────────────────────────────────────────
        // "theme.dark": "Sombre Classique",
        "theme.abyssal": "Fond Abyssal",
        "theme.sea": "Mer Primordiale",
        "theme.wish": "Vœu de Minuit",
        // "theme.guild": "Guilde des Aventuriers",
        "theme.celestia": "Nuit Céleste",
        "theme.frostmoon": "Lune de Givre",

        "wtl.or": "ou",
        "wtl.anyChoice": "Au choix",
        "wtl.chooseAmong": (n) => `${n} au choix parmi :`,
        "wtl.offSetPiece": "Pièce Hors-Set",
        "wtl.anySet": "Set au choix",
        "analysis.s3.noSwapOn": (piece) => `Aucun échange<br>avantageux détecté<br>sur ${piece}`,

        // ── Menu statique ─────────────────────────────────
        "nav.home": "Accueil",
        "nav.about": "À propos",
        "nav.changelog": "Notes de mise à jour",
        "nav.team": "L'équipe",
        "nav.privacy": "Confidentialité",
        "nav.leaderboards": "Classements",

        // ── Pages statiques ───────────────────────────────
        "page.about.title": "guoba.gg",
        "page.changelog.title": "Patch Notes",
        "page.changelog.lead": "Retrouvez ici l'historique des mises à jour et nouveautés de guoba.gg.",
        "page.changelog.versions_label": "Versions :",
        "page.changelog.latest_badge": "Dernière",
        "page.changelog.toc_title": "Sur cette page",
        "page.changelog.published_on": "Publié le",
        "page.changelog.read_time": (min) => `~${min} min de lecture`,
        "page.changelog.scroll_to_top": "Haut de page",
        "page.about.lead": "Un optimiseur de builds Genshin Impact indépendant, conçu par des joueurs, pour des joueurs.",
        "page.about.q1.title": "Qu'est-ce que guoba.gg ?",
        "page.about.q1.p1": "<strong>guoba.gg</strong> réinvente l'optimisation sur Genshin Impact. Bien plus qu'une simple calculatrice, c'est un véritable <strong>coach virtuel</strong> : en entrant votre UID, l'outil évalue la qualité mathématique pure de vos équipements via un double système de score et de grade, simule vos statistiques réelles en combat sous buffs, et vous guide pas à pas pour perfectionner votre personnage.",
        "page.about.q1.p2": "Le projet est né d'une frustration simple : le besoin d'avoir un outil précis, immersif et proactif pour orienter ses choix de farm sans avoir à ouvrir un tableur.",
        "page.about.q2.title": "Comment ça fonctionne ?",
        "page.about.q2.c1.title": "Récupération",
        "page.about.q2.c1.desc": "Vos données sont lues via l'API publique d'<a href=\"https://enka.network\" target=\"_blank\" rel=\"noopener\">Enka.Network</a> à partir de votre UID. Aucun compte, aucun mot de passe, et vos données sont en local.",
        "page.about.q2.c2.title": "Calcul",
        "page.about.q2.c2.desc": "Chaque artéfact est évalué selon les tables de rolls officielles du jeu, pondéré par les besoins de votre personnage et ajusté selon vos bonus de set.",
        "page.about.q2.c3.title": "Coaching visuel",
        "page.about.q2.c3.desc": "Les résultats s'affichent sous forme de fiches immersives avec des grades, des graphiques et des recommandations d'actions immédiates.",
        "page.about.q2.c4.title": "Partage & Export",
        "page.about.q2.c4.desc": "Générez une fiche visuelle de votre personnage en un clic, ou partagez directement le lien de votre profil avec la communauté pour comparer vos builds.",
        "page.about.q3.title": "Ce que guoba.gg n'est pas",
        "page.about.q3.l1": "Ce n'est <strong>pas</strong> un outil officiel de HoYoverse.",
        "page.about.q3.l2": "Ce n'est <strong>pas</strong> un simulateur de dégâts ou un classement de speedrun.",
        "page.about.q3.l3": "Ce n'est <strong>pas</strong> une base de données de tier lists.",
        "page.about.q3.note": "L'outil se concentre sur la <strong>qualité de votre investissement</strong> : vos artéfacts sont-ils mathématiquement excellents, votre build est-il bien équilibré en jeu, et que devez-vous farmer en priorité absolue ?",
        "page.about.q4.title": "Open source & contributions",
        "page.about.q4.desc": "Le projet est ouvert aux retours de la communauté. Si vous repérez une erreur dans les poids d'un personnage, une stat mal calculée ou souhaitez proposer une amélioration, rejoignez le Discord.",
        "page.404.title": "Page introuvable — guoba.gg",
        "page.404.heading": "404",
        "page.404.subheading": "Oups ! Guoba s'est égaré...",
        "page.404.lead": "La page que vous cherchez n'existe pas, a été déplacée ou Guoba l'a mangée en chemin.",
        "page.404.back_home": "Retour à l'accueil",

        // ── Comptes & Authentification ────────────────────
        "account.login.title": "Créer un compte",
        "account.login.desc": "Connectez-vous pour débloquer plus de fonctionnalités",
        "account.login.feature1": "Revendiquer la propriété d'un UID",
        "account.login.feature2": "Se retirer des classements",
        "account.login.feature3": "Sauvegarder vos préférences d'affichage",
        "account.login.feature4": "Comparer vos builds en détail avec les autres",
        "account.login.feature5": "Sauvegarder une archive de vos personnages (au-delà de la vitrine)",
        "account.login.button": "Se connecter avec Discord",
        "account.login.action": "Connexion / Inscription",
        "account.settings.title": "Paramètres du compte",
        "account.settings.linkTitle": "Lier un compte Genshin",
        "account.settings.step1": "Étape 1 :",
        "account.settings.step1Desc": "Entrez votre UID Genshin ci-dessous.",
        "account.settings.placeholder": "Votre UID",
        "account.settings.generate": "Générer un code",
        "account.settings.errorFormat": "Veuillez entrer un UID valide (constitué uniquement de chiffres, 9 à 10 caractères).",
        "account.settings.errorAlreadyLinked": "Cet UID est déjà lié à un autre compte.",
        "account.settings.step2": "Étape 2 :",
        "account.settings.step2Desc": "Copiez ce code dans votre signature en jeu.",
        "account.settings.step3": "Étape 3 :",
        "account.settings.step3Desc": "Déconnectez-vous du jeu pour qu'il actualise les données de votre profil.",
        "account.settings.step4": "Étape 4 :",
        "account.settings.step4Desc": "Cliquez sur Vérifier.",
        "account.settings.verify": "Vérifier",
        "account.settings.errorVerify": "Signature introuvable ou incorrecte. Assurez-vous d'avoir bien quitté le profil en jeu pour que la sauvegarde s'effectue.",
        "account.settings.success": "Compte associé avec succès !",
        "account.settings.linkedTitle": "Compte Genshin associé",
        "account.settings.unlink": "Délier le compte",
        "account.settings.player": "Joueur",
        "account.settings.unlinked": "Pas encore associé",
        "account.settings.verifying": "Vérification en cours...",
        "account.settings.unlinkConfirm": "Voulez-vous vraiment délier votre compte Genshin ?",
        "account.settings.unlinkSuccess": "Compte délié avec succès.",
        "account.settings.unlinkError": "Erreur lors de la déliaison du compte.",
        "account.settings.optoutError": "Erreur lors de la mise à jour des préférences.",
        "account.settings.optout": "Ne pas apparaître dans les classements",
        "account.settings.reduceTransparency": "Réduire les effets de transparence sur le site",
        "account.settings.homeLayout": "Disposition de l'accueil",
        "account.settings.homeLayout.dashboard": "Tableau de bord",
        "account.settings.homeLayout.classic": "Grille classique",
        "account.settings.sidebarDisplay": "Affichage dans la sidebar",
        "account.settings.sidebarDisplay.score": "Score/Grade",
        "account.settings.sidebarDisplay.top": "Top X%",
        "account.settings.sidebarDisplay.both": "Les deux",
        "account.settings.rankingDecimals": "Précision des classements",
        "account.settings.decimals0": "0 décimale",
        "account.settings.decimals1": "1 décimale",
        "account.settings.decimals2": "2 décimales",
        "account.settings.decimals3": "3 décimales",
        "account.settings.preferences": "Préférences",
        "account.settings.appearance": "Apparence",
        "home.today": "Aujourd'hui",
        "home.dailyResetIn": (h, m) => h > 0 ? `Reset dans ${h}h ${String(m).padStart(2, '0')}m` : (m > 0 ? `Reset dans ${m}m` : 'Reset dans < 1m'),
        "home.dailyResetTooltip": (serverName) => `Réinitialisation quotidienne à 04:00 (heure serveur ${serverName})`,
        "home.server": "Serveur",
        "home.serverSelect": "Changer de serveur",
        "home.openRoadmap": "Feuille de route",
        "home.estimatedResin": "résines",
        "home.endgameCycles": "Cycles Endgame",
        "home.newBadge": "Nouveau !",
        "home.stygianOnslaught": "Carnage Chtonien",
        "home.stygianBonusActive": "Bonus d'artéfacts actif",
        "home.stygianBonusDesc": "+1 artéfact bonus toutes les 120 résines",
        "home.stygianBonusBadge": "+1 artéfact / 120 résines !",
        "home.stygianUpcomingBadge": "Bientôt",
        "home.stygianStartsIn": "Disponible dans",
        "home.stygianUpcomingTooltip": (serverName) => `Ouverture prévue sur le serveur ${serverName}`,
        "home.stygianEnded": "Entre deux cycles",
        "home.stygianRecord": "Record personnel",
        "home.stygianBosses": "Boss de la rotation",
        "home.imaginariumTheater": "Théâtre de l'imaginarium",
        "home.requiredElements": "Éléments requis",
        "home.spiralAbyss": "Profondeurs spiralées",
        "home.didYouKnow": "Le saviez-vous ?",
        "home.didYouKnowSubtitle": "Les anecdotes de Sandrone",
        "home.emptyToday": "Aucun besoin de farm identifié pour aujourd'hui.",
        "home.rotationsToday": "Donjons ouverts aujourd'hui",
        "home.prevSlide": "Précédent",
        "home.nextSlide": "Suivant",
        "home.currentEvent": "En ce moment",
        "home.remainingDays": (d) => `${d}j restants`,
        "home.remainingTime": (d, h) => d > 0 ? `Reste ${d}j ${h}h` : (h > 0 ? `Reste ${h}h` : 'Reste < 1h'),
        "home.worldBossAndSpecialty": "Boss du monde & Spécialités",
        "home.recommendedArtifactDomain": "Donjon d'artéfacts conseillé",
        "home.freeDayArtifactDesc": "Rentabilité maximale pour vos personnages",
        "home.dualValue": "Double rentabilité",
        "account.settings.dataManagement": "Gestion des données",
        "account.settings.archivedCount": (c = 0) => `${c} personnage${c > 1 ? 's' : ''} en réserve`,
        "account.settings.archivedReserveTooltip": "Les personnages de votre vitrine en jeu sont automatiquement sauvegardés. S'ils sont retirés de la vitrine, ils restent conservés dans votre réserve afin de continuer à consulter leurs fiches et classements.",
        "account.settings.clearSnapshots": "Effacer la réserve",
        "account.settings.clearSnapshotsConfirm": "Voulez-vous vraiment effacer tous les personnages archivés en réserve pour cet UID ? Cette action est irréversible.",
        "account.settings.clearSnapshotsSuccess": "La réserve de personnages a été effacée avec succès.",
        "account.settings.manageArchive": "Gérer",
        "account.settings.archiveManagerTitle": "Gérer la réserve",
        "account.settings.archiveManagerDesc": "Sélectionnez les personnages à retirer définitivement de votre réserve locale.",
        "account.settings.archiveSearchPlaceholder": "Rechercher un personnage...",
        "account.settings.archiveSelectAll": "Tout sélectionner",
        "account.settings.archiveDeselectAll": "Tout désélectionner",
        "account.settings.archiveEmpty": "Aucun personnage en réserve.",
        "account.settings.archiveNoResults": "Aucun personnage ne correspond à votre recherche.",
        "account.settings.archiveRemoveSelected": (c = 0) => c > 0 ? `Retirer la sélection (${c})` : 'Retirer la sélection',
        "account.settings.archiveRemoveOneAria": (name = '') => `Retirer ${name} de la réserve`,
        "account.settings.archiveRemoveOneConfirm": (name = '') => `Voulez-vous vraiment retirer ${name} de la réserve ? Cette action est irréversible.`,
        "account.settings.archiveRemoveSelectedConfirm": (c = 0) => c > 1 ? `Voulez-vous vraiment retirer ces ${c} personnages de la réserve ? Cette action est irréversible.` : `Voulez-vous vraiment retirer ce personnage de la réserve ? Cette action est irréversible.`,
        "account.settings.archiveRemovedStatus": (c = 0) => c > 1 ? `${c} personnages retirés de la réserve.` : `1 personnage retiré de la réserve.`,
        "account.settings.archiveClearAll": "Tout effacer",
        "account.settings.archiveClose": "Fermer",
        "account.settings.archiveSavedOn": (date = '') => `Archivé le ${date}`,
        "account.settings.logout": "Se déconnecter",
        "account.settings.updateDiscordAvatar": "Mettre à jour la photo de profil Discord",
        "account.auth.missingEnv": "⚠️ [Auth] Variables d'environnement Supabase manquantes pour le client (PUBLIC_SUPABASE_URL / PUBLIC_SUPABASE_ANON_KEY).",
        "account.auth.notConfigured": "Supabase n'est pas configuré correctement sur le client.",
        "account.auth.loginError": "Erreur de connexion :",
        "account.auth.sessionError": "Erreur lors de la vérification de la session :",
        "account.auth.profileNotFound": "Profil introuvable ou erreur :",
        "account.auth.fetchSettingsError": "Erreur lors de la récupération des infos Enka pour les settings",
        "account.auth.fetchProfileError": "Impossible de récupérer le profil",
        "account.auth.verifyError": "Erreur lors de la vérification :",

        "page.team.title": "L'équipe",
        "page.team.lead": "Les personnes INCROYABLES derrière ce projet !",
        "page.team.clem.role": "Fondateur & Développeur",
        "page.team.clem.bio": "Créateur du projet. Développement front-end, UX/UI, architecture, système de scoring et maintenance générale.",
        "page.team.blu.role": "UI Artist",
        "page.team.blu.bio": "Conseillère générale et première testeuse. Soutien stratégique et création d'un bon nombre d'icônes de l'interface.",
        "page.team.arya.role": "Bêta-testeuse des débuts",
        "page.team.arya.bio": "Bêta-testeuse de longue date. Chasse aux bugs, tests en avant-première et suggestions d'amélioration régulières.",
        "page.team.copyUid": "Copier l'UID",
        "page.team.thanks.title": "Remerciements",
        "page.team.thanks.lead": "Ce projet n'existerait pas sans :",
        "page.team.thanks.l1": "<a href=\"https://enka.network\" target=\"_blank\" rel=\"noopener\">Enka.Network</a> — API de données joueur",
        "page.team.thanks.l2": "La communauté Discord qui teste, remonte des bugs et suggère des améliorations",
        "page.team.thanks.l3": "Fribbels, pour l'inspiration du design de la fiche personnage",

        "page.privacy.title": "Charte de confidentialité",
        "page.privacy.lead": "Transparence sur les données que guoba.gg traite pour son fonctionnement.",
        "page.privacy.consent": "En utilisant ce site, vous consentez expressément à la collecte et à l'utilisation des informations telles que décrites dans cette politique.",
        "page.privacy.q1.title": "Accès au compte jeu & Sécurité",
        "page.privacy.q1.p1": "L'utilisation de base de guoba.gg ne nécessite <strong>aucune inscription obligatoire</strong>, aucun email, ni aucun mot de passe.",
        "page.privacy.q1.p2": "Nous n'avons absolument pas accès à votre compte HoYoverse. Votre UID est une information publique exposée nativement par le jeu.",
        "page.privacy.q1a.title": "Données en ligne (Classements et Profil)",
        "page.privacy.q1a.p1": "Afin de proposer des <strong>classements</strong> et un profil personnalisé, certaines données sont sauvegardées sur nos serveurs :",
        "page.privacy.q1a.l1": "Vos <strong>builds Genshin Impact</strong> (personnages, artéfacts, armes, statistiques) associés à votre UID. Ces données sont publiques sur votre vitrine en jeu.",
        "page.privacy.q1a.l2": "En cas de <strong>connexion via Discord (OAuth)</strong> (facultative), nous stockons uniquement votre identifiant public Discord (ID), votre nom d'utilisateur, votre avatar et votre adresse email pour la gestion de votre profil.",
        "page.privacy.q1a.p2": "Ces données servent exclusivement au fonctionnement du classement et du site. Elles ne sont jamais revendues ou analysées par des tiers.",
        "page.privacy.q1b.title": "Hébergement, Conservation et Vos Droits (RGPD)",
        "page.privacy.q1b.l1": "<strong>Hébergement :</strong> Les données en ligne sont hébergées de manière sécurisée via <strong>Supabase</strong>, sur des serveurs situés en <strong>Irlande (Union Européenne)</strong>.",
        "page.privacy.q1b.l2": "<strong>Conservation :</strong> Vos données de connexion et vos builds sont conservés tant que vous utilisez activement le service. En cas d'inactivité prolongée (plus de 2 ans) ou sur simple demande, elles sont supprimées.",
        "page.privacy.q1b.l3": "<strong>Vos droits :</strong> Conformément au RGPD, vous disposez d'un <strong>droit d'accès, de rectification et d'effacement</strong> de toutes les données vous concernant. Pour exercer ces droits, veuillez utiliser le moyen de communication indiqué dans la section Contact.",
        "page.privacy.q1b.l4": "<strong>Journaux serveurs (Logs) :</strong> Des données techniques (telles que votre adresse IP) peuvent être temporairement enregistrées par nos prestataires d'hébergement pour des raisons de sécurité et de prévention des attaques.",
        "page.privacy.q2.title": "Données locales (votre navigateur)",
        "page.privacy.q2.p1": "L'application stocke uniquement dans votre <code>localStorage</code> :",
        "page.privacy.q2.l1": "Les <strong>UIDs récemment consultés</strong> et les métadonnées associées (pseudo, avatar, stats de profil) pour l'affichage de la page d'accueil.",
        "page.privacy.q2.l2": "Vos <strong>préférences d'interface</strong> : thème visuel, langue, compte favori.",
        "page.privacy.q2.note": "Ces données ne quittent jamais votre appareil. Elles ne sont ni transmises, ni vendues, ni analysées par nos soins. Vous pouvez les effacer à tout moment via les paramètres de votre navigateur.",
        "page.privacy.q3.title": "API tierce — Enka.Network",
        "page.privacy.q3.p1": "Lorsque vous entrez un UID, une requête est envoyée à notre proxy (<code>guobagg.clement-torchiat.workers.dev</code>), lui-même relayant vers <a href=\"https://enka.network\" target=\"_blank\" rel=\"noopener\">Enka.Network</a>. Les données renvoyées sont celles que le jeu expose publiquement : personnages en vitrine, artéfacts et armes équipés, statistiques de profil.",
        "page.privacy.q3.p2": "Consultez la <a href=\"https://enka.network/privacy-policy/\" target=\"_blank\" rel=\"noopener\">politique d'Enka.Network</a> pour les détails sur leur propre traitement des données.",
        "page.privacy.q3.p3": "Cette politique de confidentialité s'applique uniquement à guoba.gg. Nous ne sommes pas responsables des pratiques de confidentialité des sites externes (y compris Enka.Network ou HoYoverse) vers lesquels nous créons des liens.",
        "page.privacy.q4.title": "Clause de non-responsabilité et affiliation",
        "page.privacy.q4.p1": "guoba.gg est un projet tiers indépendant créé par la communauté. Ce site n'est en aucun cas affilié, commandité, approuvé ou associé à <strong>HoYoverse</strong> ou <strong>Cognosphere PTE. LTD.</strong>",
        "page.privacy.q4.p2": "<em>Genshin Impact</em>, ainsi que l'ensemble des éléments graphiques, modèles de jeu, noms de personnages et ressources visuelles utilisés sur ce domaine, demeurent la propriété intellectuelle exclusive de HoYoverse. Leur utilisation s'inscrit dans le cadre d'un usage non commercial destiné à l'information et à l'assistance des joueurs.",
        "page.privacy.q5.title": "Cookies & traceurs",
        "page.privacy.q5.p1": "guoba.gg n'utilise <strong>aucun cookie de suivi (tracking)</strong>, aucune régie publicitaire, aucun outil d'analyse comportementale (Google Analytics, etc.).",
        "page.privacy.q5.p2": "Seuls des <strong>cookies ou jetons de session strictement nécessaires</strong> sont utilisés si vous choisissez de vous connecter via Discord, afin de maintenir votre session ouverte.",
        "page.privacy.q6.title": "Contact",
        "page.privacy.q6.p1": "Pour toute question relative à la confidentialité, rejoignez le Discord et adressez-vous à clem.",
        "page.privacy.q7.title": "Protection des mineurs",
        "page.privacy.q7.p1": "Ce service n'est pas destiné aux enfants de moins de 15 ans. Nous ne collectons pas sciemment d'informations personnelles auprès de mineurs.",
        "page.privacy.q8.title": "Modifications de la charte",
        "page.privacy.q8.p1": "Nous nous réservons le droit de modifier cette charte de confidentialité à tout moment. Les changements prennent effet dès leur publication sur cette page.",
        "page.privacy.date": "Dernière mise à jour : octobre 2026",

        "ob.steps": [
            {
                title: "Préparez votre vitrine",
                html: `
        <p>Bienvenue sur <strong>guoba.gg</strong> !</p>
        <p class="ob-note-blue">guoba.gg est un outil d'analyse de builds pour Genshin Impact. Il évalue la qualité de vos artéfacts, note vos personnages et vous aide à prioriser votre farm — le tout automatiquement, à partir de votre vitrine en jeu.</p>
        <p>Le site récupère vos données via <strong>Enka.Network</strong>. Voici comment préparer votre compte en jeu :</p>
        <ul>
            <li>Menu Paimon → <strong>Modifier le profil</strong></li>
            <li>Activez <strong>"Afficher les détails des personnages"</strong></li>
            <li>Placez vos personnages dans votre <strong>Vitrine</strong></li>
            <li>Attendez ~5 min après déconnexion</li>
        </ul>
        <p>Ensuite, entrez votre <strong>UID</strong> dans la barre de recherche à gauche — et c'est parti !</p>`,
                image: "assets/onboarding/step1.webp",
                placeholder: false
            },
            {
                title: "Score & Grade : deux lectures",
                html: `
        <p>Chaque build est évalué avec <strong>deux métriques complémentaires</strong> :</p>
        <div class="ob-metric">
            <div class="ob-metric-icon">
                ${OB_ICONS.score}
            </div>
            <div class="ob-metric-body">
                <strong>Le Score — votre puissance réelle</strong>
                <span>Tient compte des substats, de la mainstat et du set — pondérés selon l'utilité de chaque stat pour <em>ce personnage précis</em>.</span>
            </div>
        </div>
        <div class="ob-metric">
            <div class="ob-metric-icon">
                ${OB_ICONS.dice}
            </div>
            <div class="ob-metric-body">
                <strong>Le Grade (F → ARCHON) — votre chance au RNG</strong>
                <span>Mesure combien de vos améliorations sont tombées sur de bonnes stats, et à quelle valeur.</span>
            </div>
        </div>
        <div class="ob-note-blue">
            <span class="ob-note-icon">${OB_ICONS.starTip}</span>
            <span class="ob-note-content">Un Grade élevé avec un Score moyen ? Vous avez eu de la chance, mais les pièces ne sont pas optimales. L'inverse ? Bon build, RNG difficile. Les deux ensemble ? C'est le Saint-Graal.</span>
        </div>`,
                image: "assets/onboarding/step2.webp",
                placeholder: false
            },
            {
                title: "Lisez votre build d'un coup d'œil",
                html: `
        <p>Une fois votre UID chargé, vos personnages apparaissent dans la <strong>liste à gauche</strong>. Cliquez sur l'un d'eux pour afficher son build complet.</p>
        <ul>
            <li>Chaque artéfact affiche son <strong>grade individuel</strong> et met en valeur les substats selon leur poids</li>
            <li>La liste latérale permet de <strong>comparer vos personnages</strong>.</li>
            <li>Le bouton <strong>Exporter image</strong> génère un récap visuel à partager avec vos amis !</li>
        </ul>`,
                image: "assets/onboarding/step3.webp",
                placeholder: false
            },
            {
                title: "Vérifiez vos Buffs Actifs",
                html: `
        <p>Avant de passer à la partie <strong>conseils</strong>, vérifiez la carte <strong>Buffs Actifs</strong>, en bas à droite de la fiche personnage.</p>
        <p>Certains personnages bénéficient de buffs situationnels — constellation, résonance d'équipe, passifs conditionnels — qui peuvent faire varier les conseils et les stats de combat de façon significative.</p>
        <div class="ob-note-blue ob-note-warning">
            <span class="ob-note-icon">${OB_ICONS.critRate}</span>
            <span class="ob-note-content">Votre score peut être impacté par un overcap de Taux Critique. Ce malus restera même si vous désactivez les buffs liés au Taux Critique.</span>
        </div>`,
                image: "assets/onboarding/step4.webp",
                placeholder: false
            },
            {
                title: "La section Analyse & Conseils",
                html: `
        <p>Accessible depuis la fiche de chaque personnage, cette section se décompose en <strong>6 parties</strong> :</p>
        <div class="ob-grid-2x2">
            <div class="ob-grid-card">
                <div class="ob-gc-head">
                    <span class="ob-gc-icon">${OB_ICONS.secOverview}</span>
                    <span class="ob-gc-title">1. Vue d'ensemble</span>
                </div>
                <span class="ob-gc-desc">Efficacité du build, facteur chance RNG et score potentiel maximum.</span>
            </div>
            <div class="ob-grid-card">
                <div class="ob-gc-head">
                    <span class="ob-gc-icon">${OB_ICONS.secAnalysis}</span>
                    <span class="ob-gc-title">2. Analyse stratégique</span>
                </div>
                <span class="ob-gc-desc">Taux critique, recharge d'énergie, rolls utiles/morts et pièce hors-set.</span>
            </div>
            <div class="ob-grid-card">
                <div class="ob-gc-head">
                    <span class="ob-gc-icon">${OB_ICONS.secPlan}</span>
                    <span class="ob-gc-title">3. Plan d'action</span>
                </div>
                <span class="ob-gc-desc">Feuille de route : échanges entre persos, niveau, arme, aptitudes et mainstat.</span>
            </div>
            <div class="ob-grid-card">
                <div class="ob-gc-head">
                    <span class="ob-gc-icon">${OB_ICONS.secIdeal}</span>
                    <span class="ob-gc-title">4. Projection idéale</span>
                </div>
                <span class="ob-gc-desc">Simulez ce que vos artéfacts donneraient si vos stats inutiles devenaient optimales.</span>
            </div>
            <div class="ob-grid-card">
                <div class="ob-gc-head">
                    <span class="ob-gc-icon">${OB_ICONS.dice}</span>
                    <span class="ob-gc-title">5. Détails des rolls</span>
                </div>
                <span class="ob-gc-desc">La qualité exacte de chaque roll par artéfact, lue dans le code source du jeu.</span>
            </div>
            <div class="ob-grid-card">
                <div class="ob-gc-head">
                    <span class="ob-gc-icon">${OB_ICONS.secReroll}</span>
                    <span class="ob-gc-title">6. Simulateur de reroll</span>
                </div>
                <span class="ob-gc-desc">Estimez si passer une pièce à l'Offrande Mystique vaut vraiment le risque.</span>
            </div>
        </div>`,
                image: "assets/onboarding/step5.webp",
                placeholder: false
            },
            {
                title: "Le Bilan de compte (Roadmap)",
                html: `
        <p>Accessible depuis le bouton <strong>Bilan du compte</strong> en haut de la barre latérale, cette vue offre une <strong>stratégie globale d'optimisation</strong> pour votre compte :</p>
        <div class="ob-grid-2x2">
            <div class="ob-grid-card">
                <div class="ob-gc-head">
                    <span class="ob-gc-icon">${OB_ICONS.roadmap}</span>
                    <span class="ob-gc-title">Plan d'action & Quick Wins</span>
                </div>
                <span class="ob-gc-desc">Gains immédiats garantis : niveaux 90, armes, aptitudes clés et corrections de mainstat.</span>
            </div>
            <div class="ob-grid-card">
                <div class="ob-gc-head">
                    <span class="ob-gc-icon">${OB_ICONS.artifact}</span>
                    <span class="ob-gc-title">Échanges d'artéfacts</span>
                </div>
                <span class="ob-gc-desc">Réorganise intelligemment vos meilleures pièces entre personnages pour maximiser le score global.</span>
            </div>
            <div class="ob-grid-card">
                <div class="ob-gc-head">
                    <span class="ob-gc-icon">${OB_ICONS.sword}</span>
                    <span class="ob-gc-title">Équipes recommandées</span>
                </div>
                <span class="ob-gc-desc">Suggestions des meilleures compositions basées sur les DPS et supports de votre box.</span>
            </div>
            <div class="ob-grid-card">
                <div class="ob-gc-head">
                    <span class="ob-gc-icon">${OB_ICONS.score}</span>
                    <span class="ob-gc-title">Priorités de farm</span>
                </div>
                <span class="ob-gc-desc">Audit des pièces faibles à remplacer, planning de donjons et conseils d'Offrande Mystique.</span>
            </div>
        </div>
        <div class="ob-note-blue">
            <span class="ob-note-icon">${OB_ICONS.starTip}</span>
            <span class="ob-note-content">Astuce : Le bilan analyse l'ensemble des personnages de votre vitrine et de votre archive pour vous fournir des conseils transversaux.</span>
        </div>`,
                image: "assets/onboarding/step6.webp",
                placeholder: false
            },
            {
                title: "Les Classements (Leaderboards)",
                html: `
        <p>Mesurez vos builds face à la communauté grâce aux <strong>Classements</strong> (accessibles via le menu de navigation ou directement depuis la fiche de chaque personnage) :</p>
        <div class="ob-metric">
            <div class="ob-metric-icon">
                ${OB_ICONS.leaderboards}
            </div>
            <div class="ob-metric-body">
                <strong>Classements par archétype</strong>
                <span>Chaque personnage est classé par équipe et arme de prédilection, avec des exigences de Recharge d'Énergie adaptées.</span>
            </div>
        </div>
        <div class="ob-metric">
            <div class="ob-metric-icon">
                ${OB_ICONS.worldCompass}
            </div>
            <div class="ob-metric-body">
                <strong>Explorez le top mondial</strong>
                <span>Consultez les artéfacts, sets et répartitions de stats des meilleurs joueurs mondiaux pour vous inspirer.</span>
            </div>
        </div>
        <div class="ob-note-blue">
            <span class="ob-note-icon">${OB_ICONS.privacyShield}</span>
            <span class="ob-note-content">Respect de la vie privée : Vous préférez rester discret ? L'option d'opt-out dans vos paramètres de compte vous permet de vous retirer des classements publics à tout moment.</span>
        </div>`,
                image: "assets/onboarding/step7.webp",
                placeholder: false
            }
        ],

        // ── Bilan de Compte ─────────────────────────────
        "roadmap.button.title": "Bilan du compte",
        "roadmap.button.subtitle": "Stratégie globale",
        "roadmap.button.badge": (n) => `${n} actions`,
        "roadmap.page.title": "Bilan du Compte",
        "roadmap.tabs.overview": "Vue d'ensemble",
        "roadmap.tabs.actionPlan": "Plan d'action",
        "roadmap.tabs.artifacts": "Artéfacts",
        "roadmap.teams.title": "Équipes Recommandées",
        "roadmap.teams.desc": "Basé sur les meilleurs DPS de votre vitrine, découvrez les équipes optimales que vous pouvez jouer.",
        "roadmap.teams.onlyOwned": "Personnages possédés",
        "roadmap.teams.noDuplicates": "Éviter les doublons",
        "roadmap.teams.emptyOwnedTitle": "Aucune équipe complète avec vos personnages possédés",
        "roadmap.teams.emptyOwnedDesc": "Pour composer des équipes avec uniquement des personnages que vous possédez, Guoba a besoin de connaître vos supports. Astuce : changez les personnages de votre vitrine en jeu pour les ajouter à votre archive !",
        "roadmap.teams.altPenaltyTooltip": (raw, pen, count) => `Efficacité simulée dans ce module : ${raw}% − ${pen}% (${count} ${count > 1 ? 'alliés alternatifs' : 'allié alternatif'} hors équipe par défaut)`,
        "roadmap.page.subtitle": (count) => `Synthèse et plan d'action d'optimisation pour les ${count} personnages de votre vitrine.`,
        "roadmap.nav.back": "Retour à la vitrine",
        "roadmap.focus.label": "Focus :",
        "roadmap.focus.all": "Tous",
        "roadmap.targetGrade.label": "Objectif :",
        "roadmap.focus.targetBadge": (char) => `Cible : ${char}`,
        "roadmap.focus.domainPriority": "Domaine Prioritaire",
        "roadmap.focus.strongboxPriority": "Synthèse Prioritaire",
        "roadmap.scope.priorities": "Priorités",
        "roadmap.scope.showcase": "Vitrine",
        "roadmap.scope.allChars": "Tous les persos",
        "roadmap.scope.all": "Tous",
        "roadmap.scope.reserve": "Réserve",
        "roadmap.toggleAllChars.label": "Tous les persos du jeu",
        "roadmap.toggleAllChars.active": "Vitrine uniquement",
        "roadmap.outsideShowcase": "Hors-vitrine",
        "roadmap.noCharacters": "Aucun personnage chargé. Entrez votre UID pour afficher le Bilan.",
        "roadmap.focus.reserveTitle": "En réserve",

        "roadmap.rankings.title": "Résumé des classements",
        "roadmap.rankings.subtitle": "Résumé des meilleurs classements actuels de vos personnages.",
        "roadmap.rankings.showAll": (c) => `Tout voir (${c} personnages)`,
        "roadmap.rankings.showLess": "Voir moins",
        "roadmap.rankings.cardTooltip": (n) => `Consulter la fiche de ${n}`,


        // Module 1 : Baromètre de Maturité
        "roadmap.maturity.title": "Baromètre de Maturité Globale",
        "roadmap.maturity.desc": "Indicateur synthétique du niveau d'avancement et de complétion de vos personnages de vitrine.",
        "roadmap.maturity.weapons": "Niv. Armes",
        "roadmap.maturity.characters": "Niv. Personnages",
        "roadmap.maturity.talents": "Aptitudes",
        "roadmap.maturity.mainstats": "Stats Principales",
        "roadmap.maturity.sets": "Sets d'Artéfacts",
        "roadmap.maturity.avgScore": "Score Moyen Vitrine",
        "roadmap.maturity.globalIndex": "Maturité Globale",
        "roadmap.maturity.rngIndex": "Qualité Rolls",
        "roadmap.maturity.rngPercentile": (p) => `${p}${p === 1 ? 'er' : 'e'}`,
        "roadmap.maturity.rngTooltip": (rng) => `Cette métrique évalue la qualité intrinsèque moyenne des ${rng.totalRolls} rolls recensés sur vos ${rng.artifactCount} artéfacts 5★ +20 (${rng.avgRollQualityPct} %, soit un écart de ${rng.qualityDeltaPct >= 0 ? '+' : ''}${rng.qualityDeltaPct} % face à la moyenne théorique exacte de 85,0 % issue des quatre paliers équiprobables à 70 %, 80 %, 90 % et 100 %). Contrairement à la répartition entre substats utiles et mortes, cette grandeur demeure pratiquement exempte de biais de sélection sur les pièces équipées et situe la qualité pure de vos tirages autour du ${rng.qualityPercentile}${rng.qualityPercentile === 1 ? 'er' : 'e'} centile d'une distribution aléatoire non biaisée ; à titre complémentaire, ${rng.fourLinerPct} % de vos artéfacts analysés sont des 4-liners natifs.`,

        // Module 2 : Explications détaillées des 5 baromètres
        "roadmap.breakdown.title": "Plan d'Action des 5 Baromètres",
        "roadmap.breakdown.desc": "Détail précis des améliorations à apporter sur vos personnages pour atteindre 100% sur chaque indicateur.",
        "roadmap.breakdown.weapons": "Armes à monter Niv. 90",
        "roadmap.breakdown.weapons.ok": "Toutes vos armes équipées sont au niveau maximal.",
        "roadmap.breakdown.levels": "Niveaux de Personnages",
        "roadmap.breakdown.levels.ok": "Tous vos personnages sont au niveau recommandé.",
        "roadmap.breakdown.talents": "Aptitudes Clés à améliorer",
        "roadmap.breakdown.talents.ok": "Toutes les aptitudes clés sont au niveau recommandé.",
        "roadmap.breakdown.mainstats": "Stats Principales à corriger",
        "roadmap.breakdown.mainstats.ok": "Toutes les statistiques principales sont optimales.",
        "roadmap.breakdown.sets": "Sets d'Artéfacts à équiper",
        "roadmap.breakdown.sets.ok": "Tous vos personnages sont équipés de leurs sets recommandés.",
        "roadmap.breakdown.optimal": "Optimal",
        "roadmap.breakdown.toDo": (n) => `${n} à faire`,
        "roadmap.breakdown.moreItems": (n) => `+ ${n} autres`,
        "roadmap.breakdown.noSetBonus": "Aucun bonus",
        "roadmap.breakdown.setBonus2p": (n) => `${n} bonus 2p`,
        "roadmap.breakdown.reason.base": "Stats de base & élévation",
        "roadmap.breakdown.reason.hp": "Scaling PV% majeur",
        "roadmap.breakdown.reason.def": "Scaling DÉF% majeur",
        "roadmap.breakdown.reason.em": "Scaling ME & Réactions",
        "roadmap.breakdown.reason.reactions": "Réactions élémentaires",
        "roadmap.breakdown.equippedBy": "Équipée par",
        "roadmap.action.weaponLevel": (char, weapon, cur, target) => `Monter l'arme de ${char} (${weapon}) du Niv. ${cur} au Niv. ${target}`,
        "roadmap.action.talentLevel": (char, talent, cur, target) => `Améliorer ${talent} de ${char} du Niv. ${cur} au Niv. ${target}`,
        "roadmap.action.charLevel": (char, cur, target = '90', reason = '') => `Élever ${char} du Niv. ${cur} au Niv. ${target}${reason ? ` (${reason})` : ''}`,
        "roadmap.action.replaceFlowerPlume": (char, slot, score) => `Remplacer la ${slot} de ${char} (score actuel: ${score})`,
        "roadmap.action.fixMainStat": (char, slot, curStat, bestStat) => `Corriger la stat principale de la ${slot} de ${char} (${curStat} → ${bestStat})`,
        "roadmap.action.completeSet": (char, neededSet) => `Compléter le set 4p de ${char} (${neededSet})`,
        "roadmap.action.noActions": "Toutes les étapes prioritaires sont déjà accomplies !",

        // Module : Feuille de Route Quotidienne (Farming)
        "roadmap.farming.title": "Feuille de Route Quotidienne & Calendrier",
        "roadmap.farming.desc": "Planning hebdomadaire intelligent selon les donjons d'aptitudes ouverts et les besoins réels de vos personnages.",
        "roadmap.farming.today": "Aujourd'hui",
        "roadmap.farming.fullWeek": "Semaine complète",
        "roadmap.farming.resinBadge": (resin, runs) => `~${resin} résines requises (~${runs} runs)`,
        "roadmap.farming.sundayAllDomainsTitle": "Dimanche — Tous les donjons sont ouverts !",
        "roadmap.farming.sundayAllDomainsDesc": "C'est la journée idéale pour rattraper tous vos retards et vaincre vos Boss hebdomadaires avant la réinitialisation.",
        "roadmap.farming.sundayJokerTitle": "Dimanche — Tous les donjons sont ouverts !",
        "roadmap.farming.sundayJokerDesc": "C'est la journée idéale pour rattraper tous vos retards et vaincre vos Boss hebdomadaires avant la réinitialisation.",
        "roadmap.farming.todayPriorities": "Vos priorités recommandées pour aujourd'hui :",
        "roadmap.farming.freeDayTitle": "Journée libre d'aptitudes",
        "roadmap.farming.freeDayDesc": "Aucun donjon d'aptitude n'est requis aujourd'hui pour votre sélection. Profitez-en pour récolter les ressources de monde ci-dessous ou farmer vos artéfacts.",
        "roadmap.farming.freeDayDescNoMats": "Aucun donjon d'aptitude n'est requis aujourd'hui pour votre sélection. Tous vos personnages ont déjà atteint leur niveau cible : vous pouvez consacrer votre résine du jour à vos donjons d'artéfacts ou à vos boss de la semaine.",
        "roadmap.farming.worldMatsTitle": "Matériaux d'élévation (Boss du monde & Spécialités)",
        "roadmap.farming.allMaxed": "Toutes les aptitudes de votre sélection sont déjà au niveau cible !",
        "roadmap.farming.allWeaponsMaxed": "Toutes les armes de votre sélection sont déjà au niveau 90 !",
        "roadmap.farming.allTalentsAndWeaponsMaxed": "Toutes les aptitudes et armes de votre sélection sont déjà au niveau cible !",
        "roadmap.farming.catAll": "Tout",
        "roadmap.farming.catTalents": "Aptitudes",
        "roadmap.farming.catWeapons": "Armes",
        "roadmap.farming.weaponElevation": "Élévation d'arme",
        "roadmap.farming.allBooks": "Tous les livres",
        "roadmap.farming.allMaterials": "Tous les matériaux",
        "roadmap.farming.allBooksAvailable": "Tous les livres disponibles",
        "roadmap.farming.allMaterialsAvailable": "Tous les matériaux disponibles",
        "roadmap.farming.totalAccount": "Total compte",
        "roadmap.farming.totalTarget": (char) => `Total ${char}`,
        "roadmap.farming.resinCount": (resin) => `~${resin} résines`,
        "roadmap.farming.mora": "Moras",
        "roadmap.farming.moraRequired": "Moras requis",
        "roadmap.farming.crownOfInsight": "Couronne de la sagesse",
        "roadmap.farming.freeDayBadge": "Journée libre",
        "roadmap.farming.freeDaySubtitle": "Tous les donjons sont ouverts",
        "roadmap.farming.ascensionMaterialsBadge": "Matériaux d'élévation",
        "roadmap.farming.allDomainsBadge": "Tous donjons",
        "roadmap.farming.jokerBadge": "Tous donjons",
        "roadmap.farming.noPriorityDomain": "Aucun donjon prioritaire ce jour-là.",
        "roadmap.farming.preFarmingBadge": "Pré-farming",
        "roadmap.farming.preFarmingTooltip": "Certains talents visés nécessitent une élévation de personnage supérieure au niveau actuel.",
        "roadmap.farming.ascensionRequiredShort": (asc) => `Élév. ${asc} req.`,
        "roadmap.farming.ascShort": (asc) => `Élév. ${asc}`,
        "roadmap.farming.ascensionRequiredTooltip": (asc, lvlLabel) => `Nécessite l'élévation ${asc} (${lvlLabel}) pour débloquer ce niveau`,
        "roadmap.farming.ascensionNotice": (name, lvl, asc) => `${name} est Niv. ${lvl} (Élévation ${asc})`,
        "roadmap.farming.ascensionTargetInfo": (asc, lvlLabel) => `Élévation ${asc} (${lvlLabel || '80/90'}) requise`,
        "roadmap.farming.toUnlockAscendWith": "Pour débloquer",

        // Module 3 : Optimiseur de Swaps Croisés
        "roadmap.swaps.title": "Optimiseur de Swaps Croisés",
        "roadmap.swaps.desc": "Échanges immédiats d'artéfacts entre vos personnages à 0 résine. Activez les 3 filtres pour ne garder que des gains directs sans compromis (aucune perte, ratio CRIT et ER préservés).",
        "roadmap.swaps.netGain": (gain) => `Gain net vitrine : +${gain} pts`,
        "roadmap.swaps.noSwaps": "Aucune permutation profitable détectée : vos artéfacts sont déjà distribués de manière optimale !",
        "roadmap.swaps.swapPiece": (charA, charB, pieceName) => `Échanger la ${pieceName} entre ${charA} et ${charB}`,
        "roadmap.swaps.givesPiece": (charA, charB, pieceName) => `${charA} cède sa ${pieceName} à ${charB}`,
        "roadmap.swaps.focusGain": (char) => `Gain pour ${char}`,
        "roadmap.swaps.showAll": (c) => `Tout voir (${c} permutations)`,
        "roadmap.swaps.showLess": "Voir moins",
        "roadmap.swaps.filterNoLoss": "Sans perte",
        "roadmap.swaps.filterNoLossTooltip": "Masque les échanges où l'un des deux personnages perd des points.",
        "roadmap.swaps.filterRespectCrit": "Ratio TC/DC & Overcap",
        "roadmap.swaps.filterRespectCritTooltip": "Écarte les échanges qui créent ou aggravent un dépassement de 100 % TC ou un déséquilibre TC/DC.",
        "roadmap.swaps.filterRespectER": "ER recommandée",
        "roadmap.swaps.filterRespectERTooltip": "Écarte les échanges qui font passer un personnage sous son seuil d'ER recommandée (tolérance de -10 % incluse).",
        "roadmap.swaps.noFilteredSwaps": "Aucun échange ne correspond aux filtres actifs.",
        "roadmap.swaps.hiddenByFilters": (c) => `${c} ${c > 1 ? 'échanges masqués' : 'échange masqué'} par vos critères actuels.`,

        // Module 4 : Planificateur de Domaines
        "roadmap.domains.title": "Planificateur de Domaines",
        "roadmap.domains.desc": "Classement des domaines d'artéfacts selon le nombre de personnages de votre compte pouvant rentabiliser leurs sets.",
        "roadmap.domains.mathTooltip": "Pour chaque domaine affiché, l'horizon de résine est dérivé analytiquement en évaluant, sur chacun des cinq emplacements des deux sets, la probabilité exacte qu'un artéfact 5★ aléatoire monté à +20 surpasse la contribution actuelle en rolls pondérés d'au moins un personnage du domaine. Le calcul combine les taux d'obtention réels de chaque stat principale acceptable, le tirage pondéré sans remise des quatre substats selon les poids officiels du jeu, la répartition naturelle de 80 % de 3-liners et 20 % de 4-liners ainsi que la convolution des quatre qualités de roll (70 % à 100 %), avant d'appliquer la loi géométrique du temps d'attente à raison de 1,065 artéfact 5★ par run de 20 résines pour obtenir la médiane à 50 % de chances d'amélioration (exprimée en résines et en jours à 180 résines naturelles quotidiennes).",
        "roadmap.domains.horizonLabel": "Prochaine amélioration :",
        "roadmap.domains.horizonValue": (resin, days) => `~${Number(resin).toLocaleString('fr-FR')} résines (~${days} j)`,
        "roadmap.domains.horizonHint": (h) => `1 chance sur 2 d'améliorer une pièce en ce temps • ${h.probPerRun}% par run (20 résines) • Moyenne : ~${Number(h.expectedResin).toLocaleString('fr-FR')} résines`,
        "roadmap.domains.horizonStatus.high": "Progrès rapide",
        "roadmap.domains.horizonStatus.moderate": "Progrès moyen",
        "roadmap.domains.horizonStatus.diminishing": "Fin de farm",
        "roadmap.domains.efficiency.veryHigh": "Rentabilité Exceptionnelle",
        "roadmap.domains.efficiency.high": "Haute Rentabilité",
        "roadmap.domains.efficiency.medium": "Rentabilité Modérée",
        "roadmap.domains.efficiency.low": "Faible Rentabilité",
        "roadmap.domains.efficiency.resinTrap": "Synthèse Alternative",
        "roadmap.domains.efficiency.none": "Aucun",
        "roadmap.domains.beneficiaries": "Personnages concernés :",
        "roadmap.domains.bothSetsUseful": "Domaine doublement rentable (les 2 sets sont utiles !)",
        "roadmap.domains.noPriorityChar": "Aucun perso prioritaire",
        "roadmap.domains.empty": (grade = 'A+') => `Tous vos personnages utilisant ces sets ont déjà des artéfacts optimisés (Grade ${grade} ou supérieur) !`,
        "roadmap.domains.optimalSet": "Set Optimal (Best in Slot)",
        "roadmap.domains.trapWarning": (setNameBadge) => `Le 2ème set n'est pas utilisé dans votre vitrine. Vous pouvez aussi synthétiser ${setNameBadge} pour préserver votre résine.`,
        "roadmap.domains.needPiece": (count) => `${count} pièce${count > 1 ? 's' : ''} à améliorer`,
        "roadmap.domains.need4p": "Set 4p non équipé",
        "roadmap.domains.need2p": "Set 2p non équipé",
        "roadmap.domains.optimized": "Optimisé",
        "roadmap.tooltip.build": "Build",
        "roadmap.tooltip.team": "Équipe",
        "roadmap.tooltip.showAll": "Voir les 5 pièces",
        "roadmap.tooltip.showTarget": "Pièces ciblées uniquement",
        "roadmap.tooltip.current": "Actuel",
        "roadmap.tooltip.notEquipped": "Non équipé",
        "roadmap.tooltip.needUpgrade": "À améliorer",
        "roadmap.tooltip.badMainStat": "Mauvaise stat",

        // Module 5 : Conseiller de Synthèse Mystique
        "roadmap.strongbox.title": "Conseiller de Synthèse Mystique",
        "roadmap.strongbox.desc": "Recyclez vos pièces 5★ inutiles pour fabriquer ces sets clés sans gaspiller de résine dans des domaines non rentables.",
        "roadmap.strongbox.recommendedSets": "Sets prioritaires à synthétiser :",
        "roadmap.strongbox.why": "Pourquoi ce set ?",
        "roadmap.strongbox.targetChars": "Pour vos personnages :",
        "roadmap.strongbox.avoidDomainNote": (domainName) => `Évite de dépenser de la résine dans « ${domainName} ».`,
        "roadmap.strongbox.recommendedBadge": "Synthèse Recommandée",
        "roadmap.strongbox.dedicatedDomain": "Domaine dédié",
        "roadmap.strongbox.empty": (grade = 'A+') => `Aucun set de synthèse prioritaire : vos personnages équipés ont déjà des pièces de Grade ${grade} ou supérieur !`,
        "roadmap.strongbox.badge.priority": "Synthèse Optimale",
        "roadmap.strongbox.badge.recommended": "Synthèse Recommandée",
        "roadmap.strongbox.badge.alternative": "Optionnel (Donjon Rentable)",
        "roadmap.strongbox.reasonDeadDomain": (otherSetBadge, domainName, setBadge) => `Le 2ème set du donjon (${otherSetBadge}) n'étant pas utilisé dans votre vitrine, fabriquer ${setBadge} par la synthèse est l'option la plus rentable pour votre résine.`,
        "roadmap.strongbox.reasonFarmableDomain": (domainName, setBadge, otherSetBadge) => `Le donjon « ${domainName} » reste très rentable à farmer directement car ${setBadge} et ${otherSetBadge} sont tous les deux utiles pour votre vitrine.`,
        "roadmap.strongbox.reasonBoss": (setBadge) => `Set exclusif aux boss du monde : la synthèse mystique de ${setBadge} est le moyen le plus direct d'obtenir des pièces ciblées.`,
        "roadmap.strongbox.weakSlots": (slotsStr) => `Pièces à améliorer : ${slotsStr}`,

        // Module 6 : Audit des Maillons Faibles
        "roadmap.best.title": "Meilleurs Artéfacts",
        "roadmap.best.desc": "Vos 6 meilleurs artéfacts équipés, filtrés par Crit Value ou par score sur un personnage donné.",
        "roadmap.best.modeCV": "Crit Value",
        "roadmap.best.modeScore": "Score Global",
        "roadmap.best.empty": "Aucun artéfact équipé trouvé.",
        "roadmap.worst.title": "Pires Artéfacts",
        "roadmap.worst.desc": "Les pièces d'artéfacts les plus faibles de votre vitrine qui brident les performances de vos personnages.",
        "roadmap.worst.rank": "Rang",
        "roadmap.worst.owner": "Personnage",
        "roadmap.worst.piece": "Pièce & Stat",
        "roadmap.worst.score": "Score actuel",
        "roadmap.worst.cost": "Coût d'amélioration estimé",
        "roadmap.worst.tip": "Conseil clé",
        "roadmap.worst.offPieceBadge": "Hors-set",
        "roadmap.worst.empty": "Aucune pièce défaillante détectée sur vos personnages !",
        "roadmap.worst.tip.substats": "Substats faibles à améliorer",
        "roadmap.worst.tip.flowerPlume": "Fleur/Plume très facile à upgrader (0% RNG de stat principale)",
        "roadmap.worst.tip.badMainStat": "Stat principale inadaptée (impact majeur sur le perso)",
        "roadmap.worst.tip.weakOffPiece": "Pièce hors-set faible, facile à remplacer depuis votre stock",
        "roadmap.worst.resinEstimate": (resin, days) => `~${resin} résine (${days}j)`,

        // Module 7 : Conseiller d'Élixir Sanctifiant (Transmutateur de Natlan)
        "roadmap.elixir.title": "Conseiller d'Élixir Sanctifiant",
        "roadmap.elixir.desc": "Identifiez les crafts d'artéfacts les plus rentables (coût en élixirs vs gain espéré et rareté naturelle de drop en donjon).",
        "roadmap.elixir.mathTooltip": "Pour chaque emplacement et personnage, ce module modélise analytiquement l'issue complète d'un façonnage au Transmutateur d'artéfacts en sélectionnant la stat principale idéale et les deux substats les plus rentables du build, puis en énumérant le tirage pondéré sans remise des deux substats aléatoires restantes selon les poids officiels du jeu. La distribution finale agrège exactement la proportion naturelle de 80 % de 3-liners (4 améliorations) et 20 % de 4-liners (5 améliorations), sous contrainte de 2 améliorations combinées garanties sur les deux substats choisies et par convolution des quatre qualités de roll (70 % à 100 %), avant d'être confrontée à votre pièce équipée pour mesurer gain espéré et probabilité d'amélioration. La résine économisée et le score de rentabilité incorporent enfin les probabilités réelles d'obtention de la stat principale et de présence simultanée des deux substats cibles en donjon, rapportées au coût en Élixirs Sanctifiants (1 à 4).",
        "roadmap.elixir.budget.all": "Tous",
        "roadmap.elixir.budget.1": "1 Élixir (Fleur / Plume)",
        "roadmap.elixir.budget.2": "2 Élixirs (Sablier)",
        "roadmap.elixir.budget.3": "3 Élixirs (Casque)",
        "roadmap.elixir.budget.4": "4 Élixirs (Coupe)",
        "roadmap.elixir.sort.roi": "Rentabilité",
        "roadmap.elixir.sort.roiHint": "Trier par meilleur retour sur investissement par Élixir (gain, chance et rareté)",
        "roadmap.elixir.sort.gain": "Gain espéré",
        "roadmap.elixir.sort.gainHint": "Trier par plus gros gain de score espéré (/100)",
        "roadmap.elixir.sort.safety": "Sûreté",
        "roadmap.elixir.sort.safetyHint": "Trier par plus forte chance d'amélioration",
        "roadmap.elixir.costBadge": (cost) => `${cost}`,
        "roadmap.elixir.costLabel": (cost) => `Coût : ${cost} élixir${cost > 1 ? 's' : ''}`,
        "roadmap.elixir.guaranteed": "Garanti :",
        "roadmap.elixir.substats": "2 Substats choisies :",
        "roadmap.elixir.currentPiece": "Pièce actuelle :",
        "roadmap.elixir.expectedGain": (pts) => `Gain espéré : +${pts}`,
        "roadmap.elixir.upgradeChance": (pct) => `${pct}% de chance d'amélioration`,
        "roadmap.elixir.savedResin": (resin) => `~${Number(resin).toLocaleString('fr-FR')} résines économisées`,
        "roadmap.elixir.unlocks5p": (slotName, grade) => `5p → Hors-Set libéré (${slotName} • ${grade})`,
        "roadmap.elixir.verdict.exceptional": "ROI Exceptionnel",
        "roadmap.elixir.verdict.high": "Très Rentable",
        "roadmap.elixir.verdict.safe": "Amélioration Sûre",
        "roadmap.elixir.verdict.moderate": "Rentabilité Modérée",
        "roadmap.elixir.focusPriority": "Cible Prioritaire",
        "roadmap.elixir.empty": "Aucun craft d'artéfact recommandé pour ce filtre : vos pièces équipées sont déjà d'un niveau très élevé !",

        // Module : Proche du Palier Suivant
        "roadmap.nextGrade.title": "Proche du Palier Suivant",
        "roadmap.nextGrade.desc": "Les personnages les plus proches du grade supérieur selon le potentiel théorique propre à leur build, avec la probabilité exacte de franchir le palier dès le prochain Reroll ou Élixir.",
        "roadmap.nextGrade.mathTooltip": "Pour chacun des six personnages les plus proches du seuil de rolls pondérés requis pour accéder au grade global supérieur, ce comparateur évalue analytiquement sur une même échelle probabiliste l'issue immédiate d'un remodelage par Poussière d'illumination et d'un façonnage par Élixir Sanctifiant. Côté remodelage, chaque artéfact 5★ +20 conforme est décomposé en rolls pondérés initiaux invariants et en rolls d'améliorations redistribuables, puis convolué sous la loi du palier garanti sélectionné (2+, 3+ ou 4+ rolls combinés) afin d'extraire la probabilité exacte que le gain net franchisse le déficit restant. Côté Transmutateur, chaque emplacement est modélisé par énumération pondérée sans remise des deux substats aléatoires restantes, agrégation exacte du ratio 80 % 3-liner / 20 % 4-liner et convolution des quatre qualités de roll (70 % à 100 %) avec deux améliorations garanties, avant de ne retenir pour chaque levier que la pièce maximisant la probabilité de franchissement immédiat.",
        "roadmap.nextGrade.rollsNeeded": (rolls) => `+${rolls} roll${rolls > 1 ? 's' : ''} restant${rolls > 1 ? 's' : ''}`,
        "roadmap.nextGrade.leversTitle": "Leviers d'action :",
        "roadmap.nextGrade.leverReroll": (slot) => `Reroll ${slot}`,
        "roadmap.nextGrade.leverElixir": (slot) => `Élixir ${slot}`,
        "roadmap.nextGrade.crossProb": (pct, grade) => `${pct}% ➔ ${grade}`,
        "roadmap.nextGrade.lever.overcap": "Réduire le surcap Taux CRIT",
        "roadmap.nextGrade.lever.badMain": (slot) => `Stat principale inadaptée (${slot})`,
        "roadmap.nextGrade.lever.offPiece": (slot, grade) => `Hors-set facile à remplacer (${slot} • ${grade})`,
        "roadmap.nextGrade.lever.easySlot": (slot, grade) => `Levier rapide : ${slot} (${grade})`,
        "roadmap.nextGrade.lever.piece": (slot, grade) => `Pièce la plus faible : ${slot} (${grade})`,
        "roadmap.nextGrade.empty": "Aucun personnage éligible : builds incomplets ou déjà au rang ARCHON.",

        // Module : Conseiller de Reroll Global
        "roadmap.reroll.title": "Conseiller de Reroll Global",
        "roadmap.reroll.desc": "Identifiez vos meilleures pièces 5★ +20 à remodeler en priorité selon la vraie probabilité d'amélioration et le coût en poussières.",
        "roadmap.reroll.mathTooltip": "Ce conseiller applique de manière exhaustive le moteur de convolution probabiliste exact à l'ensemble des artéfacts 5★ +20 dotés d'une stat principale conforme sur l'intégralité de vos personnages, en reconstruisant pour chaque pièce la loi discrète de tous ses tirages d'améliorations possibles (4 pour un 3-liner, 5 pour un 4-liner) sous la contrainte de garantie choisie (2+, 3+ ou 4+ rolls combinés sur les deux meilleures substats pondérées) et sur les quatre qualités de roll (70 % à 100 %). Après avoir écarté les candidats jugés insuffisamment favorables (moins de 25 % de chances de gain, espérance nulle ou négative, ou risque de régression d'au moins 75 %), le classement par rentabilité pondère le gain espéré par sa probabilité de réalisation rapportée au coût en Poussières d'illumination (1 ou 2 selon l'emplacement).",
        "roadmap.reroll.lockSubstats": "2 Substats à verrouiller :",
        "roadmap.reroll.freeSubstat": "Libre",
        "roadmap.reroll.freeSubstatTooltip": "En jeu, 2 substats doivent être verrouillées. La 2e n'apporte pas de score pour ce build : choisissez celle que vous préférez.",
        "roadmap.reroll.budget.all": "Tous",
        "roadmap.reroll.budget.1": "1 Poussière (Fleur / Plume)",
        "roadmap.reroll.budget.2": "2 Poussières (Sablier / Coupe / Casque)",
        "roadmap.reroll.sort.roi": "Rentabilité",
        "roadmap.reroll.sort.roiHint": "Trier par meilleur retour sur investissement par Poussière",
        "roadmap.reroll.sort.gain": "Gain espéré",
        "roadmap.reroll.sort.gainHint": "Trier par plus gros gain de score espéré (/100)",
        "roadmap.reroll.sort.safety": "Sûreté",
        "roadmap.reroll.sort.safetyHint": "Trier par plus forte probabilité d'amélioration",
        "roadmap.reroll.costLabel": (cost) => `${cost} poussière${cost > 1 ? 's' : ''}`,
        "roadmap.reroll.empty": "Aucune pièce prioritaire à remodeler pour ce filtre.",
        "lb.search.placeholder": "Rechercher par nom de personnage...",
        "lb.count": (n) => `${n} classement${n > 1 ? 's' : ''}`,
        "lb.entriesCount": (n) => `${n} entrées`,
        "lb.rank": "Classement",
        "lb.team": "Équipe",
        "lb.entries": "Entrées",
        "lb.lastUpdate": "Dernière MàJ",
        "lb.title": "Classements",
        "lb.lead": "Parcourez les classements basés sur le score et le grade.",
        "lb.back": "Revenir aux classements",
        "lb.graphUpdateIn": "Mise à jour du graphique dans : ",
        "lb.entriesUpdateIn": "Mise à jour des entrées dans : ",
        "lb.associatedTeam": "Équipe associée",
        "lb.associatedTeamTooltip": "Équipe associée à l'archétype du classement.",
        "lb.erRecommended": "ER Recommandée :",
        "lb.erTooltip": "Recharge d'Énergie recommandée et associée pour jouer de façon optimale dans cette équipe.",
        "lb.otherErs": "Autres ER :",
        "lb.owner": "Propriétaire",
        "lb.set": "Set",
        "lb.critRatio": "Ratio de CRIT",
        "lb.recharge": "Recharge d'énergie",
        "lb.score": "Score",
        "lb.noEntries": "Aucune entrée trouvée pour ce classement pour le moment.",
        "lb.level": "Niv.-",
        "lb.pieces": (n) => `${n} pièces`,
        "lb.piecesShort": "P",
        "lb.unknownWeapon": "Arme inconnue",
        "lb.unspecifiedWeapon": "Arme non renseignée",
        "lb.levelFormat": (n) => `Niv.${n}`,
        "lb.levelFormatMax": (n) => `Niv.${n}`,
        "lb.statHp": "PV max",
        "lb.statAtk": "ATQ",
        "lb.statDef": "DÉF",
        "lb.statEm": "Maîtrise élémentaire",
        "lb.statCr": "Taux CRIT",
        "lb.statCd": "DGT CRIT",
        "lb.statEr": "Recharge d'énergie",
        "lb.dmgBonus": (e) => `Bonus de DGT ${e}`,
        "lb.noSetEquipped": "Aucun set équipé",
        "lb.firstPage": "Première page",
        "lb.prevPage": "Page précédente",
        "lb.nextPage": "Page suivante",
        "lb.lastPage": "Dernière page",
    },


    // ══════════════════════════════════════════════════════
    //  ENGLISH
    // ══════════════════════════════════════════════════════
    en: {
        // ── Page Titles (Meta) ────────────────────────────────
        "page.title.default": "guoba.gg — Genshin Impact Companion",
        "page.title.char": (char, player) => `${player}'s ${char} - guoba.gg`,
        "meta.description": "guoba.gg is a build analysis and statistics tool for Genshin Impact. Evaluate your artifacts, optimize your characters...",
        "meta.keywords": "Genshin Impact, build, companion, artifacts, enka network, UID, stats",
        "meta.og.title.char": (char, player) => `${player}'s ${char} Build - guoba.gg`,
        "meta.og.description.char": (char) => `Check out the complete build analysis, artifact efficiency, and optimization tips for ${char}.`,
        "meta.locale": "en_US",

        // ── Stat labels ───────────────────────────────────
        "stat.hp": "HP",
        "stat.hp_": "HP %",
        "stat.atk": "ATK",
        "stat.atk_": "ATK %",
        "stat.def": "DEF",
        "stat.def_": "DEF %",
        "stat.eleMas": "Elemental Mastery",
        "stat.enerRech_": "Energy Recharge",
        "stat.critRate_": "Crit Rate",
        "stat.critDMG_": "Crit DMG",
        "stat.heal_": "Healing Bonus",
        "stat.pyro_dmg_": "Pyro DMG Bonus",
        "stat.hydro_dmg_": "Hydro DMG Bonus",
        "stat.cryo_dmg_": "Cryo DMG Bonus",
        "stat.electro_dmg_": "Electro DMG Bonus",
        "stat.anemo_dmg_": "Anemo DMG Bonus",
        "stat.geo_dmg_": "Geo DMG Bonus",
        "stat.dendro_dmg_": "Dendro DMG Bonus",
        "stat.physical_dmg_": "Physical DMG Bonus",

        // ── Artifact types ────────────────────────────────
        "artifact.EQUIP_BRACER": "Flower of Life",
        "artifact.EQUIP_NECKLACE": "Plume of Death",
        "artifact.EQUIP_SHOES": "Sands of Eon",
        "artifact.EQUIP_RING": "Goblet of Eonothem",
        "artifact.EQUIP_DRESS": "Circlet of Logos",

        // ── Elemental resonances ──────────────────────────
        "buff.category.resonance": "Resonance",
        "resonance.pyro": "Fervent Flames (Pyro)",
        "resonance.hydro": "Soothing Water (Hydro)",
        "resonance.dendro": "Sprawling Greenery (Dendro)",
        "resonance.electro": "High Voltage (Electro)",
        "resonance.cryo": "Shattering Ice (Cryo)",
        "resonance.geo": "Enduring Rock (Geo)",
        "resonance.anemo": "Impetuous Winds (Anemo)",

        "ui.setPieces": (n) => `${n}-piece`,
        // ── Sidebar & navigation ──────────────────────────
        "ui.sidebar.collapse": "Collapse sidebar",
        "ui.mobile.menu": "Open menu",
        "ui.mobile.closeMenu": "Close menu",
        "ui.version": (ver, gi) => `Ver. ${ver} - Astro Build (GI Ver. ${gi})`,
        "ui.search.placeholder": "Enter your UID...",
        "ui.search.loading": "Loading data…",
        "ui.search.error": "Loading error — please reload the page",
        "ui.search.cooldown": (sec) => `Sync available in ${sec}s`,
        "ui.col.name": "Name",
        "ui.col.score": "Score",
        "ui.col.portrait": "Showcase order",
        "ui.col.sortByName": "Sort by name",
        "ui.col.sortByScore": "Sort by score",
        "sidebar.archivedTitle": "Archived",
        "sidebar.archivedBadge": "Archived",

        // ── Toolbar & main menu ───────────────────────────
        "ui.noArchetype": "No archetype available",
        "ui.exportBtn": "Export image",
        "ui.copyImageBtn": "Copy image",
        "ui.helpBtn": "Help",
        "ui.searchBtn": "Search",
        "ui.refreshBtn": "Refresh profile",
        "ui.coffee": "Buy me a coffee",

        // ── Character sheet ───────────────────────────────
        "ui.char.level": (n) => `Lvl. ${n}`,
        "ui.char.baseStats": "Base Stats",
        "ui.char.combatStats": "Combat Stats",
        "ui.char.skills": "Talents",
        "ui.talent.auto": "Normal Attack",
        "ui.talent.skill": "Elemental Skill",
        "ui.talent.burst": "Elemental Burst",
        "ui.char.score": "Score",
        "ui.char.totalRolls": "Total Rolls",
        "ui.char.buffsTitle": "Active buffs",
        "ui.char.buffsHint": "Toggle to apply the passives and buffs of your character, their allies, and team resonances.",
        "ui.char.spiderTitle": "Combat Graph",
        "ui.char.spiderHint": "Ratio between base stats and combat stats.",
        "ui.char.spider.stat.atk": "ATK",
        "ui.char.spider.stat.hp": "HP",
        "ui.char.spider.stat.def": "DEF",
        "ui.char.spider.stat.cr": "CR",
        "ui.char.spider.stat.cd": "CD",
        "ui.char.spider.stat.em": "EM",
        "ui.char.spider.stat.er": "ER",
        "ui.char.spider.stat.phys": "Phys",
        "ui.char.spider.stat.pyro": "Pyro",
        "ui.char.spider.stat.hydro": "Hydro",
        "ui.char.spider.stat.dendro": "Dendro",
        "ui.char.spider.stat.electro": "Electro",
        "ui.char.spider.stat.anemo": "Anemo",
        "ui.char.spider.stat.cryo": "Cryo",
        "ui.char.spider.stat.geo": "Geo",
        "ui.char.spider.stat.heal": "Heal",
        "ui.char.buffsMoved": "Active buffs have been moved below.",
        "ui.buff.weapon": "(Weapon)",
        "ui.buff.set": "(Set)",
        "ui.buff.groupEffect": "Group Effect",
        "ui.char.character": "Character",
        "ui.char.weapon": "Weapon",
        "ui.char.artifacts": "Artifacts",
        "ui.char.base": "Base",
        "ui.char.ascension": "Ascension",
        "ui.buff.set2p": "2pc Bonus",
        "buff.category.Passifs": "Passives",
        "buff.category.Constellations": "Constellations",
        "buff.category.Résonance": "Resonance",
        "buff.category.teammate": "Team",
        "buff.nonStackable": "non-stackable",
        "ui.teammate.recommendedConfig": "Recommended Setup",
        "ui.teammate.weapon": "Weapon",
        "ui.teammate.artifact": "Artifact Set",
        "ui.teammate.unrestricted": "Flexible",
        "ui.teammate.teamBuffs": "Provided Team Buffs",
        "ui.teammate.constellationReq": (c) => `C${c} required`,
        "ui.teammate.constellationRec": (c) => `C${c} recommended`,
        "ui.teamCustom.modalTitle": "Customize Team",
        "ui.teamCustom.sidebarBetaBadge": "Beta",
        "ui.teamCustom.sidebarBetaTooltip": "Team customization available in beta: click an ally in the toolbar to adapt the team to your roster.",
        "ui.teamCustom.customBadge": "Custom",
        "ui.teamCustom.customizeBtn": "Customize Team",
        "ui.teamCustom.mainChar": "Main",
        "ui.teamCustom.replacingHint": (name) => `Replace <strong>${name}</strong> with:`,
        "ui.teamCustom.adaptToBox": "Adapt to my box",
        "ui.teamCustom.reset": "Reset",
        "ui.teamCustom.statusActive": "Active",
        "ui.teamCustom.statusInTeam": "Swap",
        "ui.teamCustom.statusDefault": "Default",
        "ui.teamCustom.statusOwned": "Owned",
        "ui.teamCustom.tooltipHint": "Click to replace this teammate",
        "ui.teamCustom.swapAria": (name) => `Replace ${name} in team`,
        "ui.teamCustom.localNote": "Local simulation only: your stats and buffs update live without affecting your global leaderboard ranking.",
        "ui.statTooltip.unbuffed": "Unbuffed",
        "ui.statTooltip.activeBuffs": "Active buffs",
        "ui.statTooltip.buffedTotal": "Buffed total",
        "ui.statTooltip.baseStat": (stat) => `Base ${stat}`,
        "ui.statTooltip.bonusPct": (stat) => `${stat} Bonus`,
        "ui.statTooltip.bonusFlat": (stat) => `Flat ${stat} Bonus`,
        "ui.statTooltip.artifactSubstats": "Artifact substats",
        "ui.statTooltip.rollCount": (c) => `${c} roll${c > 1 ? 's' : ''}`,
        "ui.statTooltip.rollBreakdown": "Roll breakdown",
        "ui.compare.title": "Detailed Comparison",
        "ui.compare.subtitle": (hostChar, guestChar, playerName) => `- Your ${guestChar} vs ${playerName}'s ${hostChar}`,
        "ui.compare.desc": "Here is an overview of the statistical differences between your character and the inspected one.",
        "ui.compare.graphTitle": "Graphical comparison",
        "ui.compare.graphDesc": 'Your build in <span style="color:#4dabf7;">dotted blue</span>',
        "ui.compare.player": "this player",
        "ui.compare.character": "character",
        "ui.compare.weapon": "Weapon",
        "ui.compare.artifacts": "Artifacts",
        "ui.compare.constellation": "Constellation",

        // ── Artifacts ─────────────────────────────────────
        "ui.art.baseAtk": "Base ATK",
        "ui.art.score": "Score",
        "ui.art.rawScore.title": "Raw",
        "ui.art.rawScore.desc": "The raw score is the one used to calculate the character's global score.",
        "ui.art.rawScore.total": "Real raw score:",
        "ui.art.rawScore.displayed": "Displayed score:",

        // ── Customization ────────────────────────────────
        "custom.title": "Customization",
        "custom.image.change": "Change character image",
        "custom.image.label": "Image",
        "custom.image.reset": "Reset image and framing",
        "custom.offsetX.title": "Horizontal portrait offset",
        "custom.offsetX.left": "Move left",
        "custom.offsetX.current": "Current horizontal position",
        "custom.offsetX.right": "Move right",
        "custom.offsetX.reset": "Reset horizontal position",
        "custom.offsetY.title": "Vertical portrait offset",
        "custom.offsetY.up": "Move up",
        "custom.offsetY.current": "Current vertical position",
        "custom.offsetY.down": "Move down",
        "custom.offsetY.reset": "Reset vertical position",
        "custom.scale.title": "Portrait zoom / scale",
        "custom.scale.down": "Zoom out",
        "custom.scale.current": "Current zoom",
        "custom.scale.up": "Zoom in",
        "custom.scale.reset": "Reset zoom",
        "custom.color.change": "Change color",
        "custom.color.reset": "Reset color",
        "custom.colorpicker.title": "Select color",
        "custom.colorpicker.close": "Close",
        "custom.colorpicker.selected": "Selected color",
        "custom.colorpicker.eyedropper": "Eyedropper",
        "custom.colorpicker.resetTitle": "Reset to official color",
        "custom.colorpicker.reset": "Reset",
        "custom.colorpicker.done": "Done",
        "custom.style.frost": "Frost",
        "custom.style.transparent": "Transparent",
        "custom.theme.light": "Light",
        "custom.theme.dark": "Dark",
        "custom.bgsplash.on": "Illustrated background",
        "custom.bgsplash.off": "Solid background",
        "custom.shadow.on": "With shadows",
        "custom.shadow.glow": "Colored aura",
        "custom.shadow.off": "Without shadows",
        "custom.border.on": "With borders",
        "custom.border.off": "Without borders",
        "custom.corner.rounded": "Rounded corners",
        "custom.corner.square": "Square corners",
        "custom.rarity.on": "With rarity and grade colors",
        "custom.rarity.off": "Without rarity and grade colors",
        "custom.rolldots.on": "Show roll dots",
        "custom.rolldots.colored": "Color roll dots",
        "custom.rolldots.off": "Hide roll dots",
        "custom.deaddim.on": "Dim useless stats",
        "custom.deaddim.strike": "Strike through useless stats",
        "custom.deaddim.off": "Do not dim useless stats",
        "custom.score.ranking": "Ranking",
        "custom.score.rolls": "Total rolls",
        "custom.artscore.score": "Score",
        "custom.artscore.cv": "Crit Value",
        "custom.design.classic": "Classic",
        "custom.design.modern": "Modern",
        "artifact.default": "Artifact",

        // ── Global evaluation ─────────────────────────────
        "ui.lb.waiting": "Waiting...",
        "ui.lb.unranked": "Unranked",
        "ui.lb.incomplete": "Incomplete build",
        "ui.lb.error": "Error",
        "ui.eval.globalGrade": "Global Rating",
        "ui.eval.efficiency": "Efficiency",
        "ui.eval.score": "Score",
        "ui.eval.badges": "Badges & Titles",
        "ui.eval.noBadge": "No highlights detected...",

        // ── Home page ─────────────────────────────────────
        "home.event.halloween": "Happy Halloween!",
        "home.event.christmas": "Merry Christmas!",
        "home.event.easter": "Happy Easter!",
        "home.event.anniversary": "Happy Anniversary to the website!",
        "home.event.lanternrite": "Happy Lantern Rite!",
        "home.title": "Recent Accounts",
        "home.titleWelcome": "Welcome, {name}!",
        "home.recentProfiles": "recently Viewed Accounts",
        "home.subtitle": "Select a previously analyzed account to reload it instantly (up to 12 accounts at a time).",
        "home.empty": "No account loaded",
        "home.emptyHint": "Enter a Genshin Impact UID in the sidebar to start the analysis.",
        "home.pinAccount": "Pin this account",
        "home.unpinAccount": "Unpin account",
        "home.discordAccount": "Linked Discord account",
        "home.legal": "This site is an independent fan project and is in no way affiliated with, sponsored by, or endorsed by HoYoverse. <br>All game-related content and assets are the exclusive property of HoYoverse.",
        "home.enkaCredit": "This project relies on the API provided by <a href='https://enka.network' style='color: inherit; text-decoration: underline;'>Enka.Network</a>, whom we warmly thank for their invaluable contribution to the community.",
        "home.designCredit": "Character sheet design inspired by Fribbels HSR Optimizer.",
        "home.madeWithAstro": "Made with Astro",

        // ── Mobile ───────────────────────────────────────
        "mobile.title": "Mobile Version Not Available",
        "mobile.body": "This companion's interface was designed exclusively for desktop to ensure the best experience and correctly display all statistics.",
        "mobile.wip": "A mobile version is currently in development.",
        "mobile.hint": "For now, please access it from a desktop computer.",

        // ── Errors & alerts ───────────────────────────────
        "error.noUid": "UID missing",
        "error.invalidUid": "The UID must be a 9 or 10 digit number.\nCheck your in-game ID (Paimon Menu > Profile).",
        "error.dataLoading": "Game data is still loading.\nWait a few seconds and try again.",
        "error.emptyShowcase": "This account's showcase is empty or private!\nPlease add characters and enable 'Show Character Details' in-game.",
        "error.timeout": "Request timed out (30s exceeded).\nEnka Network or the proxy may be overloaded. Try again shortly.",
        "error.notFound": "No account found for this UID (404).\nPlease verify the ID is correct.",
        "error.rateLimit": "Too many requests (429 — Rate Limit).\nWait a few seconds before trying again.",
        "error.gameMaintenance": "Genshin Impact servers are currently under maintenance or just updated (424).\nEnka API is syncing with the game, please try again later.\nYour saved profiles and the simulator remain fully accessible!",
        "error.serverDown": "Enka server or proxy is temporarily unavailable.\nTry again in a few minutes.",
        "error.generic": "Unable to retrieve data.\nCheck your connection or try again later.",
        "error.gameData": "Unable to load game data (GitHub or network unavailable).\nPlease reload the page.",
        "error.noBuild": "No build displayed!",
        "error.exportFail": "Error creating the image.",
        "error.invalidLink": "Invalid link or account not found.",
        "error.filesErr": "Files Error.",
        "error.loadingV2": "Loading V2 (Indexing)...",
        "error.pageNotFound": "Page not found.",

        // ── Export ────────────────────────────────────────
        "export.processing": "Processing...",
        "export.copied": "Image copied!",
        "export.copyFail": "Unable to copy the image.",
        "export.copyUnsupported": "Image copy is not supported in this browser.",

        // ── Analysis & Tips — Titles ──────────────────────
        "analysis.title": (nom) => `${nom} - Analysis & Tips`,
        "ui.expandAll": "Expand all",
        "ui.collapseAll": "Collapse all",
        "analysis.s1.title": "Overview",
        "analysis.s1.desc": "Evaluate the quality of your sub-stats and get a real picture of your current artifacts' potential.",
        "analysis.s1.buildEff": "Build Efficiency",
        "analysis.s1.rngFactor": "Luck Factor (RNG)",
        "analysis.s1.maxScore": "Max Potential Score",

        "analysis.s2.title": "Strategic analysis",
        "analysis.s2.desc": "Identify major imbalances in your build and make sure your off-set piece adds real value.",
        "analysis.s2.critAnalysis": "Crit Rate Analysis",
        "analysis.s2.rollDist": "Roll Distribution",
        "analysis.s2.usefulRolls": (n) => `${n} Useful`,
        "analysis.s2.deadRolls": (n) => `${n} Wasted`,
        "analysis.s2.usefulStats": "Useful Stats",
        "analysis.s2.deadStats": "Wasted Stats",
        "analysis.s2.noDeadStats": "None!",
        "analysis.s2.offPiece": "Off-Set Piece Analysis",
        "ui.art.offPiece": "Off-Set",
        "analysis.offPiece.replaceable": "Replaceable",
        "analysis.offPiece.offSet": "Off-Piece",
        "analysis.offPiece.setAvg": "Set Avg.",

        "analysis.s3.title": "Action plan",
        "analysis.s3.desc": "Your priority roadmap with urgent fixes to apply and artifacts to replace.",
        "analysis.s3.p1.title": "General tips",
        "analysis.s3.noSwap": "No beneficial swap detected",
        "analysis.s3.talentPriority": "Talent Priority",
        "analysis.s3.mainStatTitle": "Main Stat Issue",
        "analysis.s3.mainStatOk": "Main Stats",
        "analysis.s3.top3": "Top 3 artifacts to replace, by priority",
        "analysis.top3.mathTooltip": "Ranked by real upgrade priority: structural issues (empty slot, wrong main stat, 4★ or underleveled piece) always come first, followed by highest resin ROI (room to improve divided by exact median resin cost from true drop rates, 80/20 3-liner/4-liner odds, and your build weights). The recommended lever (Reshape, Elixir, Off-Piece, or Farm) is computed automatically.",
        "analysis.top3.sortRoi": "ROI Priority",
        "analysis.top3.sortRoiHint": "Sorts by structural urgency first, then best gain-to-resin ratio.",
        "analysis.top3.sortScore": "Lowest Score",
        "analysis.top3.sortScoreHint": "Simply sorts from lowest to highest artifact score.",
        "analysis.top3.endgameBanner": "Already a very strong build: these 3 pieces are already high-grade, so further gains are marginal (endgame min-maxing).",
        "analysis.top3.emptyTarget": "Target stat",
        "analysis.top3.resinImmediate": "Immediate gain (0 Resin)",
        "analysis.top3.tooltip.dropRate": (rate) => `Drop rate probability for this main stat: ${rate}%`,
        "analysis.top3.tooltip.fixed": "Fixed or guaranteed main stat",
        "analysis.top3.tooltip.difficultyImmediate": "Piece is already valid: simply level it to +20.",
        "analysis.top3.tooltip.difficultyWithDrop": (resin, rate) => `Overall difficulty to beat this piece (~${resin} median Resin; main stat drop rate: ${rate}%).`,
        "analysis.top3.tooltip.difficultyFixed": (resin) => `Overall difficulty to beat this piece (~${resin} median Resin; fixed main stat).`,
        "analysis.top3.tooltip.resin": "Estimate based on a natural regeneration of 180 Resin per day.",
        "analysis.top3.tooltip.resinExact": (probPct) => `Exact median horizon (50% cumulative chance of an upgrade) from true domain odds (~${probPct}% per 20-Resin run, 180 Resin/day).`,
        "analysis.top3.tooltip.resinImmediate": "Simply level this piece to +20 to unlock its remaining rolls without farming.",
        "analysis.top3.reason.empty": "Empty slot",
        "analysis.top3.reason.wrongMain": (target) => `Wrong main stat → ${target}`,
        "analysis.top3.reason.lowRarity": (stars) => `${stars}★ Artifact`,
        "analysis.top3.reason.underleveled": (lvl) => `Not maxed (+${lvl})`,
        "analysis.top3.reason.fiveOfFive": "5/5 set → swap to off-piece",
        "analysis.top3.reason.weakOffPiece": "Weak off-piece",
        "analysis.top3.reason.badRolls": "Good base, bad rolls",
        "analysis.top3.reason.quickWin": "Quick win (Flower/Plume)",
        "analysis.top3.reason.endgame": "Endgame min-max",
        "analysis.top3.reason.substats": "Substats to improve",
        "analysis.top3.action.equip": "Equip a piece",
        "analysis.top3.action.level": (lvl) => `Level +${lvl} → +20`,
        "analysis.top3.action.swap5of5": "Use an off-piece",
        "analysis.top3.action.swapOffPiece": "Swap off-piece",
        "analysis.top3.action.reroll": (chance) => `Reshape (${chance}%)`,
        "analysis.top3.action.elixir": (cost) => `Elixir (${cost})`,
        "analysis.top3.action.strongbox": "Strongbox",
        "analysis.top3.action.domainEfficient": "Efficient Domain",
        "analysis.top3.action.domainOnly": "Domain Only",
        "analysis.top3.action.farmDomain": "Domain Farm",
        "analysis.top3.actionTooltip.equip": "No artifact equipped in this slot: equip a piece with the recommended main stat first.",
        "analysis.top3.actionTooltip.level": (lvl) => `This 5★ piece already has the right main stat but is only +${lvl}. Level it to +20 before farming a replacement.`,
        "analysis.top3.actionTooltip.swap5of5": "You have 5 pieces of the same set equipped: replace this weakest one with your best off-set piece from inventory without breaking the 4pc bonus.",
        "analysis.top3.actionTooltip.swapOffPiece": "This is your off-piece: you can freely swap in any stronger piece from any artifact set in your inventory.",
        "analysis.top3.actionTooltip.reroll": (chance, delta, cost, tier) => `Reshaping (Dust of Enlightenment) is worthwhile: ${chance}% upgrade chance (${delta >= 0 ? '+' : ''}${delta} expected pts) for ${cost} Dust at ${tier}+ guaranteed tier.`,
        "analysis.top3.actionTooltip.elixir": (chance, delta, savedResin, cost) => `Strong Sanctifying Elixir craft candidate (cost: ${cost}): ${chance}% upgrade chance (${delta >= 0 ? '+' : ''}${delta} expected pts), saving ~${savedResin} Resin.`,
        "analysis.top3.actionTooltip.strongboxBoss": (setName) => `World boss set with no dedicated domain: use Mystic Offering (Strongbox) to get ${setName} pieces without spending resin on bosses.`,
        "analysis.top3.actionTooltip.strongboxDeadDomain": (domainName, otherSetName, setName) => `Inefficient domain (${domainName}): nobody in your showcase needs ${otherSetName}. Use the Strongbox for ${setName} and spend resin on a higher-value domain.`,
        "analysis.top3.actionTooltip.domainEfficientWithBox": (domainName, setName, otherSetName) => `${domainName} is doubly efficient (both ${setName} and ${otherSetName} benefit your showcase). Direct domain farming is ideal, with Strongbox as an optional bonus.`,
        "analysis.top3.actionTooltip.domainEfficientOnly": (domainName, setName, otherSetName) => `${domainName} is doubly efficient (both ${setName} and ${otherSetName} benefit your showcase). This set isn't in the Strongbox yet, so farm the domain directly.`,
        "analysis.top3.actionTooltip.domainOnly": (setName, domainName) => `${setName} is not available in the Strongbox yet: ${domainName} is the only way to farm this piece.`,
        "analysis.top3.actionTooltip.farmGeneric": "Farm this set in its domain to improve your substats.",
        "analysis.top3.subMetric.delta": (delta) => `${delta >= 0 ? '+' : ''}${delta} exp. pts`,
        "analysis.top3.subMetric.chance": (chance) => `${chance}% upgrade`,
        "analysis.top3.thisPiece": "This piece",
        "analysis.top3.globalAvg": "Global Avg.",
        "analysis.s3.noPriority": "Nothing to report, excellent work.",
        "analysis.s3.resinEst": (resin, days) => `~${resin} Resin (${days} days)`,
        "analysis.s3.mainStatDetail": (piece, better, current) =>
            `On <b style="color: #aaa;">${piece}</b>, aim for <span style="color:var(--accent-gold); font-weight:bold;">${better}</span> (Currently: <span style="color:var(--accent-gold);">${current}</span>).`,
        "analysis.s3.p2.title": "What to look for",
        "analysis.s3.p3.title": "Beneficial swap",
        "analysis.s3.swap.desc": "Finds beneficial artifact swaps with your other characters without breaking set bonuses or heavily hurting the other character. Badges highlight any notable impact on your CRIT ratio or Energy Recharge.",
        "analysis.s3.swap.badgeOvercap": "CR Overcap",
        "analysis.s3.swap.badgeCritWorse": "CR/CD Ratio ↓",
        "analysis.s3.swap.badgeOvercapReduced": "CR Overcap ↓",
        "analysis.s3.swap.badgeCritBetter": "CRIT Ratio ↑",
        "analysis.s3.swap.badgeERLow": "Low ER",
        "analysis.s3.swap.badgeERBetter": "ER ↑",
        "analysis.s3.swap.tooltipOvercap": (who, oldCr, newCr) => `${who}: Crit Rate ${oldCr}% → ${newCr}% (exceeds 100%)`,
        "analysis.s3.swap.tooltipOvercapReduced": (who, oldCr, newCr) => `${who}: Crit Rate overcap reduced (${oldCr}% → ${newCr}%)`,
        "analysis.s3.swap.tooltipCritChange": (who, oldCr, oldCd, newCr, newCd) => `${who}: CRIT ratio ${oldCr}% / ${oldCd}% → ${newCr}% / ${newCd}%`,
        "analysis.s3.swap.tooltipERChange": (who, oldEr, newEr, targetEr) => `${who}: ER ${oldEr}% → ${newEr}% (recommended: ${targetEr}%)`,
        "analysis.s3.lvl.1": "Lvl. 1",
        "analysis.s3.lvl.max": (n) => `Lvl. ${n}`,
        "analysis.s3.lvl.current": (n) => `Currently : Lvl. ${n}`,

        "analysis.s4.title": "Ideal projection",
        "analysis.s4.desc": "See your artifacts at their best: dead stats replaced with optimal ones, and rolls pushed to their maximum.",
        "analysis.s4.replace": (dead, target) => `Replace ${dead} with ${target}:`,
        "analysis.s4.optimal": "Already optimal",
        "analysis.s4.totalGains": "Potential gains summary",

        "analysis.s5.title": "Roll details",
        "analysis.s5.desc": "Read directly from the game's source code and discover the exact quality of each stat roll.",
        "analysis.s5.unavailable": (stars) => `${stars}★ Artifact — Analysis unavailable`,
        "analysis.s5.rollWeak": "Low roll",
        "analysis.s5.rollMed": "Mid roll",
        "analysis.s5.rollStrong": "High roll",
        "analysis.s5.rollPerfect": "Perfect roll",
        "analysis.s5a.title": "Dead stat replacement",
        "analysis.s5a.desc": "Each wasted stat is converted into the most valuable available useful stat, with the same number of rolls.",
        "analysis.s5b.title": "Maximum potential rolls",
        "analysis.s5b.desc": "Same roll distribution as your current artifacts, but every individual roll replaced with its highest possible value.",
        "analysis.s5b.unavailable": (stars) => `${stars}★ Artifact — Analysis unavailable`,

        "analysis.s6.title": "Reroll simulator",
        "analysis.s6.desc": "Evaluate whether reshaping your artifact rolls (Dust of Enlightenment) is worth it based on exact probabilities.",
        "analysis.s6.mathTooltip": "Rather than relying on stochastic Monte-Carlo sampling, this module constructs the exact analytical probability distribution of each 5★ +20 artifact by first separating the invariant contribution of its initial (+0) rolls from the redistributable share generated across its upgrades (+4 to +20), while inferring whether it originated as a 3-liner (4 upgrades) or a 4-liner (5 upgrades). Automatically locking the two highest-weighted substats for your active build, the engine enforces the exact stopping-time guarantee law K = max(G, Binomial(N, 0.5)) corresponding to the chosen tier (2+, 3+, or 4+ guaranteed), then discretely convolves every combinatorial upgrade allocation against the four equiprobable roll-quality tiers (70%, 80%, 90%, and 100%) to derive exact upgrade odds, regression risk, and expected score delta out of 100.",
        "analysis.s6.gainPotential": "Upgrade chance",
        "analysis.s6.lossRisk": "Loss risk",
        "analysis.s6.tierLabel": "Guaranteed tier:",
        "analysis.s6.tier2": "2+ guaranteed",
        "analysis.s6.tier3": "3+ guaranteed",
        "analysis.s6.tier4": "4+ guaranteed",
        "analysis.s6.tierHint2": "Standard Reshape: at least 2 guaranteed upgrades on the 2 chosen substats.",
        "analysis.s6.tierHint3": "Advanced Reshape (tiers 1 & 2 / 6 & 12 Dust): at least 3 guaranteed upgrades on the 2 chosen substats.",
        "analysis.s6.tierHint4": "Decreed Reshape (tier 3 / 18 Dust): at least 4 guaranteed upgrades on the 2 chosen substats.",
        "analysis.s6.expectedDelta": (delta) => `Expected: ${delta >= 0 ? '+' : ''}${delta} pts`,

        // ── Advice messages ───────────────────────────────
        "advice.crit.noCrit": "This character does not rely on crit stats.",
        "advice.crit.overcap": (cr) => `Excess Crit Rate (${cr}%). The surplus was deducted from your overall score.`,
        "advice.crit.perfect100": "Perfect Crit Rate. Go all-in on Crit DMG.",
        "advice.crit.highCDLowCR": (cr, cd) => `Excellent Crit Rate (${cr}%), but your Crit DMG (${cd}%) is too low. Rebalance!`,
        "advice.crit.above90": "Crit Rate is more than sufficient (above 90%). Prioritize Crit DMG.",
        "advice.crit.above80": "Crit Rate is sufficient (above 80%). More is useful, but Crit DMG becomes the priority.",
        "advice.crit.highCDLowCR2": (cd, cr) => `You have a lot of Crit DMG (${cd}%) but your Crit Rate (${cr}%) is too low to take advantage of it!`,
        "advice.crit.above70": "Crit Rate is passable (above 70%). Try to get closer to 80%.",
        "advice.crit.above60": "Crit Rate is insufficient (above 60%). Your heavy hits will miss crits too often.",
        "advice.crit.below60": "Crit Rate is severely insufficient (below 60%). Fix this urgently before looking for other stats.",
        "advice.crit.preferCR": (cr, cd) => `Crit DMG skewed (${cr}% / ${cd}%): prioritize Crit Rate now.`,
        "advice.crit.preferCD": () => `Healthy Crit balance: prioritize Crit DMG now.`,
        "advice.crit.preferCDLowCR": (cr) => `Crit Rate still has room (${cr}% CR): build Crit DMG while pushing toward 80%+ CR.`,
        "advice.crit.balanced": () => `Optimal Crit ratio: Crit Rate and Crit DMG rolls yield nearly equal value.`,
        "advice.crit.balancedClimb": () => `Balanced Crit ratio: keep raising both CR and CD together.`,
        "advice.crit.preferScaling": (statName) => `Crit saturation detected: a ${statName} roll now outweighs Crit.`,
        "advice.crit.marginalLabel": "Priority (+1 roll)",
        "advice.crit.marginalTooltip": (summary) => `Exact priority ranking computed from your Base × CRIT multiplier (excludes reactions & flat bonuses): ${summary}.`,
        "advice.crit.pillTooltip": (statName, prefix, pct) => `1 average ${statName} roll: ${prefix}${pct}% est. DMG gain (Base × CRIT multiplier).`,
        "advice.crit.pillTooltipCapped": (statName) => `${statName} is capped (100%): no additional CRIT gain.`,
        "advice.crit.rankMax": "Cap",
        "advice.crit.marginalEmHint": "This build also relies on Elemental Mastery for reactions, which is not quantified here.",
        "advice.crit.marginalPureEmHint": "Pure EM scaler: ~EM estimates the relative gain of one roll on your total EM (excluding non-linear reaction curves).",
        "advice.crit.marginalSplitHint": "Split-scaling character: actual impact also depends on their secondary scaling stat.",
        "advice.crit.tagEm": "EM",
        "advice.crit.tagSplit": "Split",
        "advice.crit.tagSplitEm": "Split/EM",
        "advice.crit.shortCR": "CR",
        "advice.crit.shortCD": "CD",
        "advice.crit.short_atk_": "ATK%",
        "advice.crit.short_hp_": "HP%",
        "advice.crit.short_def_": "DEF%",
        "advice.crit.short_eleMas": "EM",

        "advice.set.best": "You are using the best recommended set!",
        "advice.set.good": (name) => `Your set is fine, but <b>${name} (4p)</b> would be optimal.`,
        "advice.set.bad": (name) => `Non-optimal set. Aim for <b>${name} (4p)</b> to maximize damage.`,

        "advice.mainStat.title.ok": "Main Stats",
        "advice.mainStat.ok": "Your sands, goblet, and circlet all have optimal main stats.",
        "advice.mainStat.title.problem": "Main Stat Issue",
        "advice.mainStat.empty": "No artifacts equipped.",

        "advice.offPiece.empty": "No artifacts equipped.",
        "advice.offPiece.incomplete": "Fully equip your character to evaluate the relevance of their off-set piece.",
        "advice.offPiece.rainbow": "Equip your character with a 4p or 2p/2p set to get advice on your off-set piece.",
        "advice.offPiece.5of5": (setName, piece, score) =>
            `You are using 5 pieces from the <b>${setName}</b> set. Your <b style="color: #aaa;">${piece}</b> is statistically the weakest (Score: ${score}), you should replace it with a better off-set piece.`,
        "advice.offPiece.good": (piece) => `Excellent off-set piece <b style="color: #aaa;">(${piece})</b>. It is lifting your build up.`,
        "advice.offPiece.ok": (piece) => `Your off-set piece <b style="color: #aaa;">(${piece})</b> is acceptable for now given its main stat's rarity.`,
        "advice.offPiece.bad": (piece) => `Your off-set piece <b style="color: #aaa;">(${piece})</b> is below the average score of your build. Look for a better one in your inventory or let a different piece be off-set.`,

        "advice.talent.title": "Talents",
        "advice.talent.ok": "Your talents are at the recommended level.",
        "advice.talent.critical": (str) => `Upgrading ${str} is important for this character.`,
        "advice.talent.info": (str) => `Upgrading ${str} is recommended for this character.`,
        "advice.talent.item": (label, lvl) => `your <b style="color: #aaa;">${label}</b> to level ${lvl}`,
        "advice.talent.auto": "Normal Attack",
        "advice.talent.skill": "Elemental Skill",
        "advice.talent.burst": "Elemental Burst",
        "talents.auto": "Normal Attack",
        "talents.skill": "Elemental Skill",
        "talents.burst": "Elemental Burst",

        "advice.setForce.title.ok": "No set forcing",
        "advice.setForce.title.warning": "Set forcing detected",
        "advice.setForce.ok2p2p": "Optimal 2-piece / 2-piece artifact set of good quality.",
        "advice.setForce.okRainbow": "You are running a rainbow build.",
        "advice.setForce.okQuality": "Optimal artifact set of good quality.",
        "advice.setForce.weak": "You are forcing a 4-piece artifact set with weak artifacts. You should try an alternative.",
        "advice.setForce.weakHint2p": "This character works very well with a 2p/2p set; don't hesitate to break your current set for better stats.",
        "advice.setForce.okQualityOffMeta": "Your artifacts are of good quality, but this 4-piece set is not recommended for this character.",
        "advice.setForce.empty": "No artifacts equipped.",
        "advice.setForce.incomplete": "Fully equip your character to evaluate the relevance of your set bonuses.",

        "advice.metaSet.title.ok": "Artifact set choice",
        "advice.metaSet.title.optimize": "Artifact set optimization",
        "advice.metaSet.title.problem": "Artifact set issue",
        "advice.metaSet.ok": "You are using one of the best recommended artifact sets for this character.",
        "advice.metaSet.good": (rec) => `Your current set is fine, but to maximize the build the recommended artifact set is: ${rec}.`,
        "advice.metaSet.bad": (rec) => `Your current artifact set does not match the character's standards. You should switch to ${rec}.`,

        "advice.weapon.title": "Weapon Level",
        "advice.weapon.none": "No weapon equipped.",
        "advice.weapon.low": "Upgrade your weapon to level 90 to maximize its base ATK and sub-stat.",
        "advice.weapon.ok": "Your weapon is at maximum level.",

        // getRNGAdvice / RollEfficiency
        "advice.rng.title": "Roll Quality",
        "advice.rng.low": (pct) => `Average roll efficiency is low (${pct}%). You are losing potential stats.`,
        "advice.rng.medium": (pct) => `Average roll efficiency is decent (${pct}%).`,
        "advice.rng.good": (pct) => `Average roll efficiency is good (${pct}%).`,
        "advice.rng.high": (pct) => `Average roll efficiency is excellent (${pct}%). Very low value loss.`,
        "advice.rng.efficiency": "Roll Efficiency",

        "advice.er.title.ok": "Energy Recharge",
        "advice.er.title.low": "Insufficient Energy Recharge",
        "advice.er.title.excess": "Excess Energy Recharge",
        "advice.er.ok": (cur, tgt) => `Your ER (${cur}%) is ideal for this archetype (Target: ${tgt}%).`,
        "advice.er.low": (cur, tgt) => `You have ${cur}% ER, but this archetype needs around <b>${tgt}%</b>. Your rotations may get stuck.`,
        "advice.er.excess": (cur, tgt) => `You have ${cur}% ER, which is well above what's needed (${tgt}%). Try trading ER for other stats.`,
        "advice.er.target": "Target:",

        "advice.level.title": "Character Level",
        "advice.level.low": "Upgrade your character to level 90 to maximize their stats.",
        "advice.level.ok": "Your character is at level 90.",
        "advice.level.ascended": "Level 95 reached thanks to a Masterless Stella Fortuna. You've gone past the standard 90 cap!",
        "advice.level.legendary": "Level 100 reached using 3 Masterless Stella Fortuna. Congratulations!",

        "farm.easy": "Easy",
        "farm.medium": "Relatively easy",
        "farm.hard": "Relatively difficult",
        "farm.veryHard": "Difficult",
        "farm.extreme": "Very difficult",

        "reroll.na.stars": (stars) => `${stars}★ Artifact — Not applicable`,
        "reroll.na.level": (lvl) => `Level ${lvl}/20 — Upgrade the artifact before analyzing`,
        "reroll.neutral": "Neutral",
        "reroll.trash": "Not reroll worthy",
        "reroll.tooRisky": "Too risky",
        "reroll.recommended": "Reroll recommended",
        "reroll.optimizable": "Optimizable",
        "reroll.notWorth": "Not worth it",

        // simulateDeadStatReplacements
        "sim.title": "Dead Substat Replacements",
        "sim.replace": (dead, target) => `Replace ${dead} with ${target}:`,
        "sim.range": "to",
        "ui.and": " and ",

        // ── Onboarding ────────────────────────────────────
        "ob.step": (cur, tot) => `Step ${cur} / ${tot}`,
        "ob.prev": "Previous",
        "ob.next": "Next",
        "ob.finish": "Let's go!",
        "ob.close": "Close tutorial",
        "ob.screenshot": "Screenshot coming soon",

        "ob.s1.title": "Prepare your showcase",
        "ob.s2.title": "Score & Grade: two readings",
        "ob.s3.title": "Read your build at a glance",
        "ob.s4.title": "Check your Active Buffs",
        "ob.s5.title": "The Analysis & Tips section",
        "ob.s6.title": "Account Review (Roadmap)",
        "ob.s7.title": "Community Leaderboards",

        // ── Badges ────────────────────────────────────────
        "badge.masterEndgame.name": "Endgame Master",
        "badge.masterEndgame.desc": "Conquered the Spiral Abyss, Imaginarium Theater, and Stygian Onslaught. Absolute respect.",
        "badge.abyssArchon.name": "Abyss Archon",
        "badge.abyssArchon.desc": "Obtained 36 stars in the Spiral Abyss.",
        "badge.theaterStar.name": "Theater Star",
        "badge.theaterStar.desc": "Shone in the Imaginarium Theater.",
        "badge.carnageKing.name": "Onslaught King",
        "badge.carnageKing.desc": "Defeated the worst horrors of the Stygian Onslaught.",
        "badge.legend.name": "Living Legend",
        "badge.legend.desc": "Stygian Onslaught Difficulty 6 cleared in under 180s. You've officially 'beaten' the game.",
        "badge.carnagePlague.name": "Onslaught Scourge",
        "badge.carnagePlague.desc": "Stygian Onslaught Difficulty 6 cleared. The monsters fear you.",
        "badge.arcanaMaster.name": "Arcana Oracle",
        "badge.arcanaMaster.desc": "12 stars and 2 Arcana in the Imaginarium Theater. Barbeloth's cards hold no more secrets for you.",
        "badge.veteran.name": "Seasoned Veteran",
        "badge.veteran.desc": "Adventure Rank 60 reached. Time to touch some grass.",
        "badge.perfection.name": "Unattainable Perfection",
        "badge.perfection.desc": "Over 95% average efficiency. Your artifacts have no flaws.",
        "badge.oneTrick.name": (nom) => `${nom} One Trick`,
        "badge.oneTrick.desc": (nom) => `Your entire showcase is dedicated to ${nom}.`,
        "badge.hiddenCollection.name": "Hidden Collection",
        "badge.hiddenCollection.desc": "Fewer than 12 characters showcased. You keep your secrets.",
        "badge.whale.name": "Whale",
        "badge.whale.desc": "One limited 5-star character at C6 detected.",
        "badge.narval.name": "Narwal",
        "badge.narval.desc": "Multiple limited 5-star C6 characters detected. Are you a HoyoVerse shareholder?",
        "badge.lucky.name": "Touched by Grace",
        "badge.lucky.desc": (rng) => `Exceptional average RNG (${rng}%). The game loves you.`,
        "badge.cursed.name": "RNG Cursed",
        "badge.cursed.desc": (rng) => `Catastrophic average RNG (${rng}%).`,
        "badge.divine.name": "Divine Gathering",
        "badge.divine.desc": "Your showcase has at least 4 Archons. Mount Olympus is envious.",
        "badge.tripleCrown.name": "Triple Crown",
        "badge.tripleCrown.desc": "You invested 3 crowns on the same character. Royal devotion.",
        "badge.leviathan.name": "Leviathan",
        "badge.leviathan.desc": "Limited 5★ C6 character with 5★ R5 weapon detected. Thanks for funding the game!",
        "badge.allInCrit.name": "All-in Crit",
        "badge.allInCrit.desc": "Over 300% Crit DMG detected. If it crits, it obliterates.",
        "badge.surgical.name": "Surgical Precision",
        "badge.surgical.desc": "100% Crit Rate achieved. You leave nothing to chance.",
        "badge.bruteForce.name": "Brute Force",
        "badge.bruteForce.desc": "Over 3500 ATK. Hitting hard is the only tactic you know.",
        "badge.brickWall.name": "Brick Wall",
        "badge.brickWall.desc": "Over 3500 DEF. Unshakable and unbreakable.",
        "badge.diogenes.name": "Celestial Hobo",
        "badge.diogenes.desc": "A 5-star character with a 3-star weapon or lower. Just... why?",
        "badge.powerPlant.name": "Power Plant",
        "badge.powerPlant.desc": "At least one character exceeds 200% ER. Infinite burst!",
        "badge.asthmatic.name": "Asthmatic",
        "badge.asthmatic.desc": "Exactly 100% ER on a character. You're chasing particles.",
        "badge.alchemist.name": "Alchemist",
        "badge.alchemist.desc": "Over 1000 Elemental Mastery detected. Reactions are your religion.",
        "badge.casino.name": "Casino Impact",
        "badge.casino.desc": "Extreme crit ratio on a DPS (<40% CR / >200% CD).",
        "badge.hpTank.name": "Unkillable",
        "badge.hpTank.desc": "At least one character exceeds 60,000 HP!",
        "badge.impostor.name": "Impostor",
        "badge.impostor.desc": "One of your artifact pieces has a completely wrong main stat.",
        "badge.qiqiCurse.name": "Perma Curse",
        "badge.qiqiCurse.desc": "C6 standard 5-star detected. We feel the pain of those lost 50/50s.",
        "badge.nudist.name": "On Strike",
        "badge.nudist.desc": "This high-level character refuses to work until it gets artifacts.",
        "badge.intern.name": "The Intern",
        "badge.intern.desc": "This low-level character got lost in your showcase.",
        "badge.aloy.name": "Time Traveler",
        "badge.aloy.desc": "Aloy detected. You are one of 12 remaining players who remember her.",
        "badge.tiersMonde.name": "Budget Build",
        "badge.tiersMonde.desc": "A level 90 character with a 3★ weapon. It's dumb but it works...",
        "badge.akasha.name": "Akashamaxxing",
        "badge.akasha.desc": "You stacked crit stats on a character that doesn't need them. All for the Top 1%, nothing for the team.",
        "badge.hipster.name": "Hipster",
        "badge.hipster.desc": "Tier-lists? Never heard of them. You play what you love, and you play it well.",
        "badge.asocial.name": "Asocial",
        "badge.asocial.desc": "Character maxed at Level 90, but with a friendship level below 5.",
        "badge.forgemaster.name": "Walking Forge",
        "badge.forgemaster.desc": "At least half of your showcased characters use a 5-star weapon.",
        "badge.holyGrail.name": "The Holy Grail",
        "badge.holyGrail.desc": "Owns an artifact exceeding 50 Crit Value (CV). A true divine relic.",
        "badge.89.name": "89 Enjoyer",
        "badge.89.desc": "Saving Hero's Wits until the very end!",
        "badge.emblemFan.name": "Emblem Addict",
        "badge.emblemFan.desc": "You spend too much time in the Momiji domain.",
        "badge.favSect.name": "Favonius Cult",
        "badge.favSect.desc": "Half the team has a Favonius weapon. Hello white particles!",
        "badge.rainbow.name": "Rainbow Artist",
        "badge.rainbow.desc": "A good chunk of your showcase has no 4-piece bonus!",
        "badge.pacifist.name": "Pacifist",
        "badge.pacifist.desc": "A high-level character with useful talents that aren't leveled.",
        "badge.f2p.name": "F2P By The Way",
        "badge.f2p.desc": "Most of your showcase consists of 4-star characters.",
        "badge.champLeague.name": "Champions League",
        "badge.champLeague.desc": "No 4-stars. Only the elite gets to appear on your profile.",
        "badge.bondUnbreakable.name": "Unbreakable Bond",
        "badge.bondUnbreakable.desc": "Friendship level 10 across the entire showcase. You truly love your characters.",
        "badge.monopoly.name": (elem) => `${elem} Monopoly`,
        "badge.monopoly.desc": "100% mono-element showcase. Other elements don't exist for you.",
        "badge.supremacy.name": (elem) => `${elem} Supremacy`,
        "badge.supremacy.desc": "Most of your showcase shares this element.",
        "badge.archivist.name": "Scholar of Irminsul",
        "badge.archivist.desc": "Over 1700 achievements unlocked. Teyvat holds absolutely no secrets for you anymore.",
        "badge.fatui.name": "Fatui Harbinger",
        "badge.fatui.desc": "Your showcase gathers at least three Harbingers. A true Snezhnayan family reunion.",
        "badge.hospital.name": "Teyvat Hospital",
        "badge.hospital.desc": "Your showcase is a literal clinic. You categorically refuse to let your characters lose a single HP.",
        "badge.tourist.name": "Tourist",
        "badge.tourist.desc": "High Adventure Rank, but fewer than 1000 achievements. Do you even play the game?",
        "badge.xianglingCatch.name": "Guoba, get them!",
        "badge.xianglingCatch.desc": "The chef equipped with The Catch is out.",
        "badge.magieInterdite.name": "Forbidden Magic",
        "badge.magieInterdite.desc": "Thrilling Tales of Dragon Slayers equipped. The ultimate weapon of supports who know what they're doing.",
        "badge.bennettC6.name": "Point of No Return",
        "badge.bennettC6.desc": "You activated Bennett's C6. The red dot finally got the better of you.",
        "badge.donutHonte.name": "Donut of Shame",
        "badge.donutHonte.desc": "You equipped a 'Donut' weapon (Moonglow or Splendor). Did you lose to the weapon banner or was this a questionable choice?",
        "badge.zibaiAube.name": "White Pony Adeptus",
        "badge.zibaiAube.desc": "Zibai equipped with Harbinger of Dawn. An insider's choice.",
        "badge.creche.name": "Daycare",
        "badge.creche.desc": "Your showcase has many kids. Teyvat's cutest exploration team.",
        "badge.animalier.name": "Animal Shelter",
        "badge.animalier.desc": "Too many animals (or people with animal ears) in this showcase. Remember to buy kibble.",
        "badge.celestia.name": "Chosen of Celestia",
        "badge.celestia.desc": "Absolutely all rolls on a character landed on useful stats. You have defeated mathematics.",
        "badge.offensiveAnomaly.name": "Offensive Anomaly",
        "badge.offensiveAnomaly.desc": "0 Elemental Mastery, 100% Energy Recharge, with 5 +20 artifacts on a character. Pure brutality.",
        "badge.og.name": "OG",
        "badge.og.desc": "Your UID indicates you've been here since the very first days of the game. A true Day 1 veteran.",
        "badge.starter.name": "Starter Pack",
        "badge.starter.desc": "Amber, Kaeya, and Lisa gathered in your showcase. Unwavering loyalty to the roots of adventure.",
        "badge.plombier.name": "Dramatic Plumbing",
        "badge.plombier.desc": "Furina equipped with the 'Fleuve Cendre Ferryman'. A... bold accessory choice for an idol.",
        "badge.sandrone.name": "Creator's Seal",
        "badge.sandrone.desc": "You have Sandrone in your showcase. The site creator officially approves of your excellent taste.",
        "badge.creator.name": "The Creator",
        "badge.creator.desc": "The mastermind behind this site. Hello it's me!",
        "badge.contributor.name": "Contributor",
        "badge.contributor.desc": "Helped forge this tool. The community thanks you!",
        "badge.bestie.name": "Bestie!",
        "badge.bestie.desc": "VIP friend of the creator. A highly privileged status.",
        "badge.raidenCatch.name": "Fishing for Eternity",
        "badge.raidenCatch.desc": "The Almighty Shogun fights with a pitchfork. Eternity can wait, there are fishes to catch.",
        "badge.zhongliTassel.name": "Broke Archon",
        "badge.zhongliTassel.desc": "The creator of Mora is so broke he uses a 3-star slime-killing polearm.",
        "badge.hearth.name": "House of the Hearth",
        "badge.hearth.desc": "Father and her children are reunited. The House of the Hearth never leaves its own behind.",
        "badge.kamisato.name": "Yashiro Commission",
        "badge.kamisato.desc": "The illustrious Kamisato Clan in full force. Elegance, duty, and someone to sweep the floors.",
        "badge.arataki.name": "Arataki Gang",
        "badge.arataki.desc": "The glorious Arataki Gang is in the house! Good thing Shinobu is here to manage the budget.",
        "badge.adepti.name": "Liyue Adepti",
        "badge.adepti.desc": "The illuminated beasts watch over your showcase. Liyue's legacy is in good hands.",
        "badge.sumeru.name": "Sumeru Friends",
        "badge.sumeru.desc": "The Akademiya quartet is reunited. Get ready for rent disputes and terrible jokes.",
        "badge.mermonia.name": "Palais Mermonia",
        "badge.mermonia.desc": "The Court of Fontaine is in session. Justice will be served with the utmost theatricality.",
        "badge.stellaFortuna.name": "Stella Fortuna",
        "badge.stellaFortuna.desc": "Spent 3 Masterless Stella Fortuna on one character to push it to level 100. Luck (or your wallet) favors the bold.",
        "badge.onsetGoblet.name": "On-Set Miracle",
        "badge.onsetGoblet.desc": "Owns an on-set (4-piece) elemental Goblet exceeding 40 Crit Value (CV). A near-mythical relic.",
        "badge.almostCrit.name": "99% = 50%",
        "badge.almostCrit.desc": "A DPS stuck between 98% and 99.9% Crit Rate. We all know the next Burst won't crit.",
        "badge.goldenRatio.name": "Golden Ratio",
        "badge.goldenRatio.desc": "A DPS achieves the perfect 1:2 Crit Ratio (CR/CD within ±2%, with ≥60% CR). Mathematical perfection.",
        "badge.setPurist.name": "5-Piece Purist",
        "badge.setPurist.desc": "A character equipped with 5 pieces of the same set. Off-pieces? Never heard of them.",
        "badge.flatDefMagnet.name": "Flat DEF Magnet",
        "badge.flatDefMagnet.desc": "Owns a +20 artifact with at least 80 Flat DEF. Pain has a number.",
        "badge.hauteCouture.name": "Haute Couture",
        "badge.hauteCouture.desc": "At least 3 characters wear an alternate outfit. Chiori officially approves of your wardrobe.",
        "badge.crownHoarder.name": "9/9/9 Syndrome",
        "badge.crownHoarder.desc": "A character parked at 9/9/9 talents. Saving those crowns for 'later' since 1.0.",
        "badge.fourStarGlory.name": "4-Star Glory",
        "badge.fourStarGlory.desc": "A level 90+ Triple Crowned 4-star character. You don't need 5 stars to reign.",
        "badge.eliteAbsolute.name": "Absolute Elite",
        "badge.eliteAbsolute.desc": "At least 8 showcased characters and zero builds below S rank. Excellence personified.",
        "badge.fontainePrisoner.name": "Fontaine Prisoner",
        "badge.fontainePrisoner.desc": "At least 3 characters on 4-piece Marechaussee Hunter or Golden Troupe. You live in the Fontaine domain now.",
        "badge.tumaini.name": "Tumaini",
        "badge.tumaini.desc": "At least 3 characters on 4-piece Obsidian Codex or Scroll of the Hero of Cinder City. Natlan runs through your veins.",
        "badge.nouvelleLune.name": "New Moon",
        "badge.nouvelleLune.desc": "At least 3 characters on 4-piece Silken Moon's Serenade or Night of the Sky's Unveiling. Blessed by Nod-Krai's moon.",
        "badge.twinWeapons.name": "Twin Weapons",
        "badge.twinWeapons.desc": "At least 2 characters equip the exact same 5★ weapon. Why refine when you can equip the whole team?",
        "badge.knightsFavonius.name": "Knights of Favonius",
        "badge.knightsFavonius.desc": "At least 4 Knights of Favonius gathered in your showcase. Mondstadt can sleep soundly tonight.",

        // ── Accessibility (Alt Tags) ──────────────────────
        "ui.alt.achievements": "Achievements",
        "ui.alt.theater": "Imaginarium Theater",
        "ui.alt.arcanum": "Arcanum",
        "ui.alt.abyss": "Spiral Abyss",
        "ui.alt.stygian": "Stygian Onslaught",
        "ui.alt.kofi": "Ko-fi icon",
        "ui.alt.weapon": "Weapon",
        "ui.alt.avatar": "Player avatar",
        "ui.endgame.act": (n) => `Act ${n}`,
        "ui.endgame.arcanum": (n) => `${n} Arcanum`,
        "ui.endgame.arcanums": (n) => `${n} Arcana`,
        "ui.endgame.diff": (n) => `Diff. ${n}`,

        // ── getText fallbacks ─────────────────────────────
        "data.unknown": "Unknown",
        "data.loading": "Loading...",
        "data.unknownPlayer": "Unknown Player",
        "data.traveler": "Traveler",

        // ── Themes ────────────────────────────────────────
        // "theme.dark": "Dark Classic",
        "theme.abyssal": "Abyssal Void",
        "theme.sea": "Primordial Sea",
        "theme.wish": "Night Wish",
        // "theme.guild": "Adventurer's Guild",
        "theme.celestia": "Celestial Night",
        "theme.frostmoon": "Frostmoon",

        "wtl.or": "or",
        "wtl.anyChoice": "Any",
        "wtl.chooseAmong": (n) => `${n} of the following:`,
        "wtl.offSetPiece": "Off-Set Piece",
        "wtl.anySet": "Any set",
        "analysis.s3.noSwapOn": (piece) => `No beneficial<br>swap detected<br>for ${piece}`,

        // ── Static menu ───────────────────────────────────
        "nav.home": "Home",
        "nav.about": "About",
        "nav.changelog": "Patch Notes",
        "nav.team": "Team",
        "nav.privacy": "Privacy",
        "nav.leaderboards": "Leaderboards",

        // ── Static pages ──────────────────────────────────
        "page.about.title": "guoba.gg",
        "page.changelog.title": "Patch Notes",
        "page.changelog.lead": "Find the history of updates and new features for guoba.gg here.",
        "page.changelog.versions_label": "Versions:",
        "page.changelog.latest_badge": "Latest",
        "page.changelog.toc_title": "On this page",
        "page.changelog.published_on": "Published on",
        "page.changelog.read_time": (min) => `~${min} min read`,
        "page.changelog.scroll_to_top": "Back to top",
        "page.about.lead": "An independent Genshin Impact build optimizer, designed by players, for players.",
        "page.about.q1.title": "What is guoba.gg?",
        "page.about.q1.p1": "<strong>guoba.gg</strong> reinvents optimization in Genshin Impact. Much more than a simple calculator, it's a true <strong>virtual coach</strong>: by entering your UID, the tool evaluates the pure mathematical quality of your equipment via a dual score and grade system, simulates your real combat stats under buffs, and guides you step-by-step to perfect your character.",
        "page.about.q1.p2": "The project was born from a simple frustration: the need for a precise, immersive, and proactive tool to guide farming choices without having to open a spreadsheet.",
        "page.about.q2.title": "How does it work?",
        "page.about.q2.c1.title": "Data Retrieval",
        "page.about.q2.c1.desc": "Your data is read via the public <a href=\"https://enka.network\" target=\"_blank\" rel=\"noopener\">Enka.Network</a> API using your UID. No account, no password, and your data stays local.",
        "page.about.q2.c2.title": "Calculation",
        "page.about.q2.c2.desc": "Each artifact is evaluated using the game's official roll tables, weighted by your character's needs and adjusted for set bonuses.",
        "page.about.q2.c3.title": "Visual Coaching",
        "page.about.q2.c3.desc": "Results are displayed in immersive sheets with grades, charts, and immediate action recommendations.",
        "page.about.q2.c4.title": "Share & Export",
        "page.about.q2.c4.desc": "Generate a visual summary of your character in one click, or directly share your profile link with the community.",
        "page.about.q3.title": "What guoba.gg is not",
        "page.about.q3.l1": "It is <strong>not</strong> an official HoYoverse tool.",
        "page.about.q3.l2": "It is <strong>not</strong> a damage simulator or a speedrun leaderboard.",
        "page.about.q3.l3": "It is <strong>not</strong> a tier list database.",
        "page.about.q3.note": "The tool focuses on the <strong>quality of your investment</strong>: are your artifacts mathematically excellent, is your build well-balanced in-game, and what should you farm as an absolute priority?",
        "page.about.q4.title": "Open source & contributions",
        "page.about.q4.desc": "The project is open to community feedback. If you spot an error in a character's weights, a miscalculated stat, or want to suggest an improvement, join the Discord.",
        "page.404.title": "Page Not Found — guoba.gg",
        "page.404.heading": "404",
        "page.404.subheading": "Oops! Guoba got lost...",
        "page.404.lead": "The page you are looking for does not exist, has been moved, or Guoba ate it along the way.",
        "page.404.back_home": "Back to Home",

        // ── Accounts & Authentication ─────────────────────
        "account.login.title": "Create an account",
        "account.login.desc": "Log in to unlock more features",
        "account.login.feature1": "Claim ownership of a UID",
        "account.login.feature2": "Opt-out from leaderboards",
        "account.login.feature3": "Save your display preferences",
        "account.login.feature4": "Compare your builds in detail with others",
        "account.login.feature5": "Save an archive of your characters (beyond the showcase)",
        "account.login.button": "Log in with Discord",
        "account.login.action": "Login / Register",
        "account.settings.title": "Account settings",
        "account.settings.linkTitle": "Link a Genshin account",
        "account.settings.step1": "Step 1:",
        "account.settings.step1Desc": "Enter your Genshin UID below.",
        "account.settings.placeholder": "Your UID",
        "account.settings.generate": "Generate code",
        "account.settings.errorFormat": "Please enter a valid UID (numbers only, 9-10 characters).",
        "account.settings.errorAlreadyLinked": "This UID is already linked to another account.",
        "account.settings.step2": "Step 2:",
        "account.settings.step2Desc": "Copy this code to your in-game signature.",
        "account.settings.step3": "Step 3:",
        "account.settings.step3Desc": "Log out from the game so it updates your profile data.",
        "account.settings.step4": "Step 4:",
        "account.settings.step4Desc": "Click Verify.",
        "account.settings.verify": "Verify",
        "account.settings.errorVerify": "Signature not found or incorrect. Make sure you left the in-game profile to let it save.",
        "account.settings.success": "Account successfully linked!",
        "account.settings.linkedTitle": "Linked Genshin account",
        "account.settings.unlink": "Unlink account",
        "account.settings.player": "Player",
        "account.settings.unlinked": "Not linked yet",
        "account.settings.verifying": "Verifying...",
        "account.settings.unlinkConfirm": "Are you sure you want to unlink your Genshin account?",
        "account.settings.unlinkSuccess": "Account unlinked successfully.",
        "account.settings.unlinkError": "Error while unlinking account.",
        "account.settings.optoutError": "Error while updating preferences.",
        "account.settings.optout": "Opt-out of leaderboards",
        "account.settings.reduceTransparency": "Reduce transparency effects across the site",
        "account.settings.homeLayout": "Home Page Layout",
        "account.settings.homeLayout.dashboard": "Dashboard",
        "account.settings.homeLayout.classic": "Classic Grid",
        "account.settings.sidebarDisplay": "Sidebar Display",
        "account.settings.sidebarDisplay.score": "Score/Grade",
        "account.settings.sidebarDisplay.top": "Top X%",
        "account.settings.sidebarDisplay.both": "Both",
        "account.settings.rankingDecimals": "Rankings Precision",
        "account.settings.decimals0": "0 decimal",
        "account.settings.decimals1": "1 decimal",
        "account.settings.decimals2": "2 decimals",
        "account.settings.decimals3": "3 decimals",
        "account.settings.preferences": "Preferences",
        "account.settings.appearance": "Appearance",
        "home.today": "Today",
        "home.dailyResetIn": (h, m) => h > 0 ? `Reset in ${h}h ${String(m).padStart(2, '0')}m` : (m > 0 ? `Reset in ${m}m` : 'Reset in < 1m'),
        "home.dailyResetTooltip": (serverName) => `Daily reset at 04:00 (${serverName} server time)`,
        "home.server": "Server",
        "home.serverSelect": "Switch server",
        "home.openRoadmap": "Roadmap",
        "home.estimatedResin": "resin",
        "home.endgameCycles": "Endgame Cycles",
        "home.newBadge": "New!",
        "home.stygianOnslaught": "Stygian Onslaught",
        "home.stygianBonusActive": "Artifact bonus active",
        "home.stygianBonusDesc": "+1 bonus artifact every 120 resin",
        "home.stygianBonusBadge": "+1 artifact / 120 resin!",
        "home.stygianUpcomingBadge": "Upcoming",
        "home.stygianStartsIn": "Available in",
        "home.stygianUpcomingTooltip": (serverName) => `Scheduled opening on ${serverName} server`,
        "home.stygianEnded": "Between cycles",
        "home.stygianRecord": "Personal Best",
        "home.stygianBosses": "Rotation Bosses",
        "home.imaginariumTheater": "Imaginarium Theater",
        "home.requiredElements": "Required Elements",
        "home.spiralAbyss": "Spiral Abyss",
        "home.didYouKnow": "Did you know?",
        "home.didYouKnowSubtitle": "Sandrone's Anecdotes",
        "home.emptyToday": "No farming needs identified for today.",
        "home.rotationsToday": "Domains open today",
        "home.prevSlide": "Previous",
        "home.nextSlide": "Next",
        "home.currentEvent": "Current event",
        "home.remainingDays": (d) => `${d}d left`,
        "home.remainingTime": (d, h) => d > 0 ? `${d}d ${h}h left` : (h > 0 ? `${h}h left` : '< 1h left'),
        "home.worldBossAndSpecialty": "World Bosses & Specialties",
        "home.recommendedArtifactDomain": "Recommended Artifact Domain",
        "home.freeDayArtifactDesc": "Maximum resin efficiency for your characters",
        "home.dualValue": "Dual Value",
        "account.settings.dataManagement": "Data Management",
        "account.settings.archivedCount": (c = 0) => `${c} archived character${c > 1 ? 's' : ''}`,
        "account.settings.archivedReserveTooltip": "Characters from your in-game showcase are automatically saved. When rotated out of your showcase, they remain available in your archive to continue viewing their builds and rankings.",
        "account.settings.clearSnapshots": "Clear archive",
        "account.settings.clearSnapshotsConfirm": "Are you sure you want to delete all archived characters for this UID? This action cannot be undone.",
        "account.settings.clearSnapshotsSuccess": "Archived characters have been successfully cleared.",
        "account.settings.manageArchive": "Manage",
        "account.settings.archiveManagerTitle": "Manage archive",
        "account.settings.archiveManagerDesc": "Select characters to permanently remove from your local archive.",
        "account.settings.archiveSearchPlaceholder": "Search a character...",
        "account.settings.archiveSelectAll": "Select all",
        "account.settings.archiveDeselectAll": "Deselect all",
        "account.settings.archiveEmpty": "No archived characters.",
        "account.settings.archiveNoResults": "No characters match your search.",
        "account.settings.archiveRemoveSelected": (c = 0) => c > 0 ? `Remove selected (${c})` : 'Remove selected',
        "account.settings.archiveRemoveOneAria": (name = '') => `Remove ${name} from archive`,
        "account.settings.archiveRemoveOneConfirm": (name = '') => `Are you sure you want to remove ${name} from your archive? This action cannot be undone.`,
        "account.settings.archiveRemoveSelectedConfirm": (c = 0) => c > 1 ? `Are you sure you want to remove these ${c} characters from your archive? This action cannot be undone.` : `Are you sure you want to remove this character from your archive? This action cannot be undone.`,
        "account.settings.archiveRemovedStatus": (c = 0) => c > 1 ? `${c} characters removed from archive.` : `1 character removed from archive.`,
        "account.settings.archiveClearAll": "Clear all",
        "account.settings.archiveClose": "Close",
        "account.settings.archiveSavedOn": (date = '') => `Archived on ${date}`,
        "account.settings.logout": "Log out",
        "account.settings.updateDiscordAvatar": "Update Discord profile picture",
        "account.auth.missingEnv": "⚠️ [Auth] Missing Supabase environment variables for the client (PUBLIC_SUPABASE_URL / PUBLIC_SUPABASE_ANON_KEY).",
        "account.auth.notConfigured": "Supabase is not configured correctly on the client.",
        "account.auth.loginError": "Login error :",
        "account.auth.sessionError": "Error while checking session:",
        "account.auth.profileNotFound": "Profile not found or error:",
        "account.auth.fetchSettingsError": "Error fetching Enka info for settings",
        "account.auth.fetchProfileError": "Could not fetch profile",
        "account.auth.verifyError": "Error during verification:",

        "page.team.title": "The Team",
        "page.team.lead": "The AMAZING people behind this project!",
        "page.team.clem.role": "Founder & Developer",
        "page.team.clem.bio": "Creator of the project. Front-end development, UX/UI, architecture, scoring system, and general maintenance.",
        "page.team.blu.role": "UI Artist",
        "page.team.blu.bio": "General advisor and first tester. Strategic support, UX/UI feedback and creator of many icons for the interface.",
        "page.team.arya.role": "Early Beta Tester",
        "page.team.arya.bio": "Longtime beta tester. Bug hunting, early feature testing, and regular feedback and suggestions for the tool.",
        "page.team.copyUid": "Copy UID",
        "page.team.thanks.title": "Special Thanks",
        "page.team.thanks.lead": "This project wouldn't exist without:",
        "page.team.thanks.l1": "<a href=\"https://enka.network\" target=\"_blank\" rel=\"noopener\">Enka.Network</a> — Player data API",
        "page.team.thanks.l2": "The Discord community who tests, reports bugs, and suggests improvements",
        "page.team.thanks.l3": "Fribbels, for the character sheet design inspiration",

        "page.privacy.title": "Privacy Policy",
        "page.privacy.lead": "Transparency about the data guoba.gg processes for its operation.",
        "page.privacy.consent": "By using this website, you explicitly consent to the collection and use of information as described in this policy.",
        "page.privacy.q1.title": "Game Account Access & Security",
        "page.privacy.q1.p1": "Basic use of guoba.gg requires <strong>no mandatory registration</strong>, no email, and no password.",
        "page.privacy.q1.p2": "We absolutely do not have access to your HoYoverse account. Your UID is public information natively exposed by the game.",
        "page.privacy.q1a.title": "Online Data (Leaderboards and Profile)",
        "page.privacy.q1a.p1": "To provide <strong>leaderboards</strong> and a personalized profile, certain data is saved on our servers:",
        "page.privacy.q1a.l1": "Your <strong>Genshin Impact builds</strong> (characters, artifacts, weapons, stats) associated with your UID. This data is already public on your in-game showcase.",
        "page.privacy.q1a.l2": "In case of a <strong>Discord login (OAuth)</strong> (optional), we only store your public Discord identifier (ID), username, avatar, and email address to manage your profile.",
        "page.privacy.q1a.p2": "This data is used exclusively for the operation of the leaderboards and the site. It is never sold to or analyzed by third parties.",
        "page.privacy.q1b.title": "Hosting, Retention and Your Rights (GDPR)",
        "page.privacy.q1b.l1": "<strong>Hosting:</strong> Online data is securely hosted via <strong>Supabase</strong>, on servers located in <strong>Ireland (European Union)</strong>.",
        "page.privacy.q1b.l2": "<strong>Retention:</strong> Your login data and builds are kept as long as you actively use the service. After prolonged inactivity (over 2 years) or upon request, they will be deleted.",
        "page.privacy.q1b.l3": "<strong>Your rights:</strong> In accordance with the GDPR, you have the <strong>right to access, rectify, and erase</strong> any data concerning you. To exercise these rights, please use the communication method indicated in the Contact section.",
        "page.privacy.q1b.l4": "<strong>Server Logs:</strong> Technical data (such as your IP address) may be temporarily recorded by our hosting providers for security reasons and attack prevention.",
        "page.privacy.q2.title": "Local Data (your browser)",
        "page.privacy.q2.p1": "The application only stores in your <code>localStorage</code>:",
        "page.privacy.q2.l1": "<strong>Recently viewed UIDs</strong> and associated metadata (nickname, avatar, profile stats) to display on the home page.",
        "page.privacy.q2.l2": "Your <strong>interface preferences</strong>: visual theme, language, pinned account.",
        "page.privacy.q2.note": "This data never leaves your device. It is neither transmitted, sold, nor analyzed by us. You can delete it at any time via your browser settings.",
        "page.privacy.q3.title": "Third-Party API — Enka.Network",
        "page.privacy.q3.p1": "When you enter a UID, a request is sent to our proxy (<code>guobagg.clement-torchiat.workers.dev</code>), which relays it to <a href=\"https://enka.network\" target=\"_blank\" rel=\"noopener\">Enka.Network</a>. The returned data is what the game exposes publicly: showcased characters, equipped artifacts and weapons, profile stats.",
        "page.privacy.q3.p2": "Check the <a href=\"https://enka.network/privacy-policy/\" target=\"_blank\" rel=\"noopener\">Enka.Network privacy policy</a> for details on their data handling.",
        "page.privacy.q3.p3": "This privacy policy applies solely to guoba.gg. We are not responsible for the privacy practices of external websites (including Enka.Network or HoYoverse) to which we link.",
        "page.privacy.q4.title": "Disclaimer and Affiliation",
        "page.privacy.q4.p1": "guoba.gg is an independent third-party project created by the community. This site is in no way affiliated with, sponsored by, endorsed by, or associated with <strong>HoYoverse</strong> or <strong>Cognosphere PTE. LTD.</strong>",
        "page.privacy.q4.p2": "<em>Genshin Impact</em>, along with all graphical elements, game models, character names, and visual assets used on this domain, remain the exclusive intellectual property of HoYoverse. Their use falls under non-commercial fair use intended for player information and assistance.",
        "page.privacy.q5.title": "Cookies & Trackers",
        "page.privacy.q5.p1": "guoba.gg uses <strong>no tracking cookies</strong>, no ad networks, no behavioral analysis tools (Google Analytics, etc.).",
        "page.privacy.q5.p2": "Only <strong>strictly necessary session cookies or tokens</strong> are used if you choose to log in via Discord, in order to keep your session active.",
        "page.privacy.q6.title": "Contact",
        "page.privacy.q6.p1": "For any privacy-related questions, join the Discord and reach out to clem.",
        "page.privacy.q7.title": "Protection of Minors",
        "page.privacy.q7.p1": "This service is not intended for children under 15 years of age. We do not knowingly collect personal information from minors.",
        "page.privacy.q8.title": "Changes to the Policy",
        "page.privacy.q8.p1": "We reserve the right to modify this privacy policy at any time. Changes take effect as soon as they are published on this page.",
        "page.privacy.date": "Last updated: October 2026",

        "ob.steps": [
            {
                title: "Prepare your showcase",
                html: `
        <p>Welcome to <strong>guoba.gg</strong>!</p>
        <p class="ob-note-blue">guoba.gg is a build analysis tool for Genshin Impact. It evaluates the quality of your artifacts, rates your characters, and helps you prioritize your farming — all automatically, from your in-game showcase.</p>
        <p>The site fetches your data via <strong>Enka.Network</strong>. Here's how to prepare your account in-game:</p>
        <ul>
            <li>Paimon Menu → <strong>Edit Profile</strong></li>
            <li>Enable <strong>"Show Character Details"</strong></li>
            <li>Place your characters in your <strong>Showcase</strong></li>
            <li>Wait ~5 min after logging out</li>
        </ul>
        <p>Then, enter your <strong>UID</strong> in the search bar on the left — and you're good to go!</p>`,
                image: "assets/onboarding/step1.webp",
                placeholder: false
            },
            {
                title: "Score & Grade: two readings",
                html: `
        <p>Each build is evaluated with <strong>two complementary metrics</strong>:</p>
        <div class="ob-metric">
            <div class="ob-metric-icon">
                ${OB_ICONS.score}
            </div>
            <div class="ob-metric-body">
                <strong>The Score — your actual power</strong>
                <span>Takes into account sub-stats, main stat, and set — weighted by each stat's usefulness for <em>this specific character</em>.</span>
            </div>
        </div>
        <div class="ob-metric">
            <div class="ob-metric-icon">
                ${OB_ICONS.dice}
            </div>
            <div class="ob-metric-body">
                <strong>The Grade (F → ARCHON) — your RNG luck</strong>
                <span>Measures how many of your upgrades landed on good stats, and at what value.</span>
            </div>
        </div>
        <div class="ob-note-blue">
            <span class="ob-note-icon">${OB_ICONS.starTip}</span>
            <span class="ob-note-content">High Grade but average Score? You got lucky, but the pieces aren't optimal. The opposite? Good build, rough RNG. Both together? That's the Holy Grail.</span>
        </div>`,
                image: "assets/onboarding/step2.webp",
                placeholder: false
            },
            {
                title: "Read your build at a glance",
                html: `
        <p>Once your UID is loaded, your characters appear in the <strong>list on the left</strong>. Click on one to display their full build.</p>
        <ul>
            <li>Each artifact shows its <strong>individual grade</strong> and highlights sub-stats by weight</li>
            <li>The side list lets you <strong>compare your characters</strong>.</li>
            <li>The <strong>Export image</strong> button generates a visual summary to share with friends!</li>
        </ul>`,
                image: "assets/onboarding/step3.webp",
                placeholder: false
            },
            {
                title: "Check your Active Buffs",
                html: `
        <p>Before heading to the <strong>tips</strong> section, check the <strong>Active Buffs</strong> card in the bottom right of the character sheet.</p>
        <p>Some characters benefit from situational buffs — constellations, team resonance, conditional passives — which can significantly affect the tips and combat stats shown.</p>
        <div class="ob-note-blue ob-note-warning">
            <span class="ob-note-icon">${OB_ICONS.critRate}</span>
            <span class="ob-note-content">Your score can be affected by a Crit Rate overcap. This penalty will persist even if you disable the buffs related to Crit Rate.</span>
        </div>`,
                image: "assets/onboarding/step4.webp",
                placeholder: false
            },
            {
                title: "The Analysis & Tips section",
                html: `
        <p>Accessible from each character's sheet, this section is broken down into <strong>6 parts</strong>:</p>
        <div class="ob-grid-2x2">
            <div class="ob-grid-card">
                <div class="ob-gc-head">
                    <span class="ob-gc-icon">${OB_ICONS.secOverview}</span>
                    <span class="ob-gc-title">1. Overview</span>
                </div>
                <span class="ob-gc-desc">Build efficiency, RNG luck factor, and maximum potential score.</span>
            </div>
            <div class="ob-grid-card">
                <div class="ob-gc-head">
                    <span class="ob-gc-icon">${OB_ICONS.secAnalysis}</span>
                    <span class="ob-gc-title">2. Strategic Analysis</span>
                </div>
                <span class="ob-gc-desc">Crit rate, energy recharge, useful/wasted rolls, and off-set piece.</span>
            </div>
            <div class="ob-grid-card">
                <div class="ob-gc-head">
                    <span class="ob-gc-icon">${OB_ICONS.secPlan}</span>
                    <span class="ob-gc-title">3. Action Plan</span>
                </div>
                <span class="ob-gc-desc">Roadmap: character swaps, level, weapon, talents, and main stat.</span>
            </div>
            <div class="ob-grid-card">
                <div class="ob-gc-head">
                    <span class="ob-gc-icon">${OB_ICONS.secIdeal}</span>
                    <span class="ob-gc-title">4. Ideal Projection</span>
                </div>
                <span class="ob-gc-desc">Simulate what your artifacts would look like if wasted stats became optimal ones.</span>
            </div>
            <div class="ob-grid-card">
                <div class="ob-gc-head">
                    <span class="ob-gc-icon">${OB_ICONS.dice}</span>
                    <span class="ob-gc-title">5. Roll Details</span>
                </div>
                <span class="ob-gc-desc">The exact quality of each roll per artifact, read directly from the game's source code.</span>
            </div>
            <div class="ob-grid-card">
                <div class="ob-gc-head">
                    <span class="ob-gc-icon">${OB_ICONS.secReroll}</span>
                    <span class="ob-gc-title">6. Reroll Simulator</span>
                </div>
                <span class="ob-gc-desc">Estimate whether converting a piece via Mystic Offering is actually worth the risk.</span>
            </div>
        </div>`,
                image: "assets/onboarding/step5.webp",
                placeholder: false
            },
            {
                title: "Account Review (Roadmap)",
                html: `
        <p>Accessible from the <strong>Account Review</strong> button at the top of the sidebar, this view delivers a <strong>global optimization strategy</strong> for your roster:</p>
        <div class="ob-grid-2x2">
            <div class="ob-grid-card">
                <div class="ob-gc-head">
                    <span class="ob-gc-icon">${OB_ICONS.roadmap}</span>
                    <span class="ob-gc-title">Action Plan & Quick Wins</span>
                </div>
                <span class="ob-gc-desc">Guaranteed immediate upgrades: level 90 milestones, weapons, key talents, and mainstat fixes.</span>
            </div>
            <div class="ob-grid-card">
                <div class="ob-gc-head">
                    <span class="ob-gc-icon">${OB_ICONS.artifact}</span>
                    <span class="ob-gc-title">Artifact Swaps</span>
                </div>
                <span class="ob-gc-desc">Smart gear transfers across your characters to maximize overall account performance.</span>
            </div>
            <div class="ob-grid-card">
                <div class="ob-gc-head">
                    <span class="ob-gc-icon">${OB_ICONS.sword}</span>
                    <span class="ob-gc-title">Recommended Teams</span>
                </div>
                <span class="ob-gc-desc">Optimal team suggestions built around your top DPS and available roster.</span>
            </div>
            <div class="ob-grid-card">
                <div class="ob-gc-head">
                    <span class="ob-gc-icon">${OB_ICONS.score}</span>
                    <span class="ob-gc-title">Farming Priorities</span>
                </div>
                <span class="ob-gc-desc">Weakest pieces audit, daily domain planner, and Mystic Offering recommendations.</span>
            </div>
        </div>
        <div class="ob-note-blue">
            <span class="ob-note-icon">${OB_ICONS.starTip}</span>
            <span class="ob-note-content">Tip: The review analyzes both your active showcase and local archive characters for cross-team synergy.</span>
        </div>`,
                image: "assets/onboarding/step6.webp",
                placeholder: false
            },
            {
                title: "Community Leaderboards",
                html: `
        <p>Compare your builds against the community with <strong>Leaderboards</strong> (available from the navigation sidebar or directly on each character card):</p>
        <div class="ob-metric">
            <div class="ob-metric-icon">
                ${OB_ICONS.leaderboards}
            </div>
            <div class="ob-metric-body">
                <strong>Ranked by team archetype</strong>
                <span>Characters are categorized by their signature team comp and weapon, with tailored Energy Recharge brackets.</span>
            </div>
        </div>
        <div class="ob-metric">
            <div class="ob-metric-icon">
                ${OB_ICONS.worldCompass}
            </div>
            <div class="ob-metric-body">
                <strong>Inspect top builds</strong>
                <span>Browse gear choices, set bonuses, and substat distributions from top-ranking builds worldwide for inspiration.</span>
            </div>
        </div>
        <div class="ob-note-blue">
            <span class="ob-note-icon">${OB_ICONS.privacyShield}</span>
            <span class="ob-note-content">Privacy First: Prefer to keep your builds private? You can opt out of public leaderboards at any time in your account settings.</span>
        </div>`,
                image: "assets/onboarding/step7.webp",
                placeholder: false
            }
        ],

        // ── Account Review ───────────────────────────────
        "roadmap.button.title": "Account Review",
        "roadmap.button.subtitle": "Global Optimization",
        "roadmap.button.badge": (n) => `${n} actions`,
        "roadmap.page.title": "Account Review",
        "roadmap.tabs.overview": "Overview",
        "roadmap.tabs.actionPlan": "Action Plan",
        "roadmap.tabs.artifacts": "Artifacts",
        "roadmap.teams.title": "Recommended Teams",
        "roadmap.teams.desc": "Based on the top DPS in your showcase, discover the optimal teams you can play.",
        "roadmap.teams.onlyOwned": "Owned characters only",
        "roadmap.teams.noDuplicates": "Avoid duplicates",
        "roadmap.teams.emptyOwnedTitle": "No complete team found with only owned characters",
        "roadmap.teams.emptyOwnedDesc": "To build teams using only characters you own, Guoba needs your support characters. Tip: swap characters in your in-game showcase to add them to your Guoba archive!",
        "roadmap.teams.altPenaltyTooltip": (raw, pen, count) => `Simulated efficiency in this module: ${raw}% − ${pen}% (${count} alternative ${count > 1 ? 'teammates' : 'teammate'} outside default team)`,
        "roadmap.page.subtitle": (count) => `Comprehensive analysis and optimization review for all ${count} showcase characters.`,
        "roadmap.nav.back": "Back to Showcase",
        "roadmap.focus.label": "Showcase Priority:",
        "roadmap.focus.all": "All",
        "roadmap.targetGrade.label": "Target:",
        "roadmap.focus.targetBadge": (char) => `Target: ${char}`,
        "roadmap.focus.domainPriority": "Priority Domain",
        "roadmap.focus.strongboxPriority": "Priority Strongbox",
        "roadmap.scope.priorities": "Priorities",
        "roadmap.scope.showcase": "Showcase",
        "roadmap.scope.allChars": "All characters",
        "roadmap.scope.all": "All",
        "roadmap.scope.reserve": "Reserve",
        "roadmap.toggleAllChars.label": "All game characters",
        "roadmap.toggleAllChars.active": "Showcase only",
        "roadmap.outsideShowcase": "Outside showcase",
        "roadmap.noCharacters": "No characters loaded. Enter your UID to view the Account Review.",
        "roadmap.focus.reserveTitle": "In Reserve",

        "roadmap.rankings.title": "Rankings Summary",
        "roadmap.rankings.subtitle": "Summary of your characters' current best rankings.",
        "roadmap.rankings.showAll": (c) => `Show all (${c} characters)`,
        "roadmap.rankings.showLess": "Show less",
        "roadmap.rankings.cardTooltip": (n) => `View ${n}'s character sheet`,


        // Module 1 : Maturity Barometer
        "roadmap.maturity.title": "Global Maturity Barometer",
        "roadmap.maturity.desc": "High-level summary of your showcase characters' build completeness and progression.",
        "roadmap.maturity.weapons": "Weapons Lvl.",
        "roadmap.maturity.characters": "Characters Lvl.",
        "roadmap.maturity.talents": "Talents",
        "roadmap.maturity.mainstats": "Main Stats",
        "roadmap.maturity.sets": "Artifact Sets",
        "roadmap.maturity.avgScore": "Showcase Average Score",
        "roadmap.maturity.globalIndex": "Global Maturity",
        "roadmap.maturity.rngIndex": "Roll Quality",
        "roadmap.maturity.rngPercentile": (p) => {
            const mod100 = p % 100;
            const suffix = (mod100 >= 11 && mod100 <= 13) ? 'th' : (p % 10 === 1 ? 'st' : (p % 10 === 2 ? 'nd' : (p % 10 === 3 ? 'rd' : 'th')));
            return `${p}${suffix}`;
        },
        "roadmap.maturity.rngTooltip": (rng) => `This metric evaluates the intrinsic average quality of all ${rng.totalRolls} rolls observed across your ${rng.artifactCount} leveled 5★ +20 artifacts (${rng.avgRollQualityPct}%, a ${rng.qualityDeltaPct >= 0 ? '+' : ''}${rng.qualityDeltaPct}% deviation from the exact theoretical 85.0% mean of the four equiprobable roll tiers at 70%, 80%, 90%, and 100%). Unlike hit rates on useful versus dead substats, raw roll magnitude remains largely free of survivorship bias on equipped pieces, placing your roll magnitude around the ${rng.qualityPercentile}th percentile of an unbiased random distribution; for reference, ${rng.fourLinerPct}% of your analyzed artifacts are natural 4-liners.`,

        // Module 2 : 5-Barometer Detailed Breakdown
        "roadmap.breakdown.title": "5-Barometer Optimization Plan",
        "roadmap.breakdown.desc": "Detailed breakdown of concrete upgrades needed across your characters to reach 100% on each indicator.",
        "roadmap.breakdown.weapons": "Weapons to Level 90",
        "roadmap.breakdown.weapons.ok": "All equipped weapons are at max level.",
        "roadmap.breakdown.levels": "Character Levels",
        "roadmap.breakdown.levels.ok": "All characters are at the recommended level.",
        "roadmap.breakdown.talents": "Priority Talents to Upgrade",
        "roadmap.breakdown.talents.ok": "All priority talents are at the recommended level.",
        "roadmap.breakdown.mainstats": "Main Stats to Correct",
        "roadmap.breakdown.mainstats.ok": "All artifact main stats are optimal.",
        "roadmap.breakdown.sets": "Artifact Sets to Complete",
        "roadmap.breakdown.sets.ok": "All characters are equipped with recommended sets.",
        "roadmap.breakdown.optimal": "Optimal",
        "roadmap.breakdown.toDo": (n) => `${n} to do`,
        "roadmap.breakdown.moreItems": (n) => `+ ${n} more`,
        "roadmap.breakdown.noSetBonus": "No bonus",
        "roadmap.breakdown.setBonus2p": (n) => `${n} 2pc bonus`,
        "roadmap.breakdown.reason.base": "Base stats & ascension",
        "roadmap.breakdown.reason.hp": "Major HP% scaling",
        "roadmap.breakdown.reason.def": "Major DEF% scaling",
        "roadmap.breakdown.reason.em": "Major EM & Reactions scaling",
        "roadmap.breakdown.reason.reactions": "Elemental reactions",
        "roadmap.breakdown.equippedBy": "Equipped on",
        "roadmap.action.weaponLevel": (char, weapon, cur, target) => `Level ${char}'s weapon (${weapon}) from Lv. ${cur} to Lv. ${target}`,
        "roadmap.action.talentLevel": (char, talent, cur, target) => `Upgrade ${talent} of ${char} from Lv. ${cur} to Lv. ${target}`,
        "roadmap.action.charLevel": (char, cur, target = '90', reason = '') => `Ascend ${char} from Lv. ${cur} to Lv. ${target}${reason ? ` (${reason})` : ''}`,
        "roadmap.action.replaceFlowerPlume": (char, slot, score) => `Replace ${char}'s ${slot} (current score: ${score})`,
        "roadmap.action.fixMainStat": (char, slot, curStat, bestStat) => `Fix main stat on ${char}'s ${slot} (${curStat} ➔ ${bestStat})`,
        "roadmap.action.completeSet": (char, neededSet) => `Complete 4pc set for ${char} (${neededSet})`,
        "roadmap.action.noActions": "All priority steps are already completed!",

        // Module: Daily Farming Roadmap
        "roadmap.farming.title": "Daily Farming Roadmap & Weekly Schedule",
        "roadmap.farming.desc": "Smart weekly schedule based on open talent domains and your characters' actual progression needs.",
        "roadmap.farming.today": "Today",
        "roadmap.farming.fullWeek": "Full Week",
        "roadmap.farming.resinBadge": (resin, runs) => `~${resin} resin required (~${runs} runs)`,
        "roadmap.farming.sundayAllDomainsTitle": "Sunday — All domains are open!",
        "roadmap.farming.sundayAllDomainsDesc": "The best day to catch up on any talent book and complete your weekly bosses before the reset.",
        "roadmap.farming.sundayJokerTitle": "Sunday — All domains are open!",
        "roadmap.farming.sundayJokerDesc": "The best day to catch up on any talent book and complete your weekly bosses before the reset.",
        "roadmap.farming.todayPriorities": "Your recommended priorities for today:",
        "roadmap.farming.freeDayTitle": "Talent Free Day",
        "roadmap.farming.freeDayDesc": "No talent domains required today for your selection. Take advantage to gather open-world resources below or farm artifact domains.",
        "roadmap.farming.freeDayDescNoMats": "No talent domains required today for your selection. All characters already reached target level: you can dedicate today's resin to artifact farming or weekly bosses.",
        "roadmap.farming.worldMatsTitle": "Ascension Materials (World Bosses & Specialties)",
        "roadmap.farming.allMaxed": "All talents for your selected characters are already at target levels!",
        "roadmap.farming.allWeaponsMaxed": "All weapons for your selected characters are already at level 90!",
        "roadmap.farming.allTalentsAndWeaponsMaxed": "All talents and weapons for your selected characters are already at target levels!",
        "roadmap.farming.catAll": "All",
        "roadmap.farming.catTalents": "Talents",
        "roadmap.farming.catWeapons": "Weapons",
        "roadmap.farming.weaponElevation": "Weapon Ascension",
        "roadmap.farming.allBooks": "All books",
        "roadmap.farming.allMaterials": "All materials",
        "roadmap.farming.allBooksAvailable": "All books available",
        "roadmap.farming.allMaterialsAvailable": "All materials available",
        "roadmap.farming.totalAccount": "Account Total",
        "roadmap.farming.totalTarget": (char) => `${char} Total`,
        "roadmap.farming.resinCount": (resin) => `~${resin} resin`,
        "roadmap.farming.mora": "Mora",
        "roadmap.farming.moraRequired": "Mora required",
        "roadmap.farming.crownOfInsight": "Crown of Insight",
        "roadmap.farming.freeDayBadge": "Free Day",
        "roadmap.farming.freeDaySubtitle": "All domains are open",
        "roadmap.farming.ascensionMaterialsBadge": "Ascension Materials",
        "roadmap.farming.allDomainsBadge": "All Domains",
        "roadmap.farming.jokerBadge": "All Domains",
        "roadmap.farming.noPriorityDomain": "No priority domains for this day.",
        "roadmap.farming.preFarmingBadge": "Pre-farming",
        "roadmap.farming.preFarmingTooltip": "Some target talents require a higher character ascension tier than currently reached.",
        "roadmap.farming.ascensionRequiredShort": (asc) => `Asc. ${asc} req.`,
        "roadmap.farming.ascShort": (asc) => `Asc. ${asc}`,
        "roadmap.farming.ascensionRequiredTooltip": (asc, lvlLabel) => `Requires Ascension ${asc} (${lvlLabel}) to unlock this level`,
        "roadmap.farming.ascensionNotice": (name, lvl, asc) => `${name} is Lv. ${lvl} (Ascension ${asc})`,
        "roadmap.farming.ascensionTargetInfo": (asc, lvlLabel) => `Ascension ${asc} (${lvlLabel || '80/90'}) required`,
        "roadmap.farming.toUnlockAscendWith": "To unlock, ascend with",

        // Module 3 : Cross-Character Swap Optimizer
        "roadmap.swaps.title": "Cross-Character Swap Optimizer",
        "roadmap.swaps.desc": "Instant 0-resin artifact swaps between your characters. Enable all 3 filters to keep only no-compromise upgrades (no loss, CRIT ratio and ER preserved).",
        "roadmap.swaps.netGain": (gain) => `Showcase Net Gain: +${gain} pts`,
        "roadmap.swaps.noSwaps": "No profitable swaps found: your artifacts are already distributed optimally!",
        "roadmap.swaps.swapPiece": (charA, charB, pieceName) => `Swap ${pieceName} between ${charA} and ${charB}`,
        "roadmap.swaps.givesPiece": (charA, charB, pieceName) => `${charA} passes ${pieceName} to ${charB}`,
        "roadmap.swaps.focusGain": (char) => `Upgrade for ${char}`,
        "roadmap.swaps.showAll": (c) => `Show all (${c} swaps)`,
        "roadmap.swaps.showLess": "Show less",
        "roadmap.swaps.filterNoLoss": "No loss",
        "roadmap.swaps.filterNoLossTooltip": "Hides swaps where either character loses points.",
        "roadmap.swaps.filterRespectCrit": "CR/CD Ratio & Overcap",
        "roadmap.swaps.filterRespectCritTooltip": "Excludes swaps that create or worsen >100% Crit Rate overcap or CR/CD ratio imbalance.",
        "roadmap.swaps.filterRespectER": "Recommended ER",
        "roadmap.swaps.filterRespectERTooltip": "Excludes swaps that drop a character below their recommended ER threshold (including the -10% tolerance).",
        "roadmap.swaps.noFilteredSwaps": "No swaps match the active filters.",
        "roadmap.swaps.hiddenByFilters": (c) => `${c} ${c > 1 ? 'swaps hidden' : 'swap hidden'} by your active filters.`,

        // Module 4 : Domain Planner
        "roadmap.domains.title": "Domain Value Index & Resin Planner",
        "roadmap.domains.desc": "Artifact domains ranked by how many of your characters benefit from their sets.",
        "roadmap.domains.mathTooltip": "For each displayed domain, the resin horizon is analytically derived by evaluating across all five slots of both sets the exact probability that a randomly dropped 5★ artifact leveled to +20 exceeds the current weighted-roll contribution of at least one listed character. The model integrates real drop rates for every acceptable main stat, weighted draws without replacement of all four substats using the game's official spawn weights, the natural 80% 3-liner and 20% 4-liner ratio, and the discrete convolution of all four roll-quality tiers (70% to 100%), before applying the geometric waiting-time law at 1.065 5★ artifacts per 20-resin run to obtain the 50% median horizon in resin and days (at 180 natural resin per day).",
        "roadmap.domains.horizonLabel": "Next upgrade:",
        "roadmap.domains.horizonValue": (resin, days) => `~${Number(resin).toLocaleString('en-US')} resin (~${days}d)`,
        "roadmap.domains.horizonHint": (h) => `50% chance to upgrade at least one piece in this time • ${h.probPerRun}% per 20-resin run • Mean: ~${Number(h.expectedResin).toLocaleString('en-US')} resin`,
        "roadmap.domains.horizonStatus.high": "Fast Progress",
        "roadmap.domains.horizonStatus.moderate": "Steady Progress",
        "roadmap.domains.horizonStatus.diminishing": "Endgame Wall",
        "roadmap.domains.efficiency.veryHigh": "Outstanding Efficiency",
        "roadmap.domains.efficiency.high": "High Efficiency",
        "roadmap.domains.efficiency.medium": "Moderate Efficiency",
        "roadmap.domains.efficiency.low": "Low Efficiency",
        "roadmap.domains.efficiency.resinTrap": "Strongbox Alternative",
        "roadmap.domains.efficiency.none": "None",
        "roadmap.domains.beneficiaries": "Benefiting Characters:",
        "roadmap.domains.bothSetsUseful": "Dual-value domain (both sets are useful!)",
        "roadmap.domains.noPriorityChar": "No priority character",
        "roadmap.domains.empty": (grade = 'A+') => `All your characters using these sets already have optimal artifacts (Grade ${grade} or higher)!`,
        "roadmap.domains.optimalSet": "Optimal Set (Best in Slot)",
        "roadmap.domains.trapWarning": (setNameBadge) => `The 2nd set is not used in your showcase. You can also strongbox ${setNameBadge} to save resin.`,
        "roadmap.domains.needPiece": (count) => `${count} piece${count > 1 ? 's' : ''} to improve`,
        "roadmap.domains.need4p": "4p set not equipped",
        "roadmap.domains.need2p": "2p set not equipped",
        "roadmap.domains.optimized": "Optimized",
        "roadmap.tooltip.build": "Build",
        "roadmap.tooltip.team": "Team",
        "roadmap.tooltip.showAll": "Show all 5 pieces",
        "roadmap.tooltip.showTarget": "Target pieces only",
        "roadmap.tooltip.current": "Current",
        "roadmap.tooltip.notEquipped": "Not equipped",
        "roadmap.tooltip.needUpgrade": "Needs upgrade",
        "roadmap.tooltip.badMainStat": "Wrong main stat",

        // Module 5 : Artifact Strongbox Advisor
        "roadmap.strongbox.title": "Artifact Strongbox Advisor",
        "roadmap.strongbox.desc": "Smartly recycle junk 5★ artifacts to craft key sets without wasting resin in low-value domains.",
        "roadmap.strongbox.recommendedSets": "Priority Sets to Strongbox:",
        "roadmap.strongbox.why": "Why this set?",
        "roadmap.strongbox.targetChars": "For your characters:",
        "roadmap.strongbox.avoidDomainNote": (domainName) => `Saves resin by skipping the "${domainName}" domain.`,
        "roadmap.strongbox.recommendedBadge": "Recommended Strongbox",
        "roadmap.strongbox.dedicatedDomain": "Dedicated Domain",
        "roadmap.strongbox.empty": (grade = 'A+') => `No priority strongbox sets: your equipped characters already have pieces of Grade ${grade} or higher!`,
        "roadmap.strongbox.badge.priority": "Optimal Strongbox",
        "roadmap.strongbox.badge.recommended": "Recommended Strongbox",
        "roadmap.strongbox.badge.alternative": "Optional (Efficient Domain)",
        "roadmap.strongbox.reasonDeadDomain": (otherSetBadge, domainName, setBadge) => `The 2nd set (${otherSetBadge}) is not used in your showcase, so crafting ${setBadge} through the strongbox is the most resin-efficient option.`,
        "roadmap.strongbox.reasonFarmableDomain": (domainName, setBadge, otherSetBadge) => `The "${domainName}" domain is also very efficient to farm directly since ${setBadge} and ${otherSetBadge} are both useful for your showcase.`,
        "roadmap.strongbox.reasonBoss": (setBadge) => `World boss exclusive set: crafting ${setBadge} through the strongbox is the most direct way to get targeted pieces.`,
        "roadmap.strongbox.weakSlots": (slotsStr) => `Pieces to improve: ${slotsStr}`,

        // Module 6 : Worst Pieces Audit
        "roadmap.best.title": "Best Artifacts",
        "roadmap.best.desc": "Your Top 6 equipped artifacts, filtered by Crit Value or by score on a given character.",
        "roadmap.best.modeCV": "Crit Value",
        "roadmap.best.modeScore": "Global Score",
        "roadmap.best.empty": "No equipped artifacts found.",
        "roadmap.worst.title": "Worst Artifacts",
        "roadmap.worst.desc": "The lowest scoring artifact pieces in your showcase that are bottlenecking your characters.",
        "roadmap.worst.rank": "Rank",
        "roadmap.worst.owner": "Character",
        "roadmap.worst.piece": "Piece & Stat",
        "roadmap.worst.score": "Current Score",
        "roadmap.worst.cost": "Upgrade Cost Estimate",
        "roadmap.worst.tip": "Key Tip",
        "roadmap.worst.offPieceBadge": "Off-set",
        "roadmap.worst.empty": "No deficient artifacts detected on your characters!",
        "roadmap.worst.tip.substats": "Weak substats to upgrade",
        "roadmap.worst.tip.flowerPlume": "Flower/Plume very easy to upgrade (0% main stat RNG)",
        "roadmap.worst.tip.badMainStat": "Suboptimal main stat (major performance loss)",
        "roadmap.worst.tip.weakOffPiece": "Weak off-set piece, easily replaced from your inventory",
        "roadmap.worst.resinEstimate": (resin, days) => `~${resin} resin (${days}d)`,

        // Module 7 : Sanctifying Elixir Advisor (Natlan Transmuter)
        "roadmap.elixir.title": "Sanctifying Elixir ROI Advisor",
        "roadmap.elixir.desc": "Discover the most cost-effective artifact crafts (elixir cost vs expected gain and natural domain drop rarity).",
        "roadmap.elixir.mathTooltip": "For each character and slot, this module analytically models the full outcome distribution of an Artifact Transmuter craft by selecting the ideal main stat and the two highest-value substats for the build, then enumerating the weighted draws without replacement of the two remaining random substats using the game's official spawn weights. The resulting distribution exactly aggregates the natural 80% 3-liner (4 upgrades) and 20% 4-liner (5 upgrades) split under the 2-guaranteed-upgrade rule across the chosen substats and the discrete convolution of all four roll-quality tiers (70% to 100%), before benchmarking against your currently equipped piece to determine expected score gain and upgrade probability. Saved resin and the composite efficiency score finally fold in real domain drop rates for the target main stat together with the exact joint occurrence probability of both chosen substats, normalized by the Sanctifying Elixir cost (1 to 4).",
        "roadmap.elixir.budget.all": "All",
        "roadmap.elixir.budget.1": "1 Elixir (Flower / Feather)",
        "roadmap.elixir.budget.2": "2 Elixirs (Sands)",
        "roadmap.elixir.budget.3": "3 Elixirs (Circlet)",
        "roadmap.elixir.budget.4": "4 Elixirs (Goblet)",
        "roadmap.elixir.sort.roi": "Efficiency",
        "roadmap.elixir.sort.roiHint": "Sort by best return on investment per Elixir (gain, odds, and drop rarity)",
        "roadmap.elixir.sort.gain": "Exp. Gain",
        "roadmap.elixir.sort.gainHint": "Sort by highest expected score gain (/100)",
        "roadmap.elixir.sort.safety": "Safety",
        "roadmap.elixir.sort.safetyHint": "Sort by highest upgrade chance",
        "roadmap.elixir.costBadge": (cost) => `${cost}`,
        "roadmap.elixir.costLabel": (cost) => `Cost: ${cost} elixir${cost > 1 ? 's' : ''}`,
        "roadmap.elixir.guaranteed": "Guaranteed:",
        "roadmap.elixir.substats": "2 Chosen Substats:",
        "roadmap.elixir.currentPiece": "Current piece:",
        "roadmap.elixir.expectedGain": (pts) => `Expected gain: +${pts}`,
        "roadmap.elixir.upgradeChance": (pct) => `${pct}% upgrade chance`,
        "roadmap.elixir.savedResin": (resin) => `~${Number(resin).toLocaleString('en-US')} resin saved`,
        "roadmap.elixir.unlocks5p": (slotName, grade) => `5p → Frees Off-Set (${slotName} • ${grade})`,
        "roadmap.elixir.verdict.exceptional": "Outstanding ROI",
        "roadmap.elixir.verdict.high": "Highly Efficient",
        "roadmap.elixir.verdict.safe": "Guaranteed Upgrade",
        "roadmap.elixir.verdict.moderate": "Moderate ROI",
        "roadmap.elixir.focusPriority": "Priority Target",
        "roadmap.elixir.empty": "No artifact craft recommended for this filter: your equipped pieces are already exceptionally strong!",

        // Module: Close to Next Grade
        "roadmap.nextGrade.title": "Close to Next Grade",
        "roadmap.nextGrade.desc": "Characters closest to reaching the next overall grade, with the exact probability of crossing the threshold on your next Reroll or Elixir craft.",
        "roadmap.nextGrade.mathTooltip": "For each of the six characters closest to the weighted-roll threshold required for the next overall grade, this comparator analytically evaluates on a unified probabilistic scale the immediate outcome of a Dust of Enlightenment reshape versus a Sanctifying Elixir craft. For reshaping, every valid 5★ +20 artifact is partitioned into invariant initial weighted rolls and redistributable upgrade rolls, then discretely convolved under the selected guarantee tier (2+, 3+, or 4+ combined rolls) to extract the exact probability that the net roll gain bridges the remaining gap. For the Artifact Transmuter, every slot is modeled via weighted draws without replacement of the two remaining random substats, exact aggregation of the natural 80% 3-liner / 20% 4-liner split, and convolution across all four roll-quality tiers (70% to 100%) with two guaranteed upgrades, surfacing for each lever the piece that maximizes immediate grade-crossing odds.",
        "roadmap.nextGrade.rollsNeeded": (rolls) => `+${rolls} roll${rolls > 1 ? 's' : ''} needed`,
        "roadmap.nextGrade.leversTitle": "Action levers:",
        "roadmap.nextGrade.leverReroll": (slot) => `Reroll ${slot}`,
        "roadmap.nextGrade.leverElixir": (slot) => `Elixir ${slot}`,
        "roadmap.nextGrade.crossProb": (pct, grade) => `${pct}% ➔ ${grade}`,
        "roadmap.nextGrade.lever.overcap": "Reduce Crit Rate overcap",
        "roadmap.nextGrade.lever.badMain": (slot) => `Wrong main stat (${slot})`,
        "roadmap.nextGrade.lever.offPiece": (slot, grade) => `Easy off-piece swap (${slot} • ${grade})`,
        "roadmap.nextGrade.lever.easySlot": (slot, grade) => `Quick win: ${slot} (${grade})`,
        "roadmap.nextGrade.lever.piece": (slot, grade) => `Weakest piece: ${slot} (${grade})`,
        "roadmap.nextGrade.empty": "No eligible characters: incomplete builds or already at ARCHON grade.",

        // Module: Global Reroll Advisor
        "roadmap.reroll.title": "Global Reroll Advisor",
        "roadmap.reroll.desc": "Identify your best 5★ +20 artifacts to reshape first based on real upgrade probability and Dust cost.",
        "roadmap.reroll.mathTooltip": "This advisor exhaustively applies the exact discrete probability convolution engine across every 5★ +20 artifact with a valid main stat across your entire roster, reconstructing for each piece the complete distribution of all possible upgrade allocations (4 for a 3-liner, 5 for a 4-liner) under the selected guarantee constraint (2+, 3+, or 4+ combined rolls on the two highest-weighted substats) across all four roll-quality tiers (70% to 100%). Once unfavorable candidates are filtered out (below 25% upgrade odds, non-positive expected delta, or regression risk of 75% or higher), the efficiency ranking scales the expected score gain by its probability of improvement divided by the Dust of Enlightenment cost (1 or 2 depending on the slot).",
        "roadmap.reroll.lockSubstats": "2 Substats to Lock:",
        "roadmap.reroll.freeSubstat": "Any",
        "roadmap.reroll.freeSubstatTooltip": "In-game, 2 substats must be locked. The 2nd substat adds no score for this build: pick whichever you prefer.",
        "roadmap.reroll.budget.all": "All",
        "roadmap.reroll.budget.1": "1 Dust (Flower / Plume)",
        "roadmap.reroll.budget.2": "2 Dust (Sands / Goblet / Circlet)",
        "roadmap.reroll.sort.roi": "Efficiency",
        "roadmap.reroll.sort.roiHint": "Sort by best expected value per Dust",
        "roadmap.reroll.sort.gain": "Exp. Gain",
        "roadmap.reroll.sort.gainHint": "Sort by highest expected score gain (/100)",
        "roadmap.reroll.sort.safety": "Safety",
        "roadmap.reroll.sort.safetyHint": "Sort by highest upgrade probability",
        "roadmap.reroll.costLabel": (cost) => `${cost} dust`,
        "roadmap.reroll.empty": "No priority artifact to reshape for this filter.",
        "lb.search.placeholder": "Search by character name...",
        "lb.count": (n) => `${n} leaderboard${n > 1 ? 's' : ''}`,
        "lb.entriesCount": (n) => `${n} entries`,
        "lb.rank": "Rank",
        "lb.team": "Team",
        "lb.entries": "Entries",
        "lb.lastUpdate": "Last Update",
        "lb.title": "Leaderboards",
        "lb.lead": "Browse leaderboards based on score and grade.",
        "lb.back": "Back to leaderboards",
        "lb.graphUpdateIn": "Graph update in: ",
        "lb.entriesUpdateIn": "Entries update in: ",
        "lb.associatedTeam": "Associated Team",
        "lb.associatedTeamTooltip": "Team associated with this leaderboard archetype.",
        "lb.erRecommended": "Recommended ER :",
        "lb.erTooltip": "Recommended Energy Recharge to play optimally in this team.",
        "lb.otherErs": "Other ERs :",
        "lb.owner": "Owner",
        "lb.set": "Set",
        "lb.critRatio": "CRIT Ratio",
        "lb.recharge": "Energy Recharge",
        "lb.score": "Score",
        "lb.noEntries": "No entries found for this leaderboard yet.",
        "lb.level": "Lvl.-",
        "lb.pieces": (n) => `${n} pieces`,
        "lb.piecesShort": "P",
        "lb.unknownWeapon": "Unknown Weapon",
        "lb.unspecifiedWeapon": "Unspecified Weapon",
        "lb.levelFormat": (n) => `Lvl.${n}`,
        "lb.levelFormatMax": (n) => `Lvl.${n}`,
        "lb.statHp": "Max HP",
        "lb.statAtk": "ATK",
        "lb.statDef": "DEF",
        "lb.statEm": "Elemental Mastery",
        "lb.statCr": "CRIT Rate",
        "lb.statCd": "CRIT DMG",
        "lb.statEr": "Energy Recharge",
        "lb.dmgBonus": (e) => `${e} DMG Bonus`,
        "lb.noSetEquipped": "No set equipped",
        "lb.firstPage": "First page",
        "lb.prevPage": "Previous page",
        "lb.nextPage": "Next page",
        "lb.lastPage": "Last page",
    }
};
export function t(key, ...args) {
    const dict = T[LANG] || T['fr'];
    const fallback = T['fr'];

    let val = dict[key];
    if (val === undefined) val = fallback[key];
    if (val === undefined) return key;

    if (typeof val === 'function') {
        return val.apply(null, args);
    }
    return val;
}

export function guobaSetLang(lang) {
    if (!SUPPORTED.includes(lang)) return;
    if (typeof localStorage !== 'undefined') localStorage.setItem('guoba_lang', lang);
    if (typeof location !== 'undefined') location.reload();
}

if (typeof window !== 'undefined') {
    window.t = t;
    window.guobaSetLang = guobaSetLang;
    window.T = T;

    const initI18n = function () {
        if (typeof document === 'undefined') return;
        document.documentElement.lang = window.GUOBA_LANG || LANG;
        document.querySelectorAll('[data-i18n]').forEach(function (el) {
            el.textContent = t(el.getAttribute('data-i18n'));
        });
        document.querySelectorAll('[data-i18n-html]').forEach(function (el) {
            el.innerHTML = t(el.getAttribute('data-i18n-html'));
        });
        document.querySelectorAll('[data-i18n-placeholder]').forEach(function (el) {
            el.placeholder = t(el.getAttribute('data-i18n-placeholder'));
        });
        document.querySelectorAll('[data-i18n-title]').forEach(function (el) {
            const val = el.getAttribute('data-i18n-title-val');
            el.title = val !== null ? t(el.getAttribute('data-i18n-title'), val) : t(el.getAttribute('data-i18n-title'));
        });
        document.querySelectorAll('[data-i18n-aria-label]').forEach(function (el) {
            el.setAttribute('aria-label', t(el.getAttribute('data-i18n-aria-label')));
        });
        if (!window.currentPlayerNickname) {
            const titleTag = document.querySelector('title[data-i18n-title-tag]');
            if (titleTag && titleTag.getAttribute('data-i18n-title-tag')) {
                const key = titleTag.getAttribute('data-i18n-title-tag');
                document.title = key === 'page.title.default' ? t(key) : `${t(key)} — guoba.gg`;
            } else {
                document.title = t('page.title.default');
            }
        }

        function updateMeta(selector, value) {
            const el = document.querySelector(selector);
            if (el) el.setAttribute('content', value);
        }
        updateMeta('meta[name="description"]', t('meta.description'));
        updateMeta('meta[name="keywords"]', t('meta.keywords'));
        updateMeta('meta[property="og:locale"]', t('meta.locale'));
        document.querySelectorAll('.sidebar-text, .mobile-topbar-version').forEach((versionEl) => {
            versionEl.textContent = t('ui.version', APP_VERSION, GAME_VERSION);
        });
    };

    if (typeof document !== 'undefined') {
        document.addEventListener('astro:page-load', initI18n);
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', initI18n);
        } else {
            initI18n();
        }
    }
}
