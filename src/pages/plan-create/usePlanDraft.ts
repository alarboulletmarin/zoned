import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Le brouillon du parcours, dans localStorage, pour qu'un onglet fermé ou une
 * page rechargée ne perde pas les réponses.
 *
 * Il garde les réponses et l'écran où l'on était, par son identifiant : un
 * index ne désigne plus le même écran dès que le parcours dépend des
 * réponses. `DRAFT_VERSION` change avec la forme des réponses ; un brouillon
 * d'une autre version est ignoré plutôt que restauré à moitié.
 */

const STORAGE_KEY = "zoned:plan-draft";
/** La copie de l'onglet : ce qui est à l'écran, répondu ou non. */
const TAB_KEY = "zoned:plan-tab";
const DRAFT_VERSION = 3;
/** Au-delà, un brouillon est considéré comme abandonné. */
const DRAFT_TTL_MS = 30 * 24 * 60 * 60 * 1000;

interface DraftPayload<F> {
  version: number;
  ts: number;
  step: string;
  form: F;
}

export interface UsePlanDraftResult {
  /** Un brouillon existe, ni repris ni écarté. */
  hasDraft: boolean;
  restoreDraft: () => void;
  clearDraft: () => void;
  /** Arrête d'enregistrer (après la création du plan) et efface le brouillon. */
  finalize: () => void;
}

/**
 * Les réponses de cet onglet, pour une page rechargée ou rouverte par le bouton
 * retour. À part du brouillon : un lien ouvre le parcours sans remplacer un
 * brouillon en attente, et c'est le lien qu'un rechargement doit montrer.
 */
export function readTabForm<F>(): F | null {
  return readDraft<F>("sessionStorage", TAB_KEY)?.form ?? null;
}

export function usePlanDraft<F>(
  form: F,
  setForm: (next: F) => void,
  step: string,
  setStep: (step: string) => void,
  revive: (stored: F) => F,
): UsePlanDraftResult {
  // Lu au premier rendu : le bandeau s'affiche sans clignoter.
  // Rien à reprendre si ses réponses sont déjà celles de l'écran.
  const [hasDraft, setHasDraft] = useState<boolean>(() => {
    const draft = readDraft<F>("localStorage", STORAGE_KEY);
    return draft != null && JSON.stringify(revive(draft.form)) !== JSON.stringify(form);
  });
  const finalizedRef = useRef(false);
  // L'état initial n'est pas une réponse : l'enregistrer écraserait le
  // brouillon avant qu'on ait pu cliquer Reprendre (deux passes en Strict Mode).
  const initialFormRef = useRef(form);
  const initialStepRef = useRef(step);
  const reviveRef = useRef(revive);
  reviveRef.current = revive;

  useEffect(() => {
    if (finalizedRef.current) return;
    writeDraft("sessionStorage", TAB_KEY, step, form);
    // Changer d'écran sans répondre n'en est pas une non plus, tant qu'un
    // brouillon attend : un lien peut ouvrir le parcours à mi-chemin.
    if (form === initialFormRef.current && (hasDraft || step === initialStepRef.current)) return;
    // Une réponse donnée depuis l'ouverture remplace l'ancien brouillon.
    if (writeDraft("localStorage", STORAGE_KEY, step, form)) setHasDraft(false);
  }, [form, step, hasDraft]);

  const restoreDraft = useCallback(() => {
    const draft = readDraft<F>("localStorage", STORAGE_KEY);
    setHasDraft(false);
    if (!draft) return;
    setForm(reviveRef.current(draft.form));
    setStep(draft.step);
  }, [setForm, setStep]);

  const clearDraft = useCallback(() => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Rien à effacer qu'on puisse atteindre : le bandeau part quand même.
    }
    setHasDraft(false);
  }, []);

  const finalize = useCallback(() => {
    finalizedRef.current = true;
    clearDraft();
    try {
      sessionStorage.removeItem(TAB_KEY);
    } catch {
      // Stockage fermé : rien n'y avait été écrit.
    }
  }, [clearDraft]);

  return { hasDraft, restoreDraft, clearDraft, finalize };
}

type Store = "localStorage" | "sessionStorage";

function writeDraft<F>(store: Store, key: string, step: string, form: F): boolean {
  const payload: DraftPayload<F> = { version: DRAFT_VERSION, ts: Date.now(), step, form };
  try {
    globalThis[store].setItem(key, JSON.stringify(payload));
    return true;
  } catch {
    // Quota plein ou navigation privée : le parcours marche sans brouillon.
    return false;
  }
}

function readDraft<F>(store: Store, key: string): DraftPayload<F> | null {
  try {
    const raw = globalThis[store].getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DraftPayload<F>;
    if (parsed.version !== DRAFT_VERSION) return null;
    if (Date.now() - parsed.ts > DRAFT_TTL_MS) return null;
    return parsed;
  } catch {
    // Un brouillon illisible est un brouillon absent : le parcours part de zéro.
    return null;
  }
}
