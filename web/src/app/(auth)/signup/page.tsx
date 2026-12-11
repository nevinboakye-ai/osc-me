import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { config } from "@/lib/config";
import { AuthForm } from "@/components/auth/AuthForm";

export const metadata = { title: "Create account" };

export default async function SignUp({ searchParams }: { searchParams: Promise<{ role?: string }> }) {
  const u = await currentUser();
  if (u) redirect(u.role === "educator" ? "/educator" : "/app");
  const { role } = await searchParams;
  return <AuthForm mode="signup" inviteRequired={Boolean(config.inviteCode())} initialRole={role === "educator" ? "educator" : "student"} />;
}
