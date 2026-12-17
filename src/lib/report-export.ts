import writeXlsxFile from 'write-excel-file/browser';
import { formatCell, toCsv, type ReportData } from '@/lib/reports';
import logoDark from '@/assets/geraif-logo-dark.png.asset.json';

/** URL absoluta da arte do próprio site, para o documento A4 aberto em nova aba. */
const assetUrl = (path: string) => new URL(path, window.location.origin).href;

function download(blob: Blob, name: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const fileName = (title: string, period: string, ext: string) => `geraif-${title.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-')}-${period.replace(/[^0-9a-zA-Z]+/g, '-')}.${ext}`;

export function exportReportCsv(report: ReportData, title: string, period: string) {
  download(new Blob(['\uFEFF' + toCsv(report)], { type: 'text/csv;charset=utf-8' }), fileName(title, period, 'csv'));
}

export async function exportReportXlsx(report: ReportData, title: string, period: string) {
  const meta = [
    [{ value: `GERAIF · ${title}`, fontWeight: 'bold' as const }], [`Usina fotovoltaica IFES Campus Serra · Período: ${period} · Resolução: ${report.resolution}`],
    [`Gerado em ${new Date().toLocaleString('pt-BR')}`], [],
    ...report.summary.map(s => [s.label, s.value]), [],
  ];
  const header = report.columns.map(c => ({ value: c.label, fontWeight: 'bold' as const, backgroundColor: '#E8EEF4', align: c.align ?? 'left' }));
  const rows = report.rows.map(r => report.columns.map(c => { const v = r[c.key];
    return typeof v === 'number' ? { value: v, type: Number, align: c.align ?? 'left', format: c.digits === 0 ? '0' : `0.${'0'.repeat(c.digits ?? 2)}` } : { value: v ?? '' , type: String, align: c.align ?? 'left' }; }));
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const blob = await writeXlsxFile([...meta, header, ...rows] as any, { sheet: 'Relatório', columns: report.columns.map(c => ({ width: report.type === 'qualidade' ? c.key === 'duracao' ? 34 : c.key === 'blocos' ? 20 : 26 : 20 })), stickyRowsCount: meta.length + 1 }).toBlob();
  download(blob, fileName(title, period, 'xlsx'));
}

const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] ?? c));

/** Abre a versão A4 do relatório para imprimir ou salvar como PDF. */
export function exportReportPdf(report: ReportData, title: string, period: string) {
  const w = window.open('', '_blank');
  if (!w) return false;
  const firstColumn = report.columns[0];
  const tables = [];
  if (report.type === 'meteorologia' && report.columns.length > 12 && firstColumn) {
    for (let offset = 1; offset < report.columns.length; offset += 6) {
      tables.push([firstColumn, ...report.columns.slice(offset, offset + 6)]);
    }
  } else {
    tables.push(report.columns);
  }
  const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>${esc(fileName(title, period, 'pdf'))}</title><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700;800&display=swap"><style>
  @page{size:A4 ${report.columns.length > 7 || report.type === 'qualidade' ? 'landscape' : 'portrait'};margin:14mm}
  body{font-family:Montserrat,Arial,sans-serif;color:#0f172a;font-size:10px;margin:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}
  header{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:3px solid #f59e0b;padding-bottom:8px;margin-bottom:12px}
  .brand{display:flex;flex-direction:column;align-items:flex-start;gap:5px}
  .brand .mark{height:58px;width:auto;max-width:100%;object-fit:contain;display:block}
  h1{font-size:15px;margin:0 0 2px}.muted{color:#475569}
  .kpis{display:grid;grid-template-columns:repeat(${Math.min(report.summary.length, 6)},1fr);gap:8px;margin:12px 0}
  .kpi{border:1px solid #cbd5e1;border-radius:6px;padding:6px 8px}.kpi b{display:block;font-size:13px;font-variant-numeric:tabular-nums}
  table{width:100%;border-collapse:collapse;${report.type === 'qualidade' ? 'table-layout:fixed;' : ''}}th,td{border-bottom:1px solid #e2e8f0;padding:4px 6px;text-align:left;white-space:nowrap;vertical-align:top}
  th{background:#f1f5f9;font-weight:600}th.n,td.n{text-align:right;font-variant-numeric:tabular-nums}thead{display:table-header-group}tr{break-inside:avoid}
  ${report.type === 'qualidade' ? 'th,td{white-space:normal;overflow-wrap:break-word}th:nth-child(1){width:21%}th:nth-child(2){width:17%}th:nth-child(3),th:nth-child(4){width:17%}th:nth-child(5){width:11%}th:nth-child(6){width:17%}' : ''}
  footer{margin-top:10px;color:#64748b;font-size:9px}</style></head><body>
  <header><div class="brand"><img class="mark" src="${assetUrl(logoDark.url)}" alt="GERAIF"><div class="muted">Usina fotovoltaica · IFES Campus Serra</div></div>
  <div style="text-align:right"><h1>${esc(title)}</h1><div class="muted">Período: ${esc(period)} · Resolução: ${esc(report.resolution)}</div><div class="muted">Gerado em ${new Date().toLocaleString('pt-BR')}</div></div></header>
  <div class="kpis">${report.summary.map(s => `<div class="kpi"><span class="muted">${esc(s.label)}</span><b>${esc(s.value)}</b></div>`).join('')}</div>
  ${tables.map((columns, index) => `<section${index ? ' style="break-before:page"' : ''}><table><thead><tr>${columns.map(c => `<th class="${c.align === 'right' ? 'n' : ''}">${esc(c.label)}</th>`).join('')}</tr></thead><tbody>
  ${report.rows.map(r => `<tr>${columns.map(c => `<td class="${c.align === 'right' ? 'n' : ''}">${esc(formatCell(r[c.key] ?? null, c.digits))}</td>`).join('')}</tr>`).join('')}
  </tbody></table></section>`).join('')}<footer>${report.rows.length} registros · GERAIF</footer>
  <script>window.onload=()=>{window.print()}</script></body></html>`;
  w.document.open(); w.document.write(html); w.document.close();
  return true;
}
