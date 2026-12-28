"use client";

import { useState } from "react";
import { autoUpdate, flip, FloatingPortal, offset, shift, useFloating } from "@floating-ui/react";
import { Info } from "lucide-react";

interface InfoTooltipProps {
  text: string;
}

/** Info icon that shows `text` in a tooltip on hover or keyboard focus. */
const InfoTooltip = ({ text }: InfoTooltipProps) => {
  const [open, setOpen] = useState(false);

  const { refs, floatingStyles } = useFloating({
    open,
    placement: "top",
    middleware: [offset(8), flip(), shift({ padding: 12 })],
    whileElementsMounted: open ? autoUpdate : undefined,
  });

  return (
    <>
      <button
        type="button"
        ref={refs.setReference}
        className="inline-flex shrink-0 cursor-help rounded text-gray-400 hover:text-gray-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40 dark:hover:text-gray-300"
        aria-label={text}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
      >
        <Info className="h-3.5 w-3.5" />
      </button>
      {open && (
        <FloatingPortal>
          <div
            ref={refs.setFloating}
            role="tooltip"
            style={floatingStyles}
            className="z-[9999] w-56 rounded-md bg-gray-900 px-2.5 py-2 text-left text-xs font-normal text-white shadow-lg dark:bg-gray-700"
          >
            {text}
          </div>
        </FloatingPortal>
      )}
    </>
  );
};

export default InfoTooltip;
