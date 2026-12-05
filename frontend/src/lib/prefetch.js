import api from "./api";

export function getDashboardEndpoint(role) {
  if (role === "Admin") return "/api/dashboards/admin";
  if (role === "Project Manager") return "/api/dashboards/pm";
  return "/api/dashboards/developer";
}

const DEFAULT_TASKS_KEY = [
  "tasks",
  {
    page: 1,
    pageSize: 10,
    search: "",
    status: "",
    priority: "",
    project_id: "",
    assigned_to: "",
    overdue: false,
    sortBy: "due_date",
    sortOrder: "asc",
  },
];

const DEFAULT_PROJECTS_KEY = [
  "projects",
  {
    page: 1,
    pageSize: 10,
    search: "",
    status: "",
    managerId: "",
    sortBy: "created_at",
    sortOrder: "desc",
  },
];

export function prefetchWorkspaceData(queryClient, role) {
  if (!queryClient || !role) return;

  const dashEndpoint = getDashboardEndpoint(role);
  queryClient.prefetchQuery({
    queryKey: ["dashboard", dashEndpoint],
    queryFn: () => api.get(dashEndpoint).then((r) => r.data),
    staleTime: 30 * 1000,
  });

  queryClient.prefetchQuery({
    queryKey: DEFAULT_TASKS_KEY,
    queryFn: () =>
      api
        .get("/api/tasks", {
          params: { page: 1, page_size: 10, sort_by: "due_date", sort_order: "asc" },
        })
        .then((r) => r.data),
    staleTime: 30 * 1000,
  });

  if (role === "Admin" || role === "Project Manager") {
    queryClient.prefetchQuery({
      queryKey: DEFAULT_PROJECTS_KEY,
      queryFn: () =>
        api
          .get("/api/projects", {
            params: { page: 1, page_size: 10, sort_by: "created_at", sort_order: "desc" },
          })
          .then((r) => r.data),
      staleTime: 30 * 1000,
    });
  }

  if (role === "Admin") {
    queryClient.prefetchQuery({
      queryKey: ["users", "list", { page: 1, search: "", role: "" }],
      queryFn: () =>
        api.get("/api/users", { params: { page: 1, page_size: 10 } }).then((r) => r.data),
      staleTime: 30 * 1000,
    });
  }
}

export function prefetchForHref(queryClient, href, role) {
  if (!queryClient || !href) return;

  if (href.includes("/dashboard")) {
    const dashEndpoint = getDashboardEndpoint(role);
    queryClient.prefetchQuery({
      queryKey: ["dashboard", dashEndpoint],
      queryFn: () => api.get(dashEndpoint).then((r) => r.data),
      staleTime: 30 * 1000,
    });
  } else if (href === "/tasks") {
    queryClient.prefetchQuery({
      queryKey: DEFAULT_TASKS_KEY,
      queryFn: () =>
        api
          .get("/api/tasks", {
            params: { page: 1, page_size: 10, sort_by: "due_date", sort_order: "asc" },
          })
          .then((r) => r.data),
      staleTime: 30 * 1000,
    });
  } else if (href === "/projects") {
    queryClient.prefetchQuery({
      queryKey: DEFAULT_PROJECTS_KEY,
      queryFn: () =>
        api
          .get("/api/projects", {
            params: { page: 1, page_size: 10, sort_by: "created_at", sort_order: "desc" },
          })
          .then((r) => r.data),
      staleTime: 30 * 1000,
    });
  } else if (href === "/admin/users") {
    queryClient.prefetchQuery({
      queryKey: ["users", "list", { page: 1, search: "", role: "" }],
      queryFn: () =>
        api.get("/api/users", { params: { page: 1, page_size: 10 } }).then((r) => r.data),
      staleTime: 30 * 1000,
    });
  }
}
