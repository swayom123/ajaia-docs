import { describe, expect, it } from "vitest";
import {
  authorizeDocumentAccess,
  canPerformAction,
  resolveDocumentRole,
  type AuthorizableDocument,
} from "@/lib/authz";

const sampleDoc: AuthorizableDocument = {
  ownerId: "user-alice",
  shares: [
    { userId: "user-bob", role: "editor" },
    { userId: "user-charlie", role: "viewer" },
  ],
};

describe("authz", () => {
  describe("resolveDocumentRole", () => {
    it("identifies owner, editor, viewer, and unshared users", () => {
      expect(resolveDocumentRole("user-alice", sampleDoc)).toBe("owner");
      expect(resolveDocumentRole("user-bob", sampleDoc)).toBe("editor");
      expect(resolveDocumentRole("user-charlie", sampleDoc)).toBe("viewer");
      expect(resolveDocumentRole("user-dave", sampleDoc)).toBeNull();
      expect(resolveDocumentRole(null, sampleDoc)).toBeNull();
    });
  });

  describe("canPerformAction", () => {
    it("allows owner to read, edit, share, and delete", () => {
      expect(canPerformAction("owner", "read")).toBe(true);
      expect(canPerformAction("owner", "edit")).toBe(true);
      expect(canPerformAction("owner", "share")).toBe(true);
      expect(canPerformAction("owner", "delete")).toBe(true);
    });

    it("allows editor to read and edit, but not share or delete", () => {
      expect(canPerformAction("editor", "read")).toBe(true);
      expect(canPerformAction("editor", "edit")).toBe(true);
      expect(canPerformAction("editor", "share")).toBe(false);
      expect(canPerformAction("editor", "delete")).toBe(false);
    });

    it("allows viewer to read only", () => {
      expect(canPerformAction("viewer", "read")).toBe(true);
      expect(canPerformAction("viewer", "edit")).toBe(false);
      expect(canPerformAction("viewer", "share")).toBe(false);
      expect(canPerformAction("viewer", "delete")).toBe(false);
    });

    it("denies all actions when role is null", () => {
      expect(canPerformAction(null, "read")).toBe(false);
      expect(canPerformAction(null, "edit")).toBe(false);
      expect(canPerformAction(null, "share")).toBe(false);
      expect(canPerformAction(null, "delete")).toBe(false);
    });
  });

  describe("authorizeDocumentAccess", () => {
    it("returns 401 when userId is missing", () => {
      const res = authorizeDocumentAccess(null, sampleDoc, "read");
      expect(res).toEqual({
        ok: false,
        status: 401,
        error: "Authentication required",
      });
    });

    it("returns 404 when document does not exist", () => {
      const res = authorizeDocumentAccess("user-alice", null, "read");
      expect(res).toEqual({
        ok: false,
        status: 404,
        error: "Document not found",
      });
    });

    it("grants owner full permissions", () => {
      expect(authorizeDocumentAccess("user-alice", sampleDoc, "delete")).toEqual({
        ok: true,
        role: "owner",
      });
      expect(authorizeDocumentAccess("user-alice", sampleDoc, "share")).toEqual({
        ok: true,
        role: "owner",
      });
    });

    it("grants editor read/edit and returns 403 for share/delete", () => {
      expect(authorizeDocumentAccess("user-bob", sampleDoc, "read")).toEqual({
        ok: true,
        role: "editor",
      });
      expect(authorizeDocumentAccess("user-bob", sampleDoc, "edit")).toEqual({
        ok: true,
        role: "editor",
      });
      expect(authorizeDocumentAccess("user-bob", sampleDoc, "share")).toMatchObject({
        ok: false,
        status: 403,
      });
      expect(authorizeDocumentAccess("user-bob", sampleDoc, "delete")).toMatchObject({
        ok: false,
        status: 403,
      });
    });

    it("grants viewer read and returns 403 for edit/share/delete", () => {
      expect(authorizeDocumentAccess("user-charlie", sampleDoc, "read")).toEqual({
        ok: true,
        role: "viewer",
      });
      expect(authorizeDocumentAccess("user-charlie", sampleDoc, "edit")).toMatchObject({
        ok: false,
        status: 403,
      });
      expect(authorizeDocumentAccess("user-charlie", sampleDoc, "share")).toMatchObject({
        ok: false,
        status: 403,
      });
      expect(authorizeDocumentAccess("user-charlie", sampleDoc, "delete")).toMatchObject({
        ok: false,
        status: 403,
      });
    });

    it("returns 403 for unauthorized users", () => {
      expect(authorizeDocumentAccess("user-dave", sampleDoc, "read")).toMatchObject({
        ok: false,
        status: 403,
      });
      expect(authorizeDocumentAccess("user-dave", sampleDoc, "edit")).toMatchObject({
        ok: false,
        status: 403,
      });
    });
  });
});
