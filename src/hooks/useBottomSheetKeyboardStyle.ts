import type { CSSProperties } from "react";
import { useKeyboardViewport } from "./useKeyboardViewport";

/**
 * Estilo para um box que sobe da parte de baixo da tela ficar logo acima do teclado virtual.
 * No iOS o teclado cobre a página, então o `bottom: 0` do box ficaria escondido atrás dele.
 * Devolve undefined quando o teclado está fechado.
 */
export const useBottomSheetKeyboardStyle = (isOpen: boolean): CSSProperties | undefined => {
  const keyboard = useKeyboardViewport(isOpen);
  if (!keyboard) return undefined;
  return {
    bottom: Math.max(0, window.innerHeight - keyboard.top - keyboard.height),
    maxHeight: keyboard.height - 16,
  };
};
