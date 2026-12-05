import { ApiError } from "./errors";
import type {
  CategoryDTO,
  Stats,
  TransactionDTO,
  TxTypeValue,
  UserDTO,
} from "./types";

const STORAGE_KEY = "duitku.offline.v1";

type StoredUser = {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  createdAt: string;
};

type StoredCategory = {
  id: string;
  userId: string;
  name: string;
  color: string;
  type: TxTypeValue;
  createdAt: string;
};

type StoredTransaction = {
  id: string;
  userId: string;
  amount: number;
  type: TxTypeValue;
  note: string | null;
  date: string;
  categoryId: string | null;
  createdAt: string;
  updatedAt: string;
};

type Store = {
  version: 1;
  users: StoredUser[];
  categories: StoredCategory[];
  transactions: StoredTransaction[];
  sessionUserId: string | null;
};

const DEFAULT_CATEGORIES: { name: string; color: string; type: TxTypeValue }[] =
  [
    { name: "Makanan", color: "#f97316", type: "EXPENSE" },
    { name: "Transportasi", color: "#3b82f6", type: "EXPENSE" },
    { name: "Belanja", color: "#ec4899", type: "EXPENSE" },
    { name: "Tagihan", color: "#ef4444", type: "EXPENSE" },
    { name: "Hiburan", color: "#a855f7", type: "EXPENSE" },
    { name: "Kesehatan", color: "#14b8a6", type: "EXPENSE" },
    { name: "Pendidikan", color: "#6366f1", type: "EXPENSE" },
    { name: "Lainnya", color: "#64748b", type: "EXPENSE" },
    { name: "Gaji", color: "#22c55e", type: "INCOME" },
    { name: "Bonus", color: "#10b981", type: "INCOME" },
    { name: "Investasi", color: "#0ea5e9", type: "INCOME" },
    { name: "Lainnya", color: "#64748b", type: "INCOME" },
  ];

function emptyStore(): Store {
  return {
    version: 1,
    users: [],
    categories: [],
    transactions: [],
    sessionUserId: null,
  };
}

function loadStore(): Store {
  if (typeof localStorage === "undefined") return emptyStore();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyStore();
    const parsed = JSON.parse(raw) as Partial<Store>;
    if (parsed.version !== 1) return emptyStore();
    return {
      version: 1,
      users: parsed.users ?? [],
      categories: parsed.categories ?? [],
      transactions: parsed.transactions ?? [],
      sessionUserId: parsed.sessionUserId ?? null,
    };
  } catch {
    return emptyStore();
  }
}

function saveStore(store: Store) {
  if (typeof localStorage === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

function newId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

async function hashPassword(password: string) {
  if (globalThis.crypto?.subtle) {
    const digest = await globalThis.crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(password),
    );
    return Array.from(new Uint8Array(digest))
      .map((byte) => byte.toString(16).padStart(2, "0"))
      .join("");
  }
  return `fallback:${encodeURIComponent(password)}`;
}

function parseBody(init?: RequestInit) {
  if (!init?.body || typeof init.body !== "string") return null;
  try {
    return JSON.parse(init.body) as Record<string, unknown>;
  } catch {
    throw new ApiError("Data tidak valid", 400);
  }
}

function requireUser(store: Store): StoredUser {
  const user = store.users.find((item) => item.id === store.sessionUserId);
  if (!user) throw new ApiError("Unauthorized", 401);
  return user;
}

function toCategoryDTO(category: StoredCategory): CategoryDTO {
  return {
    id: category.id,
    name: category.name,
    color: category.color,
    type: category.type,
  };
}

function toTransactionDTO(
  store: Store,
  tx: StoredTransaction,
): TransactionDTO {
  const category = tx.categoryId
    ? store.categories.find((item) => item.id === tx.categoryId)
    : undefined;

  return {
    id: tx.id,
    amount: tx.amount,
    type: tx.type,
    note: tx.note,
    date: tx.date,
    categoryId: tx.categoryId,
    category: category
      ? { id: category.id, name: category.name, color: category.color }
      : null,
  };
}

function parseDate(value: unknown) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new ApiError("Tanggal tidak valid", 400);
  }
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) {
    throw new ApiError("Tanggal tidak valid", 400);
  }
  return date;
}

