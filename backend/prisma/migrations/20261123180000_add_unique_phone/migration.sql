-- Add the phone uniqueness constraint already created in the database.
ALTER TABLE "public"."leads"
ADD CONSTRAINT "uq_leads_phone" UNIQUE ("phone");
