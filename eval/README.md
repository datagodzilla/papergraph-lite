# eval/

Gold sets for SPEC-001 §6. Build them from synthetic data whose answers are known by construction where
you can, and record who labelled anything else. LangSmith evals run in Actions or on Max's Mac, never in the
visitor's browser (SPEC-002 D6), with `langsmith` 0.14.1 (SPEC-002 D10), added to `web/package.json` when the eval job is built. Never save
PaperGraph's held-out data or any article text here.
