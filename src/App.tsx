import React, { useState, useMemo, useRef, useEffect } from "react";
import { 
  BookOpen, 
  Database, 
  Flame, 
  LayoutDashboard, 
  KeyRound, 
  MessageSquare, 
  Download, 
  Copy, 
  CheckCircle2, 
  Search, 
  ArrowRight, 
  ChevronRight, 
  Laptop, 
  Sparkles, 
  FileSpreadsheet,
  RefreshCw,
  HelpCircle,
  Filter,
  Check,
  TrendingUp,
  DollarSign,
  ShoppingCart,
  Users,
  Terminal,
  Layers,
  BarChart3,
  Undo,
  Upload,
  BookMarked,
  Award,
  Play,
  FileText,
  AlertCircle,
  CheckSquare
} from "lucide-react";
import { 
  RAW_DATASET, 
  CLEANED_DATASET, 
  SHORTCUTS, 
  ShortcutItem,
  SalesRecord,
  DirtySalesRecord
} from "./types";

// Dynamic CSV parsing helper supporting quoted values
function parseCSV(text: string) {
  const lines = text.split(/\r?\n/).filter(line => line.trim() !== "");
  if (lines.length === 0) return { headers: [], data: [] };
  
  const parseLine = (line: string) => {
    const result = [];
    let current = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === ',' && !inQuotes) {
        result.push(current.trim());
        current = "";
      } else {
        current += char;
      }
    }
    result.push(current.trim());
    return result;
  };

  const headers = parseLine(lines[0]).map(h => h.replace(/^"|"$/g, ""));
  const data = lines.slice(1).map(line => {
    const values = parseLine(line);
    const obj: Record<string, string> = {};
    headers.forEach((header, idx) => {
      obj[header] = values[idx] !== undefined ? values[idx].replace(/^"|"$/g, "") : "";
    });
    return obj;
  });
  return { headers, data };
}