function requireType(value: unknown): TxTypeValue {
  if (value === "INCOME" || value === "EXPENSE") return value;
  throw new ApiError("Jenis transaksi tidak valid", 400);
}

function requireAmount(value: unknown) {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new ApiError("Nominal harus lebih dari 0", 400);
  }
  return Math.round(amount);
}

function requireCategory(
  store: Store,
  userId: string,
  categoryId: unknown,
  type: TxTypeValue,
) {
  if (!categoryId) return null;
  const category = store.categories.find(
    (item) => item.id === categoryId && item.userId === userId,
  );
  if (!category) throw new ApiError("Kategori tidak ditemukan", 400);
  if (category.type !== type) {
    throw new ApiError("Kategori tidak sesuai dengan jenis transaksi", 400);
  }
  return category.id;
}

function computeStats(store: Store, userId: string): Stats {
  const transactions = store.transactions.filter(
    (tx) => tx.userId === userId,
  );

  let income = 0;
  let expense = 0;
  for (const tx of transactions) {
    if (tx.type === "INCOME") income += tx.amount;
    else expense += tx.amount;
  }

  const expenseByCategory = new Map<string, number>();
  for (const tx of transactions) {
    if (tx.type !== "EXPENSE") continue;
    const key = tx.categoryId ?? "uncategorized";
    expenseByCategory.set(key, (expenseByCategory.get(key) ?? 0) + tx.amount);
  }

  const byCategory = Array.from(expenseByCategory.entries())
    .map(([id, total]) => {
      const category = store.categories.find((item) => item.id === id);
      return {
        id,
        name: category?.name ?? "Tanpa kategori",
        color: category?.color ?? "#94a3b8",
        total,
      };
    })
    .filter((item) => item.total > 0)
    .sort((a, b) => b.total - a.total);

  const now = new Date();
  const buckets = new Map<string, { income: number; expense: number }>();
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    buckets.set(key, { income: 0, expense: 0 });
  }

  for (const tx of transactions) {
    const date = new Date(tx.date);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    const bucket = buckets.get(key);
    if (!bucket) continue;
    if (tx.type === "INCOME") bucket.income += tx.amount;
    else bucket.expense += tx.amount;
  }

  return {
    totals: { income, expense, balance: income - expense },
    byCategory,
    monthly: Array.from(buckets.entries()).map(([month, value]) => ({
      month,
      ...value,
    })),
    categoryCount: store.categories.filter((item) => item.userId === userId)
      .length,
    transactionCount: transactions.length,
  };
}

function publicUser(user: StoredUser): UserDTO {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
  };
}

