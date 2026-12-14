/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import html2canvas from 'html2canvas-pro';
import { jsPDF } from 'jspdf';

export type PrintOrientation = 'landscape' | 'portrait';
export type PrintFontSize = 'sm' | 'md' | 'lg' | number;

/**
 * Universal browser print trigger with dynamic @page orientation and font scaling.
 */
export function triggerBrowserPrint(options?: {
  orientation?: PrintOrientation;
  fontSize?: PrintFontSize;
}) {
  const orientation = options?.orientation || 'landscape';
  const fontSize = options?.fontSize || 'md';
  const zoom = typeof fontSize === 'number'
    ? (fontSize / 100).toString()
    : (fontSize === 'sm' ? '0.88' : fontSize === 'lg' ? '1.14' : '1');

  let styleEl = document.getElementById('applet-dynamic-print-style') as HTMLStyleElement;
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = 'applet-dynamic-print-style';
    document.head.appendChild(styleEl);
  }
  styleEl.innerHTML = `
    @page { size: A4 ${orientation} !important; margin: 8mm !important; }
    @media print {
      body {
        zoom: ${zoom} !important;
      }
    }
  `;
  try {
    window.print();
  } catch (e) {
    console.warn('Print blocked by browser:', e);
  }
}

/**
 * Bulletproof file download helper for AI Studio / iframe sandbox environments.
 * Prevents premature blob revocation and handles cross-browser anchor dispatch.
 */
export function downloadBlob(blob: Blob, filename: string) {
  try {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.style.display = 'none';
    link.setAttribute('download', filename);

    // In modern browsers & iframes, anchor MUST be attached to DOM before .click()
    document.body.appendChild(link);
    link.click();

    // Do NOT revoke immediately! Delay revocation to let browser complete download queue
    setTimeout(() => {
      try {
        if (link.parentNode) {
          document.body.removeChild(link);
        }
        URL.revokeObjectURL(url);
      } catch {
        // ignore cleanup error
      }
    }, 2500);
  } catch (error) {
    console.error('downloadBlob failed:', error);
    // Secondary fallback: open data URL in new window/tab if possible
    try {
      const reader = new FileReader();
      reader.onload = () => {
        const a = document.createElement('a');
        a.href = reader.result as string;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        setTimeout(() => {
          if (a.parentNode) document.body.removeChild(a);
        }, 2500);
      };
      reader.readAsDataURL(blob);
    } catch {
      // final fallback
    }
  }
}

/**
 * Export CSV with UTF-8 BOM so Excel and spreadsheet apps display Thai text correctly.
 */
export function downloadCSV(csvContent: string, filename: string) {
  const contentWithBOM = csvContent.startsWith('\uFEFF') ? csvContent : '\uFEFF' + csvContent;
  const blob = new Blob([contentWithBOM], { type: 'text/csv;charset=utf-8;' });
  downloadBlob(blob, filename.endsWith('.csv') ? filename : `${filename}.csv`);
}

/**
 * Export JSON backup file.
 */
export function downloadJSON(data: unknown, filename: string) {
  const jsonStr = typeof data === 'string' ? data : JSON.stringify(data, null, 2);
  const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8;' });
  downloadBlob(blob, filename.endsWith('.json') ? filename : `${filename}.json`);
}

/**
 * Render an array of separate A4 page elements directly into a multi-page PDF.
 * Ensures zero sliced text or divided rows across page boundaries.
 */
export async function downloadPDFFromPages(
  pages: HTMLElement[],
  filename: string,
  options?: {
    orientation?: 'portrait' | 'landscape';
    format?: string;
    margin?: number;
  }
): Promise<boolean> {
  const cleanFilename = filename.endsWith('.pdf') ? filename : `${filename}.pdf`;
  const orientation = options?.orientation || 'portrait';
  const margin = options?.margin ?? 6;

  try {
    const pdf = new jsPDF({
      orientation,
      unit: 'mm',
      format: options?.format || 'a4'
    });

    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();
    const targetWidth = pdfWidth - (margin * 2);

    for (let i = 0; i < pages.length; i++) {
      if (i > 0) {
        pdf.addPage();
      }

      const pageEl = pages[i];
      const canvas = await html2canvas(pageEl, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff'
      });

      const imgData = canvas.toDataURL('image/jpeg', 0.98);
      const targetHeight = (canvas.height * targetWidth) / canvas.width;
      
      pdf.addImage(imgData, 'JPEG', margin, margin, targetWidth, targetHeight);
    }

    pdf.save(cleanFilename);
    return true;
  } catch (err) {
    console.error('Error generating PDF from pages:', err);
    return false;
  }
}

/**
 * Download a DOM element or HTML element as an actual .pdf file using html2canvas-pro and jsPDF.
 * html2canvas-pro natively supports modern CSS color functions including OKLCH from Tailwind CSS v4.
 * Features a Smart Boundary Slicer to avoid cutting rows or cards in half across page transitions.
 */
export async function downloadPDFFromElement(
  element: HTMLElement,
  filename: string,
  options?: {
    orientation?: 'portrait' | 'landscape';
    format?: string;
    margin?: number | [number, number, number, number];
  }
): Promise<boolean> {
  const cleanFilename = filename.endsWith('.pdf') ? filename : `${filename}.pdf`;

  try {
    const canvas = await html2canvas(element, {
      scale: 2,
      useCORS: true,
      logging: false,
      backgroundColor: '#ffffff'
    });

    const orientation = options?.orientation || 'portrait';
    const pdf = new jsPDF({
      orientation,
      unit: 'mm',
      format: options?.format || 'a4'
    });

    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();

    // Standard margins (default 6mm)
    const margin = typeof options?.margin === 'number' 
      ? options.margin 
      : (Array.isArray(options?.margin) ? options.margin[0] : 6);
    const contentWidth = pdfWidth - (margin * 2);
    const contentHeight = (canvas.height * contentWidth) / canvas.width;

    const printablePageHeight = pdfHeight - (margin * 2);

    if (contentHeight <= printablePageHeight) {
      // Single page document
      const imgData = canvas.toDataURL('image/jpeg', 0.98);
      pdf.addImage(imgData, 'JPEG', margin, margin, contentWidth, contentHeight);
    } else {
      // Smart Boundary Detection: Scan for candidate safe split points (bottoms of tr, cards, boxes)
      const containerRect = element.getBoundingClientRect();
      const children = Array.from(element.querySelectorAll('tr, .p-6, .border, .rounded-2xl, div[class*="rounded"]'));
      const domScale = canvas.width / (containerRect.width || 1);
      
      const safeSplitYList: number[] = [];
      children.forEach(child => {
        const r = child.getBoundingClientRect();
        const bottomInCanvas = (r.bottom - containerRect.top) * domScale;
        if (bottomInCanvas > 0) {
          safeSplitYList.push(bottomInCanvas);
        }
      });
      safeSplitYList.sort((a, b) => a - b);

      // Multi-page document: slice canvas page by page at safe boundaries
      let currentSourceY = 0;
      const maxPageCanvasHeight = (printablePageHeight * canvas.width) / contentWidth;
      let pageNum = 0;

      while (currentSourceY < canvas.height - 5) {
        if (pageNum > 0) {
          pdf.addPage();
        }

        const remainingHeight = canvas.height - currentSourceY;
        let sliceHeight = Math.min(maxPageCanvasHeight, remainingHeight);

        // If this slice doesn't reach the end of the canvas, find the best boundary before maxPageCanvasHeight
        if (remainingHeight > maxPageCanvasHeight) {
          const targetCanvasY = currentSourceY + maxPageCanvasHeight;
          const candidateBreaks = safeSplitYList.filter(
            y => y > currentSourceY + (maxPageCanvasHeight * 0.55) && y <= targetCanvasY - 5
          );
          if (candidateBreaks.length > 0) {
            const chosenBreakY = candidateBreaks[candidateBreaks.length - 1];
            sliceHeight = chosenBreakY - currentSourceY;
          }
        }

        const pageCanvas = document.createElement('canvas');
        pageCanvas.width = canvas.width;
        pageCanvas.height = sliceHeight;

        const ctx = pageCanvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, pageCanvas.width, sliceHeight);
          ctx.drawImage(
            canvas,
            0,
            currentSourceY,
            canvas.width,
            sliceHeight,
            0,
            0,
            canvas.width,
            sliceHeight
          );

          const pageImgData = pageCanvas.toDataURL('image/jpeg', 0.98);
          const pageRenderHeight = (sliceHeight * contentWidth) / canvas.width;
          pdf.addImage(pageImgData, 'JPEG', margin, margin, contentWidth, pageRenderHeight);
        }

        currentSourceY += sliceHeight;
        pageNum++;
      }
    }

    pdf.save(cleanFilename);
    return true;
  } catch (err) {
    console.error('Error generating PDF with html2canvas-pro & jsPDF:', err);
  }

  // Graceful Fallback if canvas rendering had an issue
  try {
    const fullHtml = `<!DOCTYPE html>
<html lang="th">
<head>
  <meta charset="UTF-8">
  <title>${cleanFilename.replace('.pdf', '')}</title>
  <link href="https://fonts.googleapis.com/css2?family=Kanit:wght@300;400;500;600;700;800;900&display=swap" rel="stylesheet">
  <style>
    body { font-family: 'Kanit', sans-serif; background: #fff; color: #000; margin: 20px; }
    @media print { body { margin: 0; } }
  </style>
</head>
<body>
  ${element.outerHTML}
  <script>window.onload = function() { window.print(); };</script>
</body>
</html>`;
    const blob = new Blob([fullHtml], { type: 'text/html;charset=utf-8;' });
    downloadBlob(blob, cleanFilename.replace('.pdf', '_Printable.html'));
    return true;
  } catch (fallbackErr) {
    console.error('Fallback printable download failed:', fallbackErr);
    return false;
  }
}

