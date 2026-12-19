"use client";

import { SearchIcon } from "lucide-react";
import * as React from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PrivacyNotice } from "@/components/privacy-notice";
import { Textarea } from "@/components/ui/textarea";
import { EXAMPLE_QUESTIONS } from "@/lib/config";

/** The question box. Search starts on submit, or when an example button is clicked (SPEC-030 D7). */
export function SearchForm({
  question,
  onQuestionChange,
  onSearch,
  onExample,
  busy,
}: {
  question: string;
  onQuestionChange: (value: string) => void;
  onSearch: () => void;
  onExample: (question: string) => void;
  busy: boolean;
}) {
  return (
    <form
      className="flex w-full flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        onSearch();
      }}
    >
      <label htmlFor="question" className="sr-only">
        Your question
      </label>
      {/* The notice comes before the button in the markup, so Tab from the question reaches Search PubMed first (I1);
          the grid shows the button beside the box. */}
      <div className="grid w-full gap-x-2.5 gap-y-3 sm:grid-cols-[minmax(0,1fr)_auto]">
        <div className="relative min-w-0 sm:col-start-1 sm:row-start-1">
          <SearchIcon aria-hidden="true" className="pointer-events-none absolute top-4 left-3.5 size-5 text-muted-foreground" />
          <Textarea
            id="question"
            name="question"
            rows={2}
            value={question}
            onChange={(e) => onQuestionChange(e.target.value)}
            placeholder="Ask about the evidence"
            aria-describedby="question-note"
            className="min-h-14 rounded-xl border-[1.5px] bg-card py-3.5 pl-11 text-base md:text-base"
          />
        </div>
        <div id="privacy" className="scroll-mt-4 sm:col-span-2 sm:row-start-2">
          <PrivacyNotice id="question-note" />
        </div>
        <Button
          type="submit"
          size="lg"
          className="h-auto min-h-13 rounded-xl px-6 text-base font-semibold sm:col-start-2 sm:row-start-1 sm:min-w-40"
        >
          Search PubMed
        </Button>
      </div>
      <div role="group" aria-labelledby="example-label" className="flex flex-wrap items-center gap-2">
        <span id="example-label" className="text-[13px] text-muted-foreground">
          Try an example:
        </span>
        {EXAMPLE_QUESTIONS.map((q) => (
          <Button
            key={q}
            type="button"
            variant="outline"
            size="sm"
            disabled={busy}
            onClick={() => onExample(q)}
            className="h-auto min-h-9 max-w-full rounded-full bg-subtle px-3.5 py-1.5 text-left text-[13px] font-normal whitespace-normal text-foreground-2"
          >
            {q}
          </Button>
        ))}
      </div>
    </form>
  );
}

/** Shows the exact query that was sent and lets the visitor edit it and search again. */
export function QueryEditor({
  sent,
  onRun,
  busy,
}: {
  sent: string;
  onRun: (query: string) => void;
  busy: boolean;
}) {
  const [draft, setDraft] = React.useState(sent);
  return (
    <form
      className="flex w-full flex-col gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        onRun(draft);
      }}
    >
      <label htmlFor="sent-query" className="text-[13px] font-medium text-foreground-2">
        Query sent to PubMed (you can edit it)
      </label>
      <div className="flex w-full flex-col gap-2 sm:flex-row">
        <Input
          id="sent-query"
          name="query"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          className="min-w-0 flex-1 bg-card font-mono text-xs"
        />
        <Button type="submit" variant="outline" disabled={busy}>
          Search with this query
        </Button>
      </div>
    </form>
  );
}
