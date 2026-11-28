import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { adicionarInscricao, inscricaoValida, mensagemDoAlerta, removerInscricao } from "../src/lib/push";
import { distanciaMetros, ehCamada, cqlInterseccao } from "../src/lib/geosampa";
import { dentroDeSaoPaulo, numero } from "../src/lib/http";
import { __limparCache, comCache, esquecer } from "../src/lib/cache";
import { calcularRiscoLocal } from "../src/lib/risco";
import {
  agoraSaoPaulo,
  formatarMm,
  normalizarSubprefeitura,
  quantidade,
  situacaoAlerta,
} from "../src/lib/formato";
import { resumirOcorrencias, type ColecaoOcorrencias } from "../src/lib/ocorrencias";

describe("push", () => {
  const pasta = mkdtempSync(join(tmpdir(), "push-"));
  beforeAll(() => {
    process.env.PUSH_STORE = join(pasta, "push.json");
  });
  afterAll(() => rmSync(pasta, { recursive: true, force: true }));

  const sub = { endpoint: "https://push.example.com/abc", keys: { p256dh: "k", auth: "a" } };

  it("valida inscrições", () => {
    expect(inscricaoValida(sub)).toBe(true);
    expect(inscricaoValida({ ...sub, endpoint: "http://inseguro.example.com" })).toBe(false);
    expect(inscricaoValida({ endpoint: sub.endpoint })).toBe(false);
    expect(inscricaoValida(null)).toBe(false);
  });

  it("adiciona sem duplicar e remove", async () => {
    await adicionarInscricao(sub);
    await adicionarInscricao(sub);
    const { readFileSync } = await import("node:fs");
    const lido = () => JSON.parse(readFileSync(process.env.PUSH_STORE!, "utf8")).inscricoes.length;
    expect(lido()).toBe(1);
    await removerInscricao(sub.endpoint);
    expect(lido()).toBe(0);
  });

  it("monta a mensagem do alerta", () => {
    const m = mensagemDoAlerta({
      id: 7,
      titulo: "Tempestade",
      severidade: "Perigo",
      cor: "#f90",
      riscos: ["Chuva forte"],
      instrucoes: [],
      inicio: "",
      fim: "",
      geometria: null,
    });
    expect(m).toMatchObject({ title: "Tempestade — Perigo", body: "Chuva forte", tag: "inmet-7" });
  });
});

describe("utilitários", () => {
  it("allowlist de camadas GeoSampa", () => {
    expect(ehCamada("risco_hidrologico")).toBe(true);
    expect(ehCamada("mancha_inundacao_25")).toBe(false);
    expect(ehCamada("__proto__")).toBe(false);
    expect(ehCamada("constructor")).toBe(false);
  });

  it("monta CQL com SRID explícito", () => {
    expect(cqlInterseccao("ge_poligono", -23.5, -46.6)).toBe("INTERSECTS(ge_poligono,SRID=4326;POINT(-46.6 -23.5))");
  });

  it("calcula distância em metros", () => {
    const d = distanciaMetros(-23.55, -46.63, -23.55, -46.62);
    expect(d).toBeGreaterThan(1000);
    expect(d).toBeLessThan(1100);
  });

  it("valida coordenadas de São Paulo", () => {
    expect(dentroDeSaoPaulo(-23.55, -46.63)).toBe(true);
    expect(dentroDeSaoPaulo(10, 10)).toBe(false);
    expect(numero("abc")).toBeNull();
    expect(numero("")).toBeNull();
    expect(numero("-23.5")).toBe(-23.5);
  });
});

