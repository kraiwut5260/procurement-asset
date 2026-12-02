import { nextDocNo as nextDocNoDb } from "./db";

export async function nextDocNo(docType: string, year = new Date().getFullYear()) {
  return nextDocNoDb(docType, year);
}
