import SEO_FILE from './seo.json';
export const SITE = {
  name: 'Prakash Training Institute',
  shortName: 'Prakash Training Institute',
  tagline: 'Taking Nation towards Atmanirbhar Bharat',
  // The site works on any domain: links and canonical URLs use the address it is opened on.
  get url() { return typeof window !== 'undefined' ? window.location.origin : ''; },
  shortAddress: 'Indiranagar, Bengaluru',
  mapLink: 'https://maps.google.com/?q=Prakash+Cellular+Service+Training+Center+Indiranagar+Bengaluru',
  classTimings: ['Mon – Sat, 10:15 AM – 7:15 PM', 'Weekend: Sat – Sun, 11:15 AM – 6:15 PM'],
  footerWord: 'PRAKASH',
  email: 'contact@prakashcellularservice.com', // default; change in Admin > Settings > Public contact email
  address:
    '35, 3rd Floor, Near Pillar No. 87, Chinmaya Mission Hospital Road, Stage 2, Eshwara Layout, Indiranagar, Bengaluru, Karnataka 560008',
  mapEmbed:
    'https://www.google.com/maps/embed?pb=!1m14!1m8!1m3!1d497651.64121836796!2d77.633736!3d12.978027!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3bae177e63d7f9e9%3A0xb7b68a47ba8405cb!2sPrakash%20Cellular%20Service%20-%20Training%20Center!5e0!3m2!1sen!2sus!4v1755152618231!5m2!1sen!2sus',
  phones: [
    { label: '+91 98802 64324', tel: '+919880264324', wa: '919880264324' },
  ],
  social: {
    facebook: 'https://www.facebook.com/prakashcellularservice/',
    instagram: 'https://www.instagram.com/prakash_cellular_service/?hl=en',
    youtube: 'https://www.youtube.com/channel/UC2JMYBnLK5LYH-BeTFlFdMA',
    linkedin: '',
    x: '',
  },
};

/** Header menu. The owner can rename or hide items in Admin > Site settings. */
export const MENU = [
  { label: 'Home', to: '/', show: true },
  { label: 'Courses', to: '/courses', show: true },
  { label: 'About', to: '/about-us', show: true },
  { label: 'Gallery', to: '/gallery', show: true },
  { label: 'Blog', to: '/blog', show: true },
];
/** Switches and small texts that change often. Edited in Admin > Site settings. */
export const OPTIONS = {
  logo: '/static/brand/logo.png',
  favicon: '/static/brand/logo.png',
  showTopBar: true,
  announcement: { show: false, text: 'Admissions open for the next batch. Call us to reserve your seat.', link: '/enquire', linkLabel: 'Enroll now' },
  whatsapp: { show: true, number: '', message: 'Hi, I would like to know more about your training courses.' },
};
/** Google title, description and share picture of each page (Admin > Site settings > Google search). */
export const SEO_EDIT = { ogImage: SEO_FILE.ogImage, pages: Object.fromEntries(Object.entries(SEO_FILE.pages).map(([k, v]) => [k, { title: v.title, description: v.description }])) };

export const FILTERS = {
  all: 'All courses',
  mobile: 'Mobile',
  laptop: 'Laptop & MacBook',
  advanced: 'Advanced',
  iphone: 'iPhone',
  android: 'Android',
  macbook: 'MacBook',
};

export const INTERESTS = [
  { label: 'iPhone', tag: 'iphone', img: '/static/brand/i1.png' },
  { label: 'MacBook', tag: 'macbook', img: '/static/brand/i2.png' },
  { label: 'Android', tag: 'android', img: '/static/brand/i3.png' },
  { label: 'Windows', tag: 'laptop', img: '/static/brand/i4.png' },
];

export const WHY = [
  { title: 'Latest Curriculum', text: 'Modules built around today’s phones and laptops: 5G, OLED, USB Type-C PD charging, iPhone NAND and MacBook T2.', img: '/static/brand/w1.png', code: 'U1' },
  { title: 'Hi-Tech Labs', text: 'A lab with a soldering and test station for each student: hot air, DC power supply, multimeter and DSO.', img: '/static/brand/w2.png', code: 'U2' },
  { title: 'Instructor Support', text: 'Trainers who repair devices every day and teach the methods used on real customer boards.', img: '/static/brand/w3.png', code: 'U3' },
  { title: 'Course Certificate', text: 'A Prakash Training Institute certificate when you complete your course.', img: '/static/brand/w4.png', code: 'U4' },
];

export const FAQS = [
  ['What is chip-level repair training?', 'Chip-level repair means finding and fixing the exact faulty component on a motherboard (an IC, capacitor, coil or connector) instead of replacing the whole board. You learn schematic reading, multimeter and DSO testing, short circuit detection and micro-soldering on real phones and laptops.'],
  ['How long are the Smartphone and Laptop Chip-Level courses ?', 'Each of the Smartphone Chip-Level and Laptop Chip-Level Repair courses runs for 30 days with hands-on practical training every day. The Smartphone course has 20 modules and the Laptop course has 17 modules. The Combo course covers both.'],
  ['Do I need any earlier experience or an electronics background ?', 'No. Both courses start from electronics fundamentals and power basics, so beginners can join. Technicians who already repair can use the Master Level course.'],
  ['Will I practise on real phones and laptops ?', 'Yes. You work on real Android phones, iPhones, Windows laptops and MacBooks using professional tools such as a multimeter, DC power supply, hot air station and DSO (oscilloscope).'],
  ['Do You Provide Certificates Of The Course ?', 'Yes we provide certificates after successful completion of the course.'],
  ['Is there any age limit or gender preference ?', 'No. There is no age limit or gender preference.'],
  ['Do you provide support to your students ?', 'Yes, we provide life time technical help & support.'],
  ['Do You Provide Placement ?', 'Yes, we provide placement support on completion of the Combo course (Mobile and Laptop Chip-Level Repair). Ask our counsellor how it works for your city.'],
  ['What is the language of Instructions of the course ?', 'The Instructions are provided in Hindi, English, Tamil, Telugu, Kannada, Malayalam & Nepali.'],
];

