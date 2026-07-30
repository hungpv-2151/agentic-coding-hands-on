import Image from "next/image";
import Link from "next/link";
import { montserrat } from "@/styles/fonts";
import { IconArrowUpRight } from "@/components/icons";

interface KudosSectionProps {
  eyebrow?: string;
  title?: string;
  description?: string;
  ctaLabel?: string;
  href?: string;
}

const DEFAULT_DESCRIPTION = `ĐIỂM MỚI CỦA SAA 2025
Hoạt động ghi nhận và cảm ơn đồng nghiệp - lần đầu tiên được diễn ra dành cho tất cả Sunner. Hoạt động sẽ được triển khai vào tháng 11/2025, khuyến khích người Sun* chia sẻ những lời ghi nhận, cảm ơn đồng nghiệp trên hệ thống do BTC công bố. Đây sẽ là chất liệu để Hội đồng Heads tham khảo trong quá trình lựa chọn người đạt giải.`;

/**
 * "Sun* Kudos" promo block (Figma node 3390:10349): dark card with a diagonal
 * gold accent background, copy on the left, KUDOS wordmark on the right.
 *
 * Shared: the homepage (`app/(home)/page.tsx`) and the awards page
 * (`app/awards/page.tsx`, Figma node 335:12023) render the identical block, so
 * this lives in `components/` rather than under a single route's folder.
 */
export function KudosSection({
  eyebrow = "Phong trào ghi nhận ",
  title = "Sun* Kudos",
  description = DEFAULT_DESCRIPTION,
  ctaLabel = "Chi tiết",
  href = "/kudos",
}: KudosSectionProps) {
  return (
    <section className="mx-auto max-w-[1224px] px-6 py-10 sm:px-10 lg:px-9">
      {/* mm:3390:10349 / mm:I3390:10349;313:8416 */}
      <div className="relative flex w-full items-center overflow-hidden rounded-2xl bg-kudos-panel p-10 sm:p-16">
        <Image src="/assets/images/kudos-bg.png" alt="" fill sizes="1120px" className="object-cover" />

        {/* mm:I3390:10349;313:8419 */}
        <div className={`${montserrat.className} relative z-10 flex max-w-[457px] flex-col gap-8`}>
          <div className="flex flex-col gap-4">
            {/* mm:I3390:10349;313:8421 */}
            <p className="text-2xl leading-8 text-white">{eyebrow}</p>
            {/* mm:I3390:10349;313:8422 */}
            <h2 className="text-[57px] font-bold leading-[64px] tracking-[-0.25px] text-gold">{title}</h2>
            {/* mm:I3390:10349;313:8423 */}
            <p className="whitespace-pre-line text-justify text-base leading-6 tracking-[0.5px] text-white">
              {description}
            </p>
          </div>

          {/* mm:I3390:10349;313:8426 */}
          <Link
            href={href}
            className="flex w-fit items-center gap-2 rounded bg-gold px-4 py-4 text-base font-bold leading-6 tracking-[0.15px] text-ink transition-colors duration-200 hover:bg-white"
          >
            {ctaLabel}
            <IconArrowUpRight width={24} height={24} className="text-ink" />
          </Link>
        </div>

        {/* mm:I3390:10349;329:2948 */}
        <Image
          src="/assets/icons/kudos-logo.svg"
          alt="Sun* Kudos"
          width={364}
          height={74}
          className="relative z-10 ml-auto hidden h-auto w-[240px] lg:block lg:w-[364px]"
        />
      </div>
    </section>
  );
}
