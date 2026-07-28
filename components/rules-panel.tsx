"use client";

import { montserrat } from "@/styles/fonts";
import { useModalDialog } from "@/utils/use-modal-dialog";
import type { RulesPanelContent } from "@/types/rules";
import { RulesHeroTierList } from "@/components/rules-hero-tier-list";
import { RulesBadgeGrid } from "@/components/rules-badge-grid";
import { RulesPanelFooter } from "@/components/rules-panel-footer";

interface RulesPanelProps {
  /** Panel copy. Defaults to the Figma copy so the component previews standalone. */
  content?: RulesPanelContent;
  onClose: () => void;
  onWriteKudos: () => void;
  /** Dims "Viết KUDOS" and blocks clicks — gating logic lives with the caller. */
  writeKudosDisabled?: boolean;
}

const DEFAULT_CONTENT: RulesPanelContent = {
  title: "Thể lệ",
  receiver: {
    heading: "NGƯỜI NHẬN KUDOS: HUY HIỆU HERO CHO NHỮNG ẢNH HƯỞNG TÍCH CỰC",
    description:
      "Dựa trên số lượng đồng đội gửi trao Kudos, bạn sẽ sở hữu Huy hiệu Hero tương ứng, được hiển thị trực tiếp cạnh tên profile",
    tiers: [
      {
        slug: "new-hero",
        name: "New Hero",
        condition: "Có 1-4 người gửi Kudos cho bạn",
        description: "Hành trình lan tỏa điều tốt đẹp bắt đầu – những lời cảm ơn và ghi nhận đầu tiên đã tìm đến bạn.",
      },
      {
        slug: "rising-hero",
        name: "Rising Hero",
        condition: "Có 5-9 người gửi Kudos cho bạn",
        description: "Hình ảnh bạn đang lớn dần trong trái tim đồng đội bằng sự tử tế và cống hiến của mình.",
      },
      {
        slug: "super-hero",
        name: "Super Hero",
        condition: "Có 10–20 người gửi Kudos cho bạn",
        description:
          "Bạn đã trở thành biểu tượng được tin tưởng và yêu quý, người luôn sẵn sàng hỗ trợ và được nhiều đồng đội nhớ đến.",
      },
      {
        slug: "legend-hero",
        name: "Legend Hero",
        condition: "Có hơn 20 người gửi Kudos cho bạn",
        description:
          "Bạn đã trở thành huyền thoại – người để lại dấu ấn khó quên trong tập thể bằng trái tim và hành động của mình.",
      },
    ],
  },
  sender: {
    heading: "NGƯỜI GỬI KUDOS: SƯU TẬP TRỌN BỘ 6 ICON, NHẬN NGAY PHẦN QUÀ BÍ ẨN",
    description:
      "Mỗi lời Kudos bạn gửi sẽ được đăng tải trên hệ thống và nhận về những lượt ❤️ từ cộng đồng Sunner. Cứ mỗi 5 lượt ❤️, bạn sẽ được mở 1 Secret Box, với cơ hội nhận về một trong 6 icon độc quyền của SAA.",
    badges: [
      { slug: "revival", name: "REVIVAL" },
      { slug: "touch-of-light", name: "TOUCH OF LIGHT" },
      { slug: "stay-gold", name: "STAY GOLD" },
      { slug: "flow-to-horizon", name: "FLOW TO HORIZON" },
      { slug: "beyond-the-boundary", name: "BEYOND THE BOUNDARY" },
      { slug: "root-further", name: "ROOT FURTHER" },
    ],
    note: "Những Sunner thu thập trọn bộ 6 icon sẽ nhận về một phần quà bí ẩn từ SAA 2025.",
  },
  national: {
    heading: "KUDOS QUỐC DÂN",
    description:
      "5 Kudos nhận về nhiều ❤️ nhất toàn Sun* sẽ chính thức trở thành Kudos Quốc Dân và được trao phần quà đặc biệt từ SAA 2025: Root Further.",
  },
  close: "Đóng",
  writeKudos: "Viết KUDOS",
};

/**
 * "Thể lệ" (rules) drawer — Figma node 3204:6051, MoMorph screen b1Filzi9i6.
 * Fully controlled/presentational: no internal open/close state and no
 * portal-mounting logic. The caller (homepage floating action button) owns
 * visibility — render this only while the panel should be open.
 *
 * `useModalDialog` supplies the behaviour `aria-modal` implies: Escape closes,
 * the page behind stops scrolling, and focus is moved in and trapped until the
 * drawer unmounts.
 */
export function RulesPanel({
  content = DEFAULT_CONTENT,
  onClose,
  onWriteKudos,
  writeKudosDisabled = false,
}: RulesPanelProps) {
  const dialogRef = useModalDialog<HTMLDivElement>(onClose);

  return (
    // mm:3204:6051 (backdrop, dimmed page behind the drawer). Closing on a
    // backdrop click is a modal convention, not a MoMorph spec requirement;
    // "Đóng" and Escape remain the specified ways out.
    <div className="fixed inset-0 z-[110] flex justify-end bg-ink/70" onClick={onClose}>
      {/* mm:3204:6052 */}
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="rules-panel-title"
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
        className={`${montserrat.className} flex h-full w-full flex-col justify-between gap-10 overflow-hidden bg-surface-dropdown px-6 py-6 outline-none sm:max-w-[553px] sm:px-10 sm:pb-10`}
      >
        <div className="flex flex-1 flex-col gap-6 overflow-y-auto">
          {/* mm:3204:6054 / mm:3204:6055 */}
          <h2
            id="rules-panel-title"
            className="text-[32px] leading-[40px] font-bold text-gold sm:text-[45px] sm:leading-[52px]"
          >
            {content.title}
          </h2>

          <div className="flex flex-col gap-4">
            <RulesHeroTierList
              heading={content.receiver.heading}
              description={content.receiver.description}
              tiers={content.receiver.tiers}
            />

            <RulesBadgeGrid
              heading={content.sender.heading}
              description={content.sender.description}
              badges={content.sender.badges}
              note={content.sender.note}
            />

            {/* mm:3204:6090 / mm:3204:6091 */}
            <div className="flex flex-col gap-4">
              <h3 className="text-2xl leading-8 font-bold text-gold">{content.national.heading}</h3>
              <p className="text-justify text-base leading-6 tracking-[0.5px] text-white">
                {content.national.description}
              </p>
            </div>
          </div>
        </div>

        <RulesPanelFooter
          closeLabel={content.close}
          writeKudosLabel={content.writeKudos}
          onClose={onClose}
          onWriteKudos={onWriteKudos}
          writeKudosDisabled={writeKudosDisabled}
        />
      </div>
    </div>
  );
}
