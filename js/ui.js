import { store } from "./store.js";
import { formatMYR, formatDate, escapeHtml, buildWhatsAppLink } from "./utils.js";

export function renderDashboard(container) {
  const stats = store.getSummaryStats();
  const campaigns = store.getCampaigns();
  const transactions = store.getTransactions().slice(0, 6);

  const methodEntries = Object.entries(stats.byMethod);
  const maxMethodVal = methodEntries.reduce((m, [, v]) => Math.max(m, v), 0) || 1;

  container.innerHTML = `
    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-label">Jumlah Terkumpul</div>
        <div class="kpi-value">${formatMYR(stats.totalCollected)}</div>
        <div class="kpi-meta">${stats.totalTransactions} transaksi direkodkan</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Sasaran Keseluruhan</div>
        <div class="kpi-value">${formatMYR(stats.totalTarget)}</div>
        <div class="kpi-meta">${stats.achievementPct}% daripada sasaran dicapai</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Tabung Aktif</div>
        <div class="kpi-value">${stats.activeCampaigns}</div>
        <div class="kpi-meta">Daripada ${stats.totalCampaigns} jumlah tabung</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Ahli Berdaftar</div>
        <div class="kpi-value">${stats.totalMembers}</div>
        <div class="kpi-meta">Rekod pembayar &amp; ahli aktif</div>
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <div class="card-header">
          <h2 class="card-title">Kemajuan Tabung &amp; Kutipan</h2>
          <button class="btn btn-secondary btn-sm" data-nav="campaigns">Lihat Semua</button>
        </div>
        <div class="card-body">
          ${
            campaigns.length === 0
              ? `<div class="empty-state">Tiada tabung kutipan lagi.</div>`
              : campaigns
                  .map((c) => {
                    const collected = store.getCampaignTotal(c.id);
                    const pct = c.targetAmount > 0 ? Math.min(100, Math.round((collected / c.targetAmount) * 100)) : 0;
                    return `
                      <div class="campaign-row">
                        <div class="campaign-row-top">
                          <strong>${escapeHtml(c.title)}</strong>
                          <span class="amount-positive">${formatMYR(collected)}</span>
                        </div>
                        <div class="progress-track">
                          <div class="progress-fill ${pct >= 100 ? "complete" : ""}" style="width: ${pct}%"></div>
                        </div>
                        <div class="campaign-row-meta">
                          <span>Sasaran: ${formatMYR(c.targetAmount)} (${pct}%)</span>
                          <span>Tamat: ${formatDate(c.dueDate)}</span>
                        </div>
                      </div>
                    `;
                  })
                  .join("")
          }
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h2 class="card-title">Kutipan Mengikut Kaedah</h2>
        </div>
        <div class="card-body">
          ${
            methodEntries.length === 0
              ? `<div class="empty-state">Belum ada transaksi.</div>`
              : methodEntries
                  .map(([method, total]) => {
                    const widthPct = Math.round((total / maxMethodVal) * 100);
                    return `
                      <div class="campaign-row">
                        <div class="campaign-row-top">
                          <span>${escapeHtml(method)}</span>
                          <strong>${formatMYR(total)}</strong>
                        </div>
                        <div class="progress-track">
                          <div class="progress-fill" style="width: ${widthPct}%"></div>
                        </div>
                      </div>
                    `;
                  })
                  .join("")
          }
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <h2 class="card-title">Transaksi Terkini</h2>
        <button class="btn btn-secondary btn-sm" data-nav="transactions">Semua Transaksi</button>
      </div>
      <div class="table-wrap">
        <table class="table">
          <thead>
            <tr>
              <th>No. Resit</th>
              <th>Tarikh</th>
              <th>Pembayar</th>
              <th>Tabung</th>
              <th>Kaedah</th>
              <th class="text-right">Amaun</th>
              <th class="text-right">Tindakan</th>
            </tr>
          </thead>
          <tbody>
            ${
              transactions.length === 0
                ? `<tr><td colspan="7" class="empty-state">Tiada transaksi direkodkan.</td></tr>`
                : transactions
                    .map((tx) => {
                      const cmp = store.getCampaignById(tx.campaignId);
                      return `
                        <tr>
                          <td class="mono">${escapeHtml(tx.receiptNo)}</td>
                          <td>${formatDate(tx.date)}</td>
                          <td><strong>${escapeHtml(tx.payerName)}</strong></td>
                          <td>${escapeHtml(cmp ? cmp.title : "-")}</td>
                          <td><span class="badge badge-neutral">${escapeHtml(tx.method)}</span></td>
                          <td class="text-right amount-positive">${formatMYR(tx.amount)}</td>
                          <td class="text-right">
                            <button class="btn btn-secondary btn-sm" data-action="view-receipt" data-id="${tx.id}">Resit</button>
                          </td>
                        </tr>
                      `;
                    })
                    .join("")
            }
          </tbody>
        </table>
      </div>
    </div>
  `;
}

