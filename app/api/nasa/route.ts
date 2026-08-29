import { NextRequest, NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { requireSession } from "@/lib/session/session";

/**
 * Galeria "O céu no dia em que Sofia nasceu" (seção 12). Liberada depois
 * que o Capítulo 4 é concluído.
 */
export async function GET(request: NextRequest) {
  const supabase = createServiceRoleClient();
  const [session, { data: items, error }] = await Promise.all([
    requireSession(request, supabase),
    supabase
      .from("nasa_items")
      .select("id, order_index, image_url, object_name, year, description, credit, source_url")
      .order("order_index", { ascending: true }),
  ]);

  if (!session) {
    return NextResponse.json({ error: "Sessão não encontrada." }, { status: 401 });
  }

  if (session.current_chapter <= 4) {
    return NextResponse.json(
      { error: "Esta seção ainda não foi desbloqueada." },
      { status: 403 }
    );
  }

  if (error) {
    return NextResponse.json({ error: "Erro ao carregar galeria." }, { status: 500 });
  }

  return NextResponse.json({
    items,
    selectedItemId: session.nasa_selected_item_id,
  });
}
