CREATE TABLE "enrollment_cycles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"enrollment_id" uuid NOT NULL,
	"cycle" integer NOT NULL,
	"lesson_average_percent" numeric(5, 2),
	"final_quiz_score_percent" numeric(5, 2),
	"final_score_percent" numeric(5, 2),
	"status" "enrollment_status" NOT NULL,
	"completed_at" timestamp with time zone,
	"reset_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "enrollment_cycles_enrollment_cycle_unique" UNIQUE("enrollment_id","cycle"),
	CONSTRAINT "enrollment_cycles_cycle_check" CHECK ("enrollment_cycles"."cycle" >= 1)
);
--> statement-breakpoint
ALTER TABLE "quiz_attempts" ADD COLUMN "cycle" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "enrollment_cycles" ADD CONSTRAINT "enrollment_cycles_enrollment_id_enrollments_id_fk" FOREIGN KEY ("enrollment_id") REFERENCES "public"."enrollments"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quiz_attempts" ADD CONSTRAINT "quiz_attempts_cycle_check" CHECK ("quiz_attempts"."cycle" >= 1);