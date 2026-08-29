import { signIn } from "./actions";

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <main className="flex flex-1 items-center justify-center px-6 py-16">
      <form
        action={signIn}
        className="w-full max-w-sm rounded-2xl border border-silver/20 bg-deep-purple/40 p-6 flex flex-col gap-4"
      >
        <h1 className="font-display text-2xl text-ivory mb-2">Painel — login</h1>

        {error && <p className="font-sans text-sm text-rose">Senha incorreta.</p>}

        <label className="flex flex-col gap-1 font-sans text-sm text-silver">
          Senha
          <input
            type="password"
            name="password"
            required
            autoFocus
            className="rounded-lg border border-silver/20 bg-night px-3 py-2 text-ivory focus:border-lilac focus:outline-none"
          />
        </label>

        <button
          type="submit"
          className="mt-2 rounded-full bg-lilac px-6 py-3 text-night font-sans transition duration-150 hover:bg-periwinkle active:scale-95"
        >
          Entrar
        </button>
      </form>
    </main>
  );
}
