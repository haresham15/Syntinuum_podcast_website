import Act1Hero from '@/components/acts/Act1Hero';
import Act2Credibility from '@/components/acts/Act2Credibility';
import Act3Manifesto from '@/components/acts/Act3Manifesto';
import Act4Spotlight from '@/components/acts/Act4Spotlight';
import Act5Discography from '@/components/acts/Act5Discography';
import Act6Host from '@/components/acts/Act6Host';
import Subscribe from '@/components/sections/Subscribe';
import ListenNowModal from '@/components/ui/ListenNowModal';
import JsonLd from '@/components/seo/JsonLd';

export default function Home() {
    return (
        <main className="min-h-screen">
            <JsonLd />
            <Act1Hero />
            <Act2Credibility />
            <Act3Manifesto />
            <Act4Spotlight />
            <Act5Discography />
            <Act6Host />
            <Subscribe />
            <ListenNowModal />
        </main>
    );
}
