// Runs only when TEST_DATABASE_URL is set and DATABASE_URL points at the same disposable database,
// because lib/agent/conversations.ts uses the app's own database client.
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { PrismaClient } from "@prisma/client"

const url = process.env.TEST_DATABASE_URL
const enabled = Boolean(url) && process.env.DATABASE_URL === url
const db = enabled ? new PrismaClient({ datasourceUrl: url }) : null
const stamp = Date.now()
const orgIds: string[] = []
let orgA = "", orgB = "", alice = "", bob = "", carol = ""

describe.skipIf(!enabled)("saved chats", () => {
  beforeAll(async () => {
    const a = await db!.organization.create({ data: { name: "Chat A", slug: `vitest-chat-a-${stamp}` } })
    const b = await db!.organization.create({ data: { name: "Chat B", slug: `vitest-chat-b-${stamp}` } })
    orgA = a.id; orgB = b.id; orgIds.push(a.id, b.id)
    alice = (await db!.user.create({ data: { orgId: orgA, email: `alice-${stamp}@example.test`, role: "EMPLOYEE" } })).id
    bob = (await db!.user.create({ data: { orgId: orgA, email: `bob-${stamp}@example.test`, role: "SUPER_ADMIN" } })).id
    carol = (await db!.user.create({ data: { orgId: orgB, email: `carol-${stamp}@example.test`, role: "SUPER_ADMIN" } })).id
  })

  afterAll(async () => {
    await db!.agentConversation.deleteMany({ where: { orgId: { in: orgIds } } })
    await db!.user.deleteMany({ where: { orgId: { in: orgIds } } })
    await db!.organization.deleteMany({ where: { id: { in: orgIds } } })
    await db!.$disconnect()
  })

  it("shows a chat only to the person who started it", async () => {
    const { ownConversation, messagesFor } = await import("@/lib/agent/conversations")
    const c = await db!.agentConversation.create({ data: { orgId: orgA, userId: alice, title: "Mine" } })
    expect(await ownConversation(c.id, alice, orgA)).not.toBeNull()
    expect(await ownConversation(c.id, bob, orgA)).toBeNull() // an admin in the same workspace
    expect(await ownConversation(c.id, carol, orgB)).toBeNull() // another workspace
    expect(await ownConversation(c.id, alice, orgB)).toBeNull()
    expect(await messagesFor(c.id, bob, orgA)).toBeNull()
    expect(await ownConversation(123, alice, orgA)).toBeNull()
  })

  it("caps history by count and size, and starts it with the user", async () => {
    const { historyFor } = await import("@/lib/agent/conversations")
    const c = await db!.agentConversation.create({ data: { orgId: orgA, userId: alice, title: "Long" } })
    const base = Date.now() - 100_000
    for (let i = 0; i < 14; i++) {
      await db!.agentMessage.create({
        data: {
          conversationId: c.id,
          role: i % 2 === 0 ? "user" : "assistant",
          content: (i === 12 ? "x".repeat(9000) : `m${i}`),
          createdAt: new Date(base + i * 1000),
        },
      })
    }
    const h = await historyFor(c.id)
    expect(h.length).toBeLessThanOrEqual(10)
    expect(h[0].role).toBe("user")
    expect(h.every((m) => m.content.length <= 4000)).toBe(true)
    expect(h.reduce((n, m) => n + m.content.length, 0)).toBeLessThanOrEqual(20000)
    expect(h[h.length - 1].content).toBe("m13") // the newest is kept
  })

  it("deletes a chat's messages with it, and removes chats past the retention period", async () => {
    const { purgeOldConversations, CHAT_RETENTION_DAYS } = await import("@/lib/agent/conversations")
    const c = await db!.agentConversation.create({ data: { orgId: orgA, userId: alice, title: "Gone" } })
    await db!.agentMessage.create({ data: { conversationId: c.id, role: "user", content: "hi" } })
    await db!.agentConversation.delete({ where: { id: c.id } })
    expect(await db!.agentMessage.count({ where: { conversationId: c.id } })).toBe(0)

    const old = await db!.agentConversation.create({ data: { orgId: orgA, userId: alice, title: "Old" } })
    await db!.agentMessage.create({ data: { conversationId: old.id, role: "user", content: "old" } })
    await db!.$executeRaw`UPDATE agent_conversations SET "updatedAt" = now() - make_interval(days => ${CHAT_RETENTION_DAYS + 1}::int) WHERE id = ${old.id}`
    const otherOrg = await db!.agentConversation.create({ data: { orgId: orgB, userId: carol, title: "B" } })
    await db!.$executeRaw`UPDATE agent_conversations SET "updatedAt" = now() - make_interval(days => ${CHAT_RETENTION_DAYS + 1}::int) WHERE id = ${otherOrg.id}`
    await purgeOldConversations(orgA)
    expect(await db!.agentConversation.findUnique({ where: { id: old.id } })).toBeNull()
    expect(await db!.agentMessage.count({ where: { conversationId: old.id } })).toBe(0)
    expect(await db!.agentConversation.findUnique({ where: { id: otherOrg.id } })).not.toBeNull() // only this workspace
  })

  it("titles a chat from the first question without a model call", async () => {
    const { titleFrom } = await import("@/lib/agent/conversations")
    expect(titleFrom("  Who is\non leave today?  ")).toBe("Who is on leave today?")
    expect(titleFrom("a".repeat(100)).length).toBe(58)
  })
})
