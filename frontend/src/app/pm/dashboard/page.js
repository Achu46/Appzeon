"use client";

import ProtectedRoute from "@/components/ProtectedRoute";
import AppShell from "@/components/AppShell";
import DashboardView from "@/components/DashboardView";

export default function PmDashboardPage() {
  return (
    <ProtectedRoute allowedRoles={["Project Manager"]}>
      {(user) => (
        <AppShell user={user} title="Project Manager Dashboard" breadcrumb="Overview / Project Manager">
          <DashboardView
            endpoint="/api/dashboards/pm"
            subtitle="Overview of projects you manage and team task progress."
          />
        </AppShell>
      )}
    </ProtectedRoute>
  );
}
