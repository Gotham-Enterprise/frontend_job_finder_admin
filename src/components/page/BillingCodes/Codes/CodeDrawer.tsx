"use client";

import React, { useEffect, useState } from "react";
import Button from "@/components/ui/button/Button";
import Drawer from "@/components/ui/drawer/Drawer";
import ToggleSwitch from "@/components/ui/ToggleSwitch";
import { useUpdateBillingCode } from "@/services/hooks/useBillingCodes";
import type { AdminBillingCode, BillingCodeCurationInput, CptMode } from "@/services/types/billingCodes";

interface CodeDrawerProps {
  code: AdminBillingCode | null;
  cptMode?: CptMode;
  canEdit: boolean;
  onClose: () => void;
}

const PROFESSIONS = ["LCSW", "LMFT", "LPC/LMHC", "Psychologist", "Psychiatrist", "PMHNP", "PA"];

const toLines = (list: string[]) => list.join("\n");
const fromLines = (text: string) => text.split("\n").map((s) => s.trim()).filter(Boolean);
const toCsv = (list: string[]) => list.join(", ");
const fromCsv = (text: string) => text.split(",").map((s) => s.trim()).filter(Boolean);

const field = "mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100";
const label = "block text-sm font-medium text-gray-700 dark:text-gray-300";

