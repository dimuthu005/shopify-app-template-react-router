import type { MouseEvent, ReactNode } from "react";
import { Link, useNavigate } from "react-router";

type DvLinkProps = {
  to: string;
  className?: string;
  children: ReactNode;
  replace?: boolean;
};

/** In-app navigation that stays inside the embedded React Router shell. */
export function DvLink({ to, className, children, replace }: DvLinkProps) {
  return (
    <Link to={to} className={className} replace={replace} prefetch="intent">
      {children}
    </Link>
  );
}

type DvNavButtonProps = {
  to: string;
  className?: string;
  children: ReactNode;
  type?: "button";
};

/** Button-styled control that navigates without a full iframe reload. */
export function DvNavButton({ to, className, children }: DvNavButtonProps) {
  const navigate = useNavigate();

  return (
    <button
      type="button"
      className={className}
      onClick={(event: MouseEvent<HTMLButtonElement>) => {
        event.preventDefault();
        navigate(to);
      }}
    >
      {children}
    </button>
  );
}
