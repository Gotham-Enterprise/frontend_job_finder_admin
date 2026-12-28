"use client";

import React, { useEffect, useState } from "react";
import { format } from "date-fns";
import { BellRing, Loader2, Mail, MapPin, Plus, Send, Trash2 } from "lucide-react";
import Button from "@/components/ui/button/Button";
import Drawer from "@/components/ui/drawer/Drawer";
import ToggleSwitch from "@/components/ui/ToggleSwitch";
import SelectCity from "@/components/molecules/SelectCity";
import { US_STATE_CODE_TO_NAME } from "@/lib/useStatesCities";
import {
  useAddJobInventoryRecipient,
  useAddJobInventoryWatchedCity,
  useJobInventoryAlertSettings,
  useRemoveJobInventoryRecipient,
  useSendJobInventoryTestEmail,
  useUnwatchAllCitiesInState,
  useUpdateJobInventoryAlertSettings,
  useWatchAllCitiesInState,
} from "@/services/hooks/useJobInventory";

const STATE_OPTIONS = Object.entries(US_STATE_CODE_TO_NAME)
  .map(([code, name]) => ({ code, name }))
  .sort((a, b) => a.name.localeCompare(b.name));

const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

const when = (iso: string | null) => (iso ? format(new Date(iso), "MMM d, yyyy 'at' h:mm a") : "Never");

const inputClass =
  "w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary dark:border-gray-700 dark:bg-gray-900 dark:text-white";

function Section({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <div>
        <h3 className="text-sm font-semibold text-gray-900 dark:text-white">{title}</h3>
        <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">{description}</p>
      </div>
      {children}
    </section>
  );
}

