export interface SalesRecord {
  orderId: string;
  date: string;
  customerName: string;
  category: string;
  sales: number;
  quantity: number;
  status: string;
}

export interface DirtySalesRecord {
  orderId: string;
  date: string;
  customerName: string; // Will have spaces and bad capitalization
  category: string;
  sales: string; // Will be string like "$1,200" or raw text
  quantity: string | number; // Some blanks or text
  status: string; // Will have blanks, spelling errors, or lowercase
  isDuplicate?: boolean;
}

export interface ShortcutItem {
  keyWin: string;
  keyMac: string;
  action: string;
  category: "Navigasi" | "Pembersihan" | "Formula" | "Seleksi" | "Visualisasi";
  description: string;
  practicalExample: string;
}

export const RAW_DATASET: DirtySalesRecord[] = [
  { orderId: "OD-1001", date: "26/06/2026", customerName: "   bUdi sANtoso  ", category: "Elektronik", sales: "$1,200", quantity: 2, status: "paid" },
  { orderId: "OD-1002", date: "26/06/2026", customerName: "Siti Rahma  ", category: "Pakaian", sales: "$350", quantity: "3", status: "paid" },
  { orderId: "OD-1003", date: "27/06/2026", customerName: "  andi WIJAYA", category: "Rumah Tangga", sales: "$850", quantity: "", status: "pending" }, // Blank quantity
  { orderId: "OD-1004", date: "28/06/2026", customerName: "Dewi Lestari", category: "Buku", sales: "Rp 150000", quantity: 1, status: "paid" }, // Mixed currency
  { orderId: "OD-1005", date: "29/06/2026", customerName: "BUDI SANTOSO", category: "Elektronik", sales: "$600", quantity: 1, status: "refunded" },
  { orderId: "OD-1002", date: "26/06/2026", customerName: "Siti Rahma  ", category: "Pakaian", sales: "$350", quantity: "3", status: "paid", isDuplicate: true }, // Duplicate
  { orderId: "OD-1006", date: "30/06/2026", customerName: " roni hidayat", category: "Elektronik", sales: "$1,850", quantity: 5, status: "" }, // Blank status
  { orderId: "OD-1007", date: "01/07/2026", customerName: "Megawati", category: "Pakaian", sales: "450", quantity: 2, status: "paid" },
  { orderId: "OD-1008", date: "02/07/2026", customerName: "   AHMAD dani ", category: "Rumah Tangga", sales: "$1,100", quantity: "4", status: "refunded" },
  { orderId: "OD-1009", date: "03/07/2026", customerName: "Citra Kirana", category: "Buku", sales: "$80", quantity: 1, status: "pending" },
  { orderId: "OD-1010", date: "04/07/2026", customerName: "faisal Basri  ", category: "Elektronik", sales: "$2,200", quantity: 4, status: "paid" },
  { orderId: "OD-1011", date: "05/07/2026", customerName: "   Yusuf Mansur", category: "Buku", sales: "$120", quantity: "", status: "paid" }, // Blank quantity
  { orderId: "OD-1012", date: "06/07/2026", customerName: "Diana Putri", category: "Pakaian", sales: "$540", quantity: 3, status: "paid" }
];

export const CLEANED_DATASET: SalesRecord[] = [
  { orderId: "OD-1001", date: "26/06/2026", customerName: "Budi Santoso", category: "Elektronik", sales: 1200, quantity: 2, status: "Paid" },
  { orderId: "OD-1002", date: "26/06/2026", customerName: "Siti Rahma", category: "Pakaian", sales: 350, quantity: 3, status: "Paid" },
  { orderId: "OD-1003", date: "27/06/2026", customerName: "Andi Wijaya", category: "Rumah Tangga", sales: 850, quantity: 1, status: "Pending" }, // Imputed blank as 1
  { orderId: "OD-1004", date: "28/06/2026", customerName: "Dewi Lestari", category: "Buku", sales: 10, quantity: 1, status: "Paid" }, // Rp 150000 normalized (approx $10)
  { orderId: "OD-1005", date: "29/06/2026", customerName: "Budi Santoso", category: "Elektronik", sales: 600, quantity: 1, status: "Refunded" },
  { orderId: "OD-1006", date: "30/06/2026", customerName: "Roni Hidayat", category: "Elektronik", sales: 1850, quantity: 5, status: "N/A" }, // Imputed status
  { orderId: "OD-1007", date: "01/07/2026", customerName: "Megawati", category: "Pakaian", sales: 450, quantity: 2, status: "Paid" },
  { orderId: "OD-1008", date: "02/07/2026", customerName: "Ahmad Dani", category: "Rumah Tangga", sales: 1100, quantity: 4, status: "Refunded" },
  { orderId: "OD-1009", date: "03/07/2026", customerName: "Citra Kirana", category: "Buku", sales: 80, quantity: 1, status: "Pending" },
  { orderId: "OD-1010", date: "04/07/2026", customerName: "Faisal Basri", category: "Elektronik", sales: 2200, quantity: 4, status: "Paid" },
  { orderId: "OD-1011", date: "05/07/2026", customerName: "Yusuf Mansur", category: "Buku", sales: 120, quantity: 1, status: "Paid" }, // Imputed blank quantity
  { orderId: "OD-1012", date: "06/07/2026", customerName: "Diana Putri", category: "Pakaian", sales: 540, quantity: 3, status: "Paid" }
];

