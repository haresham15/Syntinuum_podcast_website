import { ImageResponse } from 'next/og';
import { NextRequest } from 'next/server';

export const runtime = 'edge';

/**
 * Dynamic 1200x630 Open Graph card in the v5 "Bio-Electric Broadcast" system:
 * abyss canvas (#030712), carbon frame (#081020), cobalt structural hairlines (#2989FF / #0066FF),
 * living green accent (#00F08C), and a solid vermilion calibration bar (#FF3B1D, never blended).
 */
export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const rawTitle = searchParams.get('title')?.trim();
        const title = rawTitle ? rawTitle.slice(0, 96) : 'SYNTINUUM';
        const guest = searchParams.get('guest')?.trim().slice(0, 72) || '';
        const code = searchParams.get('code')?.trim().slice(0, 24) || '';

        return new ImageResponse(
            (
                <div
                    style={{
                        height: '100%',
                        width: '100%',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        backgroundColor: '#030712',
                        backgroundImage:
                            'radial-gradient(circle at 86% 24%, rgba(0, 102, 255, 0.28) 0%, rgba(0, 102, 255, 0) 52%), radial-gradient(circle at 18% 82%, rgba(0, 240, 140, 0.14) 0%, rgba(0, 240, 140, 0) 48%)',
                        color: '#F3F7FF',
                        fontFamily: 'sans-serif',
                        padding: '56px 64px',
                        position: 'relative',
                    }}
                >
                    {/* Crisp cobalt perimeter frame */}
                    <div
                        style={{
                            position: 'absolute',
                            top: '28px',
                            right: '28px',
                            bottom: '28px',
                            left: '28px',
                            border: '1px solid rgba(41, 137, 255, 0.28)',
                            display: 'flex',
                        }}
                    />

                    {/* Top telemetry bar */}
                    <div
                        style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            borderBottom: '1px solid rgba(148, 197, 255, 0.18)',
                            paddingBottom: '22px',
                        }}
                    >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                            <div
                                style={{
                                    width: '12px',
                                    height: '12px',
                                    backgroundColor: '#FF3B1D',
                                }}
                            />
                            <span
                                style={{
                                    fontSize: 22,
                                    fontWeight: 800,
                                    letterSpacing: '0.18em',
                                    color: '#F3F7FF',
                                }}
                            >
                                SYNTINUUM
                            </span>
                            <span
                                style={{
                                    fontSize: 18,
                                    letterSpacing: '0.12em',
                                    color: '#2989FF',
                                }}
                            >
                                {'//'}
                            </span>
                            <span
                                style={{
                                    fontSize: 18,
                                    letterSpacing: '0.14em',
                                    color: '#00F08C',
                                }}
                            >
                                ENDLESS EVOLUTIONS
                            </span>
                        </div>
                        <span
                            style={{
                                fontSize: 17,
                                letterSpacing: '0.12em',
                                color: '#8A9BB8',
                            }}
                        >
                            {code || 'SYN.PODCAST'}
                        </span>
                    </div>

                    {/* Center headline block */}
                    <div
                        style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '20px',
                            maxWidth: '980px',
                        }}
                    >
                        <div
                            style={{
                                fontSize: title.length > 42 ? 58 : 74,
                                fontWeight: 800,
                                letterSpacing: '-0.04em',
                                lineHeight: 0.98,
                                color: '#F3F7FF',
                            }}
                        >
                            {title}
                        </div>
                        {guest ? (
                            <div
                                style={{
                                    fontSize: 28,
                                    color: '#8A9BB8',
                                    display: 'flex',
                                    gap: '10px',
                                    alignItems: 'center',
                                }}
                            >
                                <span style={{ color: '#00F08C' }}>{'>'}</span>
                                <span>{guest}</span>
                            </div>
                        ) : (
                            <div
                                style={{
                                    fontSize: 26,
                                    color: '#8A9BB8',
                                }}
                            >
                                Conversations with the people building new technology.
                            </div>
                        )}
                    </div>

                    {/* Footer strip */}
                    <div
                        style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            borderTop: '1px solid rgba(148, 197, 255, 0.18)',
                            paddingTop: '22px',
                        }}
                    >
                        <span
                            style={{
                                fontSize: 17,
                                letterSpacing: '0.12em',
                                color: '#8A9BB8',
                            }}
                        >
                            HOSTED BY HARESH MURUGESAN
                        </span>
                        <span
                            style={{
                                backgroundColor: '#FF3B1D',
                                color: '#030712',
                                fontSize: 16,
                                fontWeight: 800,
                                letterSpacing: '0.1em',
                                padding: '8px 18px',
                                borderRadius: '2px',
                            }}
                        >
                            SYNTINUUMPODCAST.COM
                        </span>
                    </div>
                </div>
            ),
            {
                width: 1200,
                height: 630,
            }
        );
    } catch {
        return new Response('Failed to generate the image', {
            status: 500,
        });
    }
}
