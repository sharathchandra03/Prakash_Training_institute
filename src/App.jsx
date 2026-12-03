import { Suspense, lazy, useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { REDIRECTS } from './data/site';
import Header from './components/Header';
import Footer from './components/Footer';
import useReveal from './hooks/useReveal';
import useSpotlight from './hooks/useSpotlight';
import { DataProvider } from './lib/data';
import Home from './pages/Home';
import Courses from './pages/Courses';
import Course from './pages/Course';
import About from './pages/About';
import Founder from './pages/Founder';
import GalleryPage from './pages/GalleryPage';
import Contact from './pages/Contact';
import Enquire from './pages/Enquire';
import NotFound from './pages/NotFound';
import { Legal, Thanks } from './pages/Misc';
import { Login, Register } from './pages/student/Auth';
import { Account, MyCourse, MyCourses, RequireStudent } from './pages/student/Account';
import Enrol from './pages/student/Enrol';

// The admin panel is a separate download, loaded only when someone opens /admin.
const AdminApp = lazy(() => import('./admin/AdminApp'));

/** Unknown paths: send old live-site URLs to their new page, otherwise show 404. */
function Fallback() {
  const { pathname, search } = useLocation();
  let path = pathname;
  try { path = decodeURIComponent(pathname); } catch { /* keep raw path */ }
  const target = REDIRECTS[path.replace(/\/+$/, '')];
  return target ? <Navigate to={target + search} replace /> : <NotFound />;
}

function ScrollToTop() {
  const { pathname, search } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  // React changes pages without reloading, so report each page view to Google Analytics.
  useEffect(() => {
    if (pathname.startsWith('/admin')) return undefined;
    const t = setTimeout(() => {
      window.gtag?.('event', 'page_view', { page_path: pathname + search, page_title: document.title, page_location: window.location.href });
    }, 0);
    return () => clearTimeout(t);
  }, [pathname, search]);
  return null;
}

function PublicSite() {
  useReveal();
  useSpotlight();
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <Header />
      <main id="main">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/courses" element={<Courses />} />
          <Route path="/courses/:slug" element={<Course />} />
          <Route path="/about-us" element={<About />} />
          <Route path="/dr-prakash-vishwakarma" element={<Founder />} />
          <Route path="/gallery" element={<GalleryPage />} />
          <Route path="/contactus" element={<Contact />} />
          <Route path="/enquire" element={<Enquire />} />
          <Route path="/thank-you" element={<Thanks />} />
          <Route path="/terms-conditions" element={<Legal />} />
          <Route path="/privacy-policy" element={<Legal />} />
          <Route path="/cookie-policy" element={<Legal />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/enrol/:slug" element={<Enrol />} />
          <Route path="/mycourses" element={<RequireStudent><MyCourses /></RequireStudent>} />
          <Route path="/mycourses/:id" element={<RequireStudent><MyCourse /></RequireStudent>} />
          <Route path="/account" element={<RequireStudent><Account /></RequireStudent>} />
          <Route path="*" element={<Fallback />} />
        </Routes>
      </main>
      <Footer />
    </>
  );
}

export default function App() {
  return (
    <DataProvider>
      <ScrollToTop />
      <Routes>
        <Route path="/admin/*" element={<Suspense fallback={<div className="sec center muted">Loading admin…</div>}><AdminApp /></Suspense>} />
        <Route path="/*" element={<PublicSite />} />
      </Routes>
    </DataProvider>
  );
}
