# RumahZaky — Planner Keuangan & Menu Masakan 30 Hari Keluarga

Aplikasi web **mobile-first (PWA)** untuk mengatur budgeting rumah tangga dan rencana menu masakan 30 hari berdua (Suami & Istri) dengan **Next.js (App Router)**, **Supabase**, dan siap di-deploy lewat **GitHub → Vercel**.

## Fitur Utama

1. **Budgeting & Alokasi Pos Pemasukan**
   - Catat pemasukan dan bagi ke pos kebutuhan: **Kontrakan**, **Hutang / Cicilan**, **Listrik**, **Kuota Internet**, **Belanja Sayur & Masak**, **Belanja Makanan / Jajan**, **Bensin**, dan **Dana Cadangan Servis Motor (Oli, dll)**.
   - Tampilan **Saldo Aman Dibelanjakan (*Safe to Spend*)**, pelacakan status tagihan wajib (`Bayar / Lunas`), serta tombol **Catat Cepat (`+`)** di HP.
2. **Planner Menu & Resep 30 Hari (2x Masak Sehari)**
   - Dirancang khusus untuk pola **1x belanja pagi di tukang sayur** untuk **2x masak (Pagi & Malam)** dengan bahan dasar yang saling terhubung namun diolah berbeda.
   - Pilihan lauk fokus pada **Telur, Tahu, Tempe, Ikan** dan sayur **Tumis & Berkuah**.
   - Langsung berfungsi tanpa API Key lewat **Smart Curated Generator**, dan mendukung **Gemini API** secara opsional jika `GEMINI_API_KEY` diisi.
3. **Daftar Belanja Tukang Sayur Otomatis**
   - Mengelompokkan bahan untuk **Pagi Ini**, **3 Hari ke Depan**, atau **Minggu 1–4**.
   - Checklist interaktif di HP, tombol **Salin ke WhatsApp**, dan tombol **Catat ke Pengeluaran Sayur**.
4. **2 Akun Terpisah & Manajemen Anggota Khusus Super Admin**
   - Akun pertama menjadi **Super Admin** yang memiliki menu **Atur Anggota** untuk membuat/mengelola akun terpisah untuk Istri atau anggota keluarga lain.

---

## Panduan Setup Supabase, GitHub & Vercel

### 1. Siapkan Database Supabase (Gratis)
1. Buka [supabase.com](https://supabase.com), buat project baru.
2. Masuk ke **SQL Editor → New Query**, salin seluruh isi file [`supabase/schema.sql`](supabase/schema.sql), lalu klik **Run**.
3. Buka **Project Settings → API**, catat:
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` key → `SUPABASE_SERVICE_ROLE_KEY` *(diperlukan agar Super Admin bisa langsung membuat akun Istri/anggota di aplikasi)*

### 2. (Opsional) Mendapatkan Gemini API Key Gratis
1. Kunjungi [aistudio.google.com/apikey](https://aistudio.google.com/apikey) dan login dengan akun Google.
2. Klik **Create API Key** dan salin key-nya ke `GEMINI_API_KEY`.
3. Jika belum diisi, tombol **Acak / Generate Menu 30 Hari** tetap bekerja menggunakan bank resep lokal.

### 3. Jalankan Secara Lokal
Salin `.env.example` menjadi `.env.local`, isi kredensial Supabase, lalu jalankan:

```bash
npm install
npm run dev
```

*(Tanpa `.env.local`, aplikasi juga menyediakan **Mode Demo Lokal** agar bisa langsung dicoba di browser.)*

### 4. Deploy ke GitHub & Vercel
1. Push repository ini ke **GitHub**.
2. Buka [vercel.com](https://vercel.com), klik **Add New Project**, pilih repository GitHub Anda.
3. Pada bagian **Environment Variables**, masukkan `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, dan (opsional) `GEMINI_API_KEY`.
4. Klik **Deploy**. Setelah live, buka link Vercel di HP istri, lalu pilih **Add to Home Screen / Tambahkan ke Layar Utama** agar tampil seperti aplikasi native.
