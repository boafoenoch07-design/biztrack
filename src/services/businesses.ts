import { assertNonEmpty } from "@/lib/finance";
import { createClient } from "@/lib/supabase/client";
import { BusinessRole, BusinessWorkspace } from "@/types/finance";

export const ACTIVE_BUSINESS_KEY = "biztrack:active_business_id";

export function readCachedBusinessId(): string {
  try {
    return localStorage.getItem(ACTIVE_BUSINESS_KEY) ?? "";
  } catch {
    return "";
  }
}

export function cacheBusinessId(id: string) {
  try {
    if (id) {
      localStorage.setItem(ACTIVE_BUSINESS_KEY, id);
    } else {
      localStorage.removeItem(ACTIVE_BUSINESS_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export async function getBusinesses(): Promise<BusinessWorkspace[]> {
  const supabase = createClient();
  const { data: userRes } = await supabase.auth.getUser();
  if (!userRes.user) return [];

  const [{ data: bizRows, error: bizErr }, { data: memberRows }] = await Promise.all([
    supabase
      .from("businesses")
      .select("id, name, legacy_workspace")
      .order("created_at", { ascending: true }),
    supabase
      .from("business_members")
      .select("business_id, role")
      .eq("user_id", userRes.user.id)
      .eq("status", "active"),
  ]);

  if (bizErr) {
    throw new Error(bizErr.message);
  }

  const roleMap = new Map<string, BusinessRole>();
  (memberRows || []).forEach((m) => {
    roleMap.set(m.business_id, m.role as BusinessRole);
  });

  return (bizRows || []).map((b) => ({
    id: b.id,
    name: b.name,
    role: roleMap.get(b.id) ?? "owner",
    legacyWorkspace: Boolean(b.legacy_workspace),
  }));
}

export async function createBusiness(name: string): Promise<string> {
  const cleanName = assertNonEmpty(name, "Business name");
  const supabase = createClient();
  const { data, error } = await supabase.rpc("create_business", {
    p_name: cleanName,
  });

  if (error) {
    throw new Error(error.message);
  }
  return String(data);
}
