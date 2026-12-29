import Link from "next/link";
import { ShieldAlert, FileQuestion } from "lucide-react";
import { requireCurrentUserId } from "@/lib/auth";
import { requireDocumentPermission } from "@/lib/authz";
import { DocumentEditor } from "@/components/DocumentEditor";

export const dynamic = "force-dynamic";

export default async function DocumentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const userId = await requireCurrentUserId();
  const authz = await requireDocumentPermission(id, userId, "read");

  if (!authz.ok) {
    const status = authz.response.status;
    const isForbidden = status === 403 || status === 401;

    return (
      <div className="mx-auto mt-16 max-w-md px-4 text-center">
        <div className="rounded-xl border border-gray-200 bg-white p-8 shadow-xs">
          {isForbidden ? (
            <ShieldAlert className="mx-auto h-10 w-10 text-red-500 mb-3" />
          ) : (
            <FileQuestion className="mx-auto h-10 w-10 text-gray-400 mb-3" />
          )}
          <h1 className="text-lg font-semibold text-gray-900">
            {isForbidden ? "Access Denied" : "Document Not Found"}
          </h1>
          <p className="mt-2 text-sm text-gray-600">
            {isForbidden
              ? "The active user does not have permission to view this document. Switch users in the header or return to the dashboard."
              : "This document does not exist or may have been deleted."}
          </p>
          <Link
            href="/"
            className="mt-5 inline-flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <DocumentEditor
      key={`${authz.document.id}-${authz.role}`}
      document={authz.document}
      role={authz.role}
    />
  );
}
