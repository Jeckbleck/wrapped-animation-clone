import { createContext, useContext } from "react";
import type { TitleLook } from "../backdrop/look.ts";

/** How the title of this slide was set in the edit menu, for titles that measure themselves. */
export const TitleLookContext = createContext<TitleLook>({});
export const useTitleLook = () => useContext(TitleLookContext);
