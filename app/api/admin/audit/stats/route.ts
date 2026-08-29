import { NextRequest, NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/server";
import { requireAuditRequest } from "@/lib/admin/audit/guard";
import { getDashboardStats } from "@/lib/admin/audit/queries";

export async function GET(request: NextRequest) {
  const unauthorized = requireAuditRequest(request);
  if (unauthorized) return unauthorized;

  const supabase = createServiceRoleClient();
  const stats = await getDashboardStats(supabase);

  return NextResponse.json(stats);
}
