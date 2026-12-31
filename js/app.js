import { store } from "./store.js";
import { formatMYR, formatDate, escapeHtml, downloadFile, todayISO, buildWhatsAppLink } from "./utils.js";
import {
  renderDashboard,
  renderCampaigns,
  renderMembers,
  renderTransactions,
  renderReports,
} from "./ui.js";

const VIEW_META = {
  dashboard: {
    title: "Papan Pemuka",
    subtitle: "Ringkasan wang masuk",
  },
  campaigns: {
    title: "Tabung & Kutipan",
    subtitle: "Urus tabung dan sasaran kutipan",
  },
  members: {
    title: "Ahli & Tunggakan",
    subtitle: "Semak siapa belum bayar dan hantar peringatan",
  },
  transactions: {
    title: "Rekod Transaksi",
    subtitle: "Senarai bayaran, cari dan buka resit",
  },
  reports: {
    title: "Laporan & Tetapan",
    subtitle: "Laporan, simpanan data dan tetapan",
  },
};

const appState = {
  currentView: "dashboard",
  memberFilters: { campaignId: "", status: "semua", query: "" },
  txFilters: { campaignId: "semua", method: "semua", query: "" },
};

const modalBackdrop = document.getElementById("modal-backdrop");
const modalTitle = document.getElementById("modal-title");
const modalBody = document.getElementById("modal-body");
const sidebar = document.getElementById("sidebar");
const sidebarBackdrop = document.getElementById("sidebar-backdrop");
const themeToggleBtn = document.getElementById("btn-theme-toggle");

const THEME_NAMES = { light: "Tema Cerah", dark: "Tema Gelap", contrast: "Tema Gelap Kontras Tinggi" };
const THEME_STORAGE_KEY = "ebendahari_theme";

