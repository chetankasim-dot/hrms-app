-- Leave types are archived, never deleted, because requests and balances point at them
ALTER TABLE "leave_types" ADD COLUMN "isActive" BOOLEAN NOT NULL DEFAULT true;

-- Per-person HR adjustments, kept apart from the allowance so applying a new allowance keeps them
ALTER TABLE "leave_balances" ADD COLUMN "adjusted" DOUBLE PRECISION NOT NULL DEFAULT 0;
