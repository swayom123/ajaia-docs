import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [users, currentUser] = await Promise.all([
      prisma.user.findMany({
        orderBy: { createdAt: "asc" },
        select: { id: true, name: true, email: true, avatarColor: true },
      }),
      getCurrentUser(),
    ]);

    return NextResponse.json({
      users,
      currentUserId: currentUser?.id ?? null,
    });
  } catch (err) {
    console.error("GET /api/users failed:", err);
    return NextResponse.json(
      { error: "Failed to load users" },
      { status: 500 }
    );
  }
}
