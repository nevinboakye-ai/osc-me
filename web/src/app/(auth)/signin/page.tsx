import { redirect } from "next/navigation";
import { currentUser } from "@/lib/auth";
import { AuthForm } from "@/components/auth/AuthForm";

export const metadata = { title: "Sign in" };

export default async function SignIn() {
  const u = await currentUser();
  if (u) redirect(u.role === "educator" ? "/educator" : "/app");
  return <AuthForm mode="signin" />;
}
