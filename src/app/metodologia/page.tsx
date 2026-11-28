import type { Metadata } from "next";
import Link from "next/link";
import { Cartao } from "@/components/ui";
import { NIVEIS_RISCO } from "@/lib/formato";
import { RAIO_M } from "@/lib/risco";

export const metadata: Metadata = {
  title: "Metodologia — Enchentes SP",
  description: "Como o painel classifica o risco de um local, de onde vêm os dados e quais são os limites.",
};

const REVISADO_EM = "28/11/2026";
const ANCORA = "scroll-mt-20 lg:scroll-mt-4";

const NIVEIS = [
  {
    nivel: "alto",
    quando: "Pelo menos uma das condições da lista “Nível alto” abaixo.",
    fazer: "Evite a região e não atravesse ruas alagadas. Em emergência, ligue 199.",
  },
  {
    nivel: "medio",
    quando: "Não é alto, mas há aviso do INMET em vigor ou o local está exposto.",
    fazer: "Acompanhe os avisos e tenha um caminho alternativo.",
  },
  {
    nivel: "baixo",
    quando: "Nenhuma das condições acima, com todas as fontes respondendo.",
    fazer: "Os dados não indicam risco, mas isso não é garantia: chuva forte e localizada pode alagar qualquer ponto.",
  },
  {
    nivel: "indeterminado",
    quando: "Nada indicou risco, mas pelo menos uma das fontes (INMET, GeoSampa ou CGE) não respondeu.",
    fazer: "Não trate como seguro: acompanhe a Defesa Civil (199) e o CGE.",
  },
] as const;

const LIMITES: [string, string][] = [
  [
    "Não é previsão nem probabilidade.",
    "O nível descreve a exposição do local e os avisos em vigor agora; não diz se vai alagar.",
  ],
  [
    "Ainda não foi validado.",
    "As regras são fixas e não foram calibradas nem comparadas com o que de fato aconteceu: não medimos acertos nem alarmes falsos.",
  ],
  [
    "Não usa a chuva prevista nem o radar.",
    "Um local sem histórico, sem mancha, sem área de risco e sem aviso pode aparecer como “baixo” mesmo com chuva forte a caminho.",
  ],
  [
    "Histórico curto.",
    "A camada de ocorrências do GeoSampa traz só o ano de 2026; a série desde 2013 está no portal para download, mas não é consultada. Só alagamentos e inundações entram na conta; deslizamentos, não.",
  ],
  [
    "Só entra o que foi registrado.",
    "Ocorrência que não chegou à Defesa Civil não aparece, e a ausência de registro não prova que o local não alaga.",
  ],
  [
    "Vizinhança, não endereço.",
    `As coordenadas são arredondadas a cerca de 100 m e a busca usa um raio de ${RAIO_M} m. As manchas de inundação são estudos por tempo de retorno, não a situação do momento.`,
  ],
  [
    "CGE aproximado.",
    "O CGE não tem API: lemos a página do dia, e mudanças no site podem quebrar a leitura. A posição dos pontos vem de geocodificação por rua e bairro; endereços ambíguos podem ficar sem posição ou deslocados.",
  ],
  [
    "Aviso do INMET é tratado como válido para a cidade toda.",
    "Usamos os avisos que incluem o município de São Paulo, sem verificar se a área desenhada pelo INMET cobre o bairro do ponto consultado.",
  ],
  [
    "Fonte fora do ar.",
    "Se uma fonte não responde e nada mais indica risco, o resultado é “não avaliado” (nunca “baixo”) e a fonte é listada. Resultados incompletos não ficam em cache. O resultado de cada ponto fica em cache por até 5 minutos, e a leitura do CGE é refeita a cada 3 minutos.",
  ],
  [
    "O que os dados não enxergam.",
    "Chuva muito localizada, bueiros entupidos, obras, queda de árvores e outras causas de alagamento.",
  ],
];

