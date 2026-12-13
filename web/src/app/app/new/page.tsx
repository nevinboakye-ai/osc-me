import { requireUser } from "@/lib/auth";
import { config } from "@/lib/config";
import { NewAttempt } from "@/components/app/NewAttempt";

export const metadata = { title: "New attempt" };

export default async function NewPage() {
  await requireUser("student");
  return (
    <div>
      <h1 className="sr-only">New attempt</h1>
      <NewAttempt aiReady={config.provider() === "replay" || Boolean(config.geminiKey())} maxUploadBytes={config.maxUploadBytes()} />
    </div>
  );
}
