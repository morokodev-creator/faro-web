import type { SupabaseClient, User } from "@supabase/supabase-js";

export const DEFAULT_CATEGORIES = [
  { name: "Alimentación", type: "expense", monthly_limit: 800, icon: "🍽️" },
  { name: "Transporte", type: "expense", monthly_limit: 300, icon: "🚗" },
  { name: "Hogar", type: "expense", monthly_limit: 1200, icon: "🏠" },
  { name: "Entretenimiento", type: "expense", monthly_limit: 250, icon: "🎬" },
  { name: "Servicios", type: "expense", monthly_limit: 250, icon: "⚡" },
  { name: "Ahorro", type: "expense", monthly_limit: 500, icon: "💰" },
] as const;

export const SEED_SAVINGS_PRODUCTS = [
  {
    entity: "Financiera Efectiva",
    product_name: "Depósito a Plazo Fijo 360 días",
    product_type: "DPF",
    currency: "PEN",
    trea: 7.25,
    min_amount: "Desde S/ 500",
    badge: "Mejor tasa PEN",
    fsd_covered: true,
  },
  {
    entity: "Caja Piura",
    product_name: "Cuenta CTS Súper Rendimiento",
    product_type: "CTS",
    currency: "PEN",
    trea: 7.1,
    min_amount: "Sin mínimo",
    badge: "Top CTS",
    fsd_covered: true,
  },
  {
    entity: "Banco Pichincha",
    product_name: "Cuenta de Ahorro Preferente Digital",
    product_type: "Cuenta de Ahorro",
    currency: "PEN",
    trea: 6.25,
    min_amount: "Desde S/ 500",
    badge: "Liquidez inmediata",
    fsd_covered: true,
  },
  {
    entity: "Alfin Banco",
    product_name: "DPF Digital Dólares 180 días",
    product_type: "DPF",
    currency: "USD",
    trea: 4.85,
    min_amount: "Desde $ 250",
    badge: "Mejor tasa USD",
    fsd_covered: true,
  },
  {
    entity: "BanBif",
    product_name: "Cuenta Ahorro Digital Dólares",
    product_type: "Cuenta de Ahorro",
    currency: "USD",
    trea: 4.1,
    min_amount: "Sin mínimo",
    badge: "Sin mantenimiento",
    fsd_covered: true,
  },
] as const;

/**
 * Ensures a newly registered or first-time authenticated user has:
 * 1. A row in `profiles`
 * 2. At least 1 initial account ("Efectivo", balance 0)
 * 3. The 6 basic categories (Alimentación, Transporte, Hogar, Entretenimiento, Servicios, Ahorro)
 */
export async function ensureUserInitialized(
  supabase: SupabaseClient,
  user: User,
  fullNameOverride?: string
): Promise<void> {
  const fullName =
    fullNameOverride ||
    (user.user_metadata?.full_name as string | undefined) ||
    user.email?.split("@")[0] ||
    "Usuario Faro";

  // 1. Ensure profile exists
  const { data: existingProfile } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", user.id)
    .maybeSingle();

  if (!existingProfile) {
    const { error: profileErr } = await supabase.from("profiles").upsert(
      {
        id: user.id,
        full_name: fullName,
        email: user.email,
      },
      { onConflict: "id" }
    );
    if (profileErr) {
      // Retry with minimal columns if email/full_name differ
      await supabase.from("profiles").upsert({ id: user.id }, { onConflict: "id" });
    }
  }

  // 2. Ensure at least 1 initial account ("Efectivo", saldo 0)
  const { data: existingAccounts } = await supabase
    .from("accounts")
    .select("id")
    .eq("user_id", user.id)
    .limit(1);

  if (!existingAccounts || existingAccounts.length === 0) {
    const { error: accErr } = await supabase.from("accounts").insert({
      user_id: user.id,
      name: "Efectivo",
      type: "cash",
      balance: 0,
      currency: "PEN",
      is_default: true,
      linked_methods: [],
    });
    if (accErr) {
      await supabase.from("accounts").insert({
        user_id: user.id,
        name: "Efectivo",
        type: "cash",
        balance: 0,
        currency: "PEN",
      });
    }
  }

  // 3. Ensure basic categories exist
  const { data: existingCategories } = await supabase
    .from("categories")
    .select("id")
    .eq("user_id", user.id)
    .limit(1);

  if (!existingCategories || existingCategories.length === 0) {
    const rows = DEFAULT_CATEGORIES.map((c) => ({
      user_id: user.id,
      name: c.name,
      type: c.type,
      monthly_limit: c.monthly_limit,
      icon: c.icon,
    }));

    const { error: catErr } = await supabase.from("categories").insert(rows);
    if (catErr) {
      // Fallback without optional icon/type columns if schema is minimal
      const minimalRows = DEFAULT_CATEGORIES.map((c) => ({
        user_id: user.id,
        name: c.name,
        monthly_limit: c.monthly_limit,
      }));
      await supabase.from("categories").insert(minimalRows);
    }
  }
}
