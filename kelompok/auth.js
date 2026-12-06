const API = "https://dummyjson.com";
const KUNCI = "token-blog";
const KUNCI_USER = "profil-blog";
const KUNCI_AKUN_TERDAFTAR = "akun-pembaca-blog";
const USERNAME_TERCADANG = ["admin", "emilys", "redaksi"];
const REGEX_USERNAME = /^[a-zA-Z0-9._-]{4,30}$/;
const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function simpanToken(token, ingatSaya = false) {
    if (ingatSaya) {
        localStorage.setItem(KUNCI, token);
        sessionStorage.removeItem(KUNCI);
    } else {
        sessionStorage.setItem(KUNCI, token);
        localStorage.removeItem(KUNCI);
    }
}

function ambilToken() {
    return sessionStorage.getItem(KUNCI) || localStorage.getItem(KUNCI);
}

function simpanProfilPengguna(profil, ingatSaya = false) {
    if (!profil) return;
    const raw = JSON.stringify(profil);
    if (ingatSaya) {
        localStorage.setItem(KUNCI_USER, raw);
        sessionStorage.removeItem(KUNCI_USER);
    } else {
        sessionStorage.setItem(KUNCI_USER, raw);
        localStorage.removeItem(KUNCI_USER);
    }
}

function ambilProfilPengguna() {
    const raw = sessionStorage.getItem(KUNCI_USER) || localStorage.getItem(KUNCI_USER);
    if (!raw) return null;
    try {
        return JSON.parse(raw);
    } catch {
        return null;
    }
}

function hapusToken() {
    sessionStorage.removeItem(KUNCI);
    localStorage.removeItem(KUNCI);
    sessionStorage.removeItem(KUNCI_USER);
    localStorage.removeItem(KUNCI_USER);
}

function sudahLogin() {
    const token = ambilToken();
    if (!token) return false;
    const sisa = sisaDetikToken(token);
    if (sisa !== null && sisa <= 0) {
        hapusToken();
        return false;
    }
    return true;
}

function wajibLogin() {
    if (!sudahLogin()) {
        location.replace("login.html");
    }
}

function bacaPayloadToken(token = ambilToken()) {
    if (!token) return null;
    const bagian = token.split(".");
    if (bagian.length !== 3) return null;

    try {
        const base64 = bagian[1].replace(/-/g, "+").replace(/_/g, "/");
        const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
        const jsonStr = decodeURIComponent(
            atob(padded)
                .split("")
                .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
                .join("")
        );
        return JSON.parse(jsonStr);
    } catch {
        return null;
    }
}

function sisaDetikToken(token = ambilToken()) {
    const payload = bacaPayloadToken(token);
    if (!payload || typeof payload.exp !== "number") return null;
    const sekarangDetik = Math.floor(Date.now() / 1000);
    return Math.max(0, payload.exp - sekarangDetik);
}

function isAdmin() {
    if (!sudahLogin()) return false;
    const profil = ambilProfilPengguna();
    const payload = bacaPayloadToken();

    const role = (profil?.role || payload?.role || "").toLowerCase();
    if (role === "admin" || role === "moderator") return true;
    if (role === "pembaca") return false;

    const username = (profil?.username || payload?.username || "").toLowerCase();
    return USERNAME_TERCADANG.includes(username);
}

