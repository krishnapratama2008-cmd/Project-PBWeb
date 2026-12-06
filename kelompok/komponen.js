const templateKartuArtikel = document.createElement("template");
templateKartuArtikel.innerHTML = `
  <style>
    :host {
      display: block;
      color: var(--kartu-teks, #333333);
    }

    .kartu {
      height: 100%;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      border: 1px solid var(--kartu-garis, #dddddd);
      border-radius: var(--kartu-radius, 8px);
      padding: 20px;
      background: var(--kartu-latar, #fafafa);
      color: var(--kartu-teks, inherit);
      transition: transform 0.2s, box-shadow 0.2s;
    }

    .kartu:hover {
      transform: translateY(-3px);
      box-shadow: 0 4px 10px rgba(0, 0, 0, 0.12);
    }

    .meta-atas {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 8px;
      flex-wrap: wrap;
      margin-bottom: 6px;
    }

    ::slotted([slot="kategori"]) {
      display: inline-block;
      font-size: 0.75rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--aksen, #b91c1c);
    }

    ::slotted([slot="tanggal"]) {
      font-size: 0.78rem;
      opacity: 0.75;
    }

    ::slotted([slot="judul"]) {
      margin: 0 0 8px;
      font-size: 1.2rem;
    }

    ::slotted([slot="isi"]) {
      margin: 0;
      font-size: 0.94rem;
      opacity: 0.92;
    }

    .aksi-artikel {
      margin-top: 14px;
      padding-top: 10px;
      border-top: 1px solid var(--kartu-garis, #e5e7eb);
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }

    .btn-like {
      cursor: pointer;
      background-color: #2e7d32;
      color: #ffffff;
      border: none;
      padding: 6px 12px;
      border-radius: 4px;
      font-size: 0.88rem;
      font-weight: 600;
      transition: background-color 0.15s ease, transform 0.1s ease;
    }

    .btn-like:hover:not(:disabled) {
      background-color: #1b5e20;
    }

    .btn-like.aktif {
      background-color: #15803d;
      box-shadow: inset 0 0 0 2px #bbf7d0;
    }

    .btn-like.aktif:hover:not(:disabled) {
      background-color: #b91c1c;
      box-shadow: inset 0 0 0 2px #fecaca;
    }

    .btn-like:disabled {
      opacity: 0.65;
      cursor: not-allowed;
    }

    .btn-hapus {
      cursor: pointer;
      background-color: #d9534f;
      color: #ffffff;
      border: none;
      padding: 6px 12px;
      border-radius: 4px;
      font-size: 0.88rem;
      font-weight: 600;
    }

    .btn-hapus:hover {
      background-color: #c9302c;
    }
  </style>
  <article class="kartu">
    <div>
      <div class="meta-atas">
        <slot name="kategori"></slot>
        <slot name="tanggal"></slot>
      </div>
      <slot name="judul">Tanpa Judul</slot>
      <slot name="isi">Tanpa isi</slot>
    </div>
    <div class="aksi-artikel">
      <button type="button" class="btn-like" part="btn-like">Like (0)</button>
      <button type="button" class="btn-hapus" part="btn-hapus">Hapus</button>
    </div>
  </article>
`;

class KartuArtikel extends HTMLElement {
  #like = 0;
  #sudahLike = false;

  static get observedAttributes() {
    return ["likes", "sudah-like"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this.shadowRoot.appendChild(templateKartuArtikel.content.cloneNode(true));

    this._btnLike = this.shadowRoot.querySelector(".btn-like");
    this._btnHapus = this.shadowRoot.querySelector(".btn-hapus");

    this._btnLike.addEventListener("click", () => {
      this.dispatchEvent(
        new CustomEvent("suka", {
          detail: {
            jumlahSaatIni: this.#like,
            sudahLikeSaatIni: this.#sudahLike,
          },
          bubbles: true,
          composed: true,
        })
      );
    });

    this._btnHapus.addEventListener("click", () => {
      this.dispatchEvent(
        new CustomEvent("artikel-dihapus", {
          bubbles: true,
          composed: true,
        })
      );
    });
  }

  setBisaHapus(bisa) {
    if (this._btnHapus) {
      this._btnHapus.style.display = bisa ? "" : "none";
    }
  }

  connectedCallback() {
    this.#sinkronkanDariAtribut();
    this.#perbaruiTampilanLike();
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue === newValue) return;
    if (name === "likes" || name === "sudah-like") {
      this.#sinkronkanDariAtribut();
      this.#perbaruiTampilanLike();
    }
  }

  #sinkronkanDariAtribut() {
    if (this.hasAttribute("likes")) {
      const parsed = parseInt(this.getAttribute("likes"), 10);
      this.#like = Number.isNaN(parsed) ? 0 : Math.max(0, parsed);
    } else {
      this.#like = 0;
    }

    this.#sudahLike = this.getAttribute("sudah-like") === "true";
  }

  #perbaruiTampilanLike() {
    if (!this._btnLike) return;
    if (this.#sudahLike) {
      this._btnLike.textContent = `Disukai (${this.#like}) • Batal`;
      this._btnLike.classList.add("aktif");
      this._btnLike.title = "Klik lagi untuk membatalkan like";
    } else {
      this._btnLike.textContent = `Like (${this.#like})`;
      this._btnLike.classList.remove("aktif");
      this._btnLike.title = "Sukai berita ini (1 like per akun)";
    }
  }
}

