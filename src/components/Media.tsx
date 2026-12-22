export function Media({ url, small }: { url: string | null; small?: boolean }) {
  if (!url) return <div className="thumb ph" />;
  if (/\.(mp4|mov|webm)$/i.test(url)) {
    return <video className="thumb" src={url} poster={url.replace(/\.\w+$/, ".jpg")} muted loop playsInline autoPlay={!small} preload="none" />;
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="thumb" src={url} alt="" loading="lazy" />;
}
