import { pgTable, text, serial, integer, timestamp, doublePrecision } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const expenses = pgTable("expenses", {
  id: serial("id").primaryKey(),
  amount: doublePrecision("amount").notNull(),
  description: text("description").notNull(),
  category: text("category").notNull(),
  rawMessage: text("raw_message"),
  date: timestamp("date").defaultNow().notNull(),
  telegramMessageId: integer("telegram_message_id"),
  googleSheetRow: integer("google_sheet_row"), // To track sync status
});

export const insertExpenseSchema = createInsertSchema(expenses).omit({ 
  id: true, 
  date: true 
});

export type Expense = typeof expenses.$inferSelect;
export type InsertExpense = z.infer<typeof insertExpenseSchema>;

export const CATEGORIES = [
  "food",
  "transport", 
  "shopping",
  "bills",
  "entertainment",
  "health",
  "other"
] as const;

export type Category = typeof CATEGORIES[number];
