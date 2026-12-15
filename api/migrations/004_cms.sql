-- Website content editor, media library and blog.
-- Edited website text and images: one row per section (HOME, ABOUT, SITE ...), value is JSON.
CREATE TABLE IF NOT EXISTS pcs_content (
  k VARCHAR(40) NOT NULL PRIMARY KEY,
  v MEDIUMTEXT NOT NULL,
  updated_at DATETIME NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
-- Uploaded pictures (Admin > Media).
CREATE TABLE IF NOT EXISTS pcs_media (
  id INT AUTO_INCREMENT PRIMARY KEY,
  file VARCHAR(80) NOT NULL,
  title VARCHAR(160) NOT NULL DEFAULT '',
  width INT NOT NULL DEFAULT 0,
  height INT NOT NULL DEFAULT 0,
  bytes INT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
-- Blog posts. status: 0 draft, 1 published.
CREATE TABLE IF NOT EXISTS pcs_posts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(120) NOT NULL,
  title VARCHAR(200) NOT NULL,
  excerpt VARCHAR(400) NOT NULL DEFAULT '',
  body MEDIUMTEXT NOT NULL,
  cover VARCHAR(255) NOT NULL DEFAULT '',
  author VARCHAR(80) NOT NULL DEFAULT '',
  seo_title VARCHAR(200) NOT NULL DEFAULT '',
  seo_description VARCHAR(320) NOT NULL DEFAULT '',
  status TINYINT NOT NULL DEFAULT 0,
  published_at DATETIME NULL,
  created_at DATETIME NOT NULL,
  updated_at DATETIME NOT NULL,
  UNIQUE KEY slug (slug),
  KEY status_pub (status, published_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
