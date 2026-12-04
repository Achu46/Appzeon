"use client";

import ProtectedRoute from "@/components/ProtectedRoute";
import AppShell from "@/components/AppShell";
import DashboardView from "@/components/DashboardView";

export default function AdminDashboardPage() {
  return (
    <ProtectedRoute allowedRoles={["Admin"]}>
      {(user) => (
        <AppShell user={user} title="Admin Dashboard" breadcrumb="Overview / Admin">
          <DashboardView
            endpoint="/api/dashboards/admin"
            subtitle="Global overview across all projects, teams, and tasks."
          />
        </AppShell>
      )}
    </ProtectedRoute>
  );
}
