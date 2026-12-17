-- The database itself refuses overlapping bookings for the same business
-- (cancelled bookings do not block a slot). This stays correct even if two
-- customers press "Book" at the same moment.
CREATE EXTENSION IF NOT EXISTS btree_gist;--> statement-breakpoint
ALTER TABLE "booking" ADD CONSTRAINT "booking_ends_after_start" CHECK ("ends_at" > "starts_at");--> statement-breakpoint
ALTER TABLE "booking" ADD CONSTRAINT "booking_status_valid" CHECK ("status" IN ('pending','confirmed','completed','cancelled'));--> statement-breakpoint
ALTER TABLE "booking" ADD CONSTRAINT "booking_no_overlap"
  EXCLUDE USING gist ("business_id" WITH =, tstzrange("starts_at", "ends_at") WITH &&)
  WHERE ("status" <> 'cancelled');
