"use client";

/**
 * Cue Foundations · Glossy Slider Call Button (original Cue ID: cue172)
 * ────────────────────────────────────────────
 * A dark pill whose accent slider expands on hover, swapping a dotted arrow icon
 * for a ringing-phone icon while the label fades away.
 *
 * Adapted for this site:
 * - Colours come from the active site theme (src/styles/theme.css) instead of acid green.
 * - Renders a real link (<a href="tel:..."> or a router <Link to="...">), so it is keyboard
 *   and screen-reader friendly. The label stays in the DOM when it fades.
 * - Width hugs the label; height comes from `size`. Styles live in global.css (.book-btn)
 *   because the site has no Tailwind and one shared stylesheet avoids a <style> tag per button.
 * - The animation (timings, easing, slide/scale/fade) is unchanged from the original.
 */

import type { CSSProperties } from "react";
import { Link } from "react-router-dom";

type Props = {
  label?: string;
  /** Plain link, e.g. "tel:+919880264324". */
  href?: string;
  /** In-app route, e.g. "/enquire". Used instead of href. */
  to?: string;
  size?: "md" | "lg";
  className?: string;
  ariaLabel?: string;
  style?: CSSProperties;
};

function Icons() {
  return (
    <span className="book-btn__slider" aria-hidden="true">
      {/* Dotted right-arrow */}
      <svg className="book-btn__arrow" viewBox="0 0 24 24" fill="currentColor">
        <circle cx="6" cy="12" r="1.5" />
        <circle cx="10" cy="12" r="1.5" />
        <circle cx="14" cy="12" r="1.5" />
        <circle cx="18" cy="12" r="1.5" />
        <circle cx="14" cy="8" r="1.5" />
        <circle cx="10" cy="4" r="1.5" />
        <circle cx="14" cy="16" r="1.5" />
        <circle cx="10" cy="20" r="1.5" />
      </svg>
      {/* Phone ringing */}
      <svg
        className="book-btn__phone"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M15.05 5 A 5 5 0 0 1 19 8.95" />
        <path d="M15.05 1 A 9 9 0 0 1 23 8.94" />
        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
      </svg>
    </span>
  );
}

export default function BookCallButton({
  label = "Book a call",
  href,
  to,
  size = "md",
  className = "",
  ariaLabel,
  style,
}: Props) {
  const cls = `book-btn book-btn--${size}${className ? ` ${className}` : ""}`;
  const inner = (
    <>
      <Icons />
      <span className="book-btn__text">{label}</span>
    </>
  );

  if (to) {
    return (
      <Link className={cls} to={to} aria-label={ariaLabel} style={style}>
        {inner}
      </Link>
    );
  }
  return (
    <a className={cls} href={href ?? "#"} aria-label={ariaLabel} style={style}>
      {inner}
    </a>
  );
}
