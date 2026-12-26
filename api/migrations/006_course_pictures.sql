-- Real photos for the five course cards (only where no picture has been chosen yet).
UPDATE tbl_course SET logo = 'course-mobile.jpg', back_logo = 'course-mobile.jpg' WHERE kind = 'mobile' AND logo = '';
UPDATE tbl_course SET logo = 'course-laptop.jpg', back_logo = 'course-laptop.jpg' WHERE kind = 'laptop' AND logo = '';
UPDATE tbl_course SET logo = 'course-combo.jpg', back_logo = 'course-combo.jpg' WHERE kind = 'combo' AND logo = '';
UPDATE tbl_course SET logo = 'course-custom.jpg', back_logo = 'course-custom.jpg' WHERE kind = 'custom' AND logo = '';
UPDATE tbl_course SET logo = 'course-master.jpg', back_logo = 'course-master.jpg' WHERE kind = 'master' AND logo = '';
