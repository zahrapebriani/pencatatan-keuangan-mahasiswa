'use strict';

/* ---------- 1. Elemen halaman ---------- */
const form = document.getElementById('formTransaksi');
const inputTanggal = document.getElementById('tanggal');
const inputKeterangan = document.getElementById('keterangan');
const inputKategori = document.getElementById('kategori');
const inputNominal = document.getElementById('nominal');
const pesanError = document.getElementById('pesanError');

const elMasuk = document.getElementById('totalMasuk');
const elKeluar = document.getElementById('totalKeluar');
const elSaldo = document.getElementById('totalSaldo');
const kotakSaldo = elSaldo.parentElement;

const daftarEl = document.getElementById('daftarTransaksi');
const daftarKosong = document.getElementById('daftarKosong');
const jumlahEl = document.getElementById('jumlahTransaksi');

/* ---------- 2. Penyimpanan (localStorage) ---------- */
const KUNCI_SIMPAN = 'uangku-transaksi';

function muatData() {
  try {
    const teks = localStorage.getItem(KUNCI_SIMPAN);
    const data = teks ? JSON.parse(teks) : [];
    return Array.isArray(data) ? data : [];
  } catch (err) {
    // localStorage dimatikan atau isinya rusak: mulai dari kosong
    return [];
  }
}

function simpanData() {
  try {
    localStorage.setItem(KUNCI_SIMPAN, JSON.stringify(transaksi));
  } catch (err) {
    // penyimpanan penuh/dimatikan: aplikasi tetap jalan, hanya tidak tersimpan
  }
}

let transaksi = muatData();

/* ---------- 3. Fungsi bantu ---------- */

// 25000 -> "Rp25.000", -10000 -> "-Rp10.000"
function formatRupiah(angka) {
  const tanda = angka < 0 ? '-' : '';
  return tanda + 'Rp' + Math.abs(angka).toLocaleString('id-ID');
}

