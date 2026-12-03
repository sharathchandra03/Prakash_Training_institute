# Prakash Cellular Service – Training Center (React)

The training website rebuilt from scratch in React + plain CSS. No WordPress, no Elementor, no PHP.
All text, courses, fees, timings, FAQs, policies and photos come from the old site and database.

## Publish on Hostinger with a new domain

You need a Hostinger **web hosting** plan (Premium, Business or Cloud). The Website Builder plan cannot run it.

1. **Make the upload file:** `npm run package` creates `website-upload.zip` (about 34 MB).
2. **Add the domain:** hPanel > Websites > Add website. Use your new domain (or Hostinger's free
   temporary domain to test first). Hostinger shows the nameservers to set at your domain registrar.
3. **Upload:** hPanel > File Manager > `public_html`. Delete Hostinger's default `default.php`
   (if present), upload `website-upload.zip`, right-click > Extract. Hidden `.htaccess` files are inside.
4. **Database:** hPanel > Databases > Management > create a database (name, user, password). Keep it empty.
5. **Email:** hPanel > Emails > create a mailbox such as `no-reply@your-domain`. Students receive
   login codes from it, so this is required.
6. **Setup:** open `https://your-domain/api/install.php`. It checks the server, then you enter the
   database, the mailbox and its password, your admin email and password, and payment mode.
   Choose "Start fresh", or "Import my backup" and pick `Documents/PCS-backup/prakashcellular_live-*.sql`
   to bring over the old students, bookings and enquiries. It sends you a test email at the end.
7. **Old files (only if you imported the backup):** upload `Documents/PCS-backup/old-uploads.zip` to
   `public_html` and extract it. It adds old certificates, course videos/PDFs and student photos.
8. **SSL:** hPanel > Security > SSL > install the free certificate for the domain.
9. Open `/admin` and log in. Register a test student to see the login code arrive.

Nothing in the site is tied to a domain. Links, the sitemap (`/sitemap.xml`) and robots.txt use the
domain the site is opened on. To change the email, payments or admin password later, open
`/api/install.php` again (it asks for the database password). Contact email, Google Analytics ID and
the student number are in Admin > Settings.

## Run locally

- `~/pcs-dev/start-preview.sh` starts a local copy (PHP + MySQL with your imported data) at
  http://localhost:8091, admin at /admin (`owner@example.com` / `Strong-Pass-2026`, local only).
  Student login codes appear in `~/pcs-dev/storage/mail.log`.
- For design work, also run `npm install` once, then `npm run dev` and open http://localhost:5173.
  Changes show instantly and `/api` is forwarded to the local copy.

## What is included

- Public site: all pages from the old site, word for word except the honesty fixes below.
- Students: register (code by email, optional SMS), log in with a one-time code, profile with photo,
  book a course, token fee online (Razorpay) or "pay at the centre", My Courses with batch dates,
  PDF/video materials (after confirmation) and certificate download, cancel while waiting.
- Admin (`/admin`): dashboard, enquiries and contact messages (search, mark done, bulk delete),
  bookings (status, batch dates, course fee, note, certificate upload; student is emailed),
  students (view, block), courses (add/edit/hide, images, description editor, materials, trainers),
  trainers, policy pages, site numbers, change password.
- Security: hashed admin password (old admin/admin is disabled), random 6-digit codes with expiry and
  try limits (old fixed code 1111 removed), CSRF protection, rate limits, uploads checked by content,
  private files only through login, Razorpay amounts taken from the database and signatures verified.

## Honesty fixes applied (database update 002/003 and site copy)

- iPhone course now has its own iPhone description (it showed the Android text).
- "Globally recognized certificate" and "leading institute" claims reworded to what students actually
  get: a Prakash Cellular Service course completion certificate; "established since 2000".
- Placeholder trainers ("PhD in maths/science", founder's photo) hidden, not deleted. The founder is
  shown as the lead trainer. Add real trainers in Admin > Trainers.
- One student number everywhere (3,000+, editable in Admin > Settings) instead of 100+ / 3,000+ / 10,000+.
- Removed invented numbers (1000+ hiring partners, 200+ courses, 250+ experts, 150+ faculty, 100%
  satisfaction), stock-photo "alumni", and the "Excellent, 31 reviews" badge. Replaced with facts and a
  link to your real Google reviews. The one genuine review quote is kept, without a borrowed name or photo.
- Placement answer now says "placement support" for the combo course.
- The Android & iPhone course card showed "30 Days, Mon–Sat" for a 3-month weekend course; it now uses
  the course photo. Upload a corrected card in Admin > Courses.

## Where to edit

| What | File |
| --- | --- |
| Courses (name, text, duration, timing, token fee, video) | `src/data/courses.json` |
| Phones, address, social links, FAQs, reviews, stats, founder timeline | `src/data/site.js` |
| Terms, Privacy, Cookie policy | `src/data/legal.json` |
| Page layouts and copy | `src/pages/*.jsx` |
| Colours, fonts, all styling | `src/styles/global.css` (variables at the top) |
| Photos | `public/images/` |

## Design

The concept comes from the logo: its circuit-board "P" becomes a chip in the home hero. Light pulses run
along the traces in saffron, white and green, the colours behind the tagline "Taking Nation towards
Atmanirbhar Bharat". Every page banner has its own animated trace pattern. Stats are styled as bench-meter
readouts, the founder's story is a roadmap, and "Why choose us" is laid out as components on a board.
Animations are turned off for visitors who set "reduce motion". Hover effects run only on mouse devices.

