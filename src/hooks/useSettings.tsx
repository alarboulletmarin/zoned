import {
  useState,
  useEffect,
  useCallback,
  useContext,
  createContext,
  type ReactNode,
} from "react";
import type {
  CockpitSettings,
  ModuleId,
  UserSettings,
  UnitSystem,
  OpeningAnimation,
  StructureView,
} from "@/types/settings";
import { DEFAULT_SETTINGS } from "@/types/settings";
import type { Practice } from "@/types/practice";
import { parseStoredSettings } from "@/lib/settingsSchema";
import { isServerSnapshot } from "@/prerender/snapshot";

const STORAGE_KEY = "zoned-settings";

interface SettingsContextValue {
  settings: UserSettings;
  setUnitSystem: (unit: UnitSystem) => void;
  setOpeningAnimation: (opening: OpeningAnimation) => void;
  setEnabledPractices: (practices: Practice[]) => void;
  setModuleHidden: (module: ModuleId, hidden: boolean) => void;
  setCockpit: (patch: Partial<CockpitSettings>) => void;
  setStructureView: (view: StructureView) => void;
  resetSettings: () => void;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

/**
 * Provider to share settings state across all components
 */
export function SettingsProvider({ children }: { children: ReactNode }) {
  /* Le spread `{ ...DEFAULT_SETTINGS, ...parsed }` suffisait quand les
     réglages n'étaient que trois chaînes. Avec des tableaux, une charge utile
     mal formée ne donne plus un réglage ignoré mais un écran blanc, parce que
     `.includes()` lève sur une chaîne. `parseStoredSettings` assainit champ
     par champ et ne rejette jamais l'objet entier. */
  const snapshot = isServerSnapshot();
  const [settings, setSettings] = useState<UserSettings>(() => {
    if (snapshot) return DEFAULT_SETTINGS;
    try {
      return parseStoredSettings(localStorage.getItem(STORAGE_KEY));
    } catch {
      // Storage itself refused the read (private mode, blocked site data):
      // the defaults apply for this session, nothing is lost on disk.
      return DEFAULT_SETTINGS;
    }
  });
  const [persistReady, setPersistReady] = useState(!snapshot);

  // Keep the root attribute the inline boot script set in step with the
  // choice, so a change applies to the next launch without a reload.
  useEffect(() => {
    document.documentElement.dataset.opening = settings.openingAnimation;
  }, [settings.openingAnimation]);

  useEffect(() => {
    if (!snapshot) return;
    try {
      setSettings(parseStoredSettings(localStorage.getItem(STORAGE_KEY)));
    } catch {
      // Meme repli que le premier rendu : les defauts restent.
    }
    setPersistReady(true);
  }, [snapshot]);

  // Persist to localStorage when settings change. On a prerendered page the
  // first paint uses defaults, so we wait until the stored value is loaded
  // and do not overwrite it with those defaults.
  useEffect(() => {
    if (!persistReady) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  }, [settings, persistReady]);

  const setUnitSystem = useCallback((unit: UnitSystem) => {
    setSettings((prev) => ({ ...prev, unitSystem: unit }));
  }, []);

  /* The launch screen paints before this hook exists, so it reads the value
     straight from localStorage via the inline script in index.html. Mirroring
     it onto the root element here keeps the two in step when the choice
     changes mid-session, without a reload. */
  const setOpeningAnimation = useCallback((opening: OpeningAnimation) => {
    setSettings((prev) => ({ ...prev, openingAnimation: opening }));
  }, []);

  const setEnabledPractices = useCallback((practices: Practice[]) => {
    setSettings((prev) => ({ ...prev, enabledPractices: practices }));
  }, []);

  const setModuleHidden = useCallback((module: ModuleId, hidden: boolean) => {
    setSettings((prev) => {
      const without = prev.disabledModules.filter((m) => m !== module);
      return { ...prev, disabledModules: hidden ? [...without, module] : without };
    });
  }, []);

  const setCockpit = useCallback((patch: Partial<CockpitSettings>) => {
    setSettings((prev) => ({ ...prev, cockpit: { ...prev.cockpit, ...patch } }));
  }, []);

  const setStructureView = useCallback((view: StructureView) => {
    setSettings((prev) => ({ ...prev, structureView: view }));
  }, []);

  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
  }, []);

  return (
    <SettingsContext.Provider
      value={{
        settings,
        setUnitSystem,
        setOpeningAnimation,
        setEnabledPractices,
        setModuleHidden,
        setCockpit,
        setStructureView,
        resetSettings,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
}

/**
 * Hook to access settings from the shared context
 */
export function useSettings(): SettingsContextValue {
  const context = useContext(SettingsContext);
  if (!context) {
    throw new Error("useSettings must be used within a SettingsProvider");
  }
  return context;
}
