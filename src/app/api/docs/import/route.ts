import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireCurrentUserId } from "@/lib/auth";
import { convertFileContentToHtml, validateImportFile } from "@/lib/import";

export async function POST(request: NextRequest) {
  try {
    const userId = await requireCurrentUserId();
    if (!userId) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const formData = await request.formData().catch(() => null);
    const file = formData?.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Please select a .txt or .md file to upload." },
        { status: 400 }
      );
    }

    const validation = validateImportFile({ name: file.name, size: file.size });
    if (!validation.ok) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const rawText = await file.text();
    const htmlContent = convertFileContentToHtml(rawText, validation.extension);

    const document = await prisma.document.create({
      data: {
        title: validation.defaultTitle.slice(0, 200),
        content: htmlContent,
        ownerId: userId,
      },
      select: {
        id: true,
        title: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return NextResponse.json({ document }, { status: 201 });
  } catch (err) {
    console.error("POST /api/docs/import failed:", err);
    return NextResponse.json(
      { error: "Failed to import document" },
      { status: 500 }
    );
  }
}
