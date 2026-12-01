export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 p-6">
      <h1 className="text-2xl font-semibold">PaperGraph Lite</h1>
      <form className="flex flex-col gap-2">
        <label htmlFor="question" className="text-sm font-medium">
          Your question
        </label>
        <textarea
          id="question"
          name="question"
          rows={3}
          placeholder="Ask about the evidence"
          className="w-full rounded-md border bg-background p-2 text-sm"
        />
      </form>
    </main>
  );
}