export function renderCampaigns(container) {
  const campaigns = store.getCampaigns();

  container.innerHTML = `
    <div class="toolbar">
      <div class="filter-group">
        <span class="badge badge-info">${campaigns.length} Tabung Dicipta</span>
      </div>
      <button class="btn btn-primary" data-action="new-campaign">+ Tabung Baru</button>
    </div>

    <div class="card-grid">
      ${
        campaigns.length === 0
          ? `<div class="card"><div class="empty-state">Tiada tabung kutipan. Klik "+ Tabung Baru" untuk mula.</div></div>`
          : campaigns
              .map((c) => {
                const collected = store.getCampaignTotal(c.id);
                const pct = c.targetAmount > 0 ? Math.min(100, Math.round((collected / c.targetAmount) * 100)) : 0;
                const feeLabel =
                  c.feeType === "fixed"
                    ? `Kadar Tetap: ${formatMYR(c.fixedAmount)}/ahli`
                    : "Sumbangan Bebas";

                return `
                  <div class="card">
                    <div class="card-header">
                      <div>
                        <span class="badge ${c.status === "aktif" ? "badge-success" : "badge-neutral"}">${escapeHtml(
                          c.status === "aktif" ? "Aktif" : "Tutup"
                        )}</span>
                        <span class="badge badge-info">${escapeHtml(c.category)}</span>
                      </div>
                      <span class="mono">${formatDate(c.dueDate)}</span>
                    </div>
                    <div class="card-body">
                      <h3 style="margin:0 0 6px;font-size:16px;">${escapeHtml(c.title)}</h3>
                      <p style="margin:0 0 14px;color:var(--text-muted);font-size:13px;">${escapeHtml(
                        c.description || "Tiada keterangan."
                      )}</p>
                      <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:4px;">
                        <span>Terkumpul: <strong class="amount-positive">${formatMYR(collected)}</strong></span>
                        <span>Sasaran: <strong>${formatMYR(c.targetAmount)}</strong></span>
                      </div>
                      <div class="progress-track">
                        <div class="progress-fill ${pct >= 100 ? "complete" : ""}" style="width: ${pct}%"></div>
                      </div>
                      <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--text-muted);margin-bottom:16px;">
                        <span>${feeLabel}</span>
                        <span>${pct}% dicapai</span>
                      </div>
                      <div style="display:flex;gap:8px;flex-wrap:wrap;">
                        <button class="btn btn-primary btn-sm" data-action="quick-pay-campaign" data-id="${c.id}">Rekod Bayaran</button>
                        <button class="btn btn-secondary btn-sm" data-action="edit-campaign" data-id="${c.id}">Edit</button>
                        <button class="btn btn-danger btn-sm" data-action="delete-campaign" data-id="${c.id}">Padam</button>
                      </div>
                    </div>
                  </div>
                `;
              })
              .join("")
      }
    </div>
  `;
}

