import type { ExportPlatformId } from "./platform-export";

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
  usefulness: string;
  steps: string[];
  highlights?: string[];
  tip?: GuideTip;
};

export type InstallPlatformGuide = {
  id: ExportPlatformId;
  name: string;
  recommendedFormat: string;
  targetLocation: string;
  howToUse: string;
  beginnerNote: string;
};

export const BEGINNER_INTRO = {
  title: "Baru Pertama Kali? Mulai dari Sini",
  body: "Anggap sebuah “Skill” seperti buku panduan aturan kerja untuk asisten AI (misalnya Google Antigravity, ChatGPT, atau Claude). Dengan aplikasi ini, Anda cukup memilih warna, huruf, tata letak menu, atau strategi tes lewat tampilan visual — lalu aplikasi otomatis merapikannya menjadi file panduan yang siap dipakai AI agar hasilnya konsisten dan rapi.",
  updates: [
    { label: "Tipografi 8 Pairing", href: "#visual-studio" },
    { label: "6 Preset Layout & Navbar", href: "#layout-navbar" },
    { label: "Ekspor 5 Platform AI", href: "#editor-versions-export" },
    { label: "Pratinjau Sebelum Terapkan", href: "#templates" },
  ],
} as const;

export const WORKFLOW_OVERVIEW = [
  { step: "1", title: "Login", desc: "Masuk aman ke workspace pribadi." },
  { step: "2", title: "Buat / Pilih", desc: "Dari nol, Template, atau Import ZIP/.md." },
  { step: "3", title: "Atur Studio", desc: "Warna, Tipografi, Layout & Navbar, atau Strategi QA." },
  { step: "4", title: "Validasi", desc: "Cek otomatis bebas error sebelum ekspor." },
  { step: "5", title: "Ekspor Multi-Platform", desc: "Unduh ZIP atau Combined Markdown untuk 5 platform AI." },
] as const;

