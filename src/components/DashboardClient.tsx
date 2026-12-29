"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  FilePlus2,
  FileUp,
  FileText,
  Trash2,
  Loader2,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { ImportModal } from "@/components/ImportModal";

interface DocSummary {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  role: "owner" | "editor" | "viewer";
  shareCount?: number;
  owner: {
    id: string;
    name: string;
    email: string;
    avatarColor: string;
  };
}

interface DashboardClientProps {
  currentUserId: string | null;
}

function formatUpdatedAt(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function RoleBadge({ role }: { role: DocSummary["role"] }) {
  if (role === "owner") {
    return (
      <span className="inline-flex items-center rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700 border border-blue-200">
        Owner
      </span>
    );
  }
  if (role === "editor") {
    return (
      <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 border border-emerald-200">
        Shared • Can edit
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-700 border border-gray-200">
      Shared • View only
    </span>
  );
}

export function DashboardClient({ currentUserId }: DashboardClientProps) {
  const router = useRouter();
  const [owned, setOwned] = useState<DocSummary[]>([]);
  const [shared, setShared] = useState<DocSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [importOpen, setImportOpen] = useState(false);

  const loadDocuments = useCallback(async (showSpinner = true) => {
    if (showSpinner) {
      setLoading(true);
    }
    setError(null);
    try {
      const res = await fetch("/api/docs", { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Failed to load documents");
      }
      setOwned(data.owned ?? []);
      setShared(data.shared ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load documents");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/docs", { cache: "no-store" })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || "Failed to load documents");
        }
        return data;
      })
      .then((data) => {
        if (!cancelled) {
          setOwned(data.owned ?? []);
          setShared(data.shared ?? []);
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load documents"
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [currentUserId]);

  async function handleCreateDocument() {
    setCreating(true);
    setError(null);
    try {
      const res = await fetch("/api/docs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "Untitled Document" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Failed to create document");
      }
      router.push(`/docs/${data.document.id}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to create document"
      );
      setCreating(false);
    }
  }

  async function handleDelete(doc: DocSummary) {
    if (
      !window.confirm(
        `Delete "${doc.title}"? This action cannot be undone.`
      )
    ) {
      return;
    }

    setDeletingId(doc.id);
    setError(null);
    try {
      const res = await fetch(`/api/docs/${doc.id}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Failed to delete document");
      }
      setOwned((prev) => prev.filter((d) => d.id !== doc.id));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to delete document"
      );
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      {/* Top Action Bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-8">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Documents</h1>
          <p className="mt-1 text-sm text-gray-500">
            Create, import, and collaborate on rich-text documents.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setImportOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-xs hover:bg-gray-50 transition-colors"
          >
            <FileUp className="h-4 w-4 text-gray-500" />
            Import (.md / .txt)
          </button>
          <button
            type="button"
            onClick={handleCreateDocument}
            disabled={creating}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-xs hover:bg-blue-700 disabled:opacity-60 transition-colors"
          >
            {creating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <FilePlus2 className="h-4 w-4" />
            )}
            New Document
          </button>
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div
          className="mb-6 flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          role="alert"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => loadDocuments(true)}
            className="inline-flex items-center gap-1.5 rounded-md border border-red-300 bg-white px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </button>
        </div>
      )}

      {/* Loading State */}
      {loading ? (
        <div className="space-y-8">
          {[0, 1].map((section) => (
            <div key={section}>
              <div className="h-5 w-36 rounded bg-gray-200 animate-pulse mb-4" />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {[0, 1, 2].map((card) => (
                  <div
                    key={card}
                    className="h-32 rounded-xl border border-gray-200 bg-white p-5 animate-pulse"
                  >
                    <div className="h-4 w-2/3 rounded bg-gray-200 mb-3" />
                    <div className="h-3 w-1/3 rounded bg-gray-100 mb-6" />
                    <div className="h-5 w-20 rounded-full bg-gray-100" />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-10">
          {/* Owned by me */}
          <section aria-labelledby="owned-heading">
            <div className="flex items-center justify-between mb-4">
              <h2
                id="owned-heading"
                className="text-base font-semibold text-gray-900"
              >
                Owned by me
              </h2>
              <span className="text-xs text-gray-500">
                {owned.length} {owned.length === 1 ? "document" : "documents"}
              </span>
            </div>

            {owned.length === 0 ? (
              <div className="rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center">
                <FileText className="mx-auto h-8 w-8 text-gray-400 mb-2" />
                <p className="text-sm font-medium text-gray-800">
                  No documents yet
                </p>
                <p className="mt-1 text-xs text-gray-500">
                  Create a blank document or import a .md / .txt file to get
                  started.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {owned.map((doc) => (
                  <div
                    key={doc.id}
                    className="group relative flex flex-col justify-between rounded-xl border border-gray-200 bg-white p-5 shadow-2xs hover:border-blue-300 hover:shadow-sm transition-all"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={`/docs/${doc.id}`}
                        className="font-medium text-gray-900 hover:text-blue-600 line-clamp-2 after:absolute after:inset-0"
                      >
                        {doc.title}
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleDelete(doc)}
                        disabled={deletingId === doc.id}
                        aria-label={`Delete ${doc.title}`}
                        className="relative z-10 rounded-lg p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                      >
                        {deletingId === doc.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 className="h-4 w-4" />
                        )}
                      </button>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-2">
                      <RoleBadge role={doc.role} />
                      <span className="text-xs text-gray-500">
                        Updated {formatUpdatedAt(doc.updatedAt)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Shared with me */}
          <section aria-labelledby="shared-heading">
            <div className="flex items-center justify-between mb-4">
              <h2
                id="shared-heading"
                className="text-base font-semibold text-gray-900"
              >
                Shared with me
              </h2>
              <span className="text-xs text-gray-500">
                {shared.length} {shared.length === 1 ? "document" : "documents"}
              </span>
            </div>

            {shared.length === 0 ? (
              <div className="rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center">
                <p className="text-sm font-medium text-gray-800">
                  Nothing shared with you yet
                </p>
                <p className="mt-1 text-xs text-gray-500">
                  Documents shared by other workspace users will appear here.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {shared.map((doc) => (
                  <Link
                    key={doc.id}
                    href={`/docs/${doc.id}`}
                    className="flex flex-col justify-between rounded-xl border border-gray-200 bg-white p-5 shadow-2xs hover:border-blue-300 hover:shadow-sm transition-all"
                  >
                    <div>
                      <p className="font-medium text-gray-900 line-clamp-2">
                        {doc.title}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        Owner: {doc.owner.name}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-2">
                      <RoleBadge role={doc.role} />
                      <span className="text-xs text-gray-500">
                        Updated {formatUpdatedAt(doc.updatedAt)}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      <ImportModal isOpen={importOpen} onClose={() => setImportOpen(false)} />
    </div>
  );
}