describe("formato", () => {
  it("classifica a situação do aviso pelo horário de São Paulo", () => {
    const a = { inicio: "2026-10-22 00:01", fim: "2026-10-22 23:59" };
    expect(situacaoAlerta(a, "2026-10-20 12:00")).toBe("previsto");
    expect(situacaoAlerta(a, "2026-10-22 08:00")).toBe("vigente");
    expect(situacaoAlerta(a, "2026-10-23 00:00")).toBe("encerrado");
  });

  it("agoraSaoPaulo devolve AAAA-MM-DD HH:mm no fuso de SP", () => {
    expect(agoraSaoPaulo(new Date("2026-10-20T15:05:00Z"))).toBe("2026-10-20 12:05");
  });

  it("unifica nomes de subprefeitura com caixa e prefixo diferentes e devolve a grafia oficial", () => {
    const a = normalizarSubprefeitura("MP - SAO MIGUEL PAULISTA");
    const b = normalizarSubprefeitura("Sao Miguel Paulista");
    expect(a.chave).toBe(b.chave);
    expect(a.rotulo).toBe("São Miguel Paulista");
    expect(normalizarSubprefeitura("AF - ARICANDUVA/VILA FORMOSA").rotulo).toBe("Aricanduva/Vila Formosa");
    expect(normalizarSubprefeitura("JA - JACANA/TREMEMBE")).toEqual({ chave: "JACANA/TREMEMBE", rotulo: "Jaçanã/Tremembé" });
    expect(normalizarSubprefeitura("MB - MBoi Mirim").rotulo).toBe("M'Boi Mirim");
    expect(normalizarSubprefeitura("SE - SE").rotulo).toBe("Sé");
    expect(normalizarSubprefeitura("FO - FREGUESIA DO O/BRASILANDIA").rotulo).toBe("Freguesia do Ó/Brasilândia");
    expect(normalizarSubprefeitura(null).rotulo).toBe("Não informada");
  });

  it("remove também a sigla de uma letra e mantém nomes desconhecidos com capitalização simples", () => {
    expect(normalizarSubprefeitura("G - GUAIANASES")).toEqual({ chave: "GUAIANASES", rotulo: "Guaianases" });
    expect(normalizarSubprefeitura("XX - VILA DO MAR").rotulo).toBe("Vila do Mar");
  });

  it("concorda o número e usa vírgula decimal", () => {
    expect(quantidade(1, "ponto ativo", "pontos ativos")).toBe("1 ponto ativo");
    expect(quantidade(0, "ponto ativo", "pontos ativos")).toBe("0 pontos ativos");
    expect(quantidade(3, "ponto ativo", "pontos ativos")).toBe("3 pontos ativos");
    expect(formatarMm(4.3)).toBe("4,3");
    expect(formatarMm(0)).toBe("0,0");
  });
});

describe("ocorrências do GeoSampa", () => {
  const registro = (id: string, dt: string | null, sub: string | null, carga = "2026-11-16Z") => ({
    type: "Feature" as const,
    id: `camada.${id}`,
    geometry: { type: "Point" as const, coordinates: [-46.6, -23.5] },
    properties: { cd_identificador: id, dt_ocorrencia: dt, dt_carga: carga, nm_subprefeitura: sub },
  });
  const colecao = (...features: ReturnType<typeof registro>[]): ColecaoOcorrencias => ({
    type: "FeatureCollection",
    features,
  });
  const colecoes = {
    alagamento: colecao(registro("1", "2026-11-26Z", "VP - VILA PRUDENTE"), registro("2", "2026-11-10Z", "MP - SAO MIGUEL PAULISTA")),
    inundacao: colecao(registro("3", "2026-11-27Z", null), registro("4", null, "VP - VILA PRUDENTE", "2026-11-20Z")),
    deslizamento: colecao(registro("5", "2026-01-04Z", "CL - CAMPO LIMPO")),
  };

  it("resume por tipo e por janela de dias, usando só o dia da data", () => {
    const r = resumirOcorrencias(colecoes, "2026-11-28");
    expect(r.total).toBe(5);
    expect(r.porTipo).toEqual({ alagamento: 2, inundacao: 2, deslizamento: 1 });
    expect(r.ultimos7Dias).toBe(2);
    expect(r.ultimos30Dias).toBe(3);
    expect(r.periodo).toEqual({ inicio: "2026-01-04", fim: "2026-11-27" });
    expect(r.ultimaCarga).toBe("2026-11-20");
  });

  it("lista os mais recentes primeiro, com a subprefeitura normalizada, e respeita o limite", () => {
    const r = resumirOcorrencias(colecoes, "2026-11-28", 2);
    expect(r.recentes.map((o) => o.id)).toEqual(["inundacao-3", "alagamento-1"]);
    expect(r.recentes[0].subprefeitura).toBe("Não informada");
    expect(r.recentes[1]).toMatchObject({ tipo: "alagamento", data: "2026-11-26", subprefeitura: "Vila Prudente" });
  });

  it("não conta data futura como recente e aceita camadas vazias", () => {
    const futura = resumirOcorrencias({ ...colecoes, alagamento: colecao(registro("9", "2026-12-30Z", null)) }, "2026-11-28");
    expect(futura.ultimos7Dias).toBe(1);
    expect(futura.ultimos30Dias).toBe(1);
    const vazio = resumirOcorrencias({ alagamento: colecao(), inundacao: colecao(), deslizamento: colecao() }, "2026-11-28");
    expect(vazio).toMatchObject({ total: 0, periodo: null, ultimaCarga: null, recentes: [] });
  });
});

