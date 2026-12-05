"use client";

import { memo, useEffect, useState } from "react";
import Link from "next/link";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
  Calendar,
  ChevronDown,
  Eye,
  FolderKanban,
  LayoutGrid,
  List,
  Pencil,
  Plus,
  RotateCcw,
  Search,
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

const PROJECT_STATUSES = ["Planned", "Active", "On Hold", "Completed"];

const ProjectCard = memo(function ProjectCard({ p, isAdmin, onEdit, onDelete }) {
  const totalTasks = p.total_tasks || 0;
  const completedTasks = p.completed_tasks || 0;
  const percent =
    totalTasks > 0
      ? Math.round((completedTasks / totalTasks) * 100)
      : p.status === "Completed"
      ? 100
      : 0;
  const label = `${completedTasks}/${totalTasks} tasks`;

  return (
    <Card className="flex flex-col justify-between hover:shadow-md transition-shadow">
      <div>
        <div className="flex items-start justify-between gap-2">
          <Badge label={p.status} />
          <div className="flex items-center gap-1">
            <Link href={`/tasks?project_id=${p.id}`}>
              <IconButton icon={Eye} label="View tasks" variant="primary" />
            </Link>
            {isAdmin ? (
              <>
                <IconButton icon={Pencil} label="Edit project" onClick={() => onEdit(p)} />
                <IconButton
                  icon={Trash2}
                  label="Delete project"
                  variant="danger"
                  onClick={() => onDelete(p)}
                />
              </>
            ) : null}
          </div>
        </div>

        <h3 className="mt-3 text-base font-bold text-foreground">{p.name}</h3>
        <p className="mt-1 text-xs text-muted line-clamp-2 min-h-[2rem]">
          {p.description || "No project description provided."}
        </p>

        <div className="mt-4">
          <div className="flex justify-between text-xs text-muted mb-1.5">
            <span>Completion ({label})</span>
            <span className="font-semibold text-foreground">{percent}%</span>
          </div>
          <div className="h-2 w-full rounded-full bg-surface-2 overflow-hidden">
            <div
              className="h-full primary-gradient rounded-full transition-all duration-300"
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>
      </div>

      <div className="mt-5 pt-4 border-t border-border flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {p.manager ? (
            <>
              <Avatar name={p.manager.name} src={p.manager.avatar_url} size="xs" />
              <span className="text-xs font-medium text-foreground truncate">
                {p.manager.name}
              </span>
            </>
          ) : (
            <span className="text-xs text-muted">No PM assigned</span>
          )}
        </div>

        <div className="flex -space-x-2">
          {(p.developers || []).slice(0, 4).map((dev) => (
            <Avatar key={dev.id} name={dev.name} src={dev.avatar_url} size="xs" className="ring-2 ring-surface" />
          ))}
          {(p.developers || []).length > 4 ? (
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-surface-2 text-[10px] font-bold text-muted ring-2 ring-surface">
              +{p.developers.length - 4}
            </span>
          ) : null}
        </div>
      </div>
    </Card>
  );
});

