"use client";

import { useEffect, useState } from "react";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Pencil, Plus, Power, Search, Trash2, Users } from "lucide-react";
import ProtectedRoute from "@/components/ProtectedRoute";
import AppShell from "@/components/AppShell";
import api, { extractApiError } from "@/lib/api";
import {
  Avatar,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  DataTable,
  EmptyState,
  IconButton,
  Input,
  Modal,
  Pagination,
  Select,
  TableSkeleton,
} from "@/components/ui";

const ROLES = ["Admin", "Project Manager", "Developer"];

function UsersContent({ currentUser }) {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "Developer",
    is_active: true,
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const { data, isLoading } = useQuery({
    queryKey: ["users", "list", { page, search: debouncedSearch, role: roleFilter }],
    queryFn: async () => {
      const params = { page, page_size: 10 };
      if (debouncedSearch) params.search = debouncedSearch;
      if (roleFilter) params.role = roleFilter;
      const res = await api.get("/api/users", { params });
      return res.data;
    },
    placeholderData: keepPreviousData,
    staleTime: 30 * 1000,
  });

  const users = data?.items || [];
  const totalPages = data?.total_pages || 1;
  const total = data?.total || 0;

  const openCreateModal = () => {
    setEditingUser(null);
    setForm({ name: "", email: "", password: "", role: "Developer", is_active: true });
    setModalOpen(true);
  };

  const openEditModal = (u) => {
    setEditingUser(u);
    setForm({
      name: u.name,
      email: u.email,
      password: "",
      role: u.role,
      is_active: u.is_active,
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (form.name.trim().length < 2) {
      toast.error("Name must be at least 2 characters");
      return;
    }
    if (!editingUser && form.password.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }

    setSaving(true);
    try {
      if (editingUser) {
        const payload = {
          name: form.name.trim(),
          email: form.email.trim(),
          role: form.role,
          is_active: form.is_active,
        };
        if (form.password) payload.password = form.password;
        await api.patch(`/api/users/${editingUser.id}`, payload);
        toast.success("User updated");
      } else {
        await api.post("/api/users", {
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
          role: form.role,
          is_active: form.is_active,
        });
        toast.success("User created");
      }
      setModalOpen(false);
      queryClient.invalidateQueries({ queryKey: ["users"] });
    } catch (err) {
      toast.error(extractApiError(err, "Failed to save user"));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (u) => {
    try {
      await api.patch(`/api/users/${u.id}`, { is_active: !u.is_active });
      toast.success(u.is_active ? `${u.name} deactivated` : `${u.name} activated`);
      queryClient.invalidateQueries({ queryKey: ["users"] });
    } catch (err) {
      toast.error(extractApiError(err, "Failed to update user status"));
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/api/users/${deleteTarget.id}`);
      toast.success("User deleted");
      setDeleteTarget(null);
      queryClient.invalidateQueries({ queryKey: ["users"] });
    } catch (err) {
      toast.error(extractApiError(err, "Failed to delete user"));
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    {
      key: "name",
      header: "User",
      render: (u) => (
        <div className="flex items-center gap-2.5 min-w-0 max-w-full">
          <Avatar name={u.name} src={u.avatar_url} size="sm" />
          <div className="min-w-0 max-w-[180px] sm:max-w-none">
            <p className="font-semibold text-foreground truncate">{u.name}</p>
            <p className="text-xs text-muted truncate">{u.email}</p>
          </div>
        </div>
      ),
    },
    { key: "role", header: "Role", render: (u) => <Badge label={u.role} /> },
    {
      key: "is_active",
      header: "Status",
      render: (u) => <Badge label={u.is_active ? "Active" : "Inactive"} />,
    },
    {
      key: "actions",
      header: "Actions",
      render: (u) => (
        <div className="flex items-center gap-1">
          <IconButton icon={Pencil} label="Edit user" onClick={() => openEditModal(u)} />
          {u.id !== currentUser.id ? (
            <>
              <IconButton
                icon={Power}
                label={u.is_active ? "Deactivate user" : "Activate user"}
                variant={u.is_active ? "default" : "success"}
                onClick={() => handleToggleActive(u)}
              />
              <IconButton
                icon={Trash2}
                label="Delete user"
                variant="danger"
                onClick={() => setDeleteTarget(u)}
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
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="grid grid-cols-1 sm:flex sm:items-center gap-2.5 flex-1 min-w-0">
            <div className="w-full sm:w-64">
              <Input
                value={search}
                onChange={(e) => {
                  setPage(1);
                  setSearch(e.target.value);
                }}
                placeholder="Search name or email..."
                leftIcon={Search}
                aria-label="Search users"
              />
            </div>
            <div className="w-full sm:w-48">
              <Select
                value={roleFilter}
                onChange={(e) => {
                  setPage(1);
                  setRoleFilter(e.target.value);
                }}
                aria-label="Filter users by role"
              >
                <option value="">All Roles</option>
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <Button size="sm" onClick={openCreateModal} className="w-full sm:w-auto shrink-0">
            <Plus className="h-4 w-4" />
            Add User
          </Button>
        </div>
      </Card>

      {isLoading ? (
        <TableSkeleton />
      ) : users.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No users found"
          description="Try adjusting your search or role filter."
        />
      ) : (
        <>
          <DataTable columns={columns} data={users} />
          <Pagination page={page} totalPages={totalPages} total={total} onPageChange={setPage} />
        </>
      )}

      <Modal
        isOpen={modalOpen}
        title={editingUser ? "Edit User" : "Create User"}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="Full Name"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
          <Input
            label="Email"
            type="email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
          <Input
            label={editingUser ? "New Password (leave blank to keep)" : "Password"}
            type="password"
            required={!editingUser}
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
          <Select
            label="Role"
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value })}
          >
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </Select>

          <label className="flex items-center gap-2 text-sm text-foreground cursor-pointer">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
              className="h-4 w-4 rounded border-border text-primary"
            />
            Account Active
          </label>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)} className="w-full sm:w-auto">
              Cancel
            </Button>
            <Button type="submit" loading={saving} className="w-full sm:w-auto">
              Save User
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete User"
        message={`Are you sure you want to permanently delete "${deleteTarget?.name}" (${deleteTarget?.email})?`}
        confirmLabel="Delete User"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

export default function AdminUsersPage() {
  return (
    <ProtectedRoute allowedRoles={["Admin"]}>
      {(user) => (
        <AppShell user={user} title="User Management" breadcrumb="Admin / Users">
          <UsersContent currentUser={user} />
        </AppShell>
      )}
    </ProtectedRoute>
  );
}
