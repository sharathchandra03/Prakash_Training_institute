import { Link } from 'react-router-dom';
import useSeo from '../hooks/useSeo';

export default function NotFound() {
  useSeo({ title: 'Page not found', noindex: true });
  return (
    <section className="sec">
      <div className="container center thanks">
        <p className="eyebrow">Error 404</p>
        <h1>We could not find that page</h1>
        <p className="lead">The link may be old or mistyped. Try one of these instead.</p>
        <div className="row-act row-act--center">
          <Link className="btn btn--blue" to="/"><span>Home</span></Link>
          <Link className="btn btn--line" to="/courses"><span>Courses</span></Link>
          <Link className="btn btn--line" to="/contactus"><span>Contact</span></Link>
        </div>
      </div>
    </section>
  );
}
