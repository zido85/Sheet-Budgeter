import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { startBot } from "./bot";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  // Start the bot
  startBot();

  // Seed data if empty
  const existing = await storage.getExpenses(1);
  if (existing.length === 0) {
    console.log("Seeding database...");
    await storage.createExpense({ 
      amount: 4.50, 
      description: "Morning Coffee", 
      category: "food", 
      rawMessage: "Coffee 4.50",
      date: new Date()
    });
    await storage.createExpense({ 
      amount: 15.00, 
      description: "Uber to work", 
      category: "transport", 
      rawMessage: "Uber 15",
      date: new Date()
    });
     await storage.createExpense({ 
      amount: 120.00, 
      description: "Weekly Groceries", 
      category: "food", 
      rawMessage: "Groceries 120 food",
      date: new Date()
    });
  }

  app.get(api.expenses.list.path, async (req, res) => {
    const expenses = await storage.getExpenses();
    res.json(expenses);
  });

  app.get(api.expenses.stats.path, async (req, res) => {
    const stats = await storage.getMonthlyStats();
    res.json(stats);
  });

  return httpServer;
}
