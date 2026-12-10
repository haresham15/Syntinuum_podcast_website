import Link from 'next/link';
import Act1Hero from '@/components/acts/Act1Hero';
import PolarityZone from '@/components/scroll/PolarityZone';
import About from '@/components/sections/About';
import HistorySwitch from '@/components/sections/HistorySwitch';
import Episodes from '@/components/sections/Episodes';
import Act2Credibility from '@/components/acts/Act2Credibility';
import Subscribe from '@/components/sections/Subscribe';
import SeasonCarousel from '@/components/sections/SeasonCarousel';
import { getEpisodesBySeason, toCard } from '@/lib/episodes';
import ListenNowModal from '@/components/ui/ListenNowModal';
import JsonLd from '@/components/seo/JsonLd';

export default function Home() {
    const nextTransmission = (
        <div className="p-6 h-full flex flex-col justify-center min-h-[22rem]">
            <div className="text-xs font-mono text-neon-purple mb-3">Next Transmission</div>
            <h3 className="text-xl font-bold mb-3 text-white">EP 05 is in production</h3>
            <p className="text-zinc-500 text-sm leading-relaxed mb-6">
                Know a founder or researcher building something new? Nominate them for Season 3.
            </p>
            <Link
                href="/pitch"
                className="block w-full text-center py-2 rounded-lg border transition-all text-xs font-mono font-bold tracking-widest uppercase mt-auto border-zinc-700 hover:bg-neon-purple hover:text-white hover:border-neon-purple"
            >
                Nominate an Innovator
            </Link>
        </div>
    );

    return (
        <main className="min-h-screen">
            <JsonLd />
            <Act1Hero />
            <PolarityZone polarity="light">
                <About />
            </PolarityZone>
            <HistorySwitch />
            <Act2Credibility />
            <Episodes />
            <SeasonCarousel id="season3" seasonTitle="SEASON 03: Growing and Learning" badgeText="Latest" episodes={getEpisodesBySeason(3).map(toCard)} colorTheme="purple" trailingCard={nextTransmission} />
            <SeasonCarousel id="season2" seasonTitle="SEASON 02: The Next Iteration" badgeText="Season Two" episodes={getEpisodesBySeason(2).map(toCard)} colorTheme="purple" />
            <SeasonCarousel id="season1" seasonTitle="SEASON 01: Retrospective Base Ground" badgeText="The Archive" episodes={getEpisodesBySeason(1).map(toCard)} colorTheme="primary" />
            <Subscribe />
            <ListenNowModal />
        </main>
    );
}
