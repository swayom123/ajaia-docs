import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireCurrentUserId } from "@/lib/auth";
import { requireDocumentPermission } from "@/lib/authz";
import { updateDocumentSchema } from "@/lib/validation";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const userId = await requireCurrentUserId();
    const authz = await requireDocumentPermission(id, userId, "read");

    if (!authz.ok) {
      return authz.response;
    }

    return NextResponse.json({
      document: authz.document,
      role: authz.role,
    });
  } catch (err) {
    console.error("GET /api/docs/[id] failed:", err);
    return NextResponse.json(
      { error: "Failed to load document" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const userId = await requireCurrentUserId();
    const authz = await requireDocumentPermission(id, userId, "edit");

    if (!authz.ok) {
      return authz.response;
    }

    const body = await request.json().catch(() => null);
    const parsed = updateDocumentSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid update payload" },
        { status: 400 }
      );
    }

    const updated = await prisma.document.update({
      where: { id },
      data: {
        ...(parsed.data.title !== undefined ? { title: parsed.data.title } : {}),
        ...(parsed.data.content !== undefined
          ? { content: parsed.data.content }
          : {}),
      },
      select: {
        id: true,
        title: true,
        content: true,
        ownerId: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return NextResponse.json({
      document: updated,
      role: authz.role,
    });
  } catch (err) {
    console.error("PATCH /api/docs/[id] failed:", err);
    return NextResponse.json(
      { error: "Failed to save document" },
      { status: 500 }
    );
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const userId = await requireCurrentUserId();
    const authz = await requireDocumentPermission(id, userId, "delete");

    if (!authz.ok) {
      return authz.response;
    }

    await prisma.document.delete({ where: { id } });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/docs/[id] failed:", err);
    return NextResponse.json(
      { error: "Failed to delete document" },
      { status: 500 }
    );
  }
}
