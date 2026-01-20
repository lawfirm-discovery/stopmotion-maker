export type CreditPack = {
  id: string;
  credits: number;
  currency: "KRW";
  price: number; // KRW (원)
  title: string;
};

// TODO: 운영에서는 DB/관리자 화면으로 이동
export const CREDIT_PACKS: CreditPack[] = [
  { id: "c100", credits: 100, currency: "KRW", price: 9900, title: "100 credits" },
  { id: "c300", credits: 300, currency: "KRW", price: 24900, title: "300 credits" },
  { id: "c1000", credits: 1000, currency: "KRW", price: 69900, title: "1000 credits" },
];

export function getPack(packId: string) {
  const pack = CREDIT_PACKS.find((p) => p.id === packId);
  if (!pack) throw new Error("UNKNOWN_PACK");
  return pack;
}





