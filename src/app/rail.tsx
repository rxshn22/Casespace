import { createContext, useContext, type ReactNode } from "react";
import { createPortal } from "react-dom";

/*
  Right rail of the App Shell (AI conversation) | the layout owns the aside, a screen fills it through a portal
  so the rail can sit outside the content panel the way the frame shows it, without lifting state into the layout
*/
export const RailContext = createContext<HTMLElement | null>(null);

export function ShellRail({ children }: { children: ReactNode }) {
  const el = useContext(RailContext);
  return el ? createPortal(children, el) : null;
}
