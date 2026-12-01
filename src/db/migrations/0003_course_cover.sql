ALTER TABLE "courses" ADD COLUMN "cover_media_id" uuid;--> statement-breakpoint
ALTER TABLE "courses" ADD COLUMN "cover_alt" text;--> statement-breakpoint
ALTER TABLE "courses" ADD CONSTRAINT "courses_cover_media_id_media_assets_id_fk" FOREIGN KEY ("cover_media_id") REFERENCES "public"."media_assets"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "courses_cover_media_id_idx" ON "courses" USING btree ("cover_media_id");