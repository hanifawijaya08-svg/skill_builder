export type GuideCategory = "menu" | "studio" | "install";

export type GuideTip = {
  title: string;
  text: string;
  tone: "info" | "warn" | "success";
};

export type GuideSection = {
  id: string;
  category: Exclude<GuideCategory, "install">;
  badge: string;
  title: string;
  route: string;
  actionHref?: string;
  actionLabel?: string;
  summary: string;
  steps: string[];
  highlights?: string[];
  tip?: GuideTip;
};

export const WORKFLOW_OVERVIEW = [
  { step: "1", title: "Login", desc: "Masuk aman ke workspace pribadi." },
  { step: "2", title: "Buat / Pilih", desc: "Dari nol, Template, atau Import ZIP/.md." },
  { step: "3", title: "Atur Studio", desc: "Design DNA, Test Strategy, & aturan kerja." },
  { step: "4", title: "Validasi", desc: "Cek otomatis bebas error sebelum ekspor." },
  { step: "5", title: "Ekspor ZIP", desc: "Pasang di Google Antigravity." },
] as const;

export const GUIDE_SECTIONS: GuideSection[] = [
  {
    id: "login",
    category: "menu",
    badge: "Akses",
    title: "Login & Navigasi Sidebar",
    route: "/login",
    summary: "Aplikasi dilindungi login pribadi. Semua menu utama selalu tampil di bilah kiri (komputer) atau tombol Menu (HP/tablet).",
    steps: [
      "Buka aplikasi di browser; jika belum masuk, Anda diarahkan ke halaman Sign in (/login).",
      "Masukkan Email akun terdaftar (contoh: nama@email.com) dan Password, lalu klik Sign in.",
      "Di komputer, gunakan 8 menu di sidebar kiri. Di HP/tablet, tekan tombol Menu di kiri atas dan Close menu atau Esc untuk menutup.",
      "Untuk keluar dengan aman, gulir ke bagian bawah sidebar lalu klik Sign out.",
    ],
  },
  {
    id: "dashboard",
    category: "menu",
    badge: "Menu 1",
    title: "Dashboard",
    route: "/dashboard",
    actionHref: "/dashboard",
    actionLabel: "Buka Dashboard",
    summary: "Beranda utama untuk memantau seluruh proyek skill, status terakhir, dan pintasan cepat dalam sekali lihat.",
    steps: [
      "Klik 4 kartu statistik (Total Skills, Drafts, Validated, Exported) untuk langsung menyaring daftar di My Skills.",
      "Lihat hingga 5 proyek terbaru di bagian Recent Skills dan klik Open untuk langsung melanjutkannya.",
      "Gunakan panel Quick Actions untuk lompat cepat ke My Skills, Templates, Import Skill, Design DNA, atau Validation Center.",
      "Cek Builder Availability untuk memastikan fitur yang aktif (Frontend Guided/Visual/AI & Testing Skill Builder Tahap 2).",
    ],
  },
  {
    id: "create-skill",
    category: "menu",
    badge: "Menu 2",
    title: "Create Skill — Wizard 5 Langkah",
    route: "/skills/new",
    actionHref: "/skills/new",
    actionLabel: "Buka Create Skill",
    summary: "Alur berurutan 5 langkah untuk membuat skill Frontend maupun Testing dari nol sampai paket ZIP siap pakai.",
    steps: [
      "Langkah 1 (Create): Pilih Frontend Skill Builder atau Testing Skill Builder, titik mulai, dan mode kerja (Guided, Visual / Strategy Studio, atau AI-Assisted khusus Frontend).",
      "Langkah 2 (Details): Isi Skill Display Name, Slug (nama folder otomatis), Description (jelaskan fungsi dan kapan AI wajib memakainya, maks. 1.024 karakter), Category, Version (1.0.0), dan Tags opsional.",
      "Langkah 3 (Design DNA / Test Strategy): Untuk Frontend pilih tema warna atau buka Visual Studio; untuk Testing pilih profil QA & piramida tes di Test Strategy Studio.",
      "Langkah 4 (Rules): Pilih aturan dari 4 tab checklist, urutkan prioritas Workflow dengan panah ↑ / ↓, dan tambahkan aturan pribadi bila perlu.",
      "Langkah 5 (Review, Validate & Export): Tinjau 4 file Markdown, jalankan validasi hingga 0 Error, lalu buat snapshot dan unduh ZIP.",
    ],
    tip: {
      title: "Tips Description yang Efektif",
      text: "Selalu tambahkan kalimat pemicu yang jelas seperti “Gunakan saat membuat atau meninjau halaman web admin…” agar Google Antigravity tahu kapan harus memuat skill Anda otomatis.",
      tone: "info",
    },
  },
  {
    id: "my-skills-import",
    category: "menu",
    badge: "Menu 3",
    title: "My Skills & Import Skill",
    route: "/skills · /skills/import",
    actionHref: "/skills",
    actionLabel: "Buka My Skills",
    summary: "Kelola seluruh skill yang pernah dibuat, duplikat untuk eksperimen aman, arsipkan proyek lama, atau impor SKILL.md / ZIP.",
    steps: [
      "Gunakan kotak Search by name, description or tag, dropdown Status (All, Draft, Validated, Exported, Archived), dan Sort (Last updated / Name A–Z).",
      "Klik Open untuk mengedit, Duplicate untuk membuat salinan aman berakhiran -copy, atau Archive / Restore untuk menyembunyikan/memulihkan tanpa menghapus data.",
      "Untuk membawa skill lama masuk, klik Import Skill (/skills/import), lalu pilih tab Paste or Upload SKILL.md atau Upload ZIP Package (≤ 2 MB).",
      "Sistem otomatis mengenali paket Frontend maupun Testing, menolak path traversal berbahaya, dan menjaga catatan pengguna di ## Custom instructions.",
    ],
    tip: {
      title: "Keamanan Import",
      text: "Hanya 4 file inti skill yang diizinkan dari ZIP (maks. 2 MB terkompresi / 4 MB terekstrak) dan tidak ada kode yang dieksekusi saat impor.",
      tone: "success",
    },
  },
  {
    id: "templates",
    category: "menu",
    badge: "Menu 4",
    title: "Templates Library",
    route: "/templates",
    actionHref: "/templates",
    actionLabel: "Buka Templates",
    summary: "Mulai cepat dari 7 template kurasi siap pakai: 4 template Frontend (lolos WCAG AA) dan 3 template Testing QA.",
    steps: [
      "Klik filter All, Frontend, atau Testing di bagian atas untuk memilih jenis skill yang dibutuhkan.",
      "Gunakan Search templates dan dropdown Category untuk mempersempit pilihan.",
      "Periksa cuplikan palet warna (Frontend) atau distribusi piramida tes (Testing) di tiap kartu.",
      "Klik Use Template — proyek baru langsung dibuat dan terbuka di Visual Studio (Frontend) atau Strategy Studio (Testing).",
    ],
  },
  {
    id: "design-dna",
    category: "menu",
    badge: "Menu 5",
    title: "Design DNA Library & Editor",
    route: "/design-dna",
    actionHref: "/design-dna",
    actionLabel: "Buka Design DNA",
    summary: "Perpustakaan tema warna, tipografi, spacing, radius, dan shadow yang dapat dipakai ulang di banyak proyek Frontend.",
    steps: [
      "Tema Built-in tidak dapat ditimpa langsung sehingga aman dijadikan titik awal.",
      "Pilih satu tema lalu klik Duplicate & Customize untuk membuat tema Custom milik sendiri.",
      "Di Design DNA Editor, bila ada teks kurang kontras (< 4.5:1), klik Auto-Fix Contrast untuk penyesuaian otomatis 1 klik.",
      "Aktifkan kartu Dark Palette (Optional) dengan Enable & Generate Dark Palette bila ingin mengekspor pasangan warna Light & Dark.",
      "Gunakan Export JSON atau Export CSS untuk langsung menyalin variabel desain ke proyek web.",
    ],
  },
  {
    id: "validation",
    category: "menu",
    badge: "Menu 6",
    title: "Validation Center",
    route: "/validation",
    actionHref: "/validation",
    actionLabel: "Buka Validation Center",
    summary: "Pusat pemeriksaan kelayakan otomatis untuk seluruh skill sebelum diekspor ke ZIP.",
    steps: [
      "Buka Validation Center untuk melihat seluruh skill beserta statusnya, lalu klik Validate.",
      "Saring temuan menggunakan tombol All, Errors, Warnings, atau Passed.",
      "Skill Frontend diperiksa 18–20 aturan (termasuk DNA-002 kontras Light & Dark, MOT-001, dan EMB-001). Skill Testing diperiksa aturan TST-001..004 (strategi, anti-flaky & cleanup, keamanan, dan wajib eksekusi nyata).",
      "Error (merah) mengunci ekspor ZIP — klik Open in Editor untuk melompat ke baris bermasalah. Warning (kuning) bersifat saran perbaikan dan tidak memblokir ekspor.",
      "Jika muncul banner kuning pengaturan berubah, klik Regenerate and revalidate.",
    ],
  },
  {
    id: "ai-settings",
    category: "menu",
    badge: "Menu 7",
    title: "AI Settings & Encrypted Key Vault",
    route: "/settings/ai",
    actionHref: "/settings/ai",
    actionLabel: "Buka AI Settings",
    summary: "Atur mesin AI untuk AI Studio (Built-in Heuristic gratis, Google Gemini, OpenAI, OpenRouter, atau Groq) dengan brankas API key terenkripsi AES-256-GCM.",
    steps: [
      "Klik salah satu dari 5 kartu provider. Built-in Heuristic berjalan gratis di server tanpa API key.",
      "Jika memakai provider eksternal dan belum punya key, klik tombol Get API Key ↗ di API Key Vault (atau Get <Provider> API Key ↗ di banner kuning) untuk menuju portal resmi penyedia di tab baru.",
      "Tempel API key pada API Key Vault lalu klik Save Encrypted Key — key dienkripsi AES-256-GCM di server sebelum masuk database dan hanya tampil sebagai potongan samaran (contoh: gsk_••••7890). Klik Remove Saved Key untuk menghapusnya.",
      "Pilih Model preset atau ketik Custom model ID (optional), atur Default variants (1–3, otomatis tersinkron ke AI Studio) dan Max requests per hour (1–500).",
      "Klik Test Connection untuk mengecek koneksi & latensi, lalu klik Save AI Settings (atau Reset Defaults untuk kembali ke bawaan).",
    ],
  },
  {
    id: "visual-studio",
    category: "studio",
    badge: "Studio A",
    title: "Visual Studio — Auto-Fix Contrast & Dual Light/Dark",
    route: "/skills/[id]/visual",
    summary: "Ruang kerja visual dua kolom untuk proyek Frontend dengan kontrol 7 modul di kiri dan Live Preview real-time di kanan.",
    highlights: ["Design DNA", "Layout", "Components", "Responsive", "Auth UI", "Motion", "Embeds"],
    steps: [
      "Di tab Design DNA, gunakan toggle Light Palette | Dark Palette — Live Preview ikut berpindah tema secara otomatis.",
      "Saat berada di Dark Palette dan belum aktif, klik Enable & Generate Dark Palette untuk membuat warna gelap serasi dari warna utama Light.",
      "Jika muncul warning kontras (< 4.5:1), klik Auto-Fix Contrast untuk memperbaiki warna terdekat yang lolos WCAG 2.2 AA tanpa merusak nuansa warna asli.",
      "Lengkapi tab Layout, Components, Responsive, Auth UI, Motion, dan Embeds sambil menguji viewport Mobile/Tablet/Desktop dan state tombol.",
    ],
    tip: {
      title: "Keamanan Tab Embeds",
      text: "Hanya origin https:// yang diizinkan, dan kombinasi sandbox berbahaya allow-scripts + allow-same-origin otomatis ditolak.",
      tone: "warn",
    },
  },
  {
    id: "test-strategy-studio",
    category: "studio",
    badge: "Studio B",
    title: "Test Strategy Studio (Testing Skill Builder)",
    route: "/skills/[id]/testing",
    summary: "Ruang kerja khusus proyek Testing untuk menyusun strategi QA, diagram Piramida Tes, aturan anti-flaky, dan contoh kode tes.",
    highlights: ["Full-Stack Web", "Backend / API", "Lightweight & Fast", "Test Pyramid 100%", "CI Gates"],
    steps: [
      "Pilih salah satu profil 1-klik: Full-Stack Web (Next.js + Supabase), Backend / API Service, atau Lightweight & Fast.",
      "Sesuaikan framework Unit/Integration (Vitest, Jest, Pytest, Go test), E2E (Playwright, Cypress, None), dan Strictness (Light / Balanced / Strict).",
      "Atur persentase Unit, Integration, dan E2E hingga indikator Total bernilai tepat 100%.",
      "Pastikan Anti-flaky policy, Require real execution, Security & Edge-Case Checks, dan CI / Release Gates sesuai kebutuhan proyek Anda.",
      "Pantau Live Strategy Preview di panel kanan (diagram piramida + contoh kode tes), lalu klik Continue to Rules.",
    ],
  },
  {
    id: "ai-studio",
    category: "studio",
    badge: "Studio C",
    title: "AI Studio — Generator, Diff Review & Refinement Chat",
    route: "/skills/[id]/ai",
    summary: "Hasilkan dan sempurnakan skill Frontend memakai bahasa sehari-hari atau gambar referensi. Tidak ada perubahan diterapkan sebelum Anda setujui.",
    steps: [
      "Pilih tombol starter prompt atau tulis deskripsi gaya/layout (1–2.000 karakter) dan opsional unggah gambar referensi (PNG/JPEG/WebP ≤ 2 MB, diproses sementara saja).",
      "Klik Generate Proposals. Usulan baru masuk berstatus Pending tanpa mengubah konfigurasi Anda.",
      "Pada panel Change Review & Diff, bandingkan setiap perubahan Before → After (merah = lama, hijau = baru) sambil memeriksa Live Preview.",
      "Klik Approve & Apply (otomatis menyimpan Pre-restore backup dan menjaga ## Custom instructions) atau Reject Proposal.",
      "Untuk revisi bertahap, ketik permintaan di AI Refinement Chat atau klik chip saran cepat lalu tekan Send Refinement.",
    ],
  },
  {
    id: "editor-versions-export",
    category: "studio",
    badge: "Studio D",
    title: "Instruction Editor, Version History & Export ZIP",
    route: "/skills/[id]/instructions · /versions · /export",
    summary: "Sempurnakan 4 file Markdown paket skill, simpan titik cadangan aman, dan ekspor menjadi file ZIP ber-hash SHA-256.",
    steps: [
      "Di Instruction Editor (/instructions), tinjau 4 file Frontend (SKILL.md, design-system.md, components.md, accessibility.md) atau 4 file Testing (SKILL.md, test-strategy.md, test-patterns.md, security-and-ci.md). Gunakan Revert Edits jika ingin membatalkan perubahan sejak generate terakhir.",
      "Di Version History (/versions), buat titik cadangan lewat Save Checkpoint. Pahami 3 sumber: Manual, Export, dan Pre-restore (dibuat otomatis sebelum Restore atau Approve AI).",
      "Klik Restore untuk mengembalikan revisi lama secara aman (kondisi terkini otomatis di-backup terlebih dulu).",
      "Di Export (/export), unduh file satuan, Export Tokens JSON / CSS Variables (Frontend), centang kotak persetujuan review, klik Generate Package, lalu Download Skill ZIP.",
    ],
    tip: {
      title: "Aturan Emas — Lindungi Catatan Pribadi",
      text: "Selalu tulis catatan tambahan Anda di bawah ## Custom instructions. Bagian di antara penanda otomatis diperbarui saat Regenerate, sedangkan isi ## Custom instructions tidak pernah ditimpa.",
      tone: "warn",
    },
  },
];

