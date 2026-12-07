"use client";

import { startTransition, useActionState, useEffect, useRef } from "react";
import type { FormState } from "@/lib/forms";

interface Props {
  action: (state: FormState, data: FormData) => Promise<FormState>;
  submit: string;
  /** Ask before sending (for things that are hard to undo). */
  confirm?: string;
  resetOnSuccess?: boolean;
  variant?: "primary" | "quiet" | "danger";
  className?: string;
  children?: React.ReactNode;
}

const buttons = {
  primary: "bg-gold text-background hover:bg-gold-soft",
  quiet: "border border-white/20 text-foreground/90 hover:border-gold hover:text-gold-soft",
  danger: "border border-red-400/40 text-red-300 hover:border-red-300",
};

/**
 * A form bound to a Server Action, with a pending state and a result message. It
 * submits by hand so React does not clear what was typed when the action fails.
 */
export function ActionForm({ action, submit, confirm, resetOnSuccess, variant = "primary", className = "", children }: Props) {
  const [state, run, pending] = useActionState(action, null);
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.ok && resetOnSuccess) form.current?.reset();
  }, [state, resetOnSuccess]);

  return (
    <form
      ref={form}
      method="post" // so a click before the page is ready never puts fields in the URL
      className={className}
      onSubmit={(event) => {
        event.preventDefault();
        if (confirm && !window.confirm(confirm)) return;
        const data = new FormData(event.currentTarget);
        startTransition(() => run(data));
      }}
    >
      {children}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className={`px-5 py-2.5 text-xs tracking-widest uppercase transition-colors disabled:opacity-50 ${buttons[variant]}`}
        >
          {pending ? "Working…" : submit}
        </button>
        <p role="status" className={`text-sm ${state?.ok ? "text-gold-soft" : "text-red-300"}`}>
          {state?.message}
        </p>
      </div>
    </form>
  );
}
