"use client";

import { memo, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Eye,
  LayoutGrid,
  List,
  ListChecks,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Search,
  Send,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import ProtectedRoute from "@/components/ProtectedRoute";
import AppShell from "@/components/AppShell";
import api, { extractApiError } from "@/lib/api";
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardGridSkeleton,
  ConfirmDialog,
  DataTable,
  EmptyState,
  IconButton,
  Input,
  Modal,
  Pagination,
  Select,
  TableSkeleton,
  Tabs,
} from "@/components/ui";

const TASK_PRIORITIES = ["Low", "Medium", "High", "Critical"];
const TASK_STATUSES = ["Pending", "In Progress", "In Review", "Completed"];

const TaskGridCard = memo(function TaskGridCard({ t, actions }) {
  return (
    <Card
      className={`flex flex-col justify-between space-y-4 hover:shadow-md transition-shadow ${
        t.is_overdue
          ? "border-red-500/40"
          : t.status === "In Progress"
          ? "border-blue-500/40"
          : ""
      }`}
    >
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge label={t.priority} />
            <Badge label={t.status} pulse={t.status === "In Progress"} />
          </div>
          {t.is_overdue ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-red-500/15 border border-red-500/30 px-2 py-0.5 text-[11px] font-semibold text-red-600 dark:text-red-400">
              <AlertTriangle className="h-3 w-3" />
              Overdue
            </span>
          ) : null}
        </div>

        <div>
          <Link
            href={`/tasks/${t.id}`}
            className="text-base font-bold text-foreground hover:text-primary hover:underline line-clamp-2 break-words"
          >
            {t.title}
          </Link>
          <p className="text-xs text-muted mt-1 truncate">
            {t.project_name || `Project #${t.project_id}`}
          </p>
        </div>

        {t.description ? (
          <p className="text-xs text-muted line-clamp-2">{t.description}</p>
        ) : null}
      </div>

      <div className="space-y-3 pt-3 border-t border-border/70">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
          <div className="flex items-center gap-2 min-w-0">
            {t.assignee ? (
              <>
                <Avatar name={t.assignee.name} src={t.assignee.avatar_url} size="xs" />
                <span className="font-medium text-foreground truncate">{t.assignee.name}</span>
              </>
            ) : (
              <span>Unassigned</span>
            )}
          </div>
          <span
            className={`inline-flex items-center gap-1 whitespace-nowrap ${
              t.is_overdue ? "text-red-500 font-semibold" : ""
            }`}
          >
            <Calendar className="h-3.5 w-3.5" />
            {t.due_date || "—"}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">{actions}</div>
      </div>
    </Card>
  );
});

