import { marked } from "marked";
import sanitizeHtml from "sanitize-html";

export const MAX_IMPORT_SIZE_BYTES = 2 * 1024 * 1024; // 2MB
export const SUPPORTED_IMPORT_EXTENSIONS = [".txt", ".md"] as const;
export type SupportedImportExtension =
  (typeof SUPPORTED_IMPORT_EXTENSIONS)[number];

export type FileValidationResult =
  | {
      ok: true;
      extension: SupportedImportExtension;
      defaultTitle: string;
    }
  | {
      ok: false;
      error: string;
    };

export function validateImportFile(file: {
  name: string;
  size: number;
}): FileValidationResult {
  const fileName = file.name.trim();
  if (!fileName) {
    return { ok: false, error: "File name is required." };
  }

  const lastDot = fileName.lastIndexOf(".");
  const ext = lastDot >= 0 ? fileName.slice(lastDot).toLowerCase() : "";

  if (ext !== ".txt" && ext !== ".md") {
    return {
      ok: false,
      error: "Unsupported file type. Please upload a .txt or .md file.",
    };
  }

  if (file.size > MAX_IMPORT_SIZE_BYTES) {
    return {
      ok: false,
      error: "File exceeds the 2MB maximum size limit.",
    };
  }

  const baseName = fileName.slice(0, lastDot).trim();
  return {
    ok: true,
    extension: ext,
    defaultTitle: baseName || "Untitled Document",
  };
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const SANITIZE_OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: [
    "p",
    "h1",
    "h2",
    "h3",
    "strong",
    "b",
    "em",
    "i",
    "u",
    "s",
    "ul",
    "ol",
    "li",
    "blockquote",
    "code",
    "pre",
    "br",
    "hr",
    "a",
  ],
  allowedAttributes: {
    a: ["href", "target", "rel"],
  },
  allowedSchemes: ["http", "https", "mailto"],
};

export function convertFileContentToHtml(
  rawContent: string,
  extension: SupportedImportExtension
): string {
  if (extension === ".txt") {
    const normalized = rawContent.replace(/\r\n/g, "\n").trimEnd();
    if (!normalized) return "<p></p>";
    return normalized
      .split("\n")
      .map((line) => (line.length > 0 ? `<p>${escapeHtml(line)}</p>` : "<p><br></p>"))
      .join("");
  }

  const rendered = marked.parse(rawContent, {
    async: false,
    gfm: true,
    breaks: true,
  });

  const sanitized = sanitizeHtml(rendered, SANITIZE_OPTIONS).trim();
  return sanitized || "<p></p>";
}
