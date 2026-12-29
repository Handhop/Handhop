/** Database errors look like "out_of_range: Enter a number from 1 to 10." The screen shows only the sentence. */
export function plainError(message: string | undefined | null): string {
  if (!message) return "Something went wrong. Please try again.";
  const match = /^[a-z_]+: ([\s\S]+)$/.exec(message);
  return match ? match[1] : "Something went wrong. Please try again.";
}
