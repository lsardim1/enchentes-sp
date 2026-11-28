import type { FeatureCollection, Geometry } from "geojson";
import { agoraSaoPaulo, normalizarSubprefeitura } from "./formato";
import { camadaComCache, type Camada } from "./geosampa";
import type { Fonte, Ocorrencia, ResumoOcorrencias, TipoOcorrencia } from "./types";

type Propriedades = {
  cd_identificador?: string | number | null;
  dt_ocorrencia?: string | null;
  dt_carga?: string | null;
  nm_subprefeitura?: string | null;
};
export type ColecaoOcorrencias = FeatureCollection<Geometry, Propriedades>;

const CAMADA_DO_TIPO: Record<TipoOcorrencia, Camada> = {
  alagamento: "risco_ocorrencia_alagamento",
  inundacao: "risco_ocorrencia_inundacao",
  deslizamento: "risco_ocorrencia_deslizamento",
};
const TIPOS = Object.keys(CAMADA_DO_TIPO) as TipoOcorrencia[];

const MS_POR_DIA = 86_400_000;

// O GeoSampa publica datas como "2026-04-01Z": só o dia é informado.
function dia(valor: string | null | undefined) {
  return /^\d{4}-\d{2}-\d{2}/.exec(valor ?? "")?.[0] ?? null;
}

export function resumirOcorrencias(
  colecoes: Record<TipoOcorrencia, ColecaoOcorrencias>,
  hoje = agoraSaoPaulo().slice(0, 10),
  limite = 10,
): ResumoOcorrencias {
  const porTipo: Record<TipoOcorrencia, number> = { alagamento: 0, inundacao: 0, deslizamento: 0 };
  const datadas: Ocorrencia[] = [];
  let ultimaCarga: string | null = null;

  for (const tipo of TIPOS) {
    for (const f of colecoes[tipo].features) {
      porTipo[tipo]++;
      const carga = dia(f.properties?.dt_carga);
      if (carga && (!ultimaCarga || carga > ultimaCarga)) ultimaCarga = carga;
      const data = dia(f.properties?.dt_ocorrencia);
      if (!data) continue;
      datadas.push({
        id: `${tipo}-${f.properties?.cd_identificador ?? f.id}`,
        tipo,
        data,
        subprefeitura: normalizarSubprefeitura(f.properties?.nm_subprefeitura ?? null).rotulo,
      });
    }
  }

  datadas.sort((a, b) => (a.data === b.data ? b.id.localeCompare(a.id) : b.data.localeCompare(a.data)));

  const dentroDe = (o: Ocorrencia, dias: number) => {
    const idade = (Date.parse(hoje) - Date.parse(o.data)) / MS_POR_DIA;
    return idade >= 0 && idade <= dias;
  };

  return {
    total: porTipo.alagamento + porTipo.inundacao + porTipo.deslizamento,
    porTipo,
    ultimos7Dias: datadas.filter((o) => dentroDe(o, 7)).length,
    ultimos30Dias: datadas.filter((o) => dentroDe(o, 30)).length,
    periodo: datadas.length ? { inicio: datadas[datadas.length - 1].data, fim: datadas[0].data } : null,
    ultimaCarga,
    recentes: datadas.slice(0, limite),
  };
}

export async function ocorrenciasGeosampa(): Promise<Fonte<ResumoOcorrencias>> {
  // Sem uma das camadas o resumo ficaria incompleto (e pareceria "zero"), então a falha de qualquer uma propaga.
  const fontes = await Promise.all(TIPOS.map((tipo) => camadaComCache(CAMADA_DO_TIPO[tipo])));
  const colecoes = Object.fromEntries(TIPOS.map((tipo, i) => [tipo, fontes[i].data])) as Record<
    TipoOcorrencia,
    ColecaoOcorrencias
  >;
  return {
    data: resumirOcorrencias(colecoes),
    atualizadoEm: fontes.map((f) => f.atualizadoEm).sort()[0],
    desatualizado: fontes.some((f) => f.desatualizado),
  };
}
