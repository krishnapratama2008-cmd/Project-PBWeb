"use strict";

class SalamPengguna extends HTMLElement {
    connectedCallback() {
        const nama = this.getAttribute("nama") || "Pembaca";
        this.textContent = `Halo, ${nama}! Selamat datang di Potato News.`;
    }
}
customElements.define("salam-pengguna", SalamPengguna);

function formatTanggalIndo(nilaiTanggal = new Date()) {
    const objTanggal = nilaiTanggal instanceof Date ? nilaiTanggal : new Date(nilaiTanggal);
    if (Number.isNaN(objTanggal.getTime())) return "";

    return new Intl.DateTimeFormat("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
    }).format(objTanggal);
}

function normalisasiUrlAman(rawUrl) {
    const teks = (rawUrl || "").trim();
    if (!teks) return "";
    try {
        const parsed = new URL(teks);
        if (parsed.protocol === "http:" || parsed.protocol === "https:") {
            return parsed.href;
        }
        return "";
    } catch {
        return "";
    }
}

const KEY_BERITA = "potato_news_artikel";
const KEY_KOMENTAR = "potato_news_komentar";
const KEY_LIKE_AKUN = "potato_news_like_akun";

const BERITA_AWAL = [
    {
        id: 1,
        judul: "Inovasi Pertanian Presisi Dorong Hasil Panen Kentang Lokal",
        kategori: "Nasional",
        link: "https://example.com/pertanian-presisi",
        deskripsi: "Kelompok tani di dataran tinggi mulai memanfaatkan sensor kelembapan tanah dan prakiraan cuaca mikro untuk menekan gagal panen.",
        tanggal: "Senin, 30 November 2026",
        likes: 3
    },
    {
        id: 2,
        judul: "Transparansi Algoritma Berita Jadi Standar Baru Media Digital",
        kategori: "Teknologi",
        link: "https://example.com/transparansi-media",
        deskripsi: "Sejumlah ruang redaksi merilis catatan metodologi kurasi agar pembaca memahami urutan prioritas informasi harian.",
        tanggal: "Senin, 30 November 2026",
        likes: 4
    },
    {
        id: 3,
        judul: "UMKM Pangan Olahan Perluas Ekspor Lewat Kemasan Ramah Lingkungan",
        kategori: "Ekonomi",
        link: "https://example.com/umkm-ekspor",
        deskripsi: "Permintaan camilan berbasis umbi dan bahan lokal meningkat di pasar regional seiring tren produk berkelanjutan.",
        tanggal: "Senin, 30 November 2026",
        likes: 1
    },
    {
        id: 4,
        judul: "Kebiasaan Membaca Ringkas di Pagi Hari Bantu Kurangi Kelelahan Layar",
        kategori: "Gaya Hidup",
        link: "https://example.com/membaca-pagi",
        deskripsi: "Pakar literasi digital menyarankan alokasi waktu khusus tanpa notifikasi untuk menyerap informasi secara lebih tenang.",
        tanggal: "Senin, 30 November 2026",
        likes: 2
    }
];

const KOMENTAR_AWAL = [
    {
        id: 101,
        nama: "Raka Pratama",
        pesan: "Penyajian beritanya ringkas dan tidak berlebihan."
    },
    {
        id: 102,
        nama: "Nadia Kusuma",
        pesan: "Bagus sekali ada pemisahan kanal agar mudah memilih topik."
    }
];

function muatData(kunci, fallback) {
    try {
        const raw = localStorage.getItem(kunci);
        if (!raw) return structuredClone(fallback);
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : structuredClone(fallback);
    } catch {
        return structuredClone(fallback);
    }
}

function muatMapLikeAkun() {
    try {
        const raw = localStorage.getItem(KEY_LIKE_AKUN);
        if (!raw) return {};
        const parsed = JSON.parse(raw);
        return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
    } catch {
        return {};
    }
}

const state = {
    artikel: muatData(KEY_BERITA, BERITA_AWAL),
    komentar: muatData(KEY_KOMENTAR, KOMENTAR_AWAL),
    likeAkun: muatMapLikeAkun(),
    kategoriAktif: "Semua"
};

function simpanState() {
    localStorage.setItem(KEY_BERITA, JSON.stringify(state.artikel));
    localStorage.setItem(KEY_KOMENTAR, JSON.stringify(state.komentar));
    localStorage.setItem(KEY_LIKE_AKUN, JSON.stringify(state.likeAkun));
}

