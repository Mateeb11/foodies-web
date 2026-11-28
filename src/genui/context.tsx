import { createContext, useContext } from "react";

/** What GenUI components need to know about the chat around them. */
export interface GenUIContextValue {
  /** A reply is streaming: buttons that send a message are disabled. */
  busy: boolean;
  /** Admin transcript view: components show state but never act. */
  readOnly: boolean;
  /** A newer assistant reply exists below: its quick replies are out of date and hidden. */
  stale?: boolean;
}

export const GenUIContext = createContext<GenUIContextValue>({ busy: false, readOnly: false });

export function useGenUI(): GenUIContextValue {
  return useContext(GenUIContext);
}

/** Only complete UUIDs are fetched, so half-streamed ids never hit the API. */
export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
