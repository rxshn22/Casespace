import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { cn } from "../../lib/cn";

/*
  Placeholder for screens that are not built yet
  Shows the screen title from Figma and the frames to build it from
*/
export type FrameRef = { name: string; node: string };

type BlankPageProps = {
  title: string;
  subtitle?: string;
  frames: FrameRef[];
  /** in-page states and modals that live on this route (Guidelines 5) */
  states?: string[];
  /** full-bleed screens center the placeholder */
  centered?: boolean;
  children?: ReactNode;
};

export function BlankPage({ title, subtitle, frames, states, centered, children }: BlankPageProps) {
  return (
    <section className={cn("flex w-full flex-col gap-8", centered && "mx-auto min-h-screen max-w-[720px] justify-center px-10 py-16")}>
      <header className="flex flex-col gap-1.5">
        <h1 className="text-h2 text-grey-000">{title}</h1>
        {subtitle && <p className="text-body-l text-grey-300">{subtitle}</p>}
      </header>
      <div className="flex flex-col gap-3 rounded-card border border-dashed border-grey-700 p-6">
        <span className="text-label-m text-grey-300">Screen not built yet</span>
        <ul className="flex flex-col gap-1.5">
          {frames.map((f) => (
            <li key={f.node} className="text-label-s text-grey-400">
              Figma | {f.name} | {f.node}
            </li>
          ))}
        </ul>
        {states && states.length > 0 && <span className="text-label-s text-grey-500">States on this route | {states.join(" | ")}</span>}
        {children}
        <Link to="/components" className="self-start text-label-s text-primary-200 transition-colors duration-hover ease-out hover:text-primary-100">
          Open the component library
        </Link>
      </div>
    </section>
  );
}