/**
 * Generate and download a dedicated multi-page PDF for All Players Summary Table.
 * Uses discrete A4 Landscape pages with repeated headers so names and rows are never cut in half.
 */
export async function downloadSummaryReportPDF(params: {
  tournamentName: string;
  gameCount: number;
  teamsCount: number;
  players: Array<{
    name: string;
    teamName: string;
    gender: string;
    games: number[];
    strikes: number;
    totalScore: number;
    maxGameScore: number;
    avgScore: number;
    awards?: string;
  }>;
  orientation?: PrintOrientation;
  fontSize?: PrintFontSize;
}): Promise<boolean> {
  const {
    tournamentName,
    gameCount,
    teamsCount,
    players,
    orientation = 'landscape',
    fontSize = 'md'
  } = params;

  const dateStr = new Date().toLocaleDateString('th-TH', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  const totalTournamentGames = players.length * gameCount;
  const totalScoreSum = players.reduce((sum, p) => sum + p.totalScore, 0);
  const totalStrikes = players.reduce((sum, p) => sum + (p.strikes || 0), 0);
  const overallAvg = players.length > 0 ? (totalScoreSum / Math.max(1, totalTournamentGames)).toFixed(1) : '0';

  const isLandscape = orientation === 'landscape';
  const scale = typeof fontSize === 'number'
    ? fontSize / 100
    : (fontSize === 'sm' ? 0.9 : fontSize === 'lg' ? 1.15 : 1.0);

  const ROWS_PAGE_1 = Math.max(6, Math.round((isLandscape ? 14 : 20) / scale));
  const ROWS_PAGE_REST = Math.max(8, Math.round((isLandscape ? 16 : 24) / scale));

  const totalPages = players.length <= ROWS_PAGE_1
    ? 1
    : 1 + Math.ceil((players.length - ROWS_PAGE_1) / ROWS_PAGE_REST);

  const baseFontSizeNum = isLandscape ? 11 : 10.5;
  const tableFontSize = `${Math.round(baseFontSizeNum * scale * 10) / 10}px`;
  const rowHeight = `${Math.round(28 * scale)}px`;
  const cellPadding = `${Math.max(2, Math.round(4 * scale))}px ${Math.max(3, Math.round(5 * scale))}px`;

  const pageElements: HTMLElement[] = [];
  const offscreenWrapper = document.createElement('div');
  offscreenWrapper.style.position = 'fixed';
  offscreenWrapper.style.left = '0';
  offscreenWrapper.style.top = '0';
  offscreenWrapper.style.zIndex = '-9999';
  offscreenWrapper.style.pointerEvents = 'none';
  offscreenWrapper.style.opacity = '1';
  document.body.appendChild(offscreenWrapper);

  const renderTableHeader = () => `
    <tr style="background: #f1f5f9; border-top: 1px solid #94a3b8; border-bottom: 2px solid #0f172a; font-weight: 800; color: #1e293b; height: ${rowHeight}; font-size: ${tableFontSize};">
      <th style="padding: ${cellPadding}; text-align: center; width: 36px;">อันดับ</th>
      <th style="padding: ${cellPadding}; min-width: ${isLandscape ? '140px' : '110px'};">ชื่อผู้เล่น</th>
      <th style="padding: ${cellPadding}; min-width: ${isLandscape ? '120px' : '95px'};">ทีม</th>
      <th style="padding: ${cellPadding}; text-align: center; width: 40px;">เพศ</th>
      ${Array.from({ length: gameCount }).map((_, i) => `
        <th style="padding: ${cellPadding}; text-align: center; width: 38px;">G${i + 1}</th>
      `).join('')}
      <th style="padding: ${cellPadding}; text-align: center; width: 42px; color: #b45309;">Strike</th>
      <th style="padding: ${cellPadding}; text-align: center; width: 50px; font-weight: 900;">รวม</th>
      <th style="padding: ${cellPadding}; text-align: center; width: 42px;">MAX</th>
      <th style="padding: ${cellPadding}; text-align: center; width: 42px;">AVG</th>
      <th style="padding: ${cellPadding}; min-width: ${isLandscape ? '140px' : '100px'};">รางวัล</th>
    </tr>
  `;

  const renderPlayerRow = (p: typeof players[0], rank: number) => `
    <tr style="border-bottom: 1px solid #e2e8f0; height: ${rowHeight}; line-height: ${rowHeight}; font-size: ${tableFontSize}; ${rank % 2 === 0 ? 'background: #f8fafc;' : ''}">
      <td style="padding: ${cellPadding}; text-align: center; font-weight: ${rank <= 3 ? '900' : '600'}; color: ${rank === 1 ? '#b45309' : rank === 2 ? '#475569' : rank === 3 ? '#92400e' : '#334155'};">
        ${rank === 1 ? '🥇 1' : rank === 2 ? '🥈 2' : rank === 3 ? '🥉 3' : rank}
      </td>
      <td style="padding: ${cellPadding}; font-weight: 700; color: #0f172a; white-space: nowrap;">
        ${p.name}
      </td>
      <td style="padding: ${cellPadding}; color: #334155; white-space: nowrap;">
        ${p.teamName}
      </td>
      <td style="padding: ${cellPadding}; text-align: center; color: #64748b;">
        ${p.gender}
      </td>
      ${Array.from({ length: gameCount }).map((_, i) => `
        <td style="padding: ${cellPadding}; text-align: center; font-family: monospace; font-weight: 600; color: #334155;">
          ${p.games[i] ?? 0}
        </td>
      `).join('')}
      <td style="padding: ${cellPadding}; text-align: center; font-family: monospace; font-weight: 700; color: #b45309;">
        ${p.strikes || 0}
      </td>
      <td style="padding: ${cellPadding}; text-align: center; font-family: monospace; font-weight: 900; font-size: ${isLandscape ? '12px' : '11px'}; color: #1e1b4b; background: #f1f5f9;">
        ${p.totalScore}
      </td>
      <td style="padding: ${cellPadding}; text-align: center; font-family: monospace; font-weight: 600; color: #0284c7;">
        ${p.maxGameScore}
      </td>
      <td style="padding: ${cellPadding}; text-align: center; font-family: monospace; font-weight: 600; color: #4338ca;">
        ${p.avgScore}
      </td>
      <td style="padding: ${cellPadding}; font-size: ${isLandscape ? '10px' : '9px'}; color: #047857; font-weight: 600;">
        ${p.awards || '-'}
      </td>
    </tr>
  `;

  for (let page = 0; page < totalPages; page++) {
    const pageEl = document.createElement('div');
    pageEl.style.width = isLandscape ? '1120px' : '850px';
    pageEl.style.minHeight = isLandscape ? '780px' : '1180px';
    pageEl.style.maxHeight = isLandscape ? '795px' : '1195px';
    pageEl.style.padding = isLandscape ? '20px 24px' : '22px 24px';
    pageEl.style.backgroundColor = '#ffffff';
    pageEl.style.color = '#0f172a';
    pageEl.style.fontFamily = "'Kanit', sans-serif";
    pageEl.style.boxSizing = 'border-box';
    pageEl.style.display = 'flex';
    pageEl.style.flexDirection = 'column';
    pageEl.style.justifyContent = 'space-between';

    const startIdx = page === 0 ? 0 : ROWS_PAGE_1 + (page - 1) * ROWS_PAGE_REST;
    const endIdx = page === 0 ? ROWS_PAGE_1 : startIdx + ROWS_PAGE_REST;
    const currentSlice = players.slice(startIdx, endIdx);

    let topHtml = '';

    if (page === 0) {
      topHtml = `
        <div>
          <div style="border-bottom: 2px solid #0f172a; padding-bottom: 8px; margin-bottom: 10px;">
            <div style="font-size: 11px; font-weight: 900; text-transform: uppercase; letter-spacing: 2px; color: #3730a3;">
              SF STRIKE BOWL PATTAYA
            </div>
            <h1 style="font-size: 19px; font-weight: 900; color: #020617; margin: 3px 0;">
              ${tournamentName || 'SF STRIKE BOWL PATTAYA CHAMPIONSHIP'}
            </h1>
            <div style="font-size: 12px; font-weight: 700; color: #334155;">
              รายงานสรุปคะแนนผู้เข้าแข่งขันทุกคน (All Players Tournament Score Summary)
            </div>
            <div style="font-size: 10px; color: #64748b; margin-top: 3px;">
              พิมพ์เมื่อ: ${dateStr} • ผู้เข้าแข่งขันทั้งหมด: ${players.length} คน • จำนวนทีม: ${teamsCount} ทีม • แข่งขันคนละ: ${gameCount} เกม (รวมทั้งหมด ${totalTournamentGames} เกม)
            </div>
          </div>

          <!-- Stats Highlight Box -->
          <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 10px; font-size: 11px;">
            <div style="border: 1px solid #cbd5e1; border-radius: 8px; padding: 6px 10px; background: #f8fafc;">
              <span style="color: #64748b; display: block; font-size: 10px;">ผู้เข้าแข่งขันทั้งหมด</span>
              <strong style="font-size: 15px; color: #0f172a;">${players.length} คน</strong>
            </div>
            <div style="border: 1px solid #cbd5e1; border-radius: 8px; padding: 6px 10px; background: #f8fafc;">
              <span style="color: #64748b; display: block; font-size: 10px;">จำนวนเกมทัวร์นาเมนต์</span>
              <strong style="font-size: 15px; color: #0284c7;">${totalTournamentGames} เกม</strong>
            </div>
            <div style="border: 1px solid #cbd5e1; border-radius: 8px; padding: 6px 10px; background: #f8fafc;">
              <span style="color: #64748b; display: block; font-size: 10px;">คะแนนรวมทั้งรายการ</span>
              <strong style="font-size: 15px; color: #4f46e5;">${totalScoreSum.toLocaleString()} แต้ม</strong>
            </div>
            <div style="border: 1px solid #cbd5e1; border-radius: 8px; padding: 6px 10px; background: #f8fafc;">
              <span style="color: #64748b; display: block; font-size: 10px;">สไตรค์รวมทั้งหมด</span>
              <strong style="font-size: 15px; color: #d97706;">${totalStrikes} ครั้ง (เฉลี่ย ${overallAvg}/เกม)</strong>
            </div>
          </div>

          <!-- Table -->
          <table style="width: 100%; border-collapse: collapse; font-size: ${tableFontSize}; text-align: left;">
            <thead>
              ${renderTableHeader()}
            </thead>
            <tbody>
              ${currentSlice.map((p, i) => renderPlayerRow(p, startIdx + i + 1)).join('')}
            </tbody>
          </table>
        </div>
      `;
    } else {
      topHtml = `
        <div>
          <div style="border-bottom: 2px solid #0f172a; padding-bottom: 8px; margin-bottom: 12px; display: flex; justify-content: space-between; align-items: flex-end;">
            <div>
              <div style="font-size: 10px; font-weight: 900; text-transform: uppercase; letter-spacing: 1.5px; color: #3730a3;">
                SF STRIKE BOWL PATTAYA
              </div>
              <h2 style="font-size: 16px; font-weight: 900; color: #020617; margin: 2px 0;">
                ${tournamentName || 'SF STRIKE BOWL PATTAYA CHAMPIONSHIP'}
              </h2>
              <div style="font-size: 11px; font-weight: 700; color: #475569;">
                รายงานสรุปคะแนนผู้เข้าแข่งขันทุกคน (หน้า ${page + 1} ต่อจากหน้า ${page})
              </div>
            </div>
            <div style="font-size: 10px; color: #64748b;">
              พิมพ์เมื่อ: ${dateStr}
            </div>
          </div>

          <!-- Table with repeated headers -->
          <table style="width: 100%; border-collapse: collapse; font-size: ${tableFontSize}; text-align: left;">
            <thead>
              ${renderTableHeader()}
            </thead>
            <tbody>
              ${currentSlice.map((p, i) => renderPlayerRow(p, startIdx + i + 1)).join('')}
            </tbody>
          </table>
        </div>
      `;
    }

    const bottomHtml = `
      <div style="margin-top: 14px; padding-top: 8px; border-top: 1px solid #cbd5e1; font-size: 10px; color: #64748b; display: flex; justify-content: space-between;">
        <span>SF STRIKE BOWL PATTAYA - Official Tournament Scoring System</span>
        <span style="font-weight: 800; color: #0f172a;">หน้า ${page + 1} จาก ${totalPages}</span>
      </div>
    `;

    pageEl.innerHTML = topHtml + bottomHtml;
    offscreenWrapper.appendChild(pageEl);
    pageElements.push(pageEl);
  }

  const filename = `${tournamentName ? tournamentName.replace(/\s+/g, '_') : 'SF_Strike_Bowl'}_All_Players_Summary_${orientation}_${new Date().toISOString().slice(0, 10)}.pdf`;

  const success = await downloadPDFFromPages(pageElements, filename, {
    orientation,
    format: 'a4',
    margin: 6
  });

  document.body.removeChild(offscreenWrapper);
  return success;
}

/**
 * Generate and download a dedicated multi-page PDF for Tournament Awards & Leaderboard.
 * Avoids breaking award cards in half by creating clean page containers.
 */
export async function downloadLeaderboardReportPDF(params: {
  tournamentName: string;
  awardRule: string;
  gameCount: number;
  awardWinners: {
    teamOverall?: { places: Array<{ placeLabel: string; item: any; score: number }> };
    seriesMale?: { places: Array<{ placeLabel: string; item: any; score: number }> };
    seriesFemale?: { places: Array<{ placeLabel: string; item: any; score: number }> };
    gameMale?: { places: Array<{ placeLabel: string; item: any; score: number }> };
    gameFemale?: { places: Array<{ placeLabel: string; item: any; score: number }> };
    booby?: {
      teamPlaces: Array<{ placeLabel: string; item: any; score: number; rankText?: string }>;
      playerPlaces: Array<{ placeLabel: string; item: any; score: number; rankText?: string }>;
    };
    topStrike?: { places: Array<{ placeLabel: string; item: any; score: number }> } | null;
  };
  orientation?: PrintOrientation;
  fontSize?: PrintFontSize;
  visibleAwards?: Record<string, boolean>;
  boobyDisplayMode?: 'both' | 'team' | 'player';
}): Promise<boolean> {
  const { 
    tournamentName, 
    awardRule, 
    gameCount, 
    awardWinners,
    orientation = 'portrait',
    fontSize = 'md',
    visibleAwards,
    boobyDisplayMode = 'both'
  } = params;

  const dateStr = new Date().toLocaleDateString('th-TH', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  const isLandscape = orientation === 'landscape';
  const scale = typeof fontSize === 'number'
    ? fontSize / 100
    : (fontSize === 'sm' ? 0.9 : fontSize === 'lg' ? 1.15 : 1.0);
  const tableFontSize = `${Math.round(11 * scale * 10) / 10}px`;
  const headerFontSize = `${Math.round(20 * scale)}px`;

  const renderAwardSection = (title: string, icon: string, places: Array<{ placeLabel: string; item: any; score: number; rankText?: string }>, unit: string, isTeam: boolean) => {
    if (!places || places.length === 0) return '';
    return `
      <div style="margin-bottom: ${isLandscape ? '8px' : '12px'}; border: 1px solid #cbd5e1; border-radius: 8px; overflow: hidden; page-break-inside: avoid; background: #ffffff;">
        <div style="background: #f1f5f9; padding: 5px 10px; border-bottom: 1px solid #cbd5e1; font-weight: 800; font-size: ${tableFontSize}; color: #1e293b; display: flex; align-items: center; gap: 6px;">
          <span>${icon}</span>
          <span>${title}</span>
        </div>
        <table style="width: 100%; border-collapse: collapse; font-size: ${tableFontSize};">
          <tbody>
            ${places.map((p, idx) => `
              <tr style="border-bottom: 1px solid #f1f5f9; ${idx === 0 ? 'background: #fffbeb;' : ''}">
                <td style="padding: 4px 10px; width: ${isLandscape ? '130px' : '145px'}; font-weight: 800; color: ${idx === 0 ? '#b45309' : '#475569'};">
                  ${p.placeLabel}
                </td>
                <td style="padding: 4px 10px; font-weight: 700; color: #0f172a;">
                  ${p.item.name}
                  ${!isTeam && p.item.teamName ? `<span style="font-size: 9px; font-weight: 400; color: #64748b; margin-left: 6px;">(ทีม: ${p.item.teamName})</span>` : ''}
                  ${p.rankText ? `<div style="font-size: 9px; font-weight: 500; color: #7e22ce; margin-top: 1px;">${p.rankText}</div>` : ''}
                </td>
                <td style="padding: 4px 10px; text-align: right; font-family: monospace; font-weight: 900; color: #3730a3;">
                  ${p.score.toLocaleString()} <span style="font-size: 9px; font-weight: 600; color: #64748b;">${unit}</span>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  };

  const isVisible = (key: string) => !visibleAwards || visibleAwards[key] !== false;

  const sections: string[] = [];
  if (isVisible('teamOverall') && awardWinners.teamOverall?.places?.length) {
    sections.push(renderAwardSection('รางวัลทีมคะแนนรวมสูงสุด (Team Series Championship)', '🏆', awardWinners.teamOverall.places, 'แต้มรวม', true));
  }
  if (isVisible('seriesMale') && awardWinners.seriesMale?.places?.length) {
    sections.push(renderAwardSection('รางวัลบุคคลเกมรวมชายสูงสุด (Men Series Championship)', '🥇', awardWinners.seriesMale.places, 'แต้มรวม', false));
  }
  if (isVisible('seriesFemale') && awardWinners.seriesFemale?.places?.length) {
    sections.push(renderAwardSection('รางวัลบุคคลเกมรวมหญิงสูงสุด (Women Series Championship)', '🥇', awardWinners.seriesFemale.places, 'แต้มรวม', false));
  }
  if (isVisible('gameMale') && awardWinners.gameMale?.places?.length) {
    sections.push(renderAwardSection('รางวัลบุคคลเกมเดี่ยวชายสูงสุด (Men High Game)', '⚡', awardWinners.gameMale.places, 'แต้มเดี่ยว', false));
  }
  if (isVisible('gameFemale') && awardWinners.gameFemale?.places?.length) {
    sections.push(renderAwardSection('รางวัลบุคคลเกมเดี่ยวหญิงสูงสุด (Women High Game)', '⚡', awardWinners.gameFemale.places, 'แต้มเดี่ยว', false));
  }
  if (isVisible('topStrike') && awardWinners.topStrike?.places?.length) {
    sections.push(renderAwardSection('รางวัลสไตรค์สูงสุด (Top Strike Award)', '🔥', awardWinners.topStrike.places, 'ครั้ง', false));
  }
  if (isVisible('booby') && (boobyDisplayMode === 'both' || boobyDisplayMode === 'team') && awardWinners.booby?.teamPlaces?.length) {
    sections.push(renderAwardSection('รางวัลบู้บี้ทีม (Booby Team Award - รองบ๊วย)', '🎁', awardWinners.booby.teamPlaces, 'แต้มรวม', true));
  }
  if (isVisible('booby') && (boobyDisplayMode === 'both' || boobyDisplayMode === 'player') && awardWinners.booby?.playerPlaces?.length) {
    sections.push(renderAwardSection('รางวัลบู้บี้บุคคล (Booby Individual Award - รองบ๊วย)', '🎁', awardWinners.booby.playerPlaces, 'แต้มรวม', false));
  }

  // Number of sections per page depending on orientation
  const SECTIONS_PER_PAGE = isLandscape ? 6 : 4;
  const totalPages = Math.max(1, Math.ceil(sections.length / SECTIONS_PER_PAGE));

  const pageElements: HTMLElement[] = [];
  const offscreenWrapper = document.createElement('div');
  offscreenWrapper.style.position = 'fixed';
  offscreenWrapper.style.left = '0';
  offscreenWrapper.style.top = '0';
  offscreenWrapper.style.zIndex = '-9999';
  offscreenWrapper.style.pointerEvents = 'none';
  offscreenWrapper.style.opacity = '1';
  document.body.appendChild(offscreenWrapper);

  for (let page = 0; page < totalPages; page++) {
    const pageEl = document.createElement('div');
    pageEl.style.width = isLandscape ? '1120px' : '850px';
    pageEl.style.minHeight = isLandscape ? '780px' : '1180px';
    pageEl.style.maxHeight = isLandscape ? '790px' : '1200px';
    pageEl.style.padding = isLandscape ? '18px 24px' : '24px';
    pageEl.style.backgroundColor = '#ffffff';
    pageEl.style.color = '#0f172a';
    pageEl.style.fontFamily = "'Kanit', sans-serif";
    pageEl.style.boxSizing = 'border-box';
    pageEl.style.display = 'flex';
    pageEl.style.flexDirection = 'column';
    pageEl.style.justifyContent = 'space-between';

    const currentSections = sections.slice(page * SECTIONS_PER_PAGE, (page + 1) * SECTIONS_PER_PAGE);

    const headerHtml = page === 0 ? `
      <div style="border-bottom: 2px solid #0f172a; padding-bottom: ${isLandscape ? '8px' : '12px'}; margin-bottom: ${isLandscape ? '10px' : '16px'};">
        <div style="font-size: 10px; font-weight: 900; text-transform: uppercase; letter-spacing: 2px; color: #3730a3;">
          SF STRIKE BOWL PATTAYA
        </div>
        <h1 style="font-size: ${headerFontSize}; font-weight: 900; color: #020617; margin: 3px 0;">
          ${tournamentName || 'SF STRIKE BOWL PATTAYA CHAMPIONSHIP'}
        </h1>
        <div style="font-size: 12px; font-weight: 700; color: #334155;">
          รายงานสรุปอันดับและผลรางวัลชนะเลิศ (Official Tournament Awards Report)
        </div>
        <div style="font-size: 10px; color: #64748b; margin-top: 3px;">
          พิมพ์เมื่อ: ${dateStr} • กติกาการรับรางวัล: ${awardRule === 'strict-one' ? 'รับได้คนละ 1 รางวัลสูงสุด' : 'รับได้หลายรางวัล'} • แข่งขันคนละ ${gameCount} เกม • กระดาษ A4 ${isLandscape ? 'แนวนอน' : 'แนวตั้ง'}
        </div>
      </div>
    ` : `
      <div style="border-bottom: 2px solid #0f172a; padding-bottom: 6px; margin-bottom: 10px; display: flex; justify-content: space-between; align-items: flex-end;">
        <div>
          <div style="font-size: 10px; font-weight: 900; text-transform: uppercase; letter-spacing: 1.5px; color: #3730a3;">
            SF STRIKE BOWL PATTAYA
          </div>
          <h2 style="font-size: 15px; font-weight: 900; color: #020617; margin: 2px 0;">
            ${tournamentName || 'SF STRIKE BOWL PATTAYA CHAMPIONSHIP'}
          </h2>
          <div style="font-size: 11px; font-weight: 700; color: #475569;">
            รายงานสรุปอันดับและผลรางวัลชนะเลิศ (หน้า ${page + 1} ต่อจากหน้า ${page})
          </div>
        </div>
        <div style="font-size: 10px; color: #64748b;">
          พิมพ์เมื่อ: ${dateStr}
        </div>
      </div>
    `;

    const isLastPage = page === totalPages - 1;
    const signaturesHtml = isLastPage ? `
      <div style="margin-top: ${isLandscape ? '10px' : '18px'}; padding-top: 8px; border-top: 1px dashed #cbd5e1; display: grid; grid-template-columns: 1fr 1fr; gap: 24px; font-size: 10px; color: #475569;">
        <div style="text-align: center; padding-top: ${isLandscape ? '12px' : '20px'};">
          <div>ลงชื่อ ...........................................................</div>
          <div style="font-size: 9px; margin-top: 3px;">( กรรมการจัดการแข่งขัน )</div>
        </div>
        <div style="text-align: center; padding-top: ${isLandscape ? '12px' : '20px'};">
          <div>ลงชื่อ ...........................................................</div>
          <div style="font-size: 9px; margin-top: 3px;">( หัวหน้าผู้ตัดสินประจำทัวร์นาเมนต์ )</div>
        </div>
      </div>
    ` : '';

    const footerHtml = `
      <div style="margin-top: ${isLandscape ? '8px' : '14px'}; padding-top: 6px; border-top: 1px solid #cbd5e1; font-size: 9px; color: #64748b; display: flex; justify-content: space-between;">
        <span>SF STRIKE BOWL PATTAYA - Official Tournament Scoring System</span>
        <span style="font-weight: 800; color: #0f172a;">หน้า ${page + 1} จาก ${totalPages}</span>
      </div>
    `;

    pageEl.innerHTML = `
      <div>
        ${headerHtml}
        <div style="display: grid; grid-template-columns: ${isLandscape ? '1fr 1fr' : '1fr'}; gap: ${isLandscape ? '10px' : '8px'};">
          ${currentSections.join('')}
        </div>
        ${signaturesHtml}
      </div>
      ${footerHtml}
    `;

    offscreenWrapper.appendChild(pageEl);
    pageElements.push(pageEl);
  }

  const filename = `${tournamentName ? tournamentName.replace(/\s+/g, '_') : 'SF_Strike_Bowl'}_Awards_Leaderboard_${orientation}_${new Date().toISOString().slice(0, 10)}.pdf`;

  const success = await downloadPDFFromPages(pageElements, filename, {
    orientation,
    format: 'a4',
    margin: 6
  });

  document.body.removeChild(offscreenWrapper);
  return success;
}

/**
 * Generate and download PDF for Score Sheet Simulator.
 */
export async function downloadScoreSheetPDF(params: {
  mode: 'standard' | 'even-odd';
  evenOddBasis: 'pins-down' | 'pins-left';
  currentTotal: number;
  strikesCount: number;
  sparesCount: number;
  openFramesCount: number;
  cleanGamePercent: number;
  frames: Array<{
    frameNumber: number;
    rolls: (number | null)[];
    frameScore: number | null;
    runningTotal: number | null;
    explanation: string;
  }>;
  orientation?: PrintOrientation;
  fontSize?: PrintFontSize;
}): Promise<boolean> {
  const { 
    mode, 
    evenOddBasis, 
    currentTotal, 
    strikesCount, 
    sparesCount, 
    openFramesCount, 
    cleanGamePercent, 
    frames,
    orientation = 'landscape',
    fontSize = 'md'
  } = params;

  const dateStr = new Date().toLocaleDateString('th-TH', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  const isLandscape = orientation === 'landscape';
  const tableFontSize = fontSize === 'sm' ? '10px' : fontSize === 'lg' ? '12px' : '11px';
  const headerFontSize = fontSize === 'sm' ? '18px' : fontSize === 'lg' ? '22px' : '20px';

  const container = document.createElement('div');
  container.style.width = isLandscape ? '1100px' : '820px';
  container.style.padding = '24px';
  container.style.backgroundColor = '#ffffff';
  container.style.color = '#0f172a';
  container.style.fontFamily = "'Kanit', sans-serif";
  container.style.boxSizing = 'border-box';

  container.innerHTML = `
    <div style="border-bottom: 2px solid #0f172a; padding-bottom: 12px; margin-bottom: 16px;">
      <div style="font-size: 10px; font-weight: 900; text-transform: uppercase; letter-spacing: 2px; color: #3730a3;">
        SF STRIKE BOWL PATTAYA
      </div>
      <h1 style="font-size: ${headerFontSize}; font-weight: 900; color: #020617; margin: 4px 0;">
        ใบคะแนนจำลองโบว์ลิ่ง 10 เฟรม (Official Bowling Score Sheet)
      </h1>
      <div style="font-size: 12px; font-weight: 700; color: #334155;">
        รูปแบบกติกา: ${mode === 'standard' ? 'แบบมาตรฐาน (Standard 10-Pin)' : `แบบคู่สไตรค์ คี่สแปร์ (Even Strike / Odd Spare - ${evenOddBasis === 'pins-down' ? 'นับพินล้ม' : 'นับพินเหลือ'})`}
      </div>
      <div style="font-size: 10px; color: #64748b; margin-top: 4px;">
        พิมพ์เมื่อ: ${dateStr} • กระดาษ A4 ${isLandscape ? 'แนวนอน' : 'แนวตั้ง'}
      </div>
    </div>

    <!-- Quick Stats -->
    <div style="display: grid; grid-template-columns: repeat(5, 1fr); gap: 10px; margin-bottom: 18px; text-align: center;">
      <div style="border: 2px solid #3730a3; border-radius: 8px; padding: 8px; background: #eef2ff;">
        <span style="font-size: 9px; color: #4338ca; font-weight: 800; display: block;">คะแนนรวม (TOTAL)</span>
        <strong style="font-size: 22px; color: #1e1b4b; font-family: monospace;">${currentTotal}</strong>
      </div>
      <div style="border: 1px solid #cbd5e1; border-radius: 8px; padding: 8px; background: #f8fafc;">
        <span style="font-size: 9px; color: #b45309; font-weight: 800; display: block;">STRIKES (X)</span>
        <strong style="font-size: 18px; color: #b45309; font-family: monospace;">${strikesCount}</strong>
      </div>
      <div style="border: 1px solid #cbd5e1; border-radius: 8px; padding: 8px; background: #f8fafc;">
        <span style="font-size: 9px; color: #0284c7; font-weight: 800; display: block;">SPARES (/)</span>
        <strong style="font-size: 18px; color: #0284c7; font-family: monospace;">${sparesCount}</strong>
      </div>
      <div style="border: 1px solid #cbd5e1; border-radius: 8px; padding: 8px; background: #f8fafc;">
        <span style="font-size: 9px; color: #64748b; font-weight: 800; display: block;">OPEN FRAMES</span>
        <strong style="font-size: 18px; color: #475569; font-family: monospace;">${openFramesCount}</strong>
      </div>
      <div style="border: 1px solid #cbd5e1; border-radius: 8px; padding: 8px; background: #f8fafc;">
        <span style="font-size: 9px; color: #047857; font-weight: 800; display: block;">CLEAN GAME</span>
        <strong style="font-size: 18px; color: #047857; font-family: monospace;">${cleanGamePercent}%</strong>
      </div>
    </div>

    <!-- 10 Frames Grid -->
    <div style="display: grid; grid-template-columns: repeat(10, 1fr); gap: 3px; margin-bottom: 18px; border: 2px solid #0f172a; background: #0f172a; border-radius: 8px; overflow: hidden;">
      ${frames.map((f, i) => {
        const isTenth = i === 9;
        const r1 = f.rolls[0];
        const r2 = f.rolls[1];
        const r3 = f.rolls[2];

        let b1 = '-';
        let b2 = '-';
        let b3 = '-';

        if (!isTenth) {
          if (r1 === 10) {
            b1 = '';
            b2 = 'X';
          } else {
            b1 = r1 !== null ? String(r1) : '-';
            b2 = r2 !== null ? ((r1 ?? 0) + r2 === 10 ? '/' : String(r2)) : '-';
          }
        } else {
          b1 = r1 !== null ? (r1 === 10 ? 'X' : String(r1)) : '-';
          b2 = r2 !== null ? (r2 === 10 ? 'X' : (r1 !== 10 && (r1 ?? 0) + r2 === 10 ? '/' : String(r2))) : '-';
          b3 = r3 !== null ? (r3 === 10 ? 'X' : (r2 !== 10 && (r2 ?? 0) + r3 === 10 ? '/' : String(r3))) : '-';
        }

        return `
          <div style="background: #ffffff; text-align: center; border: 1px solid #cbd5e1;">
            <div style="background: #f1f5f9; padding: 3px; font-size: 10px; font-weight: 800; border-bottom: 1px solid #cbd5e1; color: #334155;">
              ${f.frameNumber}
            </div>
            
            <div style="display: flex; height: 30px; border-bottom: 1px solid #cbd5e1; font-family: monospace; font-size: 12px; font-weight: 900;">
              ${!isTenth ? `
                <div style="flex: 1; display: flex; align-items: center; justify-content: center; border-right: 1px solid #cbd5e1;">${b1}</div>
                <div style="flex: 1; display: flex; align-items: center; justify-content: center; background: #f8fafc;">${b2}</div>
              ` : `
                <div style="flex: 1; display: flex; align-items: center; justify-content: center; border-right: 1px solid #cbd5e1;">${b1}</div>
                <div style="flex: 1; display: flex; align-items: center; justify-content: center; border-right: 1px solid #cbd5e1;">${b2}</div>
                <div style="flex: 1; display: flex; align-items: center; justify-content: center; background: #f8fafc;">${b3}</div>
              `}
            </div>

            <div style="padding: 5px 2px; font-family: monospace; font-size: 14px; font-weight: 900; color: #1e1b4b;">
              ${f.runningTotal !== null ? f.runningTotal : '-'}
            </div>
          </div>
        `;
      }).join('')}
    </div>

    <!-- Explanations Table -->
    <div style="border: 1px solid #cbd5e1; border-radius: 8px; overflow: hidden; margin-top: 14px;">
      <div style="background: #f8fafc; padding: 6px 12px; font-size: 11px; font-weight: 800; border-bottom: 1px solid #cbd5e1; color: #1e293b;">
        รายละเอียดการคำนวณคะแนนในแต่ละเฟรม (Frame Calculation Breakdown)
      </div>
      <table style="width: 100%; border-collapse: collapse; font-size: ${tableFontSize};">
        <tbody>
          ${frames.map((f) => `
            <tr style="border-bottom: 1px solid #f1f5f9;">
              <td style="padding: 4px 10px; width: 65px; font-weight: 800; color: #3730a3;">
                เฟรม ${f.frameNumber}
              </td>
              <td style="padding: 4px 10px; color: #334155;">
                ${f.explanation}
              </td>
              <td style="padding: 4px 10px; text-align: right; font-family: monospace; font-weight: 800; color: #0f172a;">
                แต้มเฟรม: ${f.frameScore ?? '-'} | สะสม: ${f.runningTotal ?? '-'}
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>

    <div style="margin-top: 16px; font-size: 9px; color: #94a3b8; display: flex; justify-content: space-between;">
      <span>SF STRIKE BOWL PATTAYA - Score Sheet Simulator</span>
      <span>www.sfstrikebowl.com</span>
    </div>
  `;

  container.style.position = 'fixed';
  container.style.left = '0';
  container.style.top = '0';
  container.style.zIndex = '-9999';
  container.style.pointerEvents = 'none';
  container.style.opacity = '1';
  document.body.appendChild(container);

  const filename = `SF_Strike_Bowl_Score_Sheet_${mode}_${orientation}_${new Date().toISOString().slice(0, 10)}.pdf`;

  const success = await downloadPDFFromElement(container, filename, {
    orientation,
    format: 'a4',
    margin: [6, 6, 6, 6]
  });

  document.body.removeChild(container);
  return success;
}

export interface TeamScoreSheetData {
  team: {
    id: string;
    name: string;
    round?: number;
    lane?: number;
    genderCategory?: string;
    isFamily?: boolean;
    totalScore: number;
    avgScore: number;
  };
  teamRank?: number;
  totalTeamsCount?: number;
  players: Array<{
    id: string;
    name: string;
    gender: string;
    games: number[];
    strikes?: number;
    maxGameScore?: number;
    avgScore: number;
    totalScore: number;
  }>;
}

/**
 * Generate and download dedicated multi-page PDF for Team Score Sheets.
 * Each team gets a beautifully formatted discrete A4 page with header, details, player score table,
 * team statistics, signature blocks, and exact page counters.
 * Defaults to Landscape for spacious columns and side-by-side signature blocks.
 * Prevents any sliced rows or blank page issues.
 */
export async function downloadTeamScoreSheetsPDF(params: {
  tournamentName: string;
  gameCount: number;
  teams: TeamScoreSheetData[];
  includeRank?: boolean;
  includeSignatures?: boolean;
  includeStrikes?: boolean;
  includeTournamentName?: boolean;
  orientation?: PrintOrientation;
  fontSize?: PrintFontSize;
  filename?: string;
}): Promise<boolean> {
  const {
    tournamentName,
    gameCount,
    teams,
    includeRank = true,
    includeSignatures = true,
    includeStrikes = true,
    includeTournamentName = true,
    orientation = 'landscape',
    fontSize = 'md',
    filename
  } = params;

  if (!teams || teams.length === 0) return false;

  const dateStr = new Date().toLocaleDateString('th-TH', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  const isLandscape = orientation === 'landscape';
  const scale = typeof fontSize === 'number'
    ? fontSize / 100
    : (fontSize === 'sm' ? 0.9 : fontSize === 'lg' ? 1.15 : 1.0);
  const tableFontSize = `${Math.round(11 * scale * 10) / 10}px`;
  const headerFontSize = `${Math.round(20 * scale)}px`;

  const pageElements: HTMLElement[] = [];
  const offscreenWrapper = document.createElement('div');
  offscreenWrapper.style.position = 'fixed';
  offscreenWrapper.style.left = '0';
  offscreenWrapper.style.top = '0';
  offscreenWrapper.style.zIndex = '-9999';
  offscreenWrapper.style.pointerEvents = 'none';
  offscreenWrapper.style.opacity = '1';
  document.body.appendChild(offscreenWrapper);

  const totalSheets = teams.length;

  for (let sheetIdx = 0; sheetIdx < teams.length; sheetIdx++) {
    const tData = teams[sheetIdx];
    const team = tData.team;
    const players = tData.players;
    const teamRank = tData.teamRank;
    const totalTeamsCount = tData.totalTeamsCount || teams.length;
    const totalTeamStrikes = players.reduce((sum, p) => sum + (p.strikes || 0), 0);

    const pageEl = document.createElement('div');
    pageEl.style.width = isLandscape ? '1120px' : '850px';
    pageEl.style.minHeight = isLandscape ? '780px' : '1180px';
    pageEl.style.maxHeight = isLandscape ? '790px' : '1200px';
    pageEl.style.padding = isLandscape ? '18px 24px' : '24px 28px';
    pageEl.style.backgroundColor = '#ffffff';
    pageEl.style.color = '#0f172a';
    pageEl.style.fontFamily = "'Kanit', sans-serif";
    pageEl.style.boxSizing = 'border-box';
    pageEl.style.display = 'flex';
    pageEl.style.flexDirection = 'column';
    pageEl.style.justifyContent = 'space-between';

    const headerHtml = `
      <div style="border-bottom: 2px solid #0f172a; padding-bottom: ${isLandscape ? '8px' : '12px'}; margin-bottom: ${isLandscape ? '10px' : '14px'};">
        <div style="display: flex; justify-content: space-between; align-items: flex-start;">
          <div>
            <div style="font-size: 10px; font-weight: 900; text-transform: uppercase; letter-spacing: 2px; color: #3730a3;">
              SF STRIKE BOWL PATTAYA
            </div>
            ${includeTournamentName ? `
              <h1 style="font-size: ${headerFontSize}; font-weight: 900; color: #020617; margin: 3px 0;">
                ${tournamentName || 'SF STRIKE BOWL PATTAYA CHAMPIONSHIP'}
              </h1>
            ` : ''}
            <div style="font-size: 12px; font-weight: 700; color: #334155;">
              ใบบันทึกคะแนนและสรุปผลการแข่งขันประจำทีม (Official Team Score Sheet)
            </div>
          </div>
          <div style="text-align: right;">
            ${includeRank && teamRank ? `
              <div style="border: 2px solid #0f172a; font-weight: 900; font-size: 11px; padding: 2px 8px; margin-bottom: 3px; display: inline-block; background: #f8fafc; border-radius: 4px;">
                ลำดับที่ ${teamRank} จาก ${totalTeamsCount} ทีม
              </div>
            ` : ''}
            <div style="font-size: 9px; color: #64748b;">
              พิมพ์เมื่อ: ${dateStr} • A4 ${isLandscape ? 'แนวนอน' : 'แนวตั้ง'}
            </div>
          </div>
        </div>

        <!-- Team Info Strip -->
        <div style="margin-top: 8px; padding-top: 6px; border-top: 1px solid #e2e8f0; display: grid; grid-template-columns: 2fr 1fr 1fr 1fr; gap: 8px; font-size: 11px;">
          <div style="padding: 4px 8px; border: 1px solid #cbd5e1; border-radius: 6px; background: #f8fafc;">
            <span style="font-size: 8px; color: #64748b; font-weight: 700; display: block;">ชื่อทีม (TEAM NAME):</span>
            <span style="font-weight: 900; font-size: 13px; color: #020617; display: block;">${team.name}</span>
          </div>
          <div style="padding: 4px 8px; border: 1px solid #cbd5e1; border-radius: 6px; background: #f8fafc;">
            <span style="font-size: 8px; color: #64748b; font-weight: 700; display: block;">รอบ / เลน (ROUND / LANE):</span>
            <span style="font-weight: 800; font-size: 11px; color: #0f172a;">${team.round ? `รอบที่ ${team.round}` : '-'} / ${team.lane ? `เลนที่ ${team.lane}` : '-'}</span>
          </div>
          <div style="padding: 4px 8px; border: 1px solid #cbd5e1; border-radius: 6px; background: #f8fafc;">
            <span style="font-size: 8px; color: #64748b; font-weight: 700; display: block;">ประเภททีม (CATEGORY):</span>
            <span style="font-weight: 800; font-size: 11px; color: #0f172a;">${team.genderCategory || 'ทั่วไป'} ${team.isFamily ? '(ครอบครัว)' : ''}</span>
          </div>
          <div style="padding: 4px 8px; border: 1px solid #cbd5e1; border-radius: 6px; background: #f8fafc;">
            <span style="font-size: 8px; color: #64748b; font-weight: 700; display: block;">จำนวนนักกีฬา:</span>
            <span style="font-weight: 800; font-size: 11px; color: #0f172a;">${players.length} คน</span>
          </div>
        </div>
      </div>
    `;

    const tableHtml = `
      <div style="margin-bottom: ${isLandscape ? '8px' : '12px'};">
        <table style="width: 100%; border-collapse: collapse; font-size: ${tableFontSize};">
          <thead>
            <tr style="background: #f1f5f9; border-top: 2px solid #0f172a; border-bottom: 2px solid #0f172a; font-weight: 800; color: #1e293b; height: ${isLandscape ? '28px' : '32px'};">
              <th style="padding: 4px 6px; text-align: center; width: 30px; border: 1px solid #cbd5e1;">#</th>
              <th style="padding: 4px 8px; text-align: left; border: 1px solid #cbd5e1;">ชื่อนักกีฬา (Player Name)</th>
              <th style="padding: 4px 6px; text-align: center; width: 45px; border: 1px solid #cbd5e1;">เพศ</th>
              ${Array.from({ length: gameCount }).map((_, i) => `
                <th style="padding: 4px 6px; text-align: center; width: 50px; border: 1px solid #cbd5e1;">เกม ${i + 1}</th>
              `).join('')}
              ${includeStrikes ? `<th style="padding: 4px 6px; text-align: center; width: 48px; border: 1px solid #cbd5e1; color: #b45309;">Strike</th>` : ''}
              <th style="padding: 4px 6px; text-align: center; width: 48px; border: 1px solid #cbd5e1;">สูงสุด</th>
              <th style="padding: 4px 6px; text-align: center; width: 48px; border: 1px solid #cbd5e1;">AVG</th>
              <th style="padding: 4px 8px; text-align: right; width: 65px; border: 1px solid #cbd5e1; font-weight: 900;">รวม</th>
            </tr>
          </thead>
          <tbody>
            ${players.length === 0 ? `
              <tr>
                <td colspan="${6 + gameCount + (includeStrikes ? 1 : 0)}" style="padding: 20px; text-align: center; border: 1px solid #cbd5e1; color: #94a3b8; font-style: italic;">
                  ยังไม่มีรายชื่อผู้เล่นในทีมนี้
                </td>
              </tr>
            ` : players.map((p, idx) => `
              <tr style="border-bottom: 1px solid #cbd5e1; height: ${isLandscape ? '26px' : '29px'}; ${idx % 2 === 1 ? 'background: #f8fafc;' : ''}">
                <td style="padding: 4px 6px; text-align: center; font-weight: 700; border: 1px solid #cbd5e1; color: #475569;">${idx + 1}</td>
                <td style="padding: 4px 8px; font-weight: 700; border: 1px solid #cbd5e1; color: #0f172a;">${p.name}</td>
                <td style="padding: 4px 6px; text-align: center; border: 1px solid #cbd5e1; color: #64748b;">${p.gender}</td>
                ${Array.from({ length: gameCount }).map((_, gIdx) => {
                  const score = p.games[gIdx] ?? 0;
                  return `<td style="padding: 4px 6px; text-align: center; font-family: monospace; font-weight: 700; border: 1px solid #cbd5e1; color: #1e293b;">${score > 0 ? score : '-'}</td>`;
                }).join('')}
                ${includeStrikes ? `<td style="padding: 4px 6px; text-align: center; font-family: monospace; font-weight: 800; border: 1px solid #cbd5e1; color: #b45309;">${p.strikes || 0}</td>` : ''}
                <td style="padding: 4px 6px; text-align: center; font-family: monospace; font-weight: 600; border: 1px solid #cbd5e1; color: #0284c7;">${p.maxGameScore || '-'}</td>
                <td style="padding: 4px 6px; text-align: center; font-family: monospace; font-weight: 600; border: 1px solid #cbd5e1; color: #4338ca;">${p.avgScore}</td>
                <td style="padding: 4px 8px; text-align: right; font-family: monospace; font-weight: 900; border: 1px solid #cbd5e1; color: #1e1b4b; background: #f1f5f9;">${p.totalScore.toLocaleString()}</td>
              </tr>
            `).join('')}
          </tbody>
          <tfoot>
            <tr style="background: #f1f5f9; border-top: 2px solid #0f172a; border-bottom: 2px solid #0f172a; font-weight: 900; height: ${isLandscape ? '28px' : '32px'};">
              <td colspan="3" style="padding: 4px 8px; text-align: right; border: 1px solid #94a3b8; font-weight: 900; color: #020617;">คะแนนรวมของทีม:</td>
              ${Array.from({ length: gameCount }).map((_, gIdx) => {
                const colSum = players.reduce((s, p) => s + (p.games[gIdx] || 0), 0);
                return `<td style="padding: 4px 6px; text-align: center; font-family: monospace; border: 1px solid #94a3b8; color: #0f172a;">${colSum > 0 ? colSum : '-'}</td>`;
              }).join('')}
              ${includeStrikes ? `<td style="padding: 4px 6px; text-align: center; font-family: monospace; border: 1px solid #94a3b8; color: #b45309;">${totalTeamStrikes}</td>` : ''}
              <td style="padding: 4px 6px; text-align: center; border: 1px solid #94a3b8; color: #64748b;">-</td>
              <td style="padding: 4px 6px; text-align: center; font-family: monospace; border: 1px solid #94a3b8; color: #4338ca;">${team.avgScore}</td>
              <td style="padding: 4px 8px; text-align: right; font-family: monospace; font-size: ${tableFontSize}; border: 1px solid #94a3b8; color: #0f172a; font-weight: 900;">${team.totalScore.toLocaleString()}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    `;

    const summaryCalloutHtml = `
      <div style="display: grid; grid-template-columns: ${includeStrikes ? 'repeat(3, 1fr)' : 'repeat(2, 1fr)'}; gap: 8px; text-align: center;">
        <div style="border: 1px solid #cbd5e1; border-radius: 6px; padding: 6px; background: #f8fafc;">
          <span style="font-size: 8px; color: #64748b; font-weight: 800; text-transform: uppercase; display: block;">คะแนนรวมทั้งทีม</span>
          <strong style="font-size: ${tableFontSize}; color: #020617; font-family: monospace; font-weight: 700;">${team.totalScore.toLocaleString()}</strong>
          <span style="font-size: 8px; color: #64748b; margin-left: 2px;">แต้ม</span>
        </div>
        <div style="border: 1px solid #cbd5e1; border-radius: 6px; padding: 6px; background: #f8fafc;">
          <span style="font-size: 8px; color: #64748b; font-weight: 800; text-transform: uppercase; display: block;">ค่าเฉลี่ยทีม (AVG)</span>
          <strong style="font-size: ${tableFontSize}; color: #020617; font-family: monospace; font-weight: 700;">${team.avgScore}</strong>
          <span style="font-size: 8px; color: #64748b; margin-left: 2px;">/ คน</span>
        </div>
        ${includeStrikes ? `
          <div style="border: 1px solid #cbd5e1; border-radius: 6px; padding: 6px; background: #f8fafc;">
            <span style="font-size: 8px; color: #b45309; font-weight: 800; text-transform: uppercase; display: block;">สไตรค์รวม (STRIKES)</span>
            <strong style="font-size: ${tableFontSize}; color: #b45309; font-family: monospace; font-weight: 700;">${totalTeamStrikes}</strong>
            <span style="font-size: 8px; color: #64748b; margin-left: 2px;">ครั้ง</span>
          </div>
        ` : ''}
      </div>
    `;

    const signaturesHtml = includeSignatures ? `
      <div style="${isLandscape ? '' : 'margin-top: 14px; padding-top: 10px; border-top: 1px dashed #cbd5e1;'} display: grid; grid-template-columns: 1fr 1fr; gap: 16px; font-size: 10px; color: #334155;">
        <div style="text-align: center; padding-top: ${isLandscape ? '16px' : '22px'}; border-top: 1px solid #94a3b8;">
          <div style="font-weight: 700;">ลงชื่อ ...........................................................</div>
          <div style="font-size: 9px; color: #475569; margin-top: 2px;">( กัปตันทีม / ตัวแทนทีม )</div>
          <div style="font-size: 8px; color: #94a3b8; margin-top: 2px;">วันที่ ........ / ........ / ................</div>
        </div>
        <div style="text-align: center; padding-top: ${isLandscape ? '16px' : '22px'}; border-top: 1px solid #94a3b8;">
          <div style="font-weight: 700;">ลงชื่อ ...........................................................</div>
          <div style="font-size: 9px; color: #475569; margin-top: 2px;">( กรรมการ / ผู้บันทึกคะแนน )</div>
          <div style="font-size: 8px; color: #94a3b8; margin-top: 2px;">วันที่ ........ / ........ / ................</div>
        </div>
      </div>
    ` : '';

    const bottomSectionHtml = isLandscape ? `
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-top: 6px; align-items: start;">
        <div>${summaryCalloutHtml}</div>
        <div>${signaturesHtml}</div>
      </div>
    ` : `
      <div style="margin-top: 8px;">
        ${summaryCalloutHtml}
        ${signaturesHtml}
      </div>
    `;

    const footerHtml = `
      <div style="margin-top: ${isLandscape ? '8px' : '14px'}; padding-top: 6px; border-top: 1px solid #cbd5e1; font-size: 9px; color: #64748b; display: flex; justify-content: space-between;">
        <span>SF STRIKE BOWL PATTAYA - Official Tournament Scoring System</span>
        <span style="font-weight: 800; color: #0f172a;">หน้า ${sheetIdx + 1} จาก ${totalSheets}</span>
      </div>
    `;

    pageEl.innerHTML = `
      <div>
        ${headerHtml}
        ${tableHtml}
        ${bottomSectionHtml}
      </div>
      ${footerHtml}
    `;

    offscreenWrapper.appendChild(pageEl);
    pageElements.push(pageEl);
  }

  const teamLabel = teams.length === 1 
    ? teams[0].team.name.replace(/\s+/g, '_')
    : `All_${teams.length}_Teams`;
  const defaultFilename = `${tournamentName ? tournamentName.replace(/\s+/g, '_') : 'SF_Strike_Bowl'}_Team_Scores_${teamLabel}_${orientation}_${new Date().toISOString().slice(0, 10)}.pdf`;

  const success = await downloadPDFFromPages(pageElements, filename || defaultFilename, {
    orientation,
    format: 'a4',
    margin: 6
  });

  document.body.removeChild(offscreenWrapper);
  return success;
}
