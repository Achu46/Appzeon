"use client";

import ProtectedRoute from "@/components/ProtectedRoute";
import AppShell from "@/components/AppShell";
import DashboardView from "@/components/DashboardView";

export default function DeveloperDashboardPage() {
  return (
    <ProtectedRoute allowedRoles={["Developer"]}>
      {(user) => (
        <AppShell user={user} title="Developer Dashboard" breadcrumb="Overview / Developer">
          <DashboardView
            endpoint="/api/dashboards/developer"
            subtitle="Your personal task metrics, deadlines, and completion stats."
          />
        </AppShell>
      )}
    </ProtectedRoute>
  );
}
