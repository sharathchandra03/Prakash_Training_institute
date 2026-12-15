import { Link } from 'react-router-dom';
import useSeo from '../hooks/useSeo';
import { Button6 } from '../components/ui/button-6';

export default function NotFound() {
  useSeo({ title: 'Page not found', noindex: true });
  return (
    <section className="sec">
      <div className="container center thanks">
        <p className="eyebrow">Error 404</p>
        <h1>We could not find that page</h1>
        <p className="lead">The link may be old or mistyped. Try one of these instead.</p>
        <div className="row-act row-act--center">
          <Button6 variant="blue" to="/">Home</Button6>
          <Button6 variant="line" to="/courses">Courses</Button6>
          <Button6 variant="line" to="/enquire">Enroll now</Button6>
        </div>
      </div>
    </section>
  );
}
