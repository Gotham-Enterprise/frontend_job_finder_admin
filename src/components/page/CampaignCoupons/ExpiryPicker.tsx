import { useEffect, useRef } from "react";
import flatpickr from "flatpickr";
import "flatpickr/dist/flatpickr.css";

type Props = {
  /** "YYYY-MM-DD", or "" for no expiry. */
  value: string;
  onChange: (value: string) => void;
  className: string;
};

/** A calendar for the coupon's last day. Past days cannot be picked; it can be cleared again. */
export default function ExpiryPicker({ value, onChange, className }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const picker = useRef<flatpickr.Instance | null>(null);

  useEffect(() => {
    if (!inputRef.current) return;
    const instance = flatpickr(inputRef.current, {
      dateFormat: "M j, Y",
      minDate: "today",
      disableMobile: true,
      onReady: (_dates, _text, ready) => ready.calendarContainer.classList.add("coupon-expiry-calendar"),
      onChange: ([date]) => onChange(date ? flatpickr.formatDate(date, "Y-m-d") : ""),
    });
    picker.current = instance;
    return () => instance.destroy();
  }, [onChange]);

  useEffect(() => {
    if (!value) picker.current?.clear(false);
  }, [value]);

  return (
    <span className="relative block">
      <input ref={inputRef} placeholder="No expiry" readOnly className={`${className} cursor-pointer pr-14`} />
      {value && (
        <button
          type="button"
          onClick={(event) => {
            event.preventDefault();
            onChange("");
          }}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-gray-500 hover:text-gray-800"
        >
          Clear
        </button>
      )}
    </span>
  );
}
