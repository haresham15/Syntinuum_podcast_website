import Act1Hero from '@/components/acts/Act1Hero';
import Act2Credibility from '@/components/acts/Act2Credibility';
import Act3Manifesto from '@/components/acts/Act3Manifesto';
import Act4Spotlight from '@/components/acts/Act4Spotlight';
import Subscribe from '@/components/sections/Subscribe';
import SeasonCarousel from '@/components/sections/SeasonCarousel';
import { getEpisodesBySeason, toCard } from '@/lib/episodes';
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
            <SeasonCarousel id="season2" seasonTitle="SEASON 02: The Next Iteration" badgeText="Season Two" episodes={getEpisodesBySeason(2).map(toCard)} colorTheme="purple" />
            <SeasonCarousel id="season1" seasonTitle="SEASON 01: Retrospective Base Ground" badgeText="The Archive" episodes={getEpisodesBySeason(1).map(toCard)} colorTheme="primary" />
            <Subscribe />
            <ListenNowModal />
        </main>
    );
}
