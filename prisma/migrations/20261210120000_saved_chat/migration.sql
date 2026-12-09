-- DropForeignKey
ALTER TABLE "agent_messages" DROP CONSTRAINT "agent_messages_conversationId_fkey";

-- CreateIndex
CREATE INDEX "agent_conversations_orgId_userId_updatedAt_idx" ON "agent_conversations"("orgId", "userId", "updatedAt");

-- CreateIndex
CREATE INDEX "agent_messages_conversationId_createdAt_idx" ON "agent_messages"("conversationId", "createdAt");

-- AddForeignKey
ALTER TABLE "agent_messages" ADD CONSTRAINT "agent_messages_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "agent_conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

