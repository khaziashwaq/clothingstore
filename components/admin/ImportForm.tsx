"use client";

import { useActionState } from "react";
import { importProducts } from "@/lib/admin/import-actions";

export function ImportForm() {
  const [state, action, pending] = useActionState(importProducts, null);
  return (
    <form action={action} className="flex flex-col gap-3 rounded-[var(--card-radius)] border border-rule bg-paper-raised p-4">
      <label className="flex flex-col gap-1">CSV file<input type="file" name="file" accept=".csv,text/csv" required /></label>
      <button disabled={pending} className="min-h-10 w-fit rounded-[var(--control-radius)] bg-accent px-5 font-bold text-accent-ink disabled:opacity-60">{pending ? "Importing…" : "Import"}</button>
      <div role="status">
        {state && <p className={state.ok ? "text-ok" : "text-sold"}>{state.message}</p>}
        {state?.errors && <ul className="mt-2 list-disc pl-5 text-sm text-sold">{state.errors.map((e) => <li key={e}>{e}</li>)}</ul>}
      </div>
    </form>
  );
}
