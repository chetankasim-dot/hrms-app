import "server-only"
import { unscopedPrisma } from "@/lib/prisma"

/** How long a saved chat is kept after its last message. Shown on the Settings page. */
export const CHAT_RETENTION_DAYS = 90

// What the model sees from earlier in the conversation, capped in count and size
const HISTORY_MESSAGES = 10
const HISTORY_MESSAGE_CHARS = 4000
const HISTORY_TOTAL_CHARS = 20000

export type ChatTurn = { role: "user" | "assistant"; content: string }
export type StoredMessage = ChatTurn & { id: string; toolsUsed: string[] }
export type ConversationSummary = { id: string; title: string; updatedAt: string }

/** A short title from the first question. No model call. */
export function titleFrom(question: string): string {
  const oneLine = question.replace(/\s+/g, " ").trim()
  return oneLine.length <= 60 ? oneLine : oneLine.slice(0, 57).trimEnd() + "…"
}

/**
 * A conversation belonging to this user in this workspace, or null. Every read and write
 * goes through this check, so nobody else (HR and admins included) can open another
 * person's chat, and another workspace's id looks the same as one that doesn't exist.
 */
export async function ownConversation(id: unknown, userId: string, orgId: string) {
  if (typeof id !== "string" || id.length === 0 || id.length > 100) return null
  return unscopedPrisma.agentConversation.findFirst({
    where: { id, userId, orgId },
    select: { id: true, title: true },
  })
}

/** The last messages, oldest first, within the count and size caps. */
export async function historyFor(conversationId: string): Promise<ChatTurn[]> {
  const rows = await unscopedPrisma.agentMessage.findMany({
    where: { conversationId, role: { in: ["user", "assistant"] } },
    orderBy: { createdAt: "desc" },
    take: HISTORY_MESSAGES,
    select: { role: true, content: true },
  })
  const out: ChatTurn[] = []
  let total = 0
  for (const r of rows) {
    const content = r.content.slice(0, HISTORY_MESSAGE_CHARS)
    if (total + content.length > HISTORY_TOTAL_CHARS) break
    total += content.length
    out.push({ role: r.role as ChatTurn["role"], content })
  }
  out.reverse()
  // The API expects the conversation to start with the user
  while (out.length > 0 && out[0].role !== "user") out.shift()
  return out
}

/** Messages to show when a conversation is opened again. */
export async function messagesFor(conversationId: string, userId: string, orgId: string): Promise<StoredMessage[] | null> {
  const conv = await ownConversation(conversationId, userId, orgId)
  if (!conv) return null
  const rows = await unscopedPrisma.agentMessage.findMany({
    where: { conversationId: conv.id },
    orderBy: { createdAt: "asc" },
    take: 200,
    select: { id: true, role: true, content: true, toolCalls: true },
  })
  return rows.map((r) => ({
    id: r.id,
    role: r.role === "assistant" ? "assistant" : "user",
    content: r.content,
    toolsUsed: Array.isArray(r.toolCalls) ? r.toolCalls.filter((t): t is string => typeof t === "string") : [],
  }))
}

export async function recentConversations(userId: string, orgId: string, take = 20): Promise<ConversationSummary[]> {
  const rows = await unscopedPrisma.agentConversation.findMany({
    where: { userId, orgId },
    orderBy: { updatedAt: "desc" },
    take,
    select: { id: true, title: true, updatedAt: true },
  })
  return rows.map((r) => ({ id: r.id, title: r.title || "Untitled chat", updatedAt: r.updatedAt.toISOString() }))
}

/** Removes chats in this workspace whose last message is older than the retention period. */
export async function purgeOldConversations(orgId: string) {
  const cutoff = new Date(Date.now() - CHAT_RETENTION_DAYS * 86_400_000)
  await unscopedPrisma.agentConversation.deleteMany({ where: { orgId, updatedAt: { lt: cutoff } } })
}
