// services/permissoesFila.ts
//
// No Android, dois pedidos de permissão ao mesmo tempo fazem um deles travar para sempre
// (ex.: Bluetooth + notificações + localização logo ao abrir o app). Esta fila faz os pedidos
// acontecerem um de cada vez. Cada pedido tem um limite de tempo para nunca bloquear a fila.

let fila: Promise<unknown> = Promise.resolve();

export function emFila<T>(tarefa: () => Promise<T>, limiteMs = 45_000): Promise<T> {
  const executar = () =>
    Promise.race([
      tarefa(),
      new Promise<T>((_, rejeitar) =>
        setTimeout(() => rejeitar(new Error('tempo esgotado esperando a permissão')), limiteMs),
      ),
    ]);
  const resultado = fila.then(executar, executar);
  fila = resultado.catch(() => undefined);
  return resultado;
}