import { requireUser } from "@/utils/supabase/auth";
import UploadForm from "./upload-form";

export default async function Page() {
  await requireUser();
  return <UploadForm />;
}
