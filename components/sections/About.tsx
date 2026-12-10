'use client';

import { motion } from 'framer-motion';
import { User, Terminal, Cpu } from 'lucide-react';

import Image from 'next/image';
import MeImg from '../media/me-copy.jpeg';

export default function About() {
    return (
        <section id="about" className="py-24 px-4 relative max-w-7xl mx-auto scroll-mt-24">
            <div className="flex flex-col md:flex-row gap-12 items-center">
                {/* Visual/Image Area */}
                <motion.div
                    initial={{ opacity: 0, x: -50 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    className="w-full md:w-1/3 relative rounded-2xl overflow-hidden group border border-(--hairline)"
                >
                    <div className="absolute inset-0 bg-gradient-to-br from-neon-purple/20 to-transparent opacity-50 group-hover:opacity-0 transition-opacity z-10" />

                    <Image
                        src={MeImg}
                        alt="Haresh Murugesan – Host of Syntinuum Podcast"
                        className="w-full h-auto object-contain transition-transform duration-700 group-hover:scale-105"
                        placeholder="blur"
                    />
                    {/* Decorative code lines */}
                    <div className="absolute bottom-4 left-4 text-[10px] font-mono text-neon-primary/80 z-20 bg-black/50 backdrop-blur-sm p-2 rounded border border-zinc-800/50">
                        <div>&gt; The Host</div>
                        <div>&gt; STATUS: OPERATIONAL</div>
                        <div>&gt; LOC: OHIO_STATE_UNIV</div>
                    </div>
                </motion.div>

                {/* Content */}
                <div className="w-full md:w-2/3">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        className="mb-8"
                    >
                        <div className="flex items-center gap-2 text-(--cyan-text) font-mono text-sm mb-4">
                            <Terminal size={16} />
                            <span>About the Show</span>
                        </div>
                        <h2 className="text-4xl md:text-5xl font-bold mb-6">The Architect</h2>
                        <div className="space-y-4 text-(--text-muted) leading-relaxed text-lg">
                            <p>
                                <span className="text-(--text) font-semibold">Haresh Murugesan</span>{" // Computer Science Engineering Student @ OSU."}
                            </p>
                            <p>
                                The world is a rapidly compiling codebase. New frameworks for living are introduced daily.
                                Most change people&apos;s lives in small ways. Others are generational creations helping millions navigate the world.
                            </p>
                            <p>
                                <strong className="text-(--text)">Syntinuum</strong> (formerly Adapt) documents this new reality.
                                We look at innovations and inventions in their earliest form, while they are still being put through countless stress tests and their creators are continuously testing how they will change the world.
                                Our goal is to document the progress of these creations and motivate the next generation to keep building toward meaningful change.
                            </p>
                        </div>
                    </motion.div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="p-4 bg-(--surface-raised) border border-(--hairline) rounded-lg">
                            <Cpu className="text-(--cyan-text) mb-2" />
                            <h3 className="text-(--text) font-bold mb-1">Tech Implementations</h3>
                            <p className="text-sm text-(--text-muted)">Analysis of emerging tech stacks in material reality.</p>
                        </div>
                        <div className="p-4 bg-(--surface-raised) border border-(--hairline) rounded-lg">
                            <Terminal className="text-(--amber-text) mb-2" />
                            <h3 className="text-(--text) font-bold mb-1">System Updates</h3>
                            <p className="text-sm text-(--text-muted)">Tracking the evolution of global adaptation strategies.</p>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