// '2026-11-28' -> '28 Nov 2026'
function formatTanggal(teks) {
  const [tahun, bulan, hari] = teks.split('-').map(Number);
  const tgl = new Date(tahun, bulan - 1, hari);
  return tgl.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

// tanggal hari ini dalam format yang dipakai <input type="date">
function tanggalHariIni() {
  const sekarang = new Date();
  const bulan = String(sekarang.getMonth() + 1).padStart(2, '0');
  const hari = String(sekarang.getDate()).padStart(2, '0');
  return `${sekarang.getFullYear()}-${bulan}-${hari}`;
}

function buatId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

/* ---------- 4. Validasi ---------- */
function tampilkanError(pesan, inputSalah) {
  pesanError.textContent = pesan;
  pesanError.hidden = false;
  inputSalah.classList.add('salah');
  inputSalah.focus();
}

function bersihkanError() {
  pesanError.hidden = true;
  [inputTanggal, inputKeterangan, inputNominal].forEach((el) => el.classList.remove('salah'));
}

/* ---------- 5. Menggambar tampilan ---------- */

// Hitung total dari array, lalu tampilkan di tiga kotak
function tampilkanRingkasan() {
  let totalMasuk = 0;
  let totalKeluar = 0;

  transaksi.forEach((t) => {
    if (t.jenis === 'masuk') {
      totalMasuk += t.nominal;
    } else {
      totalKeluar += t.nominal;
    }
  });

  const saldo = totalMasuk - totalKeluar;

  elMasuk.textContent = formatRupiah(totalMasuk);
  elKeluar.textContent = formatRupiah(totalKeluar);
  elSaldo.textContent = formatRupiah(saldo);
  kotakSaldo.classList.toggle('minus', saldo < 0);
}

// Gambar ulang seluruh daftar riwayat
function tampilkanDaftar() {
  daftarEl.innerHTML = '';

  // urutkan: tanggal terbaru di atas; kalau tanggal sama, yang dicatat belakangan di atas
  const urut = transaksi
    .map((t, indeks) => ({ t, indeks }))
    .sort((a, b) => b.t.tanggal.localeCompare(a.t.tanggal) || b.indeks - a.indeks)
    .map((x) => x.t);

  urut.forEach((t) => {
    const item = document.createElement('li');
    item.className = `item ${t.jenis}`;

    const penanda = document.createElement('span');
    penanda.className = 'penanda';

    const info = document.createElement('div');
    info.className = 'info';

    // textContent (bukan innerHTML) supaya teks dari pengguna tidak dibaca sebagai kode HTML
    const ket = document.createElement('div');
    ket.className = 'ket';
    ket.textContent = t.keterangan;

    const meta = document.createElement('div');
    meta.className = 'meta';
    meta.textContent = formatTanggal(t.tanggal);

    const kat = document.createElement('span');
    kat.className = 'kat';
    kat.textContent = t.kategori;
    meta.appendChild(kat);

    info.append(ket, meta);

    const jml = document.createElement('div');
    jml.className = 'jml';
    jml.textContent = (t.jenis === 'masuk' ? '+' : '-') + formatRupiah(t.nominal);

    const hapus = document.createElement('button');
    hapus.type = 'button';
    hapus.className = 'hapus';
    hapus.textContent = '\u00D7';
    hapus.setAttribute('aria-label', `Hapus transaksi ${t.keterangan}`);
    hapus.dataset.id = t.id;

    item.append(penanda, info, jml, hapus);
    daftarEl.appendChild(item);
  });

  daftarKosong.hidden = transaksi.length > 0;
  jumlahEl.textContent = `${transaksi.length} transaksi`;
}

// Satu pintu untuk memperbarui semuanya
function perbaruiTampilan() {
  tampilkanRingkasan();
  tampilkanDaftar();
}

/* ---------- 6. Tambah transaksi ---------- */
form.addEventListener('submit', function (e) {
  e.preventDefault();
  bersihkanError();

  const jenis = form.elements['jenis'].value;
  const tanggal = inputTanggal.value;
  const keterangan = inputKeterangan.value.trim();
  const kategori = inputKategori.value;
  const nominalTeks = inputNominal.value.trim();

  if (tanggal === '') {
    tampilkanError('Tanggal tidak boleh kosong.', inputTanggal);
    return;
  }
  if (keterangan === '') {
    tampilkanError('Keterangan tidak boleh kosong.', inputKeterangan);
    return;
  }
  if (nominalTeks === '') {
    tampilkanError('Nominal tidak boleh kosong.', inputNominal);
    return;
  }

  const nominal = Number(nominalTeks);
  if (isNaN(nominal) || nominal <= 0) {
    tampilkanError('Nominal harus berupa angka lebih dari 0.', inputNominal);
    return;
  }

  transaksi.push({
    id: buatId(),
    jenis: jenis,
    tanggal: tanggal,
    keterangan: keterangan,
    kategori: kategori,
    nominal: Math.round(nominal)
  });

  simpanData();
  perbaruiTampilan();

  // kosongkan isian, tapi tanggal dan jenis dibiarkan supaya input beruntun lebih cepat
  inputKeterangan.value = '';
  inputNominal.value = '';
  inputKeterangan.focus();
});

/* ---------- 7. Hapus transaksi ---------- */
// Satu pendengar di daftar untuk semua tombol hapus (event delegation)
daftarEl.addEventListener('click', function (e) {
  const tombol = e.target.closest('.hapus');
  if (!tombol) return;

  if (!confirm('Hapus transaksi ini?')) return;

  transaksi = transaksi.filter((t) => t.id !== tombol.dataset.id);
  simpanData();
  perbaruiTampilan();
});

// pesan error hilang begitu pengguna mulai mengetik lagi
[inputTanggal, inputKeterangan, inputNominal].forEach((el) => el.addEventListener('input', bersihkanError));

/* ---------- 8. Mulai ---------- */
inputTanggal.value = tanggalHariIni();
perbaruiTampilan();