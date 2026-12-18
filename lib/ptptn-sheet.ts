/**
 * Tab the PTPTN bookings are written to and counted from.
 *
 * Each intake gets its own tab; the tab must already exist in the spreadsheet
 * (GOOGLE_SHEETS_SPREADSHEET_ID). Override with GOOGLE_SHEETS_PTPTN_SHEET_NAME
 * when the next intake opens.
 *
 * Columns: A timestamp · B name · C phone · D date · E time slot ·
 *          F has Bank Islam account (Yes/No) · G page language (BM/EN)
 */
export const PTPTN_SHEET_NAME: string =
  process.env.GOOGLE_SHEETS_PTPTN_SHEET_NAME || "PTPTN_Jan27";
