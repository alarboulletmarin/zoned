import { useEffect, useState, type Dispatch, type SetStateAction } from "react";

const kept = new Map<string, unknown>();

/**
 * Un `useState` qui survit à la page : on ouvre une séance, on revient, et la
 * page est comme on l'a laissée. En mémoire seulement : un rechargement repart
 * de l'état initial, celui du HTML prérendu, donc l'hydratation ne bouge pas.
 */
export function useKeptState<T>(key: string, initial: T): [T, Dispatch<SetStateAction<T>>] {
  const [value, setValue] = useState<T>(() => (kept.has(key) ? (kept.get(key) as T) : initial));
  useEffect(() => {
    kept.set(key, value);
  }, [key, value]);
  return [value, setValue];
}