/** The one written review on the old site, shown as a Google review without invented names or photos. */
export const REVIEWS = [
  { text: 'This is very good training centre, the trainer Mr. Srikar sir and Mr. Rabin sir had very good trainer. Especially in android mobile class, thanks to, My mobile training center 😊', source: 'Google review' },
];

/** Real photos from Prakash Training Institute events (from the old site's review cards). */
export const EVENT_PHOTOS = [
  { src: '/static/reviews/x11.png', alt: 'Students and guests at a Prakash Training Institute event' },
  { src: '/static/reviews/x8.png', alt: 'Award presentation at a Prakash Training Institute event' },
];

/**
 * Old URLs from the live site and its sitemap, mapped to the new ones,
 * so links from Google, WhatsApp and social posts keep working after the switch.
 */
export const REDIRECTS = {
  '/about': '/about-us',
  '/founder': '/dr-prakash-vishwakarma',
  '/contact': '/enquire',
  '/contactus': '/enquire',
  // Courses of the old list now live in the new five-course list.
  '/courses/android-phone-repair-course': '/courses/mobile-repair-course-android-and-iphone',
  '/courses/iphone-repair-course': '/courses/mobile-repair-course-android-and-iphone',
  '/courses/mobile-repair-course-–-android-&-iphone': '/courses/mobile-repair-course-android-and-iphone',
  '/courses/laptop-with-macbook-repair-course': '/courses/laptop-repair-course-windows-and-macbook',
  '/courses/laptop-and-macbook-repair-course-weekend': '/courses/laptop-repair-course-windows-and-macbook',
  '/courses/laptop-with-macbook-repairing-course': '/courses/laptop-repair-course-windows-and-macbook',
  '/courses/mobile-and-laptop-repair-course': '/courses/combo-course-mobile-and-laptop-repair',
  '/courses/mobile-and-laptop-repairing-course': '/courses/combo-course-mobile-and-laptop-repair',
  '/courses/android-phone-repairing-course': '/courses/mobile-repair-course-android-and-iphone',
};

export const LANGUAGES = ['Hindi', 'English', 'Tamil', 'Telugu', 'Kannada', 'Malayalam', 'Nepali'];

export const JOURNEY = [
  { year: 'Bilara, Rajasthan', title: 'A childhood with electronics', text: 'Prakash Vishwakarma grows up fascinated by modern electronic devices.' },
  { year: 'The mobile store', title: 'Learning every brand', text: 'Working in a mobile store, he learns brands, features and how devices fail.' },
  { year: 'Bangalore', title: 'A big dream, little money', text: 'He moves to Bangalore and masters laptop and smartphone technology.' },
  { year: '2000 · Indiranagar', title: 'The first small shop', text: 'He opens a small mobile and smartphone repair shop in Indiranagar.' },
  { year: 'Today', title: '24,000 sq. ft. center', text: 'A repair and training center where hundreds train and thousands of devices are repaired every year.' },
];

/**
 * The pictures that change every 3 seconds in the Home page banner. Change them in Admin > Website content.
 * focus = which part of the picture stays visible in the tall frame (left% top%).
 */
export const HERO_SLIDES = [
  { src: '/static/people/drimage.png', focus: '57% 22%', title: 'Dr Prakash Vishwakarma', text: 'Founder & CEO · Training since 2000' },
  { src: '/static/gallery/g12.png', focus: '0% 40%', title: 'Teaching on stage', text: 'Live sessions with students and guests' },
  { src: '/static/gallery/g15.png', focus: '70% 40%', title: 'Hands-on workshops', text: 'Learn on real devices' },
  { src: '/static/gallery/g2.png', focus: '50% 50%', title: 'Our repair lab', text: 'A soldering and test station for every student' },
  { src: '/static/people/drimage3.png', focus: '63% 40%', title: 'Celebrating success', text: 'Awards and milestones at our center' },
  { src: '/static/gallery/g7.png', focus: '50% 50%', title: 'Seminars at our center', text: 'A full hall of students and trainers' },
];
/** Photos that slide on the right of the "Why choose us" section (About and Founder pages). Editable in Admin > Website content. */
export const WHY_SLIDES = ['/static/gallery/g3.png', '/static/gallery/g2.png', '/static/gallery/g15.png'];

export const GALLERY = Array.from({ length: 20 }, (_, i) => `/static/gallery/g${i + 1}.png`);

export const waLink = (text = OPTIONS.whatsapp.message) =>
  `https://wa.me/${OPTIONS.whatsapp.number || SITE.phones[0]?.wa || ''}?text=${encodeURIComponent(text)}`;

