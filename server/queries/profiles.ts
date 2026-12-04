import type { profilesTable } from "@/server/db/schema";
import type { ProfileSummary, ProfileWithBio } from "@/server/models/responses";
import { publicUrl } from "./storage";

export type ProfileRow = typeof profilesTable.$inferSelect;

export const toProfileSummary = (p: ProfileRow): ProfileSummary => ({
  id: p.id,
  username: p.username,
  displayName: p.displayName,
  avatarUrl: publicUrl("avatars", p.avatarPath),
});

export const toProfileWithBio = (p: ProfileRow): ProfileWithBio => ({
  ...toProfileSummary(p),
  bio: p.bio,
});
