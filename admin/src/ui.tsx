import { type ReactNode, useEffect, useRef, useState } from "react";

import { Icon, type IconName } from "./icons";

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`card p-5 ${className}`}>{children}</div>;
}

export function PageTitle({ title, hint, action }: { title: string; hint?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-[26px] font-extrabold leading-9 tracking-tight">{title}</h1>
        {hint ? <p className="mt-1 text-sm leading-6 text-dim">{hint}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function Btn({
  children,
  onClick,
  kind = "primary",
  disabled,
  type = "button",
  className = "",
  icon,
}: {
  children: ReactNode;
  onClick?: () => void;
  kind?: "primary" | "ghost" | "danger" | "neon";
  disabled?: boolean;
  type?: "button" | "submit";
  className?: string;
  icon?: IconName;
}) {
  const styles = {
    primary: "bg-brand text-white shadow-sm hover:bg-brand-deep active:scale-[0.98]",
    neon: "bg-neon-soft text-neon hover:brightness-95 dark:hover:brightness-110 active:scale-[0.98]",
    ghost: "bg-elev text-ink hover:bg-line active:scale-[0.98]",
    danger: "bg-danger-soft text-danger hover:brightness-95 dark:hover:brightness-110 active:scale-[0.98]",
  }[kind];
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex h-10 items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold transition-all duration-150 disabled:pointer-events-none disabled:opacity-50 ${styles} ${className}`}
    >
      {icon ? <Icon name={icon} size={17} /> : null}
      {children}
    </button>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] font-bold text-dim">{label}</span>
      {children}
      {hint ? <span className="mt-1 block text-xs leading-5 text-dim/70">{hint}</span> : null}
    </label>
  );
}

const inputCls =
  "w-full rounded-xl border border-line bg-card px-3.5 py-2.5 text-sm text-ink shadow-sm transition-colors placeholder:text-dim/50 hover:border-dim/40 focus:border-brand focus:ring-2 focus:ring-[var(--ring)]";

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  const { className, ...rest } = props;
  return <input {...rest} className={`${inputCls} ${className ?? ""}`} />;
}

export function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const { className, ...rest } = props;
  return <textarea rows={3} {...rest} className={`${inputCls} ${className ?? ""}`} />;
}

export function Select({ children, className, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className={`relative ${className ?? ""}`}>
      <select {...props} className={`${inputCls} w-full cursor-pointer appearance-none pe-9`}>
        {children}
      </select>
      <Icon name="chevronDown" size={15} className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-dim" />
    </div>
  );
}

export function Badge({ children, tone = "dim" }: { children: ReactNode; tone?: "dim" | "neon" | "danger" | "warn" | "brand" }) {
  const tones = {
    dim: "bg-elev text-dim",
    neon: "bg-neon-soft text-neon",
    brand: "bg-brand-soft text-brand",
    warn: "bg-warn-soft text-warn",
    danger: "bg-danger-soft text-danger",
  }[tone];
  return <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-extrabold ${tones}`}>{children}</span>;
}

export function Table({ head, children }: { head: string[]; children: ReactNode }) {
  return (
    <div className="card overflow-x-auto">
      <table className="w-full min-w-[640px] text-sm">
        <thead>
          <tr className="border-b border-line text-dim">
            {head.map((h) => (
              <th key={h} className="px-4 py-3.5 text-start text-xs font-extrabold uppercase tracking-wide">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export function Empty({ text, icon = "box" }: { text: string; icon?: IconName }) {
  return (
    <div className="card rise flex flex-col items-center gap-3 p-12 text-center">
      <div className="grid h-14 w-14 place-items-center rounded-2xl bg-elev text-dim">
        <Icon name={icon} size={26} />
      </div>
      <p className="text-sm font-medium text-dim">{text}</p>
    </div>
  );
}

export function Spinner() {
  return (
    <div className="flex h-40 items-center justify-center">
      <div className="h-9 w-9 animate-spin rounded-full border-[2.5px] border-line border-t-brand" />
    </div>
  );
}

/** One-shot confirm for destructive actions; arms for 3s. */
export function ConfirmBtn({ label, confirm, onConfirm, className = "" }: { label: string; confirm?: string; onConfirm: () => void; className?: string }) {
  const [armed, setArmed] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  return (
    <button
      type="button"
      onClick={() => {
        if (armed) {
          setArmed(false);
          onConfirm();
        } else {
          setArmed(true);
          timer.current = setTimeout(() => setArmed(false), 3000);
        }
      }}
      className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition-all ${
        armed ? "bg-danger text-white shadow-sm" : "bg-elev text-danger hover:bg-line"
      } ${className}`}
    >
      <Icon name="trash" size={13} />
      {armed ? (confirm ?? "متأكد؟") : label}
    </button>
  );
}

export function Toast({ msg }: { msg: string | null }) {
  if (!msg) return null;
  return (
    <div className="rise fixed bottom-6 start-6 z-50 flex items-center gap-2.5 rounded-2xl border border-line bg-card px-4 py-3 text-sm font-bold text-ink shadow-xl">
      <span className="grid h-6 w-6 place-items-center rounded-full bg-neon-soft text-neon">
        <Icon name="check" size={13} strokeWidth={3} />
      </span>
      {msg}
    </div>
  );
}

/** Big dashboard number with an icon chip — the analytics headline unit. */
export function StatCard({ label, value, icon, tone = "brand" }: { label: string; value: string; icon: IconName; tone?: "brand" | "neon" | "warn" | "dim" }) {
  const tones = {
    brand: "bg-brand-soft text-brand",
    neon: "bg-neon-soft text-neon",
    warn: "bg-warn-soft text-warn",
    dim: "bg-elev text-dim",
  }[tone];
  return (
    <div className="card rise p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-bold text-dim">{label}</p>
        <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-xl ${tones}`}>
          <Icon name={icon} size={16} />
        </span>
      </div>
      <p className="mt-2 truncate text-xl font-black tracking-tight" dir="auto">
        {value}
      </p>
    </div>
  );
}
