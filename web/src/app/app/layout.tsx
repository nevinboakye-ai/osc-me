import { requireUser } from "@/lib/auth";
import { Shell } from "@/components/app/Shell";

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser("student");
  return (
    <Shell user={user} nav={[
      { href: "/app", label: "Dashboard", icon: "grid", exact: true },
      { href: "/app/new", label: "New attempt", icon: "plus" },
      { href: "/app/attempts", label: "My attempts", icon: "list" },
      { href: "/app/guide", label: "Station guide", icon: "book" },
      { href: "/sample", label: "Sample report", icon: "file" },
    ]}>{children}</Shell>
  );
}
