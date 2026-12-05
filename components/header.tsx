"use client";

/**
 * Top bar on every page: logo, search, Upload, and the account menu.
 * Logged-out visitors can browse everything and see a Log in button.
 */

import { useQueryClient } from "@tanstack/react-query";
import { LogOut, Plus, Search, Settings, Upload, UserRound } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { ModeToggle } from "@/components/ui/mode-toggle";
import { apiFetch } from "@/utils/api/client";
import { useMe } from "@/utils/api/hooks";
import Logo from "./logo";
import UserAvatar from "./user-avatar";

export default function Header() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: me } = useMe();
  const [query, setQuery] = useState("");

  const logOut = async () => {
    await apiFetch("/api/auth/logout", { method: "POST" });
    // Every cached response may be user-specific (likedByMe, myRole, …).
    queryClient.clear();
    router.push("/");
    router.refresh();
  };

  return (
    <header className="bg-background/90 sticky top-0 z-40 shrink-0 border-b backdrop-blur">
      {/* Navy and Carolina blue stripe across the top of every page. */}
      <div className="from-navy via-carolina to-navy h-1 bg-linear-to-r" />
      <div className="flex h-16 items-center justify-between gap-4 px-4">
        <Link href="/" aria-label="HeelTube home">
          <Logo />
        </Link>

        <form
          className="flex max-w-xl flex-1 items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (query.trim()) router.push(`/search?q=${encodeURIComponent(query.trim())}`);
          }}
        >
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search" />
          <Button type="submit" variant="secondary" size="icon" aria-label="Search">
            <Search />
          </Button>
        </form>

        <div className="flex items-center gap-2">
          <ModeToggle />
          {me ? (
            <>
              <Button onClick={() => router.push("/upload")}>
                <Upload /> Upload
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger>
                  <UserAvatar name={me.profile.displayName} url={me.profile.avatarUrl} />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => router.push(`/c/${me.personalChannel.handle}`)}>
                    <UserRound /> Your channel
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => router.push("/channels/new")}>
                    <Plus /> Create channel
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => router.push("/settings/profile")}>
                    <Settings /> Settings
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={logOut}>
                    <LogOut /> Log out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            me === null && <Button onClick={() => router.push("/login")}>Log in</Button>
          )}
        </div>
      </div>
    </header>
  );
}
