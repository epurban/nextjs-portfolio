import { useVideoInView } from "@/hooks/useVideoInView";

export interface CardVideoProps {
  url: string;
  /** Shown until the video first plays. The video itself isn't downloaded before then. */
  poster: string;
  alt: string;
}

interface Props extends CardVideoProps {
  title: string;
  openerRef: React.Ref<HTMLButtonElement>;
  isFullscreen: boolean;
  /** Gets the time it had reached, in seconds. */
  onOpen: (time: number) => void;
}

/** Plays while it is in view. Clicking it opens it in fullscreen. */
export const CardVideo = ({ url, poster, alt, title, openerRef, isFullscreen, onOpen }: Props) => {
  const { videoRef, playing, setPlaying, handleToggle } = useVideoInView({ threshold: 0.25, held: isFullscreen });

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
        ref={openerRef}
        type="button"
        aria-label={`Open ${title} video in fullscreen`}
        onClick={() => onOpen(videoRef.current?.currentTime ?? 0)}
        className="absolute inset-0 cursor-pointer rounded-lg outline-none ring-inset focus-visible:ring-2 focus-visible:ring-blue-500"
      />
      <button
        type="button"
        onClick={handleToggle}
        className="absolute right-3 bottom-3 min-h-11 cursor-pointer rounded-full bg-black/70 px-4 text-sm font-semibold text-white outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
      >
        {playing ? "Pause" : "Play"} <span className="sr-only">video</span>
      </button>
    </div>
  );
};
