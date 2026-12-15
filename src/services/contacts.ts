import { assertNonEmpty } from "@/lib/finance";
import { createClient } from "@/lib/supabase/client";
import { BusinessContact } from "@/types/finance";

export interface CreateContactInput {
  businessId: string;
  kind: "customer" | "supplier";
  name: string;
  phone?: string;
  email?: string;
  notes?: string;
}

export async function getContacts(businessId: string): Promise<BusinessContact[]> {
  if (!businessId) return [];
  const supabase = createClient();
  const { data, error } = await supabase
    .from("business_contacts")
    .select("*")
    .eq("business_id", businessId)
    .order("name", { ascending: true });

  if (error) throw new Error(error.message);

  return (data || []).map((row) => ({
    id: row.id,
    businessId: row.business_id,
    kind: row.kind,
    name: row.name,
    phone: row.phone || undefined,
    email: row.email || undefined,
    notes: row.notes || undefined,
  }));
}

export async function createContact(input: CreateContactInput): Promise<BusinessContact> {
  const businessId = assertNonEmpty(input.businessId, "Business workspace");
  const name = assertNonEmpty(input.name, "Contact name");

  const supabase = createClient();
  const { data, error } = await supabase
    .from("business_contacts")
    .insert({
      business_id: businessId,
      kind: input.kind,
      name,
      phone: input.phone?.trim() || null,
      email: input.email?.trim() || null,
      notes: input.notes?.trim() || null,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);

  return {
    id: data.id,
    businessId: data.business_id,
    kind: data.kind,
    name: data.name,
    phone: data.phone || undefined,
    email: data.email || undefined,
    notes: data.notes || undefined,
  };
}

export async function deleteContact(id: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.from("business_contacts").delete().eq("id", id);
  if (error) throw new Error(error.message);
}
