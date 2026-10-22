-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "public"."lead_audit_logs" (
    "id" SERIAL NOT NULL,
    "lead_id" INTEGER NOT NULL,
    "action" VARCHAR(50) NOT NULL,
    "old_status" VARCHAR(20),
    "new_status" VARCHAR(20),
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lead_audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."leads" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "phone" VARCHAR(15) NOT NULL,
    "status" VARCHAR(20) NOT NULL,

    CONSTRAINT "leads_pkey" PRIMARY KEY ("id")
);

-- Existing database CHECK constraints
ALTER TABLE "public"."leads"
ADD CONSTRAINT "leads_name_not_blank"
CHECK (btrim("name") <> '');

ALTER TABLE "public"."leads"
ADD CONSTRAINT "leads_phone_10_digits"
CHECK ("phone" ~ '^[0-9]{10}$');

ALTER TABLE "public"."leads"
ADD CONSTRAINT "leads_status_valid"
CHECK (
    "status" IN (
        'New',
        'Follow-up',
        'Converted',
        'Lost'
    )
);

-- CreateIndex
CREATE INDEX "idx_leads_name" ON "public"."leads"("name" ASC);

-- CreateIndex
CREATE INDEX "idx_leads_status" ON "public"."leads"("status" ASC);

-- AddForeignKey
ALTER TABLE "public"."lead_audit_logs" ADD CONSTRAINT "fk_lead" FOREIGN KEY ("lead_id") REFERENCES "public"."leads"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;