export default function PaginaMetodologia() {
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-4 p-4 lg:p-8">
      <header>
        <h1 className="text-2xl font-bold">Como calculamos o risco</h1>
        <p className="text-sm text-muted">
          O “Risco no meu local” é uma classificação por regras que cruza dados públicos. Revisado em {REVISADO_EM},
          conforme o código desta versão do painel.
        </p>
        <nav aria-label="Nesta página" className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
          <a className="text-accent underline" href="#risco-local">
            O que significa
          </a>
          <a className="text-accent underline" href="#regras">
            Regras
          </a>
          <a className="text-accent underline" href="#fontes">
            Fontes
          </a>
          <a className="text-accent underline" href="#ocorrencias">
            Ocorrências do GeoSampa
          </a>
          <a className="text-accent underline" href="#limites">
            Limitações
          </a>
        </nav>
      </header>

      <Cartao id="risco-local" titulo="📍 O que o “Risco no meu local” significa" className={ANCORA}>
        <p className="mb-3 text-sm">
          Ao usar sua localização (ou clicar no mapa), o painel faz cinco verificações para aquele ponto (INMET, CGE e
          três camadas do GeoSampa) e aplica as regras abaixo. O resultado mostra o quanto o local está exposto e quais
          avisos estão em vigor <em>agora</em>. Não é uma previsão de alagamento nem uma probabilidade: “moderado” não
          quer dizer “metade da chance”.
        </p>
        <ul className="flex flex-col gap-2">
          {NIVEIS.map(({ nivel, quando, fazer }) => {
            const n = NIVEIS_RISCO[nivel];
            return (
              <li
                key={nivel}
                className="rounded-lg border border-line bg-bg p-3 text-sm"
                style={{ borderLeft: `6px solid ${n.cor}` }}
              >
                <p className="font-semibold">
                  {n.icone} {n.rotulo}
                </p>
                <p className="mt-1">
                  <span className="text-muted">Quando aparece:</span> {quando}
                </p>
                <p className="mt-1">
                  <span className="text-muted">O que fazer:</span> {fazer}
                </p>
              </li>
            );
          })}
        </ul>
      </Cartao>

      <Cartao id="regras" titulo="🧮 Como a classificação é feita" className={ANCORA}>
        <div className="flex flex-col gap-3 text-sm">
          <p>
            Para o ponto escolhido, o painel verifica se há ponto de alagamento do CGE, ocorrência registrada,
            mancha de inundação, área de risco e aviso do INMET. “Perto” significa até <strong>{RAIO_M} m</strong>.
            Cada resultado traz os motivos que levaram ao nível.
          </p>

          <div>
            <h3 className="font-semibold">Local “exposto”</h3>
            <p className="mt-1">
              Está numa mancha de inundação ou numa área de risco hidrológico (de qualquer grau), ou tem ao menos uma
              ocorrência de alagamento ou inundação registrada a até {RAIO_M} m.
            </p>
          </div>

          <div>
            <h3 className="font-semibold">Nível alto — basta uma destas condições</h3>
            <ul className="mt-1 list-disc pl-5">
              <li>há um ponto de alagamento <strong>ativo</strong> do CGE a até {RAIO_M} m;</li>
              <li>o local está numa área de risco hidrológico de grau <strong>R3 ou R4</strong>;</li>
              <li>
                o local está numa mancha de inundação com tempo de retorno de <strong>até 5 anos</strong> (a mais
                frequente das três);
              </li>
              <li>
                há aviso do INMET de severidade <strong>Perigo</strong> ou <strong>Grande Perigo</strong> em vigor{" "}
                <strong>e</strong> o local está exposto.
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold">Nível moderado</h3>
            <p className="mt-1">
              Quando não é alto e há <strong>qualquer</strong> aviso do INMET em vigor para a cidade (inclusive
              “Perigo Potencial”) <strong>ou</strong> o local está exposto.
            </p>
          </div>

          <div>
            <h3 className="font-semibold">Nível baixo ou não avaliado</h3>
            <p className="mt-1">
              Se nenhuma condição se aplica, o nível é baixo, a menos que alguma fonte não tenha respondido: nesse caso
              é “não avaliado”. Avisos do INMET previstos (que começam depois) aparecem entre os motivos, mas não
              mudam o nível.
            </p>
          </div>
        </div>
      </Cartao>

      <Cartao id="fontes" titulo="🗂️ De onde vêm os dados" className={ANCORA}>
        <ul className="flex flex-col gap-3 text-sm">
          <li>
            <strong>
              <a className="text-accent underline" href="https://alertas2.inmet.gov.br" target="_blank" rel="noreferrer">
                INMET
              </a>{" "}
              — avisos
            </strong>
            <br />
            Guardamos os avisos que incluem o município de São Paulo (código IBGE 3550308) e separamos os “em vigor”
            dos “previstos” pelo horário de Brasília. A consulta é refeita a cada 5 minutos. Se o INMET sai do ar, a
            falha é lembrada por 30 segundos e avisos guardados há mais de 3 horas deixam de ser exibidos.
          </li>
          <li>
            <strong>
              <a className="text-accent underline" href="https://www.cgesp.org/v3/alagamentos.jsp" target="_blank" rel="noreferrer">
                CGE-SP
              </a>{" "}
              — alagamentos do dia
            </strong>
            <br />
            Lemos a página oficial, que traz via, bairro, sentido e estado de cada ponto (ativo ou encerrado,
            transitável ou intransitável). A atualização é a cada 3 minutos. O CGE informa só o endereço em texto; a
            posição no mapa é aproximada por geocodificação (Nominatim/OpenStreetMap).
          </li>
          <li>
            <strong>
              <a className="text-accent underline" href="https://geosampa.prefeitura.sp.gov.br" target="_blank" rel="noreferrer">
                GeoSampa
              </a>{" "}
              — Prefeitura de São Paulo
            </strong>
            <br />
            Três tipos de camada, consultados no ponto escolhido: <em>manchas de inundação</em> para tempos de retorno de
            5, 25 e 100 anos; <em>áreas de risco hidrológico</em> (graus R1 a R4); e <em>ocorrências</em> da Defesa
            Civil de alagamento, inundação e deslizamento.
          </li>
          <li>
            <strong>
              <a className="text-accent underline" href="https://open-meteo.com" target="_blank" rel="noreferrer">
                Open-Meteo
              </a>{" "}
              — previsão do tempo
            </strong>
            <br />
            Previsão para um único ponto no centro da cidade, exibida na tela inicial. <strong>Não entra</strong> no
            cálculo do risco.
          </li>
          <li>
            <strong>
              <a className="text-accent underline" href="https://www.rainviewer.com" target="_blank" rel="noreferrer">
                RainViewer
              </a>{" "}
              — radar de chuva
            </strong>
            <br />
            Camada do mapa. <strong>Não entra</strong> no cálculo do risco.
          </li>
        </ul>
      </Cartao>

      <Cartao id="ocorrencias" titulo="📋 Ocorrências do GeoSampa na tela inicial" className={ANCORA}>
        <div className="flex flex-col gap-3 text-sm">
          <p>
            O cartão de alertas da tela inicial tem um seletor: <strong>Avisos INMET</strong> (avisos oficiais em
            vigor) ou <strong>Ocorrências GeoSampa</strong>. A segunda opção resume os registros de ocorrências da
            Defesa Civil publicados no GeoSampa: o total por tipo, a quantidade nos últimos 7 e 30 dias e os 10 registros
            mais recentes, com data e subprefeitura.
          </p>
          <ul className="list-disc pl-5">
            <li>
              Os registros são extraídos do SIGRC (Sistema Integrado de Gestão do Relacionamento com o Cidadão) e
              trazem só o dia, sem horário.
            </li>
            <li>
              Segundo o metadado oficial do GeoSampa, a camada é atualizada <strong>uma vez por mês</strong>. Em
              28/11/2026, por exemplo, o registro mais recente era de 30/10 e a última carga, de 16/11.
            </li>
            <li>
              Não são alertas: mostram o que já aconteceu e onde. Servem de referência quando o INMET está fora do ar,
              mas não dizem o que está acontecendo agora.
            </li>
          </ul>
          <p>
            Os pontos de alagamento e inundação também aparecem{" "}
            <Link className="text-accent underline" href="/mapa?camadas=ocorrencias">
              no mapa
            </Link>
            , e o{" "}
            <Link className="text-accent underline" href="/historico">
              histórico
            </Link>{" "}
            agrupa os três tipos por subprefeitura e por mês.
          </p>
        </div>
      </Cartao>

      <Cartao id="limites" titulo="⚠️ Limitações" className={ANCORA}>
        <ul className="flex flex-col gap-2 text-sm">
          {LIMITES.map(([titulo, texto]) => (
            <li key={titulo}>
              <strong>{titulo}</strong> {texto}
            </li>
          ))}
        </ul>
        <p className="mt-3 text-sm text-muted">
          Este painel é informativo e não substitui a Defesa Civil (199) nem o Corpo de Bombeiros (193). Veja também{" "}
          <Link className="text-accent underline" href="/seguranca">
            Segurança e telefones úteis
          </Link>
          .
        </p>
      </Cartao>
    </div>
  );
}
