import { useVideoInView } from "@/hooks/useVideoInView";
import { Pause, Play } from "lucide-react";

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
  const Icon = playing ? Pause : Play;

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
      {/* Bigger than its icon, so that it is easy to tap. */}
      <button
        type="button"
        aria-label={playing ? "Pause video" : "Play video"}
        onClick={handleToggle}
        className="group absolute right-0 bottom-0 flex size-11 cursor-pointer items-center justify-center outline-none"
      >
        <span className="flex size-7 items-center justify-center rounded-full bg-black/50 text-white transition-colors group-hover:bg-black/75 group-focus-visible:ring-2 group-focus-visible:ring-blue-500">
          <Icon className="size-3.5 fill-current" />
        </span>
      </button>
    </div>
  );
};
