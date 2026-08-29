import { redirect } from "next/navigation";
import { isAdminAuthenticated } from "@/lib/session/adminAuth";
import { AdminNav } from "@/components/admin/AdminNav";
import { AdminTabsProvider } from "@/components/admin/AdminTabsContext";
import { signOut } from "../login/actions";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const authenticated = await isAdminAuthenticated();

  if (!authenticated) {
    redirect("/admin/login");
  }

  return (
    <AdminTabsProvider>
      <div className="flex flex-1 flex-col">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-silver/10 px-6 py-4">
          <AdminNav />
          <form action={signOut}>
            <button
              type="submit"
              className="font-sans text-sm text-silver/60 transition duration-150 hover:text-rose active:scale-95"
            >
              Sair
            </button>
          </form>
        </header>
        <div className="flex-1 px-6 py-8">{children}</div>
      </div>
    </AdminTabsProvider>
  );
}
