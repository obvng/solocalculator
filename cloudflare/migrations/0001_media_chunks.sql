CREATE TABLE `media_chunks` (
	`path` text NOT NULL,
	`part` integer NOT NULL,
	`data` text NOT NULL,
	PRIMARY KEY(`path`, `part`)
);
