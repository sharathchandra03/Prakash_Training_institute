-- Reword claims in course descriptions that cannot be backed up, so students know exactly what they get.
-- Only exact old phrases are replaced, so re-running or later admin edits are not affected.

UPDATE tbl_course SET description = REPLACE(description,
  'students will earn a globally recognized certification that validates their skills and opens up opportunities in the repair industry',
  'students receive a Prakash Training Institute course completion certificate that records the skills they have trained in')
WHERE description LIKE '%earn a globally recognized certification that validates%';

UPDATE tbl_course SET description = REPLACE(description, 'Globally Recognized Certification:', 'Course Completion Certificate:')
WHERE description LIKE '%Globally Recognized Certification:%';

UPDATE tbl_course SET description = REPLACE(description,
  'you will earn a globally recognized certification, boosting your credibility as a certified mobile phone technician',
  'you receive a Prakash Training Institute course completion certificate to show customers and employers the training you have done')
WHERE description LIKE '%earn a globally recognized certification, boosting%';

UPDATE tbl_course SET description = REPLACE(description,
  'participants receive a globally recognized certification, opening up a world of opportunities in the repair industry',
  'participants receive a Prakash Training Institute course completion certificate')
WHERE description LIKE '%receive a globally recognized certification, opening%';

UPDATE tbl_course SET description = REPLACE(description, 'Recognized as the leading mobile and laptop repairing institute in Bangalore',
  'An established mobile and laptop repairing institute in Bangalore since 2000')
WHERE description LIKE '%Recognized as the leading mobile and laptop repairing institute%';

UPDATE tbl_course SET description = REPLACE(description, 'As the leading mobile and laptop repair institute in Bangalore',
  'As an established mobile and laptop repair institute in Bangalore since 2000')
WHERE description LIKE '%As the leading mobile and laptop repair institute in Bangalore%';

UPDATE tbl_course SET description = REPLACE(description, 'With a focus on real-world applications and certified training,',
  'With a focus on real-world applications and structured, hands-on training,')
WHERE description LIKE '%real-world applications and certified training%';