export const SHORTCUTS: ShortcutItem[] = [
  // Navigasi
  { keyWin: "Ctrl + Panah", keyMac: "Cmd + Panah", action: "Pindah ke Ujung Rentang Data", category: "Navigasi", description: "Melompat langsung ke baris atau kolom data terakhir yang terisi tanpa perlu scroll manual.", practicalExample: "Lompat langsung ke baris ke-1000 pada kolom Order ID." },
  { keyWin: "Ctrl + Shift + Panah", keyMac: "Cmd + Shift + Panah", action: "Blok Rentang Data Sampai Ujung", category: "Seleksi", description: "Memilih/menyeleksi seluruh sel dari posisi saat ini hingga batas data terakhir.", practicalExample: "Memilih seluruh kolom 'Sales' dari baris pertama hingga terakhir untuk analisis." },
  { keyWin: "Ctrl + Space", keyMac: "Ctrl + Space", action: "Pilih Seluruh Kolom", category: "Seleksi", description: "Menyeleksi seluruh kolom yang sedang aktif saat ini secara cepat.", practicalExample: "Memilih kolom Customer Name untuk diubah format teksnya secara bersamaan." },
  { keyWin: "Shift + Space", keyMac: "Shift + Space", action: "Pilih Seluruh Baris", category: "Seleksi", description: "Menyeleksi seluruh baris tempat sel aktif berada.", practicalExample: "Memilih baris transaksi OD-1005 untuk ditandai atau dihapus." },
  { keyWin: "Ctrl + A", keyMac: "Cmd + A", action: "Pilih Seluruh Tabel", category: "Seleksi", description: "Memilih seluruh rentang data aktif (tabel data) tempat kursor Anda berada.", practicalExample: "Memilih seluruh dataset Retail Sales sebelum membuat Pivot Table." },

  // Pembersihan
  { keyWin: "Alt + A + M", keyMac: "Alt + A + M (atau menu Data)", action: "Hapus Duplikat (Remove Duplicates)", category: "Pembersihan", description: "Membuka menu pembersihan duplikasi baris berdasarkan kolom terpilih.", practicalExample: "Menghapus baris transaksi duplikat untuk Order ID 'OD-1002' secara instan." },
  { keyWin: "Ctrl + G lalu Alt + S", keyMac: "Ctrl + G lalu Go To Special", action: "Pilih Sel yang Kosong (Blanks)", category: "Pembersihan", description: "Menyeleksi seluruh sel kosong (blank) dalam rentang data terpilih untuk diisi massal.", practicalExample: "Mendeteksi kuantitas kosong pada OD-1003 untuk diisi nilai standar '1'." },
  { keyWin: "Ctrl + H", keyMac: "Cmd + Shift + H", action: "Cari dan Ganti (Find & Replace)", category: "Pembersihan", description: "Mengganti teks atau format tertentu di dalam lembar kerja secara massal.", practicalExample: "Mengganti penulisan simbol mata uang Rp menjadi angka biasa atau '$' secara otomatis." },
  { keyWin: "Ctrl + Shift + L", keyMac: "Cmd + Shift + F", action: "Aktifkan Filter", category: "Pembersihan", description: "Memasang tombol drop-down filter di baris header untuk menyaring dan mengurutkan data.", practicalExample: "Menyaring transaksi yang hanya berstatus 'Paid' untuk dianalisis penjualannya." },

  // Formula
  { keyWin: "Alt + =", keyMac: "Cmd + Shift + T", action: "AutoSum (Jumlah Cepat)", category: "Formula", description: "Memasukkan rumus =SUM() secara otomatis untuk menjumlahkan baris atau kolom di atasnya.", practicalExample: "Menghitung total seluruh omset 'Sales' di baris paling bawah tabel." },
  { keyWin: "F4 (saat mengetik rumus)", keyMac: "Cmd + T (saat mengetik rumus)", action: "Kunci Sel (Absolute Reference $)", category: "Formula", description: "Mengubah referensi sel menjadi absolut ($A$1) agar rumusnya tidak bergeser saat disalin.", practicalExample: "Mengunci sel nilai kurs Dollar saat melakukan konversi nilai penjualan mata uang asing." },
  { keyWin: "Ctrl + E", keyMac: "Ctrl + E", action: "Flash Fill (Isi Otomatis Pola)", category: "Pembersihan", description: "Mendeteksi pola penulisan data dan mengisi kolom secara otomatis tanpa rumus.", practicalExample: "Memecah Order ID 'OD-1001' menjadi angka '1001' saja di kolom sebelah secara instan." },

  // Visualisasi
  { keyWin: "Alt + F1", keyMac: "Alt + F1", action: "Buat Chart Instan di Sheet", category: "Visualisasi", description: "Membuat grafik batang (Column Chart) bawaan secara instan dari data yang diblok.", practicalExample: "Membuat visualisasi perbandingan penjualan antar kategori dalam 1 detik." },
  { keyWin: "F11", keyMac: "F11", action: "Buat Chart di Sheet Baru", category: "Visualisasi", description: "Membuat visualisasi grafik penuh di lembar kerja (sheet) khusus yang baru.", practicalExample: "Membuat grafik tren penjualan bulanan secara rapi untuk bahan presentasi." },
  { keyWin: "Alt + N + V", keyMac: "menu Insert > PivotTable", action: "Buat Pivot Table", category: "Visualisasi", description: "Membuka dialog pembuatan Pivot Table untuk merangkum dan menganalisis dataset besar.", practicalExample: "Merangkum ribuan data penjualan harian menjadi laporan total penjualan per kategori produk." }
];