export async function localApi<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const method = (init?.method ?? "GET").toUpperCase();
  const pathname = path.split("?")[0];
  const store = loadStore();

  if (pathname === "/api/auth/me" && method === "GET") {
    const user = requireUser(store);
    return { user: publicUser(user) } as T;
  }

  if (pathname === "/api/auth/register" && method === "POST") {
    const body = parseBody(init);
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const email =
      typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body?.password === "string" ? body.password : "";

    if (!name) throw new ApiError("Nama wajib diisi", 400);
    if (name.length > 80) throw new ApiError("Nama terlalu panjang", 400);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new ApiError("Email tidak valid", 400);
    }
    if (password.length < 6) {
      throw new ApiError("Password minimal 6 karakter", 400);
    }
    if (store.users.some((user) => user.email === email)) {
      throw new ApiError("Email sudah terdaftar", 409);
    }

    const user: StoredUser = {
      id: newId(),
      name,
      email,
      passwordHash: await hashPassword(password),
      createdAt: new Date().toISOString(),
    };
    store.users.push(user);

    for (const category of DEFAULT_CATEGORIES) {
      store.categories.push({
        id: newId(),
        userId: user.id,
        name: category.name,
        color: category.color,
        type: category.type,
        createdAt: new Date().toISOString(),
      });
    }

    store.sessionUserId = user.id;
    saveStore(store);
    return { user: publicUser(user) } as T;
  }

  if (pathname === "/api/auth/login" && method === "POST") {
    const body = parseBody(init);
    const email =
      typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body?.password === "string" ? body.password : "";

    const user = store.users.find((item) => item.email === email);
    if (!user) throw new ApiError("Email atau password salah", 401);

    const hash = await hashPassword(password);
    if (hash !== user.passwordHash) {
      throw new ApiError("Email atau password salah", 401);
    }

    store.sessionUserId = user.id;
    saveStore(store);
    return { user: publicUser(user) } as T;
  }

  if (pathname === "/api/auth/logout" && method === "POST") {
    store.sessionUserId = null;
    saveStore(store);
    return { ok: true } as T;
  }

  if (pathname === "/api/categories" && method === "GET") {
    const user = requireUser(store);
    const categories = store.categories
      .filter((item) => item.userId === user.id)
      .sort(
        (a, b) =>
          a.type.localeCompare(b.type) || a.name.localeCompare(b.name),
      )
      .map(toCategoryDTO);
    return { categories } as T;
  }

  if (pathname === "/api/transactions" && method === "GET") {
    const user = requireUser(store);
    const transactions = store.transactions
      .filter((item) => item.userId === user.id)
      .sort(
        (a, b) =>
          b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt),
      )
      .map((tx) => toTransactionDTO(store, tx));
    return { transactions } as T;
  }

  if (pathname === "/api/transactions" && method === "POST") {
    const user = requireUser(store);
    const body = parseBody(init) ?? {};
    const type = requireType(body.type);
    const amount = requireAmount(body.amount);
    const date = parseDate(body.date);
    const categoryId = requireCategory(store, user.id, body.categoryId, type);
    const note =
      typeof body.note === "string" && body.note.trim().length
        ? body.note.trim().slice(0, 200)
        : null;

    const now = new Date().toISOString();
    const transaction: StoredTransaction = {
      id: newId(),
      userId: user.id,
      amount,
      type,
      note,
      date: date.toISOString(),
      categoryId,
      createdAt: now,
      updatedAt: now,
    };
    store.transactions.push(transaction);
    saveStore(store);
    return { transaction: toTransactionDTO(store, transaction) } as T;
  }

  const match = pathname.match(/^\/api\/transactions\/([^/]+)$/);
  if (match && method === "PATCH") {
    const user = requireUser(store);
    const transaction = store.transactions.find(
      (item) => item.id === match[1] && item.userId === user.id,
    );
    if (!transaction) {
      throw new ApiError("Transaksi tidak ditemukan", 404);
    }

    const body = parseBody(init) ?? {};
    const nextType =
      body.type === undefined ? transaction.type : requireType(body.type);

    if (body.amount !== undefined) {
      transaction.amount = requireAmount(body.amount);
    }
    if (body.type !== undefined) {
      transaction.type = nextType;
    }
    if (body.date !== undefined) {
      transaction.date = parseDate(body.date).toISOString();
    }
    if (body.note !== undefined) {
      transaction.note =
        typeof body.note === "string" && body.note.trim().length
          ? body.note.trim().slice(0, 200)
          : null;
    }
    if (body.categoryId !== undefined) {
      transaction.categoryId = requireCategory(
        store,
        user.id,
        body.categoryId,
        nextType,
      );
    }
    transaction.updatedAt = new Date().toISOString();

    saveStore(store);
    return { transaction: toTransactionDTO(store, transaction) } as T;
  }

  if (match && method === "DELETE") {
    const user = requireUser(store);
    const index = store.transactions.findIndex(
      (item) => item.id === match[1] && item.userId === user.id,
    );
    if (index === -1) {
      throw new ApiError("Transaksi tidak ditemukan", 404);
    }
    store.transactions.splice(index, 1);
    saveStore(store);
    return { ok: true } as T;
  }

  if (pathname === "/api/stats" && method === "GET") {
    const user = requireUser(store);
    return computeStats(store, user.id) as T;
  }

  throw new ApiError("Endpoint tidak ditemukan", 404);
}
