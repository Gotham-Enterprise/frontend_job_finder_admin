"use client";

import React from "react";
import OverviewCards from "./OverviewCards";
import UsersTable from "./UsersTable";

const PatientReferrals: React.FC = () => (
  <div className="space-y-6">
    <div>
      <h1 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">Patient Referrals</h1>
      <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
        Who joined Patient Referrals, when they were last active, and how they use it. Patient information is never shown here.
      </p>
    </div>
    <OverviewCards />
    <UsersTable />
  </div>
);

export default PatientReferrals;
