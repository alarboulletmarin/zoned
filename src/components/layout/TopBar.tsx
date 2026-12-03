import { DEFAULT_LANGUAGE, LANGUAGE_CODES, LANGUAGES, formatCoverage, languageCoverage } from "@/i18n/languages";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Search,
  BookOpen,
  Moon,
  Sun,
  ThemeAuto,
  UserRound,
  Heart,
  Settings,
  Send,
  Sparkles,
  Info,
  Plus,
  ChevronDown,
} from "@/components/icons";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useCommandPalette } from "@/components/search";
import { changeLanguage, supportedLanguages } from "@/i18n";
import { isSupported } from "@/i18n/languages";
import { MobileMenu } from "./MobileMenu";
import { Wordmark } from "./Wordmark";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { useSettings } from "@/hooks/useSettings";
import { useTheme } from "@/hooks/useTheme";
import { isMac } from "@/lib/platform";
import { isServerSnapshot } from "@/prerender/snapshot";
import { useLanguage } from "@/lib/i18n-utils";
import { localeTo } from "@/lib/seo/locale-to";

// ────────────────────────────────────────────────────────────────────────────
// Les quatre portes vivent dans `navigation.ts`, en donnée pure et testable.
// On les réexporte ici parce que c'est l'import historique.
// ────────────────────────────────────────────────────────────────────────────

import type { NavChild, NavSection } from "./navigation";
import { HOME_LINK_STATE, PRIMARY_NAV, desktopNavigation, isNavActive } from "./navigation";

export type { NavChild, NavSection };
export { PRIMARY_NAV, isNavActive };

// ────────────────────────────────────────────────────────────────────────────
// TopBar
// ────────────────────────────────────────────────────────────────────────────

