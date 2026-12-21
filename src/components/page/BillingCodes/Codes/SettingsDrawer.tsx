"use client";

import React, { useEffect, useState } from "react";
import Button from "@/components/ui/button/Button";
import Drawer from "@/components/ui/drawer/Drawer";
import { useBillingSettings, useUpdateBillingSettings } from "@/services/hooks/useBillingCodes";
import type { BillingCodeSystem, CptMode } from "@/services/types/billingCodes";

const CPT_MODES: { value: CptMode; label: string; help: string }[] = [
  { value: "HIDDEN", label: "Hidden", help: "CPT codes and the CPT tab are not shown on the public site. Default until a decision on CPT text." },
  { value: "IN_HOUSE", label: "In-house wording", help: "Show CPT codes with our own plain-language descriptions (edited per code). Codes without in-house text stay hidden." },
  { value: "AMA", label: "AMA licensed", help: "Show official CPT descriptors from an AMA import. Requires a production license and royalty reporting." },
];

const SYSTEMS: { value: BillingCodeSystem; label: string }[] = [
  { value: "ICD10CM", label: "ICD-10-CM" },
  { value: "HCPCS", label: "HCPCS Level II" },
  { value: "CPT", label: "CPT" },
];

const SettingsDrawer: React.FC<{ open: boolean; canEdit: boolean; onClose: () => void }> = ({ open, canEdit, onClose }) => {
  const { data } = useBillingSettings();
  const update = useUpdateBillingSettings();
  const [cptMode, setCptMode] = useState<CptMode>("HIDDEN");
  const [visible, setVisible] = useState<BillingCodeSystem[]>(["ICD10CM", "HCPCS"]);
  const [disclaimer, setDisclaimer] = useState("");

  useEffect(() => {
    if (!data) return;
    setCptMode(data.cptMode);
    setVisible(data.visibleSystems);
    setDisclaimer(data.disclaimer || "");
  }, [data]);

  if (!open) return null;

  return (
    <Drawer isOpen onClose={onClose} title="Public library settings" width="md">
      <div className="space-y-6 px-6 py-5">
        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold text-gray-900 dark:text-white">CPT descriptions</legend>
          {CPT_MODES.map((m) => (
            <label key={m.value} className="flex items-start gap-3 rounded-lg border border-gray-200 p-3 text-sm dark:border-gray-800">
              <input type="radio" name="cptMode" value={m.value} checked={cptMode === m.value} onChange={() => setCptMode(m.value)} disabled={!canEdit} className="mt-1" />
              <span>
                <span className="font-medium text-gray-900 dark:text-white">{m.label}</span>
                <span className="block text-xs text-gray-500 dark:text-gray-400">{m.help}</span>
              </span>
            </label>
          ))}
        </fieldset>

        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold text-gray-900 dark:text-white">Code systems shown publicly</legend>
          {SYSTEMS.map((s) => (
            <label key={s.value} className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
              <input
                type="checkbox"
                checked={visible.includes(s.value)}
                disabled={!canEdit}
                onChange={(e) => setVisible(e.target.checked ? [...visible, s.value] : visible.filter((v) => v !== s.value))}
              />
              {s.label}
              {s.value === "CPT" && cptMode === "HIDDEN" && <span className="text-xs text-gray-400">(hidden by CPT mode)</span>}
            </label>
          ))}
        </fieldset>

        <label className="block text-sm">
          <span className="font-semibold text-gray-900 dark:text-white">Disclaimer</span>
          <textarea
            className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
            rows={4}
            value={disclaimer}
            onChange={(e) => setDisclaimer(e.target.value)}
            disabled={!canEdit}
            placeholder="Leave empty for the standard wording."
            maxLength={1000}
          />
        </label>

        <div className="flex justify-end gap-2 border-t border-gray-200 pt-4 dark:border-gray-800">
          <Button variant="outline" onClick={onClose} disabled={update.isPending}>
            Close
          </Button>
          {canEdit && (
            <Button
              onClick={() => update.mutate({ cptMode, visibleSystems: visible, disclaimer: disclaimer.trim() || null }, { onSuccess: onClose })}
              disabled={update.isPending}
            >
              {update.isPending ? "Saving…" : "Save settings"}
            </Button>
          )}
        </div>
      </div>
    </Drawer>
  );
};

export default SettingsDrawer;
