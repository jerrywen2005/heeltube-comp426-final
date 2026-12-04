"use client";

/**
 * Sign-up posts to our API, which enforces @unc.edu. With email confirmation
 * on, the account is not usable until the user clicks the link we email.
 */

import { useMutation } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import AuthCard from "@/components/auth-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiFetch } from "@/utils/api/client";

export default function SignUpPage() {
  const [form, setForm] = useState({ email: "", displayName: "", username: "", password: "" });
  const set = (field: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [field]: e.target.value });

  const signUp = useMutation({
    mutationFn: () =>
      apiFetch<{ message: string }>("/api/auth/signup", { method: "POST", body: form }),
  });

  const footer = (
    <>
      Already have an account? <Link href="/login" className="underline">Log in</Link>
    </>
  );

  if (signUp.isSuccess) {
    return (
      <AuthCard title="Almost there" footer={footer}>
        <p className="text-center">{signUp.data.message}.</p>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Join HeelTube" footer={footer}>
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          signUp.mutate();
        }}
      >
        <div className="grid gap-2">
          <Label htmlFor="email">UNC email</Label>
          <Input id="email" type="email" value={form.email} onChange={set("email")} placeholder="onyen@unc.edu" required />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="displayName">Display name</Label>
          <Input id="displayName" value={form.displayName} onChange={set("displayName")} placeholder="Rameses" required />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="username">Username</Label>
          <Input id="username" value={form.username} onChange={set("username")} placeholder="rameses" required />
          <p className="text-muted-foreground text-xs">Also your channel URL: /c/{form.username || "username"}</p>
        </div>
        <div className="grid gap-2">
          <Label htmlFor="password">Password</Label>
          <Input id="password" type="password" value={form.password} onChange={set("password")} minLength={8} required />
        </div>
        {signUp.error && <p className="text-destructive text-sm">{signUp.error.message}</p>}
        <Button type="submit" disabled={signUp.isPending}>
          {signUp.isPending ? "Creating account…" : "Sign up"}
        </Button>
      </form>
    </AuthCard>
  );
}
