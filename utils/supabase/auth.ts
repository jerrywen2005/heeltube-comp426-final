/**
 * For pages that only make sense when logged in (upload, subscriptions,
 * settings): call from the page's Server Component to redirect logged-out
 * visitors to /login before any client code runs. Same pattern as Oriole.
 *
 * Browsing pages stay public and never call this.
 */

import { redirect } from "next/navigation";
import { getSubject } from "@/server/auth/subject";

export async function requireUser() {
  const subject = await getSubject();
  if (!subject) redirect("/login");
  return subject;
}