const AlertSettingsDrawer: React.FC<{ open: boolean; onClose: () => void }> = ({ open, onClose }) => {
  const { data: settings, isPending, error } = useJobInventoryAlertSettings();
  const update = useUpdateJobInventoryAlertSettings();
  const addRecipient = useAddJobInventoryRecipient();
  const removeRecipient = useRemoveJobInventoryRecipient();
  const addCity = useAddJobInventoryWatchedCity();
  const watchAllInState = useWatchAllCitiesInState();
  const unwatchAllInState = useUnwatchAllCitiesInState();
  const testEmail = useSendJobInventoryTestEmail();

  const [isEnabled, setIsEnabled] = useState(false);
  const [weekly, setWeekly] = useState(true);
  const [watchAll, setWatchAll] = useState(false);
  const [threshold, setThreshold] = useState("50");
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState("");
  const [stateCode, setStateCode] = useState("");
  const [city, setCity] = useState("");

  // Reset the form when the saved values change. Keyed on the values themselves:
  // adding a recipient or city refetches the settings and must not discard unsaved edits here.
  const savedEnabled = settings?.isEnabled;
  const savedWeekly = settings?.weeklySummaryEnabled;
  const savedWatchAll = settings?.watchAllCities;
  const savedThreshold = settings?.threshold;
  useEffect(() => {
    if (
      savedEnabled === undefined ||
      savedWeekly === undefined ||
      savedWatchAll === undefined ||
      savedThreshold === undefined
    ) {
      return;
    }
    setIsEnabled(savedEnabled);
    setWeekly(savedWeekly);
    setWatchAll(savedWatchAll);
    setThreshold(String(savedThreshold));
  }, [savedEnabled, savedWeekly, savedWatchAll, savedThreshold]);

  const thresholdNumber = Number(threshold);
  const thresholdValid = /^\d+$/.test(threshold.trim()) && thresholdNumber >= 1 && thresholdNumber <= 100000;
  const dirty =
    !!settings &&
    (isEnabled !== settings.isEnabled ||
      weekly !== settings.weeklySummaryEnabled ||
      watchAll !== settings.watchAllCities ||
      thresholdNumber !== settings.threshold);

  const watchedStates = settings?.watchedStates ?? [];
  const watchedTotal = watchedStates.reduce((sum, w) => sum + w.count, 0);

  const handleAddRecipient = () => {
    const value = email.trim();
    if (!isEmail(value)) {
      setEmailError("Enter a valid email address.");
      return;
    }
    setEmailError("");
    addRecipient.mutate(value, { onSuccess: () => setEmail("") });
  };

  const handleAddCity = () => {
    if (!stateCode || !city.trim()) return;
    addCity.mutate({ state: stateCode, city: city.trim() }, { onSuccess: () => setCity("") });
  };

  const recipients = settings?.recipients ?? [];
  const enabledWithoutRecipients = isEnabled && recipients.length === 0;

  return (
    <Drawer isOpen={open} onClose={onClose} title="Low-inventory alert settings" width="lg">
      {isPending ? (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-gray-500 dark:text-gray-400">
          <Loader2 className="h-5 w-5 animate-spin" /> Loading settings…
        </div>
      ) : error || !settings ? (
        <div className="m-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-800 dark:bg-red-900/20 dark:text-red-300">
          Could not load the alert settings.
        </div>
      ) : (
        <div className="space-y-8 px-6 py-5">
          <Section
            title="Email alert"
            description="Checked once a day at 7:00 AM Eastern. A location is emailed about on the day it drops below the threshold, then stays quiet until it has recovered and drops again."
          >
            <div className="space-y-4 rounded-lg border border-gray-200 p-4 dark:border-gray-700">
              <ToggleSwitch id="job-inventory-alert-enabled" checked={isEnabled} onChange={setIsEnabled} label="Send email alerts" />
              {enabledWithoutRecipients && (
                <p className="text-xs text-amber-700 dark:text-amber-400">
                  No recipients yet. Add at least one below, or no email can be sent.
                </p>
              )}

              <div>
                <label htmlFor="job-inventory-threshold" className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Threshold (active jobs)
                </label>
                <input
                  id="job-inventory-threshold"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={100000}
                  value={threshold}
                  onChange={(e) => setThreshold(e.target.value)}
                  className={`${inputClass} max-w-[10rem] ${thresholdValid ? "" : "border-red-400 dark:border-red-500"}`}
                />
                <p className={`mt-1 text-xs ${thresholdValid ? "text-gray-500 dark:text-gray-400" : "text-red-500"}`}>
                  {thresholdValid
                    ? `A location is low when it has fewer than ${thresholdNumber.toLocaleString()} active jobs.`
                    : "Enter a whole number from 1 to 100,000."}
                </p>
              </div>

              <div>
                <ToggleSwitch id="job-inventory-weekly" checked={weekly} onChange={setWeekly} label="Weekly summary" />
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Every Monday, also list all locations that are still below the threshold.
                </p>
              </div>

              <div>
                <ToggleSwitch id="job-inventory-watch-all" checked={watchAll} onChange={setWatchAll} label="Watch all cities" />
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Watch every city in every state, including cities with no active jobs, without adding them one by
                  one. The first email after switching this on reports every city below the threshold; the email shows
                  the first 100 and the rest are on this page.
                </p>
              </div>

              <div className="flex justify-end">
                <Button
                  type="button"
                  onClick={() =>
                    update.mutate({
                      isEnabled,
                      weeklySummaryEnabled: weekly,
                      watchAllCities: watchAll,
                      threshold: thresholdNumber,
                    })
                  }
                  disabled={!dirty || !thresholdValid || update.isPending}
                >
                  {update.isPending ? "Saving…" : "Save settings"}
                </Button>
              </div>
            </div>
          </Section>

          <Section title="Recipients" description="Each address receives the alert and the weekly summary.">
            <div className="flex gap-2">
              <div className="flex-1">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setEmailError("");
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddRecipient();
                    }
                  }}
                  placeholder="email@example.com"
                  aria-label="Recipient email address"
                  className={`${inputClass} ${emailError ? "border-red-400 dark:border-red-500" : ""}`}
                />
                {emailError && <p className="mt-1 text-xs text-red-500">{emailError}</p>}
              </div>
              <Button type="button" onClick={handleAddRecipient} disabled={addRecipient.isPending} startIcon={<Plus className="h-4 w-4" />}>
                Add
              </Button>
            </div>

            {recipients.length === 0 ? (
              <div className="rounded-lg border border-dashed border-gray-300 px-4 py-6 text-center dark:border-gray-700">
                <Mail className="mx-auto mb-2 h-7 w-7 text-gray-300 dark:text-gray-600" />
                <p className="text-sm text-gray-500 dark:text-gray-400">No recipients yet.</p>
              </div>
            ) : (
              <ul className="divide-y divide-gray-100 rounded-lg border border-gray-200 dark:divide-gray-800 dark:border-gray-700">
                {recipients.map((r) => {
                  const removing = removeRecipient.isPending && removeRecipient.variables === r.id;
                  return (
                    <li key={r.id} className="flex items-center justify-between px-4 py-2.5">
                      <span className="flex min-w-0 items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                        <Mail className="h-4 w-4 shrink-0 text-gray-400" />
                        <span className="truncate">{r.email}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => removeRecipient.mutate(r.id)}
                        disabled={removing}
                        aria-label={`Remove ${r.email}`}
                        className="ml-3 shrink-0 rounded p-1 text-gray-400 transition-colors hover:bg-red-50 hover:text-red-500 disabled:opacity-50 dark:hover:bg-red-900/20"
                      >
                        {removing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-gray-500 dark:text-gray-400">
                The test email lists every watched location that is below the threshold right now.
              </p>
              <Button
                type="button"
                variant="outline"
                onClick={() => testEmail.mutate()}
                disabled={recipients.length === 0 || testEmail.isPending}
                startIcon={testEmail.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              >
                Send test email
              </Button>
            </div>
          </Section>

          <Section
            title="Watched cities"
            description={
              settings.watchAllCities
                ? "“Watch all cities” is on, so every city is already watched. This list is used again when it is switched off."
                : "Every US state is watched automatically. A city triggers an alert only when it is watched. Add one city, or every city of a state, here or from the table."
            }
          >
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,12rem)_minmax(0,1fr)_auto]">
              <select
                value={stateCode}
                onChange={(e) => {
                  setStateCode(e.target.value);
                  setCity("");
                }}
                aria-label="State"
                className={`${inputClass} h-11`}
              >
                <option value="">Select state</option>
                {STATE_OPTIONS.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.name}
                  </option>
                ))}
              </select>
              <SelectCity value={city} stateValue={stateCode} onChange={setCity} />
              <Button
                type="button"
                onClick={handleAddCity}
                disabled={!stateCode || !city.trim() || addCity.isPending}
                startIcon={<Plus className="h-4 w-4" />}
                className="h-11"
              >
                Watch
              </Button>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {stateCode
                  ? `Or watch every city in ${US_STATE_CODE_TO_NAME[stateCode]}, including ones with no active jobs.`
                  : "Select a state to watch all of its cities at once."}
              </p>
              <Button
                type="button"
                variant="outline"
                onClick={() => watchAllInState.mutate(stateCode)}
                disabled={!stateCode || watchAllInState.isPending}
                startIcon={
                  watchAllInState.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <BellRing className="h-4 w-4" />
                }
              >
                {stateCode ? `Watch all cities in ${stateCode}` : "Watch all cities in state"}
              </Button>
            </div>

            {watchedStates.length === 0 ? (
              <div className="rounded-lg border border-dashed border-gray-300 px-4 py-6 text-center dark:border-gray-700">
                <MapPin className="mx-auto mb-2 h-7 w-7 text-gray-300 dark:text-gray-600" />
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {settings.watchAllCities ? "No cities on the list." : "No cities watched. Only states trigger alerts."}
                </p>
              </div>
            ) : (
              <>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {watchedTotal.toLocaleString()} {watchedTotal === 1 ? "city" : "cities"} watched in {watchedStates.length}{" "}
                  {watchedStates.length === 1 ? "state" : "states"}. To remove a single city, expand its state in the table.
                </p>
                <ul className="max-h-64 divide-y divide-gray-100 overflow-y-auto rounded-lg border border-gray-200 dark:divide-gray-800 dark:border-gray-700">
                  {watchedStates.map((w) => {
                    const removing = unwatchAllInState.isPending && unwatchAllInState.variables === w.stateAbbr;
                    return (
                      <li key={w.stateAbbr} className="flex items-center justify-between px-4 py-2.5">
                        <span className="flex min-w-0 items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                          <MapPin className="h-4 w-4 shrink-0 text-gray-400" />
                          <span className="truncate">
                            {US_STATE_CODE_TO_NAME[w.stateAbbr] ?? w.stateAbbr}
                            <span className="ml-2 text-xs text-gray-500 dark:text-gray-400">
                              {w.count.toLocaleString()} {w.count === 1 ? "city" : "cities"}
                            </span>
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={() => unwatchAllInState.mutate(w.stateAbbr)}
                          disabled={removing}
                          className="ml-3 inline-flex shrink-0 items-center gap-1 rounded px-2 py-1 text-xs font-medium text-gray-500 transition-colors hover:bg-red-50 hover:text-red-600 disabled:opacity-50 dark:hover:bg-red-900/20"
                        >
                          {removing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                          Unwatch all
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
          </Section>

          <Section title="Activity" description="When the daily check last ran and last emailed.">
            <dl className="grid grid-cols-1 gap-3 rounded-lg border border-gray-200 p-4 text-sm sm:grid-cols-3 dark:border-gray-700">
              {[
                ["Last check", settings.lastCheckedAt],
                ["Last alert email", settings.lastAlertSentAt],
                ["Last weekly summary", settings.lastWeeklySummaryAt],
              ].map(([label, value]) => (
                <div key={label as string}>
                  <dt className="text-xs text-gray-500 dark:text-gray-400">{label}</dt>
                  <dd className="mt-0.5 text-gray-900 dark:text-gray-100">{when(value as string | null)}</dd>
                </div>
              ))}
            </dl>
          </Section>

          <div className="flex justify-end border-t border-gray-200 pt-4 dark:border-gray-800">
            <Button type="button" variant="outline" onClick={onClose}>
              Close
            </Button>
          </div>
        </div>
      )}
    </Drawer>
  );
};

export default AlertSettingsDrawer;
