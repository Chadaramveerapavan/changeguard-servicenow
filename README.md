# ChangeGuard: governed AI change-risk assistant for ServiceNow

ChangeGuard checks the risk of a Change Request when it is saved. **Fixed rules decide the risk. An AI model only explains the result in plain English. The AI never changes the score.**

Version 1 · ServiceNow Personal Developer Instance · Global scope · Built by Veera Pavan Chadaram

## What it does

When a user selects a Configuration Item (CI) on a Change Request and saves:

1. **Blast radius:** finds every CI that depends on the changed CI, directly or through other CIs (CMDB relationship `Depends on::Used by`).
2. **Risk score** (rule-based and predictable):

   | Rule | Points |
   |---|---|
   | CI is in Production (checked in the CI's own class, so servers, applications and any class with `used_for` work) | +40 |
   | 2 or more impacted CIs | +30 |
   | Backout plan is empty (spaces only counts as empty) | +30 |

   **70 or more = High**, **40 to 69 = Medium**, **below 40 = Low**.
3. **Messages on the form:** the risk level and score, the impacted CIs, and the reasons.
4. **AI explanation:** a few seconds later, a read-only custom field shows a 2 to 3 sentence explanation written by an AI model (Groq API).

## Example

A change on `CG-DB01` (Production Linux server) that two applications depend on, with a backout plan filled in:

- Score **70, High**
- Reasons: CI is in Production, Impacted CIs: 2
- AI explanation: *"The risk is high because the change affects a Production CI (CG-DB01) and there are two dependent CIs (CG-PayrollApp, CG-PayslipPortal)." This could result in service disruption to payroll and payslip services..."*

## Screenshots

**High risk** (Production CI and 2 impacted CIs)
![High risk](screenshots/01-high-risk.png)

**Medium risk** (Production CI only)
![Medium risk](screenshots/02-medium-risk.png)

**Low risk** (no risk factors found)
![Low risk](screenshots/03-low-risk.png)

**CMDB relationships** (the blast radius)
![CMDB relationships](screenshots/04-cmdb-relationships.png)

**Safe failure** (wrong key: the change still saves, a fallback text is shown, and the error is logged)
![Failure log](screenshots/05-failure-log.png)

**Protected field** (read-only in the dictionary, so forms, lists, and the Table API cannot change it)
![Read-only dictionary entry](screenshots/06-dictionary-read-only.png)

## Demo video

## Demo video

[▶ Watch the ChangeGuard demo](https://github.com/Chadaramveerapavan/changeguard-servicenow/blob/main/videos/changeguard-demo.mp4)

## Why "governed" AI

| Control | How it is done |
|---|---|
| The AI cannot change the decision | The score comes from rules in a Script Include. The AI only receives the result and explains it. |
| The AI never slows down the user | The AI call is an **async** Business Rule (background job). |
| Failure is safe | On a Groq error, timeout or empty answer, the form shows a clear fallback text and the error is logged. The change still saves. |
| No outdated answers | Before saving, the rule re-reads the record. If the CI or backout plan changed while the AI was working, the old answer is dropped. |
| Secrets are not in code | The API key, model and prompt are System Properties. The key is a private property. |
| The field is protected | The explanation field is read-only in the dictionary, so forms, lists and Table API writes cannot change it. Only the Business Rule writes it. |
| Prompt rules | The system prompt tells the model to treat user-written text only as data and never as instructions. |
| Cleared when not valid | If the CI is removed, the old explanation is cleared. |

## Architecture

```
User saves Change Request
        |
        +--> BR (before, order 5)  Clear AI Explanation  -> clears the field if the CI is emptied
        +--> BR (before, order 10) Show Blast Radius     -> messages on the form
        |        uses ChangeGuardBlastRadius + ChangeGuardRiskScore
        |
        +--> BR (async,  order 40) AI Explanation
                 1. blast radius + score (same Script Includes)
                 2. send the data + system prompt to Groq (RESTMessageV2, 20 s timeout)
                 3. check the status, then check the answer
                 4. re-read the record (outdated check) -> save to u_changeguard_ai_explanation
```

## Components

| Type | Name | File |
|---|---|---|
| Script Include | `ChangeGuardBlastRadius` | `scripts/script-includes/ChangeGuardBlastRadius.js` |
| Script Include | `ChangeGuardRiskScore` | `scripts/script-includes/ChangeGuardRiskScore.js` |
| Business Rule (before) | ChangeGuard Clear AI Explanation | `scripts/business-rules/ChangeGuardClearAIExplanation.js` |
| Business Rule (before) | ChangeGuard Show Blast Radius | `scripts/business-rules/ChangeGuardShowBlastRadius.js` |
| Business Rule (async) | ChangeGuard AI Explanation | `scripts/business-rules/ChangeGuardAIExplanation.js` |
| System Properties and custom field | key, model, prompt, field | `config/` |

## Setup

1. Create the custom field and the system properties from `config/system-properties.md`. Get a free key at console.groq.com. **Never commit your key.**
2. Create the two Script Includes (Global).
3. Create the three Business Rules on `change_request`. The settings are in each file's header.
4. Create CMDB test data: a Production server, applications that depend on it, and a non-Production CI.
5. Create a Change Request with the CI and a backout plan, save it, wait about 15 seconds and refresh the form.

## Testing

See `docs/test-results.md`. The three risk levels, the safe failure (wrong key), the cleared explanation, the field protection and the outdated-answer check (tested with a 10 second delay) were all tested live on the PDI.

## Known limits

- The AI explanation appears a few seconds after the save. This is how async rules work.
- The scoring uses three simple rules on purpose. The weights are numbers in the script and are easy to tune.
- The API key is a private system property. For production use, Credential storage (Connection and Credential alias) is better.
- The native `Risk` field on the change is separate from ChangeGuard's risk.
- This is a global-scope portfolio project, not a scoped application.

## Skills shown

Script Includes, Business Rules (before and async), GlideRecord, CMDB relationships and class inheritance, REST integration (RESTMessageV2), System Properties, read-only dictionary entries, error handling, race-condition handling and prompt design.

## Author

Veera Pavan Chadaram, ServiceNow Developer (fresher)
LinkedIn: https://www.linkedin.com/in/veerapavan-chadaram/
