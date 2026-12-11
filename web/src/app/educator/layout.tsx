import { requireUser } from "@/lib/auth";
import { Shell } from "@/components/app/Shell";

export default async function EducatorLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser("educator");
  return (
    <Shell user={user} nav={[
      { href: "/educator", label: "Cohort", icon: "users", exact: true },
      { href: "/sample", label: "Sample report", icon: "file" },
    ]}>{children}</Shell>
  );
}
