import { describe, expect, it } from "vitest";
import {
  convertFileContentToHtml,
  MAX_IMPORT_SIZE_BYTES,
  validateImportFile,
} from "@/lib/import";

describe("file import validation and conversion", () => {
  describe("validateImportFile", () => {
    it("accepts .txt and .md files within 2MB", () => {
      expect(validateImportFile({ name: "notes.txt", size: 1024 })).toEqual({
        ok: true,
        extension: ".txt",
        defaultTitle: "notes",
      });

      expect(
        validateImportFile({ name: "Architecture Spec.MD", size: MAX_IMPORT_SIZE_BYTES })
      ).toEqual({
        ok: true,
        extension: ".md",
        defaultTitle: "Architecture Spec",
      });
    });

    it("rejects unsupported file extensions", () => {
      expect(validateImportFile({ name: "report.pdf", size: 500 })).toEqual({
        ok: false,
        error: "Unsupported file type. Please upload a .txt or .md file.",
      });

      expect(validateImportFile({ name: "image.png", size: 500 })).toEqual({
        ok: false,
        error: "Unsupported file type. Please upload a .txt or .md file.",
      });

      expect(validateImportFile({ name: "README", size: 100 })).toEqual({
        ok: false,
        error: "Unsupported file type. Please upload a .txt or .md file.",
      });
    });

    it("rejects files larger than 2MB", () => {
      expect(
        validateImportFile({
          name: "large.md",
          size: MAX_IMPORT_SIZE_BYTES + 1,
        })
      ).toEqual({
        ok: false,
        error: "File exceeds the 2MB maximum size limit.",
      });
    });
  });

  describe("convertFileContentToHtml", () => {
    it("converts Markdown to clean, sanitized HTML", () => {
      const md = "# Hello World\n\n- **Bold** item\n- *Italic* item\n\n<script>alert('xss')</script>";
      const html = convertFileContentToHtml(md, ".md");

      expect(html).toContain("<h1>Hello World</h1>");
      expect(html).toContain("<strong>Bold</strong>");
      expect(html).toContain("<em>Italic</em>");
      expect(html).not.toContain("<script>");
    });

    it("converts plain text lines into escaped paragraphs", () => {
      const txt = "First line with <tag>\n\nThird line";
      const html = convertFileContentToHtml(txt, ".txt");

      expect(html).toBe(
        "<p>First line with &lt;tag&gt;</p><p><br></p><p>Third line</p>"
      );
    });
  });
});
