import React from "react";
import { Eye, EyeOff } from "lucide-react";
import StatusBadge from "./StatusBadge";

interface VisibilityBadgeProps {
  /** True when the profile is hidden from the Find a Supervisor app. */
  hidden: boolean;
  /** Why it is hidden (e.g. "Pending approval"); shown under the badge. */
  reason?: string;
  className?: string;
}

const VisibilityBadge: React.FC<VisibilityBadgeProps> = ({
  hidden,
  reason,
  className = "",
}) => {
  return (
    <div className="inline-flex flex-col items-start gap-0.5">
      <StatusBadge tone={hidden ? "light" : "dark"} className={className}>
        {hidden ? (
          <>
            <EyeOff size={12} className="shrink-0" /> Hidden
          </>
        ) : (
          <>
            <Eye size={12} className="shrink-0" /> Shown
          </>
        )}
      </StatusBadge>
      {hidden && reason ? (
        <span className="text-[11px] leading-tight text-gray-500 dark:text-gray-400">{reason}</span>
      ) : null}
    </div>
  );
};

export default VisibilityBadge;