const SUN_ICON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>`;
const CONTRAST_ICON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 3v18" /><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/></svg>`;
const MOON_ICON = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`;

function getCurrentTheme() {
  const t = document.documentElement.dataset.theme;
  return t === "dark" || t === "contrast" ? t : "light";
}

function applyTheme(theme) {
  const resolved = theme === "dark" || theme === "contrast" ? theme : "light";
  document.documentElement.dataset.theme = resolved;
  localStorage.setItem(THEME_STORAGE_KEY, resolved);
  const meta = document.getElementById("meta-theme-color");
  if (meta) meta.setAttribute("content", resolved === "contrast" ? "#000000" : resolved === "dark" ? "#0f172a" : "#059669");
  if (themeToggleBtn) {
    themeToggleBtn.innerHTML = resolved === "light" ? MOON_ICON : resolved === "dark" ? CONTRAST_ICON : SUN_ICON;
    themeToggleBtn.title =
      resolved === "light" ? "Tukar ke Tema Gelap" : resolved === "dark" ? "Tukar ke Gelap Kontras Tinggi" : "Tukar ke Tema Cerah";
  }
  const themeSelect = document.getElementById("set-theme");
  if (themeSelect) themeSelect.value = resolved;
}

function showToast(message) {
  const container = document.getElementById("toast-container");
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3200);
}

function syncHeaderBrand() {
  const settings = store.getSettings();
  document.getElementById("sidebar-org-name").textContent = settings.orgName;
  document.getElementById("sidebar-treasurer-name").textContent = settings.treasurerName;
}

function openModal(title, htmlContent) {
  modalTitle.textContent = title;
  modalBody.innerHTML = htmlContent;
  modalBackdrop.hidden = false;
}

function closeModal() {
  modalBackdrop.hidden = true;
  modalBody.innerHTML = "";
}

function navigateTo(view) {
  appState.currentView = view;
  const meta = VIEW_META[view] || VIEW_META.dashboard;
  document.getElementById("page-title").textContent = meta.title;
  document.getElementById("page-subtitle").textContent = meta.subtitle;

  document.querySelectorAll(".nav-item").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.view === view);
  });

  document.querySelectorAll(".view").forEach((sec) => {
    sec.classList.toggle("active", sec.id === `view-${view}`);
  });

  sidebar.classList.remove("open");
  sidebarBackdrop?.classList.remove("open");
  renderCurrentView();
}

function renderCurrentView() {
  syncHeaderBrand();
  const view = appState.currentView;
  const container = document.getElementById(`view-${view}`);
  if (!container) return;

  if (view === "dashboard") renderDashboard(container);
  else if (view === "campaigns") renderCampaigns(container);
  else if (view === "members") renderMembers(container, appState.memberFilters);
  else if (view === "transactions") renderTransactions(container, appState.txFilters);
  else if (view === "reports") renderReports(container);

  // Letak label pada setiap sel supaya jadual boleh jadi kad di telefon
  container.querySelectorAll("table").forEach((table) => {
    const heads = [...table.querySelectorAll("thead th")].map((th) => th.textContent.trim());
    table.querySelectorAll("tbody tr").forEach((tr) => {
      [...tr.children].forEach((td, i) => {
        if (heads[i] && !td.hasAttribute("colspan")) td.dataset.label = heads[i];
      });
    });
  });
}

function openTransactionModal(preset = {}) {
  const campaigns = store.getCampaigns().filter((c) => c.status === "aktif");
  const members = store.getMembers();

  if (campaigns.length === 0) {
    showToast("Sila cipta sekurang-kurangnya satu Tabung Kutipan aktif dahulu.");
    return;
  }

  const defaultCampaignId = preset.campaignId || campaigns[0].id;
  const defaultCampaign = store.getCampaignById(defaultCampaignId);
  const defaultAmount =
    preset.amount ?? (defaultCampaign?.feeType === "fixed" ? defaultCampaign.fixedAmount : "");

  openModal(
    "Rekod Kutipan Baru",
    `
      <form id="tx-form" class="form-grid">
        <div class="form-group">
          <label class="form-label" for="tx-campaign">Tabung / Kempen Kutipan</label>
          <select class="select" id="tx-campaign" required>
            ${campaigns
              .map(
                (c) =>
                  `<option value="${c.id}" ${c.id === defaultCampaignId ? "selected" : ""}>${escapeHtml(
                    c.title
                  )}</option>`
              )
              .join("")}
          </select>
        </div>

        <div class="form-group">
          <label class="form-label" for="tx-member">Pilih Ahli (Pilihan)</label>
          <select class="select" id="tx-member">
            <option value="">-- Pembayar Luar / Derma Awam --</option>
            ${members
              .map(
                (m) =>
                  `<option value="${m.id}" ${m.id === preset.memberId ? "selected" : ""}>${escapeHtml(
                    m.name
                  )} (${escapeHtml(m.category)})</option>`
              )
              .join("")}
          </select>
        </div>

        <div class="form-group" id="tx-payer-wrap" ${preset.memberId ? 'style="display:none;"' : ""}>
          <label class="form-label" for="tx-payer-name">Nama Pembayar</label>
          <input class="input" id="tx-payer-name" placeholder="Contoh: Ali bin Abu / Hamba Allah" />
        </div>

        <div class="form-row-2">
          <div class="form-group">
            <label class="form-label" for="tx-amount">Amaun (RM)</label>
            <input class="input" id="tx-amount" type="number" step="0.01" min="0.10" required value="${defaultAmount}" />
          </div>
          <div class="form-group">
            <label class="form-label" for="tx-method">Kaedah Bayaran</label>
            <select class="select" id="tx-method" required>
              <option value="DuitNow QR">DuitNow QR</option>
              <option value="Online Transfer">Online Transfer</option>
              <option value="Tunai">Tunai</option>
            </select>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label" for="tx-date">Tarikh Bayaran</label>
          <input class="input" id="tx-date" type="date" required value="${todayISO()}" />
        </div>

        <div class="form-group">
          <label class="form-label" for="tx-notes">Catatan (Pilihan)</label>
          <input class="input" id="tx-notes" placeholder="Contoh: Rujukan bank atau ansuran ke-1" />
        </div>

        <div class="form-actions">
          <button type="button" class="btn btn-secondary" id="modal-cancel-btn">Batal</button>
          <button type="submit" class="btn btn-primary">Simpan &amp; Jana Resit</button>
        </div>
      </form>
    `
  );

  const memberSel = document.getElementById("tx-member");
  const payerWrap = document.getElementById("tx-payer-wrap");
  const payerInput = document.getElementById("tx-payer-name");
  const campaignSel = document.getElementById("tx-campaign");
  const amountInput = document.getElementById("tx-amount");

  memberSel.addEventListener("change", () => {
    const hasMember = Boolean(memberSel.value);
    payerWrap.style.display = hasMember ? "none" : "flex";
    payerInput.required = !hasMember;
  });

  campaignSel.addEventListener("change", () => {
    const cmp = store.getCampaignById(campaignSel.value);
    if (cmp && cmp.feeType === "fixed" && cmp.fixedAmount > 0) {
      amountInput.value = cmp.fixedAmount;
    }
  });

  document.getElementById("modal-cancel-btn").addEventListener("click", closeModal);
  document.getElementById("tx-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const memberId = memberSel.value || null;
    const payerName = payerInput.value.trim();
    if (!memberId && !payerName) {
      showToast("Sila masukkan nama pembayar.");
      return;
    }

    const created = store.addTransaction({
      campaignId: campaignSel.value,
      memberId,
      payerName,
      amount: parseFloat(amountInput.value),
      method: document.getElementById("tx-method").value,
      date: document.getElementById("tx-date").value,
      notes: document.getElementById("tx-notes").value.trim(),
    });

    closeModal();
    renderCurrentView();
    showToast(`Kutipan direkodkan (${created.receiptNo}).`);
    openReceiptModal(created.id);
  });
}

function buildReceiptInfo(tx) {
  const cmp = store.getCampaignById(tx.campaignId);
  const member = tx.memberId ? store.getMemberById(tx.memberId) : null;
  let paidTotal = 0;
  let balance = null;
  if (member) {
    paidTotal = store.getMemberPaidForCampaign(member.id, tx.campaignId);
    if (cmp && cmp.feeType === "fixed" && cmp.fixedAmount > 0) {
      balance = Math.max(0, Number(cmp.fixedAmount) - paidTotal);
    }
  }
  return { cmp, member, paidTotal, balance };
}

function buildReceiptText(tx, info, settings) {
  const lines = [
    `*RESIT BAYARAN - ${settings.orgName}*`,
    `No. Resit: ${tx.receiptNo}`,
    `Tarikh: ${formatDate(tx.date)}`,
    `Nama: ${tx.payerName}`,
    `Tabung: ${info.cmp ? info.cmp.title : "-"}`,
    `Bayar guna: ${tx.method}`,
    `Jumlah: ${formatMYR(tx.amount)}`,
  ];
  if (info.member && info.balance !== null) {
    lines.push(info.balance > 0 ? `Baki belum bayar: ${formatMYR(info.balance)}` : "Status: LUNAS");
  }
  lines.push(`Bendahari: ${settings.treasurerName}`, "Terima kasih.");
  return lines.join("\n");
}

function openReceiptModal(txId) {
  const tx = store.getTransactionById(txId);
  if (!tx) return;
  const settings = store.getSettings();
  const info = buildReceiptInfo(tx);
  const { cmp, member } = info;
  const waUrl = member && member.phone ? buildWhatsAppLink(member.phone, buildReceiptText(tx, info, settings)) : null;

  const statusLine =
    member && info.balance !== null
      ? `
        <div class="receipt-line"><span>Jumlah Sudah Bayar</span><strong>${formatMYR(info.paidTotal)}</strong></div>
        <div class="receipt-line"><span>Baki Belum Bayar</span><strong>${
          info.balance > 0 ? formatMYR(info.balance) : '<span class="badge badge-success">LUNAS</span>'
        }</strong></div>`
      : "";

  openModal(
    "Resit Bayaran",
    `
      <div class="receipt-box" id="receipt-print-area">
        <div class="receipt-header">
          <div class="receipt-org">${escapeHtml(settings.orgName)}</div>
          <span class="receipt-tag">RESIT BAYARAN</span>
        </div>

        <div class="receipt-details">
          <div class="receipt-line"><span>No. Resit</span><strong class="mono">${escapeHtml(tx.receiptNo)}</strong></div>
          <div class="receipt-line"><span>Tarikh</span><strong>${formatDate(tx.date)}</strong></div>
          <div class="receipt-line"><span>Nama Pembayar</span><strong>${escapeHtml(tx.payerName)}</strong></div>
          ${member ? `<div class="receipt-line"><span>Jenis Ahli</span><span>${escapeHtml(member.category)}</span></div>` : `<div class="receipt-line"><span>Jenis</span><span>Bukan ahli / derma</span></div>`}
          ${member && member.phone ? `<div class="receipt-line"><span>No. Telefon</span><span>${escapeHtml(member.phone)}</span></div>` : ""}
          <div class="receipt-line"><span>Bayaran Untuk</span><strong>${escapeHtml(cmp ? cmp.title : "-")}</strong></div>
          <div class="receipt-line"><span>Bayar Guna</span><strong>${escapeHtml(tx.method)}</strong></div>
          ${tx.notes ? `<div class="receipt-line"><span>Catatan</span><span>${escapeHtml(tx.notes)}</span></div>` : ""}
        </div>

        <div class="receipt-amount-box">
          <span>Jumlah Dibayar</span>
          <strong>${formatMYR(tx.amount)}</strong>
        </div>

        ${statusLine ? `<div class="receipt-details">${statusLine}</div>` : ""}

        <div class="receipt-footer">
          Disahkan oleh: <strong>${escapeHtml(settings.treasurerName)}</strong> (Bendahari)<br />
          Resit ini dijana oleh komputer. Tandatangan tidak perlu.
        </div>
      </div>

      <div class="form-actions no-print receipt-actions">
        <button type="button" class="btn btn-secondary" id="modal-cancel-btn">Tutup</button>
        <button type="button" class="btn btn-secondary" id="btn-copy-receipt">Salin Teks</button>
        ${waUrl ? `<a class="btn btn-whatsapp" href="${waUrl}" target="_blank" rel="noopener">Hantar WhatsApp</a>` : ""}
        <button type="button" class="btn btn-primary" id="btn-print-receipt">Cetak / Simpan PDF</button>
      </div>
    `
  );

  document.getElementById("modal-cancel-btn").addEventListener("click", closeModal);
  document.getElementById("btn-print-receipt").addEventListener("click", () => {
    document.body.classList.add("printing-receipt");
    const done = () => {
      document.body.classList.remove("printing-receipt");
      window.removeEventListener("afterprint", done);
    };
    window.addEventListener("afterprint", done);
    window.print();
  });
  document.getElementById("btn-copy-receipt").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(buildReceiptText(tx, info, settings).replace(/\*/g, ""));
      showToast("Teks resit disalin.");
    } catch (e) {
      showToast("Tidak dapat salin teks.");
    }
  });
}

function openCampaignModal(existingId = null) {
  const c = existingId ? store.getCampaignById(existingId) : null;

  openModal(
    c ? "Edit Tabung Kutipan" : "Cipta Tabung Kutipan Baru",
    `
      <form id="cmp-form" class="form-grid">
        <div class="form-group">
          <label class="form-label" for="cmp-title">Nama Tabung / Kutipan</label>
          <input class="input" id="cmp-title" required value="${escapeHtml(c?.title || "")}" placeholder="Contoh: Yuran Tahunan 2026" />
        </div>
        <div class="form-row-2">
          <div class="form-group">
            <label class="form-label" for="cmp-category">Kategori</label>
            <select class="select" id="cmp-category">
              <option value="Yuran Ahli" ${c?.category === "Yuran Ahli" ? "selected" : ""}>Yuran Ahli</option>
              <option value="Kebajikan" ${c?.category === "Kebajikan" ? "selected" : ""}>Kebajikan</option>
              <option value="Program" ${c?.category === "Program" ? "selected" : ""}>Program / Majlis</option>
              <option value="Infrastruktur" ${c?.category === "Infrastruktur" ? "selected" : ""}>Infrastruktur</option>
              <option value="Lain-lain" ${c?.category === "Lain-lain" ? "selected" : ""}>Lain-lain</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="cmp-status">Status</label>
            <select class="select" id="cmp-status">
              <option value="aktif" ${c?.status !== "tutup" ? "selected" : ""}>Aktif</option>
              <option value="tutup" ${c?.status === "tutup" ? "selected" : ""}>Tutup</option>
            </select>
          </div>
        </div>
        <div class="form-row-2">
          <div class="form-group">
            <label class="form-label" for="cmp-fee-type">Jenis Kadar</label>
            <select class="select" id="cmp-fee-type">
              <option value="fixed" ${c?.feeType === "fixed" ? "selected" : ""}>Kadar Tetap Setiap Ahli</option>
              <option value="flexible" ${c?.feeType !== "fixed" ? "selected" : ""}>Sumbangan Bebas</option>
            </select>
          </div>
          <div class="form-group" id="cmp-fixed-wrap" ${c?.feeType === "fixed" ? "" : 'style="display:none;"'}>
            <label class="form-label" for="cmp-fixed-amount">Amaun Tetap (RM)</label>
            <input class="input" id="cmp-fixed-amount" type="number" step="0.01" min="0" value="${c?.fixedAmount || 0}" />
          </div>
        </div>
        <div class="form-row-2">
          <div class="form-group">
            <label class="form-label" for="cmp-target">Sasaran Kutipan (RM)</label>
            <input class="input" id="cmp-target" type="number" step="0.01" min="1" required value="${c?.targetAmount || 1000}" />
          </div>
          <div class="form-group">
            <label class="form-label" for="cmp-due">Tarikh Tamat</label>
            <input class="input" id="cmp-due" type="date" required value="${c?.dueDate || todayISO()}" />
          </div>
        </div>
        <div class="form-group">
          <label class="form-label" for="cmp-desc">Keterangan Ringkas</label>
          <textarea class="textarea" id="cmp-desc" rows="2">${escapeHtml(c?.description || "")}</textarea>
        </div>
        <div class="form-actions">
          <button type="button" class="btn btn-secondary" id="modal-cancel-btn">Batal</button>
          <button type="submit" class="btn btn-primary">Simpan Tabung</button>
        </div>
      </form>
    `
  );

  const feeTypeSel = document.getElementById("cmp-fee-type");
  const fixedWrap = document.getElementById("cmp-fixed-wrap");
  feeTypeSel.addEventListener("change", () => {
    fixedWrap.style.display = feeTypeSel.value === "fixed" ? "flex" : "none";
  });

  document.getElementById("modal-cancel-btn").addEventListener("click", closeModal);
  document.getElementById("cmp-form").addEventListener("submit", (e) => {
    e.preventDefault();
    store.saveCampaign({
      id: existingId || undefined,
      title: document.getElementById("cmp-title").value.trim(),
      category: document.getElementById("cmp-category").value,
      status: document.getElementById("cmp-status").value,
      feeType: feeTypeSel.value,
      fixedAmount: feeTypeSel.value === "fixed" ? parseFloat(document.getElementById("cmp-fixed-amount").value) || 0 : 0,
      targetAmount: parseFloat(document.getElementById("cmp-target").value) || 0,
      dueDate: document.getElementById("cmp-due").value,
      description: document.getElementById("cmp-desc").value.trim(),
    });
    closeModal();
    renderCurrentView();
    showToast(existingId ? "Tabung kutipan dikemas kini." : "Tabung kutipan baru dicipta.");
  });
}

function openMemberModal(existingId = null) {
  const m = existingId ? store.getMemberById(existingId) : null;

  openModal(
    m ? "Edit Maklumat Ahli" : "Tambah Ahli Baru",
    `
      <form id="mem-form" class="form-grid">
        <div class="form-group">
          <label class="form-label" for="mem-name">Nama Penuh</label>
          <input class="input" id="mem-name" required value="${escapeHtml(m?.name || "")}" placeholder="Contoh: Ali bin Ahmad" />
        </div>
        <div class="form-row-2">
          <div class="form-group">
            <label class="form-label" for="mem-phone">No. Telefon (WhatsApp)</label>
            <input class="input" id="mem-phone" required value="${escapeHtml(m?.phone || "")}" placeholder="012-3456789" />
          </div>
          <div class="form-group">
            <label class="form-label" for="mem-category">Kategori</label>
            <select class="select" id="mem-category">
              <option value="Ahli Biasa" ${m?.category === "Ahli Biasa" ? "selected" : ""}>Ahli Biasa</option>
              <option value="AJK" ${m?.category === "AJK" ? "selected" : ""}>AJK</option>
              <option value="Ahli Kehormat" ${m?.category === "Ahli Kehormat" ? "selected" : ""}>Ahli Kehormat</option>
              <option value="Pelajar" ${m?.category === "Pelajar" ? "selected" : ""}>Pelajar</option>
            </select>
          </div>
        </div>
        <div class="form-actions">
          <button type="button" class="btn btn-secondary" id="modal-cancel-btn">Batal</button>
          <button type="submit" class="btn btn-primary">Simpan Ahli</button>
        </div>
      </form>
    `
  );

  document.getElementById("modal-cancel-btn").addEventListener("click", closeModal);
  document.getElementById("mem-form").addEventListener("submit", (e) => {
    e.preventDefault();
    store.saveMember({
      id: existingId || undefined,
      name: document.getElementById("mem-name").value.trim(),
      phone: document.getElementById("mem-phone").value.trim(),
      category: document.getElementById("mem-category").value,
    });
    closeModal();
    renderCurrentView();
    showToast(existingId ? "Maklumat ahli dikemas kini." : "Ahli baru berjaya ditambah.");
  });
}

function exportTransactionsCSV() {
  const rows = store.getTransactions();
  const header = ["No Resit", "Tarikh", "Pembayar", "Tabung", "Kaedah", "Amaun (RM)", "Catatan"];
  const lines = [header.join(",")];

  for (const tx of rows) {
    const cmp = store.getCampaignById(tx.campaignId);
    const cols = [
      tx.receiptNo,
      tx.date,
      tx.payerName,
      cmp ? cmp.title : "-",
      tx.method,
      Number(tx.amount).toFixed(2),
      tx.notes || "",
    ].map((val) => `"${String(val).replace(/"/g, '""')}"`);
    lines.push(cols.join(","));
  }

  downloadFile(`rekod-kutipan-${todayISO()}.csv`, lines.join("\n"), "text/csv;charset=utf-8");
  showToast("Fail CSV berjaya dimuat turun.");
}

