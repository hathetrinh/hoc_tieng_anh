# Repository Guidelines

## Project Structure

The `learn_english` workspace currently contains no application code, tests, or assets. Use the following layout as a starting point unless the chosen framework provides its own conventions.

- Place application modules in `src/`, grouped by feature.
- Keep automated tests in `tests/`, mirroring the source layout.
- Store lesson content and media in `assets/`. Use descriptive names such as `assets/audio/greetings-01.mp3`.

Create directories as needed. Keep generated files and local configuration out of version control.

## Local Development

No build, run, lint, or test commands are configured yet. When introducing the first runnable feature, add a `README.md` with the required runtime version, dependency installation steps, and exact commands for starting the application and running tests. Verify those steps from a clean checkout and update this guide with the working commands.

## Coding Style and Naming

Follow the selected language’s standard formatter and indentation rules. Until a formatter is configured, use spaces for indentation and keep the width consistent within each file. Use descriptive names that reflect the operation, such as `check_answer` in Python or `checkAnswer` in JavaScript.

## Testing

No testing framework or coverage threshold has been established. Add tests alongside each feature and name them after the behavior they verify. For example, an answer checker should have cases for correct, incorrect, and blank responses. Include a regression test with each bug fix when practical.

## Commits and Pull Requests

This workspace has no Git history to establish a commit convention. Once Git is initialized, use short, imperative commit subjects such as `Add vocabulary review exercises`.

In each pull request, summarize the change, link relevant issues, and list the checks you ran. Include screenshots for visible interface changes and mention any checks you could not run.
