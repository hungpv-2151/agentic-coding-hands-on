import { Montserrat } from "next/font/google";
import { AwardCard, type AwardCardData } from "./award-card";

// Figma spec (node 2167:9068 "Hệ thống giải thưởng") uses Montserrat for both
// the section header and every card.
const montserrat = Montserrat({ weight: ["400", "700"], subsets: ["latin", "vietnamese"] });

interface AwardsSectionProps {
  caption?: string;
  title?: string;
  awards?: AwardCardData[];
}

const DEFAULT_AWARDS: AwardCardData[] = [
  {
    id: "top-talent",
    title: "Top Talent",
    description: "Vinh danh top cá nhân xuất sắc trên mọi phương diện",
    nameImageSrc: "/home/award-name-top-talent.png",
    nameImageWidth: 221,
    nameImageHeight: 35,
    href: "/awards#top-talent",
  },
  {
    id: "top-project",
    title: "Top Project",
    description: "Vinh danh dự án xuất sắc trên mọi phương diện, dự án có doanh thu nổi bật",
    nameImageSrc: "/home/award-name-top-project.png",
    nameImageWidth: 232,
    nameImageHeight: 35,
    href: "/awards#top-project",
  },
  {
    id: "top-project-leader",
    title: "Top Project Leader",
    description: "Vinh danh người quản lý truyền cảm hứng và dẫn dắt dự án bứt phá",
    nameImageSrc: "/home/award-name-top-project-leader.png",
    nameImageWidth: 232,
    nameImageHeight: 64,
    href: "/awards#top-project-leader",
  },
  {
    id: "best-manager",
    title: "Best Manager",
    description: "Vinh danh người quản lý có năng lực quản lý tốt, dẫn dắt đội nhóm",
    nameImageSrc: "/home/award-name-best-manager.png",
    nameImageWidth: 232,
    nameImageHeight: 30,
    href: "/awards#best-manager",
  },
  {
    id: "signature-2025-creator",
    title: "Signature 2025 - Creator",
    description: "Vinh danh người quản lý có năng lực quản lý tốt, dẫn dắt đội nhóm",
    nameImageSrc: "/home/award-name-signature-2025-creator.png",
    nameImageWidth: 232,
    nameImageHeight: 54,
    href: "/awards#signature-2025-creator",
  },
  {
    id: "mvp",
    title: "MVP (Most Valuable Person)",
    description: "Vinh danh người quản lý có năng lực quản lý tốt, dẫn dắt đội nhóm",
    nameImageSrc: "/home/award-name-mvp.png",
    nameImageWidth: 116,
    nameImageHeight: 52,
    href: "/awards#mvp",
  },
];

/**
 * "Hệ thống giải thưởng" section (Figma node 2167:9068): caption + title
 * header, followed by a responsive grid of 6 award cards (3 columns desktop,
 * 2 columns tablet/mobile per plan spec).
 */
export function AwardsSection({
  caption = "Sun* annual awards 2025",
  title = "Hệ thống giải thưởng",
  awards = DEFAULT_AWARDS,
}: AwardsSectionProps) {
  return (
    // mm:2167:9068
    <section className="mx-auto flex max-w-[1224px] flex-col gap-20 px-6 py-16 sm:px-10 lg:px-9">
      {/* mm:2167:9069 */}
      <div className={`${montserrat.className} flex flex-col gap-4`}>
        {/* mm:2167:9070 */}
        <p className="text-2xl leading-8 text-white">{caption}</p>
        {/* mm:2167:9071 */}
        <div className="h-px w-full bg-[#2E3940]" />
        {/* mm:2167:9073 */}
        <h2 className="text-[57px] font-bold leading-[64px] tracking-[-0.25px] text-[#FFEA9E]">{title}</h2>
      </div>

      {/* mm:5005:14974 */}
      <div className={`${montserrat.className} grid grid-cols-2 gap-x-8 gap-y-16 lg:grid-cols-3 lg:gap-x-20`}>
        {awards.map((award) => (
          <AwardCard key={award.id} {...award} />
        ))}
      </div>
    </section>
  );
}
