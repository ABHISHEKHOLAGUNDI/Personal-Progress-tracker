"use client";

import React, { useEffect } from "react";
import { AlertTriangle, X } from "lucide-react";

export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

export function Card({
  children,
  className,
  onClick,
}: {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}) {
  return (
    <div
      onClick={onClick}
      className={cn(
        "rounded-xl border border-subtle bg-surface p-4 md:p-5 transition-colors",
        onClick && "cursor-pointer hover-surface",
        className
      )}
    >
      {children}
    </div>
  );
}

export function StatCard({
  label,
  value,
  subtext,
  accent,
  icon,
}: {
  label: string;
  value: string | number;
  subtext?: string;
  accent?: boolean;
  icon?: React.ReactNode;
}) {
  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-medium uppercase tracking-wider text-muted">
          {label}
        </span>
        {icon && <span className="text-muted">{icon}</span>}
      </div>
      <div
        className={cn(
          "mt-2 text-2xl font-semibold tracking-tight font-mono",
          accent ? "text-accent" : "text-primary"
        )}
      >
        {value}
      </div>
      {subtext && <p className="mt-1 text-xs text-secondary">{subtext}</p>}
    </Card>
  );
}

export function Badge({
  children,
  variant = "default",
  className,
}: {
  children: React.ReactNode;
  variant?: "default" | "accent" | "success" | "warning" | "danger" | "info";
  className?: string;
}) {
  const styles: Record<string, string> = {
    default: "bg-surface-2 text-secondary border-subtle",
    accent: "bg-accent-muted text-accent border-[#a3e635]/30",
    success: "bg-emerald-500/15 text-emerald-400 border-emerald-500/25",
    warning: "bg-amber-500/15 text-amber-400 border-amber-500/25",
    danger: "bg-rose-500/15 text-rose-400 border-rose-500/25",
    info: "bg-sky-500/15 text-sky-400 border-sky-500/25",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium",
        styles[variant],
        className
      )}
    >
      {children}
    </span>
  );
}

export function Button({
  children,
  variant = "primary",
  size = "md",
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
}) {
  const variants = {
    primary:
      "bg-accent font-semibold hover:brightness-110 active:scale-[0.99] shadow-sm",
    secondary:
      "bg-surface-2 text-primary border border-subtle hover-surface hover:border-strong",
    ghost: "text-secondary hover:text-primary hover-surface",
    danger:
      "bg-rose-500/15 text-rose-400 border border-rose-500/30 hover:bg-rose-500/25",
  };
  const sizes = {
    sm: "h-8 px-2.5 text-xs rounded-lg",
    md: "h-9 px-3.5 text-sm rounded-lg",
    lg: "h-10 px-4 text-sm rounded-xl",
  };
  return (
    <button
      {...props}
      className={cn(
        "inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap",
        variants[variant],
        sizes[size],
        className
      )}
    >
      {children}
    </button>
  );
}

export function Input({
  label,
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { label?: string }) {
  return (
    <label className="block space-y-1.5">
      {label && (
        <span className="block text-xs font-medium text-secondary">
          {label}
        </span>
      )}
      <input
        {...props}
        className={cn(
          "h-9 w-full rounded-lg border border-subtle bg-surface-2 px-3 text-sm text-primary placeholder:text-muted focus:border-[#a3e635]/60 focus:outline-none transition-colors",
          className
        )}
      />
    </label>
  );
}

export function Select({
  label,
  children,
  className,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & { label?: string }) {
  return (
    <label className="block space-y-1.5">
      {label && (
        <span className="block text-xs font-medium text-secondary">
          {label}
        </span>
      )}
      <select
        {...props}
        className={cn(
          "h-9 w-full rounded-lg border border-subtle bg-surface-2 px-3 text-sm text-primary focus:border-[#a3e635]/60 focus:outline-none transition-colors",
          className
        )}
      >
        {children}
      </select>
    </label>
  );
}

export function Textarea({
  label,
  className,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string }) {
  return (
    <label className="block space-y-1.5">
      {label && (
        <span className="block text-xs font-medium text-secondary">
          {label}
        </span>
      )}
      <textarea
        {...props}
        className={cn(
          "min-h-[84px] w-full rounded-lg border border-subtle bg-surface-2 p-3 text-sm text-primary placeholder:text-muted focus:border-[#a3e635]/60 focus:outline-none transition-colors",
          className
        )}
      />
    </label>
  );
}

export function ProgressBar({
  value,
  max = 100,
  colorClass = "bg-[#a3e635]",
  heightClass = "h-2",
}: {
  value: number;
  max?: number;
  colorClass?: string;
  heightClass?: string;
}) {
  const pct = max <= 0 ? 0 : Math.min(100, Math.max(0, (value / max) * 100));
  return (
    <div
      className={cn(
        "w-full overflow-hidden rounded-full bg-surface-2 border border-subtle",
        heightClass
      )}
    >
      <div
        className={cn("h-full rounded-full transition-all duration-300", colorClass)}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-strong bg-surface/50 px-6 py-12 text-center">
      {icon && (
        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-surface-2 text-accent border border-subtle">
          {icon}
        </div>
      )}
      <h3 className="text-sm font-semibold text-primary">{title}</h3>
      <p className="mt-1 max-w-md text-xs text-secondary">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pb-5 border-b border-subtle">
      <div>
        <h1 className="text-xl md:text-2xl font-semibold tracking-tight text-primary">
          {title}
        </h1>
        {subtitle && <p className="mt-0.5 text-sm text-secondary">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
  maxWidth = "max-w-lg",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-enter">
      <div
        className={cn(
          "w-full rounded-2xl border border-strong bg-surface shadow-2xl overflow-hidden max-h-[90vh] flex flex-col",
          maxWidth
        )}
      >
        <div className="flex items-center justify-between border-b border-subtle px-5 py-3.5">
          <h2 className="text-sm font-semibold text-primary">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-muted hover:text-primary hover-surface cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmModal({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = "Delete",
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} maxWidth="max-w-md">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-500/15 text-rose-400">
          <AlertTriangle className="h-5 w-5" />
        </div>
        <div>
          <p className="text-sm text-secondary">{description}</p>
        </div>
      </div>
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button
          variant="danger"
          onClick={() => {
            onConfirm();
            onClose();
          }}
        >
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}

export function Tabs({
  tabs,
  active,
  onChange,
}: {
  tabs: Array<{ id: string; label: string; count?: number }>;
  active: string;
  onChange: (id: string) => void;
}) {
  return (
    <div className="flex items-center gap-1 overflow-x-auto rounded-xl border border-subtle bg-surface p-1">
      {tabs.map((tab) => {
        const isActive = tab.id === active;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer",
              isActive
                ? "bg-accent font-semibold"
                : "text-secondary hover:text-primary hover-surface"
            )}
          >
            <span>{tab.label}</span>
            {tab.count !== undefined && (
              <span
                className={cn(
                  "rounded px-1.5 py-0.2 text-[10px] font-mono",
                  isActive ? "bg-black/20" : "bg-surface-2 text-muted"
                )}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
