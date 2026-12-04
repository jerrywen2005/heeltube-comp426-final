/**
 * Zod models for every request body and query string in the API doc.
 * Route handlers validate with these before touching the database, so the
 * handlers themselves can assume well-formed input.
 *
 * The upload limits are shared with the browser so it can reject a file
 * before uploading instead of after.
 */

import { z } from "zod";

export const UNC_EMAIL_DOMAIN = "@unc.edu";

/** Supabase's free plan caps a single file at 50 MB. */
export const MAX_VIDEO_BYTES = 50 * 1024 * 1024;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
/** Avatars show at small sizes, so the Storage bucket allows less. */
export const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

/**
 * Must match each bucket's file_size_limit in
 * supabase/sql/04_storage_policies.sql, or a file passes our check and then
 * fails at Storage with a less helpful error.
 */
export function maxUploadBytes(bucket: UploadBucket): number {
  if (bucket === "videos") return MAX_VIDEO_BYTES;
  if (bucket === "avatars") return MAX_AVATAR_BYTES;
  return MAX_IMAGE_BYTES;
}

const uuid = z.string().uuid();
const optionalText = (max: number) => z.string().trim().max(max).nullish();

/** Usernames double as personal channel handles, so both share one format. */
const handle = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9_]{3,30}$/, "use 3–30 lowercase letters, numbers or _");

export const Pagination = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

// Auth

export const SignUpInput = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email()
    .refine((email) => email.endsWith(UNC_EMAIL_DOMAIN), {
      message: `must be a ${UNC_EMAIL_DOMAIN} address`,
    }),
  password: z.string().min(8, "must be at least 8 characters"),
  username: handle,
  displayName: z.string().trim().min(1).max(50),
});

export const LoginInput = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
});

// Profiles

export const UpdateProfileInput = z.object({
  displayName: z.string().trim().min(1).max(50).optional(),
  bio: optionalText(500),
  avatarPath: z.string().nullish(),
});

// Uploads

export const UploadBucket = z.enum(["videos", "thumbnails", "avatars", "banners"]);
export type UploadBucket = z.infer<typeof UploadBucket>;

export const CreateUploadInput = z
  .object({
    bucket: UploadBucket,
    fileName: z.string().min(1).max(200),
    contentType: z.string().min(1),
    sizeBytes: z.number().int().positive(),
  })
  .superRefine((input, ctx) => {
    const isVideo = input.bucket === "videos";
    const expected = isVideo ? "video/" : "image/";
    const max = maxUploadBytes(input.bucket);
    if (!input.contentType.startsWith(expected)) {
      ctx.addIssue({ code: "custom", path: ["contentType"], message: `must be ${expected}*` });
    }
    if (input.sizeBytes > max) {
      ctx.addIssue({
        code: "custom",
        path: ["sizeBytes"],
        message: `file is larger than ${max / 1024 / 1024} MB`,
      });
    }
  });

// Channels and members

export const OrgKind = z.enum(["club", "class", "organization"]);

export const CreateChannelInput = z.object({
  name: z.string().trim().min(1).max(60),
  handle,
  orgKind: OrgKind,
  description: optionalText(1000),
});

export const UpdateChannelInput = z.object({
  name: z.string().trim().min(1).max(60).optional(),
  description: optionalText(1000),
  avatarPath: z.string().nullish(),
  bannerPath: z.string().nullish(),
});

export const ChannelVideosQuery = Pagination.extend({
  sort: z.enum(["newest", "popular"]).default("newest"),
});

export const AddMemberInput = z.object({ username: handle });

/** Teacher is never granted by hand; it belongs to a class channel's owner. */
export const SetBadgeInput = z.object({
  badge: z.enum(["ta", "officer"]).nullable(),
});

// Videos

export const CreateVideoInput = z.object({
  channelId: uuid,
  title: z.string().trim().min(1).max(100),
  description: optionalText(5000),
  videoPath: z.string().min(1),
  thumbnailPath: z.string().nullish(),
  durationSeconds: z.number().int().min(0).nullish(),
});

export const UpdateVideoInput = z.object({
  title: z.string().trim().min(1).max(100).optional(),
  description: optionalText(5000),
  thumbnailPath: z.string().nullish(),
});

// Comments

export const CommentsQuery = Pagination.extend({ parentId: uuid.optional() });

export const CreateCommentInput = z.object({
  body: z.string().trim().min(1).max(2000),
  parentId: uuid.optional(),
});

// Playlists

export const CreatePlaylistInput = z.object({
  channelId: uuid,
  title: z.string().trim().min(1).max(100),
  description: optionalText(1000),
});

export const UpdatePlaylistInput = z.object({
  title: z.string().trim().min(1).max(100).optional(),
  description: optionalText(1000),
});

export const AddPlaylistVideoInput = z.object({
  videoId: uuid,
  position: z.number().int().min(0).optional(),
});

// Search

export const SearchQuery = Pagination.extend({
  q: z.string().trim().min(1).max(100),
  type: z.enum(["videos", "channels", "all"]).default("all"),
  subscribedOnly: z
    .enum(["true", "false"])
    .default("false")
    .transform((value) => value === "true"),
});
