import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import { FileText } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { UserSwitcher } from "@/components/UserSwitcher";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Ajaia Docs",
  description: "Lightweight collaborative document editor",
};

export const dynamic = "force-dynamic";

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  let users: Array<{
    id: string;
    name: string;
    email: string;
    avatarColor: string;
  }> = [];
  let currentUserId: string | null = null;

  try {
    const [allUsers, activeUser] = await Promise.all([
      prisma.user.findMany({
        orderBy: { createdAt: "asc" },
        select: { id: true, name: true, email: true, avatarColor: true },
      }),
      getCurrentUser(),
    ]);
    users = allUsers;
    currentUserId = activeUser?.id ?? null;
  } catch (err) {
    console.error("Failed to load header users:", err);
  }

  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#f8f9fa] text-[#202124]">
        <header className="sticky top-0 z-30 border-b border-gray-200 bg-white">
          <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
            <Link
              href="/"
              className="flex items-center gap-2.5 text-gray-900 hover:opacity-85 transition-opacity"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white">
                <FileText className="h-4 w-4" />
              </span>
              <span className="text-base font-semibold tracking-tight">
                Ajaia Docs
              </span>
            </Link>

            <UserSwitcher users={users} currentUserId={currentUserId} />
          </div>
        </header>

        <main className="flex-1">{children}</main>
      </body>
    </html>
  );
}
