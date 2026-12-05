"use client";

import { useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
  Camera,
  CheckCircle2,
  FolderKanban,
  ListChecks,
  Lock,
  Trash2,
  TrendingUp,
  User,
} from "lucide-react";
import ProtectedRoute from "@/components/ProtectedRoute";
import AppShell from "@/components/AppShell";
import api, { extractApiError } from "@/lib/api";
import { setStoredUser } from "@/lib/auth";
import { Avatar, Badge, Button, Card, Input, Skeleton, StatCard } from "@/components/ui";

function getDashboardEndpoint(role) {
  if (role === "Admin") return "/api/dashboards/admin";
  if (role === "Project Manager") return "/api/dashboards/pm";
  return "/api/dashboards/developer";
}

/**
 * Resize image in browser canvas if larger than 320px and return a Base64 data URL.
 */
function fileToBase64DataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read image file"));
    reader.onload = () => {
      const rawDataUrl = reader.result;
      if (typeof rawDataUrl !== "string" || !rawDataUrl.startsWith("data:image/")) {
        reject(new Error("Selected file must be a valid image"));
        return;
      }
      const img = new window.Image();
      img.onerror = () => reject(new Error("Invalid image file"));
      img.onload = () => {
        const maxDim = 320;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.max(1, Math.round(width * ratio));
          height = Math.max(1, Math.round(height * ratio));
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);
        const outputMime =
          file.type === "image/png" || file.type === "image/webp"
            ? file.type
            : "image/jpeg";
        const compressed = canvas.toDataURL(outputMime, 0.86);
        resolve(compressed);
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  });
}

function ProfileContent({ initialUser, onUpdated }) {
  const queryClient = useQueryClient();
  const fileInputRef = useRef(null);

  const [name, setName] = useState(initialUser.name || "");
  const [avatarUrl, setAvatarUrl] = useState(initialUser.avatar_url || null);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const endpoint = getDashboardEndpoint(initialUser.role);
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ["dashboard", endpoint],
    queryFn: () => api.get(endpoint).then((r) => r.data),
    staleTime: 45 * 1000,
  });

  const handlePhotoSelect = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const allowed = ["image/png", "image/jpeg", "image/jpg", "image/webp", "image/gif"];
    if (!allowed.includes(file.type)) {
      toast.error("Please select a PNG, JPG, WEBP, or GIF image");
      return;
    }

    setUploadingPhoto(true);
    try {
      const base64Url = await fileToBase64DataUrl(file);
      const res = await api.patch("/api/auth/me", { avatar_url: base64Url });
      setAvatarUrl(res.data.avatar_url);
      setStoredUser(res.data);
      onUpdated(res.data);
      queryClient.invalidateQueries();
      toast.success("Profile picture saved as Base64 data URL");
    } catch (err) {
      toast.error(extractApiError(err, "Failed to upload profile picture"));
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleRemovePhoto = async () => {
    setUploadingPhoto(true);
    try {
      const res = await api.patch("/api/auth/me", { avatar_url: null });
      setAvatarUrl(null);
      setStoredUser(res.data);
      onUpdated(res.data);
      queryClient.invalidateQueries();
      toast.success("Profile picture removed");
    } catch (err) {
      toast.error(extractApiError(err, "Failed to remove profile picture"));
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      toast.error("Name must be at least 2 characters");
      return;
    }
    if (newPassword && newPassword.length < 6) {
      toast.error("New password must be at least 6 characters");
      return;
    }
    if (newPassword && !currentPassword) {
      toast.error("Enter your current password to set a new password");
      return;
    }

    setSaving(true);
    try {
      const payload = { name: name.trim() };
      if (newPassword) {
        payload.current_password = currentPassword;
        payload.new_password = newPassword;
      }
      const res = await api.patch("/api/auth/me", payload);
      setStoredUser(res.data);
      onUpdated(res.data);
      queryClient.invalidateQueries();
      setCurrentPassword("");
      setNewPassword("");
      toast.success("Profile updated successfully");
    } catch (err) {
      toast.error(extractApiError(err, "Failed to update profile"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {statsLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full rounded-xl" />
          ))}
        </div>
      ) : stats ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Projects" value={stats.total_projects} icon={FolderKanban} />
          <StatCard label="Tasks" value={stats.total_tasks} icon={ListChecks} />
          <StatCard label="Completed" value={stats.completed_tasks} icon={CheckCircle2} />
          <StatCard
            label="Completion Rate"
            value={`${stats.completion_percentage}%`}
            icon={TrendingUp}
          />
        </div>
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="flex flex-col items-center text-center p-4 sm:p-6">
          <div className="relative">
            <Avatar name={initialUser.name} src={avatarUrl} size="xl" />
            <button
              type="button"
              disabled={uploadingPhoto}
              onClick={() => fileInputRef.current?.click()}
              aria-label="Upload profile picture"
              className="absolute -bottom-1 -right-1 flex h-10 w-10 sm:h-8 sm:w-8 items-center justify-center rounded-full primary-gradient text-white shadow-md ring-2 ring-surface hover:opacity-95 focus-ring disabled:opacity-50"
            >
              <Camera className="h-4 w-4 stroke-[2]" />
            </button>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            onChange={handlePhotoSelect}
            className="hidden"
          />

          <h2 className="mt-4 text-lg font-bold text-foreground break-words max-w-full">{initialUser.name}</h2>
          <p className="text-sm text-muted mb-3 break-all max-w-full">{initialUser.email}</p>
          <Badge label={initialUser.role} />

          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              loading={uploadingPhoto}
              onClick={() => fileInputRef.current?.click()}
            >
              <Camera className="h-3.5 w-3.5" />
              {avatarUrl ? "Change Photo" : "Upload Photo"}
            </Button>
            {avatarUrl ? (
              <Button
                size="sm"
                variant="ghost"
                disabled={uploadingPhoto}
                onClick={handleRemovePhoto}
                className="text-red-600 dark:text-red-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove
              </Button>
            ) : null}
          </div>

          <p className="mt-3 text-[11px] text-muted">
            Stored securely in Base64 data URL format (PNG, JPG, WEBP, GIF).
          </p>

          <p className="mt-4 text-xs text-muted">
            Member since{" "}
            {initialUser.created_at
              ? new Date(initialUser.created_at).toLocaleDateString()
              : "—"}
          </p>
        </Card>

        <Card className="lg:col-span-2 p-4 sm:p-6">
          <h3 className="text-base font-bold text-foreground mb-4">Account Settings</h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Full Name"
              required
              leftIcon={User}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />

            <div className="pt-3 border-t border-border space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                Change Password (Optional)
              </p>
              <Input
                label="Current Password"
                type="password"
                leftIcon={Lock}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
              <Input
                label="New Password (min 6 characters)"
                type="password"
                leftIcon={Lock}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>

            <Button type="submit" loading={saving} className="w-full sm:w-auto">
              Save Changes
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}

export default function ProfilePage() {
  const [updatedUser, setUpdatedUser] = useState(null);

  return (
    <ProtectedRoute>
      {(user) => {
        const activeUser = updatedUser || user;
        return (
          <AppShell user={activeUser} title="My Profile" breadcrumb="Account / Profile">
            <ProfileContent initialUser={activeUser} onUpdated={setUpdatedUser} />
          </AppShell>
        );
      }}
    </ProtectedRoute>
  );
}
