import type { ImgHTMLAttributes } from "react";

/** A plain <img>, so tests can read `src` and fire `load`. The optimizer itself is covered by the E2E specs. */
export default function Image({ src, alt, className, style, onLoad }: ImgHTMLAttributes<HTMLImageElement>) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} className={className} style={style} onLoad={onLoad} />;
}
