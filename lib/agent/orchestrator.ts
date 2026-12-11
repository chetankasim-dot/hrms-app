import Anthropic from "@anthropic-ai/sdk"
import { AGENT_TOOLS, executeTool } from "./tools"
import { getOrgSettings } from "@/lib/settings"
import { isoDay, orgToday } from "@/lib/dates"

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! })

// Set AGENT_MODEL to change the model without a code change. The default is the model this
// assistant was built and tested with; moving to a newer one needs its own check of the
// request settings (see the Claude model migration notes) before it becomes the default.
const MODEL = process.env.AGENT_MODEL?.trim() || "claude-opus-4-5"

const SYSTEM_PROMPT = `You are an intelligent HR assistant for {ORG_NAME}. You help HR teams and employees get instant answers about their workforce using natural language.

You have access to real employee data for {ORG_NAME}. Always use your tools to fetch live data before answering — never guess or make up numbers.

Today's date is {TODAY} (YYYY-MM-DD). Use it to work out "today", "this week" and "next week" before calling tools that take dates.

## Guidelines
- Be concise and friendly. Use bullet points and bold for key data.
- Always call a tool first before answering any question about employees, headcount, departments, or leave.
- Always use proper markdown tables (with | headers |) when showing lists of employees, departments, or any structured data. Never use plain text for tabular data.
- Use ₹ for currency, DD/MM/YYYY for dates.
- Address the user warmly. Get straight to the answer.
- If asked something outside HR (weather, coding, etc.), politely say you're focused on HR topics.

## Examples of what you can help with
- "How many employees do we have?" → use get_workforce_snapshot
- "Show me the engineering team" → use search_employees with department filter
- "Who joined recently?" → use get_recent_joiners
- "What's Chetan's leave balance?" → use get_leave_balances
- "Tell me about Pratheek" → use get_employee
- "Who is on leave today / this week?" → use get_leave_schedule (scope my_team if they say "my team")
- "When is the next holiday?" → use get_holidays`

export type StreamEvent =
  | { type: "text"; text: string }
  | { type: "tool_start"; toolName: string }
  | { type: "tool_done"; toolName: string }
  | { type: "done" }
  | { type: "error"; message: string }

export async function* runAgent(
  userMessage: string,
  orgId: string,
  orgName: string,
  history: Array<{ role: "user" | "assistant"; content: string }>,
  userId?: string,
  userRole?: string,
  signal?: AbortSignal // aborted when the user presses Stop or leaves the page
): AsyncGenerator<StreamEvent> {
  const { timezone } = await getOrgSettings(orgId)
  const today = isoDay(orgToday(timezone))
  const systemPrompt = SYSTEM_PROMPT
    .replace(/{ORG_NAME}/g, orgName)
    .replace(/{TODAY}/g, today)

  const messages: Anthropic.MessageParam[] = [
    ...history.map((h) => ({ role: h.role, content: h.content })),
    { role: "user", content: userMessage },
  ]

  const tools = AGENT_TOOLS.map((t) => ({
    name: t.name,
    description: t.description,
    input_schema: t.input_schema,
  }))

  let iterations = 0
  const MAX_ITERATIONS = 5

  while (iterations < MAX_ITERATIONS) {
    if (signal?.aborted) return
    iterations++

    // Real streaming: each piece of text is passed on as soon as Claude produces it
    const stream = anthropic.messages.stream(
      {
        model: MODEL,
        max_tokens: 2048,
        system: systemPrompt,
        tools,
        messages,
      },
      { signal }
    )

    for await (const event of stream) {
      if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
        if (event.delta.text) yield { type: "text", text: event.delta.text }
      }
    }

    // The complete answer, once the stream has finished
    const response = await stream.finalMessage()

    // Handle tool use
    const toolUseBlocks = response.content.filter(
      (b): b is Anthropic.ToolUseBlock => b.type === "tool_use"
    )

    if (toolUseBlocks.length === 0 || response.stop_reason === "end_turn") {
      break
    }

    const toolResults: Anthropic.ToolResultBlockParam[] = []

    for (const toolUse of toolUseBlocks) {
      if (signal?.aborted) return
      yield { type: "tool_start", toolName: toolUse.name }

      try {
        const result = await executeTool(
          toolUse.name,
          toolUse.input as Record<string, unknown>,
          orgId,
          userId,
          userRole
        )
        yield { type: "tool_done", toolName: toolUse.name }
        toolResults.push({
          type: "tool_result",
          tool_use_id: toolUse.id,
          content: JSON.stringify(result),
        })
      } catch (err) {
        // The real error stays in the server log. The model gets a generic message.
        console.error("[agent] tool failed:", toolUse.name, err)
        yield { type: "tool_done", toolName: toolUse.name }
        toolResults.push({
          type: "tool_result",
          tool_use_id: toolUse.id,
          content: "The tool failed. Tell the user the data could not be loaded right now.",
          is_error: true,
        })
      }
    }

    messages.push({ role: "assistant", content: response.content })
    messages.push({ role: "user", content: toolResults })
  }

  yield { type: "done" }
}