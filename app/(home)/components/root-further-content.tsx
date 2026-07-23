import Image from "next/image";
import { Montserrat } from "next/font/google";

// Figma spec (node 3204:10152 "Frame 486") uses Montserrat 700 for both the
// body paragraphs and the English quote.
const montserrat = Montserrat({ weight: "700", subsets: ["latin", "vietnamese"] });

interface RootFurtherContentProps {
  paragraphOne?: string;
  quote?: string;
  paragraphTwo?: string;
}

const DEFAULT_PARAGRAPH_ONE = `Đứng trước bối cảnh thay đổi như vũ bão của thời đại AI và yêu cầu ngày càng cao từ khách hàng, Sun* lựa chọn chiến lược đa dạng hóa năng lực để không chỉ nỗ lực trở thành tinh anh trong lĩnh vực của mình, mà còn hướng đến một cái đích cao hơn, nơi mọi Sunner đều là “problem-solver” - chuyên gia trong việc giải quyết mọi vấn đề, tìm lời giải cho mọi bài toán của dự án, khách hàng và xã hội.
Lấy cảm hứng từ sự đa dạng năng lực, khả năng phát triển linh hoạt cùng tinh thần đào sâu để bứt phá trong kỷ nguyên AI, “Root Further” đã được chọn để trở thành chủ đề chính thức của Lễ trao giải Sun* Annual Awards 2025.
Vượt ra khỏi nét nghĩa bề mặt, “Root Further” chính là hành trình chúng ta không ngừng vươn xa hơn, cắm rễ mạnh hơn, chạm đến những tầng “địa chất” ẩn sâu để tiếp tục tồn tại, vươn lên và nuôi dưỡng đam mê kiến tạo giá trị luôn cháy bỏng của người Sun*. Mượn hình ảnh bộ rễ liên tục đâm sâu vào lòng đất, mạnh mẽ len lỏi qua từng lớp “trầm tích” để thẩm thấu những gì tinh tuý nhất, người Sun* cũng đang “hấp thụ” dưỡng chất từ thời đại và những thử thách của thị trường để làm mới mình mỗi ngày, mở rộng năng lực và mạnh mẽ “bén rễ” vào kỷ nguyên AI - một tầng “địa chất” hoàn toàn mới, phức tạp và khó đoán, nhưng cũng hội tụ vô vàn tiềm năng cùng cơ hội.`;

const DEFAULT_QUOTE = ` “A tree with deep roots fears no storm”
 (Cây sâu bén rễ, bão giông chẳng nề - Ngạn ngữ Anh)`;

const DEFAULT_PARAGRAPH_TWO = `Trước giông bão, chỉ những tán cây có bộ rễ đủ mạnh mới có thể trụ vững. Một tổ chức với những cá nhân tự tin vào năng lực đa dạng, sẵn sàng kiến tạo và đón nhận thử thách, làm chủ sự thay đổi là tổ chức không chỉ vững vàng trước biến động, mà còn khai thác được mọi lợi thế, chinh phục các thách thức của thời cuộc. Không đơn thuần là tên gọi của chương mới trên hành trình phát triển tổ chức, “Root Further” còn như một lời cổ vũ, động viên mỗi chúng ta hãy dám tin vào bản thân, dám đào sâu, khai mở mọi tiềm năng, dám phá bỏ giới hạn, dám trở thành phiên bản đa nhiệm và xuất sắc nhất của mình. Bởi trong thời đại AI, đa dạng năng lực và tận dụng sức mạnh thời cuộc chính là điều kiện tiên quyết để trường tồn.
Không ai biết trước ẩn sâu trong “lòng đất” của ngành công nghệ và thị trường hiện đại còn biết bao tầng “địa chất” bí ẩn. Chỉ biết rằng khi “Root Further” đã trở thành tinh thần cội rễ, chúng ta sẽ không sợ hãi, mà càng thấy háo hức trước bất cứ vùng vô định nào trên hành trình tiến về phía trước. Vì ta luôn tin rằng, trong chính những miền vô tận đó, là bao điều kỳ diệu và cơ hội vươn mình đang chờ ta.`;

/**
 * "ROOT / FURTHER" watermark wordmark + the long-form Vietnamese story copy
 * (Figma node 3204:10152). The wordmark is two separately-exported raster
 * images stacked with an intentional horizontal offset (see assets.md).
 */
export function RootFurtherContent({
  paragraphOne = DEFAULT_PARAGRAPH_ONE,
  quote = DEFAULT_QUOTE,
  paragraphTwo = DEFAULT_PARAGRAPH_TWO,
}: RootFurtherContentProps) {
  return (
    // mm:3204:10152
    <section className={`${montserrat.className} mx-auto flex max-w-[1152px] flex-col items-center gap-8 px-6 py-16 sm:px-10 lg:px-26`}>
      {/* mm:3204:10153 */}
      <div className="relative h-[134px] w-[290px]">
        {/* mm:3204:10155 */}
        <Image src="/home/root-text.png" alt="Root" width={189} height={67} className="absolute left-[51px] top-0" />
        {/* mm:3204:10154 */}
        <Image src="/home/further-text.png" alt="Further" width={290} height={67} className="absolute left-0 top-[67px]" />
      </div>

      {/* mm:5001:14827 */}
      <div className="flex w-full flex-col gap-8 text-justify text-2xl leading-8 text-white">
        {/* mm:3204:10156 */}
        {paragraphOne.split("\n").map((line, index) => (
          <p key={index}>{line}</p>
        ))}

        {/* mm:3204:10161 */}
        <p className="whitespace-pre-line text-center text-xl leading-8 text-white">{quote}</p>

        {/* mm:3204:10162 */}
        <div>
          {paragraphTwo.split("\n").map((line, index) => (
            <p key={index}>{line}</p>
          ))}
        </div>
      </div>
    </section>
  );
}
