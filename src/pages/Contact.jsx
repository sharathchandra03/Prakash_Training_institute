import Icon from '../components/Icon';
import { PageHero } from '../components/Blocks';
import { ContactForm } from '../components/Forms';
import useSeo from '../hooks/useSeo';
import { OPTIONS, SITE, waLink } from '../data/site';
import { useContactEmail } from '../lib/data';

export default function Contact() {
  const email = useContactEmail();
  useSeo({ path: 'contactus' });
  return (
    <>
      <PageHero title="Contact Us" lead="Questions about a course, fees or batch dates? We are happy to help." ghost="HELLO" variant={2} />
      <section className="sec">
        <div className="container contact">
          <div className="contact__cards">
            <a className="ccard-mini spot" href={`tel:${SITE.phones[0].tel}`} data-reveal>
              <Icon name="phone" size={26} /><span><small>Contact Number</small>{SITE.phones.map((p) => <strong key={p.tel}>{p.label}</strong>)}</span>
            </a>
            {OPTIONS.whatsapp.show && (
              <a className="ccard-mini spot" href={waLink()} target="_blank" rel="noopener noreferrer" data-reveal>
                <Icon name="whatsapp" size={26} /><span><small>WhatsApp</small><strong>Chat with us</strong></span>
              </a>
            )}
            <a className="ccard-mini spot" href={`mailto:${email}`} data-reveal>
              <Icon name="mail" size={26} /><span><small>Email</small><strong className="break">{email}</strong></span>
            </a>
            <div className="ccard-mini" data-reveal>
              <Icon name="clock" size={26} /><span><small>Class timings</small>{SITE.classTimings.map((t, i) => (i === 0 ? <strong key={t}>{t}</strong> : <span key={t}>{t}</span>))}</span>
            </div>
            <div className="ccard-mini ccard-mini--wide" data-reveal>
              <Icon name="pin" size={26} /><span><small>Our Address</small><span>{SITE.address}</span></span>
            </div>
          </div>
          <div className="panel" data-reveal>
            <h2>Send us a message</h2>
            <ContactForm />
          </div>
        </div>
      </section>
      <section className="map">
        <iframe title="Prakash Cellular Service Training Center on Google Maps" src={SITE.mapEmbed} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
      </section>
    </>
  );
}
