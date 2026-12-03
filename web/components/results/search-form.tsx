"use client";

import * as React from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PrivacyNotice } from "@/components/privacy-notice";
import { Textarea } from "@/components/ui/textarea";

/** The question box. Search starts only on submit. */
export function SearchForm({
  question,
  onQuestionChange,
  onSearch,
}: {
  question: string;
  onQuestionChange: (value: string) => void;
  onSearch: () => void;
}) {
  return (
    <form
      className="flex w-full flex-col gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        onSearch();
      }}
    >
      <label htmlFor="question" className="text-sm font-medium">
        Your question
      </label>
      <Textarea
        id="question"
        name="question"
        rows={3}
        value={question}
        onChange={(e) => onQuestionChange(e.target.value)}
        placeholder="Ask about the evidence"
        aria-describedby="question-note"
      />
      <PrivacyNotice id="question-note" />
      <div className="flex">
        <Button type="submit">
          Search PubMed
        </Button>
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
      <label htmlFor="sent-query" className="text-sm font-medium">
        Query sent to PubMed (you can edit it)
      </label>
      <div className="flex w-full flex-col gap-2 sm:flex-row">
        <Input
          id="sent-query"
          name="query"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          className="min-w-0 flex-1"
        />
        <Button type="submit" variant="outline" disabled={busy}>
          Search with this query
        </Button>
      </div>
    </form>
  );
}
