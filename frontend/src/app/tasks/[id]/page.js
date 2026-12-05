"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  History,
  MessageSquare,
  Send,
} from "lucide-react";
import ProtectedRoute from "@/components/ProtectedRoute";
import AppShell from "@/components/AppShell";
import api, { extractApiError } from "@/lib/api";
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  Select,
  TaskDetailSkeleton,
} from "@/components/ui";

const DEV_STATUSES = ["Pending", "In Progress", "In Review"];
const MANAGER_STATUSES = ["Pending", "In Progress", "In Review", "Completed"];

function TaskDetailsContent({ currentUser }) {
  const params = useParams();
  const taskId = params?.id;
  const queryClient = useQueryClient();

  const [newComment, setNewComment] = useState("");
  const [postingComment, setPostingComment] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const {
    data: task,
    isLoading: taskLoading,
    isError: taskError,
    error: taskErrObj,
  } = useQuery({
    queryKey: ["task", taskId],
    queryFn: () => api.get(`/api/tasks/${taskId}`).then((r) => r.data),
    enabled: Boolean(taskId),
    staleTime: 30 * 1000,
    refetchInterval: 20 * 1000,
  });

  const { data: comments = [] } = useQuery({
    queryKey: ["task", taskId, "comments"],
    queryFn: () => api.get(`/api/tasks/${taskId}/comments`).then((r) => r.data),
    enabled: Boolean(taskId) && !taskError,
    staleTime: 20 * 1000,
    refetchInterval: 20 * 1000,
  });

  const { data: activity = [] } = useQuery({
    queryKey: ["task", taskId, "activity"],
    queryFn: () => api.get(`/api/tasks/${taskId}/activity`).then((r) => r.data),
    enabled: Boolean(taskId) && !taskError,
    staleTime: 20 * 1000,
    refetchInterval: 20 * 1000,
  });

  const handleStatusChange = async (nextStatus) => {
    if (!task || task.status === nextStatus) return;
    setUpdatingStatus(true);
    try {
      const res = await api.patch(`/api/tasks/${task.id}`, { status: nextStatus });
      queryClient.setQueryData(["task", taskId], res.data);
      queryClient.invalidateQueries({ queryKey: ["task", taskId, "activity"] });
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      toast.success(`Status updated to ${nextStatus}`);
    } catch (err) {
      toast.error(extractApiError(err, "Failed to update status"));
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) {
      toast.error("Comment cannot be empty");
      return;
    }
    setPostingComment(true);
    try {
      const res = await api.post(`/api/tasks/${task.id}/comments`, {
        content: newComment.trim(),
      });
      queryClient.setQueryData(["task", taskId, "comments"], (prev = []) => [...prev, res.data]);
      setNewComment("");
      toast.success("Comment posted");
    } catch (err) {
      toast.error(extractApiError(err, "Failed to post comment"));
    } finally {
      setPostingComment(false);
    }
  };

  if (taskLoading) {
    return <TaskDetailSkeleton />;
  }

  if (taskError || !task) {
    return (
      <EmptyState
        title="Task unavailable"
        description={extractApiError(taskErrObj, "The requested task could not be found.")}
        action={
          <Link href="/tasks">
            <Button>Back to Tasks</Button>
          </Link>
        }
      />
    );
  }

  const allowedStatuses =
    currentUser.role === "Developer" ? DEV_STATUSES : MANAGER_STATUSES;

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/tasks"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Tasks
        </Link>
      </div>

      <Card padding="p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 mb-2.5">
              <Badge label={task.priority} />
              <Badge label={task.status} pulse={task.status === "In Progress"} />
              {task.is_overdue ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-red-500/15 border border-red-500/30 px-2.5 py-0.5 text-xs font-semibold text-red-600 dark:text-red-400">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Overdue
                </span>
              ) : null}
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-foreground break-words">{task.title}</h2>
            <p className="mt-1 text-sm text-muted break-words">
              Project:{" "}
              <strong className="text-foreground">
                {task.project_name || `#${task.project_id}`}
              </strong>
            </p>
          </div>

          <div className="w-full sm:w-56">
            <Select
              label="Change Status"
              value={task.status}
              disabled={updatingStatus}
              onChange={(e) => handleStatusChange(e.target.value)}
            >
              {allowedStatuses.map((statusOption) => (
                <option key={statusOption} value={statusOption}>
                  {statusOption}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <p className="mt-5 text-sm text-foreground/90 whitespace-pre-wrap break-words leading-relaxed">
          {task.description || "No description provided."}
        </p>

        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 border-t border-border pt-5 text-xs">
          <div className="flex items-center gap-2.5">
            <Avatar name={task.assignee?.name || "?"} src={task.assignee?.avatar_url} size="sm" />
            <div>
              <span className="text-muted block">Assignee</span>
              <strong className="text-foreground text-sm">
                {task.assignee ? task.assignee.name : "Unassigned"}
              </strong>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Avatar name={task.creator?.name || "S"} src={task.creator?.avatar_url} size="sm" />
            <div>
              <span className="text-muted block">Created By</span>
              <strong className="text-foreground text-sm">
                {task.creator ? task.creator.name : "—"}
              </strong>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Calendar className="h-4 w-4 text-muted" />
            <div>
              <span className="text-muted block">Start Date</span>
              <strong className="text-foreground text-sm">{task.start_date || "—"}</strong>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Calendar className={`h-4 w-4 ${task.is_overdue ? "text-red-500" : "text-muted"}`} />
            <div>
              <span className="text-muted block">Due Date</span>
              <strong
                className={`text-sm ${task.is_overdue ? "text-red-500" : "text-foreground"}`}
              >
                {task.due_date || "—"}
              </strong>
            </div>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="flex flex-col">
          <div className="flex items-center gap-2 mb-4">
            <MessageSquare className="h-4 w-4 text-primary" />
            <h3 className="text-base font-semibold text-foreground">
              Comments ({comments.length})
            </h3>
          </div>

          <div className="space-y-3 flex-1 max-h-96 overflow-y-auto mb-4 pr-1">
            {comments.length === 0 ? (
              <p className="text-sm text-muted py-6 text-center">
                No comments yet. Start the discussion below.
              </p>
            ) : (
              comments.map((c) => {
                const isOwn = c.user_id === currentUser.id;
                return (
                  <div
                    key={c.id}
                    className={`flex items-start gap-2.5 ${isOwn ? "flex-row-reverse text-right" : ""}`}
                  >
                    <Avatar name={c.author?.name || `U${c.user_id}`} src={c.author?.avatar_url} size="sm" />
                    <div
                      className={`max-w-[88%] sm:max-w-[82%] rounded-2xl px-3.5 py-2.5 text-sm ${
                        isOwn
                          ? "primary-gradient text-white"
                          : "bg-surface-2 border border-border text-foreground"
                      }`}
                    >
                      <div
                        className={`flex flex-wrap items-center gap-2 mb-1 text-[11px] ${
                          isOwn ? "text-indigo-100 justify-end" : "text-muted"
                        }`}
                      >
                        <span className="font-semibold">
                          {c.author?.name || `User #${c.user_id}`}
                        </span>
                        <span>{new Date(c.created_at).toLocaleString()}</span>
                      </div>
                      <p className="whitespace-pre-wrap break-words">{c.content}</p>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <form onSubmit={handleAddComment} className="space-y-2.5 border-t border-border pt-3">
            <textarea
              rows={2}
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Write a comment..."
              className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
            <Button type="submit" loading={postingComment} size="sm" className="w-full sm:w-auto">
              <Send className="h-3.5 w-3.5" />
              Post Comment
            </Button>
          </form>
        </Card>

        <Card>
          <div className="flex items-center gap-2 mb-4">
            <History className="h-4 w-4 text-primary" />
            <h3 className="text-base font-semibold text-foreground">
              Activity Timeline ({activity.length})
            </h3>
          </div>

          {activity.length === 0 ? (
            <p className="text-sm text-muted py-6 text-center">No activity recorded yet.</p>
          ) : (
            <ol className="relative border-l border-border ml-2 space-y-4 max-h-[28rem] overflow-y-auto pr-2">
              {activity.map((item) => (
                <li key={item.id} className="ml-4">
                  <span className="absolute -left-1.5 mt-1.5 h-3 w-3 rounded-full border-2 border-surface bg-primary" />
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-2">
                    <span className="text-xs font-semibold text-foreground break-words">{item.action}</span>
                    <span className="text-[11px] text-muted shrink-0">
                      {new Date(item.created_at).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-xs text-muted mt-0.5 break-words">
                    By{" "}
                    <span className="font-medium text-foreground">
                      {item.user?.name || "System"}
                    </span>
                    {item.old_value || item.new_value ? (
                      <>
                        {": "}
                        <span>{item.old_value ?? "—"}</span> →{" "}
                        <strong className="text-foreground">{item.new_value ?? "—"}</strong>
                      </>
                    ) : null}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </Card>
      </div>
    </div>
  );
}

export default function TaskDetailsPage() {
  return (
    <ProtectedRoute>
      {(user) => (
        <AppShell user={user} title="Task Details" breadcrumb="Workspace / Tasks / Details">
          <TaskDetailsContent currentUser={user} />
        </AppShell>
      )}
    </ProtectedRoute>
  );
}
