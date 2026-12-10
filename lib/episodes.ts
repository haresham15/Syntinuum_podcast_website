export interface Episode {
    id: string;
    title: string;
    guest: string;
    product: string;
    desc: string;
    image: string;
    link: string;
    content?: string;
    date?: string;
    spotifyLink?: string;
    appleLink?: string;
    youtubeLink?: string;
    amazonLink?: string;
    castboxLink?: string;
}

export const season1Episodes: Episode[] = [
    {
        id: 's1-e1',
        title: 'AI Assisted Architecture',
        guest: 'Architecture Team',
        product: 'AI Design',
        desc: 'How AI is shaping the skyline. The role of generative design in modern construction and urban planning.',
        image: '/media/s1/9.png',
        link: 'https://youtu.be/YKkqn0x3mEQ'
    },
    {
        id: 's1-e2',
        title: 'XVision Headset',
        guest: 'Augmedics Team',
        product: 'XVision',
        desc: 'Augmented reality for surgeons. Giving doctors x-ray vision to see through anatomy during complex procedures.',
        image: '/media/s1/10.png',
        link: 'https://youtu.be/z6naGP1PY74'
    },
    {
        id: 's1-e3',
        title: 'NAQi Neural Earbuds',
        guest: 'Dave Segal',
        product: 'NAQI Earbuds',
        desc: 'Control digital devices with your mind? Neural earbuds and the future of human-computer interfaces.',
        image: '/media/s1/11.png',
        link: 'https://youtu.be/-fH-FkjSY-s'
    },
    {
        id: 's1-e4',
        title: 'Rainstick Shower',
        guest: 'Alisha McFetridge',
        product: 'Rainstick',
        desc: 'The sustainable shower of the future. Saving water and energy without compromising the shower experience.',
        image: '/media/s1/12.png',
        link: 'https://youtu.be/Q4RHkE_ojBE'
    },
    {
        id: 's1-e5',
        title: 'AI Art Theft Prevention',
        guest: 'Dr. Shawn Shan',
        product: 'Glaze AI Prevention',
        desc: 'Protecting art from theft. How AI is revolutionizing the art world and keeping priceless works safe.',
        image: '/media/s1/13.png',
        link: 'https://youtu.be/FaUqpbqMcps'
    },
    {
        id: 's1-e6',
        title: 'GACW',
        guest: 'Dr. Zoltan Kemeney',
        product: 'Air Sus. Wheels',
        desc: 'Reinventing the wheel. Air suspension technology for heavy machinery that improves efficiency and durability.',
        image: '/media/s1/14.png',
        link: 'https://youtu.be/oljsu5EuXZw'
    },
    {
        id: 's1-e7',
        title: 'FeaturePrint',
        guest: 'Mr.Roei Ganzarski',
        product: 'FeaturePrint',
        desc: 'Authenticating products with a single photo. The physics of uniqueness and the end of counterfeiting.',
        image: '/media/s1/15.png',
        link: 'https://youtu.be/ZFkU_g8cGI0'
    },
    {
        id: 's1-e8',
        title: 'Ehrman Crest School',
        guest: 'Timothy J. Eiler',
        product: 'Ehrman Crest',
        desc: 'Exploring the layout of the future. How Ehrman Crest is redefining education through architecture and design.',
        image: '/media/s1/16.png',
        link: 'https://youtu.be/CRt8Whi_K4c'
    }
];

