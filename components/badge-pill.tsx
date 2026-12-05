import type { Badge, OrgKind } from "@/server/models/responses";

/**
 * Badge colors come from the database, and the lighter ones (TA's Carolina
 * blue, Officer's light blue) are hard to read with white text, so pale
 * colors get navy text instead.
 */
function textColorFor(hex: string) {
  const n = parseInt(hex.replace("#", ""), 16);
  const brightness = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return brightness > 0.5 ? "#13294B" : "#FFFFFF";
}

/** A member's badge (Teacher, TA, Officer) shown next to their name. */
export function BadgePill({ badge }: { badge: Badge | null }) {
  if (!badge) return null;
  return (
    <span
      // The ring keeps the navy Teacher badge visible on the dark navy theme.
      className="ring-carolina/50 rounded px-1.5 py-0.5 text-xs font-semibold ring-1 ring-inset"
      style={{ backgroundColor: badge.color, color: textColorFor(badge.color) }}
    >
      {badge.label}
    </span>
  );
}

/** Marks a channel's owner. Not a badge: owners have this role in every kind of channel. */
export function OwnerPill() {
  return (
    <span className="border-carolina/60 text-primary rounded border px-1.5 py-0.5 text-xs font-semibold">
      Owner
    </span>
  );
}

const ORG_LABELS: Record<OrgKind, string> = {
  club: "Club",
  class: "Class",
  organization: "Org",
};

/** The Club / Class / Org label on an org channel. */
export function OrgKindLabel({ orgKind }: { orgKind: OrgKind | null }) {
  if (!orgKind) return null;
  return (
    <span className="border-border text-muted-foreground rounded border px-1.5 py-0.5 text-xs">
      {ORG_LABELS[orgKind]}
    </span>
  );
}
