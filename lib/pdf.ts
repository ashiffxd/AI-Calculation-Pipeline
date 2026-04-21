import puppeteer from 'puppeteer';
import { DrawingExtraction, CalculationResult } from './types';

interface ReportProps {
  extraction: DrawingExtraction;
  calculations: CalculationResult[];
  summary: {
    total_steel_weight_kg: number;
    total_steel_weight_tonnes: number;
    total_concrete_volume_m3: number;
    total_surface_area_m2: number;
    total_components: number;
  };
  warnings: string[];
  jobId: string;
}

function buildHTML({ extraction, calculations, summary, warnings, jobId }: ReportProps): string {
  const now = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
  const dateOnly = new Date().toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', year: 'numeric' });

  const isArchitectural = extraction.drawing_type.toLowerCase().includes('architect') ||
    extraction.drawing_type.toLowerCase().includes('master plan') ||
    extraction.drawing_type.toLowerCase().includes('layout') ||
    extraction.drawing_type.toLowerCase().includes('floor plan') ||
    extraction.drawing_type.toLowerCase().includes('site plan');

  // Split calculations
  const steelItems = calculations.filter(c => c.weight_per_m || c.total_weight_kg);
  const concreteItems = calculations.filter(c => c.volume_m3);
  const areaItems = calculations.filter(c => c.surface_area_m2 && c.surface_area_m2 > 0);

  // Component rows
  const compRows = extraction.components.slice(0, 14).map((comp, i) => {
    const d = comp.dimensions;
    const dims: string[] = [];
    if (d.length) dims.push(`${d.length}`);
    if (d.width) dims.push(`${d.width}`);
    if (d.height) dims.push(`${d.height}`);
    if (d.depth) dims.push(`${d.depth}`);
    const dimStr = dims.length > 0 ? dims.join(' × ') + ` ${d.unit}` : '—';

    const area = areaItems.find(a => a.component === comp.name);
    const areaStr = area?.surface_area_m2 ? `${area.surface_area_m2.toFixed(1)} m²` : '—';

    if (isArchitectural) {
      return `<tr${i % 2 !== 0 ? ' class="s"' : ''}>
        <td class="idx">${i + 1}</td>
        <td class="name">${comp.name}</td>
        <td class="c">${comp.quantity}</td>
        <td class="mono dim">${dimStr}</td>
        <td class="r mono accent b">${areaStr}</td>
        <td class="small">${comp.material}</td>
      </tr>`;
    }

    return `<tr${i % 2 !== 0 ? ' class="s"' : ''}>
      <td class="name">${comp.name}</td>
      <td><span class="t t-${comp.type}">${comp.type}</span></td>
      <td class="mono">${comp.profile || '—'}</td>
      <td class="c">${comp.quantity}</td>
      <td class="mono">${comp.material}${comp.grade ? ' ' + comp.grade : ''}</td>
      <td class="mono dim">${dimStr}</td>
    </tr>`;
  }).join('');

  // Steel calc rows
  const steelRows = steelItems.slice(0, 8).map((calc, i) => {
    return `<tr${i % 2 !== 0 ? ' class="s"' : ''}>
      <td>${calc.component}</td>
      <td class="mono">${calc.profile || '—'}</td>
      <td class="c">${calc.quantity}</td>
      <td class="r mono">${calc.length_m.toFixed(2)}</td>
      <td class="r mono">${calc.weight_per_m?.toFixed(1) || '—'}</td>
      <td class="r mono b accent">${calc.total_weight_kg?.toFixed(1) || '—'}</td>
    </tr>`;
  }).join('');

  // Concrete calc rows
  const concreteRows = concreteItems.slice(0, 6).map((calc, i) => {
    return `<tr${i % 2 !== 0 ? ' class="s"' : ''}>
      <td>${calc.component}</td>
      <td class="c">${calc.quantity}</td>
      <td class="r mono">${calc.length_m.toFixed(2)}</td>
      <td class="r mono b green">${calc.volume_m3?.toFixed(3) || '—'}</td>
      <td class="r mono">${calc.surface_area_m2?.toFixed(2) || '—'}</td>
    </tr>`;
  }).join('');

  // Area schedule rows (for architectural)
  const areaRows = areaItems.slice(0, 12).map((calc, i) => {
    return `<tr${i % 2 !== 0 ? ' class="s"' : ''}>
      <td class="idx">${i + 1}</td>
      <td>${calc.component}</td>
      <td class="c">${calc.quantity}</td>
      <td class="r mono">${calc.length_m > 0 ? calc.length_m.toFixed(1) + ' m' : '—'}</td>
      <td class="r mono b accent">${calc.surface_area_m2?.toFixed(1) || '—'} m²</td>
    </tr>`;
  }).join('');

  const totalArea = areaItems.reduce((s, c) => s + (c.surface_area_m2 || 0), 0);

  // Warnings & notes
  const warnHTML = warnings.slice(0, 4).map(w => `<div class="wn">⚠ ${w}</div>`).join('');
  const notesHTML = extraction.notes.slice(0, 8).map(n => `<li>${n}</li>`).join('');
  const matsHTML = extraction.materials.slice(0, 6).map(m =>
    `<div class="mat-row"><span class="mat-name">${m.name}</span><span class="mat-grade">${m.grade}</span><span class="mat-spec">${m.specification}</span></div>`
  ).join('');

  // Page 2 content differs based on drawing type
  const page2Content = isArchitectural ? `
    <div class="sec"><div class="bar"></div>Room / Facility Schedule</div>
    <table>
      <thead>
        <tr>
          <th style="width:5%">#</th>
          <th style="width:35%">Facility / Space</th>
          <th style="width:8%">Qty</th>
          <th style="width:22%">Dimensions</th>
          <th style="width:15%">Floor Area</th>
          <th style="width:15%">Category</th>
        </tr>
      </thead>
      <tbody>${compRows}</tbody>
    </table>

    <div class="sub-sec">Area Calculation Summary</div>
    <table>
      <thead>
        <tr>
          <th style="width:5%">#</th>
          <th style="width:35%">Facility / Space</th>
          <th style="width:10%">Qty</th>
          <th style="width:20%">Dimension</th>
          <th style="width:30%">Calculated Area</th>
        </tr>
      </thead>
      <tbody>${areaRows}
        <tr class="total-row">
          <td colspan="4" class="r b">Total Built-up / Covered Area</td>
          <td class="r mono b accent">${totalArea.toFixed(1)} m²</td>
        </tr>
      </tbody>
    </table>
  ` : `
    <div class="sec"><div class="bar"></div>Extracted Components</div>
    <table>
      <thead>
        <tr>
          <th style="width:20%">Component</th>
          <th style="width:10%">Type</th>
          <th style="width:14%">Profile</th>
          <th style="width:6%">Qty</th>
          <th style="width:18%">Material / Grade</th>
          <th style="width:32%">Dimensions</th>
        </tr>
      </thead>
      <tbody>${compRows}</tbody>
    </table>

    ${steelItems.length > 0 ? `
      <div class="sub-sec">Steel Members — Weight Calculation</div>
      <table>
        <thead>
          <tr>
            <th style="width:24%">Component</th>
            <th style="width:16%">Profile</th>
            <th style="width:8%">Qty</th>
            <th style="width:14%">Length (m)</th>
            <th style="width:16%">Wt/m (kg)</th>
            <th style="width:22%">Total Weight (kg)</th>
          </tr>
        </thead>
        <tbody>${steelRows}</tbody>
      </table>
    ` : ''}

    ${concreteItems.length > 0 ? `
      <div class="sub-sec">Concrete Members — Volume Calculation</div>
      <table>
        <thead>
          <tr>
            <th style="width:30%">Component</th>
            <th style="width:10%">Qty</th>
            <th style="width:18%">Length (m)</th>
            <th style="width:22%">Volume (m³)</th>
            <th style="width:20%">Area (m²)</th>
          </tr>
        </thead>
        <tbody>${concreteRows}</tbody>
      </table>
    ` : ''}
  `;

  // Page 3 summary cards differ
  const summaryCards = isArchitectural ? `
    <div class="cards">
      <div class="card c-area">
        <div class="card-icon">📐</div>
        <div class="card-label">Total Built-up Area</div>
        <div class="card-val">${totalArea.toFixed(0)} <span>m²</span></div>
        <div class="card-sub">${(totalArea * 10.764).toFixed(0)} sq.ft</div>
      </div>
      <div class="card c-comp">
        <div class="card-icon">🏢</div>
        <div class="card-label">Facilities / Spaces</div>
        <div class="card-val">${summary.total_components}</div>
        <div class="card-sub">${extraction.components.length} unique types</div>
      </div>
      <div class="card c-steel">
        <div class="card-icon">🏗️</div>
        <div class="card-label">Drawing Type</div>
        <div class="card-val" style="font-size:14px">${extraction.drawing_type}</div>
      </div>
      <div class="card c-conc">
        <div class="card-icon">📊</div>
        <div class="card-label">AI Confidence</div>
        <div class="card-val">${(extraction.confidence * 100).toFixed(0)}<span>%</span></div>
      </div>
    </div>
  ` : `
    <div class="cards">
      <div class="card c-steel">
        <div class="card-icon">🔩</div>
        <div class="card-label">Total Steel Weight</div>
        <div class="card-val">${summary.total_steel_weight_kg.toLocaleString()} <span>kg</span></div>
        <div class="card-sub">${summary.total_steel_weight_tonnes} tonnes</div>
      </div>
      <div class="card c-conc">
        <div class="card-icon">🧱</div>
        <div class="card-label">Total Concrete Volume</div>
        <div class="card-val">${summary.total_concrete_volume_m3} <span>m³</span></div>
      </div>
      <div class="card c-area">
        <div class="card-icon">📐</div>
        <div class="card-label">Total Surface Area</div>
        <div class="card-val">${summary.total_surface_area_m2} <span>m²</span></div>
      </div>
      <div class="card c-comp">
        <div class="card-icon">🔢</div>
        <div class="card-label">Total Components</div>
        <div class="card-val">${summary.total_components}</div>
      </div>
    </div>
  `;

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
@page { size: A4; margin: 0; }
* { margin: 0; padding: 0; box-sizing: border-box; }
body { font-family: -apple-system, 'Helvetica Neue', Arial, sans-serif; font-size: 9px; color: #1a1a2e; -webkit-print-color-adjust: exact; print-color-adjust: exact; }

/* ============ PAGE 1: COVER ============ */
.p1 {
  width: 210mm; height: 297mm;
  background: #0c0c1d;
  position: relative; overflow: hidden;
  page-break-after: always;
}
.p1::before { content: ''; position: absolute; top: -200px; right: -150px; width: 500px; height: 500px; background: radial-gradient(circle, rgba(99,102,241,0.12), transparent 65%); border-radius: 50%; }
.p1::after { content: ''; position: absolute; bottom: -150px; left: -100px; width: 400px; height: 400px; background: radial-gradient(circle, rgba(139,92,246,0.08), transparent 65%); border-radius: 50%; }

.p1-top { position: absolute; top: 0; left: 0; right: 0; padding: 28px 40px; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid rgba(255,255,255,0.06); z-index: 1; }
.p1-logo { font-size: 20px; font-weight: 800; color: #a5b4fc; }
.p1-badge { font-size: 8px; color: rgba(255,255,255,0.3); border: 1px solid rgba(255,255,255,0.1); padding: 4px 12px; border-radius: 20px; letter-spacing: 1px; text-transform: uppercase; }

.p1-center { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -55%); text-align: center; z-index: 1; width: 75%; }
.p1-title { font-size: 52px; font-weight: 900; color: #c4b5fd; letter-spacing: -1px; margin-bottom: 6px; }
.p1-sub { font-size: 11px; color: rgba(255,255,255,0.4); letter-spacing: 5px; text-transform: uppercase; margin-bottom: 40px; }
.p1-line { width: 50px; height: 2px; background: linear-gradient(90deg, #818cf8, #c084fc); margin: 0 auto 40px; border-radius: 1px; }
.p1-type { font-size: 18px; font-weight: 600; color: rgba(255,255,255,0.85); margin-bottom: 6px; }
.p1-type-sub { font-size: 10px; color: rgba(255,255,255,0.35); letter-spacing: 1px; text-transform: uppercase; margin-bottom: 36px; }

.p1-grid { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 1px; background: rgba(255,255,255,0.06); border-radius: 10px; overflow: hidden; margin-top: 10px; }
.p1-cell { background: rgba(255,255,255,0.03); padding: 16px 20px; text-align: center; }
.p1-cell-label { font-size: 7px; color: rgba(255,255,255,0.3); text-transform: uppercase; letter-spacing: 1.5px; margin-bottom: 4px; }
.p1-cell-val { font-size: 16px; font-weight: 700; color: rgba(255,255,255,0.9); }
.p1-cell-val.mono { font-family: 'SF Mono', Consolas, monospace; font-size: 10px; }

.p1-conf { margin-top: 20px; padding: 0 40px; }
.p1-conf-label { font-size: 8px; color: rgba(255,255,255,0.3); text-transform: uppercase; letter-spacing: 1px; margin-bottom: 6px; text-align: center; }
.p1-conf-bar { width: 100%; height: 4px; background: rgba(255,255,255,0.06); border-radius: 2px; overflow: hidden; }
.p1-conf-fill { height: 100%; border-radius: 2px; background: linear-gradient(90deg, #818cf8, #34d399); }

.p1-bottom { position: absolute; bottom: 0; left: 0; right: 0; padding: 20px 40px; display: flex; justify-content: space-between; align-items: center; border-top: 1px solid rgba(255,255,255,0.06); z-index: 1; }
.p1-bottom-text { font-size: 7px; color: rgba(255,255,255,0.2); letter-spacing: 0.5px; }

/* ============ CONTENT PAGES ============ */
.p2, .p3 { width: 210mm; height: 297mm; padding: 28px 32px; position: relative; background: #fff; }
.p2 { page-break-after: always; }

.hdr { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #eef2ff; padding-bottom: 10px; margin-bottom: 18px; }
.hdr-logo { font-size: 14px; font-weight: 800; color: #6366f1; }
.hdr-right { text-align: right; font-size: 7px; color: #94a3b8; line-height: 1.4; }

.sec { font-size: 12px; font-weight: 700; color: #0f172a; margin-bottom: 8px; display: flex; align-items: center; gap: 8px; }
.sec .bar { width: 3px; height: 14px; border-radius: 2px; background: linear-gradient(180deg, #6366f1, #a855f7); }

.sub-sec { font-size: 9px; font-weight: 600; color: #475569; margin: 12px 0 6px; padding-left: 11px; border-left: 2px solid #e2e8f0; }

table { width: 100%; border-collapse: collapse; margin-bottom: 14px; }
thead th { background: #1e293b; color: #e2e8f0; font-size: 7px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; padding: 5px 5px; text-align: left; white-space: nowrap; }
thead th:first-child { border-radius: 4px 0 0 0; }
thead th:last-child { border-radius: 0 4px 0 0; }
tbody td { padding: 4px 5px; font-size: 8px; border-bottom: 1px solid #f1f5f9; }
tr.s td { background: #f8fafc; }
.total-row td { background: #eef2ff; border-top: 2px solid #c7d2fe; padding: 6px 5px; }

.idx { color: #94a3b8; text-align: center; width: 20px; }
.name { font-weight: 500; }
.mono { font-family: 'SF Mono', Consolas, monospace; }
.c { text-align: center; }
.r { text-align: right; }
.b { font-weight: 700; }
.dim { font-size: 7px; color: #64748b; }
.accent { color: #4f46e5; }
.green { color: #059669; }
.small { font-size: 7px; color: #64748b; }

.t { display: inline-block; padding: 1px 5px; border-radius: 8px; font-size: 6px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.3px; }
.t-beam { background: #dbeafe; color: #1e40af; }
.t-column { background: #fce7f3; color: #9d174d; }
.t-slab { background: #d1fae5; color: #065f46; }
.t-footing { background: #fef3c7; color: #92400e; }
.t-staircase { background: #e0e7ff; color: #3730a3; }
.t-wall { background: #f3e8ff; color: #6d28d9; }
.t-other { background: #f1f5f9; color: #475569; }

.foot { position: absolute; bottom: 16px; left: 32px; right: 32px; display: flex; justify-content: space-between; font-size: 6px; color: #cbd5e1; border-top: 1px solid #f1f5f9; padding-top: 6px; }
.foot-b { font-weight: 700; color: #6366f1; }

/* ============ SUMMARY CARDS ============ */
.cards { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 18px; }
.card { border-radius: 10px; padding: 16px; }
.card-icon { font-size: 18px; margin-bottom: 4px; }
.card-label { font-size: 7px; text-transform: uppercase; letter-spacing: 1.5px; color: #64748b; margin-bottom: 2px; }
.card-val { font-size: 24px; font-weight: 800; color: #0f172a; line-height: 1.1; }
.card-val span { font-size: 11px; font-weight: 400; color: #94a3b8; }
.card-sub { font-size: 9px; color: #94a3b8; margin-top: 2px; }
.c-steel { background: linear-gradient(135deg, #eef2ff, #e0e7ff); border: 1px solid #c7d2fe; }
.c-conc { background: linear-gradient(135deg, #ecfdf5, #d1fae5); border: 1px solid #a7f3d0; }
.c-area { background: linear-gradient(135deg, #faf5ff, #f3e8ff); border: 1px solid #e9d5ff; }
.c-comp { background: linear-gradient(135deg, #fff7ed, #ffedd5); border: 1px solid #fed7aa; }

.wn { background: #fffbeb; border: 1px solid #fde68a; border-radius: 5px; padding: 6px 10px; margin-bottom: 5px; font-size: 8px; color: #78350f; }
.notes-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 10px 14px; }
.notes-box li { padding: 2px 0; font-size: 8px; color: #475569; margin-left: 12px; }

.mat-section { margin-bottom: 16px; }
.mat-row { display: flex; gap: 8px; padding: 5px 8px; font-size: 8px; border-bottom: 1px solid #f1f5f9; }
.mat-row:nth-child(odd) { background: #fafafa; }
.mat-name { flex: 2; font-weight: 500; }
.mat-grade { flex: 1; font-family: monospace; color: #6366f1; font-weight: 600; }
.mat-spec { flex: 1; color: #64748b; }

.stamp { position: absolute; bottom: 60px; right: 32px; width: 120px; height: 120px; border: 2px solid #e2e8f0; border-radius: 50%; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; transform: rotate(-12deg); }
.stamp-title { font-size: 8px; font-weight: 700; color: #6366f1; text-transform: uppercase; letter-spacing: 1px; }
.stamp-sub { font-size: 6px; color: #94a3b8; margin-top: 2px; }
.stamp-check { font-size: 20px; margin-bottom: 4px; }
</style>
</head>
<body>

<!-- ============ PAGE 1 ============ -->
<div class="p1">
  <div class="p1-top">
    <div class="p1-logo">EAIC</div>
    <div class="p1-badge">${isArchitectural ? 'Architectural Analysis' : 'Calculation Report'}</div>
  </div>
  <div class="p1-center">
    <div class="p1-title">EAIC</div>
    <div class="p1-sub">Engineering AI Calculations</div>
    <div class="p1-line"></div>
    <div class="p1-type">${extraction.drawing_type}</div>
    <div class="p1-type-sub">Drawing Analysis Report</div>
    <div class="p1-grid">
      <div class="p1-cell">
        <div class="p1-cell-label">${isArchitectural ? 'Facilities' : 'Components'}</div>
        <div class="p1-cell-val">${extraction.components.length}</div>
      </div>
      <div class="p1-cell">
        <div class="p1-cell-label">${isArchitectural ? 'Total Area' : 'Materials'}</div>
        <div class="p1-cell-val">${isArchitectural ? totalArea.toFixed(0) + ' m²' : extraction.materials.length}</div>
      </div>
      <div class="p1-cell">
        <div class="p1-cell-label">Confidence</div>
        <div class="p1-cell-val">${(extraction.confidence * 100).toFixed(0)}%</div>
      </div>
    </div>
    <div class="p1-conf">
      <div class="p1-conf-label">AI Extraction Accuracy</div>
      <div class="p1-conf-bar">
        <div class="p1-conf-fill" style="width:${extraction.confidence * 100}%"></div>
      </div>
    </div>
  </div>
  <div class="p1-bottom">
    <div class="p1-bottom-text">Report ID: ${jobId}</div>
    <div class="p1-bottom-text">${dateOnly}</div>
    <div class="p1-bottom-text">Confidential</div>
  </div>
</div>

<!-- ============ PAGE 2 ============ -->
<div class="p2">
  <div class="hdr">
    <div class="hdr-logo">EAIC</div>
    <div class="hdr-right">${jobId}<br>${dateOnly}</div>
  </div>
  ${page2Content}
  <div class="foot">
    <span class="foot-b">EAIC — Engineering AI Calculations</span>
    <span>Page 2 of 3</span>
  </div>
</div>

<!-- ============ PAGE 3 ============ -->
<div class="p3">
  <div class="hdr">
    <div class="hdr-logo">EAIC</div>
    <div class="hdr-right">${jobId}<br>${dateOnly}</div>
  </div>

  <div class="sec"><div class="bar"></div>${isArchitectural ? 'Site Summary' : 'Material Summary'}</div>
  ${summaryCards}

  ${matsHTML ? `
    <div class="sec"><div class="bar"></div>${isArchitectural ? 'Building Types' : 'Material Specifications'}</div>
    <div class="mat-section">${matsHTML}</div>
  ` : ''}

  ${warnings.length > 0 ? `
    <div class="sec"><div class="bar"></div>Warnings</div>
    ${warnHTML}
  ` : ''}

  ${extraction.notes.length > 0 ? `
    <div class="sec" style="margin-top:8px"><div class="bar"></div>${isArchitectural ? 'Project Information' : 'Drawing Notes'}</div>
    <ul class="notes-box">${notesHTML}</ul>
  ` : ''}

  <div class="stamp">
    <div class="stamp-check">✓</div>
    <div class="stamp-title">AI Verified</div>
    <div class="stamp-sub">EAIC Report<br>${dateOnly}</div>
  </div>

  <div class="foot">
    <span class="foot-b">EAIC — Engineering AI Calculations</span>
    <span>Page 3 of 3</span>
  </div>
</div>

</body>
</html>`;
}

export async function generateReport(props: ReportProps): Promise<Buffer> {
  const html = buildHTML(props);

  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  const page = await browser.newPage();
  await page.setContent(html, { waitUntil: 'networkidle0' });

  const pdfBuffer = await page.pdf({
    format: 'A4',
    printBackground: true,
    margin: { top: '0', right: '0', bottom: '0', left: '0' },
  });

  await browser.close();

  return Buffer.from(pdfBuffer);
}
