import type { CSSProperties } from "react";
import { coloursOf, type Light as Place } from "@/lib/aura";

export const BLUE = { ring: "96 120 255", core: "120 225 230" };
export const CORAL = coloursOf();

/** One soft light. Where two of them cross, their colours multiply. */
export function Light({ ring, core, className = "" }: { ring: string; core: string; className?: string }) {
  return <i aria-hidden="true" className={`light ${className}`} style={{ "--ring": ring, "--core": core } as CSSProperties} />;
}

/** The lights behind a whole screen, in someone's own colour. */
export function Backlight({ light, tints = false }: { light?: Place; tints?: boolean }) {
  const { ring, core, shade, tints: extra } = coloursOf(light);
  return (
    <div className="backlight" aria-hidden="true">
      <Light ring={ring} core={core} />
      {tints ? extra.map((tint, index) => <i key={index} className="wash" style={{ "--ring": tint } as CSSProperties} />) : <i className="wash" style={{ "--ring": shade } as CSSProperties} />}
    </div>
  );
}

/** Two lights that move closer as the score goes up: the job in blue and the person in their own colour. */
export function Overlap({ score, light }: { score: number; light?: Place }) {
  const { ring, core } = coloursOf(light);
  return (
    <span className="overlap" aria-hidden="true" style={{ "--apart": 1 - score / 100 } as CSSProperties}>
      <Light {...BLUE} />
      <Light ring={ring} core={core} />
    </span>
  );
}
