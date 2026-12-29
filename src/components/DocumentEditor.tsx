"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import {
  ArrowLeft,
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Heading1,
  Heading2,
  Pilcrow,
  List,
  ListOrdered,
  Share2,
  Check,
  Loader2,
  AlertCircle,
  Lock,
  Save,
} from "lucide-react";
import { ShareModal, type ShareRecord } from "@/components/ShareModal";

type SaveStatus = "saved" | "unsaved" | "saving" | "error";

interface DocumentEditorProps {
  document: {
    id: string;
    title: string;
    content: string;
    ownerId: string;
    owner: {
      id: string;
      name: string;
      email: string;
      avatarColor: string;
    };
    shares: ShareRecord[];
  };
  role: "owner" | "editor" | "viewer";
}

export function DocumentEditor({ document, role }: DocumentEditorProps) {
  const canEdit = role === "owner" || role === "editor";
  const isOwner = role === "owner";

  const [title, setTitle] = useState(document.title);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");
  const [saveError, setSaveError] = useState<string | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [shares, setShares] = useState<ShareRecord[]>(document.shares);

  const latestTitleRef = useRef(document.title);
  const latestContentRef = useRef(document.content);
  const revisionRef = useRef(0);
  const savedRevisionRef = useRef(0);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
        if (canEdit && revisionRef.current > savedRevisionRef.current) {
          fetch(`/api/docs/${document.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            keepalive: true,
            body: JSON.stringify({
              title: latestTitleRef.current.trim() || "Untitled Document",
              content: latestContentRef.current,
            }),
          }).catch(() => {});
        }
      }
    };
  }, [canEdit, document.id]);

  const persistDocument = useCallback(
    async (nextTitle: string, nextContent: string, targetRevision?: number) => {
      if (!canEdit) return;
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }

      const requestRevision = targetRevision ?? revisionRef.current;
      setSaveStatus("saving");
      setSaveError(null);

      try {
        const res = await fetch(`/api/docs/${document.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: nextTitle.trim() || "Untitled Document",
            content: nextContent,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || "Failed to save document");
        }
        savedRevisionRef.current = Math.max(
          savedRevisionRef.current,
          requestRevision
        );
        if (isMountedRef.current) {
          setSaveStatus(
            revisionRef.current === requestRevision ? "saved" : "unsaved"
          );
        }
      } catch (err) {
        if (isMountedRef.current) {
          setSaveStatus("error");
          setSaveError(
            err instanceof Error ? err.message : "Failed to save document"
          );
        }
      }
    },
    [canEdit, document.id]
  );

  const scheduleAutosave = useCallback(
    (nextTitle: string, nextContent: string) => {
      if (!canEdit) return;
      const nextRevision = ++revisionRef.current;
      setSaveStatus("unsaved");
      setSaveError(null);

      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }

      debounceTimerRef.current = setTimeout(() => {
        persistDocument(nextTitle, nextContent, nextRevision);
      }, 600);
    },
    [canEdit, persistDocument]
  );

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
      }),
      Underline,
    ],
    content: document.content,
    editable: canEdit,
    immediatelyRender: false,
    onUpdate: ({ editor: instance }) => {
      if (!canEdit) return;
      const html = instance.getHTML();
      latestContentRef.current = html;
      scheduleAutosave(latestTitleRef.current, html);
    },
  });

  function handleTitleChange(nextTitle: string) {
    if (!canEdit) return;
    setTitle(nextTitle);
    latestTitleRef.current = nextTitle;
    scheduleAutosave(nextTitle, latestContentRef.current);
  }

  function handleManualSave() {
    persistDocument(latestTitleRef.current, latestContentRef.current);
  }

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-[#f1f3f4] pb-16">
      {/* Document Sub-header */}
      <div className="sticky top-14 z-20 border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <Link
              href="/"
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-sm text-gray-600 hover:bg-gray-100 hover:text-gray-900 shrink-0"
              title="Back to Dashboard"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">Docs</span>
            </Link>

            <input
              type="text"
              value={title}
              disabled={!canEdit}
              onChange={(e) => handleTitleChange(e.target.value)}
              placeholder="Untitled Document"
              aria-label="Document title"
              className="min-w-0 flex-1 rounded-md border border-transparent px-2 py-1 text-base font-semibold text-gray-900 hover:border-gray-200 focus:border-blue-500 focus:bg-white focus:outline-none disabled:cursor-default disabled:hover:border-transparent"
            />
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {/* Save Status Indicator */}
            {canEdit && (
              <div className="flex items-center gap-2">
                {saveStatus === "saving" && (
                  <span className="inline-flex items-center gap-1.5 text-xs text-gray-500">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Saving…
                  </span>
                )}
                {saveStatus === "saved" && (
                  <span className="inline-flex items-center gap-1 text-xs text-gray-500">
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    Saved
                  </span>
                )}
                {saveStatus === "unsaved" && (
                  <span className="text-xs text-amber-600 font-medium">
                    Unsaved changes
                  </span>
                )}
                {saveStatus === "error" && (
                  <button
                    type="button"
                    onClick={handleManualSave}
                    title={saveError ?? "Save failed"}
                    className="inline-flex items-center gap-1 rounded-md bg-red-50 px-2 py-1 text-xs font-medium text-red-700 border border-red-200 hover:bg-red-100"
                  >
                    <AlertCircle className="h-3.5 w-3.5" />
                    Error — Retry
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleManualSave}
                  disabled={saveStatus === "saving"}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                >
                  <Save className="h-3.5 w-3.5" />
                  Save
                </button>
              </div>
            )}

            {isOwner && (
              <button
                type="button"
                onClick={() => setShareOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
              >
                <Share2 className="h-3.5 w-3.5" />
                Share
              </button>
            )}
          </div>
        </div>

        {/* Viewer Read-only Banner */}
        {!canEdit && (
          <div className="border-t border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs font-medium text-amber-800">
            <span className="inline-flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5" />
              View-only mode — You do not have permission to edit this document.
            </span>
          </div>
        )}

        {/* Formatting Toolbar */}
        {canEdit && editor && (
          <div
            className="border-t border-gray-100 bg-gray-50/80"
            role="toolbar"
            aria-label="Text formatting"
          >
            <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-1 px-4 py-1.5 sm:px-6">
              <ToolbarButton
                active={editor.isActive("bold")}
                onClick={() => editor.chain().focus().toggleBold().run()}
                label="Bold"
              >
                <Bold className="h-4 w-4" />
              </ToolbarButton>
              <ToolbarButton
                active={editor.isActive("italic")}
                onClick={() => editor.chain().focus().toggleItalic().run()}
                label="Italic"
              >
                <Italic className="h-4 w-4" />
              </ToolbarButton>
              <ToolbarButton
                active={editor.isActive("underline")}
                onClick={() => editor.chain().focus().toggleUnderline().run()}
                label="Underline"
              >
                <UnderlineIcon className="h-4 w-4" />
              </ToolbarButton>

              <span className="mx-1 h-4 w-px bg-gray-300" aria-hidden="true" />

              <ToolbarButton
                active={editor.isActive("paragraph")}
                onClick={() => editor.chain().focus().setParagraph().run()}
                label="Paragraph"
              >
                <Pilcrow className="h-4 w-4" />
              </ToolbarButton>
              <ToolbarButton
                active={editor.isActive("heading", { level: 1 })}
                onClick={() =>
                  editor.chain().focus().toggleHeading({ level: 1 }).run()
                }
                label="Heading 1"
              >
                <Heading1 className="h-4 w-4" />
              </ToolbarButton>
              <ToolbarButton
                active={editor.isActive("heading", { level: 2 })}
                onClick={() =>
                  editor.chain().focus().toggleHeading({ level: 2 }).run()
                }
                label="Heading 2"
              >
                <Heading2 className="h-4 w-4" />
              </ToolbarButton>

              <span className="mx-1 h-4 w-px bg-gray-300" aria-hidden="true" />

              <ToolbarButton
                active={editor.isActive("bulletList")}
                onClick={() => editor.chain().focus().toggleBulletList().run()}
                label="Bullet List"
              >
                <List className="h-4 w-4" />
              </ToolbarButton>
              <ToolbarButton
                active={editor.isActive("orderedList")}
                onClick={() => editor.chain().focus().toggleOrderedList().run()}
                label="Numbered List"
              >
                <ListOrdered className="h-4 w-4" />
              </ToolbarButton>
            </div>
          </div>
        )}
      </div>

      {/* Paper Canvas */}
      <div className="mx-auto mt-6 max-w-4xl px-4 sm:px-6">
        <div className="tiptap-editor rounded-lg border border-gray-200 bg-white px-8 py-10 shadow-xs sm:px-14 sm:py-12">
          <EditorContent editor={editor} />
        </div>
      </div>

      {isOwner && shareOpen && (
        <ShareModal
          onClose={() => setShareOpen(false)}
          documentId={document.id}
          documentTitle={title}
          ownerId={document.ownerId}
          initialShares={shares}
          onSharesChanged={setShares}
        />
      )}
    </div>
  );
}

function ToolbarButton({
  active,
  onClick,
  label,
  children,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      aria-pressed={active}
      className={`rounded-md p-1.5 transition-colors ${
        active
          ? "bg-blue-100 text-blue-700"
          : "text-gray-700 hover:bg-gray-200/70"
      }`}
    >
      {children}
    </button>
  );
}
