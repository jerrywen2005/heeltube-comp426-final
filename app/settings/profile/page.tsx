import { requireUser } from "@/utils/supabase/auth";
import ProfileForm from "./profile-form";

export default async function Page() {
  await requireUser();
  return <ProfileForm />;
}
