"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import AuthCard from "@/components/auth-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiFetch } from "@/utils/api/client";

function LoginForm() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const confirmFailed = useSearchParams().get("error") === "confirmation";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const login = useMutation({
    mutationFn: () =>
      apiFetch("/api/auth/login", { method: "POST", body: { email, password } }),
    onSuccess: () => {
      // Cached data was fetched while logged out; refetch it as this user.
      queryClient.clear();
      router.push("/");
      router.refresh();
    },
  });

  return (
    <AuthCard
      title="Log in to HeelTube"
      footer={
        <>
          New here? <Link href="/signup" className="underline">Create an account</Link>
        </>
      }
    >
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          login.mutate();
        }}
      >
        <div className="grid gap-2">
          <Label htmlFor="email">UNC email</Label>
          <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="onyen@unc.edu" required />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="password">Password</Label>
          <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </div>
        {confirmFailed && (
          <p className="text-destructive text-sm">That confirmation link is invalid or expired.</p>
        )}
        {login.error && <p className="text-destructive text-sm">{login.error.message}</p>}
        <Button type="submit" disabled={login.isPending}>
          {login.isPending ? "Logging in…" : "Log in"}
        </Button>
      </form>
    </AuthCard>
  );
}

export default function LoginPage() {
  // useSearchParams needs a Suspense boundary in the App Router.
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
