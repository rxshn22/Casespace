/*
  The prompt someone types on Welcome before they have an account
  Kept for this browser tab only (sessionStorage) and handed to the first composer after sign in,
  so they never have to type it twice | it is the user's own words, never sample text
*/
const KEY = "casespace:pending-prompt";

export function savePendingPrompt(text: string) {
  try {
    if (text.trim()) sessionStorage.setItem(KEY, text.trim());
  } catch {
    // storage blocked: nothing to carry over
  }
}

/** returns the saved prompt once and clears it */
export function takePendingPrompt(): string | null {
  try {
    const text = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    return text;
  } catch {
    return null;
  }
}
