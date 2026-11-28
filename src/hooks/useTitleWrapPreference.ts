import { useCallback, useState } from "react";

const STORAGE_KEY = "klip:task-title-wrap:v1";

/** Por padrão os títulos quebram em várias linhas; "0" guarda a escolha de uma linha só. */
const readPreference = (): boolean => {
  if (typeof window === "undefined") return true;
  try {
    return window.localStorage.getItem(STORAGE_KEY) !== "0";
  } catch {
    return true;
  }
};

/** Preferência do usuário: mostrar títulos de tarefa quebrados em linhas ou em uma linha só. */
export const useTitleWrapPreference = () => {
  const [wrapTitles, setWrapTitlesState] = useState(readPreference);

  const setWrapTitles = useCallback((next: boolean) => {
    setWrapTitlesState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
    } catch {
      // Sem armazenamento disponível: a escolha vale só nesta sessão.
    }
  }, []);

  return [wrapTitles, setWrapTitles] as const;
};
