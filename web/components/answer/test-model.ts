import type { AnswerModel } from "@/lib/answer/model";
import { LABEL_SYSTEM_PROMPT } from "@/lib/evidence/label-prompt";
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
 * Synthetic labels for the metric-label request (SPEC-031 D2): a candidate whose `raw` text is a key here gets that
 * kind. The values are the ones the browser tests' invented abstracts contain (e2e/results.spec.ts).
 */
const SCRIPTED_LABELS: Record<string, string> = { "0.71 (95% CI 0.69-0.73)": "auc", "0.71": "auc", "1200": "n", "1,204": "n", "0.81": "auc" };

/** The `[[id: raw]]` markers of a label request's user message, in order. */
function labelMarkers(messages: ChatMessage[]): { id: string; raw: string }[] {
  const user = messages.find((m) => m.role === "user")?.content ?? "";
  return [...user.matchAll(/\[\[([^\]]*?): ([^\]]*?)\]\]/g)].map((m) => ({ id: m[1]!, raw: m[2]! }));
}

/**
 * The model the browser tests use (NEXT_PUBLIC_TEST_FAKE_MODEL=1): it downloads nothing and, after a short wait,
 * picks the first sentence it was given (SPEC-023 D1). For tests only.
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
    async generate(messages, { signal, onStart }) {
      if (messages.find((m) => m.role === "system")?.content === LABEL_SYSTEM_PROMPT) {
        // A label request: answer at once with a kind for each marked number the synthetic map knows.
        if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
        onStart?.();
        const labels = labelMarkers(messages).flatMap((m) => (SCRIPTED_LABELS[m.raw] ? [{ id: m.id, kind: SCRIPTED_LABELS[m.raw] }] : []));
        return JSON.stringify({ labels });
      }
      if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
      onStart?.();
      await wait(WRITE_MS, signal);
      const s = firstSentence(messages);
      if (!s) return JSON.stringify({ status: "not_enough_evidence", sentence_ids: [] });
      return JSON.stringify({ status: "answered", sentence_ids: [s.id] });
    },
  };
}