export default function App() {
  // Course/LMS Navigation Active Lessons & Subtabs
  const [selectedLessonIndex, setSelectedLessonIndex] = useState<number>(1); // Lesson 1 to 7
  const [activePlaygroundTab, setActivePlaygroundTab] = useState<"viewer" | "sandbox" | "dashboard">("viewer");
  const [activeMainSection, setActiveMainSection] = useState<"lessons" | "shortcuts" | "quiz" | "mentor">("lessons");

  // OS Preference for shortcuts
  const [os, setOs] = useState<"win" | "mac">("win");

  // Checked/Completed tasks tracker (Lesson Checklist)
  const [completedLessons, setCompletedLessons] = useState<Record<number, boolean>>({ 0: true });
  const [checkedTasks, setCheckedTasks] = useState<Record<string, boolean>>({});

  // Dataset Selection State
  const [datasetMode, setDatasetMode] = useState<"default" | "custom">("default");
  const [datasetView, setDatasetView] = useState<"raw" | "cleaned">("raw");
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  // Custom Uploaded Dataset state
  const [customFilename, setCustomFilename] = useState<string>("");
  const [customHeaders, setCustomHeaders] = useState<string[]>([]);
  const [customRawData, setCustomRawData] = useState<any[]>([]);
  const [customCleanedData, setCustomCleanedData] = useState<any[]>([]);
  const [uploadError, setUploadError] = useState<string>("");

  // Sandbox calculations state
  const [sandboxFormula, setSandboxFormula] = useState<string>("TRIM_PROPER");
  const [sandboxRowIndex, setSandboxRowIndex] = useState<number>(0);
  const [customXLookupInput, setCustomXLookupInput] = useState<string>("OD-1001");
  const [sandboxCustomTargetColumn, setSandboxCustomTargetColumn] = useState<string>("");

  // Dashboard state
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>([]);

  // Shortcut Search
  const [shortcutSearch, setShortcutSearch] = useState<string>("");
  const [shortcutCategory, setShortcutCategory] = useState<string>("Semua");

  // Quiz State
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState<boolean>(false);
  const [quizScore, setQuizScore] = useState<number>(0);
  const [certificateName, setCertificateName] = useState<string>("");

  // AI Mentor Chat Integration State
  const [messages, setMessages] = useState<Array<{ role: "user" | "assistant"; text: string }>>([
    { 
      role: "assistant", 
      text: "Selamat datang di LMS Kelas Excel Data Analysis! Saya adalah Mentor AI Anda. Anda bisa menanyakan cara merancang formula kustom, cara kerja Pivot Table, penyelesaian error data, atau langkah pembersihan dataset pribadi yang baru Anda upload. Silakan tanyakan apa saja!" 
    }
  ]);
  const [inputValue, setInputValue] = useState<string>("");
  const [isAiLoading, setIsAiLoading] = useState<boolean>(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Handle Dynamic File Uploading for CSV datasets
  const handleCsvUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadError("");
    setCustomFilename(file.name);

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const parsed = parseCSV(text);
        if (parsed.headers.length === 0 || parsed.data.length === 0) {
          throw new Error("File CSV kosong atau format header tidak valid.");
        }

        // Set Headers and raw dataset
        setCustomHeaders(parsed.headers);
        setCustomRawData(parsed.data);

        // Intelligently attempt to pre-clean the custom data
        // 1. TRIM spaces from all string columns
        // 2. Normalize capitalization on any column likely to contain text
        // 3. Impute empty fields with standard replacements
        const cleaned = parsed.data.map((row) => {
          const cleanRow: Record<string, any> = { ...row };
          parsed.headers.forEach(header => {
            let val = row[header];
            if (typeof val === "string") {
              val = val.trim();
              // Check if likely Name or Product
              if (header.toLowerCase().includes("name") || header.toLowerCase().includes("pelanggan") || header.toLowerCase().includes("nama")) {
                val = val.toLowerCase().replace(/\b\w/g, (c: string) => c.toUpperCase());
              }
              // Check if blank
              if (!val) {
                if (header.toLowerCase().includes("status")) val = "N/A";
                else if (header.toLowerCase().includes("qty") || header.toLowerCase().includes("quantity") || header.toLowerCase().includes("jumlah")) val = "1";
                else val = "-";
              }
            }
            cleanRow[header] = val;
          });
          return cleanRow;
        });

        setCustomCleanedData(cleaned);
        setDatasetMode("custom");
        setSandboxRowIndex(0);

        // Pre-fill target column for custom sandbox
        const firstHeader = parsed.headers[0] || "";
        setSandboxCustomTargetColumn(firstHeader);

        // Log notification messages from mentor to help user guide
        setMessages(prev => [
          ...prev,
          {
            role: "assistant",
            text: `Hebat! Anda berhasil mengupload dataset kustom: **"${file.name}"** dengan total **${parsed.data.length} baris** dan **${parsed.headers.length} kolom**.\n\nSaya telah memproses data tersebut ke dalam subtab **2. Dataset Praktik**. Anda juga dapat mencobanya langsung pada **Formula Sandbox** atau melihat agregasinya di **Dashboard Simulator**.`
          }
        ]);
      } catch (err: any) {
        setUploadError(err.message || "Gagal menguraikan file CSV. Pastikan format file Anda benar.");
      }
    };
    reader.readAsText(file);
  };

  // E-Book Lesson curriculum database
  const lessons = [
    {
      id: 1,
      title: "Data Requirement & Collection",
      subtitle: "Tahap 1: Pengumpulan & Kerangka Berpikir",
      icon: Layers,
      description: "Sebelum membuka Microsoft Excel, tentukan dahulu pertanyaan bisnis yang ingin dijawab. Selalu buat file cadangan (raw backup) agar data asli Anda tetap aman.",
      checklist: [
        "Tentukan minimal 3 pertanyaan bisnis (Misal: Kategori paling laku, rasio status transaksi).",
        "Buat sheet cadangan khusus bernama 'Raw_Data_DoNotTouch'.",
        "Gunakan menu Data > Get Data jika mengimpor dari file luar (CSV/Web).",
        "Periksa jumlah baris total data (Gunakan Ctrl + Panah Bawah)."
      ],
      tips: "Biasakan melakukan analisis di sheet baru bernama 'Cleaned_Data'. Jangan pernah mengedit langsung sheet raw data utama agar jika terjadi kesalahan rumus, Anda memiliki cadangan utuh.",
      shortcut: "Gunakan Ctrl + A untuk memilih seluruh rentang data sebelum memindahkannya ke sheet latihan baru."
    },
    {
      id: 2,
      title: "Data Cleaning (Pembersihan)",
      subtitle: "Tahap 2: Menghapus Kotoran Data",
      icon: Database,
      description: "Data mentah biasanya kotor: spasi acak, huruf besar-kecil berantakan, data kosong, dan baris duplikat. Bersihkan semuanya agar analisis akurat.",
      checklist: [
        "Hapus spasi tidak perlu di awal/akhir dengan rumus =TRIM().",
        "Seragamkan kapitalisasi nama menggunakan rumus =PROPER().",
        "Temukan dan isi sel kosong secara massal dengan Go To Special > Blanks.",
        "Hapus transaksi ganda dengan fitur Data > Remove Duplicates.",
        "Normalisasi simbol mata uang Rp atau $ menjadi format nominal angka murni."
      ],
      tips: "Untuk mendeteksi sel kosong, blok rentang data, lalu tekan Ctrl + G (Go To) > klik 'Special' > pilih 'Blanks' > klik OK. Ketik nilai pengganti (misalnya 'N/A' atau '0') lalu tekan Ctrl + Enter secara bersamaan untuk mengisi semua sel kosong tersebut sekaligus!",
      shortcut: "Alt + A + M adalah pintasan cepat untuk membuka menu Remove Duplicates pada tabel yang sedang aktif."
    },
    {
      id: 3,
      title: "Data Transformation",
      subtitle: "Tahap 3: Manipulasi & Penggabungan",
      icon: RefreshCw,
      description: "Menghubungkan tabel terpisah, memecah kode teks, serta mengelompokkan data berdasarkan logika tertentu untuk variabel analisis baru.",
      checklist: [
        "Gunakan =XLOOKUP() (rekomendasi modern) atau =VLOOKUP() untuk mencocokkan data antar sheet.",
        "Gunakan =IF() atau =IFS() untuk pengondisian data (misalnya mengelompokkan nilai sales besar/kecil).",
        "Gunakan =LEFT(), =MID(), atau =RIGHT() untuk memotong kode Order ID.",
        "Gunakan fitur Flash Fill (Ctrl + E) untuk memecah data secara instan tanpa rumus."
      ],
      tips: "Rumus =XLOOKUP() jauh lebih unggul dibandingkan =VLOOKUP() karena mencari nilai ke kiri, tidak memerlukan nomor kolom numerik, dan otomatis memiliki penanganan error bawaan tanpa perlu menambahkan IFERROR.",
      shortcut: "Gunakan tombol F4 (Windows) atau Cmd + T (Mac) saat mengetik rumus untuk mengunci sel (Absolute Reference $) agar referensi rumus tidak bergeser saat disalin."
    },
    {
      id: 4,
      title: "Exploratory Data Analysis (EDA)",
      subtitle: "Tahap 4: Eksplorasi & Distribusi",
      icon: Flame,
      description: "Menganalisis statistik dasar untuk mengukur performa bisnis, melihat rentang nilai terkecil/terbesar, dan melihat anomali data.",
      checklist: [
        "Hitung total sales menggunakan rumus =SUM().",
        "Cari rata-rata keranjang belanja dengan rumus =AVERAGE().",
        "Hitung median untuk melihat sebaran tengah dengan =MEDIAN().",
        "Hitung jumlah transaksi dengan rumus =COUNT() atau =COUNTA().",
        "Gunakan Conditional Formatting (Home > Conditional Formatting) untuk memetakan visual gradasi warna sales tinggi-rendah."
      ],
      tips: "Gunakan filter (Ctrl + Shift + L) untuk menyaring data dengan cepat. Urutkan (Sort) dari terbesar ke terkecil untuk mendeteksi pelanggan atau produk yang menghasilkan nilai penjualan tertinggi.",
      shortcut: "Gunakan Alt + = untuk menyisipkan rumus AutoSum (=SUM()) secara instan pada kolom angka."
    },
    {
      id: 5,
      title: "Data Analysis & Modeling",
      subtitle: "Tahap 5: Analisis Inti dengan Pivot Table",
      icon: FileSpreadsheet,
      description: "Pivot Table adalah senjata utama analis Excel. Anda dapat merangkum ribuan baris data menjadi laporan ringkas hanya dengan beberapa kali drag-and-drop.",
      checklist: [
        "Blok seluruh data bersih, klik Insert > PivotTable.",
        "Drag 'Category' ke Rows, dan 'Sales' ke Values untuk melihat penjualan per kategori.",
        "Klik kanan pada kolom tanggal di Pivot Table, pilih Group > Months untuk melihat performa per bulan.",
        "Ubah format visual angka di Pivot Table menggunakan klik kanan > Value Field Settings > Number Format."
      ],
      tips: "Gunakan pilihan 'Show Values As' di Value Field Settings untuk mengubah tampilan angka menjadi persentase dari grand total atau persentase pertumbuhan bulanan secara instan tanpa mengetik rumus matematika manual.",
      shortcut: "Tekan Alt + N + V (Windows) untuk langsung memunculkan menu dialog pembuatan Pivot Table baru dari tabel terpilih."
    },
    {
      id: 6,
      title: "Data Visualization & Dashboard",
      subtitle: "Tahap 6: Merancang Visual yang Interaktif",
      icon: LayoutDashboard,
      description: "Mengubah angka rumit menjadi grafik yang bercerita. Menggabungkan Pivot Charts, Slicers, dan Timeline untuk membuat dashboard laporan eksekutif.",
      checklist: [
        "Pilih Pivot Table, klik Insert > Pivot Chart.",
        "Gunakan Line Chart untuk tren bulanan, dan Column Chart untuk komparasi kategori.",
        "Sisipkan Slicer (PivotTable Analyze > Insert Slicer) untuk mempermudah filter sekali klik.",
        "Hubungkan satu Slicer ke beberapa Pivot Charts menggunakan klik kanan Slicer > Report Connections."
      ],
      tips: "Sebuah dashboard profesional tidak membutuhkan banyak warna mencolok. Gunakan satu atau dua tema warna utama saja (seperti Plum dan Beige ini) untuk membuat dashboard Anda terlihat elegan, bersih, dan berstandar internasional.",
      shortcut: "Alt + F1 adalah cara tercepat membuat grafik batang default (Column Chart) di dalam lembar kerja aktif."
    },
    {
      id: 7,
      title: "Interpretation & Storytelling",
      subtitle: "Tahap 7: Menarik Kesimpulan Bisnis",
      icon: BookOpen,
      description: "Langkah akhir dan paling bernilai tinggi: menerjemahkan angka-angka visual menjadi rekomendasi bisnis nyata yang ringkas bagi para stakeholder.",
      checklist: [
        "Buat sheet khusus bernama 'Summary' atau 'Insights' paling depan.",
        "Tulis kesimpulan menggunakan bahasa bisnis yang ringkas (hindari bahasa jargon teknis rumus).",
        "Sajikan data pendukung dari dashboard untuk memperkuat rekomendasi.",
        "Berikan rekomendasi aksi konkret (misal: kurangi marketing kategori X, lipat gandakan kategori Y)."
      ],
      tips: "Format rekomendasi bisnis yang ideal: Masalah (Data Pendukung) -> Solusi Rekomendasi. Contoh: 'Penjualan Buku menyumbang kontribusi terendah (<5%), namun memiliki profit margin tertinggi. Kami merekomendasikan bundling produk Buku dengan Elektronik populer.'",
      shortcut: "Simpan file presentasi Anda dalam format PDF atau bagikan link sheet sebagai viewer-only agar format laporan visual Anda tidak rusak saat dibuka di komputer lain."
    }
  ];

  // Map active lesson data
  const currentLesson = lessons[selectedLessonIndex - 1];

  // Lesson Task checklist persistence
  const handleToggleTask = (taskId: string) => {
    setCheckedTasks(prev => {
      const updated = { ...prev, [taskId]: !prev[taskId] };
      
      // Calculate lesson progress
      const lessonChecklist = currentLesson.checklist;
      const lessonId = currentLesson.id;
      const allCompleted = lessonChecklist.every((_, tid) => !!updated[`ch-${lessonId - 1}-task-${tid}`]);
      
      setCompletedLessons(prevComp => ({
        ...prevComp,
        [lessonId - 1]: allCompleted
      }));

      return updated;
    });
  };

  // Active dataset rows selector (default raw/cleaned vs user uploaded)
  const activeDatasetHeaders = useMemo(() => {
    if (datasetMode === "custom") {
      return customHeaders;
    }
    return ["orderId", "date", "customerName", "category", "sales", "quantity", "status"];
  }, [datasetMode, customHeaders]);

  const activeDatasetRows = useMemo(() => {
    if (datasetMode === "custom") {
      return datasetView === "raw" ? customRawData : customCleanedData;
    }
    return datasetView === "raw" ? RAW_DATASET : CLEANED_DATASET;
  }, [datasetMode, datasetView, customRawData, customCleanedData]);

  // Download training spreadsheet
  const downloadCSV = (type: "raw" | "cleaned") => {
    let csvContent = "data:text/csv;charset=utf-8,";
    const headersLine = activeDatasetHeaders.join(",");
    csvContent += headersLine + "\n";
    
    activeDatasetRows.forEach((row: any) => {
      const lineValues = activeDatasetHeaders.map(h => {
        let val = row[h] !== undefined ? row[h] : "";
        if (typeof val === "string") {
          val = val.replace(/"/g, '""');
          return `"${val}"`;
        }
        return val;
      });
      csvContent += lineValues.join(",") + "\n";
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `excel_da_practice_${type}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Copy dataset values to clipboard
  const copyToClipboard = (type: "raw" | "cleaned") => {
    let text = activeDatasetHeaders.join("\t") + "\n";
    activeDatasetRows.forEach((row: any) => {
      const lineValues = activeDatasetHeaders.map(h => row[h] !== undefined ? row[h] : "");
      text += lineValues.join("\t") + "\n";
    });

    navigator.clipboard.writeText(text);
    setCopiedIndex(type === "raw" ? 1 : 2);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  // Sandbox dynamic formula evaluation
  const sandboxResult = useMemo(() => {
    const rawRecord = activeDatasetRows[sandboxRowIndex];
    if (!rawRecord) return { before: "", after: "", formulaStr: "", explanation: "" };

    if (datasetMode === "custom") {
      // Custom dataset sandbox logic
      const targetCol = sandboxCustomTargetColumn || activeDatasetHeaders[0] || "";
      const val = String(rawRecord[targetCol] || "");

      switch (sandboxFormula) {
        case "TRIM":
          return {
            before: `"${val}"`,
            after: `"${val.trim()}"`,
            formulaStr: `=TRIM(${targetCol}${sandboxRowIndex + 2})`,
            explanation: `Membersihkan spasi ganda dan spasi di ujung kiri/kanan kolom [${targetCol}].`
          };
        case "PROPER":
          const properVal = val.toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
          return {
            before: `"${val}"`,
            after: `"${properVal}"`,
            formulaStr: `=PROPER(${targetCol}${sandboxRowIndex + 2})`,
            explanation: `Merapikan kapitalisasi huruf kata pertama di kolom [${targetCol}] menjadi Capital Each Word.`
          };
        case "TRIM_PROPER":
          const trimProperVal = val.trim().toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
          return {
            before: `"${val}"`,
            after: `"${trimProperVal}"`,
            formulaStr: `=TRIM(PROPER(${targetCol}${sandboxRowIndex + 2}))`,
            explanation: `Kombinasi membersihkan spasi sekaligus merapikan kapitalisasi kolom [${targetCol}].`
          };
        case "LEFT":
          return {
            before: `"${val}"`,
            after: `"${val.slice(0, 3)}"`,
            formulaStr: `=LEFT(${targetCol}${sandboxRowIndex + 2}, 3)`,
            explanation: `Mengambil 3 karakter pertama dari sisi kiri string kolom [${targetCol}].`
          };
        case "RIGHT":
          return {
            before: `"${val}"`,
            after: `"${val.slice(-3)}"`,
            formulaStr: `=RIGHT(${targetCol}${sandboxRowIndex + 2}, 3)`,
            explanation: `Mengambil 3 karakter terakhir dari sisi kanan string kolom [${targetCol}].`
          };
        case "IF_SALES":
          // Try to guess numbers in string
          const cleanNum = parseFloat(val.replace(/[^0-9.]/g, "")) || 0;
          const label = cleanNum >= 500 ? "Lolos Target (>500)" : "Kurang Target (<500)";
          return {
            before: `Nilai: ${val} (Terdeteksi Angka: ${cleanNum})`,
            after: `"${label}"`,
            formulaStr: `=IF(${targetCol}${sandboxRowIndex + 2} >= 500, "Lolos Target (>500)", "Kurang Target (<500)")`,
            explanation: `Logika penyeleksian nilai: Berlabel Lolos Target jika nilai kolom >= 500.`
          };
        default:
          return {
            before: `"${val}"`,
            after: `"${val}"`,
            formulaStr: `=${targetCol}${sandboxRowIndex + 2}`,
            explanation: "Masukkan formula pilihan Anda untuk melakukan simulasi manipulasi data."
          };
      }
    } else {
      // Default Dataset sandbox logic
      const defaultRecord = rawRecord as DirtySalesRecord;
      const custName = defaultRecord.customerName || "";
      const orderId = defaultRecord.orderId || "";
      const rawSales = defaultRecord.sales || "";

      switch (sandboxFormula) {
        case "TRIM":
          return {
            before: `"${custName}"`,
            after: `"${custName.trim()}"`,
            formulaStr: `=TRIM(C${sandboxRowIndex + 2})`,
            explanation: "Menghapus spasi berlebih di awal, akhir, dan spasi ganda di tengah teks nama pelanggan."
          };
        case "PROPER":
          const properName = custName.toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
          return {
            before: `"${custName}"`,
            after: `"${properName}"`,
            formulaStr: `=PROPER(C${sandboxRowIndex + 2})`,
            explanation: "Mengubah karakter pertama setiap kata menjadi huruf kapital dan huruf lainnya menjadi kecil."
          };
        case "TRIM_PROPER":
          const cleanProper = custName.trim().toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
          return {
            before: `"${custName}"`,
            after: `"${cleanProper}"`,
            formulaStr: `=TRIM(PROPER(C${sandboxRowIndex + 2}))`,
            explanation: "Gabungan formula: membersihkan spasi sekaligus memformat kapitalisasi nama agar rapi secara massal."
          };
        case "LEFT":
          return {
            before: `"${orderId}"`,
            after: `"${orderId.slice(0, 2)}"`,
            formulaStr: `=LEFT(A${sandboxRowIndex + 2}, 2)`,
            explanation: "Mengambil sejumlah karakter tertentu dari sisi kiri (awal) Order ID."
          };
        case "RIGHT":
          return {
            before: `"${orderId}"`,
            after: `"${orderId.slice(3)}"`,
            formulaStr: `=RIGHT(A${sandboxRowIndex + 2}, 4)`,
            explanation: "Mengambil sejumlah karakter tertentu dari sisi kanan (akhir) string teks Order ID."
          };
        case "IF_SALES":
          const salesNum = parseInt(rawSales.replace(/[^0-9]/g, "")) || 0;
          const resultIf = salesNum >= 1000 ? "Transaksi Besar" : "Transaksi Kecil";
          return {
            before: `Sales: ${rawSales}`,
            after: `"${resultIf}"`,
            formulaStr: `=IF(${salesNum} >= 1000, "Transaksi Besar", "Transaksi Kecil")`,
            explanation: "Melakukan uji logika: jika total sales >= 1000, berikan label 'Transaksi Besar', jika kurang maka 'Transaksi Kecil'."
          };
        case "IFS_DISCOUNT":
          const numVal = parseInt(rawSales.replace(/[^0-9]/g, "")) || 0;
          let discount = "Diskon 0%";
          if (numVal >= 1800) discount = "Diskon 20%";
          else if (numVal >= 1000) discount = "Diskon 10%";
          else if (numVal >= 300) discount = "Diskon 5%";
          
          return {
            before: `Sales: ${rawSales}`,
            after: `"${discount}"`,
            formulaStr: `=IFS(E${sandboxRowIndex + 2}>=1800, "Diskon 20%", E${sandboxRowIndex + 2}>=1000, "Diskon 10%", E${sandboxRowIndex + 2}>=300, "Diskon 5%", TRUE, "Diskon 0%")`,
            explanation: "Fungsi IFS (tersedia di Excel modern) untuk menguji beberapa kondisi bertingkat tanpa perlu menulis IF bercabang."
          };
        case "XLOOKUP":
          const targetId = customXLookupInput.trim().toUpperCase();
          const foundClean = CLEANED_DATASET.find(r => r.orderId === targetId);
          
          return {
            before: `Mencari Order ID: "${targetId}"`,
            after: foundClean ? `Status: "${foundClean.status}" | Pelanggan: "${foundClean.customerName}"` : `"Tidak Ditemukan"`,
            formulaStr: `=XLOOKUP("${targetId}", A2:A13, G2:G13, "Tidak Ditemukan")`,
            explanation: "XLOOKUP mencocokkan Order ID di rentang pencarian, lalu mengembalikan status dari kolom G secara vertikal secara eksak."
          };
        default:
          return { before: "", after: "", formulaStr: "", explanation: "" };
      }
    }
  }, [sandboxFormula, sandboxRowIndex, customXLookupInput, datasetMode, activeDatasetRows, sandboxCustomTargetColumn, activeDatasetHeaders]);

  // Dynamic Dashboard Simulator calculations
  // It computes metrics for BOTH the default cleaned dataset AND custom parsed datasets!
  const dashboardData = useMemo(() => {
    if (datasetMode === "custom") {
      // Intelligently find mapping fields for Category and Sales in Custom Uploaded CSV
      // Look for columns containing keywords
      let catHeader = customHeaders.find(h => ["category", "kategori", "product", "produk", "status", "type"].some(k => h.toLowerCase().includes(k))) || customHeaders[0] || "";
      let salesHeader = customHeaders.find(h => ["sales", "revenue", "amount", "total", "harga", "price", "nominal"].some(k => h.toLowerCase().includes(k))) || customHeaders[1] || "";
      let qtyHeader = customHeaders.find(h => ["qty", "quantity", "jumlah", "count"].some(k => h.toLowerCase().includes(k))) || "";

      return customCleanedData.map((row, idx) => {
        // Parse numerical sales
        const rawSalesStr = String(row[salesHeader] || "0");
        const salesVal = parseFloat(rawSalesStr.replace(/[^0-9.]/g, "")) || 0;
        
        // Parse qty
        const rawQtyStr = qtyHeader ? String(row[qtyHeader] || "1") : "1";
        const qtyVal = parseInt(rawQtyStr.replace(/[^0-9]/g, "")) || 1;

        return {
          orderId: row["Order ID"] || row["id"] || `ID-${idx + 1001}`,
          category: row[catHeader] || "Lain-lain",
          sales: salesVal,
          quantity: qtyVal,
          status: row["status"] || row["Status"] || "Paid",
          customerName: row["customerName"] || row["Customer Name"] || row["nama"] || "Unknown"
        };
      });
    }

    // Default cleaned dataset
    return CLEANED_DATASET;
  }, [datasetMode, customCleanedData, customHeaders]);

  // Dashboard unique lists for slicers
  const categoriesList = useMemo(() => {
    return Array.from(new Set(dashboardData.map(r => r.category)));
  }, [dashboardData]);

  const statusesList = useMemo(() => {
    return Array.from(new Set(dashboardData.map(r => r.status)));
  }, [dashboardData]);

  // Filter dynamic data by slicers
  const filteredDashboardData = useMemo(() => {
    return dashboardData.filter(row => {
      const matchCategory = selectedCategories.length === 0 || selectedCategories.includes(row.category);
      const matchStatus = selectedStatuses.length === 0 || selectedStatuses.includes(row.status);
      return matchCategory && matchStatus;
    });
  }, [dashboardData, selectedCategories, selectedStatuses]);

  // Metric summaries for KPIs
  const dashboardKPIs = useMemo(() => {
    const data = filteredDashboardData;
    const totalRevenue = data.reduce((sum, r) => sum + r.sales, 0);
    const totalOrders = data.length;
    const avgOrderValue = totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0;
    const totalItems = data.reduce((sum, r) => sum + r.quantity, 0);

    return { totalRevenue, totalOrders, avgOrderValue, totalItems };
  }, [filteredDashboardData]);

  // Aggregated data for Pivot Chart batang
  const categorySalesAggregation = useMemo(() => {
    const agg: Record<string, number> = {};
    filteredDashboardData.forEach(row => {
      agg[row.category] = (agg[row.category] || 0) + row.sales;
    });
    
    const total = Object.values(agg).reduce((sum, v) => sum + v, 0);
    return Object.entries(agg).map(([name, sales]) => ({
      name,
      sales,
      percentage: total > 0 ? Math.round((sales / total) * 100) : 0
    })).sort((a, b) => b.sales - a.sales);
  }, [filteredDashboardData]);

  // Status transaction aggregation (pie/donut analog)
  const statusAggregation = useMemo(() => {
    const agg: Record<string, number> = {};
    filteredDashboardData.forEach(row => {
      agg[row.status] = (agg[row.status] || 0) + 1;
    });
    return Object.entries(agg).map(([name, count]) => ({ name, count }));
  }, [filteredDashboardData]);

  // Slicer trigger actions
  const toggleCategorySlicer = (cat: string) => {
    setSelectedCategories(prev => 
      prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat]
    );
  };

  const toggleStatusSlicer = (st: string) => {
    setSelectedStatuses(prev => 
      prev.includes(st) ? prev.filter(s => s !== st) : [...prev, st]
    );
  };

  const clearSlicers = () => {
    setSelectedCategories([]);
    setSelectedStatuses([]);
  };

  // Shortcut page category selector
  const shortcutCategories = ["Semua", "Navigasi", "Seleksi", "Pembersihan", "Formula", "Visualisasi"];
  const filteredShortcuts = useMemo(() => {
    return SHORTCUTS.filter(item => {
      const matchSearch = item.action.toLowerCase().includes(shortcutSearch.toLowerCase()) || 
                          item.description.toLowerCase().includes(shortcutSearch.toLowerCase()) ||
                          item.keyWin.toLowerCase().includes(shortcutSearch.toLowerCase());
      const matchCat = shortcutCategory === "Semua" || item.category === shortcutCategory;
      return matchSearch && matchCat;
    });
  }, [shortcutSearch, shortcutCategory]);

  // Live Quiz Course Database
  const quizQuestions = [
    {
      id: 1,
      q: "Formula manakah yang paling ideal digunakan untuk menghapus spasi liar ganda dan tidak teratur di awal, tengah, atau akhir string nama pelanggan?",
      options: ["=CLEAN()", "=TRIM()", "=PROPER()", "=REPLACE()"],
      correct: 1,
      hint: "TRIM menghapus spasi liar di ujung teks, dan menekan spasi ganda di tengah teks menjadi spasi tunggal saja."
    },
    {
      id: 2,
      q: "Saat mengetik formula, tombol keyboard apa yang dapat ditekan untuk merubah referensi sel biasa menjadi referensi absolut (terkunci dengan simbol $)?",
      options: ["F2", "F4", "F9", "F11"],
      correct: 1,
      hint: "F4 mengunci baris dan kolom secara bergantian ($A$1, A$1, $A1) dengan sangat cepat saat menulis rumus."
    },
    {
      id: 3,
      q: "Mengapa fungsi modern =XLOOKUP() dinilai jauh lebih tangguh daripada fungsi klasik =VLOOKUP()?",
      options: [
        "XLOOKUP hanya bisa mencari data ke arah kanan saja.",
        "XLOOKUP membutuhkan nomor indeks kolom numerik tetap.",
        "XLOOKUP dapat mencari ke arah kiri, menangani error secara bawaan, dan tidak bergantung pada letak urutan kolom.",
        "XLOOKUP berjalan lebih lambat daripada VLOOKUP."
      ],
      correct: 2,
      hint: "XLOOKUP melepaskan ketergantungan urutan indeks kolom numerik sehingga modifikasi kolom tidak merusak rumus."
    },
    {
      id: 4,
      q: "Pintasan cepat (Shortcut) Windows manakah yang digunakan untuk membuat Pivot Table baru dari dataset aktif secara instan?",
      options: ["Alt + N + V", "Ctrl + Shift + P", "Alt + P + T", "Ctrl + T"],
      correct: 0,
      hint: "Alt + N + V membuka dialog menu Insert Pivot Table dengan cepat pada komputer bersistem operasi Windows."
    },
    {
      id: 5,
      q: "Fitur interaktif apa pada Excel yang bertindak sebagai filter tombol sekali klik untuk menyaring data pada Dashboard visual secara dinamis?",
      options: ["Conditional Formatting", "Data Validation", "Slicer", "Sparklines"],
      correct: 2,
      hint: "Slicer memberikan tombol-tombol visual yang mudah diklik untuk menyaring Pivot Table dan Pivot Chart secara instan."
    }
  ];

  const handleSelectQuizAnswer = (qId: number, optId: number) => {
    if (quizSubmitted) return;
    setQuizAnswers(prev => ({
      ...prev,
      [qId]: optId
    }));
  };

  const handleQuizSubmit = () => {
    let score = 0;
    quizQuestions.forEach(q => {
      if (quizAnswers[q.id] === q.correct) {
        score += 20; // 5 questions * 20 = 100 max
      }
    });
    setQuizScore(score);
    setQuizSubmitted(true);
    
    // Send mentor feedback about quiz completion
    setMessages(prev => [
      ...prev,
      {
        role: "assistant",
        text: `**Selamat!** Anda telah menyelesaikan Kuis Kompetensi Excel DA.\n\nSkor Anda: **${score}/100**.\n\n${score >= 80 ? "Luar biasa! Anda memahami seluruh materi dengan sangat baik. Anda berhak mengunduh **Sertifikat Kelulusan Premium** di bawah halaman kuis!" : "Saran saya, baca kembali materi pada bab-bab E-Book, lakukan eksperimen di Formula Sandbox, dan coba kuis ini sekali lagi!"}`
      }
    ]);
  };

  const handleResetQuiz = () => {
    setQuizAnswers({});
    setQuizSubmitted(false);
    setQuizScore(0);
  };

  const downloadCertificateAsSVG = () => {
    const nameToPrint = certificateName.trim() || "Siswa Kehormatan";
    const dateStr = new Date().toLocaleDateString("id-ID", {
      year: "numeric",
      month: "long",
      day: "numeric"
    });

    const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 700" width="1000" height="700">
  <defs>
    <style>
      @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,600;0,800;1,400&amp;family=Inter:wght@300;400;500;600;700&amp;display=swap');
      .title { font-family: 'Playfair Display', serif; font-weight: 800; fill: #4D1A30; letter-spacing: 1px; }
      .subtitle { font-family: 'Inter', sans-serif; font-weight: 700; font-size: 13px; fill: #C49A45; letter-spacing: 5px; }
      .name { font-family: 'Playfair Display', serif; font-weight: 700; font-style: italic; font-size: 42px; fill: #4D1A30; }
      .body { font-family: 'Inter', sans-serif; font-weight: 300; font-size: 14px; fill: #4A4A4A; line-height: 1.8; }
      .meta { font-family: 'Inter', sans-serif; font-weight: 700; font-size: 10px; fill: #C49A45; letter-spacing: 2px; }
      .signature { font-family: 'Playfair Display', serif; font-style: italic; font-weight: 600; font-size: 16px; fill: #4D1A30; }
      .seal-text { font-family: 'Inter', sans-serif; font-weight: 800; font-size: 8px; fill: #FAF7F2; }
    </style>
  </defs>

  <!-- Background Canvas -->
  <rect width="1000" height="700" fill="#FFFDF9" />
  
  <!-- Outer Double Borders in Plum and Gold -->
  <rect x="24" y="24" width="952" height="652" fill="none" stroke="#4D1A30" stroke-width="20" rx="8" />
  <rect x="54" y="54" width="892" height="592" fill="none" stroke="#C49A45" stroke-width="3" />
  <rect x="64" y="64" width="872" height="572" fill="none" stroke="#C49A45" stroke-width="1" stroke-dasharray="8, 4" />

  <!-- Corner Flourishes -->
  <!-- Corner: Top Left -->
  <path d="M 54 94 L 94 54 L 134 54 L 54 134 Z" fill="#C49A45" opacity="0.15" />
  <rect x="54" y="54" width="40" height="40" fill="none" stroke="#C49A45" stroke-width="3" />
  <!-- Corner: Top Right -->
  <path d="M 946 94 L 906 54 L 866 54 L 946 134 Z" fill="#C49A45" opacity="0.15" />
  <rect x="906" y="54" width="40" height="40" fill="none" stroke="#C49A45" stroke-width="3" />
  <!-- Corner: Bottom Left -->
  <path d="M 54 606 L 94 646 L 134 646 L 54 566 Z" fill="#C49A45" opacity="0.15" />
  <rect x="54" y="606" width="40" height="40" fill="none" stroke="#C49A45" stroke-width="3" />
  <!-- Corner: Bottom Right -->
  <path d="M 946 606 L 906 646 L 866 646 L 946 566 Z" fill="#C49A45" opacity="0.15" />
  <rect x="906" y="606" width="40" height="40" fill="none" stroke="#C49A45" stroke-width="3" />

  <!-- Header Section -->
  <text x="500" y="140" text-anchor="middle" class="subtitle">CERTIFICATE OF COMPLETION &amp; COMPETENCY</text>
  <text x="500" y="195" text-anchor="middle" class="title" font-size="34">SERTIFIKAT KELULUSAN UNGGULAN</text>
  
  <!-- Accent Line -->
  <line x1="420" y1="220" x2="580" y2="220" stroke="#C49A45" stroke-width="2" />
  
  <text x="500" y="260" text-anchor="middle" class="body" font-style="italic">Dengan bangga dan apresiasi setinggi-tingginya dianugerahkan kepada:</text>

  <!-- Recipient Name -->
  <text x="500" y="340" text-anchor="middle" class="name">\${nameToPrint}</text>
  <line x1="220" y1="365" x2="780" y2="365" stroke="#4D1A30" stroke-width="1.5" stroke-dasharray="6, 3" />

  <!-- Description of Merit -->
  <text x="500" y="420" text-anchor="middle" class="body">Telah menyelesaikan seluruh kurikulum terakreditasi pada Kelas Excel Data Analysis LMS,</text>
  <text x="500" y="445" text-anchor="middle" class="body">mencapai penguasaan penuh 100% pada 7 modul materi taktis &amp; lulus ujian kuis kompetensi.</text>
  <text x="500" y="470" text-anchor="middle" class="body">Peserta didik dinilai layak dan cakap dalam menerapkan formula logika tingkat tinggi, Pivot Table,</text>
  <text x="500" y="495" text-anchor="middle" class="body">serta teknik pembersihan data tingkat lanjut guna menunjang keputusan strategis bisnis.</text>

  <!-- Signatures and Verification Seal -->
  <!-- Left Signature (Lead Mentor) -->
  <g transform="translate(190, 550)">
    <text x="0" y="0" text-anchor="middle" class="meta">EXCEL ADVISORY BOARD</text>
    <text x="0" y="24" text-anchor="middle" class="signature">LMS Excel Mentor AI</text>
    <line x1="-90" y1="36" x2="90" y2="36" stroke="#D1C7BD" stroke-width="1" />
    <text x="0" y="50" text-anchor="middle" class="body" font-size="11" fill="#787878">Sertifikasi Platform</text>
  </g>

  <!-- Central Seal -->
  <g transform="translate(500, 565)">
    <!-- Gold Ribbon Tails -->
    <path d="M-15,10 L-28,50 L0,40 L28,50 L15,10 Z" fill="#C49A45" stroke="#4D1A30" stroke-width="1.5" opacity="0.9" />
    <path d="M-5,10 L-12,52 L5,45 L22,52 L10,10 Z" fill="#DDBB77" opacity="0.7" />
    <!-- Seal Circles -->
    <circle r="40" fill="#C49A45" stroke="#4D1A30" stroke-width="2.5" />
    <circle r="34" fill="none" stroke="#FFF" stroke-width="1" stroke-dasharray="3, 2" />
    <text x="0" y="2" text-anchor="middle" class="seal-text" font-size="9" fill="#FAF7F2" font-weight="900" letter-spacing="1">VERIFIED</text>
    <text x="0" y="13" text-anchor="middle" class="seal-text" font-size="7" fill="#4D1A30" font-weight="bold">100% EXCELLENCE</text>
  </g>

  <!-- Right Date / Verification Board -->
  <g transform="translate(810, 550)">
    <text x="0" y="0" text-anchor="middle" class="meta">TANGGAL KELULUSAN</text>
    <text x="0" y="24" text-anchor="middle" class="signature">\${dateStr}</text>
    <line x1="-90" y1="36" x2="90" y2="36" stroke="#D1C7BD" stroke-width="1" />
    <text x="0" y="50" text-anchor="middle" class="body" font-size="11" fill="#787878">Lulus Kuis &amp; Modul</text>
  </g>
</svg>`;

    const blob = new Blob([svgContent], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Sertifikat_Excel_\${nameToPrint.replace(/\\s+/g, "_")}.svg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // AI Mentor Chat implementation via Express server backend proxying Gemini API
  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputValue.trim() || isAiLoading) return;

    const userText = inputValue;
    setMessages(prev => [...prev, { role: "user", text: userText }]);
    setInputValue("");
    setIsAiLoading(true);

    try {
      const response = await fetch("/api/gemini", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          prompt: userText,
          context: {
            currentLesson: currentLesson.title,
            currentDatasetMode: datasetMode,
            customFilename: customFilename || "None",
            customHeadersCount: customHeaders.length,
            quizScore: quizSubmitted ? quizScore : "Not submitted yet"
          }
        }),
      });

      const data = await response.json();
      if (response.ok) {
        setMessages(prev => [...prev, { role: "assistant", text: data.text }]);
      } else {
        setMessages(prev => [...prev, { 
          role: "assistant", 
          text: `Error: ${data.error || "Maaf, terjadi kesalahan saat menghubungi asisten AI."}` 
        }]);
      }
    } catch (err) {
      console.error(err);
      setMessages(prev => [...prev, { 
        role: "assistant", 
        text: "Koneksi server terputus. Pastikan server backend Anda sedang berjalan di port 3000." 
      }]);
    } finally {
      setIsAiLoading(false);
    }
  };

  const askPredefined = async (question: string) => {
    if (isAiLoading) return;
    setMessages(prev => [...prev, { role: "user", text: question }]);
    setIsAiLoading(true);

    try {
      const response = await fetch("/api/gemini", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          prompt: question,
          context: {
            currentLesson: currentLesson.title,
            currentDatasetMode: datasetMode,
            customFilename: customFilename || "None",
            customHeadersCount: customHeaders.length,
            quizScore: quizSubmitted ? quizScore : "Not submitted yet"
          }
        }),
      });

      const data = await response.json();
      if (response.ok) {
        setMessages(prev => [...prev, { role: "assistant", text: data.text }]);
      } else {
        setMessages(prev => [...prev, { 
          role: "assistant", 
          text: `Error: ${data.error || "Maaf, terjadi kesalahan saat menghubungi asisten AI."}` 
        }]);
      }
    } catch (err) {
      console.error(err);
      setMessages(prev => [...prev, { 
        role: "assistant", 
        text: "Koneksi server terputus. Pastikan server backend Anda sedang berjalan di port 3000." 
      }]);
    } finally {
      setIsAiLoading(false);
    }
  };

  // Calculate global LMS curriculum checklist scores
  const totalChecklistItemsCount = useMemo(() => {
    return lessons.flatMap(l => l.checklist).length;
  }, []);

  const totalChecklistItemsCompleted = useMemo(() => {
    return Object.values(checkedTasks).filter(Boolean).length;
  }, [checkedTasks]);

  const lmsOverallProgressPercentage = useMemo(() => {
    if (totalChecklistItemsCount === 0) return 0;
    return Math.round((totalChecklistItemsCompleted / totalChecklistItemsCount) * 100);
  }, [totalChecklistItemsCompleted, totalChecklistItemsCount]);

  // Intelligent student badge level rating
  const studentBadge = useMemo(() => {
    if (lmsOverallProgressPercentage >= 95 && quizScore >= 80) return { title: "Excel Analytics Certified Master", color: "bg-[#C49A45] text-[#2C0E1A]" };
    if (lmsOverallProgressPercentage >= 60) return { title: "Data Analyst Apprentice", color: "bg-[#5C1E3C] text-[#FAF7F2]" };
    return { title: "Excel Apprentice Starter", color: "bg-[#EDE6D0] text-[#4D1A30]" };
  }, [lmsOverallProgressPercentage, quizScore]);

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#2C0E1A] flex flex-col font-sans selection:bg-[#4D1A30]/10 antialiased">
      
      {/* 1. LMS MAIN TOP BAR (Plum & Gold Theme, with curriculum metrics & OS selection) */}
      <header className="bg-[#4D1A30] text-[#FAF7F2] border-b-4 border-[#C49A45] shadow-lg sticky top-0 z-40 transition-all">
        <div className="max-w-7xl mx-auto px-4 py-4 md:py-5 flex flex-col md:flex-row items-center justify-between gap-4">
          
          {/* Logo & Platform Info */}
          <div className="flex items-center gap-3.5">
            <div className="p-2.5 bg-[#FAF7F2] rounded-xl border-2 border-[#C49A45] shadow-md flex items-center justify-center text-[#4D1A30] transform hover:scale-105 transition-all">
              <BookMarked className="w-8 h-8" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="bg-[#C49A45] text-[#4D1A30] text-[10px] font-extrabold px-2.5 py-0.5 rounded-full tracking-wider uppercase font-display shadow-sm">
                  LMS KELAS EXCEL DA
                </span>
                <span className="text-[#FAF1DC] text-xs font-mono font-medium">Interaktif v1.2</span>
              </div>
              <h1 className="text-2xl md:text-3xl font-bold font-display tracking-tight text-[#FAF7F2] mt-1">
                Excel Shortcut &amp; Step-by-Step Data Analysis Course
              </h1>
              <p className="text-[#FAF1DC] text-xs md:text-sm mt-0.5 font-sans font-light flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-[#C49A45]" /> Pelajari Data Cleaning, EDA, Pivot Table, dan Visualisasi Interaktif
              </p>
            </div>
          </div>

          {/* User Progress Stats Header widget */}
          <div className="flex items-center gap-3 flex-wrap bg-[#3D1425] p-3 rounded-xl border border-[#5C1E3C]">
            
            {/* Student Badge level */}
            <div className="text-right">
              <span className="block text-[10px] text-stone-300 font-mono font-semibold">STATUS MAHASISWA:</span>
              <span className={`inline-block text-[11px] font-bold px-2 py-0.5 rounded-md mt-0.5 ${studentBadge.color}`}>
                {studentBadge.title}
              </span>
            </div>

            {/* Micro Progress circle analog */}
            <div className="h-10 w-px bg-[#5C1E3C] mx-1" />

            <div className="text-center">
              <span className="block text-[10px] text-stone-300 font-mono">TUGAS SELESAI:</span>
              <span className="block text-sm font-bold text-[#C49A45] font-display mt-0.5">
                {totalChecklistItemsCompleted} / {totalChecklistItemsCount}
              </span>
            </div>

            <div className="h-10 w-px bg-[#5C1E3C] mx-1" />

            {/* Windows vs Mac Hotkey State */}
            <div>
              <span className="block text-[10px] text-stone-300 font-mono text-center">MODE UTAMA:</span>
              <div className="bg-[#4D1A30] rounded-lg p-0.5 border border-[#C49A45] flex items-center mt-1">
                <button 
                  onClick={() => setOs("win")}
                  className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all ${os === "win" ? "bg-[#C49A45] text-[#3D1425]" : "text-stone-300"}`}
                >
                  WIN
                </button>
                <button 
                  onClick={() => setOs("mac")}
                  className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all ${os === "mac" ? "bg-[#C49A45] text-[#3D1425]" : "text-stone-300"}`}
                >
                  MAC
                </button>
              </div>
            </div>

          </div>
        </div>

        {/* TOP LEVEL NAVIGATION CATEGORY MODULE TABS */}
        <div className="bg-[#3D1425] border-t border-[#5C1E3C] overflow-x-auto scrollbar-none">
          <div className="max-w-7xl mx-auto flex px-4">
            <button
              id="nav-lessons"
              onClick={() => setActiveMainSection("lessons")}
              className={`py-3.5 px-5 font-display font-medium text-sm flex items-center gap-2 border-b-2 transition-all shrink-0 ${activeMainSection === "lessons" ? "border-[#C49A45] text-[#FAF7F2] bg-[#4D1A30]" : "border-transparent text-[#FAF1DC] hover:text-white hover:bg-[#4D1A30]/50"}`}
            >
              <BookOpen className="w-4 h-4 text-[#C49A45]" /> Modul &amp; Playground Latihan
            </button>
            <button
              id="nav-shortcuts"
              onClick={() => setActiveMainSection("shortcuts")}
              className={`py-3.5 px-5 font-display font-medium text-sm flex items-center gap-2 border-b-2 transition-all shrink-0 ${activeMainSection === "shortcuts" ? "border-[#C49A45] text-[#FAF7F2] bg-[#4D1A30]" : "border-transparent text-[#FAF1DC] hover:text-white hover:bg-[#4D1A30]/50"}`}
            >
              <KeyRound className="w-4 h-4 text-[#C49A45]" /> Kamus Shortcut Lengkap
            </button>
            <button
              id="nav-quiz"
              onClick={() => setActiveMainSection("quiz")}
              className={`py-3.5 px-5 font-display font-medium text-sm flex items-center gap-2 border-b-2 transition-all shrink-0 ${activeMainSection === "quiz" ? "border-[#C49A45] text-[#FAF7F2] bg-[#4D1A30]" : "border-transparent text-[#FAF1DC] hover:text-white hover:bg-[#4D1A30]/50"}`}
            >
              <Award className="w-4 h-4 text-[#C49A45]" /> Kuis Kompetensi &amp; Sertifikat
            </button>
            <button
              id="nav-mentor"
              onClick={() => setActiveMainSection("mentor")}
              className={`py-3.5 px-5 font-display font-medium text-sm flex items-center gap-2 border-b-2 transition-all shrink-0 ${activeMainSection === "mentor" ? "border-[#C49A45] text-[#FAF7F2] bg-[#4D1A30]" : "border-transparent text-[#FAF1DC] hover:text-white hover:bg-[#4D1A30]/50"}`}
            >
              <MessageSquare className="w-4 h-4 text-[#C49A45]" /> Tanya Mentor AI (Gemini)
            </button>
          </div>
        </div>
      </header>

      {/* 2. MAIN LMS GRID CONTENT */}
      <div className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 grid grid-cols-1 lg:grid-cols-4 gap-6">
        
        {/* ======================= CURRICULUM LESSONS SIDEBAR ======================= */}
        {activeMainSection === "lessons" && (
          <aside className="lg:col-span-1 flex flex-col gap-5">
            
            {/* Curriculum Progress Summary */}
            <div className="bg-[#FFFDF9] rounded-2xl p-5 border-2 border-[#EBE2D3] shadow-sm flex flex-col gap-3.5">
              <div className="flex items-center justify-between border-b border-[#EBE2D3] pb-3">
                <span className="font-display font-bold text-base text-[#4D1A30] flex items-center gap-1.5">
                  <Layers className="w-5 h-5 text-[#C49A45]" /> Kurikulum Belajar
                </span>
                <span className="text-[11px] font-mono font-bold text-[#C49A45] bg-[#FAF1DC] px-2 py-0.5 rounded-full">
                  7 Tahapan
                </span>
              </div>

              {/* Course Progress Indicators & percentage bar */}
              <div className="space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-stone-500 font-sans font-medium">Status Penguasaan:</span>
                  <span className="font-mono font-bold text-[#4D1A30]">{lmsOverallProgressPercentage}%</span>
                </div>
                <div className="w-full bg-[#EDE6D0] h-2.5 rounded-full overflow-hidden border border-[#EBE2D3]">
                  <div 
                    className="bg-[#5C1E3C] h-full transition-all duration-700 ease-out"
                    style={{ width: `${lmsOverallProgressPercentage}%` }}
                  />
                </div>
                <p className="text-[10px] text-stone-500 font-sans italic">
                  Ceklis semua materi latihan di setiap modul pelajaran untuk meningkatkan persentase hingga 100%.
                </p>
              </div>

              <div className="h-px bg-[#EBE2D3] my-1" />

              {/* Curriculum List */}
              <div className="flex flex-col gap-2">
                {lessons.map((lesson) => {
                  const isActive = selectedLessonIndex === lesson.id;
                  const isLessonDone = lessons[lesson.id - 1].checklist.every(
                    (_, tid) => !!checkedTasks[`ch-${lesson.id - 1}-task-${tid}`]
                  );

                  return (
                    <button
                      key={lesson.id}
                      onClick={() => {
                        setSelectedLessonIndex(lesson.id);
                        // Highlight first task automatically
                      }}
                      className={`text-left p-3 rounded-xl border transition-all flex items-start gap-2.5 group relative overflow-hidden ${isActive ? "bg-[#5C1E3C] border-[#C49A45] text-[#FAF7F2] shadow-sm scale-102" : "bg-[#FAF7F2] border-[#EBE2D3] hover:bg-[#F3E6EC] text-[#4D1A30]"}`}
                    >
                      {/* Left color bar accent */}
                      <div className={`absolute left-0 top-0 bottom-0 w-1 ${isActive ? "bg-[#C49A45]" : "bg-[#EDE6D0]"}`} />

                      <div className="flex flex-col flex-1 pl-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className={`text-[9px] font-mono font-bold tracking-wider uppercase ${isActive ? "text-[#FAF1DC]" : "text-stone-400"}`}>
                            MODUL BELAJAR {lesson.id}
                          </span>
                          
                          {/* Completion Badge vector */}
                          {isLessonDone ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" title="Modul Selesai" />
                          ) : (
                            <span className={`text-[10px] font-mono ${isActive ? "text-[#FAF1DC]" : "text-stone-400"}`}>
                              {lesson.checklist.filter((_, tid) => !!checkedTasks[`ch-${lesson.id - 1}-task-${tid}`]).length}/{lesson.checklist.length}
                            </span>
                          )}
                        </div>
                        <span className="text-xs font-bold font-display mt-0.5 line-clamp-1 group-hover:underline">
                          {lesson.title}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

            </div>

            {/* Premium CSV Dataset Upload Widget */}
            <div className="bg-[#FFFDF9] rounded-2xl p-5 border-2 border-[#EBE2D3] shadow-sm flex flex-col gap-4">
              <div className="flex items-center gap-2 border-b border-[#EBE2D3] pb-3 text-[#4D1A30]">
                <Upload className="w-5 h-5 text-[#C49A45]" />
                <h4 className="font-display font-bold text-base">Gunakan Data Anda sendiri!</h4>
              </div>

              <div className="text-xs space-y-2 text-stone-600">
                <p>
                  Ingin berlatih rumus atau melihat dashboard visual secara dinamis menggunakan dataset milik pribadi? Upload file CSV Anda di sini:
                </p>

                {/* Drag Drop Style Input Box */}
                <label className="flex flex-col items-center justify-center p-4 bg-[#FAF7F2] border-2 border-dashed border-[#E6DCB8] rounded-xl cursor-pointer hover:bg-[#F3E6EC]/30 transition-all text-center">
                  <div className="p-2 bg-[#FFFDF9] rounded-lg border border-[#E6DCB8] text-[#C49A45] shadow-sm mb-2">
                    <Upload className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-bold text-[#4D1A30]">Pilih File CSV</span>
                  <span className="text-[10px] text-stone-400 mt-1">Hanya mendukung format .csv</span>
                  <input 
                    type="file" 
                    accept=".csv" 
                    onChange={handleCsvUpload} 
                    className="hidden" 
                  />
                </label>

                {customFilename && (
                  <div className="p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-[11px] flex items-start gap-2">
                    <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <strong className="block font-medium">Berhasil Dimuat:</strong>
                      <span className="break-all">{customFilename}</span>
                      <div className="flex items-center gap-2 mt-1.5">
                        <button 
                          onClick={() => {
                            setDatasetMode("custom");
                            setMessages(prev => [
                              ...prev,
                              { role: "assistant", text: "Dataset kustom diaktifkan kembali sebagai workspace utama." }
                            ]);
                          }}
                          className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${datasetMode === "custom" ? "bg-emerald-600 text-white" : "bg-stone-200 text-stone-700"}`}
                        >
                          Aktifkan
                        </button>
                        <button 
                          onClick={() => {
                            setDatasetMode("default");
                            setMessages(prev => [
                              ...prev,
                              { role: "assistant", text: "Dataset default retail diaktifkan kembali." }
                            ]);
                          }}
                          className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${datasetMode === "default" ? "bg-stone-600 text-white" : "bg-stone-200 text-stone-700"}`}
                        >
                          Gunakan Default
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {uploadError && (
                  <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-lg text-[11px] flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                    <p>{uploadError}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Quick Helper Button to AI chat */}
            <div className="bg-[#4D1A30] text-white rounded-2xl p-4 border-2 border-[#C49A45] shadow-md flex flex-col gap-2.5">
              <span className="font-display font-bold text-[#FAF1DC] text-sm flex items-center gap-1.5">
                <MessageSquare className="w-4 h-4 text-[#C49A45]" /> Live Lesson Chatbot
              </span>
              <p className="text-[11px] text-stone-300">
                Punya pertanyaan kritis mengenai Modul {selectedLessonIndex} ini? Mentor AI siap menjawab secara cepat.
              </p>
              <button 
                onClick={() => setActiveMainSection("mentor")}
                className="bg-[#C49A45] hover:bg-[#D5AD5F] text-[#3D1425] font-bold py-1.5 px-3 rounded-lg text-xs transition-all flex items-center justify-center gap-1"
              >
                Tanya Mentor AI <ChevronRight className="w-3 h-3" />
              </button>
            </div>

          </aside>
        )}

        {/* ======================= CURRICULUM LESSON CONTENT & WORKSPACE (CENTER & RIGHT) ======================= */}
        {activeMainSection === "lessons" && (
          <section className="lg:col-span-3 flex flex-col gap-6">
            
            {/* LESSON DETAILS AND CHECKLIST STAGE */}
            <div className="bg-[#FFFDF9] rounded-2xl border-2 border-[#EBE2D3] p-5 md:p-6 shadow-sm flex flex-col gap-5">
              
              {/* Lesson Breadcrumbs */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-[#EBE2D3] pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="bg-[#5C1E3C] text-[#FAF7F2] font-mono text-[9px] px-2 py-0.5 rounded-full font-bold">
                      MODUL TAHAPAN {currentLesson.id} OF 7
                    </span>
                    <span className="text-stone-400 text-xs">|</span>
                    <span className="text-stone-600 text-xs font-semibold">Kurikulum Bisnis Excel</span>
                  </div>
                  <h2 className="text-2xl font-bold font-display text-[#4D1A30] mt-1">
                    {currentLesson.subtitle}
                  </h2>
                </div>
                
                <div className="flex items-center gap-2">
                  <div className="text-right text-xs">
                    <span className="block text-stone-400 font-mono text-[9px]">SITUASI DATASET:</span>
                    <strong className="text-[#4D1A30] uppercase">
                      {datasetMode === "default" ? "Default Retail" : `Kustom: ${customFilename.slice(0, 15)}...`}
                    </strong>
                  </div>
                </div>
              </div>

              {/* Lesson Text */}
              <div className="text-sm text-stone-700 leading-relaxed font-sans font-light bg-[#FAF7F2] p-4 rounded-xl border border-[#EBE2D3]">
                <p className="font-medium text-[#4D1A30] mb-1.5 flex items-center gap-1.5 text-base">
                  <FileText className="w-4 h-4 text-[#C49A45]" /> Deskripsi Pelajaran:
                </p>
                <p>{currentLesson.description}</p>
              </div>

              {/* Step Checklist Section with checkboxes */}
              <div className="flex flex-col gap-3">
                <span className="text-xs uppercase font-extrabold text-[#4D1A30] font-display flex items-center gap-1.5 tracking-wider">
                  <CheckSquare className="w-4.5 h-4.5 text-[#C49A45]" /> Langkah Praktik Mandiri Anda:
                </span>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {currentLesson.checklist.map((task, tid) => {
                    const taskId = `ch-${selectedLessonIndex - 1}-task-${tid}`;
                    const isChecked = !!checkedTasks[taskId];

                    return (
                      <div 
                        key={tid}
                        onClick={() => handleToggleTask(taskId)}
                        className={`p-3.5 rounded-xl border-2 cursor-pointer transition-all flex items-start gap-3 select-none ${isChecked ? "bg-[#F3E6EC] border-[#5C1E3C] text-[#4D1A30] shadow-sm" : "bg-white border-[#EBE2D3] hover:border-[#C49A45]"}`}
                      >
                        <div className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 transition-all ${isChecked ? "bg-[#5C1E3C] border-[#5C1E3C] text-[#FAF7F2]" : "bg-white border-stone-300"}`}>
                          {isChecked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        </div>
                        <span className="text-xs font-sans text-stone-700 leading-tight">
                          {task}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Pro Tips / Highlights */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-[#EBE2D3] pt-4">
                <div className="bg-[#FAF5F7] p-3.5 rounded-xl border border-[#F0E6EB]">
                  <span className="text-xs font-bold text-[#5C1E3C] block mb-1">Tips Profesional:</span>
                  <p className="text-xs text-stone-600 leading-relaxed font-sans">{currentLesson.tips}</p>
                </div>
                <div className="bg-[#FAF1DC] p-3.5 rounded-xl border border-[#E6DCB8]">
                  <span className="text-xs font-bold text-[#C49A45] block mb-1">Pintasan Terkait:</span>
                  <p className="text-xs text-stone-700 leading-relaxed font-sans">
                    {currentLesson.shortcut}
                  </p>
                </div>
              </div>

            </div>

            {/* PLAYGROUND INTEGRATED WORKSPACE - SUBTABS */}
            <div className="bg-[#FFFDF9] rounded-2xl border-2 border-[#EBE2D3] shadow-sm overflow-hidden flex flex-col">
              
              {/* Subtabs headers */}
              <div className="bg-[#EDE6D0] p-2 border-b border-[#EBE2D3] flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-1 bg-[#FFFDF9] p-1 rounded-lg border border-[#EBE2D3]">
                  <button
                    onClick={() => setActivePlaygroundTab("viewer")}
                    className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all flex items-center gap-1.5 ${activePlaygroundTab === "viewer" ? "bg-[#5C1E3C] text-[#FAF7F2]" : "text-[#4D1A30] hover:bg-[#FAF7F2]"}`}
                  >
                    <Database className="w-3.5 h-3.5" /> 1. Dataset Viewer
                  </button>
                  <button
                    onClick={() => setActivePlaygroundTab("sandbox")}
                    className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all flex items-center gap-1.5 ${activePlaygroundTab === "sandbox" ? "bg-[#5C1E3C] text-[#FAF7F2]" : "text-[#4D1A30] hover:bg-[#FAF7F2]"}`}
                  >
                    <Terminal className="w-3.5 h-3.5" /> 2. Formula Sandbox
                  </button>
                  <button
                    onClick={() => setActivePlaygroundTab("dashboard")}
                    className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all flex items-center gap-1.5 ${activePlaygroundTab === "dashboard" ? "bg-[#5C1E3C] text-[#FAF7F2]" : "text-[#4D1A30] hover:bg-[#FAF7F2]"}`}
                  >
                    <LayoutDashboard className="w-3.5 h-3.5" /> 3. Dashboard Simulator
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-stone-500 font-mono">Workspace:</span>
                  <span className="bg-[#FAF7F2] border border-[#EBE2D3] text-[#4D1A30] text-xs px-2.5 py-1 rounded-md font-bold">
                    {datasetMode === "default" ? "Default Retail (12 Baris)" : `Kustom: ${customFilename}`}
                  </span>
                </div>
              </div>

              {/* SUBTAB 1: DATASET VIEWER (Cleaned vs Raw views, Copy & Export) */}
              {activePlaygroundTab === "viewer" && (
                <div className="p-4 flex flex-col gap-4">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-[#FAF7F2] p-3 rounded-xl border border-[#EBE2D3]">
                    
                    <div className="flex items-center gap-2.5">
                      <span className="text-xs font-bold text-[#4D1A30]">Tipe Tampilan:</span>
                      <div className="bg-[#FFFDF9] rounded-lg p-0.5 border border-[#EBE2D3] flex items-center">
                        <button
                          onClick={() => setDatasetView("raw")}
                          className={`px-2.5 py-1 rounded-md text-xs font-bold transition-all ${datasetView === "raw" ? "bg-[#5C1E3C] text-white" : "text-[#4D1A30]"}`}
                        >
                          Raw Data (Kotor)
                        </button>
                        <button
                          onClick={() => setDatasetView("cleaned")}
                          className={`px-2.5 py-1 rounded-md text-xs font-bold transition-all ${datasetView === "cleaned" ? "bg-[#5C1E3C] text-white" : "text-[#4D1A30]"}`}
                        >
                          Cleaned (Bersih)
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-stretch sm:self-auto">
                      <button
                        onClick={() => copyToClipboard(datasetView)}
                        className="bg-white hover:bg-stone-50 text-[#4D1A30] font-semibold text-xs px-2.5 py-1.5 rounded-lg border border-[#EBE2D3] flex items-center gap-1.5 transition-all"
                      >
                        <Copy className="w-3.5 h-3.5 text-[#C49A45]" /> 
                        {copiedIndex ? "Tersalin!" : "Salin Tabel (TSV)"}
                      </button>
                      <button
                        onClick={() => downloadCSV(datasetView)}
                        className="bg-white hover:bg-stone-50 text-[#4D1A30] font-semibold text-xs px-2.5 py-1.5 rounded-lg border border-[#EBE2D3] flex items-center gap-1.5 transition-all"
                      >
                        <Download className="w-3.5 h-3.5 text-[#C49A45]" /> Ekspor CSV
                      </button>
                    </div>
                  </div>

                  {/* Grid / Spreadsheet Table */}
                  <div className="overflow-x-auto border border-[#EBE2D3] rounded-xl shadow-inner max-h-96">
                    <table className="w-full text-left border-collapse text-xs font-sans">
                      <thead className="bg-[#4D1A30] text-[#FAF7F2] sticky top-0 font-display">
                        <tr>
                          <th className="p-2.5 border border-[#5C1E3C] text-center w-12 bg-[#3D1425]">No</th>
                          {activeDatasetHeaders.map((header) => (
                            <th key={header} className="p-2.5 border border-[#5C1E3C] uppercase tracking-wider font-semibold">
                              {header}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {activeDatasetRows.map((row: any, idx) => {
                          const isRowDirty = datasetView === "raw";
                          return (
                            <tr 
                              key={idx} 
                              onClick={() => setSandboxRowIndex(idx)}
                              className={`cursor-pointer transition-all ${sandboxRowIndex === idx ? "bg-[#FAF1DC] border-l-4 border-[#C49A45]" : idx % 2 === 0 ? "bg-[#FFFDF9] hover:bg-[#F3E6EC]/20" : "bg-[#FAF7F2] hover:bg-[#F3E6EC]/20"}`}
                            >
                              <td className="p-2.5 border border-[#EBE2D3] text-center font-mono text-[#C49A45] font-semibold bg-[#FAF7F2]">
                                {idx + 2}
                              </td>
                              {activeDatasetHeaders.map((header) => {
                                const val = row[header];
                                const isDuplicateField = header === "orderId" && row.isDuplicate;
                                
                                return (
                                  <td 
                                    key={header} 
                                    className={`p-2.5 border border-[#EBE2D3] font-mono max-w-[180px] truncate ${isDuplicateField ? "text-rose-600 font-bold bg-rose-50" : ""}`}
                                  >
                                    {val === "" || val === undefined ? (
                                      <span className="text-rose-500 font-semibold italic bg-rose-50 px-1 rounded">
                                        [BLANK]
                                      </span>
                                    ) : (
                                      String(val)
                                    )}
                                  </td>
                                );
                              })}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  <p className="text-[11px] text-stone-500 italic">
                    <strong>Tips Interaksi:</strong> Klik baris di atas untuk langsung memilih baris data target tersebut di dalam <strong>Formula Sandbox</strong>!
                  </p>
                </div>
              )}

              {/* SUBTAB 2: FORMULA SANDBOX (Select Rows, test string cleanups, conditionals) */}
              {activePlaygroundTab === "sandbox" && (
                <div className="p-5 flex flex-col gap-5">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    
                    {/* Select Row Index */}
                    <div>
                      <label className="block text-xs font-bold text-[#4D1A30] mb-1.5 uppercase font-display">
                        1. Pilih Baris Spreadsheet (No Sel):
                      </label>
                      <select
                        value={sandboxRowIndex}
                        onChange={(e) => setSandboxRowIndex(parseInt(e.target.value))}
                        className="w-full bg-white border-2 border-[#EBE2D3] rounded-xl p-2.5 text-xs font-mono focus:border-[#C49A45] outline-none"
                      >
                        {activeDatasetRows.map((_, idx) => (
                          <option key={idx} value={idx}>
                            Baris Ke-{idx + 2} (Row ID: {idx + 2})
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Column Target Select (Custom Dataset Mode) */}
                    {datasetMode === "custom" ? (
                      <div>
                        <label className="block text-xs font-bold text-[#4D1A30] mb-1.5 uppercase font-display">
                          2. Pilih Kolom Target:
                        </label>
                        <select
                          value={sandboxCustomTargetColumn}
                          onChange={(e) => setSandboxCustomTargetColumn(e.target.value)}
                          className="w-full bg-white border-2 border-[#EBE2D3] rounded-xl p-2.5 text-xs font-mono focus:border-[#C49A45] outline-none"
                        >
                          {activeDatasetHeaders.map((header) => (
                            <option key={header} value={header}>
                              Kolom: {header.toUpperCase()}
                            </option>
                          ))}
                        </select>
                      </div>
                    ) : (
                      <div>
                        <label className="block text-xs font-bold text-[#4D1A30] mb-1.5 uppercase font-display">
                          2. Kolom Target Default:
                        </label>
                        <div className="bg-[#FAF7F2] p-2.5 rounded-xl border border-[#EBE2D3] text-xs font-mono text-[#5C1E3C]">
                          Nama Pelanggan / Order ID / Sales
                        </div>
                      </div>
                    )}

                    {/* Select Formula */}
                    <div>
                      <label className="block text-xs font-bold text-[#4D1A30] mb-1.5 uppercase font-display">
                        3. Terapkan Rumus Excel:
                      </label>
                      <select
                        value={sandboxFormula}
                        onChange={(e) => setSandboxFormula(e.target.value)}
                        className="w-full bg-white border-2 border-[#EBE2D3] rounded-xl p-2.5 text-xs font-bold text-[#4D1A30] focus:border-[#C49A45] outline-none"
                      >
                        <option value="TRIM_PROPER">=TRIM(PROPER(Kolom)) [Gabungan]</option>
                        <option value="TRIM">=TRIM(Kolom)</option>
                        <option value="PROPER">=PROPER(Kolom)</option>
                        <option value="LEFT">=LEFT(Kolom, Jumlah_Kar)</option>
                        <option value="RIGHT">=RIGHT(Kolom, Jumlah_Kar)</option>
                        <option value="IF_SALES">=IF(Sales &gt;= Nilai, ...)</option>
                        {datasetMode === "default" && (
                          <>
                            <option value="IFS_DISCOUNT">=IFS(Sales bertingkat, ...)</option>
                            <option value="XLOOKUP">=XLOOKUP(ID Cari, Rentang, ...)</option>
                          </>
                        )}
                      </select>
                    </div>

                  </div>

                  {/* Special Input context box if XLOOKUP is chosen */}
                  {sandboxFormula === "XLOOKUP" && datasetMode === "default" && (
                    <div className="p-3 bg-[#FAF1DC] border border-[#E6DCB8] rounded-xl flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-[#4D1A30]">Order ID Yang Dicari (Rentang A2:A13):</span>
                        <input
                          type="text"
                          value={customXLookupInput}
                          onChange={(e) => setCustomXLookupInput(e.target.value)}
                          placeholder="OD-1001"
                          className="bg-white border border-[#EBE2D3] rounded px-2 py-1 text-xs font-mono font-bold w-32 focus:outline-none focus:border-[#C49A45]"
                        />
                      </div>
                      <span className="text-[11px] text-[#C49A45] font-mono">XLOOKUP mencari vertikal presisi</span>
                    </div>
                  )}

                  {/* Interactive Formula Playground Visual Display */}
                  <div className="bg-[#4D1A30] text-[#FAF7F2] rounded-2xl p-5 border-2 border-[#C49A45] shadow-lg flex flex-col gap-4 font-mono">
                    
                    <div className="flex justify-between items-center border-b border-[#5C1E3C] pb-3">
                      <span className="text-[#C49A45] font-display font-bold text-sm">PROSES KOMPUTASI RUMUS</span>
                      <span className="bg-[#3D1425] text-stone-300 px-2.5 py-1 rounded text-xs font-mono">
                        {sandboxFormula}
                      </span>
                    </div>

                    <div className="space-y-3.5 text-xs">
                      <div>
                        <span className="text-stone-400 block mb-1">INPUT NILAI ASLI (CELL RAW):</span>
                        <div className="bg-[#3D1425] p-3 rounded-xl border border-[#5C1E3C] text-stone-200">
                          {sandboxResult.before}
                        </div>
                      </div>

                      <div className="flex justify-center text-[#C49A45] font-bold text-lg">
                        ⬇ RUMUS DIKETIK DI FORMULA BAR ⬇
                      </div>

                      <div>
                        <span className="text-[#C49A45] block mb-1 font-bold">EXCEL FORMULA:</span>
                        <div className="bg-[#3D1425] p-3.5 rounded-xl border-2 border-[#C49A45] text-white font-bold text-sm flex justify-between items-center group">
                          <span>{sandboxResult.formulaStr}</span>
                          <button
                            onClick={() => {
                              navigator.clipboard.writeText(sandboxResult.formulaStr);
                              // Simple prompt or notification can go here
                            }}
                            className="text-stone-400 hover:text-white transition-all p-1 hover:bg-[#4D1A30] rounded"
                            title="Salin Rumus"
                          >
                            <Copy className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <div>
                        <span className="text-stone-400 block mb-1">HASIL OUTPUT EXCEL (CELL RESULT):</span>
                        <div className="bg-[#3D1425] p-3.5 rounded-xl border border-emerald-500/30 text-emerald-400 font-bold text-sm">
                          {sandboxResult.after}
                        </div>
                      </div>
                    </div>

                    <div className="mt-2 bg-[#3D1425] p-3.5 rounded-xl border border-[#5C1E3C] font-sans text-xs text-stone-300 leading-relaxed">
                      <strong>Penjelasan Rumus:</strong> {sandboxResult.explanation}
                    </div>

                  </div>

                </div>
              )}

              {/* SUBTAB 3: INTERACTIVE DASHBOARD SIMULATOR (Filter Slicers, interactive CSS bar graphs) */}
              {activePlaygroundTab === "dashboard" && (
                <div className="p-4 flex flex-col gap-6">
                  
                  {/* Dashboard controls & interactive Slicers panel */}
                  <div className="bg-[#FAF7F2] p-4 rounded-xl border-2 border-[#EBE2D3] flex flex-col gap-4">
                    <div className="flex items-center justify-between border-b border-[#EBE2D3] pb-2">
                      <span className="text-xs uppercase font-extrabold text-[#4D1A30] font-display flex items-center gap-1">
                        <Filter className="w-4 h-4 text-[#C49A45]" /> Slicers Panel (Filter Sekali Klik)
                      </span>
                      {(selectedCategories.length > 0 || selectedStatuses.length > 0) && (
                        <button 
                          onClick={clearSlicers}
                          className="text-[#5C1E3C] hover:text-[#4D1A30] text-xs font-bold hover:underline flex items-center gap-1"
                        >
                          <Undo className="w-3.5 h-3.5" /> Bersihkan Filter
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Category Slicer */}
                      <div>
                        <span className="block text-xs font-bold text-stone-500 mb-2 uppercase font-mono">
                          Kolom Slicer: Kategori ({categoriesList.length})
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {categoriesList.map(cat => {
                            const isSelected = selectedCategories.includes(cat);
                            return (
                              <button
                                key={cat}
                                onClick={() => toggleCategorySlicer(cat)}
                                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all border flex items-center gap-1 ${isSelected ? "bg-[#5C1E3C] text-[#FAF7F2] border-[#C49A45]" : "bg-white text-[#4D1A30] border-[#EBE2D3] hover:bg-[#F3E6EC]"}`}
                              >
                                {isSelected && <Check className="w-3 h-3 text-[#C49A45]" />}
                                {cat}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Status Slicer */}
                      <div>
                        <span className="block text-xs font-bold text-stone-500 mb-2 uppercase font-mono">
                          Kolom Slicer: Status Transaksi ({statusesList.length})
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {statusesList.map(st => {
                            const isSelected = selectedStatuses.includes(st);
                            return (
                              <button
                                key={st}
                                onClick={() => toggleStatusSlicer(st)}
                                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all border flex items-center gap-1 ${isSelected ? "bg-[#5C1E3C] text-[#FAF7F2] border-[#C49A45]" : "bg-white text-[#4D1A30] border-[#EBE2D3] hover:bg-[#F3E6EC]"}`}
                              >
                                {isSelected && <Check className="w-3 h-3 text-[#C49A45]" />}
                                {st}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    <p className="text-[10px] text-stone-500 italic mt-1 leading-snug">
                      * Slicers menyaring Pivot Table dan Pivot Charts secara instan. Meniru fitur Report Connections di Excel.
                    </p>
                  </div>

                  {/* KPIs Summary Cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                    
                    <div className="bg-[#FFFDF9] p-3.5 rounded-xl border border-[#EBE2D3] shadow-sm flex items-center gap-3">
                      <div className="p-2 bg-[#FAF5F7] text-[#5C1E3C] rounded-lg">
                        <TrendingUp className="w-5 h-5" />
                      </div>
                      <div>
                        <span className="block text-[10px] text-stone-400 font-mono">REVENUE:</span>
                        <strong className="block text-base font-bold text-[#4D1A30] font-display">
                          {datasetMode === "default" ? `$${dashboardKPIs.totalRevenue.toLocaleString()}` : `${dashboardKPIs.totalRevenue.toLocaleString()}`}
                        </strong>
                      </div>
                    </div>

                    <div className="bg-[#FFFDF9] p-3.5 rounded-xl border border-[#EBE2D3] shadow-sm flex items-center gap-3">
                      <div className="p-2 bg-[#FAF1DC] text-[#C49A45] rounded-lg">
                        <ShoppingCart className="w-5 h-5" />
                      </div>
                      <div>
                        <span className="block text-[10px] text-stone-400 font-mono">TOTAL ORDER:</span>
                        <strong className="block text-base font-bold text-[#4D1A30] font-display">
                          {dashboardKPIs.totalOrders} Transaksi
                        </strong>
                      </div>
                    </div>

                    <div className="bg-[#FFFDF9] p-3.5 rounded-xl border border-[#EBE2D3] shadow-sm flex items-center gap-3">
                      <div className="p-2 bg-[#FAF5F7] text-[#5C1E3C] rounded-lg">
                        <DollarSign className="w-5 h-5" />
                      </div>
                      <div>
                        <span className="block text-[10px] text-stone-400 font-mono">AVG ORDER:</span>
                        <strong className="block text-base font-bold text-[#4D1A30] font-display">
                          {datasetMode === "default" ? `$${dashboardKPIs.avgOrderValue.toLocaleString()}` : `${dashboardKPIs.avgOrderValue.toLocaleString()}`}
                        </strong>
                      </div>
                    </div>

                    <div className="bg-[#FFFDF9] p-3.5 rounded-xl border border-[#EBE2D3] shadow-sm flex items-center gap-3">
                      <div className="p-2 bg-[#FAF1DC] text-[#C49A45] rounded-lg">
                        <Users className="w-5 h-5" />
                      </div>
                      <div>
                        <span className="block text-[10px] text-stone-400 font-mono">TOTAL BARANG:</span>
                        <strong className="block text-base font-bold text-[#4D1A30] font-display">
                          {dashboardKPIs.totalItems} Pcs
                        </strong>
                      </div>
                    </div>

                  </div>

                  {/* Pivot Table & Pivot Charts Simulator */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    
                    {/* Pivot Table Representation */}
                    <div className="bg-white border border-[#EBE2D3] rounded-xl p-4">
                      <div className="flex items-center justify-between border-b border-[#EBE2D3] pb-2 mb-3">
                        <h4 className="font-display font-bold text-sm text-[#4D1A30] flex items-center gap-1">
                          <FileSpreadsheet className="w-4 h-4 text-[#C49A45]" /> Pivot Table: Ringkasan Kategori
                        </h4>
                        <span className="text-[10px] font-mono text-stone-400 bg-stone-100 px-1.5 py-0.5 rounded">
                          Sum of Sales
                        </span>
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs font-mono">
                          <thead>
                            <tr className="bg-[#FAF7F2] border-b border-[#EBE2D3] text-stone-500">
                              <th className="p-2 font-semibold">Row Labels (Kategori)</th>
                              <th className="p-2 text-right font-semibold">Sum of Sales</th>
                              <th className="p-2 text-right font-semibold">Share (%)</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-stone-100">
                            {categorySalesAggregation.map((row) => (
                              <tr key={row.name} className="hover:bg-stone-50">
                                <td className="p-2 font-bold text-[#4D1A30]">{row.name}</td>
                                <td className="p-2 text-right font-bold text-[#5C1E3C]">
                                  {datasetMode === "default" ? `$${row.sales.toLocaleString()}` : `${row.sales.toLocaleString()}`}
                                </td>
                                <td className="p-2 text-right text-stone-500 font-semibold">{row.percentage}%</td>
                              </tr>
                            ))}
                            <tr className="bg-[#FAF7F2] font-bold border-t-2 border-[#EBE2D3] text-[#4D1A30]">
                              <td className="p-2">Grand Total</td>
                              <td className="p-2 text-right text-[#5C1E3C]">
                                {datasetMode === "default" ? `$${dashboardKPIs.totalRevenue.toLocaleString()}` : `${dashboardKPIs.totalRevenue.toLocaleString()}`}
                              </td>
                              <td className="p-2 text-right">100%</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Pivot Chart Vector Simulation */}
                    <div className="bg-white border border-[#EBE2D3] rounded-xl p-4 flex flex-col justify-between">
                      <div className="flex items-center justify-between border-b border-[#EBE2D3] pb-2 mb-3">
                        <h4 className="font-display font-bold text-sm text-[#4D1A30] flex items-center gap-1">
                          <BarChart3 className="w-4 h-4 text-[#C49A45]" /> Pivot Chart: Bar Chart Komparatif
                        </h4>
                        <span className="text-[10px] font-mono text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded">
                          Live Render
                        </span>
                      </div>

                      {/* Pure CSS Bar Graph illustrating actual sales proportion */}
                      <div className="space-y-3.5 py-2">
                        {categorySalesAggregation.length === 0 ? (
                          <div className="text-center text-stone-400 py-8 text-xs">
                            Tidak ada data untuk filter aktif.
                          </div>
                        ) : (
                          categorySalesAggregation.map((row) => (
                            <div key={row.name} className="space-y-1">
                              <div className="flex justify-between items-center text-xs">
                                <span className="font-semibold text-stone-600">{row.name}</span>
                                <span className="font-mono text-[11px] font-bold text-[#4D1A30]">
                                  {datasetMode === "default" ? `$${row.sales.toLocaleString()}` : `${row.sales.toLocaleString()}`} ({row.percentage}%)
                                </span>
                              </div>
                              <div className="w-full bg-[#FAF7F2] h-4 rounded-full overflow-hidden border border-[#EBE2D3] flex">
                                <div 
                                  className="bg-gradient-to-r from-[#5C1E3C] to-[#C49A45] h-full rounded-full transition-all duration-700 ease-out"
                                  style={{ width: `${row.percentage}%` }}
                                />
                              </div>
                            </div>
                          ))
                        )}
                      </div>

                      <div className="text-[10px] text-stone-400 mt-2 font-mono text-center">
                        Sumbu X: Nilai Penjualan Bersih (Nominal) | Terkoneksi Slicer Kategori
                      </div>
                    </div>

                  </div>

                </div>
              )}

            </div>

          </section>
        )}

        {/* ======================= CURRICULUM TAB 2: KAMUS SHORTCUT ======================= */}
        {activeMainSection === "shortcuts" && (
          <section className="col-span-1 lg:col-span-4 flex flex-col gap-6">
            
            <div className="bg-[#FFFDF9] rounded-2xl border-2 border-[#EBE2D3] p-5 md:p-6 shadow-sm flex flex-col gap-5">
              
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#EBE2D3] pb-4">
                <div>
                  <h2 className="text-2xl font-bold font-display text-[#4D1A30] flex items-center gap-2">
                    <KeyRound className="w-6 h-6 text-[#C49A45]" /> Kamus Lengkap Shortcuts Microsoft Excel
                  </h2>
                  <p className="text-stone-600 text-xs mt-0.5">
                    Gunakan kolom pencarian di bawah untuk memfilter shortcuts navigasi, pembersihan data, formula, penyeleksian, dan visualisasi.
                  </p>
                </div>

                {/* Switcher system OS in shortcut view */}
                <div className="flex items-center gap-2 bg-[#FAF7F2] p-1.5 rounded-xl border border-[#EBE2D3] self-start md:self-auto">
                  <span className="text-xs text-stone-500 font-bold px-2">Sistem Operasi:</span>
                  <button
                    onClick={() => setOs("win")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${os === "win" ? "bg-[#5C1E3C] text-white" : "text-[#4D1A30] hover:bg-stone-100"}`}
                  >
                    Windows
                  </button>
                  <button
                    onClick={() => setOs("mac")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${os === "mac" ? "bg-[#5C1E3C] text-white" : "text-[#4D1A30] hover:bg-stone-100"}`}
                  >
                    macOS 
                  </button>
                </div>
              </div>

              {/* Filters search */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                
                {/* Search query input */}
                <div className="relative">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-stone-400" />
                  <input
                    type="text"
                    value={shortcutSearch}
                    onChange={(e) => setShortcutSearch(e.target.value)}
                    placeholder="Cari aksi (misal: 'Filter', 'Duplikat', 'SUM')..."
                    className="w-full bg-white border-2 border-[#EBE2D3] rounded-xl pl-9 pr-4 py-2 text-xs focus:border-[#C49A45] outline-none"
                  />
                </div>

                {/* Category button filters */}
                <div className="md:col-span-2 flex flex-wrap gap-1.5">
                  {shortcutCategories.map(cat => (
                    <button
                      key={cat}
                      onClick={() => setShortcutCategory(cat)}
                      className={`px-3 py-2 rounded-xl text-xs font-bold transition-all border ${shortcutCategory === cat ? "bg-[#5C1E3C] text-white border-[#C49A45]" : "bg-[#FAF7F2] text-[#4D1A30] border-[#EBE2D3] hover:bg-[#F3E6EC]"}`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

              </div>

              {/* Shortcut Table Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredShortcuts.length === 0 ? (
                  <div className="col-span-2 text-center py-12 text-stone-400 text-xs">
                    Tidak ada shortcuts yang cocok dengan kata pencarian Anda.
                  </div>
                ) : (
                  filteredShortcuts.map((item, idx) => (
                    <div 
                      key={idx}
                      className="bg-[#FAF7F2] rounded-xl p-4 border-2 border-[#EBE2D3] hover:border-[#C49A45] transition-all flex flex-col justify-between gap-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="bg-[#FAF1DC] text-[#C49A45] text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                            {item.category}
                          </span>
                          <h4 className="font-display font-bold text-sm text-[#4D1A30] mt-1.5">
                            {item.action}
                          </h4>
                        </div>

                        {/* Styled Hotkey pill */}
                        <div className="bg-[#4D1A30] text-[#FAF7F2] font-mono text-xs font-bold px-2.5 py-1.5 rounded-lg border border-[#C49A45] shadow-sm shrink-0">
                          {os === "win" ? item.keyWin : item.keyMac}
                        </div>
                      </div>

                      <div className="text-xs text-stone-600 leading-relaxed">
                        <p>{item.description}</p>
                      </div>

                      <div className="bg-white border border-[#EBE2D3] p-2.5 rounded-lg text-[11px] text-stone-500 font-sans italic flex items-center gap-1.5">
                        <strong className="text-[#5C1E3C] not-italic font-display font-bold">Latihan Praktik:</strong> {item.practicalExample}
                      </div>
                    </div>
                  ))
                )}
              </div>

            </div>

          </section>
        )}

        {/* ======================= CURRICULUM TAB 3: QUIZ & CERTIFICATION ======================= */}
        {activeMainSection === "quiz" && (
          <section className="col-span-1 lg:col-span-4 flex flex-col gap-6">
            
            <div className="bg-[#FFFDF9] rounded-2xl border-2 border-[#EBE2D3] p-5 md:p-6 shadow-sm flex flex-col gap-5">
              
              <div className="border-b border-[#EBE2D3] pb-4">
                <h2 className="text-2xl font-bold font-display text-[#4D1A30] flex items-center gap-2">
                  <Award className="w-6 h-6 text-[#C49A45]" /> Uji Kompetensi &amp; Sertifikat Kelulusan
                </h2>
                <p className="text-stone-600 text-xs mt-0.5">
                  Selesaikan 5 soal kuis evaluasi taktis di bawah ini. Raih skor minimal <strong>80/100 (Benar 4 dari 5 Soal)</strong> untuk membuka Sertifikat Kompetensi Digital Anda!
                </p>
              </div>

              {/* Progress metrics to unlock */}
              <div className="bg-[#FAF7F2] p-4 rounded-xl border border-[#EBE2D3] grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
                
                <div className="p-3 bg-white rounded-lg border border-[#EBE2D3]">
                  <span className="block text-[10px] text-stone-400 font-mono">1. PROGRESS MATERI:</span>
                  <strong className="block text-sm text-[#4D1A30] font-display mt-0.5">
                    {lmsOverallProgressPercentage}% Selesai
                  </strong>
                  <span className="text-[10px] text-stone-500">Minimal 80% untuk klaim</span>
                </div>

                <div className="p-3 bg-white rounded-lg border border-[#EBE2D3]">
                  <span className="block text-[10px] text-stone-400 font-mono">2. SKOR KUIS ANDA:</span>
                  <strong className="block text-sm text-[#4D1A30] font-display mt-0.5">
                    {quizSubmitted ? `${quizScore}/100` : "Belum Submit"}
                  </strong>
                  <span className="text-[10px] text-stone-500">Minimal Skor 80 untuk klaim</span>
                </div>

                <div className="p-3 bg-white rounded-lg border border-[#EBE2D3] flex flex-col justify-center items-center">
                  <span className="block text-[10px] text-stone-400 font-mono">STATUS KELAYAKAN:</span>
                  {lmsOverallProgressPercentage >= 80 && quizSubmitted && quizScore >= 80 ? (
                    <span className="bg-emerald-100 text-emerald-800 text-[11px] font-bold px-2 py-0.5 rounded mt-0.5 flex items-center gap-1">
                      LAYAK KLAIM
                    </span>
                  ) : (
                    <span className="bg-amber-100 text-amber-800 text-[11px] font-bold px-2 py-0.5 rounded mt-0.5">
                      BELUM MEMENUHI SYARAT
                    </span>
                  )}
                </div>

              </div>

              {/* Questions database */}
              <div className="space-y-6">
                {quizQuestions.map((q, idx) => {
                  const selectedOpt = quizAnswers[q.id];
                  const isCorrect = selectedOpt === q.correct;

                  return (
                    <div 
                      key={q.id}
                      className="bg-white rounded-xl p-5 border border-[#EBE2D3] shadow-sm flex flex-col gap-3"
                    >
                      <h4 className="font-display font-bold text-sm text-[#4D1A30] flex items-start gap-2">
                        <span className="bg-[#5C1E3C] text-white font-mono text-xs w-5 h-5 rounded-full flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <span>{q.q}</span>
                      </h4>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mt-1">
                        {q.options.map((opt, oIdx) => {
                          const isOptSelected = selectedOpt === oIdx;
                          let optStyle = "bg-[#FAF7F2] border-[#EBE2D3] text-[#4D1A30]";
                          
                          if (isOptSelected) {
                            optStyle = "bg-[#5C1E3C] border-[#5C1E3C] text-[#FAF7F2]";
                          }

                          if (quizSubmitted) {
                            if (oIdx === q.correct) {
                              optStyle = "bg-emerald-100 border-emerald-500 text-emerald-900 font-bold";
                            } else if (isOptSelected && !isCorrect) {
                              optStyle = "bg-rose-100 border-rose-500 text-rose-950 line-through";
                            }
                          }

                          return (
                            <button
                              key={oIdx}
                              disabled={quizSubmitted}
                              onClick={() => handleSelectQuizAnswer(q.id, oIdx)}
                              className={`p-3 text-left rounded-xl border-2 text-xs transition-all flex items-center gap-2 ${optStyle}`}
                            >
                              <span className="font-mono font-bold opacity-60">
                                {String.fromCharCode(65 + oIdx)}.
                              </span>
                              <span>{opt}</span>
                            </button>
                          );
                        })}
                      </div>

                      {/* Display Hint / explanation post-submission */}
                      {quizSubmitted && (
                        <div className="bg-[#FAF7F2] p-3 rounded-lg border border-[#EBE2D3] text-[11px] text-stone-500">
                          <strong>Pembahasan Kunci:</strong> {q.hint}
                        </div>
                      )}

                    </div>
                  );
                })}
              </div>

              {/* Submit / Reset Actions */}
              <div className="flex gap-3">
                {!quizSubmitted ? (
                  <button
                    onClick={handleQuizSubmit}
                    disabled={Object.keys(quizAnswers).length < quizQuestions.length}
                    className="flex-1 bg-[#5C1E3C] hover:bg-[#4D1A30] disabled:bg-stone-200 disabled:text-stone-400 font-bold text-white py-3 px-6 rounded-xl transition-all font-display text-sm tracking-wide shadow-md"
                  >
                    Kirim Jawaban Kuis &amp; Hitung Nilai
                  </button>
                ) : (
                  <button
                    onClick={handleResetQuiz}
                    className="flex-1 bg-[#FAF7F2] hover:bg-stone-100 border-2 border-[#EBE2D3] text-[#4D1A30] font-bold py-3 px-6 rounded-xl transition-all font-display text-sm tracking-wide flex items-center justify-center gap-1"
                  >
                    <Undo className="w-4 h-4" /> Ulangi Kuis
                  </button>
                )}
              </div>

              {/* ======================================================== */}
              {/* THE ELEGANT PRINTABLE GOLD & PLUM CERTIFICATE MODULE */}
              {/* ======================================================== */}
              {quizSubmitted && quizScore >= 80 && lmsOverallProgressPercentage >= 80 && (
                <div className="mt-8 border-t-2 border-dashed border-[#EBE2D3] pt-8 flex flex-col items-center w-full">
                  
                  <div className="mb-6 text-center">
                    <span className="inline-block bg-emerald-100 text-emerald-800 text-xs font-bold px-3 py-1 rounded-full animate-bounce">
                      Selamat! Sertifikat Kompetensi Anda Terbuka
                    </span>
                    <p className="text-xs text-stone-500 mt-1">
                      Ketikkan nama lengkap Anda dan simpan/unduh sertifikat beresolusi tinggi di bawah ini:
                    </p>
                  </div>

                  {/* Aesthetic Name Input and Download Trigger Card */}
                  <div className="w-full max-w-2xl bg-[#FFFDF9] border border-[#EBE2D3] rounded-2xl p-5 md:p-6 mb-8 shadow-sm text-left">
                    <h4 className="text-[#4D1A30] font-display font-bold text-sm mb-1.5 flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-[#C49A45]" /> Masukkan Nama Lengkap untuk Sertifikat
                    </h4>
                    <p className="text-xs text-stone-600 mb-4 leading-relaxed">
                      Ketikkan nama lengkap Anda (beserta gelar jika ada). Nama akan langsung dicantumkan pada sertifikat digital dan file unduhan secara real-time.
                    </p>
                    <div className="flex flex-col sm:flex-row gap-3">
                      <input
                        type="text"
                        value={certificateName}
                        onChange={(e) => setCertificateName(e.target.value)}
                        placeholder="Contoh: Shandra Cahya, S.Kom."
                        className="flex-1 bg-white border border-[#EBE2D3] px-4 py-2.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#C49A45]/30 text-[#4D1A30] font-semibold"
                      />
                    </div>
                    
                    {/* Download controller based on 100% progress */}
                    <div className="mt-5 pt-4 border-t border-[#EBE2D3]/60 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                      <div className="text-left">
                        <span className="block text-[10px] text-stone-400 font-mono">PERSYARATAN UNDUH FILE:</span>
                        <span className={`inline-flex items-center gap-1 text-xs font-bold ${lmsOverallProgressPercentage >= 100 ? "text-emerald-600" : "text-amber-600"}`}>
                          {lmsOverallProgressPercentage >= 100 ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-600" /> Progres 100% Tercapai! Siap Diunduh
                            </>
                          ) : (
                            `Progres Materi ${lmsOverallProgressPercentage}% / 100% (Selesaikan semua ceklis modul untuk mengunduh)`
                          )}
                        </span>
                      </div>

                      {lmsOverallProgressPercentage >= 100 ? (
                        <button
                          onClick={downloadCertificateAsSVG}
                          className="bg-[#C49A45] hover:bg-[#B38936] text-[#2C0E1A] font-bold px-5 py-2.5 rounded-xl text-xs transition-all flex items-center gap-1.5 shadow-md active:scale-95 cursor-pointer font-display uppercase tracking-wider"
                        >
                          <Download className="w-4 h-4" /> Unduh Sertifikat Premium (SVG)
                        </button>
                      ) : (
                        <button
                          disabled
                          className="bg-stone-100 text-stone-400 border border-stone-200 font-bold px-5 py-2.5 rounded-xl text-xs transition-all flex items-center gap-1.5 cursor-not-allowed opacity-80"
                          title="Selesaikan seluruh checklist materi pada tab 'Modul Latihan' hingga 100% untuk membuka fitur unduh sertifikat."
                        >
                          <Download className="w-4 h-4 text-stone-400" /> Unduh (Terkunci 🔒)
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Certified Majestic vector certificate box styled beautifully */}
                  <div className="w-full max-w-2xl bg-[#FFFDF9] border-[16px] border-[#4D1A30] rounded-2xl p-6 md:p-10 shadow-xl relative overflow-hidden flex flex-col items-center text-center">
                    
                    {/* Gold corner ornaments (SVG vectors) */}
                    <div className="absolute top-2 left-2 w-10 h-10 border-t-4 border-l-4 border-[#C49A45]" />
                    <div className="absolute top-2 right-2 w-10 h-10 border-t-4 border-r-4 border-[#C49A45]" />
                    <div className="absolute bottom-2 left-2 w-10 h-10 border-b-4 border-l-4 border-[#C49A45]" />
                    <div className="absolute bottom-2 right-2 w-10 h-10 border-b-4 border-r-4 border-[#C49A45]" />

                    {/* Header */}
                    <span className="font-mono text-xs text-[#C49A45] tracking-widest font-bold block mb-2 uppercase">
                      CERTIFICATE OF COMPLETION
                    </span>
                    
                    <h3 className="text-2xl md:text-3xl font-bold text-[#4D1A30] font-display">
                      Sertifikat Kompetensi Analisis Excel
                    </h3>
                    
                    <div className="w-24 h-1 bg-[#C49A45] my-4" />
                    
                    <span className="text-xs text-stone-500 italic block mb-3 font-sans">
                      Diberikan dengan hormat dan apresiasi penuh kepada peserta didik berprestasi:
                    </span>

                    {/* Student Placeholder Name */}
                    <span className="text-xl md:text-2xl font-bold text-[#4D1A30] border-b-2 border-dashed border-[#EBE2D3] px-6 py-1 block mb-3 font-display italic tracking-wide">
                      {certificateName.trim() || "Nama Peserta Didik"}
                    </span>

                    <span className="text-xs text-stone-600 max-w-md leading-relaxed font-sans font-light">
                      Telah berhasil menuntaskan seluruh 7 modul kurikulum pembelajaran data analisis taktis menggunakan Microsoft Excel, meliputi pembersihan data ganda/liar, visualisasi pivot, formula bersyarat bertingkat, dan penyusunan rekomendasi bisnis yang siap dipresentasikan.
                    </span>

                    <div className="grid grid-cols-2 gap-8 w-full mt-8 pt-6 border-t border-[#EBE2D3]">
                      
                      {/* Left Signature */}
                      <div className="flex flex-col items-center">
                        <span className="font-mono text-[10px] text-[#C49A45] font-bold">EXCEL ADVISORY BOARD</span>
                        <span className="font-display font-semibold text-xs text-[#4D1A30] mt-1">LMS Excel Mentor AI</span>
                        <div className="w-16 h-0.5 bg-stone-300 mt-1" />
                        <span className="text-[9px] text-stone-400 mt-0.5">Sertifikasi Platform</span>
                      </div>

                      {/* Right Seal */}
                      <div className="flex flex-col items-center justify-center">
                        <div className="w-12 h-12 rounded-full bg-[#C49A45] border-2 border-[#4D1A30] flex items-center justify-center text-[#FAF7F2] font-display font-bold shadow-md relative">
                          <span className="text-[9px] font-black tracking-wider">SEAL</span>
                        </div>
                        <span className="text-[9px] text-stone-400 mt-1">Verified Digital Master</span>
                      </div>

                    </div>

                  </div>

                </div>
              )}

            </div>

          </section>
        )}

        {/* ======================= CURRICULUM TAB 4: ASK AI MENTOR (GEMINI) ======================= */}
        {activeMainSection === "mentor" && (
          <section className="col-span-1 lg:col-span-4 flex flex-col gap-6">
            
            <div className="bg-[#FFFDF9] rounded-2xl border-2 border-[#EBE2D3] p-5 md:p-6 shadow-sm flex flex-col gap-5">
              
              <div className="border-b border-[#EBE2D3] pb-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
                <div>
                  <h2 className="text-2xl font-bold font-display text-[#4D1A30] flex items-center gap-2">
                    <MessageSquare className="w-6 h-6 text-[#C49A45]" /> Konsultasi Mentor AI (Gemini Assistant)
                  </h2>
                  <p className="text-stone-600 text-xs mt-0.5">
                    Asisten cerdas kami dirancang khusus untuk memandu Anda mempelajari rumus Excel, cara merancang dashboard, dan memecahkan kebingungan seputar data kotor.
                  </p>
                </div>
                
                <span className="bg-emerald-100 text-emerald-800 text-[11px] font-bold px-2.5 py-1 rounded-full shrink-0">
                  ● MODEL: Gemini 3.5 Flash
                </span>
              </div>

              {/* Chat Message Window */}
              <div className="bg-[#FAF7F2] rounded-2xl border border-[#EBE2D3] p-4 flex flex-col gap-4 h-[400px] overflow-y-auto shadow-inner">
                {messages.map((m, idx) => (
                  <div 
                    key={idx}
                    className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
                  >
                    <div className={`max-w-[85%] rounded-2xl p-4 text-xs leading-relaxed ${m.role === "user" ? "bg-[#5C1E3C] text-[#FAF7F2] rounded-tr-none" : "bg-white text-[#2C0E1A] border border-[#EBE2D3] rounded-tl-none shadow-sm"}`}>
                      
                      {/* Avatar name */}
                      <span className="block font-bold font-display mb-1 text-[10px] tracking-wider uppercase opacity-80">
                        {m.role === "user" ? "ANDA (MAHASISWA)" : "MENTOR EXCEL AI"}
                      </span>

                      {/* Message Content rendered in markdown-like blocks safely */}
                      <div className="whitespace-pre-wrap font-sans">
                        {m.text}
                      </div>

                    </div>
                  </div>
                ))}

                {isAiLoading && (
                  <div className="flex justify-start">
                    <div className="bg-white text-stone-500 rounded-2xl rounded-tl-none p-4 text-xs border border-[#EBE2D3] flex items-center gap-2 shadow-sm">
                      <span className="w-2 h-2 bg-[#C49A45] rounded-full animate-bounce" />
                      <span className="w-2 h-2 bg-[#5C1E3C] rounded-full animate-bounce [animation-delay:0.2s]" />
                      <span className="w-2 h-2 bg-[#C49A45] rounded-full animate-bounce [animation-delay:0.4s]" />
                      <span>Mentor sedang memikirkan solusi rumus Excel Anda...</span>
                    </div>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>

              {/* Suggestions Chips */}
              <div className="flex flex-col gap-2">
                <span className="text-[11px] font-bold text-stone-500 uppercase font-mono">Pertanyaan Cepat Rekomendasi:</span>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    onClick={() => askPredefined("Bagaimana cara menulis rumus kombinasi TRIM dan PROPER untuk kolom nama pelanggan di Excel?")}
                    className="bg-white hover:bg-[#FAF7F2] text-[#4D1A30] border border-[#EBE2D3] rounded-xl px-3 py-1.5 text-xs font-semibold transition-all"
                  >
                    Rumus TRIM + PROPER
                  </button>
                  <button
                    onClick={() => askPredefined("Berikan panduan singkat membuat Slicer dan menyambungkannya ke 3 Pivot Table sekaligus.")}
                    className="bg-white hover:bg-[#FAF7F2] text-[#4D1A30] border border-[#EBE2D3] rounded-xl px-3 py-1.5 text-xs font-semibold transition-all"
                  >
                    Panduan Report Connections Slicers
                  </button>
                  <button
                    onClick={() => askPredefined("Apa kelebihan utama rumus XLOOKUP dibanding kombinasi INDEX MATCH?")}
                    className="bg-white hover:bg-[#FAF7F2] text-[#4D1A30] border border-[#EBE2D3] rounded-xl px-3 py-1.5 text-xs font-semibold transition-all"
                  >
                    Kelebihan XLOOKUP
                  </button>
                </div>
              </div>

              {/* Message Input Box Form */}
              <form onSubmit={handleSendMessage} className="flex gap-2">
                <input
                  type="text"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder="Ketik pertanyaan Anda tentang rumus Excel, shortcut, atau langkah DA di sini..."
                  className="flex-1 bg-white border-2 border-[#EBE2D3] rounded-xl px-4 py-3 text-xs focus:border-[#C49A45] outline-none font-sans"
                />
                <button
                  type="submit"
                  disabled={isAiLoading || !inputValue.trim()}
                  className="bg-[#5C1E3C] hover:bg-[#4D1A30] disabled:bg-stone-200 disabled:text-stone-400 font-bold text-[#FAF7F2] px-6 rounded-xl transition-all font-display text-xs"
                >
                  Kirim
                </button>
              </form>

            </div>

          </section>
        )}

      </div>

      {/* FOOTER */}
      <footer className="bg-[#4D1A30] text-[#FAF7F2] border-t border-[#5C1E3C] py-6 mt-12">
        <div className="max-w-7xl mx-auto px-4 flex flex-col md:flex-row items-center justify-between gap-4 text-center md:text-left">
          <div>
            <span className="font-display font-bold text-sm text-[#FAF1DC] block">
              Platform Pembelajaran LMS Excel Data Analysis
            </span>
            <span className="text-xs text-stone-400 font-sans font-light mt-0.5">
              Dirancang dengan penuh presisi menggunakan palet warna Cream Ivory Beige &amp; Plum mewah.
            </span>
          </div>
          <div className="text-xs font-mono text-stone-400">
            © 2026 Excel DA E-Book Course. Hak Cipta Dilindungi.
          </div>
        </div>
      </footer>

    </div>
  );
}
