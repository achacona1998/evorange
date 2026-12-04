CREATE TABLE `calibrations` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`at` integer NOT NULL,
	`charge_id` integer,
	`km_cycle` real NOT NULL,
	`fraction_used` real NOT NULL,
	`range_result` real NOT NULL
);
--> statement-breakpoint
CREATE TABLE `charges` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`started_at` integer NOT NULL,
	`closed_at` integer,
	`level_start_bars` integer,
	`level_end_bars` integer,
	`km_total` real DEFAULT 0 NOT NULL,
	`fired_thresholds` text DEFAULT '[]' NOT NULL
);
--> statement-breakpoint
CREATE TABLE `maintenance` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`interval_km` real NOT NULL,
	`last_done_km` real DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `settings` (
	`key` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `trips` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`charge_id` integer NOT NULL,
	`started_at` integer NOT NULL,
	`ended_at` integer,
	`distance_km` real DEFAULT 0 NOT NULL,
	`max_speed_kmh` real DEFAULT 0 NOT NULL,
	`edited` integer DEFAULT false NOT NULL,
	FOREIGN KEY (`charge_id`) REFERENCES `charges`(`id`) ON UPDATE no action ON DELETE no action
);
