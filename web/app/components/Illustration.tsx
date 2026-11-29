import { ART_ANIM, ArtName } from "../lib/illustrations";

export default function Illustration({ name, className = "" }: { name: ArtName; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img className={`illus ${className}`} src={`data:image/svg+xml;utf8,${encodeURIComponent(ART_ANIM[name])}`} alt="" aria-hidden="true" width={240} height={180} />;
}