// Seleksi elemen DOM
const tanggalEdisiEl = document.querySelector("#tanggal-edisi");
const containerArtikel = document.querySelector(".daftar-artikel");
const btnTambah = document.querySelector("#btn-tambah");
const areaTambahArtikel = document.querySelector("#area-tambah-artikel");
const formTambahArtikel = document.querySelector("#form-tambah-artikel");
const inputJudulArtikel = document.querySelector("#input-judul-artikel");
const inputKategoriArtikel = document.querySelector("#input-kategori-artikel");
const inputLinkArtikel = document.querySelector("#input-link-artikel");
const inputDeskripsiArtikel = document.querySelector("#input-deskripsi-artikel");
const btnBatalArtikel = document.querySelector("#btn-batal-artikel");
const tombolKanal = document.querySelectorAll(".kanal-btn");

const formKomentar = document.querySelector("#form-komentar");
const inputNama = document.querySelector("#input-nama");
const inputPesan = document.querySelector("#input-pesan");
const daftarKomentar = document.querySelector("#daftar-komentar");
const errorPesan = document.querySelector("#error-pesan");
const btnHapusSemua = document.querySelector("#btn-hapus-semua");

const fotoProfilEl = document.querySelector("#foto-profil");
const sapaanEl = document.querySelector("#sapaan");
const emailProfilEl = document.querySelector("#email-profil");
const countdownExpEl = document.querySelector("#countdown-exp");
const btnLogout = document.querySelector("#btn-logout");
const linkLogin = document.querySelector("#link-login");

const bagianPendaftaran = document.querySelector("#pendaftaran");
const formDaftar = document.querySelector("#form-daftar");
const notifikasiDaftarEl = document.querySelector("#notifikasi-daftar");
const toastNotifikasiEl = document.querySelector("#toast-notifikasi");

let idKomentarDiedit = null;
let intervalCountdown = null;
let timeoutToast = null;

function tampilkanToast(pesan, tipe = "info") {
    if (!toastNotifikasiEl) return;
    toastNotifikasiEl.textContent = pesan;
    toastNotifikasiEl.className = `toast-notifikasi show toast-${tipe}`;

    if (timeoutToast) clearTimeout(timeoutToast);
    timeoutToast = setTimeout(() => {
        toastNotifikasiEl.classList.remove("show");
    }, 4200);
}

function perbaruiTanggalEdisi() {
    if (tanggalEdisiEl) {
        tanggalEdisiEl.textContent = `EDISI HARIAN • ${formatTanggalIndo().toUpperCase()}`;
    }
}

function tampilkanPeringatan(teks) {
    if (!errorPesan) return;
    errorPesan.textContent = teks;
    errorPesan.style.display = teks ? "block" : "none";
}

function formatDurasi(detik) {
    const menit = Math.floor(detik / 60);
    const sisa = detik % 60;
    return `${String(menit).padStart(2, "0")}:${String(sisa).padStart(2, "0")}`;
}

function mulaiCountdownToken() {
    if (intervalCountdown) {
        clearInterval(intervalCountdown);
        intervalCountdown = null;
    }

    if (!countdownExpEl || typeof sisaDetikToken !== "function") return;

    const perbarui = () => {
        const sisa = sisaDetikToken();
        if (sisa === null) {
            countdownExpEl.style.display = "none";
            return;
        }
        countdownExpEl.style.display = "block";
        countdownExpEl.textContent = `Sesi: ${formatDurasi(sisa)}`;
        if (sisa <= 0 && typeof logout === "function") {
            clearInterval(intervalCountdown);
            logout(true);
        }
    };

    perbarui();
    intervalCountdown = setInterval(perbarui, 1000);
}

function sudahMenyukaiArtikel(artikelId) {
    if (typeof getIdentitasAkunAktif !== "function") return false;
    const akunKey = getIdentitasAkunAktif();
    if (!akunKey) return false;
    const daftarLiked = state.likeAkun[akunKey] || [];
    return daftarLiked.includes(artikelId);
}

