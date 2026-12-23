import { TimeIcon } from "@/icons";
import { formatDateTimeEST } from "@/services/utils/dateUtils";

interface DateTimeESTProps {
  value?: string | null;
  /** Shown when there is no date to display */
  emptyLabel: string;
}

/** Date over time in US Eastern, the way admin tables show timestamps. */
const DateTimeEST = ({ value, emptyLabel }: DateTimeESTProps) => {
  if (!value) {
    return <span className="text-gray-400 dark:text-gray-500 italic">{emptyLabel}</span>;
  }

  const formatted = formatDateTimeEST(value, emptyLabel);
  if (typeof formatted === "string") {
    return <p className="text-sm text-gray-900 dark:text-white">{formatted}</p>;
  }

  return (
    <div className="text-sm text-gray-900 dark:text-white">
      <div>{formatted.date}</div>
      <div className="flex items-center mt-1">
        <TimeIcon className="mr-1" />
        <span>{formatted.time}</span>
      </div>
    </div>
  );
};

export default DateTimeEST;
