import { db } from "./db";
import { expenses, type InsertExpense, type Expense } from "@shared/schema";
import { desc, sql, eq } from "drizzle-orm";

export interface IStorage {
  createExpense(expense: InsertExpense): Promise<Expense>;
  getExpenses(limit?: number): Promise<Expense[]>;
  getMonthlyStats(): Promise<{ total: number; byCategory: Record<string, number>; recent: Expense[] }>;
}

export class DatabaseStorage implements IStorage {
  async createExpense(expense: InsertExpense): Promise<Expense> {
    const [newExpense] = await db.insert(expenses).values(expense).returning();
    return newExpense;
  }

  async getExpenses(limit = 50): Promise<Expense[]> {
    return await db.select().from(expenses).orderBy(desc(expenses.date)).limit(limit);
  }

  async getMonthlyStats(): Promise<{ total: number; byCategory: Record<string, number>; recent: Expense[] }> {
    const recent = await this.getExpenses(10);
    
    // Get all expenses to aggregate (in a real app, filter by month here)
    // For now, simple aggregation of everything
    const allExpenses = await db.select().from(expenses);
    
    const total = allExpenses.reduce((sum, e) => sum + e.amount, 0);
    const byCategory = allExpenses.reduce((acc, e) => {
      acc[e.category] = (acc[e.category] || 0) + e.amount;
      return acc;
    }, {} as Record<string, number>);

    return { total, byCategory, recent };
  }
}

export const storage = new DatabaseStorage();
