import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, Sparkles, Volume2, VolumeX } from 'lucide-react';

interface IntroScreenProps {
  onEnter: () => void;
}

const VIDEO_SRC = '/assets/aistudio/Change_video_ratio_retaining_audio_fcccbab4_96344f93.mp4';
const POSTER_SRC = '/assets/gnosis-lobby-poster.jpg';

const AMBIENT_ORBS = [
  { className: 'top-[12%] left-[8%] w-44 h-44 bg-sky-400/12', delay: '0s' },
  { className: 'bottom-[18%] right-[10%] w-56 h-56 bg-amber-400/14', delay: '1.8s' },
  { className: 'top-[22%] right-[16%] w-36 h-36 bg-amber-300/10', delay: '3.2s' },
] as const;

const BUTTON_SPARKS = [
  { left: '14%', bottom: '8px', drift: '-10px', duration: '2.4s', delay: '0s', size: 'w-1.5 h-1.5' },
  { left: '34%', bottom: '4px', drift: '8px', duration: '2.9s', delay: '0.7s', size: 'w-1 h-1' },
  { left: '58%', bottom: '6px', drift: '-6px', duration: '2.6s', delay: '1.3s', size: 'w-1.5 h-1.5' },
  { left: '78%', bottom: '10px', drift: '12px', duration: '3.1s', delay: '0.4s', size: 'w-1 h-1' },
  { left: '90%', bottom: '4px', drift: '-8px', duration: '2.5s', delay: '1.8s', size: 'w-1.5 h-1.5' },
] as const;

