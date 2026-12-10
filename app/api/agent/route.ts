import { requireActor } from "@/lib/access"
import { getOrg } from "@/lib/tenant"
import { runAgent } from "@/lib/agent/orchestrator"
import { NextResponse } from "next/server"
import { checkAIQuota, incrementAIUsage } from "@/lib/tenant"
import { allowCall } from "@/lib/rate-limit"
import { unscopedPrisma } from "@/lib/prisma"
import { getOrgSettings } from "@/lib/settings"
import { historyFor, ownConversation, purgeOldConversations, titleFrom } from "@/lib/agent/conversations"

export const runtime = "nodejs"
export const maxDuration = 60

export async function POST(req: Request) {
  let actor
  try {
    actor = await requireActor()
  } catch {
    return new NextResponse("Unauthorized", { status: 401 })
  }

  const body = await req.json().catch(() => null)
  const message = typeof body?.message === "string" ? body.message.trim().slice(0, 2000) : ""
  const orgSlug = typeof body?.orgSlug === "string" ? body.orgSlug : ""
  if (!message) return new NextResponse("Message required", { status: 400 })
  if (orgSlug !== actor.orgSlug) return new NextResponse("Forbidden", { status: 403 })

  const org = await getOrg(orgSlug)
  if (!org || org.id !== actor.orgId) return new NextResponse("Org not found", { status: 404 })

  // The assistant can be switched off for the workspace or for some roles (Settings)
  const { ai } = await getOrgSettings(org.id)
  if (!ai.enabled || !ai.roles.includes(actor.role))
    return new NextResponse("The assistant is switched off for your account", { status: 403 })

  // 20 questions per minute per user
  if (!allowCall(`agent:${actor.userId}`, 20, 60_000))
    return new NextResponse("Too many requests", { status: 429 })

  const quota = await checkAIQuota(org.id)
  if (!quota.allowed)
    return new NextResponse("Your organisation has used its AI quota for this period", { status: 429 })

  // Earlier messages come from the database, never from the browser: a "history" field in the
  // request is ignored, so nobody can put words in the assistant's mouth.
  let conversation: { id: string; title: string | null }
  if (body?.conversationId != null) {
    const own = await ownConversation(body.conversationId, actor.userId, org.id)
    if (!own) return new NextResponse("Conversation not found", { status: 404 })
    conversation = own
  } else {
    await purgeOldConversations(org.id)
    conversation = await unscopedPrisma.agentConversation.create({
      data: { orgId: org.id, userId: actor.userId, title: titleFrom(message) },
      select: { id: true, title: true },
    })
  }
  const history = await historyFor(conversation.id)

  // The question is saved before the model is called
  await unscopedPrisma.agentMessage.create({
    data: { conversationId: conversation.id, role: "user", content: message },
  })
  await incrementAIUsage(org.id)

  // Stopped when the user presses Stop or leaves the page
  const abort = new AbortController()
  req.signal.addEventListener("abort", () => abort.abort(), { once: true })

  let answer = ""
  const toolsUsed: string[] = []
  let saved = false
  // Saves the answer once, whether the stream finished, failed or was stopped halfway.
  // Only the text the user saw is stored, never raw tool results.
  const saveAnswer = async () => {
    if (saved) return
    saved = true
    if (answer.trim()) {
      await unscopedPrisma.agentMessage.create({
        data: {
          conversationId: conversation.id,
          role: "assistant",
          content: answer.slice(0, 20000),
          toolCalls: toolsUsed.length > 0 ? toolsUsed : undefined, // tool names only
        },
      })
    }
    await unscopedPrisma.agentConversation.update({
      where: { id: conversation.id },
      data: { updatedAt: new Date() },
    })
  }

  const encoder = new TextEncoder()
  const stream = new ReadableStream({
    async start(controller) {
      let open = true
      const send = (event: object) => {
        if (!open) return
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`))
        } catch {
          open = false // the browser has gone
        }
      }
      send({ type: "conversation", id: conversation.id, title: conversation.title })
      try {
        for await (const event of runAgent(message, org.id, org.name, history, actor.userId, actor.role, abort.signal)) {
          if (event.type === "text") answer += event.text
          if (event.type === "tool_start" && !toolsUsed.includes(event.toolName)) toolsUsed.push(event.toolName)
          send(event)
        }
      } catch (err) {
        if (!abort.signal.aborted) {
          console.error("Agent error:", err)
          send({ type: "error", message: "The assistant could not complete that request." })
        }
      } finally {
        try {
          await saveAnswer()
        } catch (err) {
          console.error("[agent] could not save the answer:", err)
        }
        if (open) {
          try { controller.close() } catch { /* already closed */ }
        }
      }
    },
    cancel() {
      abort.abort()
    },
  })

  return new NextResponse(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
    },
  })
}
