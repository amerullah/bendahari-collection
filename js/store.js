import { generateId } from "./utils.js";

const STORAGE_KEY = "ebendahari_collection_v1";

function createDemoData() {
  return {
    settings: {
      orgName: "Persatuan Penduduk Taman Harmoni",
      treasurerName: "Ahmad Faizal bin Osman",
      receiptPrefix: "RES-2026",
    },
    campaigns: [
      {
        id: "cmp_yuran2026",
        title: "Yuran Keahlian Tahunan 2026",
        category: "Yuran Ahli",
        feeType: "fixed",
        fixedAmount: 120,
        targetAmount: 1200,
        dueDate: "2026-12-31",
        status: "aktif",
        description: "Yuran tahunan wajib bagi setiap ahli berdaftar.",
      },
      {
        id: "cmp_kebajikan",
        title: "Tabung Kebajikan & Kecemasan",
        category: "Kebajikan",
        feeType: "flexible",
        fixedAmount: 0,
        targetAmount: 2500,
        dueDate: "2026-12-31",
        status: "aktif",
        description: "Sumbangan ikhlas untuk bantuan kecemasan dan khairat ahli.",
      },
      {
        id: "cmp_jamuan",
        title: "Kutipan Jamuan Akhir Tahun",
        category: "Program",
        feeType: "fixed",
        fixedAmount: 50,
        targetAmount: 600,
        dueDate: "2026-12-20",
        status: "aktif",
        description: "Bayaran penyertaan majlis makan malam tahunan persatuan.",
      },
    ],
    members: [
      { id: "mem_1", name: "Nurul Huda binti Karim", phone: "012-3456781", category: "AJK" },
      { id: "mem_2", name: "Mohd Hafiz bin Razak", phone: "013-8821902", category: "Ahli Biasa" },
      { id: "mem_3", name: "Siti Aishah binti Yusof", phone: "019-2234115", category: "Ahli Biasa" },
      { id: "mem_4", name: "Tan Wei Ming", phone: "016-7745120", category: "AJK" },
      { id: "mem_5", name: "Kavitha a/p Subramaniam", phone: "017-5549012", category: "Ahli Biasa" },
      { id: "mem_6", name: "Zulkifli bin Hassan", phone: "011-23459876", category: "Ahli Biasa" },
    ],
    transactions: [
      {
        id: "tx_1",
        receiptNo: "RES-2026-0001",
        campaignId: "cmp_yuran2026",
        memberId: "mem_1",
        payerName: "Nurul Huda binti Karim",
        amount: 120,
        method: "DuitNow QR",
        date: "2026-11-05",
        notes: "Bayaran penuh yuran 2026",
      },
      {
        id: "tx_2",
        receiptNo: "RES-2026-0002",
        campaignId: "cmp_yuran2026",
        memberId: "mem_2",
        payerName: "Mohd Hafiz bin Razak",
        amount: 60,
        method: "Online Transfer",
        date: "2026-11-12",
        notes: "Ansuran pertama separuh tahun",
      },
      {
        id: "tx_3",
        receiptNo: "RES-2026-0003",
        campaignId: "cmp_kebajikan",
        memberId: "mem_4",
        payerName: "Tan Wei Ming",
        amount: 300,
        method: "Online Transfer",
        date: "2026-11-18",
        notes: "Sumbangan ikhlas tabung kebajikan",
      },
      {
        id: "tx_4",
        receiptNo: "RES-2026-0004",
        campaignId: "cmp_yuran2026",
        memberId: "mem_3",
        payerName: "Siti Aishah binti Yusof",
        amount: 120,
        method: "Tunai",
        date: "2026-12-01",
        notes: "Dibayar semasa mesyuarat AJK",
      },
      {
        id: "tx_5",
        receiptNo: "RES-2026-0005",
        campaignId: "cmp_jamuan",
        memberId: "mem_1",
        payerName: "Nurul Huda binti Karim",
        amount: 50,
        method: "DuitNow QR",
        date: "2026-12-04",
        notes: "1 pax jamuan",
      },
      {
        id: "tx_6",
        receiptNo: "RES-2026-0006",
        campaignId: "cmp_kebajikan",
        memberId: null,
        payerName: "Hamba Allah (Derma Awam)",
        amount: 500,
        method: "Tunai",
        date: "2026-12-10",
        notes: "Kutipan tabung surau",
      },
    ],
  };
}