let renderTimer = null;
function debouncedRender(inputId) {
  clearTimeout(renderTimer);
  renderTimer = setTimeout(() => {
    renderCurrentView();
    const input = document.getElementById(inputId);
    input?.focus();
    input?.setSelectionRange(input.value.length, input.value.length);
  }, 200);
}

function bindGlobalEvents() {
  document.querySelectorAll(".nav-item").forEach((btn) => {
    btn.addEventListener("click", () => navigateTo(btn.dataset.view));
  });

  document.getElementById("mobile-menu-btn").addEventListener("click", () => {
    sidebar.classList.toggle("open");
    sidebarBackdrop?.classList.toggle("open");
  });

  sidebarBackdrop?.addEventListener("click", () => {
    sidebar.classList.remove("open");
    sidebarBackdrop.classList.remove("open");
  });

  themeToggleBtn?.addEventListener("click", () => {
    const order = ["light", "dark", "contrast"];
    const next = order[(order.indexOf(getCurrentTheme()) + 1) % order.length];
    applyTheme(next);
    showToast(THEME_NAMES[next] + " diaktifkan.");
  });

  document.getElementById("btn-quick-record").addEventListener("click", () => openTransactionModal());
  document.getElementById("modal-close-btn").addEventListener("click", closeModal);
  modalBackdrop.addEventListener("click", (e) => {
    if (e.target === modalBackdrop) closeModal();
  });

  // Delegated clicks inside main content
  document.getElementById("main-content").addEventListener("click", (e) => {
    const navBtn = e.target.closest("[data-nav]");
    if (navBtn) {
      navigateTo(navBtn.dataset.nav);
      return;
    }

    const actionEl = e.target.closest("[data-action]");
    if (!actionEl) return;

    const action = actionEl.dataset.action;
    const id = actionEl.dataset.id;

    if (action === "view-receipt") openReceiptModal(id);
    else if (action === "new-campaign") openCampaignModal();
    else if (action === "edit-campaign") openCampaignModal(id);
    else if (action === "quick-pay-campaign") openTransactionModal({ campaignId: id });
    else if (action === "delete-campaign") {
      if (confirm("Padam tabung ini berserta semua transaksi berkaitannya?")) {
        store.deleteCampaign(id);
        renderCurrentView();
        showToast("Tabung dipadam.");
      }
    } else if (action === "new-member") openMemberModal();
    else if (action === "edit-member") openMemberModal(id);
    else if (action === "pay-member") {
      openTransactionModal({
        memberId: actionEl.dataset.memberId,
        campaignId: actionEl.dataset.campaignId,
      });
    } else if (action === "delete-member") {
      if (confirm("Padam ahli ini daripada senarai?")) {
        store.deleteMember(id);
        renderCurrentView();
        showToast("Ahli dipadam.");
      }
    } else if (action === "new-transaction") openTransactionModal();
    else if (action === "delete-transaction") {
      if (confirm("Padam rekod transaksi ini?")) {
        store.deleteTransaction(id);
        renderCurrentView();
        showToast("Transaksi dipadam.");
      }
    } else if (action === "export-csv") exportTransactionsCSV();
    else if (action === "print-report") window.print();
    else if (action === "backup-json") {
      downloadFile(`sandaran-ebendahari-${todayISO()}.json`, store.exportJSON(), "application/json");
      showToast("Fail sandaran JSON dimuat turun.");
    } else if (action === "reset-demo") {
      if (confirm("Set semula semua data kepada data contoh asal?")) {
        store.resetDemo();
        renderCurrentView();
        showToast("Data contoh berjaya dipulihkan.");
      }
    }
  });

  // Delegated input/change events for filters and forms
  document.getElementById("main-content").addEventListener("input", (e) => {
    if (e.target.id === "member-search-input") {
      appState.memberFilters.query = e.target.value;
      debouncedRender("member-search-input");
    } else if (e.target.id === "tx-search-input") {
      appState.txFilters.query = e.target.value;
      debouncedRender("tx-search-input");
    }
  });

  document.getElementById("main-content").addEventListener("change", (e) => {
    if (e.target.id === "member-campaign-select") {
      appState.memberFilters.campaignId = e.target.value;
      renderCurrentView();
    } else if (e.target.id === "member-status-select") {
      appState.memberFilters.status = e.target.value;
      renderCurrentView();
    } else if (e.target.id === "tx-campaign-select") {
      appState.txFilters.campaignId = e.target.value;
      renderCurrentView();
    } else if (e.target.id === "tx-method-select") {
      appState.txFilters.method = e.target.value;
      renderCurrentView();
    } else if (e.target.id === "set-theme") {
      applyTheme(e.target.value);
      showToast((THEME_NAMES[e.target.value] || THEME_NAMES.light) + " diaktifkan.");
    } else if (e.target.id === "import-json-input") {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          store.importJSON(String(reader.result));
          renderCurrentView();
          showToast("Sandaran data berjaya dipulihkan.");
        } catch (err) {
          showToast(err.message || "Gagal membaca fail sandaran.");
        }
      };
      reader.readAsText(file);
    }
  });

  document.getElementById("main-content").addEventListener("submit", (e) => {
    if (e.target.id === "settings-form") {
      e.preventDefault();
      store.updateSettings({
        orgName: document.getElementById("set-org-name").value.trim(),
        treasurerName: document.getElementById("set-treasurer-name").value.trim(),
        receiptPrefix: document.getElementById("set-receipt-prefix").value.trim(),
      });
      renderCurrentView();
      showToast("Tetapan organisasi disimpan.");
    }
  });
}

applyTheme(getCurrentTheme());
bindGlobalEvents();
navigateTo("dashboard");

// PWA Service Worker & Install Prompt
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

let deferredInstallPrompt = null;
const installBtn = document.getElementById("btn-install-pwa");

window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  if (installBtn) installBtn.hidden = false;
});

if (installBtn) {
  installBtn.addEventListener("click", async () => {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    const { outcome } = await deferredInstallPrompt.userChoice;
    if (outcome === "accepted") {
      showToast("Aplikasi e-Bendahari sedang dipasang.");
    }
    deferredInstallPrompt = null;
    installBtn.hidden = true;
  });
}

window.addEventListener("offline", () => showToast("Mod luar talian (Offline) aktif."));
window.addEventListener("online", () => showToast("Sambungan internet kembali pulih."));

