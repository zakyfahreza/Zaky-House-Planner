"use client";

import Image from "next/image";
import { useState } from "react";
import {
  Lock,
  Pencil,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserPlus,
  UserX,
  X,
} from "lucide-react";
import { ModalPortal } from "@/components/ModalPortal";
import type { MemberProfile, MemberRole, PlannerSnapshot } from "@/types/planner";

interface AdminMembersTabProps {
  snapshot: PlannerSnapshot;
  onMembersChanged: (members: MemberProfile[]) => void;
}

export function AdminMembersTab({
  snapshot,
  onMembersChanged,
}: AdminMembersTabProps) {
  const isSuperAdmin = snapshot.currentUser.role === "super_admin";

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [avatarLabel, setAvatarLabel] = useState("Istri");
  const [role, setRole] = useState<MemberRole>("member");
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const [editingMember, setEditingMember] = useState<MemberProfile | null>(null);
  const [editFullName, setEditFullName] = useState("");
  const [editAvatarLabel, setEditAvatarLabel] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editRole, setEditRole] = useState<MemberRole>("member");
  const [editIsActive, setEditIsActive] = useState(true);
  const [editNewPassword, setEditNewPassword] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  function openEditModal(member: MemberProfile) {
    setFeedback(null);
    setEditingMember(member);
    setEditFullName(member.full_name);
    setEditAvatarLabel(member.avatar_label);
    setEditEmail(member.email);
    setEditRole(member.role);
    setEditIsActive(member.is_active);
    setEditNewPassword("");
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingMember) return;
    setFeedback(null);

    if (!editFullName.trim() || !editEmail.trim()) {
      setFeedback({
        type: "err",
        text: "Nama lengkap dan email anggota tidak boleh kosong.",
      });
      return;
    }

    if (editNewPassword && editNewPassword.length < 6) {
      setFeedback({
        type: "err",
        text: "Password baru minimal 6 karakter.",
      });
      return;
    }

    const isSelf = editingMember.id === snapshot.currentUser.id;
    const nextRole = isSelf ? editingMember.role : editRole;
    const nextActive = isSelf ? true : editIsActive;
    const nextName = editFullName.trim();
    const nextLabel = editAvatarLabel.trim() || "Anggota";
    const nextEmail = editEmail.trim().toLowerCase();

    if (snapshot.mode === "demo") {
      onMembersChanged(
        snapshot.members.map((m) =>
          m.id === editingMember.id
            ? {
                ...m,
                full_name: nextName,
                avatar_label: nextLabel,
                email: nextEmail,
                role: nextRole,
                is_active: nextActive,
              }
            : m
        )
      );
      setEditingMember(null);
      setFeedback({
        type: "ok",
        text: `Informasi ${nextName} berhasil diperbarui.`,
      });
      return;
    }

    setSavingEdit(true);
    try {
      const res = await fetch("/api/admin/members", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingMember.id,
          full_name: nextName,
          avatar_label: nextLabel,
          email: nextEmail,
          role: nextRole,
          is_active: nextActive,
          ...(editNewPassword ? { new_password: editNewPassword } : {}),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "err",
          text: json.error || "Gagal menyimpan perubahan anggota.",
        });
        return;
      }
      onMembersChanged(
        snapshot.members.map((m) =>
          m.id === editingMember.id ? (json.member as MemberProfile) : m
        )
      );
      setEditingMember(null);
      setFeedback({
        type: "ok",
        text: `Informasi ${nextName} berhasil diperbarui.`,
      });
    } catch {
      setFeedback({ type: "err", text: "Terjadi kesalahan jaringan." });
    } finally {
      setSavingEdit(false);
    }
  }

  if (!isSuperAdmin) {
    return (
      <section className="card-elevated rounded-[24px] p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
          <Lock className="h-6 w-6" />
        </div>
        <h2 className="mt-3 text-base font-bold text-[var(--theme-ink)]">
          Halaman Khusus Super Admin
        </h2>
        <p className="mt-1 text-xs text-[var(--theme-muted)]">
          Hanya akun dengan peran Super Admin yang dapat menambah atau mengatur
          anggota keluarga.
        </p>
      </section>
    );
  }

  async function handleAddMember(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);

    if (!fullName.trim() || !email.trim() || password.length < 6) {
      setFeedback({
        type: "err",
        text: "Nama, email, dan password minimal 6 karakter wajib diisi.",
      });
      return;
    }

    if (snapshot.mode === "demo") {
      const newMember: MemberProfile = {
        id: `demo-member-${Date.now()}`,
        household_id: snapshot.household.id,
        full_name: fullName.trim(),
        email: email.trim().toLowerCase(),
        role,
        is_active: true,
        avatar_label: avatarLabel.trim() || "Anggota",
      };
      onMembersChanged([...snapshot.members, newMember]);
      setFullName("");
      setEmail("");
      setPassword("");
      setFeedback({
        type: "ok",
        text: "Anggota berhasil ditambahkan pada Mode Demo Lokal.",
      });
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/admin/members", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName.trim(),
          email: email.trim().toLowerCase(),
          password,
          role,
          avatar_label: avatarLabel.trim() || "Anggota",
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: "err", text: json.error || "Gagal menambah akun." });
        return;
      }
      onMembersChanged([...snapshot.members, json.member as MemberProfile]);
      setFullName("");
      setEmail("");
      setPassword("");
      setFeedback({
        type: "ok",
        text: `Akun ${json.member.full_name} berhasil dibuat dan langsung aktif!`,
      });
    } catch {
      setFeedback({ type: "err", text: "Terjadi kesalahan jaringan." });
    } finally {
      setLoading(false);
    }
  }

  async function handleToggleActive(member: MemberProfile) {
    setFeedback(null);
    if (member.id === snapshot.currentUser.id) return;

    if (snapshot.mode === "demo") {
      onMembersChanged(
        snapshot.members.map((m) =>
          m.id === member.id ? { ...m, is_active: !m.is_active } : m
        )
      );
      return;
    }

    const res = await fetch("/api/admin/members", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: member.id, is_active: !member.is_active }),
    });
    const json = await res.json();
    if (!res.ok) {
      setFeedback({ type: "err", text: json.error });
      return;
    }
    onMembersChanged(
      snapshot.members.map((m) =>
        m.id === member.id ? (json.member as MemberProfile) : m
      )
    );
  }

  async function handleToggleRole(member: MemberProfile) {
    setFeedback(null);
    if (member.id === snapshot.currentUser.id) return;
    const nextRole: MemberRole =
      member.role === "super_admin" ? "member" : "super_admin";

    if (snapshot.mode === "demo") {
      onMembersChanged(
        snapshot.members.map((m) =>
          m.id === member.id ? { ...m, role: nextRole } : m
        )
      );
      return;
    }

    const res = await fetch("/api/admin/members", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: member.id, role: nextRole }),
    });
    const json = await res.json();
    if (!res.ok) {
      setFeedback({ type: "err", text: json.error });
      return;
    }
    onMembersChanged(
      snapshot.members.map((m) =>
        m.id === member.id ? (json.member as MemberProfile) : m
      )
    );
  }

  async function handleDeleteMember(member: MemberProfile) {
    setFeedback(null);
    if (member.id === snapshot.currentUser.id) return;

    if (snapshot.mode === "demo") {
      onMembersChanged(snapshot.members.filter((m) => m.id !== member.id));
      return;
    }

    const res = await fetch(
      `/api/admin/members?id=${encodeURIComponent(member.id)}`,
      { method: "DELETE" }
    );
    const json = await res.json();
    if (!res.ok) {
      setFeedback({ type: "err", text: json.error });
      return;
    }
    onMembersChanged(snapshot.members.filter((m) => m.id !== member.id));
  }

  return (
    <div className="space-y-5">
      {/* Header Super Admin dengan Nuansa Watercolor */}
      <section className="card-elevated relative overflow-hidden rounded-[24px] p-5">
        <Image
          src="/assets/watercolor-wash.jpg"
          alt=""
          width={900}
          height={400}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover opacity-20 mix-blend-multiply"
        />
        <Image
          src="/assets/botanical-line.png"
          alt=""
          width={333}
          height={683}
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-6 right-2 h-36 w-auto select-none opacity-20"
        />
        <div className="relative z-10 flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--theme-soft)] text-[var(--theme-primary)]">
            <ShieldCheck className="h-6 w-6" />
          </span>
          <div>
            <h2 className="font-display text-xl text-[var(--theme-ink)] sm:text-2xl">
              Pengaturan Anggota{" "}
              <span className="italic text-[var(--theme-primary)]">
                (Super Admin)
              </span>
            </h2>
            <p className="text-xs text-[var(--theme-muted)]">
              Buat dan kelola akun terpisah untuk Istri atau anggota rumah tangga
              agar semua catatan tersinkronisasi.
            </p>
          </div>
        </div>
      </section>

      {/* Form Tambah Anggota */}
      <section className="card-elevated rounded-[24px] p-5">
        <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-[var(--theme-ink)]">
          <UserPlus className="h-4 w-4 text-[var(--theme-primary)]" />
          Tambah Akun Anggota Baru
        </h3>

        <form
          onSubmit={handleAddMember}
          className="grid grid-cols-1 gap-3 sm:grid-cols-2"
        >
          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--theme-muted)]">
              Nama lengkap
            </label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Misal: Siti (Istri)"
              className="w-full rounded-xl border border-[var(--theme-border)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--theme-primary)]"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--theme-muted)]">
              Panggilan / label
            </label>
            <input
              type="text"
              value={avatarLabel}
              onChange={(e) => setAvatarLabel(e.target.value)}
              placeholder="Misal: Istri / Ibu"
              className="w-full rounded-xl border border-[var(--theme-border)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--theme-primary)]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--theme-muted)]">
              Email login
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="istri@email.com"
              className="w-full rounded-xl border border-[var(--theme-border)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--theme-primary)]"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--theme-muted)]">
              Password awal (min. 6 karakter)
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimal 6 karakter"
              className="w-full rounded-xl border border-[var(--theme-border)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--theme-primary)]"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--theme-muted)]">
              Hak akses
            </label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as MemberRole)}
              className="w-full rounded-xl border border-[var(--theme-border)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--theme-primary)]"
            >
              <option value="member">Anggota (Catat &amp; Kelola Menu/Budget)</option>
              <option value="super_admin">Super Admin (Bisa Atur Anggota)</option>
            </select>
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-[var(--theme-primary)] py-2.5 text-sm font-bold text-white hover:bg-[var(--theme-primary-hover)] disabled:opacity-60"
            >
              {loading ? "Membuat Akun..." : "Buat Akun Anggota"}
            </button>
          </div>
        </form>

        {feedback && (
          <p
            className={`mt-3 rounded-xl px-3.5 py-2.5 text-xs font-semibold ${
              feedback.type === "ok"
                ? "bg-emerald-50 text-emerald-800"
                : "bg-red-50 text-red-700"
            }`}
          >
            {feedback.text}
          </p>
        )}
      </section>

      {/* Daftar Anggota Terdaftar */}
      <section className="card-elevated space-y-3 rounded-[24px] p-5">
        <h3 className="text-sm font-bold text-[var(--theme-ink)]">
          Daftar Anggota ({snapshot.members.length})
        </h3>
        {snapshot.members.map((m) => {
          const isSelf = m.id === snapshot.currentUser.id;
          return (
            <div
              key={m.id}
              className="flex flex-col gap-3 rounded-2xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-extrabold text-[var(--theme-ink)]">
                    {m.full_name}
                  </p>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      m.role === "super_admin"
                        ? "bg-[var(--theme-primary)] text-white"
                        : "bg-[var(--theme-soft)] text-[var(--theme-soft-text)]"
                    }`}
                  >
                    {m.role === "super_admin" ? "Super Admin" : m.avatar_label}
                  </span>
                  {!m.is_active && (
                    <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-700">
                      Nonaktif
                    </span>
                  )}
                  {isSelf && (
                    <span className="text-[11px] font-semibold text-[var(--theme-muted)]">
                      (Anda)
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-[var(--theme-muted)]">
                  {m.email}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => openEditModal(m)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--theme-soft-strong)] bg-[var(--theme-soft)]/70 px-3 py-1.5 text-xs font-bold text-[var(--theme-soft-text)] transition hover:bg-[var(--theme-soft)]"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit Info
                </button>
                {!isSelf && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleToggleRole(m)}
                      className="rounded-xl border border-[var(--theme-border)] bg-white px-3 py-1.5 text-xs font-bold text-[var(--theme-ink)] hover:bg-[var(--theme-soft)]"
                    >
                      {m.role === "super_admin"
                        ? "Jadikan Anggota"
                        : "Jadikan Super Admin"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleActive(m)}
                      className="inline-flex items-center gap-1 rounded-xl border border-[var(--theme-border)] bg-white px-3 py-1.5 text-xs font-bold text-[var(--theme-ink)] hover:bg-[var(--theme-soft)]"
                    >
                      {m.is_active ? (
                        <>
                          <UserX className="h-3.5 w-3.5" />
                          Nonaktifkan
                        </>
                      ) : (
                        <>
                          <UserCheck className="h-3.5 w-3.5" />
                          Aktifkan
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteMember(m)}
                      className="inline-flex items-center gap-1 rounded-xl bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Hapus
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </section>

      {/* Modal Centered: Edit Informasi Anggota Keluarga */}
      {editingMember && (
        <ModalPortal>
          <div
            className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
            onClick={() => setEditingMember(null)}
          >
            <form
              onSubmit={handleSaveEdit}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[88dvh] w-full max-w-md space-y-4 overflow-y-auto rounded-[28px] border border-[var(--theme-border)] bg-white p-5 shadow-2xl sm:p-6"
            >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-xl text-[var(--theme-ink)]">
                  Edit Informasi Anggota
                </h3>
                <p className="text-xs text-[var(--theme-muted)]">
                  Ubah nama, panggilan, email, atau hak akses anggota keluarga
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingMember(null)}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--theme-surface-muted)] text-[var(--theme-muted)] hover:text-[var(--theme-ink)]"
                aria-label="Tutup modal edit anggota"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-[var(--theme-muted)]">
                  Nama lengkap
                </label>
                <input
                  type="text"
                  value={editFullName}
                  onChange={(e) => setEditFullName(e.target.value)}
                  className="w-full rounded-xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--theme-primary)] focus:bg-white"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[var(--theme-muted)]">
                  Panggilan / label
                </label>
                <input
                  type="text"
                  value={editAvatarLabel}
                  onChange={(e) => setEditAvatarLabel(e.target.value)}
                  placeholder="Suami / Istri / Anak"
                  className="w-full rounded-xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--theme-primary)] focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[var(--theme-muted)]">
                Email login
              </label>
              <input
                type="email"
                value={editEmail}
                onChange={(e) => setEditEmail(e.target.value)}
                className="w-full rounded-xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--theme-primary)] focus:bg-white"
                required
              />
            </div>

            {editingMember.id !== snapshot.currentUser.id ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[var(--theme-muted)]">
                    Hak akses
                  </label>
                  <select
                    value={editRole}
                    onChange={(e) => setEditRole(e.target.value as MemberRole)}
                    className="w-full rounded-xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] px-3 py-2.5 text-sm outline-none focus:border-[var(--theme-primary)] focus:bg-white"
                  >
                    <option value="member">Anggota</option>
                    <option value="super_admin">Super Admin</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[var(--theme-muted)]">
                    Status akun
                  </label>
                  <select
                    value={editIsActive ? "active" : "inactive"}
                    onChange={(e) => setEditIsActive(e.target.value === "active")}
                    className="w-full rounded-xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] px-3 py-2.5 text-sm outline-none focus:border-[var(--theme-primary)] focus:bg-white"
                  >
                    <option value="active">Aktif</option>
                    <option value="inactive">Nonaktif</option>
                  </select>
                </div>
              </div>
            ) : (
              <p className="rounded-xl bg-[var(--theme-soft)]/70 px-3 py-2 text-[11px] font-medium text-[var(--theme-soft-text)]">
                Anda sedang mengedit profil Super Admin Anda sendiri.
              </p>
            )}

            <div>
              <label className="mb-1 block text-xs font-bold text-[var(--theme-muted)]">
                Password baru (opsional)
              </label>
              <input
                type="password"
                value={editNewPassword}
                onChange={(e) => setEditNewPassword(e.target.value)}
                placeholder="Kosongkan jika tidak mengubah password"
                className="w-full rounded-xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--theme-primary)] focus:bg-white"
              />
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setEditingMember(null)}
                className="flex-1 rounded-2xl border border-[var(--theme-border)] bg-[var(--theme-surface-muted)] py-2.5 text-xs font-bold text-[var(--theme-muted)] hover:text-[var(--theme-ink)]"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="flex-1 rounded-2xl bg-[var(--theme-primary)] py-2.5 text-xs font-bold text-white shadow-xs hover:bg-[var(--theme-primary-hover)] disabled:opacity-60"
              >
                {savingEdit ? "Menyimpan..." : "Simpan Perubahan"}
              </button>
            </div>
          </form>
        </div>
        </ModalPortal>
      )}
    </div>
  );
}