class CollectionStore {
  constructor() {
    this.data = this.load();
  }

  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const demo = createDemoData();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(demo));
        return demo;
      }
      return JSON.parse(raw);
    } catch {
      return createDemoData();
    }
  }

  save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
  }

  getSettings() {
    return this.data.settings;
  }

  updateSettings(partial) {
    this.data.settings = { ...this.data.settings, ...partial };
    this.save();
  }

  getCampaigns() {
    return this.data.campaigns;
  }

  getCampaignById(id) {
    return this.data.campaigns.find((c) => c.id === id) || null;
  }

  saveCampaign(campaign) {
    if (campaign.id) {
      const idx = this.data.campaigns.findIndex((c) => c.id === campaign.id);
      if (idx !== -1) {
        this.data.campaigns[idx] = { ...this.data.campaigns[idx], ...campaign };
      }
    } else {
      this.data.campaigns.unshift({
        ...campaign,
        id: generateId("cmp"),
        status: campaign.status || "aktif",
      });
    }
    this.save();
  }

  deleteCampaign(id) {
    this.data.campaigns = this.data.campaigns.filter((c) => c.id !== id);
    this.data.transactions = this.data.transactions.filter((t) => t.campaignId !== id);
    this.save();
  }

  getMembers() {
    return this.data.members;
  }

  getMemberById(id) {
    return this.data.members.find((m) => m.id === id) || null;
  }

  saveMember(member) {
    if (member.id) {
      const idx = this.data.members.findIndex((m) => m.id === member.id);
      if (idx !== -1) {
        this.data.members[idx] = { ...this.data.members[idx], ...member };
      }
    } else {
      this.data.members.push({ ...member, id: generateId("mem") });
    }
    this.save();
  }

  deleteMember(id) {
    this.data.members = this.data.members.filter((m) => m.id !== id);
    this.save();
  }

  getTransactions() {
    return [...this.data.transactions].sort((a, b) => b.date.localeCompare(a.date));
  }

  getTransactionById(id) {
    return this.data.transactions.find((t) => t.id === id) || null;
  }

  nextReceiptNo() {
    const prefix = this.data.settings.receiptPrefix || "RES-2026";
    const count = this.data.transactions.length + 1;
    return `${prefix}-${String(count).padStart(4, "0")}`;
  }

  addTransaction(tx) {
    const member = tx.memberId ? this.getMemberById(tx.memberId) : null;
    const record = {
      id: generateId("tx"),
      receiptNo: this.nextReceiptNo(),
      campaignId: tx.campaignId,
      memberId: tx.memberId || null,
      payerName: member ? member.name : tx.payerName,
      amount: Number(tx.amount),
      method: tx.method,
      date: tx.date,
      notes: tx.notes || "",
    };
    this.data.transactions.unshift(record);
    this.save();
    return record;
  }

  deleteTransaction(id) {
    this.data.transactions = this.data.transactions.filter((t) => t.id !== id);
    this.save();
  }

  getCampaignTotal(campaignId) {
    return this.data.transactions
      .filter((t) => t.campaignId === campaignId)
      .reduce((sum, t) => sum + Number(t.amount || 0), 0);
  }

  getMemberPaidForCampaign(memberId, campaignId) {
    return this.data.transactions
      .filter((t) => t.memberId === memberId && t.campaignId === campaignId)
      .reduce((sum, t) => sum + Number(t.amount || 0), 0);
  }

  getSummaryStats() {
    const totalCollected = this.data.transactions.reduce((s, t) => s + Number(t.amount || 0), 0);
    const totalTarget = this.data.campaigns.reduce((s, c) => s + Number(c.targetAmount || 0), 0);
    const activeCampaigns = this.data.campaigns.filter((c) => c.status === "aktif").length;
    const achievementPct = totalTarget > 0 ? Math.min(100, Math.round((totalCollected / totalTarget) * 100)) : 0;

    const byMethod = {};
    for (const tx of this.data.transactions) {
      byMethod[tx.method] = (byMethod[tx.method] || 0) + Number(tx.amount || 0);
    }

    return {
      totalCollected,
      totalTarget,
      activeCampaigns,
      totalCampaigns: this.data.campaigns.length,
      totalMembers: this.data.members.length,
      totalTransactions: this.data.transactions.length,
      achievementPct,
      byMethod,
    };
  }

  exportJSON() {
    return JSON.stringify(this.data, null, 2);
  }

  importJSON(jsonText) {
    const parsed = JSON.parse(jsonText);
    if (!parsed || !Array.isArray(parsed.campaigns) || !Array.isArray(parsed.transactions)) {
      throw new Error("Format fail sandaran tidak sah.");
    }
    this.data = parsed;
    this.save();
  }

  resetDemo() {
    this.data = createDemoData();
    this.save();
  }
}

export const store = new CollectionStore();
