import { createContext, useContext } from "react";
import type { Session } from "@supabase/supabase-js";

// undefined = not known yet (server render / first paint), null = signed out.
export const SessionContext = createContext<Session | null | undefined>(undefined);

export function useSession() {
  return useContext(SessionContext);
}
