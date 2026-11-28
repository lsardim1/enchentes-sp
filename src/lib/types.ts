import type { Geometry } from "geojson";

export type Fonte<T> = {
  data: T;
  atualizadoEm: string;
  desatualizado: boolean;
};

export type Alerta = {
  id: number;
  titulo: string;
  severidade: string;
  cor: string;
  riscos: string[];
  instrucoes: string[];
  inicio: string;
  fim: string;
  geometria: Geometry | null;
};

export type Clima = {
  atual: {
    quando: string;
    temperatura: number;
    sensacao: number;
    umidade: number;
    chuvaMm: number;
    codigo: number;
  };
  proximas: { hora: string; mm: number }[];
  horas: { hora: string; probabilidade: number | null; mm: number }[];
  dias: {
    data: string;
    mm: number;
    probabilidadeMax: number | null;
    tmax: number;
    tmin: number;
    codigo: number;
  }[];
};

export type StatusPonto =
  | "ativo-transitavel"
  | "ativo-intransitavel"
  | "inativo-transitavel"
  | "inativo-intransitavel";

export type PontoAlagamento = {
  id: string;
  zona: string;
  bairro: string;
  via: string;
  horario: string;
  sentido: string;
  referencia: string;
  status: StatusPonto;
  lat: number | null;
  lng: number | null;
};

export type Alagamentos = {
  data: string;
  pontos: PontoAlagamento[];
  resumo: { ativos: number; inativos: number };
};

export type Coordenada = { lat: number; lng: number; nome: string };

export type TipoOcorrencia = "alagamento" | "inundacao" | "deslizamento";

export type Ocorrencia = {
  id: string;
  tipo: TipoOcorrencia;
  // AAAA-MM-DD (o GeoSampa informa só o dia).
  data: string;
  subprefeitura: string;
};

export type ResumoOcorrencias = {
  total: number;
  porTipo: Record<TipoOcorrencia, number>;
  ultimos7Dias: number;
  ultimos30Dias: number;
  periodo: { inicio: string; fim: string } | null;
  // Data da última carga dos registros no GeoSampa (a camada não é atualizada em tempo real).
  ultimaCarga: string | null;
  recentes: Ocorrencia[];
};

export type Noticia = {
  id: string;
  titulo: string;
  link: string;
  data: string;
  resumo: string;
};

export type RiscoLocal = {
  nivel: "alto" | "medio" | "baixo" | "indeterminado";
  motivos: string[];
  alertas: Alerta[];
  manchas: { tempoRetorno: number; profundidadeMax: number | null }[];
  areaRisco: { nome: string; grau: string; processo: string } | null;
  ocorrenciasProximas: number;
  alagamentosCge: number;
  // Fontes que não responderam: o resultado pode estar incompleto.
  fontesIndisponiveis: string[];
};