export const GUIDE_SECTIONS: GuideSection[] = [
  {
    id: "login",
    category: "menu",
    badge: "Akses",
    title: "Login & Navigasi Sidebar",
    route: "/login",
    summary: "Pintu masuk aman menuju workspace pribadi yang memuat 8 menu utama di bilah samping kiri (komputer) atau tombol Menu (HP/tablet).",
    usefulness: "Melindungi rancangan skill, API key terenkripsi, dan riwayat proyek Anda agar hanya bisa diakses oleh akun yang terdaftar.",
    steps: [
      "Buka aplikasi di browser; jika belum masuk, Anda otomatis diarahkan ke halaman Sign in (/login).",
      "Masukkan Email akun terdaftar (contoh: nama@email.com) dan Password, lalu klik Sign in.",
      "Di komputer, gunakan 8 menu di sidebar kiri (Dashboard, Create Skill, My Skills, Templates, Design DNA, Validation Center, AI Settings, User Guide). Di HP/tablet, tekan tombol Menu di kiri atas dan Close menu atau Esc untuk menutup.",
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
    summary: "Beranda utama untuk memantau seluruh proyek skill, status terakhir, pintasan cepat, dan ketersediaan builder dalam sekali lihat.",
    usefulness: "Membantu pengguna baru maupun lama langsung tahu progres setiap skill (masih draf, sudah valid, atau sudah diekspor) tanpa mencari satu per satu.",
    steps: [
      "Klik 4 kartu statistik (Total Skills, Drafts, Validated, Exported) untuk langsung menyaring daftar di My Skills.",
      "Lihat hingga 5 proyek terbaru di bagian Recent Skills dan klik Open untuk langsung melanjutkannya.",
      "Gunakan panel Quick Actions untuk lompat cepat ke My Skills, Templates, Import Skill, Design DNA, atau Validation Center.",
      "Cek bagian Builder Availability untuk memastikan 4 studio aktif: Guided Setup, Visual Appearance Studio, AI Proposal Studio, dan Testing & QA Studio.",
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
    summary: "Alur berurutan 5 langkah untuk membuat skill Frontend (tampilan web) maupun Testing (strategi QA) dari nol hingga paket siap pakai.",
    usefulness: "Cocok untuk pemula karena Anda dipandu langkah demi langkah tanpa perlu mengerti format file Markdown atau JSON secara manual.",
    steps: [
      "Langkah 1 (Create): Pilih Frontend Skill Builder (aturan desain UI) atau Testing Skill Builder (aturan pengujian QA), lalu pilih titik mulai dan mode kerja (Guided, Visual / Strategy Studio, atau AI-Assisted khusus Frontend).",
      "Langkah 2 (Details): Isi Skill Display Name, Slug (nama folder otomatis), Description (jelaskan fungsi dan kapan AI wajib memakainya, maks. 1.024 karakter), Category, Version (1.0.0), dan Tags opsional.",
      "Langkah 3 (Design DNA / Test Strategy): Untuk Frontend pilih tema warna atau buka Visual Studio; untuk Testing pilih profil QA & piramida tes di Test Strategy Studio.",
      "Langkah 4 (Rules): Pilih aturan dari 4 tab checklist, urutkan prioritas Workflow dengan panah ↑ / ↓, dan tambahkan aturan pribadi bila perlu.",
      "Langkah 5 (Review, Validate & Export): Tinjau 4 file Markdown, jalankan validasi hingga 0 Error, lalu ekspor ZIP atau Combined Markdown.",
    ],
    tip: {
      title: "Tips Description yang Efektif",
      text: "Selalu tambahkan kalimat pemicu yang jelas seperti “Gunakan saat membuat atau meninjau halaman web admin…” agar asisten AI tahu kapan harus memuat skill Anda secara otomatis.",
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
    summary: "Daftar seluruh skill yang pernah Anda buat lengkap dengan indikator status ekspor, duplikasi, arsip, serta fitur impor SKILL.md atau paket ZIP.",
    usefulness: "Memudahkan Anda menemukan proyek lama, membuat salinan aman sebelum bereksperimen, mengetahui mana skill yang perlu diekspor ulang, dan memeriksa isi ZIP sebelum diimpor.",
    steps: [
      "Gunakan kotak Search by name, description or tag, dropdown Status (All, Draft, Validated, Exported, Archived), dan Sort (Last updated / Name A–Z).",
      "Periksa kolom Revision & Export: badge hijau Exported rev X berarti file ZIP sudah sesuai revisi tersebut, sedangkan badge kuning Export outdated berarti Anda sudah mengubah skill setelah ekspor terakhir dan sebaiknya mengekspor ulang.",
      "Klik Open untuk mengedit, Duplicate untuk membuat salinan aman berakhiran -copy, atau Archive / Restore untuk menyembunyikan atau memulihkan tanpa menghapus data.",
      "Untuk membawa skill lama masuk, klik Import Skill (/skills/import), pilih tab Paste or Upload SKILL.md atau Upload ZIP Package (≤ 2 MB).",
      "Saat memilih file ZIP, periksa tabel pratinjau daftar file terlebih dahulu (status Accepted vs Rejected) sebelum menekan tombol impor agar tidak ada file asing atau path berbahaya yang masuk.",
    ],
    tip: {
      title: "Keamanan Import",
      text: "Hanya 4 file inti skill yang diizinkan dari ZIP (maks. 2 MB terkompresi / 4 MB terekstrak), tidak ada kode yang dieksekusi, dan catatan pribadi di ## Custom instructions tetap terjaga.",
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
    summary: "Kumpulan 7 template kurasi siap pakai: 4 template Frontend (lolos kontras WCAG AA) dan 3 template Testing QA.",
    usefulness: "Mempercepat kerja pemula karena Anda tidak perlu mulai dari layar kosong — cukup intip rinciannya dulu, lalu pakai sebagai fondasi yang sudah rapi.",
    steps: [
      "Klik filter All, Frontend, atau Testing di bagian atas untuk memilih jenis skill yang dibutuhkan.",
      "Gunakan kotak Search templates dan dropdown Category untuk mempersempit pilihan.",
      "Klik Preview Details pada kartu untuk mengintip ringkasan deskripsi, jenis font, layout, preset motion (Frontend), atau framework & target coverage tes (Testing) sebelum membuat proyek; klik Hide Preview untuk menutup.",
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
    summary: "Perpustakaan tema desain berisi warna Light/Dark, 8 pasangan tipografi kurasi, spacing, radius, dan shadow yang dapat dipakai ulang di banyak proyek Frontend.",
    usefulness: "Menjaga tampilan semua aplikasi Anda tetap seragam dan enak dibaca tanpa perlu menghafal kode warna HEX atau mencari kombinasi font dari nol.",
    steps: [
      "Tema Built-in terlindungi dari perubahan langsung sehingga selalu aman dijadikan titik awal.",
      "Pilih satu tema lalu klik Duplicate & Customize untuk membuat tema Custom milik sendiri.",
      "Di bagian tipografi, pilih salah satu dari 8 pasangan font kurasi, atau atur manual lewat dropdown 8 Interface Font, 6 Mono Font, atau opsi Custom font… sambil melihat contoh huruf asli di Live Specimen.",
      "Bila ada teks kurang kontras (< 4.5:1), klik Auto-Fix Contrast untuk penyesuaian otomatis 1 klik, atau aktifkan Dark Palette (Optional) lewat Enable & Generate Dark Palette.",
      "Gunakan Export JSON atau Export CSS untuk menyalin variabel desain langsung ke proyek web Anda.",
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
    summary: "Pusat pemeriksaan kelayakan otomatis untuk memastikan seluruh aturan, kontras warna, keamanan embed, dan struktur file skill siap diberikan ke AI.",
    usefulness: "Berfungsi seperti “pemeriksa kualitas & keamanan otomatis” agar Anda tidak tanpa sengaja mengekspor skill yang rusak, sulit dibaca, atau berisi pengaturan berisiko.",
    steps: [
      "Buka Validation Center untuk melihat seluruh skill beserta statusnya, lalu klik Validate.",
      "Saring temuan menggunakan tombol All, Errors, Warnings, atau Passed.",
      "Skill Frontend diperiksa aturan token, kontras Light & Dark, layout, motion, dan keamanan embed. Skill Testing diperiksa aturan TST-001..004 (strategi, anti-flaky & cleanup, keamanan, dan wajib eksekusi nyata).",
      "Error (merah) wajib diperbaiki dan mengunci ekspor ZIP — klik Open in Editor untuk melompat ke baris bermasalah. Warning (kuning) berupa saran peningkatan mutu dan tidak memblokir ekspor.",
      "Jika muncul banner kuning bahwa pengaturan berubah setelah generate terakhir, klik Regenerate and revalidate.",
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
    summary: "Pengaturan mesin AI untuk AI Studio (Built-in Heuristic gratis tanpa key, Google Gemini, OpenAI, OpenRouter, atau Groq) dengan brankas API key terenkripsi AES-256-GCM.",
    usefulness: "Memungkinkan Anda memakai AI tanpa perlu takut API key bocor, bahkan tetap bisa mencoba fitur AI secara gratis lewat Built-in Heuristic tanpa mendaftar ke layanan luar.",
    steps: [
      "Klik salah satu dari 5 kartu provider. Built-in Heuristic berjalan gratis di server tanpa memerlukan API key.",
      "Jika memakai provider eksternal dan belum punya key, klik tombol Get API Key ↗ di API Key Vault (atau tautan di banner kuning) untuk membuka portal resmi penyedia di tab baru.",
      "Tempel API key pada API Key Vault lalu klik Save Encrypted Key — key dienkripsi AES-256-GCM sebelum disimpan dan hanya tampil sebagai potongan samaran (contoh: gsk_••••7890). Klik Remove Saved Key untuk menghapusnya.",
      "Pilih Model preset atau isi Custom model ID (optional), atur Default variants (1–3) dan Max requests per hour (1–500).",
      "Klik Test Connection untuk mengecek koneksi dan kecepatan respons, lalu klik Save AI Settings (atau Reset Defaults untuk kembali ke bawaan).",
    ],
  },
  {
    id: "visual-studio",
    category: "studio",
    badge: "Studio A",
    title: "Visual Studio — Warna, Tipografi Kurasi & Auto-Fix Contrast",
    route: "/skills/[id]/visual",
    summary: "Ruang kerja visual dua kolom untuk mengatur palet warna Light/Dark dan tipografi beresolusi tinggi di kiri sambil melihat hasil nyatanya secara langsung di kanan.",
    usefulness: "Menghilangkan kebingungan memilih warna yang terbaca jelas dan pasangan huruf yang serasi. Pemula cukup klik 1 preset untuk mendapat tampilan profesional yang lolos standar kontras WCAG 2.2 AA.",
    highlights: [
      "Light & Dark Palette",
      "Auto-Fix Contrast",
      "8 Font Pairings",
      "8 Interface Fonts",
      "6 Mono Fonts",
      "Live Specimen",
    ],
    steps: [
      "Di tab Design DNA, gunakan toggle Light Palette | Dark Palette — panel Live Preview di sebelah kanan ikut berpindah tema secara otomatis.",
      "Jika Dark Palette belum aktif, klik Enable & Generate Dark Palette untuk membuat pasangan warna gelap yang serasi dari warna utama Light.",
      "Jika muncul peringatan kontras (< 4.5:1), klik Auto-Fix Contrast agar sistem mencari warna terdekat yang terbaca jelas dan lolos WCAG 2.2 AA tanpa merusak nuansa warna pilihan Anda.",
      "Pada bagian Tipografi, pilih salah satu dari 8 pasangan font 1-klik: Modern SaaS, Modern Startup, Enterprise, Minimal Landing, Editorial, Creative & AI, Warm & Friendly, atau Fintech & Data.",
      "Ingin mengatur manual? Pilih dari dropdown 8 Interface Font (Inter, Plus Jakarta Sans, IBM Plex Sans, DM Sans, Newsreader, Space Grotesk, Nunito Sans, Manrope), 6 Mono Font (JetBrains Mono, Red Hat Mono, IBM Plex Mono, Fira Code, Source Code Pro, Space Mono), atau pilih Custom font… lalu cek tampilannya di kotak Live Specimen dan Live Preview.",
    ],
    tip: {
      title: "Font Asli Tanpa Perlu Install di Komputer",
      text: "Seluruh 14 font kurasi sudah dimuat otomatis di aplikasi, sehingga Anda benar-benar melihat karakter asli setiap huruf (serif, sans, atau mono) saat menekan preset maupun dropdown.",
      tone: "info",
    },
  },
  {
    id: "layout-navbar",
    category: "studio",
    badge: "Studio B",
    title: "Desainer Layout, 6 Preset Navbar & Modul Interaktif",
    route: "/skills/[id]/visual · Tab Layout–Embeds",
    summary: "Kontrol visual tata letak halaman, posisi navigasi (sidebar kiri, icon rail, hybrid, top bar, floating pill, split), komponen, responsif, auth UI, animasi, dan embed.",
    usefulness: "Sering bingung apakah aplikasi cocok pakai sidebar kiri penuh atau navbar atas? Anda bisa mengklik 6 kartu pratinjau sketsa mini lalu langsung merasakan hasilnya di Live Preview — termasuk menguji tombol lipat-buka sidebar.",
    highlights: [
      "Full-Height Left Sidebar",
      "Collapsible Icon Rail",
      "Hybrid Top + Sidebar",
      "Clean Top Navbar",
      "Floating Pill Navbar",
      "Split Workspace",
    ],
    steps: [
      "Buka tab Layout lalu pilih salah satu dari 6 kartu Layout and navbar presets: Full-Height Left Sidebar (sidebar kiri penuh dari atas ke bawah, cocok untuk dashboard/admin), Collapsible Icon Rail (sidebar bisa dilipat jadi bar ikon tipis), Hybrid Top + Sidebar (header atas penuh + sidebar kiri), Clean Top Navbar (menu mendatar di atas agar area konten lebar), Floating Pill Navbar (navbar melayang membulat modern untuk situs/landing), atau Split Workspace (2 panel berdampingan).",
      "Gunakan dropdown Navigation style bila ingin mengubah gaya navigasi tanpa mengganti seluruh layout, dan atur Mobile nav (Drawer, Top Menu, atau Bottom Tab Bar) untuk tampilan HP.",
      "Di panel Live Preview (Desktop), jika memakai Collapsible Icon Rail atau Hybrid Top + Sidebar, coba klik tombol panah lipat « / » (Collapse sidebar / Expand sidebar) untuk melihat cara sidebar membuka dan menutup.",
      "Lengkapi tab Components (varian tombol, input, kartu, indikator loading), Responsive (batas layar HP/tablet/desktop), Auth UI (gaya halaman login), Motion (animasi halus & reduced-motion), serta Embeds (izin iframe aman).",
    ],
    tip: {
      title: "Keamanan Tab Embeds",
      text: "Hanya alamat origin https:// yang diizinkan, dan kombinasi sandbox berbahaya allow-scripts + allow-same-origin otomatis ditolak agar aplikasi hasil buatan AI tetap aman.",
      tone: "warn",
    },
  },
  {
    id: "test-strategy-studio",
    category: "studio",
    badge: "Studio C",
    title: "Test Strategy Studio (Testing Skill Builder)",
    route: "/skills/[id]/testing",
    summary: "Ruang kerja khusus proyek Testing untuk menyusun strategi QA, diagram Piramida Tes, aturan anti-flaky, keamanan, dan contoh kode pengujian.",
    usefulness: "Membantu tim maupun pemula merancang standar pengujian otomatis yang seimbang dan realistis, sehingga AI tidak sekadar menulis tes asal-asalan atau mengaku lulus tanpa benar-benar menjalankan tes.",
    highlights: ["Full-Stack Web", "Backend / API", "Lightweight & Fast", "Test Pyramid 100%", "CI Gates"],
    steps: [
      "Pilih salah satu profil 1-klik: Full-Stack Web (Next.js + Supabase), Backend / API Service, atau Lightweight & Fast.",
      "Sesuaikan framework Unit/Integration (Vitest, Jest, Pytest, Go test), E2E (Playwright, Cypress, None), dan Strictness (Light / Balanced / Strict).",
      "Atur persentase Unit, Integration, dan E2E hingga indikator Total bernilai tepat 100%.",
      "Pastikan aturan Anti-flaky policy, Require real execution, Security & Edge-Case Checks, dan CI / Release Gates sesuai kebutuhan proyek Anda.",
      "Pantau Live Strategy Preview di panel kanan (diagram piramida + contoh kode tes), lalu klik Continue to Rules.",
    ],
  },
  {
    id: "ai-studio",
    category: "studio",
    badge: "Studio D",
    title: "AI Studio — Generator, Diff Review & Refinement Chat",
    route: "/skills/[id]/ai",
    summary: "Asisten pembuatan dan penyempurnaan skill Frontend memakai bahasa sehari-hari atau gambar referensi, lengkap dengan tinjauan perbedaan Before → After sebelum diterapkan.",
    usefulness: "Anda tidak wajib mengerti istilah desain teknis. Cukup tulis keinginan seperti “buat tampilan lebih hangat dan bersih untuk dashboard toko” — tidak ada pengaturan yang berubah sebelum Anda menyetujuinya.",
    steps: [
      "Pilih tombol starter prompt atau tulis deskripsi gaya/layout (1–2.000 karakter) dan opsional unggah gambar referensi (PNG/JPEG/WebP ≤ 2 MB, diproses sementara saja).",
      "Klik Generate Proposals. Usulan baru masuk berstatus Pending tanpa langsung mengubah konfigurasi aktif Anda.",
      "Pada panel Change Review & Diff, bandingkan setiap perubahan Before → After (merah = lama, hijau = baru) sambil memeriksa Live Preview.",
      "Klik Approve & Apply (otomatis menyimpan Pre-restore backup dan menjaga ## Custom instructions) atau Reject Proposal.",
      "Untuk revisi bertahap, ketik permintaan di AI Refinement Chat atau klik chip saran cepat lalu tekan Send Refinement.",
    ],
  },
  {
    id: "editor-versions-export",
    category: "studio",
    badge: "Studio E",
    title: "Instruction Editor, Version History & Export Multi-Platform",
    route: "/skills/[id]/instructions · /versions · /export",
    summary: "Tempat menyunting 4 file Markdown, meninjau perbedaan versi lama sebelum mengembalikan, dan mengekspor skill ke 5 platform AI (ZIP maupun Combined Markdown).",
    usefulness: "Memberi Anda kendali penuh: bebas menambah catatan khusus tanpa takut tertimpa, bisa membatalkan perubahan salah dengan aman setelah mengintip selisihnya, dan memakai 1 skill di banyak aplikasi AI sekaligus.",
    highlights: ["Custom instructions", "Preview Changes", "Combined .md", "5 Platform AI", "SHA-256 ZIP"],
    steps: [
      "Di Instruction Editor (/instructions), tinjau 4 file Frontend (SKILL.md, design-system.md, components.md, accessibility.md) atau 4 file Testing (SKILL.md, test-strategy.md, test-patterns.md, security-and-ci.md). Gunakan Revert Edits jika ingin membatalkan suntingan sejak generate terakhir.",
      "Di Version History (/versions), simpan titik cadangan lewat Save Checkpoint (sumber: Manual, Export, atau Pre-restore otomatis). Sebelum menekan Restore, klik Preview Changes untuk melihat daftar selisih field Before → After, lalu klik Confirm Restore bila sudah yakin.",
      "Di halaman Export (/export), pilih Destination Platform: Google Antigravity, ChatGPT, Claude / Claude Code, OpenAI Codex, atau GitHub Copilot / Cursor.",
      "Periksa apakah muncul badge kuning Export outdated (tanda ada perubahan baru sejak ekspor ZIP terakhir). Untuk pemakaian cepat 1 file di chat atau instruksi repositori, klik Download Combined .md atau Copy Combined Markdown.",
      "Untuk paket folder lengkap (.zip): unduh Export Tokens JSON / CSS Variables bila perlu, centang kotak persetujuan review, klik Generate Package, lalu Download Skill ZIP (dilengkapi hash verifikasi SHA-256).",
    ],
    tip: {
      title: "Aturan Emas — Lindungi Catatan Pribadi",
      text: "Selalu tulis catatan tambahan Anda di bawah ## Custom instructions. Bagian di antara penanda otomatis diperbarui saat Regenerate, sedangkan isi ## Custom instructions tidak pernah ditimpa.",
      tone: "warn",
    },
  },
];

export const INSTALL_PLATFORMS: InstallPlatformGuide[] = [
  {
    id: "antigravity",
    name: "Google Antigravity",
    recommendedFormat: "ZIP (4 file)",
    targetLocation: "<folder-proyek>/.agents/skills/<slug>/",
    howToUse: "Ekstrak ZIP ke folder tersebut lalu pastikan SKILL.md berada langsung di dalam folder slug. Ketik /<slug> di chat atau berikan tugas yang cocok dengan Description skill Anda.",
    beginnerNote: "Paling lengkap karena semua file referensi otomatis terbaca terpisah oleh agen.",
  },
  {
    id: "chatgpt",
    name: "ChatGPT",
    recommendedFormat: "Combined .md",
    targetLocation: "Lampiran chat atau Project / Custom Instructions",
    howToUse: "Klik Download Combined .md (atau Copy Combined Markdown), lalu unggah file .md ke percakapan ChatGPT atau tempel ke instruksi Project.",
    beginnerNote: "Cukup 1 file gabungan sehingga praktis dipakai meski Anda hanya menggunakan ChatGPT versi web.",
  },
  {
    id: "claude",
    name: "Claude / Claude Code",
    recommendedFormat: "ZIP atau Combined .md",
    targetLocation: ".claude/skills/<slug>/ atau CLAUDE.md / Projects",
    howToUse: "Untuk Claude Code, ekstrak ZIP ke .claude/skills/<slug>/. Untuk Claude Projects atau file instruksi tunggal, gunakan Combined Markdown (misalnya ke CLAUDE.md).",
    beginnerNote: "Fleksibel: pakai ZIP untuk Claude Code atau 1 file .md untuk Claude web.",
  },
  {
    id: "codex",
    name: "OpenAI Codex",
    recommendedFormat: "ZIP atau Combined .md",
    targetLocation: ".agents/skills/<slug>/ atau AGENTS.md",
    howToUse: "Ekstrak ZIP ke .agents/skills/<slug>/ untuk skill folder, atau tempel isi Combined Markdown ke dalam file AGENTS.md di proyek Anda.",
    beginnerNote: "Cocok untuk tim yang menyimpan aturan kerja langsung di dalam repositori kode.",
  },
  {
    id: "copilot",
    name: "GitHub Copilot / Cursor",
    recommendedFormat: "Combined .md",
    targetLocation: ".github/copilot-instructions.md atau .cursor/rules/",
    howToUse: "Unduh atau salin Combined Markdown, lalu simpan sebagai .github/copilot-instructions.md (Copilot) atau ke dalam folder .cursor/rules/ (Cursor).",
    beginnerNote: "Setiap saran kode di editor akan langsung mengikuti warna, font, dan aturan skill Anda.",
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
    q: "Apa itu “Skill” dalam bahasa sederhana?",
    a: "Skill adalah buku panduan digital berisi aturan warna, huruf, tata letak menu, aksesibilitas, atau standar pengujian. Saat Anda memberikannya ke asisten AI, AI akan mengikuti aturan tersebut secara konsisten sehingga Anda tidak perlu mengulang instruksi panjang di setiap chat.",
  },
  {
    q: "Apakah hasil skill hanya untuk Google Antigravity, atau bisa dipakai di ChatGPT, Claude, Codex, dan Copilot?",
    a: "Bisa dipakai di kelima platform tersebut. Di halaman Export, pilih Destination Platform lalu unduh paket ZIP (Antigravity, Claude Code, Codex) atau file tunggal Combined Markdown (ChatGPT, Claude Projects, Copilot, Cursor).",
  },
  {
    q: "Apa arti lencana kuning “Export outdated” di My Skills dan halaman Export?",
    a: "Artinya Anda sudah mengubah warna, font, layout, aturan, atau file Markdown setelah paket ZIP terakhir dibuat. Cukup validasi ulang lalu buat paket ZIP baru agar file unduhan selalu mutakhir.",
  },
  {
    q: "Bagaimana cara memunculkan Sidebar Kiri dan menguji lipat-buka sidebar di Live Preview?",
    a: "Buka Visual Studio → tab Layout, lalu klik preset Full-Height Left Sidebar (sidebar kiri tetap) atau Collapsible Icon Rail (bisa dilipat). Pada Live Preview mode Desktop, klik tombol panah « / » untuk menguji membuka dan menutup sidebar.",
  },
  {
    q: "Bagaimana cara memilih pasangan font yang serasi tanpa pusing?",
    a: "Buka Visual Studio → tab Design DNA (atau Design DNA Editor), lalu klik salah satu dari 8 kartu Curated Font Pairings (seperti Modern SaaS, Editorial, atau Warm & Friendly). Font judul dan font kode langsung berganti serasi dan tampil asli di Live Specimen.",
  },
  {
    q: "Kenapa tombol Generate Package di halaman Export tidak bisa diklik?",
    a: "Pastikan 3 syarat terpenuhi: revisi terbaru sudah lolos Validasi dengan 0 Error, tidak ada peringatan kuning perubahan belum di-regenerate, dan kotak centang persetujuan review sudah dicentang.",
  },
  {
    q: "Muncul peringatan kuning “Settings changed after the files were generated”. Apa artinya?",
    a: "Anda mengubah token, tipografi, layout, strategi, aturan, atau menerapkan usulan AI setelah file Markdown terakhir dibuat. Klik Regenerate now (Editor) atau Regenerate and revalidate (Validation Center).",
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
    a: "Klik tombol Versions di pojok kanan atas proyek skill Anda, pilih checkpoint bertanda Pre-restore (atau Export/Manual), klik Preview Changes untuk memastikan selisihnya, lalu klik Confirm Restore.",
  },
  {
    q: "Apa bedanya Frontend Skill Builder dan Testing Skill Builder?",
    a: "Frontend fokus pada desain antarmuka (warna, kontras WCAG, tipografi, layout & navbar, komponen, responsif, motion, embed). Testing fokus pada strategi QA (piramida tes, framework Unit/E2E, anti-flaky, isolasi/cleanup, keamanan, dan release gate).",
  },
] as const;