export const season2Episodes: Episode[] = [
    {
        id: 's2-e1',
        title: 'Nuwa Smart Pen',
        guest: 'Marc Tuinier',
        product: 'Nuwa Pen',
        desc: 'Reinventing the pen for the digital age. This AI-powered ballpoint pen digitizes your handwriting on any paper.',
        image: '/media/s2/1.png',
        link: 'https://youtube.com/watch?v=TRuFpK_j-YE'
    },
    {
        id: 's2-e2',
        title: 'Neuro-Law Special',
        guest: 'Joseph Wszalek',
        product: 'Neuro-Law',
        desc: 'A deep dive into the intersection of neuroscience and law. How brain science is changing the way we understand justice and responsibility.',
        image: '/media/s2/2.png',
        link: 'https://youtube.com/watch?v=Tt4CBcyt-2c'
    },
    {
        id: 's2-e3',
        title: 'Honda Hydrogen',
        guest: 'Honda R&D',
        product: 'CR-V e:FCEV',
        desc: 'Implementing innovations in hydrogen fuel cell technology. Exploring the future of sustainable mobility with Honda\'s latest advancements.',
        image: '/media/s2/3.png',
        link: 'https://www.youtube.com/@Adapt-ImplementingInnovations'
    },
    {
        id: 's2-e4',
        title: 'Notpla',
        guest: 'Callum Rhodes',
        product: 'Notpla Packaging',
        desc: 'Revolutionary packaging that disappears. Made from seaweed and plants, Notpla offers a sustainable alternative to single-use plastics.',
        image: '/media/s2/4.png',
        link: 'https://www.youtube.com/@Adapt-ImplementingInnovations'
    },
    {
        id: 's2-e5',
        title: 'Baracoda',
        guest: 'Thomas Serval',
        product: 'BMind Mirror',
        desc: 'Pioneering the daily healthtech revolution with the world\'s first AI-powered smart mirror for mental wellness and stress management.',
        image: '/media/s2/5.png',
        link: 'https://www.youtube.com/@Adapt-ImplementingInnovations'
    },
    {
        id: 's2-e6',
        title: 'Whispp',
        guest: 'Joris Castermans',
        product: 'Whispp App',
        desc: 'AI-powered speech technology that converts whispered speech into a clear and natural voice for people with voice disabilities.',
        image: '/media/s2/6.png',
        link: 'https://www.youtube.com/@Adapt-ImplementingInnovations'
    },
    {
        id: 's2-e7',
        title: 'BackAware Workout Belt',
        guest: 'Dr. Peter O\'Sullivan',
        product: 'BackAware',
        desc: 'A smart belt utilizing AI to provide real-time feedback on back posture during workouts, preventing injury and maximizing efficiency.',
        image: '/media/s2/7.png',
        link: 'https://youtube.com/watch?v=Dx08Oxq65eg'
    },
    {
        id: 's2-e8',
        title: 'Colorpik AI Smart Pen',
        guest: 'Steve Wang',
        product: 'Colorpik',
        desc: 'The world\'s first pen that can scan and reproduce any color in the universe. A revolutionary tool for artists and designers.',
        image: '/media/s2/8.png',
        link: 'https://youtube.com/watch?v=V-xad4CYvis'
    }
];

export const season3Episodes: Episode[] = [
    {
        id: 's3-e1',
        title: 'Lotus Smart Rings',
        guest: 'Mr. Dhaval Patel',
        product: 'Lotus Smart Rings',
        desc: 'The episode delves into the intricacies of designing and manufacturing smart rings, exploring the challenges of miniaturization, power management, and user experience. Mr. Patel shares his insights on the future of wearable technology and the potential of smart rings to revolutionize the way we interact with our digital world.',
        image: '/media/s3/1.png',
        link: 'https://youtu.be/lZH9AY-B07M'
    },
    {
        id: 's3-e2',
        title: 'Sustainable Food Tech & Mycoprotein Synthesis',
        guest: 'Paul Shapiro',
        product: 'The Better Meat Company',
        desc: 'In this episode, we dive into sustainable food tech and mycoprotein synthesis with Paul Shapiro from The Better Meat Company. We explore how growing meat without animals could revolutionize dinner and the world.',
        image: '/media/s3/2.png',
        link: 'https://youtu.be/oaZFKyy7Kc4'
    },
    {
        id: 's3-e3',
        title: 'CAS Newton',
        guest: 'Andrea Jacobs',
        product: 'CAS Newton',
        desc: 'In this special in-person episode, we explore the intersection of artificial intelligence, data science, and the future of scientific discovery with Andrea Jacobs, the Director of Artificial Intelligence at Chemical Abstracts Service (CAS).\n\nWe dive deep into how CAS Newton is leveraging advanced AI models to accelerate chemical research, manage massive datasets, and uncover new scientific breakthroughs. Discover the behind-the-scenes challenges of building AI tools for scientists and what the future holds for data-driven discovery.',
        image: '/media/s3/3.png',
        link: 'https://youtu.be/6Pk0pJTrRrs'
    },
    ...Array.from({ length: 6 }).map((_, i) => ({
        id: `s3-e${i + 4}`,
        title: 'Coming Soon',
        guest: 'TBA',
        product: '',
        desc: 'Stay tuned for more exciting episodes in Season 3!',
        image: '',
        link: '#'
    }))
];

export async function getAllEpisodes(): Promise<Episode[]> {
    return [...season1Episodes, ...season2Episodes, ...season3Episodes];
}

export async function getEpisodeById(id: string): Promise<(Episode & { content: string, date: string }) | undefined> {
    const episodes = await getAllEpisodes();
    const ep = episodes.find(e => e.id === id);
    if (!ep) return undefined;
    return {
        ...ep,
        content: ep.desc,
        date: new Date().toISOString()
    };
}

export async function getRelatedEpisodes(id: string, count: number): Promise<Episode[]> {
    const episodes = await getAllEpisodes();
    return episodes.filter(e => e.id !== id).slice(0, count);
}