function toggleLikeArtikel(artikelId) {
    if (typeof sudahLogin === "function" && !sudahLogin()) {
        tampilkanToast("Silakan login terlebih dahulu untuk menyukai berita.", "peringatan");
        return;
    }

    const akunKey = typeof getIdentitasAkunAktif === "function" ? getIdentitasAkunAktif() : null;
    const target = state.artikel.find((item) => item.id === artikelId);
    if (!akunKey || !target) return;

    const daftarLiked = new Set(state.likeAkun[akunKey] || []);
    const saatIni = Number(target.likes) || 0;

    if (daftarLiked.has(artikelId)) {
        // Sudah like -> batalkan & kurangi 1
        daftarLiked.delete(artikelId);
        target.likes = Math.max(0, saatIni - 1);
        tampilkanToast("Like dibatalkan.", "info");
    } else {
        // Belum like -> tambah 1 (maksimal 1 per akun)
        daftarLiked.add(artikelId);
        target.likes = saatIni + 1;
        tampilkanToast("Berita disukai (1 like per akun).", "sukses");
    }

    state.likeAkun[akunKey] = Array.from(daftarLiked);
    simpanState();
    renderArtikel();
}

function terapkanVisibilitasAksesUX() {
    const isLoggedIn = typeof sudahLogin === "function" ? sudahLogin() : false;
    const adminAktif = typeof isAdmin === "function" ? isAdmin() : false;
    const profil = typeof ambilProfilPengguna === "function" ? ambilProfilPengguna() : null;
    const salamEl = document.querySelector("salam-pengguna");

    // Sembunyikan halaman/bagian pendaftaran akun jika sudah login
    if (bagianPendaftaran) {
        bagianPendaftaran.style.display = isLoggedIn ? "none" : "block";
    }

    if (btnTambah) {
        btnTambah.style.display = adminAktif ? "inline-block" : "none";
    }
    if (areaTambahArtikel && !adminAktif) {
        areaTambahArtikel.style.display = "none";
    }

    if (btnLogout) {
        btnLogout.style.display = isLoggedIn ? "inline-block" : "none";
    }
    if (linkLogin) {
        linkLogin.style.display = isLoggedIn ? "none" : "inline-block";
    }

    if (btnHapusSemua) {
        btnHapusSemua.style.display = adminAktif ? "inline-block" : "none";
        btnHapusSemua.disabled = !adminAktif;
    }

    if (isLoggedIn) {
        const namaTampil = profil?.firstName
            ? `${profil.firstName} ${profil.lastName || ""}`.trim()
            : profil?.username || "Pengguna";

        if (sapaanEl) {
            sapaanEl.textContent = adminAktif ? `${namaTampil} (Admin)` : `${namaTampil} (Pembaca)`;
        }
        if (salamEl) {
            salamEl.setAttribute("nama", namaTampil);
            salamEl.textContent = `Halo, ${namaTampil}! Selamat datang di Potato News.`;
        }
        if (inputNama) {
            inputNama.value = namaTampil;
            inputNama.readOnly = true;
        }
        if (fotoProfilEl && profil?.image) {
            fotoProfilEl.src = profil.image;
            fotoProfilEl.style.display = "inline-block";
        }
        if (emailProfilEl && profil?.email) {
            emailProfilEl.textContent = profil.email;
            emailProfilEl.style.display = "block";
        }
        mulaiCountdownToken();
    } else {
        if (intervalCountdown) {
            clearInterval(intervalCountdown);
            intervalCountdown = null;
        }
        if (fotoProfilEl) fotoProfilEl.style.display = "none";
        if (emailProfilEl) emailProfilEl.style.display = "none";
        if (countdownExpEl) countdownExpEl.style.display = "none";
        if (sapaanEl) sapaanEl.textContent = "Pengunjung";
        if (salamEl) {
            salamEl.setAttribute("nama", "Pembaca");
            salamEl.textContent = "Halo, Pembaca! Selamat datang di Potato News.";
        }
        if (inputNama) {
            inputNama.value = "";
            inputNama.readOnly = false;
        }
    }

    renderArtikel();
    renderKomentar();
}

