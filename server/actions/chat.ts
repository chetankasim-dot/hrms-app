"use server"

import { z } from "zod"
import { requireActor } from "@/lib/access"
import { unscopedPrisma } from "@/lib/prisma"
import {
  messagesFor,
  ownConversation,
  recentConversations,
  type ConversationSummary,
  type StoredMessage,
} from "@/lib/agent/conversations"

// Every action works only on the signed-in user's own chats. Another person's id, in this
// workspace or another, gets the same "not found" as an id that doesn't exist.

export type ChatResult = { ok: true } | { ok: false; message: string }

const NOT_FOUND = { ok: false as const, message: "Conversation not found" }

export async function listConversations(orgSlug: string): Promise<ConversationSummary[]> {
  const actor = await requireActor(orgSlug)
  return recentConversations(actor.userId, actor.orgId)
}

export async function loadConversation(orgSlug: string, conversationId: string): Promise<StoredMessage[] | null> {
  const actor = await requireActor(orgSlug)
  return messagesFor(conversationId, actor.userId, actor.orgId)
}

const title = z.string().trim().min(1, "Enter a name").max(80)

export async function renameConversation(orgSlug: string, conversationId: string, newTitle: string): Promise<ChatResult> {
  const actor = await requireActor(orgSlug)
  const t = title.safeParse(newTitle)
  if (!t.success) return { ok: false, message: t.error.issues[0]?.message ?? "Enter a name" }
  const conv = await ownConversation(conversationId, actor.userId, actor.orgId)
  if (!conv) return NOT_FOUND
  await unscopedPrisma.agentConversation.update({ where: { id: conv.id }, data: { title: t.data } })
  return { ok: true }
}

/** Deletes a chat and, through the database's cascade, every message in it. */
export async function deleteConversation(orgSlug: string, conversationId: string): Promise<ChatResult> {
  const actor = await requireActor(orgSlug)
  const conv = await ownConversation(conversationId, actor.userId, actor.orgId)
  if (!conv) return NOT_FOUND
  await unscopedPrisma.agentConversation.delete({ where: { id: conv.id } })
  return { ok: true }
}