customElements.define("kartu-artikel", KartuArtikel);


const templateKartuKomentar = document.createElement("template");
templateKartuKomentar.innerHTML = `
  <style>
    :host {
      display: block;
      color: var(--kartu-teks, #333333);
    }

    .item-komentar {
      background-color: var(--kartu-latar, #fafafa);
      border: 1px solid var(--kartu-garis, #dddddd);
      border-radius: var(--kartu-radius, 6px);
      padding: 12px 14px;
      margin-bottom: 10px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
    }

    .teks-komentar {
      flex: 1;
      word-break: break-word;
      font-size: 0.92rem;
    }

    ::slotted([slot="nama"]) {
      font-weight: 700;
    }

    .aksi-komentar {
      display: flex;
      gap: 6px;
      flex-shrink: 0;
    }

    .btn-edit-komentar {
      background-color: #f0ad4e;
      color: #ffffff;
      border: none;
      padding: 5px 9px;
      border-radius: 4px;
      cursor: pointer;
      font-size: 0.8rem;
      font-weight: 600;
    }

    .btn-edit-komentar:hover {
      background-color: #ec971f;
    }

    .btn-hapus-komentar {
      background-color: #d9534f;
      color: #ffffff;
      border: none;
      padding: 5px 9px;
      border-radius: 4px;
      cursor: pointer;
      font-size: 0.8rem;
      font-weight: 600;
    }

    .btn-hapus-komentar:hover:not(:disabled) {
      background-color: #c9302c;
    }

    .btn-hapus-komentar:disabled {
      opacity: 0.45;
      cursor: not-allowed;
    }
  </style>
  <div class="item-komentar">
    <span class="teks-komentar">
      <slot name="nama">Anonim</slot>: <slot name="pesan"></slot>
    </span>
    <div class="aksi-komentar">
      <button type="button" class="btn-edit-komentar">Edit</button>
      <button type="button" class="btn-hapus-komentar" title="Hanya admin yang dapat menghapus komentar">Hapus</button>
    </div>
  </div>
`;

class KartuKomentar extends HTMLElement {
  #bisaHapus = false;
  #bisaEdit = false;

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this.shadowRoot.appendChild(templateKartuKomentar.content.cloneNode(true));

    this._btnEdit = this.shadowRoot.querySelector(".btn-edit-komentar");
    this._btnHapus = this.shadowRoot.querySelector(".btn-hapus-komentar");

    this._btnEdit.addEventListener("click", () => {
      if (!this.#bisaEdit) {
        this.dispatchEvent(
          new CustomEvent("akses-ditolak", {
            detail: { pesan: "Anda hanya dapat mengedit komentar milik Anda sendiri." },
            bubbles: true,
            composed: true,
          })
        );
        return;
      }

      this.dispatchEvent(
        new CustomEvent("edit-komentar", {
          bubbles: true,
          composed: true,
        })
      );
    });

    this._btnHapus.addEventListener("click", () => {
      if (!this.#bisaHapus) {
        this.dispatchEvent(
          new CustomEvent("akses-ditolak", {
            detail: { pesan: "Hanya admin yang dapat menghapus komentar." },
            bubbles: true,
            composed: true,
          })
        );
        return;
      }

      this.dispatchEvent(
        new CustomEvent("hapus-komentar", {
          detail: { button: this._btnHapus },
          bubbles: true,
          composed: true,
        })
      );
    });
  }

  connectedCallback() {
    this.setBisaHapus(this.#bisaHapus);
    this.setBisaEdit(this.#bisaEdit);
  }

  setBisaHapus(bisa) {
    this.#bisaHapus = Boolean(bisa);
    if (!this._btnHapus) return;
    this._btnHapus.disabled = !this.#bisaHapus;
    this._btnHapus.style.display = this.#bisaHapus ? "" : "none";
  }

  setBisaEdit(bisa) {
    this.#bisaEdit = Boolean(bisa);
    if (!this._btnEdit) return;
    this._btnEdit.disabled = !this.#bisaEdit;
    this._btnEdit.style.display = this.#bisaEdit ? "" : "none";
  }
}

customElements.define("kartu-komentar", KartuKomentar);


class TombolTema extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `<button type="button" class="btn-tema-custom"></button>`;
    this.button = this.querySelector("button");

    const temaTersimpan = localStorage.getItem("tema") || "terang";
    this.terapkanTema(temaTersimpan);

    this.button.addEventListener("click", () => {
      const isDark = document.body.classList.contains("dark-mode");
      const temaBaru = isDark ? "terang" : "dark";
      this.terapkanTema(temaBaru);
    });

    this._keydownHandler = (e) => {
      if (
        e.key.toLowerCase() === "d" &&
        document.activeElement.tagName !== "INPUT" &&
        document.activeElement.tagName !== "TEXTAREA"
      ) {
        this.button.click();
      }
    };
    document.addEventListener("keydown", this._keydownHandler);
  }

  disconnectedCallback() {
    document.removeEventListener("keydown", this._keydownHandler);
  }

  terapkanTema(tema) {
    if (tema === "dark") {
      document.body.classList.add("dark-mode");
      this.button.textContent = "Mode Terang";
    } else {
      document.body.classList.remove("dark-mode");
      this.button.textContent = "Mode Gelap";
    }
    localStorage.setItem("tema", tema);
  }
}

customElements.define("tombol-tema", TombolTema);
