import { type ReactNode, useEffect, useRef, useState } from "react";

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`card p-5 ${className}`}>{children}</div>;
}

export function PageTitle({ title, hint, action }: { title: string; hint?: string; action?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="text-2xl font-extrabold">{title}</h1>
        {hint ? <p className="mt-1 text-sm text-dim">{hint}</p> : null}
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
}: {
  children: ReactNode;
  onClick?: () => void;
  kind?: "primary" | "ghost" | "danger" | "neon";
  disabled?: boolean;
  type?: "button" | "submit";
  className?: string;
}) {
  const styles = {
    primary: "bg-brand hover:bg-brand-deep text-white",
    neon: "bg-neon/15 text-neon hover:bg-neon/25 border border-neon/30",
    ghost: "bg-elev hover:bg-line text-ink",
    danger: "bg-danger/15 text-danger hover:bg-danger/25 border border-danger/30",
  }[kind];
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex h-10 items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold transition disabled:opacity-50 ${styles} ${className}`}
    >
      {children}
    </button>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-dim">{label}</span>
      {children}
      {hint ? <span className="mt-1 block text-xs text-dim/70">{hint}</span> : null}
    </label>
  );
}

const inputCls =
  "w-full rounded-xl border border-line bg-elev px-3 py-2.5 text-sm text-ink placeholder:text-dim/50 focus:border-brand transition";

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`${inputCls} ${props.className ?? ""}`} />;
}

export function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea rows={3} {...props} className={`${inputCls} ${props.className ?? ""}`} />;
}

export function Select({ children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select {...props} className={`${inputCls} ${props.className ?? ""}`}>
      {children}
    </select>
  );
}

export function Badge({ children, tone = "dim" }: { children: ReactNode; tone?: "dim" | "neon" | "danger" | "warn" | "brand" }) {
  const tones = {
    dim: "bg-elev text-dim",
    neon: "bg-neon/15 text-neon",
    brand: "bg-brand/25 text-neon",
    warn: "bg-warn/15 text-warn",
    danger: "bg-danger/15 text-danger",
  }[tone];
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold ${tones}`}>{children}</span>;
}

export function Table({ head, children }: { head: string[]; children: ReactNode }) {
  return (
    <div className="card overflow-x-auto">
      <table className="w-full min-w-[640px] text-sm">
        <thead>
          <tr className="border-b border-line text-start text-dim">
            {head.map((h) => (
              <th key={h} className="px-4 py-3 text-start font-medium">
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

export function Empty({ text }: { text: string }) {
  return <div className="card p-10 text-center text-dim">{text}</div>;
}

export function Spinner() {
  return (
    <div className="flex h-40 items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-line border-t-neon" />
    </div>
  );
}

/** One-shot confirm for destructive actions; arms for 3s. */
export function ConfirmBtn({ label, confirm, onConfirm, className = "" }: { label: string; confirm?: string; onConfirm: () => void; className?: string }) {
  const [armed, setArmed] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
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
      className={`inline-flex h-9 items-center rounded-lg px-3 text-xs font-bold transition ${
        armed ? "bg-danger text-black" : "bg-elev text-danger hover:bg-line"
      } ${className}`}
    >
      {armed ? (confirm ?? "متأكد؟") : label}
    </button>
  );
}

export function Toast({ msg }: { msg: string | null }) {
  if (!msg) return null;
  return <div className="fixed bottom-5 start-5 z-50 rounded-xl border border-neon/40 bg-card px-4 py-3 text-sm text-neon shadow-xl">{msg}</div>;
}
