import { useEffect, useRef } from "react";

const ASSETS = "https://markett.ca/__l5e/assets-v1";
export const ARMY_BANDS = {
  boom: { video: `${ASSETS}/e3990d5c-e278-43d9-95a5-fc4db24cdd2d/iam-boom-money-band.mp4`, poster: `${ASSETS}/99922e8b-46b4-4f7f-b909-d811a94f532b/iam-boom-money-poster.jpg` },
  disruptor: { video: `${ASSETS}/63c53e46-2b8e-4abf-b6cc-b6699490bdef/iam-band.mp4`, poster: `${ASSETS}/ec6d48a4-00b0-4c3d-a863-c494cc9e729e/iam-band-poster.jpg` },
} as const;

type Props = { band: keyof typeof ARMY_BANDS; kicker?: string; children: React.ReactNode; href?: string };

/** Skinny IAM army banner: decorative looping video behind a short headline. */
export default function ArmyBand({ band, kicker = "Powered by Industry Army Marketing", children, href }: Props) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = ref.current;
    if (!video || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) void video.play().catch(() => {}); else video.pause(); });
    observer.observe(video);
    return () => observer.disconnect();
  }, []);
  const { video, poster } = ARMY_BANDS[band];
  const body = (
    <div className="relative z-10 flex items-center gap-4 md:gap-6 px-5 md:px-10 py-6 md:py-8">
      <img src="/brand-journal/iam-seal.webp" width={88} height={88} alt="" className="h-14 w-14 md:h-20 md:w-20 shrink-0" loading="lazy" />
      <div>
        <p className="text-[10px] md:text-xs uppercase tracking-[0.25em] text-primary/90">{kicker}</p>
        <p className="font-display text-2xl md:text-4xl text-white leading-tight">{children}</p>
      </div>
    </div>
  );
  return (
    <div className="container mx-auto px-4 max-w-6xl my-6 md:my-10">
      <div className="relative overflow-hidden rounded-xl border border-primary/30 bg-black">
        <video ref={ref} className="absolute inset-0 h-full w-full object-cover opacity-70" muted loop playsInline preload="none" poster={poster} aria-hidden="true">
          <source src={video} type="video/mp4" />
        </video>
        <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/40 to-transparent" aria-hidden="true" />
        {href ? <a href={href} className="block focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">{body}</a> : body}
      </div>
    </div>
  );
}