export function TopBar() {
  const { t } = useTranslation("common");
  const lang = useLanguage();
  const { openPalette } = useCommandPalette();
  const currentLang = lang;
  const { settings } = useSettings();
  const desktop = desktopNavigation(settings.disabledModules);
  // Below lg (1024px) the five doors plus the tool cluster no longer fit, so
  // the doors move to the full-screen MobileMenu, opened by the one glyph the
  // bar gains at its start.
  const isCompact = useMediaQuery("(max-width: 1023px)");
  // A prerendered page does not know the width it will land on, and
  // `useMediaQuery` answers false there, so the static HTML used to carry the
  // desktop bar alone: on a phone the doors ran 943px wide until hydration,
  // the fixed loading shell stretched with the page and re-centred when the
  // bar shrank (CLS 0.09, Lighthouse CI red from 1 November). Until the first
  // effect, both versions are rendered and topbar.css shows the one that fits.
  const [snapshot, setSnapshot] = useState(isServerSnapshot);
  useEffect(() => setSnapshot(false), []);
  const showDesktop = snapshot || !isCompact;
  const [mac, setMac] = useState(() => (isServerSnapshot() ? false : isMac));
  useEffect(() => {
    if (isMac) setMac(true);
  }, []);
  // Three states, like /settings: the icon shows the preference, not the
  // painted theme, so `system` stays visible and reachable from here.
  const { preference: themePreference, cycle: onThemeCycle } = useTheme();
  const themeLabel = t("theme.button", { mode: t(`theme.${themePreference}`) });
  const { pathname } = useLocation();

  const nextLang = LANGUAGE_CODES[(LANGUAGE_CODES.indexOf(currentLang) + 1) % LANGUAGE_CODES.length];
  const langLabel = nextLang.toUpperCase();
  const langTitle = ({ fr: "Passer en français", en: "Switch to English" } as Partial<Record<string, string>>)[nextLang] ?? `Switch to ${LANGUAGES[nextLang].label}`;

  return (
    <header className="zn-topbar">
      {/* Below 1024px, the menu glyph and the full-screen panel it opens. It
          renders NOTHING above that width, so the bar opens on the wordmark on
          a desktop exactly as it always has.

          It is mounted here rather than beside the header (where it lived
          until 13 September 2026) because the trigger is now a flex item of
          this bar: it has to be a child. Its <dialog> is not a problem here,
          showModal() lifts it into the top layer, which no ancestor stacking
          context, z-index or overflow can reach. */}
      <MobileMenu snapshot={snapshot} />

      {/* Le logo demande la landing, pas l'ouverture de l'app : sans cet
          état, la racine renverrait au cockpit quiconque a un plan en cours
          (voir `RootPage`). */}
      <Link
        to={localeTo("/", lang)}
        state={HOME_LINK_STATE}
        viewTransition
        className="zn-topbar__brand"
        aria-label={t("app.name")}
      >
        <Wordmark />
      </Link>

      {showDesktop && (
        <nav aria-label={t("nav.primary")} className="zn-topbar__nav">
          {desktop.primary.map((section) => (
            <NavDoor
              key={section.id}
              section={section}
              active={isNavActive(pathname, section)}
            />
          ))}
          {desktop.understand && <UnderstandMenu section={desktop.understand} icon={false} />}
        </nav>
      )}

      {/* The tool cluster. No frames and no circles: the controls sit bare on
          the paper, told apart by hairlines. Their 44px target is kept, just
          not drawn.

          Search and language stay on every viewport. On compact desktops,
          Learn takes the theme's place, and the theme moves to the account
          menu. Below 1024px the account pages live in the full-screen menu. */}
      <div className="zn-topbar__tools">
        {showDesktop && desktop.understand && <UnderstandMenu section={desktop.understand} icon />}
        <button
          type="button"
          onClick={openPalette}
          aria-label={t("actions.search")}
          className="zn-topbar__tool zn-topbar__tool--search"
        >
          <Search />
          <span className="zn-topbar__search-text">{t("actions.search")}</span>
          <span className="zn-topbar__search-hint" aria-hidden>
            {mac ? "⌘K" : "Ctrl+K"}
          </span>
        </button>

        {supportedLanguages.length === 2 ? (
          <button
            type="button"
            onClick={() => changeLanguage(nextLang)}
            title={langTitle}
            aria-label={langTitle}
            className="zn-topbar__tool zn-topbar__tool--lang"
          >
            {langLabel}
          </button>
        ) : (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label={t("language.change", { code: currentLang.toUpperCase() })}
                className="zn-topbar__tool zn-topbar__tool--lang"
              >
                {currentLang.toUpperCase()}
                <ChevronDown className="zn-topbar__lang-chevron" aria-hidden />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="zn-lang-menu">
              <DropdownMenuLabel>{t("language.title")}</DropdownMenuLabel>
              <DropdownMenuRadioGroup value={currentLang} onValueChange={(code) => {
                if (isSupported(code)) void changeLanguage(code);
              }}>
                {supportedLanguages.map(({ code, label }) => {
                  const coverage = languageCoverage(code)?.overall;
                  return (
                    <DropdownMenuRadioItem key={code} value={code} className="zn-lang-menu__item">
                      <span className="zn-lang-menu__name" lang={code}>{label}</span>
                      {coverage !== undefined && (
                        <>
                          <span className="zn-lang-menu__pct">{formatCoverage(coverage, currentLang)}</span>
                          <span className="zn-lang-menu__caption">
                            {t(code === DEFAULT_LANGUAGE ? "language.source" : coverage >= 100 ? "language.complete" : "language.partial")}
                          </span>
                          <span className="zn-lang-menu__bar" aria-hidden style={{ "--coverage": `${coverage}%` } as CSSProperties} />
                        </>
                      )}
                    </DropdownMenuRadioItem>
                  );
                })}
              </DropdownMenuRadioGroup>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild className="zn-lang-menu__help">
                <Link to={localeTo("/contribute?mode=translation", lang)}>
                  <span>{t("language.help")}</span>
                  {(languageCoverage(currentLang)?.overall ?? 100) < 100 && (
                    <span className="zn-lang-menu__caption">
                      {t("language.remaining", { n: formatCoverage(100 - Math.floor(languageCoverage(currentLang)!.overall), currentLang) })}
                    </span>
                  )}
                </Link>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}

        <button
          type="button"
          onClick={onThemeCycle}
          title={themeLabel}
          aria-label={themeLabel}
          className="zn-topbar__tool zn-topbar__theme"
        >
          {themePreference === "system" ? (
            <ThemeAuto />
          ) : themePreference === "light" ? (
            <Sun />
          ) : (
            <Moon />
          )}
        </button>

        {showDesktop && <AccountMenu themeLabel={themeLabel} onThemeCycle={onThemeCycle} themePreference={themePreference} />}
      </div>
    </header>
  );
}

// ────────────────────────────────────────────────────────────────────────────
// NavDoor, one of the five. A door with children is a disclosure, not a
// link: activating it reveals its pages instead of navigating away, and the
// door's own page is the first item of the panel. Hover opens it for pointers;
// click/Enter opens it for everyone else.
// ────────────────────────────────────────────────────────────────────────────

function NavDoor({ section, active }: { section: NavSection; active: boolean }) {
  const { t } = useTranslation("common");
  const lang = useLanguage();
  const { pathname } = useLocation();
  const hasChildren = !!section.children?.length;
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  // A click-opened panel has no pointer-leave to close it, so dismiss on
  // outside pointer-down and on Escape.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  if (!hasChildren) {
    return (
      <Link
        to={localeTo(section.to, lang)}
        viewTransition
        aria-current={active ? "page" : undefined}
        className="zn-topbar__door"
      >
        {t(section.labelKey)}
      </Link>
    );
  }

  const panelId = `topnav-${section.id}`;

  return (
    <div className="zn-topbar__section" ref={wrapRef}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        data-active={active || undefined}
        onClick={() => setOpen((v) => !v)}
        className="zn-topbar__door"
      >
        {t(section.labelKey)}
        <ChevronDown className="zn-topbar__door-chevron" />
      </button>
      <div id={panelId} data-open={open} className="zn-topbar__panel">
        <div className="zn-topbar__panel-card">
          <ul className="zn-topbar__panel-list">
            {section.children!.map((child) => (
              <li key={child.to} className={child.separator ? "zn-topbar__panel-separated" : undefined}>
                <Link
                  to={localeTo(child.to, lang)}
                  viewTransition
                  onClick={() => setOpen(false)}
                  aria-current={pathname === child.to ? "page" : undefined}
                  className="zn-topbar__panel-link"
                >
                  <p className="zn-topbar__panel-label">{t(child.labelKey)}</p>
                  {child.descKey && (
                    <p className="zn-topbar__panel-desc">{t(child.descKey)}</p>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

/** Radix supplies arrow navigation, Escape and focus restoration in both placements. */
function UnderstandMenu({ section, icon }: { section: NavSection; icon: boolean }) {
  const { t } = useTranslation("common");
  const lang = useLanguage();
  const { pathname } = useLocation();
  return (
    <div className={icon ? "zn-topbar__learn-icon" : "zn-topbar__learn-text"}>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button type="button" className={icon ? "zn-topbar__tool zn-topbar__learn-trigger" : "zn-topbar__door zn-topbar__learn-trigger"}
            aria-label={t(section.labelKey)} data-active={isNavActive(pathname, section) || undefined}>
            {icon ? <BookOpen /> : <>{t(section.labelKey)}<ChevronDown className="zn-topbar__door-chevron" /></>}
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="zn-topbar__learn-menu">
          {section.groups!.map((group) => (
            <div key={group.labelKey} className="zn-topbar__learn-group" role="group" aria-label={t(group.labelKey)}>
              <DropdownMenuLabel className="zn-topbar__learn-heading">{t(group.labelKey)}</DropdownMenuLabel>
              {group.paths.map((path) => {
                const child = section.children!.find((item) => item.to === path)!;
                return (
                  <DropdownMenuItem asChild key={path}>
                    <Link to={localeTo(path, lang)} viewTransition className="zn-topbar__learn-link" aria-current={pathname === path ? "page" : undefined}>
                      <span className="zn-topbar__panel-label">{t(child.labelKey)}</span>
                      {child.descKey && <span className="zn-topbar__panel-desc">{t(child.descKey)}</span>}
                    </Link>
                  </DropdownMenuItem>
                );
              })}
            </div>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

/** The account door, everything personal, plus settings, behind one glyph.
 *  Click-only (no hover) so it does not fight the nav panels. */
function AccountMenu({ themeLabel, onThemeCycle, themePreference }: {
  themeLabel: string;
  onThemeCycle: () => void;
  themePreference: "system" | "light" | "dark";
}) {
  const { t } = useTranslation("common");
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" className="zn-topbar__tool zn-topbar__tool--account" aria-label={t("topnav.account")}>
          <UserRound />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="zn-topbar__account-menu">
        <DropdownMenuItem className="zn-topbar__account-theme" onSelect={onThemeCycle}>
          {themePreference === "system" ? <ThemeAuto /> : themePreference === "light" ? <Sun /> : <Moon />}
          {themeLabel}
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/profile">
            <UserRound />
            {t("nav.profile")}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/favorites">
            <Heart />
            {t("nav.favorites")}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/workout/builder">
            <Plus />
            {t("nav.builder")}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link to="/settings">
            <Settings />
            {t("nav.settings")}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/contribute">
            <Send />
            {t("nav.contribute")}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/changelog">
            <Sparkles />
            {t("nav.changelog")}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/about">
            <Info />
            {t("nav.about")}
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
