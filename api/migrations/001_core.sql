-- New tables used by the new website. Existing tables are not dropped or renamed.
CREATE TABLE IF NOT EXISTS pcs_settings (
  k VARCHAR(64) NOT NULL PRIMARY KEY,
  v TEXT NOT NULL,
  updated_at DATETIME NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS pcs_otp (
  id INT AUTO_INCREMENT PRIMARY KEY,
  purpose VARCHAR(20) NOT NULL,
  target VARCHAR(200) NOT NULL,
  code_hash CHAR(64) NOT NULL,
  expires_at DATETIME NOT NULL,
  tries TINYINT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL,
  KEY purpose_target (purpose, target)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS pcs_rate_limits (
  k CHAR(64) NOT NULL PRIMARY KEY,
  hits INT NOT NULL,
  window_start INT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS pcs_payments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id VARCHAR(64) NOT NULL UNIQUE,
  student_id INT NOT NULL,
  course_id INT NOT NULL,
  amount INT NOT NULL COMMENT 'paise',
  status VARCHAR(16) NOT NULL DEFAULT 'created',
  payment_id VARCHAR(64) NULL,
  booking_id INT NULL,
  created_at DATETIME NOT NULL,
  updated_at DATETIME NOT NULL,
  KEY student (student_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Website numbers shown on the site, editable in Admin > Settings.
-- One consistent, conservative figure instead of the old 100+ / 3000+ / 10,000+ mix.
INSERT IGNORE INTO pcs_settings (k, v, updated_at) VALUES
  ('students_trained', '3,000+', NOW()),
  ('founded_year', '2000', NOW()),
  ('google_reviews_url', 'https://www.google.com/maps/search/?api=1&query=Prakash+Cellular+Service+Training+Center+Indiranagar+Bengaluru', NOW());

-- The old site stored a fixed login code (1111) for students. Clear it.
UPDATE tbl_students SET otp = NULL WHERE otp IS NOT NULL;
