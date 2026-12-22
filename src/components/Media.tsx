// Videos come with a still image of the same name
export const isVideo = (url: string) => /\.(mp4|mov|webm)$/i.test(url);
export const still = (url: string) => url.replace(/\.(mp4|mov|webm)$/i, ".jpg");

export function Media({ url, small, controls }: { url: string | null; small?: boolean; controls?: boolean }) {
  if (!url) return <div className="thumb ph" />;
  if (isVideo(url)) {
    return <video className="thumb" src={url} poster={still(url)} muted loop playsInline autoPlay={!small} controls={controls} preload="none" />;
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="thumb" src={url} alt="" loading="lazy" />;
}
