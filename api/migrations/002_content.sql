-- Content corrections so the site is accurate and fair to students.
-- Each statement only changes a row if it still holds the old text, so re-running is safe.

-- 1. The iPhone course page showed the Android course description. Give it its own text.
UPDATE tbl_course SET description = CONCAT(
'<p>Looking to build a career in iPhone repair? Our iPhone repair course at Prakash Training Institute, Indiranagar, Bangalore is a hands-on, chip-level programme for beginners and working technicians who want to repair Apple iPhones with confidence.</p>',
'<p>You start with the basics: how an iPhone is built, safe opening and handling, the tools of the trade, and how to diagnose a fault step by step. You then practise common repairs such as display, battery, charging port, camera, speaker and back-glass work on real devices in our lab.</p>',
'<p>From there the course moves to chip-level work on the iPhone motherboard: using a multimeter and DC power supply, reading schematics and board views, tracing faults such as no power, no charging, no network or no display, and micro-soldering and rework on IC chips. You will also learn how to handle water-damaged phones and how to explain a repair and its cost to a customer.</p>',
'<p>Classes run Monday to Saturday in small groups, and you can learn in Hindi, English, Tamil, Telugu, Kannada, Malayalam or Nepali. Whether you want a job in a service centre or plan to open your own repair shop, this course gives you the practical foundation to start.</p>',
'<h2>Benefits Of Our Training Course</h2><ul>',
'<li>Best Faculty With Best Experience</li><li>Hi-Fi Labs For The Students.</li><li>No Age Limit. All Are Welcome.</li>',
'<li>Life Time Technical Help &amp; Support.</li><li>Latest Curriculum</li><li>Modern Machineries</li>',
'<li>Course Completion Certificate</li><li>20+Very Useful PDFs Provided</li><li>Business Support</li>',
'<li>Classes in : Hindi, English, Tamil, Telugu, Kannada, Malayalam &amp; Nepali.</li></ul>'),
updated_at = NOW()
WHERE _id = 4 AND description LIKE '%Looking to start a career in Android phone repairs%';

-- 2. "Globally Recognized Certificates" cannot be backed up. Describe what students actually receive.
UPDATE tbl_course SET description = REPLACE(description, 'Globally Recognized Certificates', 'Course Completion Certificate')
WHERE description LIKE '%Globally Recognized Certificates%';

-- 3. The two trainer profiles (a "Maths" and a "Science" PhD, sharing the founder's photo) are placeholders.
--    Hide them (not deleted) until real trainer profiles are added in Admin > Trainers.
UPDATE tbl_instructors SET status = 0
WHERE name IN ('Kiran Jain', 'Parakash Patel') AND education LIKE 'PHD in%';
UPDATE tbl_course_instructors SET status = 0
WHERE instructors_id IN (SELECT _id FROM (SELECT _id FROM tbl_instructors WHERE name IN ('Kiran Jain', 'Parakash Patel') AND education LIKE 'PHD in%') x);

-- 4. The card image for "Mobile Repair Course – Android & iPhone" says "30 Days, Mon - Sat",
--    but the course runs 3 months on weekends. Show the course's plain photo instead (the old file is kept).
UPDATE tbl_course SET logo = back_logo, updated_at = NOW()
WHERE _id = 5 AND logo = '14521755151246.png' AND back_logo <> '';
