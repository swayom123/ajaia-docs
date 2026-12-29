import { z } from "zod";

export const createDocumentSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Title cannot be empty")
    .max(200, "Title must be 200 characters or fewer")
    .optional(),
  content: z.string().max(2_000_000, "Content is too large").optional(),
});

export const updateDocumentSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Title cannot be empty")
      .max(200, "Title must be 200 characters or fewer")
      .optional(),
    content: z.string().max(2_000_000, "Content is too large").optional(),
  })
  .refine((data) => data.title !== undefined || data.content !== undefined, {
    message: "At least one of title or content must be provided",
  });

export const shareDocumentSchema = z.object({
  userId: z.string().trim().min(1, "User ID is required"),
  role: z.enum(["editor", "viewer"]),
});

export const revokeShareSchema = z.object({
  userId: z.string().trim().min(1, "User ID is required"),
});

export const switchUserSchema = z.object({
  userId: z.string().trim().min(1, "User ID is required"),
});
