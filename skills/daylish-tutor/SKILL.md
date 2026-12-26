---
name: daylish-tutor
description: Tune and evaluate Daylish English answer grading across local Qwen models when changing lesson prompts, feedback, or acceptance criteria.
---

Run from the Daylish repository root on macOS. Read src/tutor/skills.py for the live rubric and src/tutor/server.py for language detection. The app runs Python directly. Editing this guide alone does not change grading.

1. Define the question, acceptable time frames and counterexamples before adjusting the model. Keep the HTML question and model prompt tied to QUESTION.
2. Test language, mechanics, grammar, time and relevance separately. A present-tense sentence can be grammatical yet fail the activity. Preserve past continuous, negation, names and intentional plurals. Keep the learner's facts intact.
3. Put new failure pairs and valid counterexamples into tests/tutor/dev.txt. Keep runtime logic independent of case content. Send English answers to the structured model with the original question. Use tests/test_tutor.py for stable invariants such as offset alignment. Suppress speculative rewrites and mark uncertain feedback.
4. Run python3 tests/test_tutor.py and TEST_OLLAMA=1 python3 tests/test_tutor.py after pulling both models. Compare false positives and missed errors on fresh answers outside the regression suite. Distinguish rule-only results from real model calls. Report model version, language detector, limitations and any skipped checks. Avoid inferring mobile performance from Mac measurements.

5. Follow docs/tutor-evaluation.md. Compare PROMPTS variants on dev only. Choose ACTIVE per model before viewing held-out results. Once held-out failures influence prompt design, reserve fresh unseen examples for the next independent estimate. Review error explanations manually because the exact-match metric only checks the sentence and context.
