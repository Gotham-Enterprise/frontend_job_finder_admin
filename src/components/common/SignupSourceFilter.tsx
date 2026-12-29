import React from "react";
import Label from "../form/Label";
import { useSupervisionSignupSources } from "@/services/hooks/useSupervisionSignupSources";

interface SignupSourceFilterProps {
  value: string | undefined;
  onChange: (source: string | undefined) => void;
}

/** "Source" filter shared by the Find a Supervisor user lists. */
const SignupSourceFilter: React.FC<SignupSourceFilterProps> = ({ value, onChange }) => {
  const { data: sources = [] } = useSupervisionSignupSources();
  // Keep a source restored from the URL selectable even if it's no longer listed.
  const options = value && !sources.includes(value) ? [...sources, value] : sources;

  return (
    <>
      <div>
        <Label>Source</Label>
        <select
          aria-label="Source"
          value={value || ""}
          onChange={(e) => onChange(e.target.value || undefined)}
          className="mt-1 h-11 w-full appearance-none rounded-lg border border-gray-300 px-4 py-2.5 pr-11 text-sm text-gray-800 shadow-theme-xs focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:focus:border-brand-800"
        >
          <option value="">All Sources</option>
          {options.map((source) => (
            <option key={source} value={source}>
              {source}
            </option>
          ))}
        </select>
      </div>

      {value && (
        <button
          type="button"
          onClick={() => onChange(undefined)}
          className="text-xs text-primary hover:underline"
        >
          Clear source filter
        </button>
      )}
    </>
  );
};

export default SignupSourceFilter;
