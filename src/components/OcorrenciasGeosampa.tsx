"use client";

import Link from "next/link";
import type { Fonte, ResumoOcorrencias, TipoOcorrencia } from "@/lib/types";
import { COR_OCORRENCIA, formatarData, ROTULO_OCORRENCIA } from "@/lib/formato";
import type { EstadoApi } from "@/lib/useApi";
import { Carregando, ErroBox, Frescor } from "./ui";

const TIPOS: TipoOcorrencia[] = ["alagamento", "inundacao", "deslizamento"];

function Numero({ valor, rotulo }: { valor: number; rotulo: string }) {
  return (
    <div className="rounded-lg border border-line bg-bg p-2 text-center">
      <p className="text-2xl font-semibold">{valor}</p>
      <p className="text-xs text-muted">{rotulo}</p>
    </div>
  );
}

export function OcorrenciasGeosampa({ estado }: { estado: EstadoApi<Fonte<ResumoOcorrencias>> }) {
  const { dados, erro, recarregar } = estado;
  if (!dados) {
    return erro ? (
      <ErroBox mensagem={erro} aoTentar={recarregar} />
    ) : (
      <Carregando texto="Carregando ocorrências do GeoSampa…" />
    );
  }

  const r = dados.data;
  return (
    <>
      <p className="mb-3 text-sm text-muted">
        Registros de ocorrências da Defesa Civil (alagamentos, inundações e deslizamentos) publicados no GeoSampa. Não
        são alertas em tempo real: a camada é atualizada uma vez por mês
        {r.ultimaCarga ? ` (última carga em ${formatarData(r.ultimaCarga)})` : ""}.{" "}
        <Link href="/metodologia#ocorrencias" className="text-accent underline">
          Saiba mais
        </Link>
      </p>

      <div className="grid grid-cols-3 gap-2">
        <Numero valor={r.ultimos7Dias} rotulo="nos últimos 7 dias" />
        <Numero valor={r.ultimos30Dias} rotulo="nos últimos 30 dias" />
        <Numero
          valor={r.total}
          rotulo={r.periodo ? `de ${formatarData(r.periodo.inicio)} a ${formatarData(r.periodo.fim)}` : "no total"}
        />
      </div>

      <ul className="mt-3 flex flex-wrap gap-2 text-sm">
        {TIPOS.map((t) => (
          <li key={t} className="flex items-center gap-1.5 rounded-full border border-line px-2.5 py-0.5">
            <span aria-hidden className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: COR_OCORRENCIA[t] }} />
            {ROTULO_OCORRENCIA[t]}: <strong>{r.porTipo[t]}</strong>
          </li>
        ))}
      </ul>

      <h3 className="mt-4 text-sm font-semibold">Registros mais recentes</h3>
      {r.recentes.length === 0 ? (
        <p className="mt-1 text-sm text-muted">Nenhum registro com data informada.</p>
      ) : (
        <ul className="mt-2 flex flex-col gap-1.5">
          {r.recentes.map((o) => (
            <li
              key={o.id}
              className="flex flex-wrap items-baseline gap-x-2 rounded-lg border border-line bg-bg px-3 py-2 text-sm"
              style={{ borderLeft: `6px solid ${COR_OCORRENCIA[o.tipo]}` }}
            >
              <span className="font-medium">{ROTULO_OCORRENCIA[o.tipo]}</span>
              <span className="text-muted">{o.subprefeitura}</span>
              <time className="ml-auto text-xs text-muted" dateTime={o.data}>
                {formatarData(o.data)}
              </time>
            </li>
          ))}
        </ul>
      )}

      <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        <Link href="/mapa?camadas=ocorrencias" className="text-accent underline">
          Ver no mapa →
        </Link>
        <Link href="/historico" className="text-accent underline">
          Histórico por subprefeitura e mês →
        </Link>
      </p>
      <div className="mt-3">
        <Frescor fonte="GeoSampa (ocorrências da Defesa Civil)" atualizadoEm={dados.atualizadoEm} desatualizado={dados.desatualizado} />
      </div>
    </>
  );
}
