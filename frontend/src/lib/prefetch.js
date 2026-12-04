import api from "./api";

export function getDashboardEndpoint(role) {
  if (role === "Admin") return "/api/dashboards/admin";
  if (role === "Project Manager") return "/api/dashboards/pm";
  return "/api/dashboards/developer";
}

export function prefetchWorkspaceData(queryClient, role) {
  if (!queryClient || !role) return;

  const dashEndpoint = getDashboardEndpoint(role);
  queryClient.prefetchQuery({
    queryKey: ["dashboard", dashEndpoint],
    queryFn: () => api.get(dashEndpoint).then((r) => r.data),
    staleTime: 30 * 1000,
  });

  queryClient.prefetchQuery({
    queryKey: [
      "tasks",
      {
        page: 1,
        search: "",
        status: "",
        priority: "",
        project_id: "",
        overdue: false,
        sortOrder: "asc",
      },
    ],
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
      queryKey: ["projects", { page: 1, search: "", status: "" }],
      queryFn: () =>
        api.get("/api/projects", { params: { page: 1, page_size: 10 } }).then((r) => r.data),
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
      queryKey: [
        "tasks",
        {
          page: 1,
          search: "",
          status: "",
          priority: "",
          project_id: "",
          overdue: false,
          sortOrder: "asc",
        },
      ],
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
      queryKey: ["projects", { page: 1, search: "", status: "" }],
      queryFn: () =>
        api.get("/api/projects", { params: { page: 1, page_size: 10 } }).then((r) => r.data),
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
