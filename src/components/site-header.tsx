import { Brand } from "./brand";
import { SiteMenu } from "./site-menu";

export function SiteHeader({ canSwitch = false }: { canSwitch?: boolean }) {
  return (
    <header className="top">
      <Brand />
      <SiteMenu canSwitch={canSwitch} />
    </header>
  );
}
