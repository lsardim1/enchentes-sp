import type { Metadata } from "next";
import { MapaCarregador } from "@/components/MapaCarregador";

export const metadata: Metadata = { title: "Mapa — Enchentes SP" };

export default async function PaginaMapa({
  searchParams,
}: {
  searchParams: Promise<{ [chave: string]: string | string[] | undefined }>;
}) {
  const { camadas } = await searchParams;
  return <MapaCarregador ocorrencias={[camadas].flat().includes("ocorrencias")} />;
}
