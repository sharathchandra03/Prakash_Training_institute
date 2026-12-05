# Prakash Cellular Service – Training Center (React)

The training website rebuilt from scratch in React + plain CSS, with a small PHP/MySQL API for the admin, blog and forms. No WordPress, no Elementor.
All text, courses, fees, timings, FAQs, policies and photos come from the old site and database.

## Publish on Hostinger (through git)
You need a Hostinger **web hosting** plan (Premium, Business or Cloud).
1. Push the code to the `main` branch on GitHub. A GitHub Action (`.github/workflows/deploy.yml`) builds the site and
   puts the finished files on the `deploy` branch.
2. hPanel > Advanced > Git: add the repository, branch `deploy`, empty install path (deploys to `public_html`).
   Turn on auto-deploy with the webhook shown by Hostinger.
3. Database: hPanel > Databases > create an empty database.
4. Email: hPanel > Emails > create a mailbox such as `no-reply@your-domain`. Enquiry alerts are sent from it.
5. Open `https://your-domain/api/install.php` once. Enter the database, the mailbox, and your admin email and
   password. It creates the tables and `api/config.php` (never in git). "Import my backup" brings over old enquiries.
6. Install the free SSL certificate (hPanel > Security > SSL), then log in at `/admin`.
Later deploys need nothing else. When a new version adds database tables, they are created the next time you log in to `/admin`.
Pictures you upload in the admin are stored in `images/media` on the server and are not touched by deploys.
## What the owner can do in /admin
- **Blog articles**: write, schedule, publish and edit articles with a full editor (see below).
- **Website content**: edit the text and pictures of the Home, About and Founder pages, the home banner photo,
  phone numbers, address, social links, FAQs, reviews, gallery photos and more. "Use original text" undoes edits.
- **Pictures**: upload once, use anywhere (content, blog cover, inside articles). Big photos are resized automatically.
- **Courses**: five courses (Mobile, Laptop, Combo, Customised, Master Level). Each has its own button text, level label, duration text and three card points. There is no token fee. **Trainers, Policy pages, Site settings** (phones, social links, logo, menu, announcement bar, Google texts, numbers, tracking).
- **Enquiries and Messages** from the website forms (also emailed to the alert address).
### The blog editor
Text style (large, medium, small heading, quote), text size, font, line spacing, bold, italic, underline, colours,
highlight, alignment, lists, links, pictures (pick from the library, paste or drag in; small/medium/large/full width),
tables, divider lines, and **sections** (a plain, boxed, blue note or orange highlight box that groups content so a whole
block can be pasted or moved). Pasting from Word or Google Docs keeps headings, bold, lists and tables and drops the
other program's fonts and colours. An HTML button shows the code. Articles can be drafts, published or scheduled, and
have their own Google title, description and cover picture. The server cleans all article HTML before saving.
## Run locally

- `~/pcs-dev/start-preview.sh` starts a local copy (PHP + MySQL with your imported data) at
  http://localhost:8091, admin at /admin (`owner@example.com` / `Strong-Pass-2026`, local only).
  Student login codes appear in `~/pcs-dev/storage/mail.log`.
- For design work, also run `npm install` once, then `npm run dev` and open http://localhost:5173.
  Changes show instantly and `/api` is forwarded to the local copy.

## What is included

- Public site: all pages from the old site, word for word except the honesty fixes below.
- No student login or portal (removed at the client's request). Visitors send an enrolment request, call-back request or
  contact message; the old student, booking and payment tables stay in the database untouched.
- Security: hashed admin password, CSRF protection, rate limits, uploads checked by content, article HTML cleaned on the
  server, edited text stored as plain text (no scripts).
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
| Courses (text, duration, timing, button text, level, picture, video) | Admin > Courses (`src/data/courses.json` is only an offline copy) |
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

