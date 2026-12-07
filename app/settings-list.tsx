"use client";
import type { ReactNode } from "react";
import { Check, ChevronLeft, ChevronRight, type LucideIcon } from "lucide-react";

/** A grouped list, iPhone style: a small heading, one white plate, an optional note under it. */
export function SettingsGroup({
  title,
  footer,
  label,
  children,
}: {
  title?: string;
  footer?: ReactNode;
  /** For a group of choices: the radiogroup's name. */
  label?: string;
  children: ReactNode;
}) {
  return (
    <section className="ios-group">
      {title && <h3 className="ios-group-title">{title}</h3>}
      <div className="ios-plate" role={label ? "radiogroup" : undefined} aria-label={label}>
        {children}
      </div>
      {footer && <p className="ios-group-footer">{footer}</p>}
    </section>
  );
}

/** The coloured square in front of a row, with a white glyph. */
export function RowIcon({ icon: Icon, color }: { icon: LucideIcon; color: string }) {
  return (
    <span className="ios-icon" style={{ background: color }} aria-hidden="true">
      <Icon size={17} strokeWidth={2.2} />
    </span>
  );
}

/** One line that opens something: a sub-page, a sheet or a link. Shows its current value on the right. */
export function SettingsRow({
  icon,
  label,
  detail,
  value,
  badge,
  href,
  download,
  onClick,
  chevron = true,
  tone,
}: {
  icon?: ReactNode;
  label: ReactNode;
  detail?: ReactNode;
  value?: ReactNode;
  badge?: number;
  href?: string;
  download?: boolean;
  onClick?: () => void;
  chevron?: boolean;
  tone?: "action" | "danger";
}) {
  const body = (
    <>
      {icon}
      <span className="ios-label">
        {label}
        {detail && <small>{detail}</small>}
      </span>
      {value !== undefined && <span className="ios-value">{value}</span>}
      {!!badge && (
        <span className="ios-badge" aria-label={`${badge} en attente`}>
          {badge}
        </span>
      )}
      {chevron && <ChevronRight className="ios-chevron" size={17} aria-hidden="true" />}
    </>
  );
  const className = `ios-row${icon ? " ios-row-lead" : ""}${tone ? ` ios-row-${tone}` : ""}`;
  return href ? (
    <a
      className={className}
      href={href}
      download={download || undefined}
      target={href === "/sign-out" ? "_top" : undefined}
    >
      {body}
    </a>
  ) : (
    <button type="button" className={className} onClick={onClick}>
      {body}
    </button>
  );
}

/** A choice inside a radiogroup: a check mark on the chosen one. */
export function SettingsChoice({
  label,
  detail,
  checked,
  disabled,
  onChoose,
  children,
}: {
  label: ReactNode;
  detail?: ReactNode;
  checked: boolean;
  disabled?: boolean;
  onChoose: () => void;
  children?: ReactNode;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={checked}
      className={`ios-row ios-choice${children ? " ios-row-lead" : ""}`}
      disabled={disabled}
      onClick={() => !checked && onChoose()}
    >
      {children}
      <span className="ios-label">
        {label}
        {detail && <small>{detail}</small>}
      </span>
      <Check className="ios-check" size={19} strokeWidth={2.6} aria-hidden="true" />
    </button>
  );
}

/** Top of a sub-page: back to the list, then the large title. */
export function SettingsSubpage({
  title,
  onBack,
  backLabel = "Réglages",
  children,
}: {
  title: string;
  onBack: () => void;
  /** The page the back button returns to, when it is not the main list. */
  backLabel?: string;
  children: ReactNode;
}) {
  return (
    <div className="ios-subpage">
      <button
        type="button"
        className="ios-back"
        onClick={onBack}
        aria-label={backLabel === "Réglages" ? "Retour aux réglages" : `Retour à ${backLabel}`}
      >
        <ChevronLeft size={22} strokeWidth={2.4} aria-hidden="true" />
        {backLabel}
      </button>
      <h1 className="ios-subpage-title">{title}</h1>
      {children}
    </div>
  );
}
