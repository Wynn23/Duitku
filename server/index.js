import "dotenv/config";
import express from "express";
import cookieParser from "cookie-parser";
import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { z } from "zod";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { PrismaClient } from "@prisma/client";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT ?? 5177);
const IS_PROD = process.env.NODE_ENV === "production";
const COOKIE_NAME = "finance_token";
const SESSION_MAX_AGE = 7 * 24 * 60 * 60 * 1000;
const secret = new TextEncoder().encode(
  process.env.AUTH_SECRET ?? "development-secret-please-change",
);

const prisma = new PrismaClient();

const DEFAULT_CATEGORIES = [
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

const asyncHandler = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);

function signSession(userId) {
  return new SignJWT({ sub: userId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret);
}

async function getUserId(req) {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret);
    return typeof payload.sub === "string" ? payload.sub : null;
  } catch {
    return null;
  }
}

function setSessionCookie(res, token) {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: IS_PROD,
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

function clearSessionCookie(res) {
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    sameSite: "lax",
    secure: IS_PROD,
    path: "/",
  });
}

function serializeTransaction(tx) {
  return {
    id: tx.id,
    amount: Number(tx.amount),
    type: tx.type,
    note: tx.note,
    date: tx.date.toISOString(),
    categoryId: tx.categoryId,
    category: tx.category
      ? {
          id: tx.category.id,
          name: tx.category.name,
          color: tx.category.color,
        }
      : null,
  };
}

function parseDateInput(value) {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

async function getCurrentUser(userId) {
  return prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true, createdAt: true },
  });
}

const requireAuth = asyncHandler(async (req, res, next) => {
  const userId = await getUserId(req);
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  req.userId = userId;
  next();
});

const credentialsSchema = z.object({
  name: z.string().trim().min(1, "Nama wajib diisi").max(80),
  email: z.string().trim().email("Email tidak valid").max(160),
  password: z.string().min(6, "Password minimal 6 karakter").max(100),
});

const loginSchema = z.object({
  email: z.string().trim().email("Email tidak valid"),
  password: z.string().min(1, "Password wajib diisi"),
});

const createTransactionSchema = z.object({
  amount: z.number().positive("Nominal harus lebih dari 0"),
  type: z.enum(["INCOME", "EXPENSE"]),
  note: z.string().trim().max(200).optional().nullable(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal tidak valid"),
  categoryId: z.string().optional().nullable(),
});

const updateTransactionSchema = z.object({
  amount: z.number().positive("Nominal harus lebih dari 0").optional(),
  type: z.enum(["INCOME", "EXPENSE"]).optional(),
  note: z.string().trim().max(200).optional().nullable(),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal tidak valid")
    .optional(),
  categoryId: z.string().optional().nullable(),
});

function firstIssue(parsed) {
  return parsed.error.issues[0]?.message ?? "Data tidak valid";
}

const app = express();
app.use(express.json());
app.use(cookieParser());

app.post(
  "/api/auth/register",
  asyncHandler(async (req, res) => {
    const parsed = credentialsSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: firstIssue(parsed) });
      return;
    }

    const { name, password } = parsed.data;
    const email = parsed.data.email.toLowerCase();

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      res.status(409).json({ error: "Email sudah terdaftar" });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        categories: {
          create: DEFAULT_CATEGORIES.map((category) => ({
            name: category.name,
            color: category.color,
            type: category.type,
          })),
        },
      },
    });

    const token = await signSession(user.id);
    setSessionCookie(res, token);
    res.status(201).json({
      user: { id: user.id, name: user.name, email: user.email },
    });
  }),
);

app.post(
  "/api/auth/login",
  asyncHandler(async (req, res) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: firstIssue(parsed) });
      return;
    }

    const email = parsed.data.email.toLowerCase();
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      res.status(401).json({ error: "Email atau password salah" });
      return;
    }

    const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: "Email atau password salah" });
      return;
    }

    const token = await signSession(user.id);
    setSessionCookie(res, token);
    res.json({ user: { id: user.id, name: user.name, email: user.email } });
  }),
);

app.post("/api/auth/logout", (req, res) => {
  clearSessionCookie(res);
  res.json({ ok: true });
});

app.get(
  "/api/auth/me",
  asyncHandler(async (req, res) => {
    const userId = await getUserId(req);
    if (!userId) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    const user = await getCurrentUser(userId);
    if (!user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    res.json({ user });
  }),
);

app.get(
  "/api/categories",
  requireAuth,
  asyncHandler(async (req, res) => {
    const categories = await prisma.category.findMany({
      where: { userId: req.userId },
      orderBy: [{ type: "asc" }, { name: "asc" }],
      select: { id: true, name: true, color: true, type: true },
    });
    res.json({ categories });
  }),
);

app.get(
  "/api/transactions",
  requireAuth,
  asyncHandler(async (req, res) => {
    const transactions = await prisma.transaction.findMany({
      where: { userId: req.userId },
      include: { category: true },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      take: 500,
    });
    res.json({ transactions: transactions.map(serializeTransaction) });
  }),
);

app.post(
  "/api/transactions",
  requireAuth,
  asyncHandler(async (req, res) => {
    const parsed = createTransactionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: firstIssue(parsed) });
      return;
    }

    const { amount, type, note, date, categoryId } = parsed.data;
    const parsedDate = parseDateInput(date);
    if (!parsedDate) {
      res.status(400).json({ error: "Tanggal tidak valid" });
      return;
    }

    if (categoryId) {
      const category = await prisma.category.findFirst({
        where: { id: categoryId, userId: req.userId },
      });
      if (!category) {
        res.status(400).json({ error: "Kategori tidak ditemukan" });
        return;
      }
      if (category.type !== type) {
        res
          .status(400)
          .json({ error: "Kategori tidak sesuai dengan jenis transaksi" });
        return;
      }
    }

    const transaction = await prisma.transaction.create({
      data: {
        amount: Math.round(amount),
        type,
        note: note?.length ? note : null,
        date: parsedDate,
        categoryId: categoryId ?? null,
        userId: req.userId,
      },
      include: { category: true },
    });

    res
      .status(201)
      .json({ transaction: serializeTransaction(transaction) });
  }),
);

