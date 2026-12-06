# System Properties

Create these in **System Properties > All Properties** (`sys_properties.list`).

| Name | Type | Value |
|---|---|---|
| `changeguard.groq_api_key` | string, **Private = true** | `Bearer <your Groq API key>` (get a free key at console.groq.com). **Never commit the real key.** |
| `changeguard.groq_model` | string | `openai/gpt-oss-120b` |
| `groq.system_prompt` | string | The text in `config/groq-system-prompt.txt` |

# Custom field

Table `change_request`:

| Label | Column name | Type | Max length |
|---|---|---|---|
| ChangeGuard AI explanation | `u_changeguard_ai_explanation` | String | 1024 |

Dictionary entry: **Read only = true**, **Read only option = Instance Configured**.
This blocks users, forms, lists and the Table API from editing the field. Server-side
scripts (the Business Rule) can still write to it.