describe("cache", () => {
  it("reaproveita valor, e serve o último dado bom (desatualizado) quando a origem falha", async () => {
    let chamadas = 0;
    const ok = await comCache("t1", 0, async () => {
      chamadas++;
      return "bom";
    });
    expect(ok.desatualizado).toBe(false);
    const falhou = await comCache("t1", 0, async () => {
      chamadas++;
      throw new Error("fora");
    });
    expect(falhou).toMatchObject({ data: "bom", desatualizado: true });
    expect(chamadas).toBe(2);
    await expect(
      comCache("t2", 0, async () => {
        throw new Error("sem cache");
      }),
    ).rejects.toThrow("sem cache");
  });

  it("lembra a falha por ttlErroMs, não serve dado velho demais e permite esquecer", async () => {
    __limparCache();
    vi.useFakeTimers();
    try {
      let chamadas = 0;
      const fora = async () => {
        chamadas++;
        throw new Error("fora");
      };
      const opcoes = { ttlErroMs: 30_000 };
      await expect(comCache("n1", 0, fora, opcoes)).rejects.toThrow("fora");
      await expect(comCache("n1", 0, fora, opcoes)).rejects.toThrow("fora");
      expect(chamadas).toBe(1);
      vi.advanceTimersByTime(31_000);
      await expect(comCache("n1", 0, fora, opcoes)).rejects.toThrow("fora");
      expect(chamadas).toBe(2);

      await comCache("n2", 0, async () => "bom");
      vi.advanceTimersByTime(4 * 3600_000);
      await expect(comCache("n2", 0, fora, { maxIdadeMs: 3 * 3600_000 })).rejects.toThrow("fora");

      let cargas = 0;
      await comCache("n3", 60_000, async () => ++cargas);
      esquecer("n3");
      await comCache("n3", 60_000, async () => ++cargas);
      expect(cargas).toBe(2);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("risco local", () => {
  beforeEach(() => __limparCache());
  afterEach(() => vi.unstubAllGlobals());

  it("não afirma risco baixo quando as fontes não respondem", async () => {
    vi.stubGlobal("fetch", async () => {
      throw new Error("fora do ar");
    });
    const r = await calcularRiscoLocal(-23.55, -46.63);
    expect(r.nivel).toBe("indeterminado");
    expect(r.fontesIndisponiveis).toEqual(["CGE", "GeoSampa", "INMET"]);
  });

  it("afirma risco baixo quando todas as fontes respondem e nada se aplica", async () => {
    vi.stubGlobal("fetch", async (url: string | URL) => {
      const u = String(url);
      if (u.includes("inmet")) return Response.json({ hoje: [], futuro: [] });
      if (u.includes("geosampa")) return Response.json({ type: "FeatureCollection", features: [] });
      return new Response("<html></html>");
    });
    const r = await calcularRiscoLocal(-23.55, -46.63);
    expect(r).toMatchObject({ nivel: "baixo", fontesIndisponiveis: [] });
  });

  it("continua usando os avisos do INMET quando ele responde", async () => {
    const aviso = {
      id: 1,
      descricao: "Tempestade",
      severidade: "Perigo Potencial",
      aviso_cor: "#fa0",
      riscos: "Chuva forte",
      instrucoes: null,
      inicio: "2000-01-01 00:00",
      fim: "2999-12-31 23:59",
      poligono: null,
      geocodes: "3550308",
    };
    vi.stubGlobal("fetch", async (url: string | URL) => {
      const u = String(url);
      if (u.includes("inmet")) return Response.json({ hoje: [aviso], futuro: [] });
      if (u.includes("geosampa")) return Response.json({ type: "FeatureCollection", features: [] });
      return new Response("<html></html>");
    });
    const r = await calcularRiscoLocal(-23.55, -46.63);
    expect(r.nivel).toBe("medio");
    expect(r.alertas).toHaveLength(1);
    expect(r.motivos.join(" ")).toContain("1 aviso do INMET em vigor");
  });
});
