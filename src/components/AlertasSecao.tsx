"use client";

import { useState } from "react";
import type { Alerta, Fonte, ResumoOcorrencias } from "@/lib/types";
import { formatarDataHora, situacaoAlerta } from "@/lib/formato";
import { useApi } from "@/lib/useApi";
import { OcorrenciasGeosampa } from "./OcorrenciasGeosampa";
import { Carregando, Cartao, ErroBox, Frescor } from "./ui";

export function AlertaCard({ alerta }: { alerta: Alerta }) {
  const situacao = situacaoAlerta(alerta);
  return (
    <article className="rounded-lg border border-line bg-bg p-3" style={{ borderLeft: `6px solid ${alerta.cor}` }}>
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-semibold">
          {alerta.titulo} <span className="font-normal text-muted">— {alerta.severidade}</span>
          <span
            className={`ml-2 rounded px-1.5 py-0.5 text-xs font-medium ${
              situacao === "vigente" ? "bg-red-500/15 text-red-600 dark:text-red-400" : "bg-sky-500/15 text-sky-700 dark:text-sky-300"
            }`}
          >
            {situacao === "vigente" ? "Em vigor" : "Previsto"}
          </span>
        </h3>
        <p className="text-xs text-muted">
          {formatarDataHora(alerta.inicio)} até {formatarDataHora(alerta.fim)}
        </p>
      </header>
      {alerta.riscos.map((r) => (
        <p key={r} className="mt-2 text-sm">
          {r}
        </p>
      ))}
      {alerta.instrucoes.length > 0 && (
        <details className="mt-2 text-sm">
          <summary className="cursor-pointer text-accent">O que fazer</summary>
          <ul className="mt-1 list-disc pl-5">
            {alerta.instrucoes.map((i) => (
              <li key={i}>{i}</li>
            ))}
          </ul>
        </details>
      )}
    </article>
  );
}

type Origem = "inmet" | "geosampa";

const ORIGENS: { id: Origem; rotulo: string }[] = [
  { id: "inmet", rotulo: "Avisos INMET" },
  { id: "geosampa", rotulo: "Ocorrências GeoSampa" },
];

export function AlertasSecao() {
  const [origem, setOrigem] = useState<Origem>("inmet");
  // A fonte não selecionada fica com url nula: não consulta nem repete a busca, mas guarda o último dado.
  const inmet = useApi<Fonte<Alerta[]>>(origem === "inmet" ? "/api/alertas" : null, 5 * 60_000);
  const geosampa = useApi<Fonte<ResumoOcorrencias>>(origem === "geosampa" ? "/api/ocorrencias" : null, 30 * 60_000);
  const { dados, erro, carregando, recarregar } = inmet;

  return (
    <Cartao
      titulo={
        origem === "inmet"
          ? "⚠️ Alertas da Defesa Civil / INMET para São Paulo"
          : "📍 Ocorrências registradas pela Defesa Civil (GeoSampa)"
      }
    >
      <div role="group" aria-label="Fonte dos dados" className="mb-3 flex flex-wrap gap-2">
        {ORIGENS.map(({ id, rotulo }) => (
          <button
            key={id}
            type="button"
            aria-pressed={origem === id}
            onClick={() => setOrigem(id)}
            className={`rounded-full border px-3 py-1 text-sm ${
              origem === id ? "border-accent bg-accent font-medium text-accent-fg" : "border-line hover:bg-bg"
            }`}
          >
            {rotulo}
          </button>
        ))}
      </div>

      {origem === "geosampa" && <OcorrenciasGeosampa estado={geosampa} />}

      {origem === "inmet" && (
        <>
          {carregando && !dados && <Carregando />}
          {erro && !dados && (
            <>
              <ErroBox mensagem={erro} aoTentar={recarregar} />
              <p className="mt-2 text-xs text-muted">
                Sem os avisos do INMET não dá para saber se há alerta em vigor. Em caso de chuva forte, acompanhe a
                Defesa Civil (199) e o CGE.
              </p>
              <button type="button" onClick={() => setOrigem("geosampa")} className="mt-2 text-sm text-accent underline">
                Ver as ocorrências registradas no GeoSampa →
              </button>
            </>
          )}
          {dados &&
            (dados.data.length === 0 ? (
              <p className="text-sm">✅ Nenhum aviso meteorológico vigente para a capital neste momento.</p>
            ) : (
              <div className="flex flex-col gap-3">
                {dados.data.map((a) => (
                  <AlertaCard key={a.id} alerta={a} />
                ))}
              </div>
            ))}
          {dados && (
            <div className="mt-3">
              <Frescor fonte="INMET (Defesa Civil)" atualizadoEm={dados.atualizadoEm} desatualizado={dados.desatualizado} />
            </div>
          )}
        </>
      )}
    </Cartao>
  );
}
