import type { ComponentPropsWithRef, MouseEvent, ReactNode } from "react";
import { useLink } from "../link";
import { cx } from "../utils";

export type ButtonVariant = "default" | "accent" | "ink" | "soft" | "ghost" | "danger";
export type ButtonSize = "xs" | "sm" | "md" | "lg";

interface ButtonOwnProps {
  /** "accent" is the primary action: use one per view. "soft" is a quiet fill for secondary actions, "ghost" has no border until hovered. */
  variant?: ButtonVariant;
  /** 48px tall by default. "xs" 28, "sm" 36, "lg" 60; all smaller in compact density. */
  size?: ButtonSize;
  /** Full width. */
  block?: boolean;
  /** Shows a blinking block cursor and sets aria-busy. */
  busy?: boolean;
  /** Trailing glyph that nudges forward on hover. `true` renders →, flipped in right-to-left text. */
  arrow?: boolean | ReactNode;
  /** With `href`, the link is removed and clicks do nothing. */
  disabled?: boolean;
}

type AsButton = ButtonOwnProps & ComponentPropsWithRef<"button"> & { href?: undefined };
type AsAnchor = ButtonOwnProps & Omit<ComponentPropsWithRef<"a">, "type"> & {
  /** Renders an `<a>`, through your router's link. */
  href: string;
};
export type ButtonProps = AsButton | AsAnchor;

function classes({ variant = "default", size = "md", block }: ButtonOwnProps, extra?: string) {
  return cx(
    "amo-btn",
    variant !== "default" && `amo-btn--${variant}`,
    size !== "md" && `amo-btn--${size}`,
    block && "amo-btn--block",
    extra,
  );
}

function content(children: ReactNode, arrow: ButtonOwnProps["arrow"]) {
  if (!arrow) return children;
  return (
    <>
      {children}
      <span className={cx("amo-btn__arrow", arrow === true && "amo-mirror")} aria-hidden="true">{arrow === true ? "→" : arrow}</span>
    </>
  );
}

/**
 * Mono, uppercase, square. Hover lifts onto a hard shadow.
 * Pass `href` to render an `<a>`.
 * ```tsx
 * <Button variant="accent" arrow>Add to server</Button>
 * <Button href="/docs" variant="ink">Docs</Button>
 * ```
 */
export function Button(props: ButtonProps) {
  const { variant, size, block, busy, arrow, disabled, className, children, ...rest } = props;
  const cls = classes({ variant, size, block }, className);
  const link = useLink();

  if (rest.href !== undefined) {
    const { onClick, ...anchor } = rest as Omit<AsAnchor, keyof ButtonOwnProps>;
    const props = { ...anchor, className: cls ?? "", "aria-busy": busy || undefined, children: content(children, arrow) };
    if (disabled) {
      return <a {...props} href={undefined} tabIndex={-1} aria-disabled onClick={(e: MouseEvent<HTMLAnchorElement>) => e.preventDefault()} />;
    }
    return link({ ...props, onClick });
  }

  const { type = "button", ...button } = rest as Omit<AsButton, keyof ButtonOwnProps>;
  return (
    <button {...button} type={type} className={cls} disabled={disabled} aria-busy={busy || undefined}>
      {content(children, arrow)}
    </button>
  );
}

export interface IconButtonProps extends Omit<ComponentPropsWithRef<"button">, "children"> {
  /** Accessible name. Required: the button has no visible text. */
  label: string;
  /** The glyph or <svg>. Hidden from assistive tech. */
  icon: ReactNode;
  /** Same as Button. */
  variant?: ButtonVariant;
  /** Same as Button. */
  size?: ButtonSize;
  /** Circle instead of square, for circled-glyph buttons. */
  round?: boolean;
}

/** Square (or round) icon-only button. */
export function IconButton({ label, icon, variant, size, round, className, type = "button", ...rest }: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={classes({ variant, size }, cx("amo-icon-btn", round && "amo-icon-btn--round", className))}
      {...rest}
    >
      <span aria-hidden="true">{icon}</span>
    </button>
  );
}

/** Buttons sharing borders with no gaps. Give it an aria-label. */
export function ButtonGroup({ className, role = "group", ...rest }: ComponentPropsWithRef<"div">) {
  return <div role={role} className={cx("amo-btn-group", className)} {...rest} />;
}
