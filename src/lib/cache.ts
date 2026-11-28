import type { Fonte } from "./types";

type Entrada = { valor: unknown; em: number };
type Falha = { erro: unknown; em: number };

const store = new Map<string, Entrada>();
const emVoo = new Map<string, Promise<unknown>>();
const falhas = new Map<string, Falha>();

type Opcoes = {
  // Depois de uma falha, não consulta a origem de novo por este tempo: responde logo com o último dado ou com o erro.
  ttlErroMs?: number;
  // Idade máxima do último dado bom que ainda pode ser servido como "desatualizado".
  maxIdadeMs?: number;
};

// Cache em memória com TTL; se a origem falhar, devolve o último dado bom marcado como desatualizado.
export async function comCache<T>(
  chave: string,
  ttlMs: number,
  carregar: () => Promise<T>,
  { ttlErroMs = 0, maxIdadeMs = Infinity }: Opcoes = {},
): Promise<Fonte<T>> {
  const atual = store.get(chave);
  if (atual && Date.now() - atual.em < ttlMs) {
    return {
      data: atual.valor as T,
      atualizadoEm: new Date(atual.em).toISOString(),
      desatualizado: false,
    };
  }

  const antigo = atual && Date.now() - atual.em <= maxIdadeMs ? atual : undefined;
  const servirAntigo = (a: Entrada): Fonte<T> => ({
    data: a.valor as T,
    atualizadoEm: new Date(a.em).toISOString(),
    desatualizado: true,
  });

  const falha = falhas.get(chave);
  if (falha && Date.now() - falha.em < ttlErroMs) {
    if (antigo) return servirAntigo(antigo);
    throw falha.erro;
  }

  let promessa = emVoo.get(chave) as Promise<T> | undefined;
  if (!promessa) {
    promessa = carregar().finally(() => emVoo.delete(chave));
    emVoo.set(chave, promessa);
  }

  try {
    const valor = await promessa;
    const em = Date.now();
    store.set(chave, { valor, em });
    falhas.delete(chave);
    return { data: valor, atualizadoEm: new Date(em).toISOString(), desatualizado: false };
  } catch (erro) {
    if (ttlErroMs > 0) falhas.set(chave, { erro, em: Date.now() });
    if (antigo) return servirAntigo(antigo);
    throw erro;
  }
}

export function esquecer(chave: string) {
  store.delete(chave);
  falhas.delete(chave);
}

export function __limparCache() {
  store.clear();
  emVoo.clear();
  falhas.clear();
}

export async function buscar(url: string, init: RequestInit = {}, timeoutMs = 20000) {
  const resposta = await fetch(url, {
    ...init,
    cache: "no-store",
    signal: AbortSignal.timeout(timeoutMs),
    headers: { "User-Agent": "enchentes-sp/1.0 (painel publico)", ...init.headers },
  });
  if (!resposta.ok) throw new Error(`HTTP ${resposta.status} em ${url}`);
  return resposta;
}