const CodeDrawer: React.FC<CodeDrawerProps> = ({ code, cptMode, canEdit, onClose }) => {
  const update = useUpdateBillingCode();
  const [form, setForm] = useState({
    hidden: false,
    featured: false,
    shortTitle: "",
    category: "",
    specialties: "",
    professions: [] as string[],
    timeMinutes: "",
    tags: "",
    notes: "",
    relatedCodes: "",
    inHouseDescription: "",
  });

  useEffect(() => {
    if (!code) return;
    setForm({
      hidden: code.hidden,
      featured: code.featured,
      shortTitle: code.shortTitle || "",
      category: code.category || "",
      specialties: toCsv(code.specialties),
      professions: code.professions,
      timeMinutes: code.timeMinutes || "",
      tags: toCsv(code.tags),
      notes: toLines(code.notes),
      relatedCodes: toCsv(code.relatedCodes),
      inHouseDescription: code.descriptions.find((d) => d.source === "in-house" && d.kind === "long")?.text || "",
    });
  }, [code]);

  if (!code) return null;

  const official = code.descriptions.filter((d) => d.source !== "in-house");
  const save = () => {
    const input: BillingCodeCurationInput = {
      hidden: form.hidden,
      featured: form.featured,
      shortTitle: form.shortTitle.trim() || null,
      category: form.category.trim() || null,
      specialties: fromCsv(form.specialties),
      professions: form.professions,
      timeMinutes: form.timeMinutes.trim() || null,
      tags: fromCsv(form.tags),
      notes: fromLines(form.notes),
      relatedCodes: fromCsv(form.relatedCodes).map((c) => c.toUpperCase()),
    };
    if (code.system === "CPT") input.inHouseDescription = form.inHouseDescription.trim() || null;
    update.mutate({ dbId: code.dbId, input }, { onSuccess: onClose });
  };

  return (
    <Drawer isOpen onClose={onClose} title={`${code.typeLabel} ${code.code}`} width="lg">
      <div className="space-y-6 px-6 py-5">
        <section className="space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-full bg-gray-100 px-2 py-1 text-gray-700 dark:bg-gray-800 dark:text-gray-300">{code.system}</span>
            <span className={`rounded-full px-2 py-1 ${code.status === "ended" ? "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300" : "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300"}`}>
              {code.status === "ended" ? `Ended ${code.endedAt ? new Date(code.endedAt).toLocaleDateString() : ""}` : "Active"}
            </span>
            {code.replacementCode && <span className="text-gray-500">Replaced by {code.replacementCode}</span>}
            {code.chapter && <span className="text-gray-500">{code.chapter.title}{code.sectionKey ? ` › ${code.sectionKey}` : ""}</span>}
          </div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{code.shortTitle || code.description || "No title yet"}</h3>
          {official.length > 0 ? (
            <dl className="space-y-1 text-sm">
              {official.map((d) => (
                <div key={`${d.source}-${d.kind}`}>
                  <dt className="text-xs uppercase tracking-wide text-gray-500">{d.source} · {d.kind}</dt>
                  <dd className="text-gray-700 dark:text-gray-300">{d.text}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="text-sm text-gray-500">
              No official descriptor stored.{" "}
              {code.system === "CPT" ? "CPT text is AMA copyright; add our own wording below or wait for an AMA import." : "Import the source file to fill it."}
            </p>
          )}
          {code.rvu && (
            <p className="text-xs text-gray-500">
              wRVU {code.rvu.work.toFixed(2)} · total {code.rvu.total.toFixed(2)}
              {code.medicareNational ? ` · Medicare national $${code.medicareNational[2].toFixed(2)}` : ""}
              {code.rateStatus ? ` · status ${code.rateStatus}` : ""}
            </p>
          )}
        </section>

        {code.icdNotes && Object.keys(code.icdNotes).length > 0 && (
          <section className="space-y-2 text-sm">
            {Object.entries(code.icdNotes).map(([kind, notes]) => (
              <div key={kind}>
                <p className="text-xs uppercase tracking-wide text-gray-500">{kind}</p>
                <ul className="list-disc pl-5 text-gray-700 dark:text-gray-300">
                  {notes.map((n) => (
                    <li key={n}>{n}</li>
                  ))}
                </ul>
              </div>
            ))}
          </section>
        )}

        <section className="space-y-4 border-t border-gray-200 pt-4 dark:border-gray-800">
          <h4 className="text-sm font-semibold text-gray-900 dark:text-white">Curation (behavioral-health catalog)</h4>
          <div className="flex flex-wrap gap-6">
            <ToggleSwitch id="featured" label="Featured in the curated catalog" checked={form.featured} onChange={(v) => setForm({ ...form, featured: v })} disabled={!canEdit} />
            <ToggleSwitch id="hidden" label="Hidden from the public site" checked={form.hidden} onChange={(v) => setForm({ ...form, hidden: v })} disabled={!canEdit} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className={label}>
              Short title
              <input className={field} value={form.shortTitle} onChange={(e) => setForm({ ...form, shortTitle: e.target.value })} disabled={!canEdit} maxLength={200} />
            </label>
            <label className={label}>
              Category
              <input className={field} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} disabled={!canEdit} placeholder="Psychotherapy" />
            </label>
            <label className={label}>
              Specialties (comma separated)
              <input className={field} value={form.specialties} onChange={(e) => setForm({ ...form, specialties: e.target.value })} disabled={!canEdit} />
            </label>
            <label className={label}>
              Typical time
              <input className={field} value={form.timeMinutes} onChange={(e) => setForm({ ...form, timeMinutes: e.target.value })} disabled={!canEdit} placeholder="Typically 60–90" />
            </label>
            <label className={label}>
              Tags (comma separated)
              <input className={field} value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} disabled={!canEdit} />
            </label>
            <label className={label}>
              Related codes (comma separated)
              <input className={field} value={form.relatedCodes} onChange={(e) => setForm({ ...form, relatedCodes: e.target.value })} disabled={!canEdit} placeholder="90792, 90785" />
            </label>
          </div>
          <fieldset>
            <legend className={label}>Who typically bills this</legend>
            <div className="mt-2 flex flex-wrap gap-3">
              {PROFESSIONS.map((p) => (
                <label key={p} className="inline-flex items-center gap-1.5 text-sm text-gray-700 dark:text-gray-300">
                  <input
                    type="checkbox"
                    checked={form.professions.includes(p)}
                    disabled={!canEdit}
                    onChange={(e) =>
                      setForm({ ...form, professions: e.target.checked ? [...form.professions, p] : form.professions.filter((x) => x !== p) })
                    }
                  />
                  {p}
                </label>
              ))}
            </div>
          </fieldset>
          <label className={label}>
            Clinical and billing notes (one per line)
            <textarea className={field} rows={4} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} disabled={!canEdit} />
          </label>
          {code.system === "CPT" && (
            <label className={label}>
              Our plain-language description
              <textarea className={field} rows={3} value={form.inHouseDescription} onChange={(e) => setForm({ ...form, inHouseDescription: e.target.value })} disabled={!canEdit} maxLength={2000} />
              <span className="mt-1 block text-xs text-gray-500">
                Our own wording, never the AMA descriptor. Shown on the public site only while CPT mode is &quot;In-house&quot;
                {cptMode && cptMode !== "IN_HOUSE" ? ` (currently ${cptMode === "AMA" ? "AMA" : "hidden"})` : ""}.
              </span>
            </label>
          )}
        </section>

        <div className="flex justify-end gap-2 border-t border-gray-200 pt-4 dark:border-gray-800">
          <Button variant="outline" onClick={onClose} disabled={update.isPending}>
            Close
          </Button>
          {canEdit && (
            <Button onClick={save} disabled={update.isPending}>
              {update.isPending ? "Saving…" : "Save changes"}
            </Button>
          )}
        </div>
      </div>
    </Drawer>
  );
};

export default CodeDrawer;
