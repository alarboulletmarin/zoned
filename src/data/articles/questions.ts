/**
 * The questions of an article and their answers, as plain text: each `###`
 * heading and the paragraph under it. Feeds the FAQ structured data, so what
 * search engines read is what the page shows.
 */
export function articleQuestions(content: string): { question: string; answer: string }[] {
  return [...content.matchAll(/^### (.+)\n+(.+)$/gm)].map(([, question, answer]) => ({
    question,
    answer: answer.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/\*\*/g, ""),
  }));
}
