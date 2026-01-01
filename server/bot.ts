import TelegramBot from 'node-telegram-bot-api';
import { storage } from './storage';
import { sheetsService } from './sheets';
import { format } from 'date-fns';
import { CATEGORIES } from '@shared/schema';

// Minimal parser for "Item 10 category" or "Item 10"
function parseMessage(text: string) {
  // Regex to match: Description (Amount) (Category?)
  // This is a simple heuristic. 
  // Pattern 1: "Coffee 4.50" -> Coffee, 4.50, other
  // Pattern 2: "Lunch 15 food" -> Lunch, 15, food
  
  const parts = text.split(' ');
  if (parts.length < 2) return null;

  // Last part might be category?
  let category = 'other';
  let amount = parseFloat(parts[parts.length - 1]);
  let descriptionParts = parts.slice(0, -1);

  if (isNaN(amount)) {
    // Maybe last part is category?
    const potentialCategory = parts[parts.length - 1].toLowerCase();
    if (CATEGORIES.includes(potentialCategory as any)) {
      category = potentialCategory;
      amount = parseFloat(parts[parts.length - 2]);
      descriptionParts = parts.slice(0, -2);
    }
  }

  if (isNaN(amount)) return null;

  const description = descriptionParts.join(' ');
  return { description, amount, category };
}

export function startBot() {
  const token = process.env.TG_BOT_TOKEN;
  if (!token) {
    console.log("TG_BOT_TOKEN not set, bot disabled.");
    return;
  }

  const bot = new TelegramBot(token, { polling: true });

  bot.onText(/\/start/, (msg) => {
    bot.sendMessage(msg.chat.id, "Welcome! Send expenses like 'Coffee 4.50' or 'Lunch 15 food'.");
  });

  bot.onText(/\/help/, (msg) => {
    const categories = CATEGORIES.join(', ');
    bot.sendMessage(msg.chat.id, `Format: Description Amount [Category]\nCategories: ${categories}`);
  });

  bot.onText(/\/total/, async (msg) => {
    try {
      const stats = await storage.getMonthlyStats();
      let response = `Total: $${stats.total.toFixed(2)}\n\nBy Category:\n`;
      for (const [cat, amt] of Object.entries(stats.byCategory)) {
        response += `${cat}: $${amt.toFixed(2)}\n`;
      }
      bot.sendMessage(msg.chat.id, response);
    } catch (e) {
      bot.sendMessage(msg.chat.id, "Error calculating totals.");
    }
  });

  bot.on('message', async (msg) => {
    if (!msg.text || msg.text.startsWith('/')) return;

    const parsed = parseMessage(msg.text);
    if (!parsed) {
      bot.sendMessage(msg.chat.id, "Could not parse. Try: 'Coffee 4.50'");
      return;
    }

    try {
      // 1. Save to DB
      const expense = await storage.createExpense({
        amount: parsed.amount,
        description: parsed.description,
        category: parsed.category,
        rawMessage: msg.text,
        telegramMessageId: msg.message_id
      });

      // 2. Sync to Sheets (Fire and forget, or await?)
      const month = format(new Date(), 'MMM yyyy'); // Jan 2026
      const dateStr = format(new Date(), 'yyyy-MM-dd HH:mm');
      
      try {
        console.log("Attempting Google Sheets sync for expense:", parsed.description);
        await sheetsService.appendExpense(
          month, 
          dateStr, 
          parsed.category, 
          parsed.description, 
          parsed.amount
        );
        console.log("Google Sheets sync successful");
        bot.sendMessage(msg.chat.id, `✅ Saved: ${parsed.description} - ${parsed.amount} (${parsed.category})`);
      } catch (sheetError: any) {
        console.error("Sheet sync error:", sheetError);
        const errorMsg = sheetError.message || "Unknown error";
        bot.sendMessage(msg.chat.id, `✅ Saved to DB, but Sheets sync failed (${errorMsg}). Please check if you have shared the sheet with your service account email.`);
      }

    } catch (e) {
      console.error("Bot error:", e);
      bot.sendMessage(msg.chat.id, "Error saving expense.");
    }
  });

  console.log("Telegram Bot started!");
}
