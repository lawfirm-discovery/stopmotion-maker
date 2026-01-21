"use client";

import { BentoGrid, BentoCard } from "@/components/ui/bento-grid";
import { Film, Palette, Cpu, Globe, Zap, Printer } from "lucide-react";

const features = [
  {
    name: "스톱모션 시트",
    description:
      "연속적인 프레임 이미지를 AI가 자동 생성. 캐릭터와 배경을 일관되게 유지하며 부드러운 모션을 만듭니다.",
    icon: <Film className="w-full h-full p-2" />,
    className: "md:col-span-2",
  },
  {
    name: "색칠공부 도안",
    description:
      "아이들을 위한 깨끗한 라인아트 도안을 생성합니다. 색칠하기 좋은 굵은 외곽선과 단순한 형태로 출력됩니다.",
    icon: <Palette className="w-full h-full p-2" />,
    className: "md:col-span-1",
  },
  {
    name: "로컬 GPU 지원",
    description:
      "RTX6000 로컬 GPU 서버와 연동하여 빠른 이미지 생성이 가능합니다. Stable Diffusion과 Grok 모델을 지원합니다.",
    icon: <Cpu className="w-full h-full p-2" />,
    className: "md:col-span-1",
  },
  {
    name: "멀티 Provider",
    description:
      "OpenAI DALL-E, Stable Diffusion, Grok 등 다양한 AI 모델을 선택하여 사용할 수 있습니다.",
    icon: <Globe className="w-full h-full p-2" />,
    className: "md:col-span-1",
  },
  {
    name: "빠른 생성",
    description:
      "최적화된 이미지 생성 파이프라인으로 빠르게 결과물을 확인할 수 있습니다.",
    icon: <Zap className="w-full h-full p-2" />,
    className: "md:col-span-1",
  },
  {
    name: "PDF 출력",
    description:
      "생성된 이미지를 A4 사이즈 PDF로 즉시 다운로드. 프레임 번호와 프롬프트가 포함된 인쇄용 시트를 제공합니다.",
    icon: <Printer className="w-full h-full p-2" />,
    className: "md:col-span-3",
  },
];

export function FeaturesBento() {
  return (
    <section className="py-20 px-6">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">주요 기능</h2>
          <p className="text-zinc-600 dark:text-zinc-400 max-w-2xl mx-auto">
            AI 이미지 생성의 모든 것을 한 곳에서
          </p>
        </div>

        <BentoGrid className="lg:grid-cols-3">
          {features.map((feature) => (
            <BentoCard
              key={feature.name}
              name={feature.name}
              description={feature.description}
              icon={feature.icon}
              className={feature.className}
            />
          ))}
        </BentoGrid>
      </div>
    </section>
  );
}
