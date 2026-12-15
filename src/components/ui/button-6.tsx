"use client";
/**
 * Button 6: label slides up and out on hover while a second copy rises in over a skewed colour fill.
 *
 * Adapted for this site:
 * - The original is Tailwind with hard-coded blues. This site has no Tailwind, so the same
 *   animation (500ms, translate -150% / 100%, skew-y 12deg, scale-y 0 to 1.5) lives in global.css (.hb)
 *   and the colours come from the active theme tokens (src/styles/theme.css).
 * - Renders a router <Link> (`to`), a plain <a> (`href`) or a <button>, so it keeps real link semantics.
 * - The second label is aria-hidden, so screen readers read the text once.
 * - Not used for the "Call now" buttons; those keep the glossy slider call button.
 */
import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

type Variant = "saffron" | "blue" | "line" | "glass";
type Props = {
  children?: ReactNode;
  variant?: Variant;
  size?: "sm" | "md" | "lg";
  /** Stretch to the full width of the parent. */
  block?: boolean;
  /** In-app route, e.g. "/enquire". */
  to?: string;
  /** Plain link. */
  href?: string;
  className?: string;
} & Omit<ComponentPropsWithoutRef<"button">, "children" | "className">;

export function Button6({ children, variant = "saffron", size = "md", block, to, href, className, ...rest }: Props) {
  const cls = cn("hb", `hb--${variant}`, size !== "md" && `hb--${size}`, block && "hb--block", className);
  const inner = (
    <>
      <span className="hb__base"><span className="hb__t">{children}</span></span>
      <span className="hb__over" aria-hidden="true">
        <span className="hb__fill" />
        <span className="hb__t">{children}</span>
      </span>
    </>
  );
  if (to) return <Link className={cls} to={to} {...(rest as object)}>{inner}</Link>;
  if (href) return <a className={cls} href={href} {...(rest as object)}>{inner}</a>;
  return <button className={cls} type="button" {...rest}>{inner}</button>;
}

export const Component = () => <Button6>Hover me</Button6>;
