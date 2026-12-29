"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown } from "lucide-react";

export interface SwitcherUser {
  id: string;
  name: string;
  email: string;
  avatarColor: string;
}

interface UserSwitcherProps {
  users: SwitcherUser[];
  currentUserId: string | null;
}

export function UserSwitcher({ users, currentUserId }: UserSwitcherProps) {
  const router = useRouter();
  const [switching, setSwitching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeUser = users.find((u) => u.id === currentUserId) ?? users[0];

  async function handleChange(nextUserId: string) {
    if (!nextUserId || nextUserId === activeUser?.id) return;
    setSwitching(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/switch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: nextUserId }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to switch user");
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Switch failed");
    } finally {
      setSwitching(false);
    }
  }

  if (users.length === 0) {
    return (
      <span className="text-xs text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full">
        No seeded users
      </span>
    );
  }

  return (
    <div className="flex items-center gap-2">
      {error && (
        <span className="text-xs text-red-600" role="alert">
          {error}
        </span>
      )}
      <div className="relative flex items-center gap-2 rounded-full border border-gray-200 bg-gray-50 pl-1.5 pr-3 py-1 hover:bg-gray-100 transition-colors">
        <span
          className="inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold text-white shrink-0"
          style={{ backgroundColor: activeUser?.avatarColor ?? "#1a73e8" }}
          aria-hidden="true"
        >
          {activeUser?.name?.charAt(0).toUpperCase() ?? "?"}
        </span>
        <label htmlFor="user-switcher" className="sr-only">
          Active user
        </label>
        <select
          id="user-switcher"
          value={activeUser?.id ?? ""}
          disabled={switching}
          onChange={(e) => handleChange(e.target.value)}
          className="appearance-none bg-transparent pr-5 text-sm font-medium text-gray-800 focus:outline-none cursor-pointer disabled:opacity-60"
        >
          {users.map((user) => (
            <option key={user.id} value={user.id}>
              {user.name} ({user.email})
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-gray-500" />
      </div>
    </div>
  );
}
