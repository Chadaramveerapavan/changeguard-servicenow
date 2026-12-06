# ChangeGuard: governed AI change-risk assistant for ServiceNow

ChangeGuard checks the risk of a Change Request when it is saved. A fixed set of rules decides the risk. An AI model only **explains** the result in plain English. The AI never changes the score.

Built on a ServiceNow Personal Developer Instance (Global scope) by Veera Pavan Chadaram.

## What it does

When a user picks a Configuration Item (CI) on a Change Request:

1. **Blast radius:** finds every CI that depends on the changed CI, directly or through other CIs (CMDB relationship "Depends on::Used by").
2. **Risk score** (rule-based and predictable):

   | Rule | Points |
   |---|---|
   | CI is in Production (class-aware: servers, applications and any class with `used_for`) | +40 |
   | 2 or more impacted CIs | +30 |
   | Backout plan is empty (spaces only counts as empty) | +30 |

   70 or more = **High**, 40 to 69 = **Medium**, below 40 = **Low**.
3. **On-form messages:** Risk level and score, impacted CIs, and the reasons.
4. **AI explanation:** a few seconds later, a custom field shows a 2 to 3 sentence explanation written by an AI model (Groq API).

## Why "governed" AI

| Control | How it is done |
|---|---|
| AI cannot change the decision | The score is calculated by rules. The AI only receives it and explains it. |
| AI never blocks the user | The AI call is **async** (background job), so saving the form is not slowed down. |
| Failure is safe | On any failure (wrong key, timeout, empty answer) the form shows a clear fallback text and the error is logged. |
| No stale answers | Before saving, the rule re-reads the record. If the CI or backout plan changed while the AI was working, the old answer is dropped. |
| Secrets are not in code | API key, model and prompt are System Properties. The key is a private property. |
| Field is protected | The explanation field is read-only (dictionary entry), so users and the Table API cannot overwrite it. |
| Prompt injection | The prompt tells the model to treat user-written text only as data, never as instructions. |
| Cleared when not valid | If the CI is removed, the old explanation is cleared. |

## Architecture

```
User saves Change Request
        |
        +--> BR (before, order 5)  Clear AI Explanation   -> clears field if CI is emptied
        +--> BR (before, order 10) Show Blast Radius      -> on-form messages
        |        uses ChangeGuardBlastRadius + ChangeGuardRiskScore
        |
        +--> BR (async,  order 40) AI Explanation
                 1. same blast radius + score
                 2. send data + system prompt to Groq (RESTMessageV2, 20 s timeout)
                 3. check status, check the answer
                 4. re-read the record (stale check) -> save to u_changeguard_ai_explanation
```

## Components

| Type | Name | File |
|---|---|---|
| Script Include | `ChangeGuardBlastRadius` | `scripts/script-includes/ChangeGuardBlastRadius.js` |
| Script Include | `ChangeGuardRiskScore` | `scripts/script-includes/ChangeGuardRiskScore.js` |
| Business Rule (before) | ChangeGuard Clear AI Explanation | `scripts/business-rules/ChangeGuardClearAIExplanation.js` |
| Business Rule (before) | ChangeGuard Show Blast Radius | `scripts/business-rules/ChangeGuardShowBlastRadius.js` |
| Business Rule (async) | ChangeGuard AI Explanation | `scripts/business-rules/ChangeGuardAIExplanation.js` |
| System Properties and field | key, model, prompt, custom field | `config/` |

## Setup

1. Create the custom field and the system properties from `config/system-properties.md`. Get a free key at console.groq.com. **Do not commit your key.**
2. Create the two Script Includes (Global, accessible from all scopes).
3. Create the three Business Rules on `change_request` with the settings in the file headers.
4. Create CMDB test data: a Production server, applications that depend on it, and a non-Production CI.
5. Create a Change Request with the CI and a backout plan, save, wait about 15 seconds and refresh.

## Test results

See `docs/test-results.md`. Every risk level (High, Medium and Low), the failure path and the field protection were tested live.

## Screenshots

Put your screenshots in `screenshots/` (High, Medium, Low, CMDB relationships, failure log). Cover the API key.

## Known limits (honest notes)

- The AI explanation appears a few seconds after save. This is how async rules work.
- The scoring rules are simple on purpose (3 rules). Weights are numbers in the script and can be tuned.
- The API key is a private system property. For production, use Credential storage (Connection and Credential alias).
- Native `Risk` field on the change is separate from ChangeGuard's risk.
- Built as a global-scope portfolio project, not a scoped app.

## Skills shown

Script Includes, Business Rules (before and async), GlideRecord, CMDB relationships and class inheritance, REST integration (RESTMessageV2), system properties, dictionary read-only versus UI Policy versus ACL, error handling, race-condition handling, and prompt design.
