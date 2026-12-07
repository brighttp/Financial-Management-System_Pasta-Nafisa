# Target penjualan bulanan di dashboard

Fitur sederhana ini menggantikan rencana target KPI dengan asumsi pertumbuhan. Sumber target adalah PDF pengguna `average data transaction last 3 y.pdf`, halaman 1, berjudul “3-year average”. Angka disalin persis; satuan jt dikalikan 1.000.000. Dokumen asli tidak dimodifikasi. CSV usulan KPI sebelumnya tidak digunakan.

| Bulan | Target |
|---|---:|
| Januari | Rp88.000.000 |
| Februari | Rp85.100.000 |
| Maret | Rp101.200.000 |
| April | Rp101.500.000 |
| Mei | Rp118.300.000 |
| Juni | Rp104.700.000 |
| Juli | Rp67.200.000 |
| Agustus | Rp71.700.000 |
| September | Rp87.500.000 |
| Oktober | Rp98.900.000 |
| November | Rp95.200.000 |
| Desember | Rp103.900.000 |

Target disimpan dalam [konfigurasi bulanan](../src/data/monthlySalesTargets.js), khusus ID bisnis Pasta Nafisa. PDF tidak menetapkan tahun tertentu, sehingga target dipakai sebagai baseline bulan kalender yang sama setiap tahun sampai direvisi. Tidak ada tambahan persentase pertumbuhan, pembagian channel, atau migrasi database baru.

Kartu dashboard owner menampilkan realisasi sebagai angka utama, persentase pencapaian, progress bar, serta target dan sisa target pada bagian bawah. Bulan otomatis mengikuti bulan berjalan WIB, diperiksa setiap menit dan ketika jendela kembali mendapat fokus. Pemilih bulan dan tombol “Bulan ini” sudah dihapus. Target dan realisasi tetap untuk seluruh bisnis dalam satu bulan penuh, terpisah dari filter hari/minggu/outlet dashboard. Tombol ikon refresh dengan label aksesibel mengambil realisasi terbaru. Save/delete transaksi melalui dashboard juga memperbarui kartu. Teks penjelasan panjang dipindahkan dari kartu ke dokumentasi; label “Realisasi pemasukan” dan “Semua outlet” mempertahankan kejelasan cakupan.

Realisasi sementara didefinisikan sebagai seluruh `financial_transactions` bertipe `income`, sesuai pola pemasukan dashboard. Pertanyaan apakah terdapat pemasukan non-penjualan sudah diajukan kepada pengguna, tetapi belum dijawab saat implementasi. Kartu menggunakan label “Realisasi pemasukan”. Jika terdapat modal, pinjaman atau pemasukan lain, diperlukan pemetaan kategori penjualan sebelum angka ini dapat dianggap penjualan murni. Nilai `sales_summaries` historis tidak ditambahkan, sehingga tidak terjadi hitung ganda. Nilai nol menunjukkan belum ada nominal pemasukan tercatat untuk bulan berjalan, bukan bukti tidak ada penjualan.

Pengambilan data dipaginasi per 500 baris, diurutkan menurut ID, dan difilter business/type/rentang bulan pada setiap permintaan. Jumlah baris diperiksa agar tidak diam-diam menggunakan daftar dashboard yang dibatasi 300 transaksi. Perubahan jumlah data atau error membatalkan hasil, menampilkan pesan dan retry. Respons lama diabaikan setelah pergantian bulan/unmount. Halaman hanya tersedia untuk owner dan tetap mengikuti RLS transaksi yang sudah ada.

Validasi: build produksi dan lint kode terkait lulus; 3 tes memeriksa nilai PDF, rentang bulan/tahun kabisat, serta pencapaian nol/parsial/tepat/lebih target. Vite masih memberi peringatan bundle >500 kB. Belum diuji langsung dengan sesi owner di browser atau database live; tidak ada data yang ditulis ke Supabase dalam pekerjaan ini.
