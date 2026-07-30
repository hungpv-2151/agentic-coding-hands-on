import { montserrat } from "@/styles/fonts";
import { AwardCard } from "./award-card";
import type { AwardCard as AwardCardText, AwardCardData } from "@/types/awards";
import { getAwardNameImage } from "@/utils/award-name-images";

interface AwardsSectionProps {
  caption?: string;
  title?: string;
  /** "Chi tiết" / "Details" CTA on each card. */
  detail?: string;
  /** Locale-driven text (slug + title + description) for each award. */
  cards?: AwardCardText[];
}

const DEFAULT_CARDS: AwardCardText[] = [
  { slug: "top-talent", title: "Top Talent", description: "Vinh danh top cá nhân xuất sắc trên mọi phương diện" },
  { slug: "top-project", title: "Top Project", description: "Vinh danh dự án xuất sắc trên mọi phương diện, dự án có doanh thu nổi bật" },
  { slug: "top-project-leader", title: "Top Project Leader", description: "Vinh danh người quản lý truyền cảm hứng và dẫn dắt dự án bứt phá" },
  { slug: "best-manager", title: "Best Manager", description: "Vinh danh người quản lý có năng lực quản lý tốt, dẫn dắt đội nhóm" },
  { slug: "signature-2025-creator", title: "Signature 2025 - Creator", description: "Vinh danh cá nhân hoặc tập thể thể hiện tinh thần đặc trưng mà Sun* hướng tới" },
  { slug: "mvp", title: "MVP (Most Valuable Person)", description: "Vinh danh cá nhân xuất sắc nhất năm, gương mặt tiêu biểu của tập thể Sun*" },
];

/** Merge locale text with the fixed per-slug image metadata. */
function toCardData(card: AwardCardText): AwardCardData {
  const image = getAwardNameImage(card.slug);
  return {
    id: card.slug,
    title: card.title,
    description: card.description,
    nameImageSrc: image.src,
    nameImageWidth: image.width,
    nameImageHeight: image.height,
    href: `/awards#${card.slug}`,
  };
}

/**
 * "Hệ thống giải thưởng" section (Figma node 2167:9068): caption + title
 * header, followed by a responsive grid of 6 award cards (3 columns desktop,
 * 2 columns tablet/mobile per plan spec).
 */
export function AwardsSection({
  caption = "Sun* annual awards 2025",
  title = "Hệ thống giải thưởng",
  detail = "Chi tiết",
  cards = DEFAULT_CARDS,
}: AwardsSectionProps) {
  return (
    // mm:2167:9068
    <section className="mx-auto flex max-w-[1224px] flex-col gap-20 px-6 py-16 sm:px-10 lg:px-9">
      {/* mm:2167:9069 */}
      <div className={`${montserrat.className} flex flex-col gap-4`}>
        {/* mm:2167:9070 */}
        <p className="text-2xl leading-8 text-white">{caption}</p>
        {/* mm:2167:9071 */}
        <div className="h-px w-full bg-divider" />
        {/* mm:2167:9073 */}
        <h2 className="text-[57px] font-bold leading-[64px] tracking-[-0.25px] text-gold">{title}</h2>
      </div>

      {/* mm:5005:14974 */}
      <div className={`${montserrat.className} grid grid-cols-2 gap-x-8 gap-y-16 lg:grid-cols-3 lg:gap-x-20`}>
        {cards.map((card) => (
          <AwardCard key={card.slug} {...toCardData(card)} detail={detail} />
        ))}
      </div>
    </section>
  );
}
