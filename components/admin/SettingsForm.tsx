"use client";

import Image from "next/image";
import { useActionState, useState, type ReactNode } from "react";
import type { SettingsState } from "@/lib/admin/settings-actions";
import { imageUrl } from "@/lib/storefront/catalog-shared";

export const field = "min-h-10 w-full rounded-[var(--control-radius)] border border-rule bg-paper-raised px-3";

export function SettingsForm({ title, action, children }: { title: string; action: (state: SettingsState, form: FormData) => Promise<SettingsState>; children: ReactNode }) {
  const [state, run, pending] = useActionState(action, null);
  return (
    <form action={run} className="flex flex-col gap-3 rounded-[var(--card-radius)] border border-rule bg-paper-raised p-4">
      <h2 className="text-lg font-bold">{title}</h2>
      {children}
      <div className="flex items-center gap-4">
        <button type="submit" disabled={pending} className="min-h-10 rounded-[var(--control-radius)] bg-accent px-5 font-bold text-accent-ink disabled:opacity-60">{pending ? "Saving…" : "Save"}</button>
        <p role="status" className={state?.ok === false ? "text-sold" : "text-ok"}>{state?.message}</p>
      </div>
    </form>
  );
}

/** Uploads one branding image and keeps its key in a hidden field. */
export function ImageField({ name, label, initial }: { name: string; label: string; initial: string }) {
  const [path, setPath] = useState(initial);
  const [status, setStatus] = useState("");
  async function upload(file: File | undefined) {
    if (!file) return;
    setStatus("Uploading…");
    const body = new FormData();
    body.append("file", file);
    const response = await fetch("/admin/api/images?folder=branding", { method: "POST", body });
    const data = (await response.json()) as { path?: string; error?: string };
    if (data.path) { setPath(data.path); setStatus(""); } else setStatus(data.error ?? "Upload failed.");
  }
  return (
    <div className="flex flex-col gap-2">
      <span>{label}</span>
      <input type="hidden" name={name} value={path.startsWith("/") ? "" : path} />
      <div className="flex items-center gap-3">
        {path && <span className="relative size-14 overflow-hidden rounded border border-rule bg-paper"><Image src={imageUrl(path)} alt="" fill sizes="56px" className="object-contain" /></span>}
        <label className="inline-flex min-h-10 cursor-pointer items-center rounded-[var(--control-radius)] border border-ink px-3 has-[:focus-visible]:outline-2">
          {path ? "Replace" : "Upload"}
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => upload(e.target.files?.[0])} className="sr-only" />
        </label>
        {path && <button type="button" onClick={() => setPath("")} className="min-h-10 underline">Remove</button>}
      </div>
      {status && <p role="status" className="text-sm">{status}</p>}
    </div>
  );
}

const SECTION_LABELS: Record<string, string> = { hero: "Hero cover", collections: "Collections", new_arrivals: "New arrivals", archive: "The archive (3D rail)", spotlight: "One-of-one spotlight", story: "Brand story", trending: "Most saved", categories: "Categories", newsletter: "Newsletter sign-up" };

export function SectionsField({ initial }: { initial: string[] }) {
  const all = Object.keys(SECTION_LABELS);
  const [order, setOrder] = useState([...initial, ...all.filter((s) => !initial.includes(s))]);
  const [on, setOn] = useState(new Set(initial));
  const move = (i: number, d: number) => setOrder((o) => { const n = [...o]; [n[i], n[i + d]] = [n[i + d], n[i]]; return n; });
  return (
    <fieldset className="flex flex-col gap-1">
      <legend className="pb-1">Homepage sections, top to bottom</legend>
      <input type="hidden" name="sections" value={order.filter((s) => on.has(s)).join(",")} />
      {order.map((s, i) => (
        <div key={s} className="flex items-center gap-2">
          <label className="flex min-h-9 flex-1 items-center gap-2">
            <input type="checkbox" checked={on.has(s)} onChange={(e) => setOn((cur) => { const n = new Set(cur); if (e.target.checked) n.add(s); else n.delete(s); return n; })} />
            {SECTION_LABELS[s]}
          </label>
          <button type="button" disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move ${SECTION_LABELS[s]} up`} className="min-h-9 px-2 disabled:opacity-30">↑</button>
          <button type="button" disabled={i === order.length - 1} onClick={() => move(i, 1)} aria-label={`Move ${SECTION_LABELS[s]} down`} className="min-h-9 px-2 disabled:opacity-30">↓</button>
        </div>
      ))}
    </fieldset>
  );
}
