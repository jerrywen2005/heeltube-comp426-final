import type { Badge, OrgKind } from "@/server/models/responses";

/** A member's badge (Teacher, TA, Officer) shown next to their name. */
export function BadgePill({ badge }: { badge: Badge | null }) {
  if (!badge) return null;
  return (
    <span
      className="rounded px-1.5 py-0.5 text-xs font-semibold text-white"
      style={{ backgroundColor: badge.color }}
    >
      {badge.label}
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
