import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase belum dikonfigurasi di environment variables." },
      { status: 400 }
    );
  }

  const body = await request.json().catch(() => null);
  const email = String(body?.email ?? "").trim().toLowerCase();
  const password = String(body?.password ?? "");
  const fullName = String(body?.fullName ?? "").trim();
  const householdName = String(body?.householdName ?? "Keluarga Kami").trim();

  if (!email || password.length < 6 || !fullName) {
    return NextResponse.json(
      { error: "Nama lengkap, email, dan password minimal 6 karakter wajib diisi." },
      { status: 400 }
    );
  }

  const supabaseAdmin = createSupabaseAdminClient();
  if (!supabaseAdmin) {
    return NextResponse.json(
      {
        fallbackToClientSignUp: true,
        message: "Service role belum diisi, gunakan client signUp + RPC bootstrap.",
      },
      { status: 200 }
    );
  }

  const { data: existingAdmin } = await supabaseAdmin
    .from("profiles")
    .select("id")
    .limit(1);

  if (existingAdmin && existingAdmin.length > 0) {
    return NextResponse.json(
      {
        error:
          "Pendaftaran publik dinonaktifkan. Silakan login menggunakan akun keluarga yang sudah dibuat.",
      },
      { status: 403 }
    );
  }

  const { data: created, error: createError } =
    await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        full_name: fullName,
      },
    });

  if (createError || !created.user) {
    return NextResponse.json(
      { error: createError?.message ?? "Gagal membuat akun Super Admin." },
      { status: 400 }
    );
  }

  const userId = created.user.id;

  const { data: household, error: hhError } = await supabaseAdmin
    .from("households")
    .insert({
      name: householdName || "Keluarga Kami",
      created_by: userId,
    })
    .select("id")
    .single();

  if (hhError || !household) {
    await supabaseAdmin.auth.admin.deleteUser(userId);
    return NextResponse.json(
      { error: hhError?.message ?? "Gagal membuat data rumah tangga." },
      { status: 500 }
    );
  }

  const { error: profileError } = await supabaseAdmin.from("profiles").insert({
    id: userId,
    household_id: household.id,
    full_name: fullName,
    email,
    role: "super_admin",
    is_active: true,
    avatar_label: "Super Admin",
  });

  if (profileError) {
    await supabaseAdmin.auth.admin.deleteUser(userId);
    return NextResponse.json(
      { error: profileError.message },
      { status: 500 }
    );
  }

  await supabaseAdmin.rpc("seed_household_defaults", {
    p_household_id: household.id,
  });

  return NextResponse.json({
    ok: true,
    userId,
    householdId: household.id,
  });
}