function TasksContent({ currentUser }) {
  const searchParams = useSearchParams();
  const initialProjectId = searchParams.get("project_id") || "";
  const initialSearch = searchParams.get("search") || "";
  const canManageTasks =
    currentUser.role === "Admin" || currentUser.role === "Project Manager";
  const queryClient = useQueryClient();

  const [viewMode, setViewMode] = useState("table");
  const [updatingTaskId, setUpdatingTaskId] = useState(null);

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState(initialSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch);
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [projectFilter, setProjectFilter] = useState(initialProjectId);
  const [assigneeFilter, setAssigneeFilter] = useState("");
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [sortOption, setSortOption] = useState("due_date:asc");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [form, setForm] = useState({
    title: "",
    description: "",
    project_id: "",
    assigned_to: "",
    priority: "Medium",
    status: "Pending",
    start_date: "",
    due_date: "",
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setSearch(initialSearch);
    setDebouncedSearch(initialSearch);
  }, [initialSearch]);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const [sortBy, sortOrder] = sortOption.split(":");

  const tasksQueryKey = useMemo(
    () => [
      "tasks",
      {
        page,
        pageSize,
        search: debouncedSearch,
        status: statusFilter,
        priority: priorityFilter,
        project_id: projectFilter,
        assigned_to: assigneeFilter,
        overdue: overdueOnly,
        sortBy,
        sortOrder,
      },
    ],
    [
      page,
      pageSize,
      debouncedSearch,
      statusFilter,
      priorityFilter,
      projectFilter,
      assigneeFilter,
      overdueOnly,
      sortBy,
      sortOrder,
    ]
  );

  const { data, isLoading } = useQuery({
    queryKey: tasksQueryKey,
    queryFn: async () => {
      const params = {
        page,
        page_size: pageSize,
        sort_by: sortBy,
        sort_order: sortOrder,
      };
      if (debouncedSearch) params.search = debouncedSearch;
      if (statusFilter) params.status = statusFilter;
      if (priorityFilter) params.priority = priorityFilter;
      if (projectFilter) params.project_id = Number(projectFilter);
      if (assigneeFilter) params.assigned_to = Number(assigneeFilter);
      if (overdueOnly) params.overdue = true;
      const res = await api.get("/api/tasks", { params });
      return res.data;
    },
    placeholderData: keepPreviousData,
    staleTime: 30 * 1000,
    refetchInterval: modalOpen || deleteTarget ? false : 20 * 1000,
  });

  const hasActiveFilters = Boolean(
    debouncedSearch ||
      statusFilter ||
      priorityFilter ||
      projectFilter ||
      assigneeFilter ||
      overdueOnly ||
      sortOption !== "due_date:asc"
  );

  const activeFilterCount = [
    statusFilter,
    priorityFilter,
    projectFilter,
    assigneeFilter,
    overdueOnly,
    sortOption !== "due_date:asc",
  ].filter(Boolean).length;

  const resetFilters = () => {
    setPage(1);
    setSearch("");
    setDebouncedSearch("");
    setStatusFilter("");
    setPriorityFilter("");
    setProjectFilter("");
    setAssigneeFilter("");
    setOverdueOnly(false);
    setSortOption("due_date:asc");
  };

  const { data: projectsData } = useQuery({
    queryKey: ["projects", "options"],
    queryFn: () =>
      api.get("/api/projects", { params: { page: 1, page_size: 100 } }).then((r) => r.data.items),
    staleTime: 60 * 1000,
  });

  const { data: developers = [] } = useQuery({
    queryKey: ["users", "developers"],
    queryFn: () => api.get("/api/users/developers").then((r) => r.data),
    enabled: canManageTasks,
    staleTime: 60 * 1000,
  });

  const tasks = data?.items || [];
  const totalPages = data?.total_pages || 1;
  const total = data?.total || 0;
  const projects = projectsData || [];

  const openCreateModal = useCallback(() => {
    setEditingTask(null);
    setForm({
      title: "",
      description: "",
      project_id: projectFilter || (projects[0]?.id ? String(projects[0].id) : ""),
      assigned_to: "",
      priority: "Medium",
      status: "Pending",
      start_date: "",
      due_date: "",
    });
    setModalOpen(true);
  }, [projectFilter, projects]);

  const openEditModal = useCallback((t) => {
    setEditingTask(t);
    setForm({
      title: t.title,
      description: t.description || "",
      project_id: String(t.project_id),
      assigned_to: t.assigned_to ? String(t.assigned_to) : "",
      priority: t.priority,
      status: t.status,
      start_date: t.start_date || "",
      due_date: t.due_date || "",
    });
    setModalOpen(true);
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    if (form.title.trim().length < 2) {
      toast.error("Task title must be at least 2 characters");
      return;
    }
    if (!editingTask && !form.project_id) {
      toast.error("Please select a project");
      return;
    }
    if (form.start_date && form.due_date && form.due_date < form.start_date) {
      toast.error("Due date must be on or after start date");
      return;
    }

    setSaving(true);
    try {
      if (editingTask) {
        await api.patch(`/api/tasks/${editingTask.id}`, {
          title: form.title.trim(),
          description: form.description.trim() || null,
          assigned_to: form.assigned_to ? Number(form.assigned_to) : null,
          priority: form.priority,
          status: form.status,
          start_date: form.start_date || null,
          due_date: form.due_date || null,
        });
        toast.success("Task updated");
      } else {
        await api.post("/api/tasks", {
          title: form.title.trim(),
          description: form.description.trim() || null,
          project_id: Number(form.project_id),
          assigned_to: form.assigned_to ? Number(form.assigned_to) : null,
          priority: form.priority,
          status: form.status,
          start_date: form.start_date || null,
          due_date: form.due_date || null,
        });
        toast.success("Task created");
      }
      setModalOpen(false);
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    } catch (err) {
      toast.error(extractApiError(err, "Failed to save task"));
    } finally {
      setSaving(false);
    }
  };

  const handleQuickStatus = useCallback(
    async (task, newStatus) => {
      setUpdatingTaskId(task.id);
      const snapshot = queryClient.getQueryData(tasksQueryKey);
      queryClient.setQueryData(tasksQueryKey, (old) =>
        old
          ? {
              ...old,
              items: old.items.map((item) =>
                item.id === task.id ? { ...item, status: newStatus } : item
              ),
            }
          : old
      );

      try {
        await api.patch(`/api/tasks/${task.id}`, { status: newStatus });
        toast.success(
          newStatus === "In Progress"
            ? `Started "${task.title}" — now In Progress`
            : `Task moved to ${newStatus}`
        );
        queryClient.invalidateQueries({ queryKey: ["tasks"] });
        queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      } catch (err) {
        if (snapshot) queryClient.setQueryData(tasksQueryKey, snapshot);
        toast.error(extractApiError(err, "Failed to update status"));
      } finally {
        setUpdatingTaskId(null);
      }
    },
    [queryClient, tasksQueryKey]
  );

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/api/tasks/${deleteTarget.id}`);
      toast.success("Task deleted");
      setDeleteTarget(null);
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    } catch (err) {
      toast.error(extractApiError(err, "Failed to delete task"));
    } finally {
      setDeleting(false);
    }
  };

  const inProgressTasks = useMemo(
    () => tasks.filter((t) => t.status === "In Progress"),
    [tasks]
  );

  const renderTaskActions = useCallback(
    (t) => (
      <div className="flex flex-wrap items-center gap-1">
        <Link href={`/tasks/${t.id}`}>
          <IconButton icon={Eye} label="View task details" variant="primary" />
        </Link>
        {currentUser.role === "Developer" && t.status === "Pending" ? (
          <Button
            size="sm"
            loading={updatingTaskId === t.id}
            onClick={() => handleQuickStatus(t, "In Progress")}
          >
            <Play className="h-3.5 w-3.5" />
            Start
          </Button>
        ) : null}
        {currentUser.role === "Developer" && t.status === "In Progress" ? (
          <Button
            size="sm"
            variant="warning"
            loading={updatingTaskId === t.id}
            onClick={() => handleQuickStatus(t, "In Review")}
          >
            <Send className="h-3.5 w-3.5" />
            Submit Review
          </Button>
        ) : null}
        {canManageTasks ? (
          <>
            {t.status === "In Review" ? (
              <IconButton
                icon={CheckCircle2}
                label="Approve task as Completed"
                variant="success"
                disabled={updatingTaskId === t.id}
                onClick={() => handleQuickStatus(t, "Completed")}
              />
            ) : null}
            <IconButton icon={Pencil} label="Edit task" onClick={() => openEditModal(t)} />
            <IconButton
              icon={Trash2}
              label="Delete task"
              variant="danger"
              onClick={() => setDeleteTarget(t)}
            />
          </>
        ) : null}
      </div>
    ),
    [currentUser.role, canManageTasks, updatingTaskId, handleQuickStatus, openEditModal]
  );

  const columns = useMemo(
    () => [
      {
        key: "title",
        header: "Task",
        render: (t) => (
          <div>
            <Link
              href={`/tasks/${t.id}`}
              className="font-semibold text-foreground hover:text-primary hover:underline"
            >
              {t.title}
            </Link>
            <p className="text-xs text-muted">{t.project_name || `Project #${t.project_id}`}</p>
          </div>
        ),
      },
      { key: "priority", header: "Priority", render: (t) => <Badge label={t.priority} /> },
      {
        key: "status",
        header: "Status",
        render: (t) => (
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge label={t.status} pulse={t.status === "In Progress"} />
            {t.is_overdue ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-red-500/15 border border-red-500/30 px-2 py-0.5 text-[11px] font-semibold text-red-600 dark:text-red-400">
                <AlertTriangle className="h-3 w-3" />
                Overdue
              </span>
            ) : null}
          </div>
        ),
      },
      {
        key: "assignee",
        header: "Assignee",
        render: (t) =>
          t.assignee ? (
            <div className="flex items-center gap-2">
              <Avatar name={t.assignee.name} src={t.assignee.avatar_url} size="xs" />
              <span className="text-xs font-medium">{t.assignee.name}</span>
            </div>
          ) : (
            <span className="text-xs text-muted">Unassigned</span>
          ),
      },
      {
        key: "due_date",
        header: "Due Date",
        render: (t) => (
          <span
            className={`inline-flex items-center gap-1.5 text-xs whitespace-nowrap ${
              t.is_overdue ? "text-red-500 font-semibold" : "text-muted"
            }`}
          >
            <Calendar className="h-3.5 w-3.5" />
            {t.due_date || "—"}
          </span>
        ),
      },
      {
        key: "actions",
        header: "Actions",
        render: renderTaskActions,
      },
    ],
    [renderTaskActions]
  );

  return (
    <div className="space-y-5">
      {currentUser.role === "Developer" && inProgressTasks.length > 0 ? (
        <div className="rounded-xl border border-blue-500/30 bg-blue-500/10 p-4">
          <div className="flex items-center gap-2 mb-2.5">
            <span className="h-2.5 w-2.5 rounded-full bg-blue-500 animate-pulse" />
            <h2 className="text-sm font-semibold text-foreground">
              Currently Working On ({inProgressTasks.length})
            </h2>
          </div>
          <div className="space-y-2">
            {inProgressTasks.map((t) => (
              <div
                key={t.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-xl border border-border bg-surface px-3.5 py-2.5"
              >
                <div className="text-sm min-w-0">
                  <Link
                    href={`/tasks/${t.id}`}
                    className="font-semibold text-primary hover:underline break-words"
                  >
                    {t.title}
                  </Link>
                  <span className="block sm:inline sm:ml-2 text-xs text-muted">
                    ({t.project_name || `Project #${t.project_id}`})
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto shrink-0">
                  <Link href={`/tasks/${t.id}`} className="flex-1 sm:flex-initial">
                    <Button size="sm" variant="secondary" className="w-full sm:w-auto">
                      Details
                    </Button>
                  </Link>
                  <Button
                    size="sm"
                    variant="warning"
                    className="flex-1 sm:flex-initial"
                    loading={updatingTaskId === t.id}
                    onClick={() => handleQuickStatus(t, "In Review")}
                  >
                    <Send className="h-3.5 w-3.5" />
                    Submit for Review
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <Card padding="p-3.5 sm:p-4">
        <div className="flex items-center justify-between gap-2">
          <Tabs
            activeTab={viewMode}
            onChange={setViewMode}
            tabs={[
              { value: "table", label: "Table", icon: List },
              { value: "grid", label: "Grid", icon: LayoutGrid },
            ]}
          />

          <div className="flex items-center gap-2 shrink-0">
            {hasActiveFilters ? (
              <Button
                size="sm"
                variant="ghost"
                onClick={resetFilters}
                className="hidden sm:inline-flex"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Clear Filters
              </Button>
            ) : null}
            {canManageTasks ? (
              <Button size="sm" onClick={openCreateModal}>
                <Plus className="h-4 w-4" />
                New Task
              </Button>
            ) : null}
          </div>
        </div>

        <div className="mt-3 flex items-center gap-2">
          <div className="flex-1 min-w-0">
            <Input
              value={search}
              onChange={(e) => {
                setPage(1);
                setSearch(e.target.value);
              }}
              placeholder="Search task title..."
              leftIcon={Search}
              aria-label="Search tasks"
            />
          </div>

          <button
            type="button"
            onClick={() => setMobileFiltersOpen((prev) => !prev)}
            aria-expanded={mobileFiltersOpen}
            className={`sm:hidden inline-flex h-[42px] shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors focus-ring ${
              mobileFiltersOpen || activeFilterCount > 0
                ? "border-primary/40 bg-primary/10 text-primary"
                : "border-border bg-surface text-foreground hover:bg-surface-2"
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Filters</span>
            {activeFilterCount > 0 ? (
              <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full primary-gradient px-1 text-[10px] font-bold text-white">
                {activeFilterCount}
              </span>
            ) : null}
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform duration-200 ${
                mobileFiltersOpen ? "rotate-180" : ""
              }`}
            />
          </button>
        </div>

        <div
          className={`mt-2.5 ${
            mobileFiltersOpen ? "grid" : "hidden sm:grid"
          } grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5`}
        >
          <Select
            value={statusFilter}
            onChange={(e) => {
              setPage(1);
              setStatusFilter(e.target.value);
            }}
            aria-label="Filter by status"
          >
            <option value="">All Statuses</option>
            {TASK_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>

          <Select
            value={priorityFilter}
            onChange={(e) => {
              setPage(1);
              setPriorityFilter(e.target.value);
            }}
            aria-label="Filter by priority"
          >
            <option value="">All Priorities</option>
            {TASK_PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </Select>

          <Select
            value={projectFilter}
            onChange={(e) => {
              setPage(1);
              setProjectFilter(e.target.value);
            }}
            aria-label="Filter by project"
          >
            <option value="">All Projects</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </Select>

          {canManageTasks ? (
            <Select
              value={assigneeFilter}
              onChange={(e) => {
                setPage(1);
                setAssigneeFilter(e.target.value);
              }}
              aria-label="Filter by developer"
            >
              <option value="">All Assignees</option>
              {developers.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </Select>
          ) : null}

          <div className={canManageTasks ? "col-span-2 sm:col-span-1" : ""}>
            <Select
              value={sortOption}
              onChange={(e) => {
                setPage(1);
                setSortOption(e.target.value);
              }}
              aria-label="Sort tasks"
            >
              <option value="due_date:asc">Due Date (Earliest)</option>
              <option value="due_date:desc">Due Date (Latest)</option>
              <option value="created_at:desc">Newest First</option>
              <option value="priority:desc">Priority</option>
              <option value="title:asc">Title (A–Z)</option>
            </Select>
          </div>

          <div className="col-span-2 sm:col-span-3 lg:col-span-5 flex flex-wrap items-center justify-between gap-2 pt-0.5">
            <label
              className={`inline-flex h-10 sm:h-9 items-center gap-2 rounded-xl border px-3 text-xs font-medium cursor-pointer transition-colors ${
                overdueOnly
                  ? "border-red-500/40 bg-red-500/10 text-red-600 dark:text-red-400"
                  : "border-border bg-surface-2/50 text-foreground"
              }`}
            >
              <input
                type="checkbox"
                checked={overdueOnly}
                onChange={(e) => {
                  setPage(1);
                  setOverdueOnly(e.target.checked);
                }}
                className="h-4 w-4 rounded border-border text-primary"
              />
              Overdue tasks only
            </label>

            {hasActiveFilters ? (
              <Button
                size="sm"
                variant="ghost"
                onClick={resetFilters}
                className="sm:hidden"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </Button>
            ) : null}
          </div>
        </div>
      </Card>

      {isLoading ? (
        viewMode === "table" ? <TableSkeleton /> : <CardGridSkeleton />
      ) : tasks.length === 0 ? (
        <EmptyState
          icon={ListChecks}
          title="No tasks found"
          description="Adjust your filters or create a new task."
          action={
            canManageTasks ? (
              <Button onClick={openCreateModal}>
                <Plus className="h-4 w-4" />
                Create Task
              </Button>
            ) : null
          }
        />
      ) : viewMode === "table" ? (
        <>
          <DataTable
            columns={columns}
            data={tasks}
            getRowClassName={(t) =>
              t.is_overdue
                ? "bg-red-500/[0.04]"
                : t.status === "In Progress"
                ? "bg-blue-500/[0.05]"
                : ""
            }
          />
          <Pagination
            page={page}
            totalPages={totalPages}
            total={total}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPage(1);
              setPageSize(size);
            }}
          />
        </>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {tasks.map((t) => (
              <TaskGridCard key={t.id} t={t} actions={renderTaskActions(t)} />
            ))}
          </div>
          <Pagination
            page={page}
            totalPages={totalPages}
            total={total}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPage(1);
              setPageSize(size);
            }}
          />
        </>
      )}

      <Modal
        isOpen={modalOpen}
        title={editingTask ? "Edit Task" : "Create Task"}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="Task Title"
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">
              Description
            </label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
          {!editingTask ? (
            <Select
              label="Project"
              required
              value={form.project_id}
              onChange={(e) => setForm({ ...form, project_id: e.target.value })}
            >
              <option value="">Select Project</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          ) : null}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Assign To"
              value={form.assigned_to}
              onChange={(e) => setForm({ ...form, assigned_to: e.target.value })}
            >
              <option value="">Unassigned</option>
              {developers.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </Select>
            <Select
              label="Priority"
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value })}
            >
              {TASK_PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </Select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Select
              label="Status"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              {TASK_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
            <Input
              label="Start Date"
              type="date"
              value={form.start_date}
              onChange={(e) => setForm({ ...form, start_date: e.target.value })}
            />
            <Input
              label="Due Date"
              type="date"
              value={form.due_date}
              onChange={(e) => setForm({ ...form, due_date: e.target.value })}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Save Task
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Task"
        message={`Delete "${deleteTarget?.title}"? Comments and activity logs for this task will also be removed.`}
        confirmLabel="Delete Task"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

export default function TasksPage() {
  return (
    <ProtectedRoute>
      {(user) => (
        <AppShell
          user={user}
          title={user.role === "Developer" ? "My Tasks" : "Tasks"}
          breadcrumb="Workspace / Tasks"
        >
          <Suspense fallback={<TableSkeleton />}>
            <TasksContent currentUser={user} />
          </Suspense>
        </AppShell>
      )}
    </ProtectedRoute>
  );
}
