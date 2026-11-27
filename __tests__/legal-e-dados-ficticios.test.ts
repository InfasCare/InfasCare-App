// Regressão: documentos legais completos e nenhum dado fictício voltando ao código.
import * as fs from 'fs';
import * as path from 'path';
import { DOCUMENTOS, obterDocumento } from '@/constants/legal';

const RAIZ = path.resolve(__dirname, '..');

function arquivos(dir: string, acc: string[] = []): string[] {
  for (const nome of fs.readdirSync(dir)) {
    if (['node_modules', '.expo', 'functions', '__tests__', 'assets', '.git'].includes(nome)) continue;
    const p = path.join(dir, nome);
    if (fs.statSync(p).isDirectory()) arquivos(p, acc);
    else if (/\.(ts|tsx)$/.test(nome)) acc.push(p);
  }
  return acc;
}

describe('documentos legais', () => {
  test('existem todos os documentos exigidos', () => {
    for (const id of ['privacidade', 'termos', 'cookies', 'reembolso', 'tratamento', 'compartilhamento', 'retencao', 'titulares', 'institucional']) {
      expect(obterDocumento(id)).toBeDefined();
    }
  });

  test('ids únicos e todo documento tem seções com texto', () => {
    const ids = DOCUMENTOS.map((d) => d.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const d of DOCUMENTOS) {
      expect(d.secoes.length).toBeGreaterThan(0);
      for (const s of d.secoes) expect(s.paragrafos.join('').length).toBeGreaterThan(10);
    }
  });

  test('dados da empresa NÃO foram inventados: aparecem como [PENDENTE]', () => {
    const inst = JSON.stringify(obterDocumento('institucional'));
    expect(inst).toContain('[PENDENTE: razão social]');
    expect(inst).toContain('[PENDENTE: CNPJ]');
    expect(JSON.stringify(DOCUMENTOS)).not.toMatch(/\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}/); // nenhum CNPJ preenchido
  });

  test('os documentos de privacidade e termos avisam que o produto não substitui supervisão', () => {
    expect(JSON.stringify(obterDocumento('termos'))).toMatch(/NÃO substitui a supervisão/);
    expect(JSON.stringify(obterDocumento('privacidade'))).toMatch(/não substitui a supervisão/);
  });
});

describe('sem dados fictícios no código do app', () => {
  const proibidos = ['Maria Silva', 'Maria Oliveira', 'seu-site.com', 'MOCK_ALERTS', 'maria.silva@email.com', 'IC:C3:9A:3D:5F:A2', "'Aguardando compartilhamento'"];
  const fontes = arquivos(RAIZ);

  test.each(proibidos)('"%s" não aparece', (texto) => {
    const achados = fontes.filter((f) => fs.readFileSync(f, 'utf8').includes(texto)).map((f) => path.relative(RAIZ, f));
    expect(achados).toEqual([]);
  });

  test('as telas usam a fonte única de presença (não leem `.presence` direto)', () => {
    const telas = fontes.filter((f) => /app[\\/](\(tabs\)|\(settings\))[\\/]/.test(f));
    const usamDireto = telas
      .filter((f) => /dispositivo\??\.presence\b/.test(fs.readFileSync(f, 'utf8')))
      .map((f) => path.relative(RAIZ, f));
    expect(usamDireto).toEqual([]);
  });
});
