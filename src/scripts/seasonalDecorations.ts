export interface SeasonalDecorationConfig {
    decorationsId: string;
    logoSelector: string;
    logoTemplateId?: string;
    mountLogo?: (logoContainer: HTMLElement) => void;
    contentSelector?: string;
    contentTemplateId?: string;
    contentDisplay?: string;
    homeTextId: string;
    homeTextI18nKey: string;
    homeTextFallback: string;
}

/**
 * Initialise la gestion du cycle de vie Astro (View Transitions + sidebar persistée)
 * pour un composant de décoration saisonnière affiché uniquement sur l'accueil sans profil actif.
 */
export function initSeasonalDecorations(config: SeasonalDecorationConfig): void {
    let observer: MutationObserver | null = null;
    const mobileQuery = typeof window !== "undefined" && typeof window.matchMedia === "function"
        ? window.matchMedia("(max-width: 1024px)")
        : null;

    function isMobileViewport(): boolean {
        return Boolean(mobileQuery?.matches);
    }

    function disconnectObserver(): void {
        if (observer) {
            observer.disconnect();
            observer = null;
        }
    }

    function hidePersistedDecorations(): void {
        const logoIcon = document.querySelector(config.logoSelector) as HTMLElement | null;
        if (logoIcon) logoIcon.style.display = "none";
    }

    function updateVisibility(): void {
        const profile = document.getElementById("player-profile");
        const decorations = document.getElementById(config.decorationsId);
        const logoIcon = document.querySelector(config.logoSelector) as HTMLElement | null;
        const contentDeco = config.contentSelector ? (document.querySelector(config.contentSelector) as HTMLElement | null) : null;
        const homeTitle = document.getElementById("home-title");
        const isMobile = isMobileViewport();

        if (!profile) {
            if (decorations) decorations.style.display = "none";
            if (contentDeco) contentDeco.style.display = "none";
            if (logoIcon) logoIcon.style.display = "none";
            return;
        }

        if (homeTitle && !isMobile && !document.getElementById(config.homeTextId)) {
            const span = document.createElement("span");
            span.id = config.homeTextId;
            const translate = (window as unknown as { t?: (key: string) => string }).t;
            span.textContent = translate ? translate(config.homeTextI18nKey) : config.homeTextFallback;
            span.style.fontSize = "14px";
            span.style.color = "var(--text-grey)";
            span.style.fontWeight = "normal";
            span.style.fontFamily = "ShinShin, sans-serif";
            homeTitle.appendChild(span);
        }

        const textNode = document.getElementById(config.homeTextId);
        const isProfileActive = profile.innerHTML.trim().length > 0;
        const shouldHide = isProfileActive || isMobile;

        if (decorations) decorations.style.display = shouldHide ? "none" : "block";
        if (contentDeco) contentDeco.style.display = shouldHide ? "none" : (config.contentDisplay || "block");
        if (logoIcon) logoIcon.style.display = shouldHide ? "none" : "block";
        if (textNode) textNode.style.display = shouldHide ? "none" : "inline-block";
    }

    if (mobileQuery) {
        mobileQuery.addEventListener("change", updateVisibility);
    }

    // Masquer la décoration de la sidebar avant le swap CSS lorsqu'on quitte l'accueil
    document.addEventListener("astro:before-swap", (event: Event) => {
        const newDocument = (event as CustomEvent & { newDocument?: Document }).newDocument;
        if (!newDocument?.getElementById("player-profile")) {
            hidePersistedDecorations();
            disconnectObserver();
        }
    });

    document.addEventListener("astro:page-load", () => {
        disconnectObserver();

        const profile = document.getElementById("player-profile");
        if (!profile) {
            hidePersistedDecorations();
            return;
        }

        const logoContainer = document.querySelector(".sidebar-title-container") as HTMLElement | null;
        if (logoContainer && !document.querySelector(config.logoSelector)) {
            if (config.mountLogo) {
                config.mountLogo(logoContainer);
            } else if (config.logoTemplateId) {
                logoContainer.style.position = "relative";
                const logoTemplate = document.getElementById(config.logoTemplateId) as HTMLTemplateElement | null;
                if (logoTemplate) {
                    logoContainer.appendChild(logoTemplate.content.cloneNode(true));
                }
            }
        }

        if (config.contentSelector && config.contentTemplateId) {
            const mainContent = document.querySelector(".main-content") as HTMLElement | null;
            if (mainContent && !document.querySelector(config.contentSelector)) {
                mainContent.style.position = "relative";
                const contentTemplate = document.getElementById(config.contentTemplateId) as HTMLTemplateElement | null;
                if (contentTemplate) {
                    mainContent.appendChild(contentTemplate.content.cloneNode(true));
                }
            }
        }

        updateVisibility();

        if (document.body) {
            observer = new MutationObserver(updateVisibility);
            observer.observe(document.body, { childList: true, subtree: true });
        }
    });
}
