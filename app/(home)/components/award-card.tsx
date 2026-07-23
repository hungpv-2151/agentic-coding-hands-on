import Image from "next/image";
import Link from "next/link";
import { IconArrowUpRight } from "./icons";

export interface AwardCardData {
  /** Stable key, e.g. "top-talent". */
  id: string;
  title: string;
  description: string;
  /** Stylized award-name graphic (e.g. "award-name-top-talent.png"). */
  nameImageSrc: string;
  nameImageWidth: number;
  nameImageHeight: number;
  href: string;
}

/**
 * One award card (Figma component 214:1032 "mms_C2.x_*_Award" — instantiated
 * 6 times in mms_C2_Award list). The square thumbnail reuses a single shared
 * glow background (`award-bg.png`) across every card; only the overlaid
 * award-name graphic, title, and description differ per award.
 */
export function AwardCard({ title, description, nameImageSrc, nameImageWidth, nameImageHeight, href }: AwardCardData) {
  return (
    // mm:2167:9075 (component instance, repeated per award)
    <div className="flex w-full max-w-[336px] flex-col items-start gap-6">
      {/* mm:I2167:9075;214:1019 */}
      <div
        className="relative flex h-[336px] w-full items-center justify-center overflow-hidden rounded-3xl border-[0.955px] border-[#FFEA9E] mix-blend-screen"
        style={{ boxShadow: "0 4px 4px 0 rgba(0,0,0,0.25), 0 0 6px 0 #FAE287" }}
      >
        {/* mm:I2167:9075;214:1019;81:2442 */}
        <Image src="/home/award-bg.png" alt="" fill sizes="336px" className="object-cover" />
        {/* mm:I2167:9075;214:666;10:951 */}
        <Image
          src={nameImageSrc}
          alt={title}
          width={nameImageWidth}
          height={nameImageHeight}
          className="relative z-10 h-auto max-w-[221px]"
        />
      </div>

      <div className="flex w-full flex-col items-start gap-1">
        {/* mm:I2167:9075;214:1021 */}
        <h3 className="text-2xl leading-8 text-[#FFEA9E]">{title}</h3>
        {/* mm:I2167:9075;214:1022 */}
        <p className="line-clamp-2 text-base leading-6 tracking-[0.5px] text-white">{description}</p>
        {/* mm:I2167:9075;214:1023 */}
        <Link
          href={href}
          className="flex items-center gap-1 py-4 text-base font-medium leading-6 tracking-[0.15px] text-white transition-colors duration-200 hover:text-[#FFEA9E]"
        >
          Chi tiết
          <IconArrowUpRight width={24} height={24} />
        </Link>
      </div>
    </div>
  );
}
