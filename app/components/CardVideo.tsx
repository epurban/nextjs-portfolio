import { useEffect, useRef, useState } from "react";

export interface CardVideoProps {
  url: string;
  /** Shown until the video first plays. The video itself isn't downloaded before then. */
  poster: string;
  alt: string;
}

/** Plays while the card is hovered over. The button is for touch screens and keyboards, which can't hover. */
export const CardVideo = ({ url, poster, alt, hovered }: CardVideoProps & { hovered: boolean }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  // Rejects if it is paused again before it has loaded.
  const play = () => videoRef.current?.play().catch(() => {});

  useEffect(() => {
    if (hovered) play();
    else videoRef.current?.pause();
  }, [hovered]);

  return (
    <div className="relative aspect-video overflow-hidden rounded-lg bg-gray-900">
      <video
        ref={videoRef}
        src={url}
        poster={poster}
        aria-label={alt}
        className="size-full object-cover"
        muted
        loop
        playsInline
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      <button
        type="button"
        onClick={() => (playing ? videoRef.current?.pause() : play())}
        className="absolute right-3 bottom-3 min-h-11 cursor-pointer rounded-full bg-black/70 px-4 text-sm font-semibold text-white outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
      >
        {playing ? "Pause" : "Play"} <span className="sr-only">video</span>
      </button>
    </div>
  );
};
