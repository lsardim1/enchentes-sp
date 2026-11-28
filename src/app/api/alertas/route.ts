import { falha, jsonCache } from "@/lib/http";
import { alertasComCache } from "@/lib/inmet";

export async function GET() {
  try {
    const fonte = await alertasComCache(5 * 60_000);
    return jsonCache(fonte, 60);
  } catch (erro) {
    return falha("Não foi possível obter os avisos do INMET agora.", 502, erro);
  }
}