app.patch(
  "/api/transactions/:id",
  requireAuth,
  asyncHandler(async (req, res) => {
    const existing = await prisma.transaction.findFirst({
      where: { id: req.params.id, userId: req.userId },
    });
    if (!existing) {
      res.status(404).json({ error: "Transaksi tidak ditemukan" });
      return;
    }

    const parsed = updateTransactionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: firstIssue(parsed) });
      return;
    }

    const data = parsed.data;
    const nextType = data.type ?? existing.type;

    if (data.categoryId) {
      const category = await prisma.category.findFirst({
        where: { id: data.categoryId, userId: req.userId },
      });
      if (!category) {
        res.status(400).json({ error: "Kategori tidak ditemukan" });
        return;
      }
      if (category.type !== nextType) {
        res
          .status(400)
          .json({ error: "Kategori tidak sesuai dengan jenis transaksi" });
        return;
      }
    }

    let parsedDate;
    if (data.date) {
      parsedDate = parseDateInput(data.date);
      if (!parsedDate) {
        res.status(400).json({ error: "Tanggal tidak valid" });
        return;
      }
    }

    const transaction = await prisma.transaction.update({
      where: { id: existing.id },
      data: {
        ...(data.amount !== undefined
          ? { amount: Math.round(data.amount) }
          : {}),
        ...(data.type !== undefined ? { type: data.type } : {}),
        ...(data.note !== undefined
          ? { note: data.note?.length ? data.note : null }
          : {}),
        ...(parsedDate ? { date: parsedDate } : {}),
        ...(data.categoryId !== undefined
          ? { categoryId: data.categoryId || null }
          : {}),
      },
      include: { category: true },
    });

    res.json({ transaction: serializeTransaction(transaction) });
  }),
);

app.delete(
  "/api/transactions/:id",
  requireAuth,
  asyncHandler(async (req, res) => {
    const existing = await prisma.transaction.findFirst({
      where: { id: req.params.id, userId: req.userId },
    });
    if (!existing) {
      res.status(404).json({ error: "Transaksi tidak ditemukan" });
      return;
    }
    await prisma.transaction.delete({ where: { id: existing.id } });
    res.json({ ok: true });
  }),
);

app.get(
  "/api/stats",
  requireAuth,
  asyncHandler(async (req, res) => {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth() - 5, 1);

    const [totals, expenseGroups, categories, transactionCount, recentTx] =
      await Promise.all([
        prisma.transaction.groupBy({
          by: ["type"],
          where: { userId: req.userId },
          _sum: { amount: true },
        }),
        prisma.transaction.groupBy({
          by: ["categoryId"],
          where: { userId: req.userId, type: "EXPENSE" },
          _sum: { amount: true },
        }),
        prisma.category.findMany({
          where: { userId: req.userId },
          select: { id: true, name: true, color: true },
        }),
        prisma.transaction.count({ where: { userId: req.userId } }),
        prisma.transaction.findMany({
          where: { userId: req.userId, date: { gte: start } },
          select: { type: true, amount: true, date: true },
        }),
      ]);

    const income = Number(
      totals.find((t) => t.type === "INCOME")?._sum.amount ?? 0,
    );
    const expense = Number(
      totals.find((t) => t.type === "EXPENSE")?._sum.amount ?? 0,
    );

    const categoryMap = new Map(categories.map((c) => [c.id, c]));
    const byCategory = expenseGroups
      .map((group) => {
        const category = group.categoryId
          ? categoryMap.get(group.categoryId)
          : undefined;
        return {
          id: group.categoryId ?? "uncategorized",
          name: category?.name ?? "Tanpa kategori",
          color: category?.color ?? "#94a3b8",
          total: Number(group._sum.amount ?? 0),
        };
      })
      .filter((item) => item.total > 0)
      .sort((a, b) => b.total - a.total);

    const monthBuckets = new Map();
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      monthBuckets.set(key, { income: 0, expense: 0 });
    }

    for (const tx of recentTx) {
      const d = tx.date;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const bucket = monthBuckets.get(key);
      if (!bucket) continue;
      const amount = Number(tx.amount);
      if (tx.type === "INCOME") bucket.income += amount;
      else bucket.expense += amount;
    }

    const monthly = Array.from(monthBuckets.entries()).map(
      ([month, value]) => ({ month, ...value }),
    );

    res.json({
      totals: { income, expense, balance: income - expense },
      byCategory,
      monthly,
      categoryCount: categories.length,
      transactionCount,
    });
  }),
);

const distDir = path.join(__dirname, "..", "dist");
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api")) {
      next();
      return;
    }
    res.sendFile(path.join(distDir, "index.html"));
  });
}

app.use((req, res) => {
  res.status(404).json({ error: "Endpoint tidak ditemukan" });
});

app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(500).json({ error: "Terjadi kesalahan pada server" });
});

app.listen(PORT, "127.0.0.1", () => {
  console.log(`API Duitku berjalan di http://127.0.0.1:${PORT}`);
});
