import { requireUser } from "@/utils/supabase/auth";
import SubscriptionsFeed from "./subscriptions-feed";

export default async function Page() {
  await requireUser();
  return <SubscriptionsFeed />;
}