export const INSTALL_TREE = `<folder-proyek-anda>/
└── .agents/
    └── skills/
        └── <slug-skill-anda>/
            ├── SKILL.md
            └── references/
                ├── ... (3 file referensi Frontend atau Testing)`;

export const INSTALL_STEPS = [
  "Ekstrak file ZIP hasil unduhan ke folder <folder-proyek-anda>/.agents/skills/<slug-skill-anda>/.",
  "Pastikan SKILL.md berada langsung di dalam folder slug (tidak terbungkus folder ekstra).",
  "Buka proyek di Google Antigravity, ketik /<slug-skill-anda> di chat — atau langsung berikan tugas yang cocok dengan isi Description skill Anda.",
] as const;

export const GUIDE_FAQS = [
  {
    q: "Kenapa tombol Generate Package di halaman Export tidak bisa diklik?",
    a: "Pastikan 3 syarat terpenuhi: revisi terbaru sudah lolos Validasi dengan 0 Error, tidak ada peringatan kuning perubahan belum di-regenerate, dan kotak centang persetujuan review sudah dicentang.",
  },
  {
    q: "Muncul peringatan kuning “Settings changed after the files were generated”. Apa artinya?",
    a: "Anda mengubah token, strategi, aturan, atau menerapkan usulan AI setelah file Markdown terakhir dibuat. Klik Regenerate now (Editor) atau Regenerate and revalidate (Validation Center).",
  },
  {
    q: "Apakah catatan pribadi saya hilang saat menekan Regenerate?",
    a: "Tidak — selama ditulis di bawah ## Custom instructions. Hanya teks di antara penanda otomatis yang diganti ulang.",
  },
  {
    q: "Apa bedanya Error dan Warning di Validation Center?",
    a: "Error (merah) wajib diperbaiki dan memblokir ekspor ZIP. Warning (kuning) adalah saran peningkatan mutu (misalnya kontras < 4.5:1) dan ekspor tetap diperbolehkan.",
  },
  {
    q: "Di mana saya mendapatkan API key jika ingin memakai Gemini, Groq, OpenAI, atau OpenRouter?",
    a: "Buka AI Settings (/settings/ai), pilih kartu provider, lalu klik Get API Key ↗. Bila belum ingin memakai API key, pilih Built-in Heuristic yang gratis.",
  },
  {
    q: "Saya salah mengubah warna atau salah menerapkan usulan AI. Bagaimana cara undo?",
    a: "Klik tombol Versions di pojok kanan atas proyek skill Anda, pilih checkpoint bertanda Pre-restore (atau Export/Manual), lalu klik Restore.",
  },
  {
    q: "Apa bedanya Frontend Skill Builder dan Testing Skill Builder?",
    a: "Frontend fokus pada desain antarmuka (warna, kontras WCAG, layout, komponen, responsif, motion, embed). Testing fokus pada strategi QA (piramida tes, framework Unit/E2E, anti-flaky, isolasi/cleanup, keamanan, dan release gate).",
  },
] as const;
