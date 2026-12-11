'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { clsx } from 'clsx';
import { scrollStore } from '@/lib/scroll/store';
import { Home, Play, Info, Mail, History, Trophy, Disc } from 'lucide-react';

const navItems = [
    { name: 'Home', path: '/', icon: Home },
    { name: 'About', path: '#act-manifesto', icon: Info },
    { name: 'History', path: '#act-eras', icon: History },
    { name: 'Achievements', path: '#act-credibility', icon: Trophy },
    { name: 'Seasons', path: '#act-spotlight', icon: Disc },
    { name: 'Listen', path: '#site-footer', icon: Mail },
];

export default function Navbar() {
    const [activeSection, setActiveSection] = useState('');

    useEffect(() => {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    setActiveSection(`#${entry.target.id}`);
                }
            });
        }, {
            root: null,
            rootMargin: '-50% 0px -50% 0px', // Trigger when section is in the middle of the viewport
        });

        navItems.forEach(item => {
            if (item.path !== '/' && item.path !== '#site-footer') {
                const el = document.querySelector(item.path);
                if (el) observer.observe(el);
            }
        });

        const handleScroll = () => {
            if (window.scrollY < 100) {
                setActiveSection('/');
            }
        };

        window.addEventListener('scroll', handleScroll);
        // Initial check for page load
        handleScroll();

        return () => {
            observer.disconnect();
            window.removeEventListener('scroll', handleScroll);
        };
    }, []);

    return (
        <motion.nav
            className="fixed top-4 inset-x-0 mx-auto z-40 bg-zinc-900/80 backdrop-blur-md border border-zinc-700/50 rounded-full px-5 py-2 shadow-2xl shadow-black/50 w-max max-w-[90vw] overflow-x-auto hide-scrollbar"
            initial={{ y: -100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 1, duration: 0.5 }}
        >
            <ul className="flex items-center gap-1 md:gap-4">
                {navItems.map((item) => {
                    const Icon = item.icon;
                    // Logic: item.path is like '#act-eras'. activeSection is '#act-eras'.
                    // For home ('/'), we check if activeSection is '/'.
                    const isActive = activeSection === item.path || (item.path === '/' && activeSection === '') || (item.path === '/' && activeSection === '/');

                    return (
                        <li key={item.name}>
                            <Link
                                href={item.path}
                                onClick={(e) => {
                                    if (item.path === '#site-footer') {
                                        // The footer is stuck to the viewport bottom, so a hash jump would fall short: go to the page end.
                                        e.preventDefault();
                                        const lenis = scrollStore.getState().lenis;
                                        const end = document.documentElement.scrollHeight;
                                        if (lenis) lenis.scrollTo(end);
                                        else window.scrollTo({ top: end });
                                        return;
                                    }
                                    setActiveSection(item.path);
                                }}
                                aria-label={item.name}
                                className={clsx(
                                    "relative flex items-center gap-1.5 px-3 py-1.5 text-xs md:text-sm font-medium transition-colors hover:text-neon-primary rounded-full hover:bg-white/5",
                                    isActive ? "text-white" : "text-zinc-400"
                                )}
                            >
                                <Icon size={16} />
                                <span className="hidden sm:inline">{item.name}</span>
                                {isActive && (
                                    <motion.span
                                        className="absolute -bottom-1 left-0 right-0 h-px bg-neon-primary shadow-[0_0_8px_var(--color-neon-primary)]"
                                        layoutId="navbar-underline"
                                    />
                                )}
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </motion.nav>
    );
}
