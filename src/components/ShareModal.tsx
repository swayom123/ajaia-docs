"use client";

import type { Dispatch, SetStateAction } from "react";
import { useEffect, useState } from "react";
import { X, Loader2, AlertCircle, Trash2 } from "lucide-react";

interface ShareUser {
  id: string;
  name: string;
  email: string;
  avatarColor: string;
}

export interface ShareRecord {
  id: string;
  userId: string;
  role: "editor" | "viewer";
  user: ShareUser;
}

interface ShareModalProps {
  onClose: () => void;
  documentId: string;
  documentTitle: string;
  ownerId: string;
  initialShares: ShareRecord[];
  onSharesChanged: Dispatch<SetStateAction<ShareRecord[]>>;
}

export function ShareModal({
  onClose,
  documentId,
  documentTitle,
  ownerId,
  initialShares,
  onSharesChanged,
}: ShareModalProps) {
  const [users, setUsers] = useState<ShareUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingUserId, setSavingUserId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const shares = initialShares;

  useEffect(() => {
    let cancelled = false;

    fetch("/api/users")
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load users");
        return res.json();
      })
      .then((data) => {
        if (!cancelled) {
          const others = (data.users as ShareUser[]).filter(
            (u) => u.id !== ownerId
          );
          setUsers(others);
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load users");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [ownerId]);

  async function handleRoleChange(
    targetUserId: string,
    role: "editor" | "viewer"
  ) {
    setSavingUserId(targetUserId);
    setError(null);
    try {
      const res = await fetch(`/api/docs/${documentId}/share`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: targetUserId, role }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Failed to update permissions");
      }

      const updatedShare = data.share as ShareRecord;
      onSharesChanged((prev) =>
        prev.some((s) => s.userId === targetUserId)
          ? prev.map((s) => (s.userId === targetUserId ? updatedShare : s))
          : [...prev, updatedShare]
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update permissions"
      );
    } finally {
      setSavingUserId(null);
    }
  }

  async function handleRevoke(targetUserId: string) {
    setSavingUserId(targetUserId);
    setError(null);
    try {
      const res = await fetch(
        `/api/docs/${documentId}/share?userId=${encodeURIComponent(targetUserId)}`,
        { method: "DELETE" }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Failed to revoke access");
      }

      onSharesChanged((prev) => prev.filter((s) => s.userId !== targetUserId));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to revoke access");
    } finally {
      setSavingUserId(null);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
    >
      <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl border border-gray-200">
        <div className="flex items-center justify-between mb-1">
          <h2
            id="share-modal-title"
            className="text-lg font-semibold text-gray-900"
          >
            Share &ldquo;{documentTitle || "Untitled Document"}&rdquo;
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <p className="text-sm text-gray-500 mb-4">
          Manage collaborator access for other workspace users.
        </p>

        {error && (
          <div
            className="mb-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700"
            role="alert"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-8 text-sm text-gray-500">
            <Loader2 className="h-5 w-5 animate-spin mr-2" />
            Loading users…
          </div>
        ) : users.length === 0 ? (
          <p className="py-6 text-center text-sm text-gray-500">
            No other users available to share with.
          </p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {users.map((user) => {
              const existing = shares.find((s) => s.userId === user.id);
              const isBusy = savingUserId === user.id;

              return (
                <li
                  key={user.id}
                  className="flex items-center justify-between gap-3 py-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold text-white shrink-0"
                      style={{ backgroundColor: user.avatarColor }}
                    >
                      {user.name.charAt(0).toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {user.name}
                      </p>
                      <p className="text-xs text-gray-500 truncate">
                        {user.email}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <select
                      aria-label={`Access level for ${user.name}`}
                      value={existing?.role ?? "none"}
                      disabled={isBusy}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === "none") {
                          if (existing) handleRevoke(user.id);
                        } else if (val === "editor" || val === "viewer") {
                          handleRoleChange(user.id, val);
                        }
                      }}
                      className="rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-sm text-gray-800 focus:border-blue-500 focus:outline-none disabled:opacity-50"
                    >
                      <option value="none">No access</option>
                      <option value="viewer">Viewer (View only)</option>
                      <option value="editor">Editor (Can edit)</option>
                    </select>

                    {existing && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleRevoke(user.id)}
                        title="Revoke access"
                        aria-label={`Revoke access for ${user.name}`}
                        className="rounded-lg p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                      >
                        {isBusy ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 className="h-4 w-4" />
                        )}
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
