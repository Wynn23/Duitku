export type TxTypeValue = "INCOME" | "EXPENSE";

export type TransactionDTO = {
  id: string;
  amount: number;
  type: TxTypeValue;
  note: string | null;
  date: string;
  categoryId: string | null;
  category: { id: string; name: string; color: string } | null;
};

export type CategoryDTO = {
  id: string;
  name: string;
  color: string;
  type: TxTypeValue;
};

export type Stats = {
  totals: { income: number; expense: number; balance: number };
  byCategory: { id: string; name: string; color: string; total: number }[];
  monthly: { month: string; income: number; expense: number }[];
  categoryCount: number;
  transactionCount: number;
};

export type UserDTO = {
  id: string;
  name: string;
  email: string;
  createdAt?: string;
};
