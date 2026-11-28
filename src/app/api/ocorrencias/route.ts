import { falha, jsonCache } from "@/lib/http";
import { ocorrenciasGeosampa } from "@/lib/ocorrencias";

export async function GET() {
  try {
    return jsonCache(await ocorrenciasGeosampa(), 3600);
  } catch (erro) {
    return falha("Não foi possível obter as ocorrências do GeoSampa agora.", 502, erro);
  }
}