function renderArtikel() {
    if (!containerArtikel) return;
    containerArtikel.replaceChildren();

    const adminAktif = typeof isAdmin === "function" ? isAdmin() : false;
    const daftarTampil = state.artikel.filter((item) =>
        state.kategoriAktif === "Semua" ? true : item.kategori === state.kategoriAktif
    );

    if (daftarTampil.length === 0) {
        const kosong = document.createElement("p");
        kosong.textContent = `Belum ada berita pada kanal "${state.kategoriAktif}".`;
        containerArtikel.appendChild(kosong);
        return;
    }

    daftarTampil.forEach((data) => {
        const kartu = document.createElement("kartu-artikel");
        const jumlahLike = Number(data.likes) || 0;
        const disukaiAkun = sudahMenyukaiArtikel(data.id);

        kartu.setAttribute("likes", jumlahLike);
        kartu.setAttribute("sudah-like", disukaiAkun ? "true" : "false");

        if (typeof kartu.setBisaHapus === "function") {
            kartu.setBisaHapus(adminAktif);
        }

        const kategoriEl = document.createElement("span");
        kategoriEl.slot = "kategori";
        kategoriEl.textContent = data.kategori || "Umum";

        const tanggalEl = document.createElement("time");
        tanggalEl.slot = "tanggal";
        const objekWaktu = data.id > 100000 ? new Date(data.id) : new Date();
        tanggalEl.textContent = data.tanggal || formatTanggalIndo(objekWaktu);
        tanggalEl.dateTime = objekWaktu.toISOString().slice(0, 10);

        const judulEl = document.createElement("h3");
        judulEl.slot = "judul";
        const linkAman = normalisasiUrlAman(data.link);
        if (linkAman) {
            const linkEl = document.createElement("a");
            linkEl.href = linkAman;
            linkEl.target = "_blank";
            linkEl.rel = "noopener noreferrer";
            linkEl.textContent = data.judul || "Tanpa Judul";
            judulEl.appendChild(linkEl);
        } else {
            judulEl.textContent = data.judul || "Tanpa Judul";
        }

        const isiEl = document.createElement("p");
        isiEl.slot = "isi";
        isiEl.textContent = data.deskripsi || "";

        kartu.append(kategoriEl, tanggalEl, judulEl, isiEl);

        kartu.addEventListener("suka", () => {
            toggleLikeArtikel(data.id);
        });

        kartu.addEventListener("artikel-dihapus", () => {
            if (typeof isAdmin !== "function" || !isAdmin()) {
                tampilkanToast("Akses ditolak: hanya admin yang dapat menghapus berita.", "peringatan");
                return;
            }
            state.artikel = state.artikel.filter((item) => item.id !== data.id);
            simpanState();
            tampilkanToast("Berita berhasil dihapus.", "info");
            renderArtikel();
        });

        containerArtikel.appendChild(kartu);
    });
}

function renderKomentar() {
    if (!daftarKomentar) return;
    daftarKomentar.replaceChildren();

    const adminAktif = typeof isAdmin === "function" ? isAdmin() : false;
    const akunAktif = typeof getIdentitasAkunAktif === "function" ? getIdentitasAkunAktif() : null;

    if (state.komentar.length === 0) {
        const kosong = document.createElement("li");
        kosong.textContent = "Belum ada komentar. Jadilah yang pertama memberi tanggapan.";
        daftarKomentar.appendChild(kosong);
        return;
    }

    state.komentar.forEach((item) => {
        const li = document.createElement("li");
        const kartu = document.createElement("kartu-komentar");
        const bolehEdit = !adminAktif && akunAktif !== null && item.pemilik === akunAktif;

        if (typeof kartu.setBisaHapus === "function") {
            kartu.setBisaHapus(adminAktif);
        }
        if (typeof kartu.setBisaEdit === "function") {
            kartu.setBisaEdit(bolehEdit);
        }

        const namaEl = document.createElement("span");
        namaEl.slot = "nama";
        namaEl.textContent = item.nama;

        const pesanEl = document.createElement("span");
        pesanEl.slot = "pesan";
        pesanEl.textContent = item.pesan;

        kartu.append(namaEl, pesanEl);

        kartu.addEventListener("edit-komentar", () => {
            if (!bolehEdit) {
                tampilkanPeringatan(
                    adminAktif
                        ? "Akses ditolak: admin tidak dapat mengedit komentar."
                        : "Akses ditolak: Anda hanya dapat mengedit komentar milik Anda sendiri."
                );
                return;
            }
            idKomentarDiedit = item.id;
            if (inputNama) inputNama.value = item.nama;
            if (inputPesan) {
                inputPesan.value = item.pesan;
                inputPesan.focus();
            }
            tampilkanPeringatan("Sedang mengedit komentar. Simpan untuk memperbarui.");
        });

        kartu.addEventListener("hapus-komentar", () => {
            if (typeof isAdmin !== "function" || !isAdmin()) {
                tampilkanPeringatan("Akses ditolak: hanya admin yang dapat menghapus komentar.");
                return;
            }
            state.komentar = state.komentar.filter((k) => k.id !== item.id);
            if (idKomentarDiedit === item.id) {
                idKomentarDiedit = null;
                formKomentar?.reset();
                terapkanVisibilitasAksesUX();
            }
            simpanState();
            tampilkanPeringatan("");
            renderKomentar();
        });

        kartu.addEventListener("akses-ditolak", (e) => {
            tampilkanPeringatan(e.detail?.pesan || "Hanya admin yang dapat menghapus komentar.");
        });

        li.appendChild(kartu);
        daftarKomentar.appendChild(li);
    });
}

