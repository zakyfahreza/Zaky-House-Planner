import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { MemberProfile } from "@/types/planner";

async function requireSuperAdmin() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { error: "Supabase belum dikonfigurasi.", status: 400 as const };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Sesi berakhir, silakan login ulang.", status: 401 as const };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single<MemberProfile>();

  if (!profile || profile.role !== "super_admin" || !profile.is_active) {
    return {
      error: "Akses ditolak. Fitur ini khusus untuk Super Admin.",
      status: 403 as const,
    };
  }

  return { supabase, profile };
}

export async function GET() {
  const auth = await requireSuperAdmin();
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { data, error } = await auth.supabase
    .from("profiles")
    .select("*")
    .eq("household_id", auth.profile.household_id)
    .order("created_at", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ members: data ?? [] });
}

export async function POST(request: Request) {
  const auth = await requireSuperAdmin();
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const supabaseAdmin = createSupabaseAdminClient();
  if (!supabaseAdmin) {
    return NextResponse.json(
      {
        error:
          "SUPABASE_SERVICE_ROLE_KEY belum diisi di environment variables server. Tambahkan key ini di .env.local / Vercel agar Super Admin dapat membuat akun anggota baru.",
      },
      { status: 400 }
    );
  }

  const body = await request.json().catch(() => null);
  const fullName = String(body?.full_name ?? "").trim();
  const email = String(body?.email ?? "").trim().toLowerCase();
  const password = String(body?.password ?? "");
  const role = body?.role === "super_admin" ? "super_admin" : "member";
  const avatarLabel = String(
    body?.avatar_label ?? (role === "super_admin" ? "Super Admin" : "Istri / Anggota")
  ).trim();

  if (!fullName || !email || password.length < 6) {
    return NextResponse.json(
      { error: "Nama, email, dan password minimal 6 karakter wajib diisi." },
      { status: 400 }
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
      { error: createError?.message ?? "Gagal membuat akun anggota." },
      { status: 400 }
    );
  }

  const { data: inserted, error: insertError } = await supabaseAdmin
    .from("profiles")
    .insert({
      id: created.user.id,
      household_id: auth.profile.household_id,
      full_name: fullName,
      email,
      role,
      is_active: true,
      avatar_label: avatarLabel,
    })
    .select("*")
    .single();

  if (insertError) {
    await supabaseAdmin.auth.admin.deleteUser(created.user.id);
    return NextResponse.json({ error: insertError.message }, { status: 500 });
  }

  return NextResponse.json({ member: inserted }, { status: 201 });
}

export async function PATCH(request: Request) {
  const auth = await requireSuperAdmin();
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json().catch(() => null);
  const memberId = String(body?.id ?? "");
  if (!memberId) {
    return NextResponse.json({ error: "ID anggota wajib diisi." }, { status: 400 });
  }

  if (memberId === auth.profile.id && body?.is_active === false) {
    return NextResponse.json(
      { error: "Super Admin tidak bisa menonaktifkan akunnya sendiri." },
      { status: 400 }
    );
  }

  if (memberId === auth.profile.id && body?.role === "member") {
    return NextResponse.json(
      { error: "Anda tidak bisa menurunkan role Anda sendiri dari Super Admin." },
      { status: 400 }
    );
  }

  const updates: Record<string, unknown> = {};
  if (typeof body?.full_name === "string" && body.full_name.trim()) {
    updates.full_name = body.full_name.trim();
  }
  if (typeof body?.avatar_label === "string" && body.avatar_label.trim()) {
    updates.avatar_label = body.avatar_label.trim();
  }
  if (typeof body?.email === "string" && body.email.trim()) {
    updates.email = body.email.trim().toLowerCase();
  }
  if (body?.role === "super_admin" || body?.role === "member") {
    updates.role = body.role;
  }
  if (typeof body?.is_active === "boolean") {
    updates.is_active = body.is_active;
  }

  const supabaseAdmin = createSupabaseAdminClient();
  const dbClient = supabaseAdmin ?? auth.supabase;

  const { data: updated, error: updateError } = await dbClient
    .from("profiles")
    .update(updates)
    .eq("id", memberId)
    .eq("household_id", auth.profile.household_id)
    .select("*")
    .single();

  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 500 });
  }

  if (supabaseAdmin) {
    const authUpdates: {
      email?: string;
      password?: string;
      user_metadata?: { full_name: string };
    } = {};
    if (typeof updates.email === "string") {
      authUpdates.email = updates.email;
    }
    if (typeof body?.new_password === "string" && body.new_password.length >= 6) {
      authUpdates.password = body.new_password;
    }
    if (typeof updates.full_name === "string") {
      authUpdates.user_metadata = { full_name: updates.full_name };
    }
    if (Object.keys(authUpdates).length > 0) {
      await supabaseAdmin.auth.admin.updateUserById(memberId, authUpdates);
    }
  }

  return NextResponse.json({ member: updated });
}

export async function DELETE(request: Request) {
  const auth = await requireSuperAdmin();
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { searchParams } = new URL(request.url);
  const memberId = searchParams.get("id");

  if (!memberId) {
    return NextResponse.json({ error: "ID anggota wajib diisi." }, { status: 400 });
  }

  if (memberId === auth.profile.id) {
    return NextResponse.json(
      { error: "Tidak bisa menghapus akun Anda sendiri." },
      { status: 400 }
    );
  }

  const supabaseAdmin = createSupabaseAdminClient();
  if (!supabaseAdmin) {
    return NextResponse.json(
      { error: "SUPABASE_SERVICE_ROLE_KEY dibutuhkan untuk menghapus akun anggota." },
      { status: 400 }
    );
  }

  const { data: target } = await supabaseAdmin
    .from("profiles")
    .select("id")
    .eq("id", memberId)
    .eq("household_id", auth.profile.household_id)
    .single();

  if (!target) {
    return NextResponse.json({ error: "Anggota tidak ditemukan." }, { status: 404 });
  }

  await supabaseAdmin.auth.admin.deleteUser(memberId);
  return NextResponse.json({ ok: true });
}
