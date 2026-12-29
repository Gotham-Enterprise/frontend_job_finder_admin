import React from "react";
import Badge from "./Badge";

interface SignupSourceBadgeProps {
  /** Label from the API: an ad platform, campaign, search engine, site, "Direct" or "Not tracked". */
  source: string;
}

/** Where a Find a Supervisor account signed up from; known sources stand out, the rest is muted. */
const SignupSourceBadge: React.FC<SignupSourceBadgeProps> = ({ source }) => {
  if (source === "Direct" || source === "Not tracked") {
    return <span className="text-sm text-gray-400 dark:text-gray-500">{source}</span>;
  }
  return (
    <Badge variant="light" color="info" size="sm">
      {source}
    </Badge>
  );
};

export default SignupSourceBadge;
