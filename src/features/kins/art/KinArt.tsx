import { memo } from "react";
import { Askal, Bigbrew, Butiki, Maya } from "./species-a";
import { Butanding, Pawikan, Pilandok, Sarimanok } from "./species-b";
import { Simoy } from "./simoy";

/**
 * Renders original LIBO Kin artwork by `artworkKey` ("<art>-<stage>", e.g. "bigbrew-2").
 * INTEGRATION POINT: when final illustrated assets exist, map keys to image URLs here.
 */
const REGISTRY: Record<string, (stage: number) => React.ReactNode> = {
  bigbrew: (s) => <Bigbrew stage={s} />,
  askal: (s) => <Askal stage={s} />,
  maya: (s) => <Maya stage={s} />,
  parol: (s) => <Maya stage={s} parol />,
  butiki: (s) => <Butiki stage={s} />,
  pawikan: (s) => <Pawikan stage={s} />,
  butanding: (s) => <Butanding stage={s} />,
  sarimanok: (s) => <Sarimanok stage={s} />,
  pilandok: (s) => <Pilandok stage={s} />,
  simoy: (s) => <Simoy stage={s} />,
};

export function parseArtworkKey(key: string) {
  const i = key.lastIndexOf("-");
  const art = i > 0 ? key.slice(0, i) : key;
  const stage = i > 0 ? Number(key.slice(i + 1)) || 1 : 1;
  return { art, stage };
}

export interface KinArtProps {
  artworkKey: string;
  size?: number;
  /** Locked Kins render as a silhouette. */
  silhouette?: boolean;
  /** Accessible name; omit for decorative use. */
  title?: string;
  className?: string;
  float?: boolean;
}

export const KinArt = memo(function KinArt({ artworkKey, size = 120, silhouette = false, title, className, float = false }: KinArtProps) {
  const { art, stage } = parseArtworkKey(artworkKey);
  const draw = REGISTRY[art];
  return (
    <svg
      viewBox="0 0 200 200"
      width={size}
      height={size}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      className={[className, float ? "animate-float" : ""].filter(Boolean).join(" ")}
      style={silhouette ? { filter: "brightness(0)", opacity: 0.16 } : undefined}
    >
      {draw ? draw(stage) : <circle cx="100" cy="110" r="60" fill="#FFC857" />}
    </svg>
  );
});
