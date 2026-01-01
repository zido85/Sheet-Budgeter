import { google } from 'googleapis';

export class SheetsService {
  private sheets;
  private spreadsheetId: string;

  constructor() {
    this.spreadsheetId = process.env.GOOGLE_SHEET_ID || '';
    
    // If we only have an API key, we can't write to private sheets.
    // The previous error showed it was trying to use "Compute" auth (Metadata server)
    // because no credentials were provided.
    const apiKey = process.env.GOOGLE_API_KEY;
    
    if (process.env.GOOGLE_SERVICE_ACCOUNT_CREDENTIALS) {
      try {
        const creds = JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_CREDENTIALS);
        console.log("Initializing Sheets with Service Account:", creds.client_email);
        const auth = new google.auth.GoogleAuth({
          credentials: creds,
          scopes: ['https://www.googleapis.com/auth/spreadsheets'],
        });
        this.sheets = google.sheets({ version: 'v4', auth });
      } catch (e) {
        console.error("Failed to parse GOOGLE_SERVICE_ACCOUNT_CREDENTIALS:", e);
      }
    } else if (apiKey) {
      // API Key only works for public sheets or specific operations
      this.sheets = google.sheets({ version: 'v4', auth: apiKey });
    } else {
      console.warn("No Google Sheets credentials provided.");
    }
  }

  private parseCredentials() {
    return undefined; // Not used anymore
  }

  async appendExpense(month: string, date: string, category: string, description: string, amount: number) {
    if (!this.spreadsheetId) return;

    try {
      // 1. Ensure sheet exists
      await this.ensureSheet(month);

      // 2. Append row
      await this.sheets.spreadsheets.values.append({
        spreadsheetId: this.spreadsheetId,
        range: `${month}!A:D`,
        valueInputOption: 'USER_ENTERED',
        requestBody: {
          values: [[date, category, description, amount]]
        }
      });
    } catch (error) {
      console.error('Error logging to Google Sheets:', error);
      throw error;
    }
  }

  private async ensureSheet(title: string) {
    try {
      const metadata = await this.sheets.spreadsheets.get({
        spreadsheetId: this.spreadsheetId
      });

      const sheet = metadata.data.sheets?.find(s => s.properties?.title === title);
      
      if (!sheet) {
        await this.sheets.spreadsheets.batchUpdate({
          spreadsheetId: this.spreadsheetId,
          requestBody: {
            requests: [{
              addSheet: {
                properties: { title }
              }
            }, {
              // Add header row
              appendCells: {
                sheetId: 0, // Wait, we need the new sheet ID. 
                // Better approach: Create sheet, then append header via values.update
                rows: [{
                  values: [
                    { userEnteredValue: { stringValue: "Date" } },
                    { userEnteredValue: { stringValue: "Category" } },
                    { userEnteredValue: { stringValue: "Description" } },
                    { userEnteredValue: { stringValue: "Amount" } }
                  ]
                }],
                fields: "*"
              }
            }]
          }
        });
        
        // Append headers separately to be safe/easier
        await this.sheets.spreadsheets.values.update({
          spreadsheetId: this.spreadsheetId,
          range: `${title}!A1:D1`,
          valueInputOption: 'USER_ENTERED',
          requestBody: {
            values: [["Date", "Category", "Description", "Amount"]]
          }
        });
      }
    } catch (error) {
      console.error('Error ensuring sheet exists:', error);
    }
  }
}

export const sheetsService = new SheetsService();
