import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireCurrentUserId } from "@/lib/auth";
import { createDocumentSchema } from "@/lib/validation";

export async function GET() {
  try {
    const userId = await requireCurrentUserId();
    if (!userId) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const [ownedDocs, sharedRecords] = await Promise.all([
      prisma.document.findMany({
        where: { ownerId: userId },
        orderBy: { updatedAt: "desc" },
        select: {
          id: true,
          title: true,
          createdAt: true,
          updatedAt: true,
          owner: {
            select: { id: true, name: true, email: true, avatarColor: true },
          },
          _count: { select: { shares: true } },
        },
      }),
      prisma.documentShare.findMany({
        where: { userId },
        orderBy: { document: { updatedAt: "desc" } },
        select: {
          role: true,
          document: {
            select: {
              id: true,
              title: true,
              createdAt: true,
              updatedAt: true,
              owner: {
                select: { id: true, name: true, email: true, avatarColor: true },
              },
            },
          },
        },
      }),
    ]);

    const owned = ownedDocs.map((doc) => ({
      id: doc.id,
      title: doc.title,
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
      owner: doc.owner,
      shareCount: doc._count.shares,
      role: "owner" as const,
    }));

    const shared = sharedRecords.map((record) => ({
      id: record.document.id,
      title: record.document.title,
      createdAt: record.document.createdAt,
      updatedAt: record.document.updatedAt,
      owner: record.document.owner,
      role: record.role,
    }));

    return NextResponse.json({ owned, shared });
  } catch (err) {
    console.error("GET /api/docs failed:", err);
    return NextResponse.json(
      { error: "Failed to load documents" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const userId = await requireCurrentUserId();
    if (!userId) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const parsed = createDocumentSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid document payload" },
        { status: 400 }
      );
    }

    const document = await prisma.document.create({
      data: {
        title: parsed.data.title ?? "Untitled Document",
        content: parsed.data.content ?? "<p></p>",
        ownerId: userId,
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

    return NextResponse.json({ document }, { status: 201 });
  } catch (err) {
    console.error("POST /api/docs failed:", err);
    return NextResponse.json(
      { error: "Failed to create document" },
      { status: 500 }
    );
  }
}