function ProjectsContent({ currentUser }) {
  const isAdmin = currentUser.role === "Admin";
  const queryClient = useQueryClient();

  const [viewMode, setViewMode] = useState("grid");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [managerFilter, setManagerFilter] = useState("");
  const [sortOption, setSortOption] = useState("created_at:desc");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [form, setForm] = useState({
    name: "",
    description: "",
    status: "Active",
    start_date: "",
    end_date: "",
    manager_id: "",
    developer_ids: [],
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const [sortBy, sortOrder] = sortOption.split(":");

  const { data, isLoading } = useQuery({
    queryKey: [
      "projects",
      {
        page,
        pageSize,
        search: debouncedSearch,
        status: statusFilter,
        managerId: managerFilter,
        sortBy,
        sortOrder,
      },
    ],
    queryFn: async () => {
      const params = { page, page_size: pageSize, sort_by: sortBy, sort_order: sortOrder };
      if (debouncedSearch) params.search = debouncedSearch;
      if (statusFilter) params.status = statusFilter;
      if (managerFilter) params.manager_id = Number(managerFilter);
      const res = await api.get("/api/projects", { params });
      return res.data;
    },
    placeholderData: keepPreviousData,
    staleTime: 30 * 1000,
    refetchInterval: modalOpen || deleteTarget ? false : 25 * 1000,
  });

  const hasActiveFilters = Boolean(
    debouncedSearch || statusFilter || managerFilter || sortOption !== "created_at:desc"
  );

  const activeFilterCount = [
    statusFilter,
    managerFilter,
    sortOption !== "created_at:desc",
  ].filter(Boolean).length;

  const resetFilters = () => {
    setPage(1);
    setSearch("");
    setDebouncedSearch("");
    setStatusFilter("");
    setManagerFilter("");
    setSortOption("created_at:desc");
  };

  const { data: managers = [] } = useQuery({
    queryKey: ["users", "managers"],
    queryFn: () => api.get("/api/users/managers").then((r) => r.data),
    enabled: isAdmin,
    staleTime: 60 * 1000,
  });

  const { data: developers = [] } = useQuery({
    queryKey: ["users", "developers"],
    queryFn: () => api.get("/api/users/developers").then((r) => r.data),
    enabled: isAdmin,
    staleTime: 60 * 1000,
  });

  const projects = data?.items || [];
  const totalPages = data?.total_pages || 1;
  const total = data?.total || 0;

  const openCreateModal = () => {
    setEditingProject(null);
    setForm({
      name: "",
      description: "",
      status: "Active",
      start_date: "",
      end_date: "",
      manager_id: "",
      developer_ids: [],
    });
    setModalOpen(true);
  };

  const openEditModal = (proj) => {
    setEditingProject(proj);
    setForm({
      name: proj.name,
      description: proj.description || "",
      status: proj.status,
      start_date: proj.start_date || "",
      end_date: proj.end_date || "",
      manager_id: proj.manager_id ? String(proj.manager_id) : "",
      developer_ids: (proj.developers || []).map((d) => d.id),
    });
    setModalOpen(true);
  };

  const toggleDeveloper = (devId) => {
    setForm((prev) => {
      const exists = prev.developer_ids.includes(devId);
      return {
        ...prev,
        developer_ids: exists
          ? prev.developer_ids.filter((id) => id !== devId)
          : [...prev.developer_ids, devId],
      };
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (form.name.trim().length < 2) {
      toast.error("Project name must be at least 2 characters");
      return;
    }
    if (form.start_date && form.end_date && form.end_date < form.start_date) {
      toast.error("End date must be on or after start date");
      return;
    }

    const payload = {
      name: form.name.trim(),
      description: form.description.trim() || null,
      status: form.status,
      start_date: form.start_date || null,
      end_date: form.end_date || null,
      manager_id: form.manager_id ? Number(form.manager_id) : null,
      developer_ids: form.developer_ids,
    };

    setSaving(true);
    try {
      if (editingProject) {
        await api.patch(`/api/projects/${editingProject.id}`, payload);
        toast.success("Project updated");
      } else {
        await api.post("/api/projects", payload);
        toast.success("Project created");
      }
      setModalOpen(false);
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    } catch (err) {
      toast.error(extractApiError(err, "Failed to save project"));
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/api/projects/${deleteTarget.id}`);
      toast.success("Project deleted");
      setDeleteTarget(null);
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    } catch (err) {
      toast.error(extractApiError(err, "Failed to delete project"));
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    {
      key: "name",
      header: "Project",
      render: (p) => (
        <div>
          <p className="font-semibold text-foreground">{p.name}</p>
          {p.description ? (
            <p className="text-xs text-muted line-clamp-1 max-w-xs">{p.description}</p>
          ) : null}
        </div>
      ),
    },
    { key: "status", header: "Status", render: (p) => <Badge label={p.status} /> },
    {
      key: "manager",
      header: "Project Manager",
      render: (p) =>
        p.manager ? (
          <div className="flex items-center gap-2">
            <Avatar name={p.manager.name} src={p.manager.avatar_url} size="xs" />
            <span className="text-xs font-medium">{p.manager.name}</span>
          </div>
        ) : (
          <span className="text-xs text-muted">Unassigned</span>
        ),
    },
    {
      key: "progress",
      header: "Progress",
      render: (p) => {
        const totalTasks = p.total_tasks || 0;
        const completedTasks = p.completed_tasks || 0;
        const percent =
          totalTasks > 0
            ? Math.round((completedTasks / totalTasks) * 100)
            : p.status === "Completed"
            ? 100
            : 0;
        return (
          <div className="w-32">
            <div className="flex justify-between text-[11px] text-muted mb-1">
              <span>{`${completedTasks}/${totalTasks} tasks`}</span>
              <span>{percent}%</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-surface-2 overflow-hidden">
              <div
                className="h-full primary-gradient rounded-full transition-all"
                style={{ width: `${percent}%` }}
              />
            </div>
          </div>
        );
      },
    },
    {
      key: "dates",
      header: "Timeline",
      render: (p) => (
        <span className="inline-flex items-center gap-1.5 text-xs text-muted whitespace-nowrap">
          <Calendar className="h-3.5 w-3.5" />
          {p.start_date || "—"} → {p.end_date || "—"}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      render: (p) => (
        <div className="flex items-center gap-1">
          <Link href={`/tasks?project_id=${p.id}`}>
            <IconButton icon={Eye} label="View project tasks" variant="primary" />
          </Link>
          {isAdmin ? (
            <>
              <IconButton icon={Pencil} label="Edit project" onClick={() => openEditModal(p)} />
              <IconButton
                icon={Trash2}
                label="Delete project"
                variant="danger"
                onClick={() => setDeleteTarget(p)}
              />
            </>
          ) : null}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <Card padding="p-3.5 sm:p-4">
        <div className="flex items-center justify-between gap-2">
          <Tabs
            activeTab={viewMode}
            onChange={setViewMode}
            tabs={[
              { value: "grid", label: "Grid", icon: LayoutGrid },
              { value: "list", label: "List", icon: List },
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
            {isAdmin ? (
              <Button size="sm" onClick={openCreateModal}>
                <Plus className="h-4 w-4" />
                New Project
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
              placeholder="Search projects..."
              leftIcon={Search}
              aria-label="Search projects"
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
          } grid-cols-2 ${isAdmin ? "sm:grid-cols-3" : "sm:grid-cols-2"} gap-2.5`}
        >
          <Select
            value={statusFilter}
            onChange={(e) => {
              setPage(1);
              setStatusFilter(e.target.value);
            }}
            aria-label="Filter projects by status"
          >
            <option value="">All Statuses</option>
            {PROJECT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>

          {isAdmin ? (
            <Select
              value={managerFilter}
              onChange={(e) => {
                setPage(1);
                setManagerFilter(e.target.value);
              }}
              aria-label="Filter projects by manager"
            >
              <option value="">All Project Managers</option>
              {managers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </Select>
          ) : null}

          <div className={isAdmin ? "col-span-2 sm:col-span-1" : ""}>
            <Select
              value={sortOption}
              onChange={(e) => {
                setPage(1);
                setSortOption(e.target.value);
              }}
              aria-label="Sort projects"
            >
              <option value="created_at:desc">Newest First</option>
              <option value="created_at:asc">Oldest First</option>
              <option value="name:asc">Name (A–Z)</option>
              <option value="end_date:asc">End Date (Earliest)</option>
              <option value="start_date:asc">Start Date (Earliest)</option>
            </Select>
          </div>

          {hasActiveFilters ? (
            <div className="col-span-2 flex justify-end sm:hidden">
              <Button size="sm" variant="ghost" onClick={resetFilters}>
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Filters
              </Button>
            </div>
          ) : null}
        </div>
      </Card>

      {isLoading ? (
        viewMode === "list" ? <TableSkeleton /> : <CardGridSkeleton />
      ) : projects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No projects found"
          description={
            isAdmin
              ? "Create your first project to assign a Project Manager and team."
              : "No projects have been assigned to you yet."
          }
          action={
            isAdmin ? (
              <Button onClick={openCreateModal}>
                <Plus className="h-4 w-4" />
                Create Project
              </Button>
            ) : null
          }
        />
      ) : viewMode === "list" ? (
        <>
          <DataTable columns={columns} data={projects} />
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
            {projects.map((p) => (
              <ProjectCard
                key={p.id}
                p={p}
                isAdmin={isAdmin}
                onEdit={openEditModal}
                onDelete={setDeleteTarget}
              />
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
        title={editingProject ? "Edit Project" : "Create Project"}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="Project Name"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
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
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Status"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              {PROJECT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
            <Select
              label="Project Manager"
              value={form.manager_id}
              onChange={(e) => setForm({ ...form, manager_id: e.target.value })}
            >
              <option value="">Unassigned</option>
              {managers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.email})
                </option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Start Date"
              type="date"
              value={form.start_date}
              onChange={(e) => setForm({ ...form, start_date: e.target.value })}
            />
            <Input
              label="End Date"
              type="date"
              value={form.end_date}
              onChange={(e) => setForm({ ...form, end_date: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">
              Assigned Developers
            </label>
            <div className="max-h-36 overflow-y-auto rounded-xl border border-border bg-surface-2/40 p-3 space-y-2">
              {developers.length === 0 ? (
                <p className="text-xs text-muted">No active developers available.</p>
              ) : (
                developers.map((dev) => (
                  <label key={dev.id} className="flex items-center gap-2.5 text-sm text-foreground cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.developer_ids.includes(dev.id)}
                      onChange={() => toggleDeveloper(dev.id)}
                      className="h-4 w-4 rounded border-border text-primary"
                    />
                    <span>
                      {dev.name} <span className="text-xs text-muted">({dev.email})</span>
                    </span>
                  </label>
                ))
              )}
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)} className="w-full sm:w-auto">
              Cancel
            </Button>
            <Button type="submit" loading={saving} className="w-full sm:w-auto">
              Save Project
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Project"
        message={`Are you sure you want to delete "${deleteTarget?.name}" and all of its tasks? This action cannot be undone.`}
        confirmLabel="Delete Project"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

export default function ProjectsPage() {
  return (
    <ProtectedRoute>
      {(user) => (
        <AppShell user={user} title="Projects" breadcrumb="Workspace / Projects">
          <ProjectsContent currentUser={user} />
        </AppShell>
      )}
    </ProtectedRoute>
  );
}
