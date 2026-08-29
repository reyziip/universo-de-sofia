import { Hero } from "@/components/home/Hero";
import { isAdminAuthenticated } from "@/lib/session/adminAuth";

export default async function Home() {
  const isAdmin = await isAdminAuthenticated();

  return (
    <main className="relative flex flex-1 flex-col items-center justify-center overflow-hidden">
      <Hero isAdminPreview={isAdmin} />
    </main>
  );
}
