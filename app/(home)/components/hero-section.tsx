import Image from "next/image";
import Link from "next/link";
import { Montserrat } from "next/font/google";
import { IconArrowUpRight } from "./icons";
import { CountdownPlaceholder } from "./countdown-placeholder";

// Figma spec (node 2167:9030 "Bìa") uses Montserrat 700 throughout the hero.
const montserrat = Montserrat({ weight: "700", subsets: ["latin", "vietnamese"] });

interface EventInfo {
  dateLabel: string;
  date: string;
  locationLabel: string;
  location: string;
  livestreamNote: string;
}

interface HeroSectionProps {
  comingSoonLabel?: string;
  eventInfo?: EventInfo;
  /** Ticking countdown, wired by the orchestrator. Defaults to a static "20/20/20" placeholder. */
  countdownSlot?: React.ReactNode;
  aboutAwardsHref?: string;
  aboutKudosHref?: string;
}

const DEFAULT_EVENT_INFO: EventInfo = {
  dateLabel: "Thời gian: ",
  date: "26/12/2025",
  locationLabel: "Địa điểm:",
  location: "Âu Cơ Art Center",
  livestreamNote: "Tường thuật trực tiếp qua sóng Livestream",
};

/**
 * Homepage hero (Figma node 2167:9030 "Bìa" — header-facing portion only:
 * title art, coming-soon + countdown, event info and CTAs). Renders its own
 * full-bleed root artwork background, pulled up by the header's height
 * (`-top-20` on the bg layer, header is `h-20`) so it appears to run behind
 * the translucent header per design, while content stays in normal flow.
 */
export function HeroSection({
  comingSoonLabel = "Comming soon",
  eventInfo = DEFAULT_EVENT_INFO,
  countdownSlot,
  aboutAwardsHref = "/awards",
  aboutKudosHref = "/kudos",
}: HeroSectionProps) {
  return (
    // mm:2167:9030
    <section className={`${montserrat.className} relative`}>
      {/* mm:2167:9027 + mm:2167:9029 */}
      <div className="pointer-events-none absolute inset-x-0 -top-20 z-0 h-[1392px] overflow-hidden">
        <Image src="/home/hero-keyvisual-bg.png" alt="" fill priority sizes="100vw" className="object-cover" />
        <div
          className="absolute inset-0"
          style={{ background: "linear-gradient(12deg, #00101A 23.7%, rgba(0,18,29,0.46) 38.34%, rgba(0,19,32,0) 48.92%)" }}
        />
      </div>

      <div className="relative z-10 mx-auto flex max-w-[1224px] flex-col gap-10 px-6 py-24 sm:px-10 lg:px-9">
        {/* mm:2167:9032 */}
        <Image src="/home/root-further-logo.png" alt="Root Further" width={451} height={200} priority className="h-auto w-[280px] sm:w-[360px] lg:w-[451px]" />

        <div className="flex flex-col gap-4">
          {/* mm:2167:9036 */}
          <span className="text-2xl leading-8 text-white">{comingSoonLabel}</span>
          {/* mm:2167:9037 */}
          {countdownSlot ?? <CountdownPlaceholder />}
        </div>

        {/* mm:2167:9053 */}
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-x-15 gap-y-2">
            {/* mm:2167:9055 */}
            <p className="text-base font-bold leading-6 tracking-[0.15px] text-white">
              {eventInfo.dateLabel}
              <span className="text-2xl leading-8 tracking-normal text-[#FFEA9E]">{eventInfo.date}</span>
            </p>
            {/* mm:2167:9058 */}
            <p className="text-base font-bold leading-6 tracking-[0.15px] text-white">
              {eventInfo.locationLabel}{" "}
              <span className="text-2xl leading-8 tracking-normal text-[#FFEA9E]">{eventInfo.location}</span>
            </p>
          </div>
          {/* mm:2167:9061 */}
          <p className="text-base font-bold leading-6 tracking-[0.5px] text-white">{eventInfo.livestreamNote}</p>
        </div>

        {/* mm:2167:9062 */}
        <div className="flex flex-wrap items-center gap-6">
          {/* mm:2167:9063 */}
          <Link
            href={aboutAwardsHref}
            className="flex items-center gap-2 rounded-lg bg-[#FFEA9E] px-6 py-4 text-[22px] font-bold leading-7 text-[#00101A] transition-colors duration-200 hover:bg-white"
          >
            ABOUT AWARDS
            <IconArrowUpRight width={24} height={24} />
          </Link>
          {/* mm:2167:9064 */}
          <Link
            href={aboutKudosHref}
            className="flex items-center gap-2 rounded-lg border border-[#998C5F] bg-[rgba(255,234,158,0.10)] px-6 py-4 text-[22px] font-bold leading-7 text-white transition-colors duration-200 hover:bg-[rgba(255,234,158,0.20)]"
          >
            ABOUT KUDOS
            <IconArrowUpRight width={24} height={24} />
          </Link>
        </div>
      </div>
    </section>
  );
}
