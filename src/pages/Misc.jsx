import { useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { api } from '../lib/api';
import Icon from '../components/Icon';
import { PageHero } from '../components/Blocks';
import useSeo from '../hooks/useSeo';
import legal from '../data/legal.json';
import NotFound from './NotFound';

export function Thanks() {
  useSeo({ title: 'Thank you', path: 'thank-you', noindex: true });
  const [params] = useSearchParams();
  const viaWa = params.get('via') === 'whatsapp';
  return (
    <section className="sec">
      <div className="container center thanks">
        <div className="thanks__icon"><Icon name="check" size={44} /></div>
        <h1>Thank you!</h1>
        <p className="lead">
          {viaWa
            ? 'WhatsApp has opened with your details filled in. Press send in WhatsApp and our team will reply shortly.'
            : 'We have received your request. Our team will contact you shortly.'}
        </p>
        <div className="row-act row-act--center">
          <Link className="btn btn--blue" to="/courses"><span>Explore courses</span></Link>
          <Link className="btn btn--line" to="/"><span>Back to home</span></Link>
        </div>
      </div>
    </section>
  );
}

export function Legal() {
  const slug = useLocation().pathname.replace(/^\//, '');
  const [doc, setDoc] = useState(legal[slug]);
  // Show the latest text saved in Admin > Policy pages (the bundled copy is the fallback).
  useEffect(() => { setDoc(legal[slug]); api(`/cms/${slug}`).then((j) => setDoc({ title: j.title, html: j.html })).catch(() => {}); }, [slug]);
  useSeo(doc ? { path: slug } : { title: 'Page not found', noindex: true });
  if (!doc) return <NotFound />;
  return (
    <>
      <PageHero title={doc.title} variant={4} />
      <section className="sec">
        {/* trusted, sanitised content exported from the institute's own database */}
        <div className="container prose prose--narrow" dangerouslySetInnerHTML={{ __html: doc.html }} />
      </section>
    </>
  );
}
