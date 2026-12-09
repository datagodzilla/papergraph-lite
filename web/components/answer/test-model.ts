import type { AnswerModel } from "@/lib/answer/model";
import type { ChatMessage } from "@/lib/answer/types";

/** How long the scripted model "writes" for, so a browser test can start a new search while it runs. */
const WRITE_MS = 1500;

/** The first sentence in a prompt, read from its JSON block. Null when there is none. */
function firstSentence(messages: ChatMessage[]): { id: string; text: string } | null {
  const user = messages.find((m) => m.role === "user")?.content ?? "";
  const start = user.indexOf("[");
  const end = user.lastIndexOf("]");
  if (start < 0 || end < start) return null;
  try {
    const items = JSON.parse(user.slice(start, end + 1)) as { sentence_id: string; text: string }[];
    return items[0] ? { id: items[0].sentence_id, text: items[0].text } : null;
  } catch {
    return null;
  }
}

/**
 * The model the browser tests use (NEXT_PUBLIC_TEST_FAKE_MODEL=1): it downloads nothing and, after a short wait,
 * answers with the first sentence it was given, cited to itself, so every check passes. For tests only.
 */
export function createScriptedModel(): AnswerModel {
  const wait = (ms: number, signal?: AbortSignal) =>
    new Promise<void>((resolve, reject) => {
      if (signal?.aborted) return reject(new DOMException("Aborted", "AbortError"));
      const t = setTimeout(resolve, ms);
      signal?.addEventListener("abort", () => {
        clearTimeout(t);
        reject(new DOMException("Aborted", "AbortError"));
      }, { once: true });
    });
  return {
    async load(onProgress, signal) {
      onProgress(0.5);
      await wait(50, signal);
      onProgress(1);
    },
    async generate(messages, { signal }) {
      await wait(WRITE_MS, signal);
      const s = firstSentence(messages);
      if (!s) return JSON.stringify({ status: "not_enough_evidence", claims: [] });
      return JSON.stringify({ status: "answered", claims: [{ text: s.text, sentence_ids: [s.id] }] });
    },
  };
}
