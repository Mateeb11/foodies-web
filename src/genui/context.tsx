import { createContext, useContext } from "react";

/** What GenUI components need to know about the chat around them. */
export interface GenUIContextValue {
  /** A reply is streaming: buttons that send a message are disabled. */
  busy: boolean;
  /** Admin transcript view: components show state but never act. */
  readOnly: boolean;
}

export const GenUIContext = createContext<GenUIContextValue>({ busy: false, readOnly: false });

export function useGenUI(): GenUIContextValue {
  return useContext(GenUIContext);
}