export function renderMembers(container, filters) {
  const campaigns = store.getCampaigns();
  const members = store.getMembers();
  const orgName = store.getSettings().orgName;

  const selectedCampaignId =
    filters.campaignId && campaigns.some((c) => c.id === filters.campaignId)
      ? filters.campaignId
      : campaigns[0]?.id || "";

  const activeCampaign = store.getCampaignById(selectedCampaignId);
  const query = (filters.query || "").toLowerCase().trim();
  const statusFilter = filters.status || "semua";

  const rows = members
    .map((m) => {
      const paid = activeCampaign ? store.getMemberPaidForCampaign(m.id, activeCampaign.id) : 0;
      const expected = activeCampaign && activeCampaign.feeType === "fixed" ? Number(activeCampaign.fixedAmount) : 0;

      let status = "belum";
      let statusLabel = "Belum Bayar";
      let badgeClass = "badge-danger";

      if (expected > 0) {
        if (paid >= expected) {
          status = "lunas";
          statusLabel = "Sudah Bayar";
          badgeClass = "badge-success";
        } else if (paid > 0) {
          status = "sebahagian";
          statusLabel = "Sebahagian";
          badgeClass = "badge-warning";
        }
      } else if (paid > 0) {
        status = "lunas";
        statusLabel = "Telah Menyumbang";
        badgeClass = "badge-success";
      }

      const balance = expected > 0 ? Math.max(0, expected - paid) : 0;
      return { member: m, paid, expected, balance, status, statusLabel, badgeClass };
    })
    .filter((item) => {
      if (statusFilter !== "semua" && item.status !== statusFilter) return false;
      if (query && !item.member.name.toLowerCase().includes(query) && !item.member.phone.includes(query)) {
        return false;
      }
      return true;
    });

  container.innerHTML = `
    <div class="toolbar">
      <div class="filter-group">
        <select class="select" id="member-campaign-select" aria-label="Pilih Tabung">
          ${
            campaigns.length === 0
              ? `<option value="">Tiada Tabung</option>`
              : campaigns
                  .map(
                    (c) =>
                      `<option value="${c.id}" ${c.id === selectedCampaignId ? "selected" : ""}>${escapeHtml(
                        c.title
                      )}</option>`
                  )
                  .join("")
          }
        </select>
        <select class="select" id="member-status-select" aria-label="Tapis Status">
          <option value="semua" ${statusFilter === "semua" ? "selected" : ""}>Semua Status</option>
          <option value="lunas" ${statusFilter === "lunas" ? "selected" : ""}>Sudah Bayar</option>
          <option value="sebahagian" ${statusFilter === "sebahagian" ? "selected" : ""}>Sebahagian</option>
          <option value="belum" ${statusFilter === "belum" ? "selected" : ""}>Belum Bayar</option>
        </select>
        <input type="search" class="input" id="member-search-input" placeholder="Cari nama atau telefon..." value="${escapeHtml(
          filters.query || ""
        )}" />
      </div>
      <button class="btn btn-primary" data-action="new-member">+ Tambah Ahli</button>
    </div>

    <div class="card">
      <div class="table-wrap">
        <table class="table">
          <thead>
            <tr>
              <th>Nama Ahli</th>
              <th>Kategori</th>
              <th>No. Telefon</th>
              <th class="text-right">Telah Dibayar</th>
              <th class="text-right">Baki</th>
              <th>Status</th>
              <th class="text-right">Tindakan</th>
            </tr>
          </thead>
          <tbody>
            ${
              rows.length === 0
                ? `<tr><td colspan="7" class="empty-state">Tiada rekod ahli sepadan dengan carian.</td></tr>`
                : rows
                    .map(({ member, paid, balance, status, statusLabel, badgeClass }) => {
                      const reminderText = activeCampaign
                        ? `Assalamualaikum / Salam sejahtera ${member.name}, ini adalah peringatan mesra daripada Bendahari ${orgName} berhubung kutipan "${activeCampaign.title}". ${
                            balance > 0
                              ? `Baki bayaran anda ialah ${formatMYR(balance)}.`
                              : "Mohon maklum jika bayaran telah dibuat."
                          } Terima kasih.`
                        : "";
                      const waUrl = buildWhatsAppLink(member.phone, reminderText);

                      return `
                        <tr>
                          <td><strong>${escapeHtml(member.name)}</strong></td>
                          <td><span class="badge badge-neutral">${escapeHtml(member.category)}</span></td>
                          <td class="mono">${escapeHtml(member.phone)}</td>
                          <td class="text-right amount-positive">${formatMYR(paid)}</td>
                          <td class="text-right">${balance > 0 ? formatMYR(balance) : "-"}</td>
                          <td><span class="badge ${badgeClass}">${statusLabel}</span></td>
                          <td class="text-right">
                            <div style="display:inline-flex;gap:6px;flex-wrap:wrap;justify-content:flex-end;">
                              ${
                                activeCampaign
                                  ? `<button class="btn btn-primary btn-sm" data-action="pay-member" data-member-id="${member.id}" data-campaign-id="${activeCampaign.id}">Bayar</button>`
                                  : ""
                              }
                              ${
                                status !== "lunas" && waUrl
                                  ? `<a class="btn btn-whatsapp btn-sm" href="${waUrl}" target="_blank" rel="noopener">WhatsApp</a>`
                                  : ""
                              }
                              <button class="btn btn-secondary btn-sm" data-action="edit-member" data-id="${member.id}">Edit</button>
                              <button class="btn btn-danger btn-sm" data-action="delete-member" data-id="${member.id}">Padam</button>
                            </div>
                          </td>
                        </tr>
                      `;
                    })
                    .join("")
            }
          </tbody>
        </table>
      </div>
    </div>
  `;
}