export function IntroScreen({ onEnter }: IntroScreenProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hasEnteredRef = useRef(false);
  const userExplicitlyMutedRef = useRef(false);
  const exitTimerRef = useRef<number | null>(null);

  const [isMuted, setIsMuted] = useState(true);
  const [exiting, setExiting] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [posterFailed, setPosterFailed] = useState(false);

  const enableAudioOnFirstInteraction = useCallback(() => {
    if (userExplicitlyMutedRef.current) return;
    const video = videoRef.current;
    if (!video) return;

    video.muted = false;
    video.volume = 1;
    setIsMuted(false);

    if (video.paused) {
      video.play().catch(() => {
        // Keep muted playback running cleanly if browser refuses unmuted play
        video.muted = true;
        setIsMuted(true);
        video.play().catch(() => {});
      });
    }
  }, []);

  const triggerEnter = useCallback(() => {
    if (hasEnteredRef.current) return;
    hasEnteredRef.current = true;

    enableAudioOnFirstInteraction();
    setExiting(true);

    exitTimerRef.current = window.setTimeout(() => {
      onEnter();
    }, 450);
  }, [enableAudioOnFirstInteraction, onEnter]);

  // Start video playback reliably muted on mount and clean up timers on unmount
  useEffect(() => {
    const video = videoRef.current;
    if (video) {
      video.muted = true;
      video.play().catch(() => {
        // Fallback poster remains cleanly visible until user interacts
      });
    }

    return () => {
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
      }
    };
  }, []);

  // Keyboard navigation & first-interaction audio unlock
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'm' || e.key === 'M') {
        const video = videoRef.current;
        if (!video) return;
        const nextMuted = !video.muted;
        video.muted = nextMuted;
        video.volume = 1;
        userExplicitlyMutedRef.current = nextMuted;
        setIsMuted(nextMuted);
        if (!nextMuted && video.paused) {
          video.play().catch(() => {});
        }
        return;
      }

      enableAudioOnFirstInteraction();

      if (e.key === 'Enter' || e.key === ' ') {
        const activeTag = document.activeElement?.tagName;
        if (activeTag === 'BUTTON') return;
        e.preventDefault();
        triggerEnter();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [enableAudioOnFirstInteraction, triggerEnter]);

  const handleToggleSound = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    const video = videoRef.current;
    const nextMuted = !isMuted;

    userExplicitlyMutedRef.current = nextMuted;
    setIsMuted(nextMuted);

    if (video) {
      video.muted = nextMuted;
      video.volume = 1;
      if (!nextMuted && video.paused) {
        video.play().catch(() => {});
      }
    }
  };

  const handleExploreClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    triggerEnter();
  };

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label="Enter GNOSIS — Click anywhere to launch the Home Page"
      onClick={triggerEnter}
      style={{ width: '100vw', height: '100dvh' }}
      className={`fixed inset-0 z-50 m-0 p-0 overflow-hidden bg-[#03060f] cursor-pointer select-none transition-opacity duration-450 ease-[cubic-bezier(0.16,1,0.3,1)] ${
        exiting ? 'opacity-0' : 'opacity-100'
      }`}
    >
      {/* Ambient backdrop layer for tall mobile portrait screens & video load fallback */}
      <div
        aria-hidden="true"
        className={`absolute inset-0 pointer-events-none transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          exiting ? 'scale-110' : 'scale-100'
        }`}
      >
        {!posterFailed ? (
          <img
            src={POSTER_SRC}
            alt=""
            onError={() => setPosterFailed(true)}
            className="w-full h-full object-cover scale-110 blur-2xl opacity-75"
          />
        ) : (
          <div className="w-full h-full bg-[radial-gradient(ellipse_at_center,_rgba(30,58,138,0.45)_0%,_rgba(5,10,24,0.95)_60%,_#03060f_100%)]" />
        )}
      </div>

      {/* Primary 16:9 full-screen cinematic video */}
      <div
        className={`absolute inset-0 flex items-center justify-center pointer-events-none transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          exiting ? 'scale-[1.09]' : 'scale-100'
        }`}
      >
        {!videoFailed ? (
          <video
            ref={videoRef}
            src={VIDEO_SRC}
            poster={POSTER_SRC}
            autoPlay
            loop
            muted
            playsInline
            preload="auto"
            aria-label="GNOSIS — The Ultimate Knowledge Arena intro video"
            onError={() => setVideoFailed(true)}
            className="w-full h-full intro-video-responsive block"
          />
        ) : !posterFailed ? (
          <img
            src={POSTER_SRC}
            alt="GNOSIS — The Ultimate Knowledge Arena"
            className="w-full h-full intro-video-responsive block"
          />
        ) : null}
      </div>

      {/* Subtle AAA lobby edge vignette & atmospheric light orbs (leaves central logo crisp) */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_center,transparent_46%,rgba(2,5,15,0.45)_85%,rgba(2,5,15,0.78)_100%)]"
      />
      <div aria-hidden="true" className="absolute inset-0 pointer-events-none overflow-hidden">
        {AMBIENT_ORBS.map((orb, idx) => (
          <div
            key={idx}
            style={{ animationDelay: orb.delay }}
            className={`absolute rounded-full blur-3xl animate-lobby-orb ${orb.className}`}
          />
        ))}
      </div>

      {/* Magical golden light surge on enter click */}
      <div
        aria-hidden="true"
        className={`absolute inset-0 pointer-events-none transition-all duration-450 ease-out bg-[radial-gradient(circle_at_75%_82%,rgba(253,224,71,0.38)_0%,rgba(56,189,248,0.18)_42%,transparent_76%)] ${
          exiting ? 'opacity-100 scale-110' : 'opacity-0 scale-95'
        }`}
      />

      {/* Top-right Sound Toggle (stops propagation so toggling audio keeps you on the intro) */}
      <div className="fixed top-4 right-4 sm:top-7 sm:right-8 z-30">
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={handleToggleSound}
          aria-label={isMuted ? 'Enable video audio' : 'Mute video audio'}
          aria-pressed={!isMuted}
          className="group min-h-[44px] px-4 py-2 rounded-xl bg-[#070d1f]/75 hover:bg-[#0d193a]/90 backdrop-blur-md border border-amber-300/35 hover:border-amber-300/75 text-xs sm:text-sm font-semibold text-slate-100 shadow-[0_8px_24px_-8px_rgba(2,6,23,0.85)] transition-all duration-200 inline-flex items-center gap-2 cursor-pointer"
        >
          {isMuted ? (
            <>
              <VolumeX className="w-4 h-4 text-amber-300" aria-hidden="true" />
              <span className="whitespace-nowrap">Sound Off</span>
            </>
          ) : (
            <>
              <Volume2 className="w-4 h-4 text-emerald-300" aria-hidden="true" />
              <span className="whitespace-nowrap">Sound On</span>
            </>
          )}
        </button>
      </div>

      {/* Subtle bottom-left affordance cue */}
      <div
        aria-hidden="true"
        className="fixed bottom-7 left-5 sm:bottom-10 sm:left-9 z-20 pointer-events-none hidden sm:flex items-center gap-2 text-xs font-medium tracking-wider uppercase text-slate-200/80 drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]"
      >
        <span>Click anywhere to enter</span>
      </div>

      {/* Magical Free Fire-inspired EXPLORE button fixed at bottom-right */}
      <div className="fixed bottom-6 right-5 sm:bottom-9 sm:right-9 z-30 pb-safe">
        <div className="relative group">
          {/* Outer breathing magical aura */}
          <div
            aria-hidden="true"
            className="absolute -inset-2 rounded-2xl bg-gradient-to-r from-amber-400/50 via-yellow-300/40 to-sky-400/45 blur-lg animate-lobby-aura pointer-events-none"
          />

          {/* Floating golden particles around the entrance CTA */}
          <div
            aria-hidden="true"
            className="absolute -inset-x-3 -top-5 -bottom-1 pointer-events-none overflow-visible"
          >
            {BUTTON_SPARKS.map((spark, idx) => (
              <span
                key={idx}
                style={
                  {
                    left: spark.left,
                    bottom: spark.bottom,
                    '--spark-drift': spark.drift,
                    '--spark-duration': spark.duration,
                    '--spark-delay': spark.delay,
                  } as React.CSSProperties
                }
                className={`absolute rounded-full bg-amber-200 shadow-[0_0_8px_2px_rgba(253,224,71,0.85)] animate-lobby-spark ${spark.size}`}
              />
            ))}
          </div>

          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={handleExploreClick}
            aria-label="Explore GNOSIS — Enter Home Page"
            className="relative overflow-hidden min-h-[52px] sm:min-h-[56px] px-7 sm:px-9 py-3 rounded-xl bg-gradient-to-r from-[#162246]/92 via-[#0b132b]/95 to-[#241808]/92 backdrop-blur-md border border-amber-300/85 hover:border-amber-200 text-amber-100 font-display text-base sm:text-lg font-bold tracking-[0.14em] uppercase shadow-[0_0_30px_-4px_rgba(251,191,36,0.6),inset_0_1px_1px_rgba(255,255,255,0.3)] hover:shadow-[0_0_44px_2px_rgba(251,191,36,0.85),inset_0_1px_2px_rgba(255,255,255,0.45)] transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:scale-[1.05] active:scale-[0.97] inline-flex items-center gap-3 whitespace-nowrap cursor-pointer"
          >
            {/* Animated diagonal light sweep */}
            <span
              aria-hidden="true"
              className="absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-amber-200/35 to-transparent animate-lobby-sweep pointer-events-none"
            />

            <Sparkles
              className="relative z-10 w-5 h-5 text-amber-300 transition-transform duration-200 group-hover:rotate-12"
              aria-hidden="true"
            />
            <span className="relative z-10 drop-shadow-[0_1px_6px_rgba(251,191,36,0.5)]">
              Explore
            </span>
            <ArrowRight
              className="relative z-10 w-5 h-5 text-amber-300 transition-transform duration-200 group-hover:translate-x-1"
              aria-hidden="true"
            />
          </button>
        </div>
      </div>
    </div>
  );
}
