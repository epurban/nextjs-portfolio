import { useEffect, useRef, useState } from "react";

const play = (video: HTMLVideoElement) => {
  // React leaves `muted` out of the server's HTML, and browsers only autoplay muted videos.
  video.muted = true;
  // Refused in Low Power Mode, for example. The button still works.
  video.play().catch(() => {});
};

interface Options {
  rootMargin?: string;
  threshold?: number;
  /** Keeps it paused, wherever it is. */
  held?: boolean;
}

/** Plays a video while it is in view, unless the visitor paused it or prefers reduced motion. */
export const useVideoInView = ({ rootMargin, threshold, held = false }: Options) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const pausedByVisitorRef = useRef(false);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (held) return video.pause();
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.at(-1)?.isIntersecting) video.pause();
        else if (!pausedByVisitorRef.current && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) play(video);
      },
      { rootMargin, threshold },
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, [rootMargin, threshold, held]);

  const handleToggle = () => {
    const video = videoRef.current;
    if (!video) return;
    pausedByVisitorRef.current = !video.paused;
    if (video.paused) play(video);
    else video.pause();
  };

  return { videoRef, playing, setPlaying, handleToggle };
};