export function renderTransactions(container, filters) {
  const campaigns = store.getCampaigns();
  const allTx = store.getTransactions();

  const query = (filters.query || "").toLowerCase().trim();
  const campaignId = filters.campaignId || "semua";
  const method = filters.method || "semua";

  const filtered = allTx.filter((tx) => {
    if (campaignId !== "semua" && tx.campaignId !== campaignId) return false;
    if (method !== "semua" && tx.method !== method) return false;
    if (
      query &&
      !tx.payerName.toLowerCase().includes(query) &&
      !tx.receiptNo.toLowerCase().includes(query) &&
      !(tx.notes || "").toLowerCase().includes(query)
    ) {
      return false;
    }
    return true;
  });

  const filteredSum = filtered.reduce((s, t) => s + Number(t.amount || 0), 0);

  container.innerHTML = `
    <div class="toolbar">
      <div class="filter-group">
        <input type="search" class="input" id="tx-search-input" placeholder="Cari pembayar, no. resit..." value="${escapeHtml(
          filters.query || ""
        )}" />
        <select class="select" id="tx-campaign-select">
          <option value="semua">Semua Tabung</option>
          ${campaigns
            .map(
              (c) =>
                `<option value="${c.id}" ${campaignId === c.id ? "selected" : ""}>${escapeHtml(c.title)}</option>`
            )
            .join("")}
        </select>
        <select class="select" id="tx-method-select">
          <option value="semua" ${method === "semua" ? "selected" : ""}>Semua Kaedah</option>
          <option value="Tunai" ${method === "Tunai" ? "selected" : ""}>Tunai</option>
          <option value="DuitNow QR" ${method === "DuitNow QR" ? "selected" : ""}>DuitNow QR</option>
          <option value="Online Transfer" ${method === "Online Transfer" ? "selected" : ""}>Online Transfer</option>
        </select>
      </div>
      <div class="filter-group">
        <button class="btn btn-secondary" data-action="export-csv">Eksport CSV</button>
        <button class="btn btn-primary" data-action="new-transaction">+ Rekod Kutipan</button>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <h2 class="card-title">Senarai Transaksi (${filtered.length} rekod)</h2>
        <span class="amount-positive">Jumlah Paparan: ${formatMYR(filteredSum)}</span>
      </div>
      <div class="table-wrap">
        <table class="table">
          <thead>
            <tr>
              <th>No. Resit</th>
              <th>Tarikh</th>
              <th>Pembayar</th>
              <th>Tabung</th>
              <th>Kaedah</th>
              <th>Catatan</th>
              <th class="text-right">Amaun</th>
              <th class="text-right">Tindakan</th>
            </tr>
          </thead>
          <tbody>
            ${
              filtered.length === 0
                ? `<tr><td colspan="8" class="empty-state">Tiada transaksi ditemui.</td></tr>`
                : filtered
                    .map((tx) => {
                      const cmp = store.getCampaignById(tx.campaignId);
                      return `
                        <tr>
                          <td class="mono">${escapeHtml(tx.receiptNo)}</td>
                          <td>${formatDate(tx.date)}</td>
                          <td><strong>${escapeHtml(tx.payerName)}</strong></td>
                          <td>${escapeHtml(cmp ? cmp.title : "-")}</td>
                          <td><span class="badge badge-neutral">${escapeHtml(tx.method)}</span></td>
                          <td style="max-width:200px;color:var(--text-muted);">${escapeHtml(tx.notes || "-")}</td>
                          <td class="text-right amount-positive">${formatMYR(tx.amount)}</td>
                          <td class="text-right">
                            <div style="display:inline-flex;gap:6px;">
                              <button class="btn btn-secondary btn-sm" data-action="view-receipt" data-id="${tx.id}">Resit</button>
                              <button class="btn btn-danger btn-sm" data-action="delete-transaction" data-id="${tx.id}">Padam</button>
                            </div>
                          </td>
                        </tr>
                      `;
                    })
                    .join("")
            }
          </tbody>
        </table>
      </div>
    </div>
  `;
}

