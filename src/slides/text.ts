/** Letters in the longest word. Text is sized by it, so words never break in the middle. */
export const longestWord = (text: string) => Math.max(...text.split(/[\s-]/).map((word) => word.length));
