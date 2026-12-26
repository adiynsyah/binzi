ALTER TABLE "users" ADD COLUMN "research_consent" boolean;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "research_consent_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_research_consent_pair_check" CHECK (("users"."research_consent" is null) = ("users"."research_consent_at" is null));