function encodeBase64Url(obj) {
    const json = JSON.stringify(obj);
    const bytes = new TextEncoder().encode(json);
    let biner = "";
    bytes.forEach((b) => {
        biner += String.fromCharCode(b);
    });
    return btoa(biner).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function buatTokenLokal(username, role = "pembaca", durasiDetik = 60 * 60) {
    const header = encodeBase64Url({ alg: "HS256", typ: "JWT" });
    const exp = Math.floor(Date.now() / 1000) + durasiDetik;
    const payload = encodeBase64Url({ username, role, exp });
    return `${header}.${payload}.lokal`;
}

function buatTokenLokalAdmin() {
    return buatTokenLokal("admin", "admin", 60 * 60);
}

function ambilDaftarAkunTerdaftar() {
    try {
        const raw = localStorage.getItem(KUNCI_AKUN_TERDAFTAR);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

function simpanDaftarAkunTerdaftar(daftar) {
    localStorage.setItem(KUNCI_AKUN_TERDAFTAR, JSON.stringify(daftar));
}

function daftarAkunPembaca({ username, email, password }) {
    const cleanUsername = (username || "").trim();
    const cleanEmail = (email || "").trim().toLowerCase();
    const cleanPassword = password || "";

    if (!REGEX_USERNAME.test(cleanUsername)) {
        throw new Error("Username harus 4-30 karakter (huruf, angka, ., _, -).");
    }

    if (USERNAME_TERCADANG.includes(cleanUsername.toLowerCase())) {
        throw new Error("Username tersebut tidak tersedia. Silakan pilih username lain.");
    }

    if (!REGEX_EMAIL.test(cleanEmail)) {
        throw new Error("Format alamat email tidak valid.");
    }

    const daftarAkun = ambilDaftarAkunTerdaftar();
    const sudahAda = daftarAkun.some(
        (akun) =>
            akun.username.toLowerCase() === cleanUsername.toLowerCase() ||
            akun.email.toLowerCase() === cleanEmail
    );

    if (sudahAda) {
        throw new Error("Username atau email sudah terdaftar. Silakan gunakan yang lain atau login.");
    }

    const akunBaru = {
        id: Date.now(),
        username: cleanUsername,
        email: cleanEmail,
        password: cleanPassword,
        firstName: cleanUsername,
        lastName: "(Pembaca)",
        image: "potato.jpg",
        role: "pembaca",
        terdaftarPada: new Date().toISOString(),
    };

    daftarAkun.push(akunBaru);
    simpanDaftarAkunTerdaftar(daftarAkun);

    return {
        id: akunBaru.id,
        username: akunBaru.username,
        email: akunBaru.email,
        role: akunBaru.role,
    };
}

function getIdentitasAkunAktif() {
    if (!sudahLogin()) return null;
    const profil = ambilProfilPengguna();
    const payload = bacaPayloadToken();
    const uname = (profil?.username || payload?.username || "").trim().toLowerCase();
    if (uname) return `user:${uname}`;
    if (profil?.id !== undefined && profil?.id !== null) return `id:${profil.id}`;
    return null;
}

async function login(username, password, ingatSaya = false) {
    const inputUser = (username || "").trim();
    const inputLower = inputUser.toLowerCase();

    // 1. Login lokal khusus admin / admin
    if (inputLower === "admin") {
        if (password !== "admin") {
            throw new Error("Username atau password tidak valid.");
        }
        const tokenAdmin = buatTokenLokalAdmin();
        const profilAdmin = {
            id: 0,
            username: "admin",
            email: "admin@potatonews.id",
            firstName: "Redaksi",
            lastName: "Admin",
            image: "potato.jpg",
            role: "admin",
        };
        simpanToken(tokenAdmin, ingatSaya);
        simpanProfilPengguna(profilAdmin, ingatSaya);
        return profilAdmin;
    }

    // 2. Cek akun pembaca lokal yang sudah mendaftar
    const akunLokal = ambilDaftarAkunTerdaftar().find(
        (akun) =>
            !USERNAME_TERCADANG.includes((akun.username || "").toLowerCase()) &&
            ((akun.username || "").toLowerCase() === inputLower ||
                (akun.email || "").toLowerCase() === inputLower)
    );

    if (akunLokal) {
        if (akunLokal.password !== password) {
            throw new Error("Username atau password tidak valid.");
        }
        const tokenPembaca = buatTokenLokal(akunLokal.username, "pembaca", 60 * 60);
        const profilPembaca = {
            id: akunLokal.id,
            username: akunLokal.username,
            email: akunLokal.email,
            firstName: akunLokal.username,
            lastName: "",
            image: akunLokal.image || "potato.jpg",
            role: "pembaca",
        };
        simpanToken(tokenPembaca, ingatSaya);
        simpanProfilPengguna(profilPembaca, ingatSaya);
        return profilPembaca;
    }

    // 3. Fallback ke DummyJSON Auth API (khusus akun non-lokal)
    let res;
    try {
        res = await fetch(`${API}/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username: inputUser, password }),
        });
    } catch {
        throw new Error("Gagal terhubung ke server autentikasi. Periksa koneksi internet Anda atau gunakan akun lokal.");
    }

    let data;
    try {
        data = await res.json();
    } catch {
        throw new Error("Respons server autentikasi tidak valid.");
    }

    if (!res.ok) throw new Error(data?.message || "Username atau password tidak valid.");

    const token = data.accessToken || data.token;
    if (!token) throw new Error("Token tidak ditemukan pada respons login");

    const usernameApi = (data.username || "").toLowerCase();
    const roleApi = data.role || (USERNAME_TERCADANG.includes(usernameApi) ? "admin" : "pembaca");

    simpanToken(token, ingatSaya);
    simpanProfilPengguna(
        {
            id: data.id,
            username: data.username,
            email: data.email,
            firstName: data.firstName,
            lastName: data.lastName,
            image: data.image,
            role: roleApi,
        },
        ingatSaya
    );

    return data;
}

async function fetchAman(url, opsi = {}) {
    const token = ambilToken();
    const res = await fetch(url, {
        ...opsi,
        headers: {
            ...opsi.headers,
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
    });

    if (res.status === 401 || res.status === 403) {
        hapusToken();
        location.replace("login.html?sesi=habis");
        throw new Error("Sesi berakhir");
    }

    return res;
}

function logout(sesiHabis = false) {
    hapusToken();
    location.href = sesiHabis ? "login.html?sesi=habis" : "login.html";
}
