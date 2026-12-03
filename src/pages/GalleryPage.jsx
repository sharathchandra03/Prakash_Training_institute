import { CtaBand, Gallery, PageHero } from '../components/Blocks';
import useSeo from '../hooks/useSeo';
import { GALLERY } from '../data/site';

export default function GalleryPage() {
  useSeo({ path: 'gallery' });
  return (
    <>
      <PageHero title="Gallery" lead="A look inside our labs, classes and events." ghost="LABS" variant={4} />
      <section className="sec">
        <div className="container"><Gallery images={GALLERY} className="gallery--masonry" /></div>
      </section>
      <CtaBand />
    </>
  );
}