export function renderReports(container) {
  const settings = store.getSettings();
  const stats = store.getSummaryStats();
  const campaigns = store.getCampaigns();

  container.innerHTML = `
    <div class="grid-2">
      <div class="card">
        <div class="card-header">
          <h2 class="card-title">Penyata Ringkasan Kutipan</h2>
          <button class="btn btn-primary btn-sm no-print" data-action="print-report">Cetak Penyata</button>
        </div>
        <div class="card-body">
          <p style="margin:0 0 12px;color:var(--text-secondary);">
            <strong>Organisasi:</strong> ${escapeHtml(settings.orgName)}<br />
            <strong>Bendahari:</strong> ${escapeHtml(settings.treasurerName)}<br />
            <strong>Jumlah Keseluruhan Terkumpul:</strong> <span class="amount-positive">${formatMYR(
              stats.totalCollected
            )}</span>
          </p>
          <div class="table-wrap">
            <table class="table">
              <thead>
                <tr>
                  <th>Nama Tabung</th>
                  <th class="text-right">Sasaran</th>
                  <th class="text-right">Terkumpul</th>
                  <th class="text-right">Pencapaian</th>
                </tr>
              </thead>
              <tbody>
                ${campaigns
                  .map((c) => {
                    const total = store.getCampaignTotal(c.id);
                    const pct = c.targetAmount > 0 ? Math.round((total / c.targetAmount) * 100) : 0;
                    return `
                      <tr>
                        <td><strong>${escapeHtml(c.title)}</strong></td>
                        <td class="text-right">${formatMYR(c.targetAmount)}</td>
                        <td class="text-right amount-positive">${formatMYR(total)}</td>
                        <td class="text-right">${pct}%</td>
                      </tr>
                    `;
                  })
                  .join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div style="display:flex;flex-direction:column;gap:20px;">
        <div class="card no-print">
          <div class="card-header">
            <h2 class="card-title">Tetapan Organisasi &amp; Resit</h2>
          </div>
          <div class="card-body">
            <form id="settings-form" class="form-grid">
              <div class="form-group">
                <label class="form-label" for="set-org-name">Nama Persatuan / Organisasi</label>
                <input class="input" id="set-org-name" required value="${escapeHtml(settings.orgName)}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="set-treasurer-name">Nama Bendahari</label>
                <input class="input" id="set-treasurer-name" required value="${escapeHtml(settings.treasurerName)}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="set-receipt-prefix">Awalan Nombor Resit</label>
                <input class="input" id="set-receipt-prefix" required value="${escapeHtml(settings.receiptPrefix)}" />
              </div>
              <div class="form-group">
                <label class="form-label" for="set-theme">Tema Paparan</label>
                <select class="select" id="set-theme">
                  <option value="light" ${document.documentElement.dataset.theme !== "dark" ? "selected" : ""}>Cerah (Light)</option>
                  <option value="dark" ${document.documentElement.dataset.theme === "dark" ? "selected" : ""}>Gelap (Dark)</option>
                </select>
              </div>
              <div style="display:flex;justify-content:flex-end;">
                <button type="submit" class="btn btn-primary">Simpan Tetapan</button>
              </div>
            </form>
          </div>
        </div>

        <div class="card no-print">
          <div class="card-header">
            <h2 class="card-title">Sandaran &amp; Pengurusan Data</h2>
          </div>
          <div class="card-body" style="display:flex;flex-direction:column;gap:10px;">
            <p style="margin:0;font-size:13px;color:var(--text-muted);">
              Semua data disimpan secara automatik dalam pelayar anda. Muat turun fail sandaran JSON secara berkala.
            </p>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button class="btn btn-secondary btn-sm" data-action="backup-json">Muat Turun Sandaran (JSON)</button>
              <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
                Pulihkan Sandaran (JSON)
                <input type="file" id="import-json-input" accept="application/json,.json" hidden />
              </label>
              <button class="btn btn-danger btn-sm" data-action="reset-demo">Set Semula Data Contoh</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}
