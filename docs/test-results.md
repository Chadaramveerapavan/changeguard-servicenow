# Test results

All tests were run on a Personal Developer Instance with test CIs (a Linux server, two applications and one unrelated CI).

| # | Test | Expected | Result |
|---|---|---|---|
| 1 | Production server, 2 dependent apps, backout plan filled | 70, High | Pass |
| 2 | Production application, 1 dependent app, backout plan filled | 40, Medium | Pass |
| 3 | Production server, 2 dependent apps, backout plan empty | 100, High | Pass |
| 4 | Non-production CI, no dependents, backout plan empty | 30, Low | Pass |
| 5 | Non-production CI, no dependents, backout plan filled | 0, Low ("no risk factors") | Pass |
| 6 | CI cleared on an existing change | AI explanation is cleared | Pass |
| 7 | Wrong Groq key (HTTP 401) | Change saves, fallback text shown, error logged | Pass |
| 8 | Real key restored | AI explanation generated | Pass |
| 9 | Dictionary read-only vs Table API write | Write ignored | Pass |
| 10 | Dictionary read-only vs server-side Business Rule | Rule can still write | Pass |
| 11 | CI or backout plan edited, or CI cleared, while the AI is working (tested with a 10 second delay added to the rule) | Old answer skipped, new run saves the correct one, field stays empty when the CI is cleared | Pass |

## Bugs found and fixed during testing

- `JSON.parse` ran before the status check, so a failed call crashed the rule silently.
- Low-risk changes had empty `risk_reasons`, so the AI answered "assessment incomplete". Fixed with a default text.
- The backout-plan check was inverted after a refactor (missing `=== ''`). Found by live tests and fixed.
- The `clearValue` function did not clear the field. Replaced with `setValue('...', '')`.
- The Production check only worked for server CIs. Now it uses the CI's own class.
