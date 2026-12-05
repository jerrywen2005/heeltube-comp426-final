import { requireUser } from "@/utils/supabase/auth";
import NewChannelForm from "./new-channel-form";

export default async function Page() {
  await requireUser();
  return <NewChannelForm />;
}
