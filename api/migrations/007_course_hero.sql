-- Separate picture for the course page banner, plus the admin's look choices for it (JSON).
ALTER TABLE tbl_course ADD COLUMN hero_image VARCHAR(255) NOT NULL DEFAULT '', ADD COLUMN hero_style TEXT NULL;
