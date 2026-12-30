import type { ApplianceIcon as ApplianceIconName } from "@/domain/types";
import {
  AirVent,
  Fan,
  Gamepad2,
  Laptop,
  Lightbulb,
  Microwave,
  Monitor,
  Plug,
  Refrigerator,
  Router,
  ShowerHead,
  Tv,
  WashingMachine,
} from "lucide-react";
import type { ComponentType, ReactNode, SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

/** Same canvas and stroke as Lucide, for the appliances Lucide does not draw. */
function strokeIcon(paths: ReactNode): ComponentType<IconProps> {
  function StrokeIcon(props: IconProps) {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        focusable="false"
        {...props}
      >
        {paths}
      </svg>
    );
  }
  return StrokeIcon;
}

const AirFryer = strokeIcon(
  <>
    <path d="M8 3h8a4 4 0 0 1 4 4v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a4 4 0 0 1 4-4Z" />
    <path d="M4 12h16" />
    <path d="M10 16h4" />
    <circle cx="12" cy="7.5" r="1.5" />
  </>,
);

const Dryer = strokeIcon(
  <>
    <rect x="3" y="2" width="18" height="20" rx="2" />
    <path d="M7 6h.01" />
    <path d="M11 6h.01" />
    <circle cx="12" cy="14" r="5" />
    <path d="M9.5 13.5h3.5a1.5 1.5 0 1 0-1.5-1.5" />
    <path d="M10 16h3" />
  </>,
);

const Stove = strokeIcon(
  <>
    <rect x="3" y="3" width="18" height="18" rx="2" />
    <circle cx="8.5" cy="8.5" r="2" />
    <circle cx="15.5" cy="8.5" r="2" />
    <circle cx="8.5" cy="15.5" r="2" />
    <circle cx="15.5" cy="15.5" r="2" />
  </>,
);

const Oven = strokeIcon(
  <>
    <rect x="3" y="3" width="18" height="18" rx="2" />
    <path d="M3 8h18" />
    <path d="M7 5.5h.01" />
    <path d="M10 5.5h.01" />
    <path d="M14 5.5h3" />
    <rect x="7" y="11" width="10" height="6" rx="1" />
  </>,
);

const CoffeeMaker = strokeIcon(
  <>
    <path d="M6 3h12v5H6z" />
    <path d="M12 8v2" />
    <path d="M8 12h8l-.8 6.4A2 2 0 0 1 13.2 20h-2.4a2 2 0 0 1-2-1.6Z" />
    <path d="M4 21h16" />
  </>,
);

const Iron = strokeIcon(
  <>
    <path d="M2 18c0-5 3-9 7-9h7a6 6 0 0 1 6 6v3Z" />
    <path d="M10 9V6a1 1 0 0 1 1-1h7a1 1 0 0 1 1 1v4" />
    <path d="M6 14h.01" />
  </>,
);

const ICONS: Record<ApplianceIconName, ComponentType<IconProps>> = {
  "air-conditioner": AirVent,
  refrigerator: Refrigerator,
  shower: ShowerHead,
  "air-fryer": AirFryer,
  fan: Fan,
  tv: Tv,
  desktop: Monitor,
  laptop: Laptop,
  "washing-machine": WashingMachine,
  dryer: Dryer,
  microwave: Microwave,
  stove: Stove,
  oven: Oven,
  "coffee-maker": CoffeeMaker,
  iron: Iron,
  "light-bulb": Lightbulb,
  router: Router,
  "game-console": Gamepad2,
  plug: Plug,
};

/** Decorative appliance glyph; the name next to it carries the meaning. */
export function ApplianceIcon({
  name,
  className,
}: {
  name: ApplianceIconName;
  className?: string;
}) {
  const Icon = ICONS[name];
  return <Icon aria-hidden className={className} />;
}