// Event tambah & filter berita
btnTambah?.addEventListener("click", () => {
    if (typeof isAdmin !== "function" || !isAdmin()) {
        tampilkanToast("Hanya admin redaksi yang dapat menerbitkan berita.", "peringatan");
        return;
    }
    if (!areaTambahArtikel) return;
    const sedangBuka = areaTambahArtikel.style.display === "block";
    areaTambahArtikel.style.display = sedangBuka ? "none" : "block";
    if (!sedangBuka) inputJudulArtikel?.focus();
});

btnBatalArtikel?.addEventListener("click", () => {
    formTambahArtikel?.reset();
    if (areaTambahArtikel) areaTambahArtikel.style.display = "none";
});

formTambahArtikel?.addEventListener("submit", (e) => {
    e.preventDefault();
    if (typeof isAdmin !== "function" || !isAdmin()) {
        tampilkanToast("Hanya admin redaksi yang dapat menerbitkan berita.", "peringatan");
        return;
    }

    const judul = inputJudulArtikel?.value.trim() || "";
    const kategori = inputKategoriArtikel?.value.trim() || "Nasional";
    const linkMentah = inputLinkArtikel?.value.trim() || "";
    const link = normalisasiUrlAman(linkMentah);
    const deskripsi = inputDeskripsiArtikel?.value.trim() || "";

    if (linkMentah && !link) {
        tampilkanToast("Tautan berita harus menggunakan URL http:// atau https:// yang valid.", "peringatan");
        return;
    }

    if (!judul || !deskripsi) return;

    const waktuTerbit = Date.now();
    state.artikel.unshift({
        id: waktuTerbit,
        judul,
        kategori,
        link,
        deskripsi,
        tanggal: formatTanggalIndo(waktuTerbit),
        likes: 0
    });

    simpanState();
    renderArtikel();
    formTambahArtikel.reset();
    if (areaTambahArtikel) areaTambahArtikel.style.display = "none";
});

tombolKanal.forEach((btn) => {
    btn.addEventListener("click", () => {
        tombolKanal.forEach((b) => b.classList.remove("aktif"));
        btn.classList.add("aktif");
        state.kategoriAktif = btn.dataset.kategori || "Semua";
        renderArtikel();
    });
});

// Event komentar
formKomentar?.addEventListener("submit", (e) => {
    e.preventDefault();
    const nama = inputNama?.value.trim() || "";
    const pesan = inputPesan?.value.trim() || "";
    const akunAktif = typeof getIdentitasAkunAktif === "function" ? getIdentitasAkunAktif() : null;
    const adminAktif = typeof isAdmin === "function" ? isAdmin() : false;

    if (!nama || pesan.length < 5) {
        tampilkanPeringatan("Nama wajib diisi dan komentar minimal 5 karakter.");
        return;
    }

    tampilkanPeringatan("");

    if (idKomentarDiedit !== null) {
        const target = state.komentar.find((k) => k.id === idKomentarDiedit);
        const bolehEdit = target && !adminAktif && akunAktif !== null && target.pemilik === akunAktif;
        if (bolehEdit) {
            target.nama = nama;
            target.pesan = pesan;
        } else {
            tampilkanPeringatan(
                adminAktif
                    ? "Akses ditolak: admin tidak dapat mengedit komentar."
                    : "Akses ditolak: Anda tidak memiliki izin mengedit komentar ini."
            );
            idKomentarDiedit = null;
            return;
        }
        idKomentarDiedit = null;
    } else {
        state.komentar.unshift({
            id: Date.now(),
            nama,
            pesan,
            pemilik: akunAktif
        });
    }

    simpanState();
    formKomentar.reset();

    // Kembalikan nama otomatis di input komentar jika masih login
    if (typeof sudahLogin === "function" && sudahLogin()) {
        const profil = typeof ambilProfilPengguna === "function" ? ambilProfilPengguna() : null;
        const namaTampil = profil?.firstName
            ? `${profil.firstName} ${profil.lastName || ""}`.trim()
            : profil?.username || nama;
        if (inputNama) {
            inputNama.value = namaTampil;
            inputNama.readOnly = true;
        }
    }

    renderKomentar();
});

