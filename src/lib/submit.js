import { OPTIONS, SITE } from '../data/site';

const LABELS = { callback: 'Call-back request', enrol: 'Enrollment request', contact: 'Contact message' };
const FIELD_LABELS = {
  name: 'Name', phone: 'Phone', email: 'Email', city: 'City', course: 'Course',
  batch: 'Batch', language: 'Language', message: 'Message',
};

/** Used only when the website's server cannot be reached, so an enquiry is never lost. */
export function buildMessage(type, data) {
  const lines = [`${LABELS[type]} from the training website`];
  Object.entries(FIELD_LABELS).forEach(([k, label]) => { if (data[k]) lines.push(`${label}: ${data[k]}`); });
  return lines.join('\n');
}

export const whatsappUrl = (type, data) =>
  `https://wa.me/${OPTIONS.whatsapp.number || SITE.phones[0].wa}?text=${encodeURIComponent(buildMessage(type, data))}`;