btnHapusSemua?.addEventListener("click", () => {
    if (typeof isAdmin !== "function" || !isAdmin()) {
        tampilkanPeringatan("Akses ditolak: hanya admin yang dapat menghapus semua komentar.");
        return;
    }
    state.komentar = [];
    idKomentarDiedit = null;
    simpanState();
    tampilkanPeringatan("");
    renderKomentar();
});

// Pendaftaran akun pembaca + notifikasi + siap login sebagai pembaca
formDaftar?.addEventListener("submit", (e) => {
    e.preventDefault();

    const username = document.querySelector("#username")?.value.trim() || "";
    const email = document.querySelector("#email")?.value.trim() || "";
    const pass = document.querySelector("#password")?.value || "";
    const konf = document.querySelector("#konfirmasi")?.value || "";

    const errUser = document.querySelector("#error-username");
    const errEmail = document.querySelector("#error-email");
    const errPass = document.querySelector("#error-password");
    const errKonf = document.querySelector("#error-konfirmasi");

    if (errUser) errUser.textContent = "";
    if (errEmail) errEmail.textContent = "";
    if (errPass) errPass.textContent = "";
    if (errKonf) errKonf.textContent = "";

    if (!/^[a-zA-Z0-9._-]{4,30}$/.test(username)) {
        if (errUser) errUser.textContent = "Username harus 4-30 karakter (huruf, angka, ., _, -).";
        return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        if (errEmail) errEmail.textContent = "Format alamat email tidak valid.";
        return;
    }

    if (pass.length < 8) {
        if (errPass) errPass.textContent = "Password minimal 8 karakter.";
        return;
    }

    if (pass !== konf) {
        if (errKonf) errKonf.textContent = "Konfirmasi password tidak cocok.";
        return;
    }

    if (typeof daftarAkunPembaca !== "function") return;

    try {
        const akunTerdaftar = daftarAkunPembaca({
            username,
            email,
            password: pass,
        });

        const pesanNotif = `Notifikasi: Akun pembaca "${akunTerdaftar.username}" berhasil didaftarkan! Silakan masuk di halaman login menggunakan username "${akunTerdaftar.username}" dan password Anda.`;

        if (notifikasiDaftarEl) {
            notifikasiDaftarEl.replaceChildren();
            const judulNotif = document.createElement("strong");
            judulNotif.textContent = "Pendaftaran Berhasil!";

            const kodeUser = document.createElement("code");
            kodeUser.textContent = akunTerdaftar.username;

            const linkMasuk = document.createElement("a");
            linkMasuk.href = "login.html";
            linkMasuk.textContent = "Masuk sekarang →";

            notifikasiDaftarEl.append(
                judulNotif,
                document.createElement("br"),
                "Akun pembaca ",
                kodeUser,
                ` (${akunTerdaftar.email}) sudah aktif dan dapat digunakan untuk login. `,
                linkMasuk
            );
            notifikasiDaftarEl.className = "notif-daftar sukses";
            notifikasiDaftarEl.style.display = "block";
        }

        tampilkanToast(pesanNotif, "sukses");
        formDaftar.reset();
    } catch (err) {
        if (notifikasiDaftarEl) {
            notifikasiDaftarEl.textContent = err.message;
            notifikasiDaftarEl.className = "notif-daftar error";
            notifikasiDaftarEl.style.display = "block";
        }
        tampilkanToast(err.message, "peringatan");
    }
});

btnLogout?.addEventListener("click", () => {
    if (typeof logout === "function") logout();
});

// Inisialisasi saat halaman dimuat
perbaruiTanggalEdisi();
terapkanVisibilitasAksesUX();
