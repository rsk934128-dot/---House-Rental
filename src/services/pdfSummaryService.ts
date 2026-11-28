import { jsPDF } from 'jspdf';
import { RentalInquiry } from '../types';
import { AppLanguage, getStoredLanguage } from '../context/LanguageContext';

const PAGE_WIDTH = 1240;
const PAGE_HEIGHT = 1754;
const MARGIN_X = 64;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_X * 2;
const HEADER_HEIGHT = 180;
const FOOTER_HEIGHT = 64;

const STATUS_META: Record<
  RentalInquiry['status'],
  { labelBn: string; labelEn: string; bg: string; fg: string; border: string }
> = {
  pending: {
    labelBn: 'অপেক্ষমাণ (Pending)',
    labelEn: 'Pending',
    bg: '#FEF3C7',
    fg: '#92400E',
    border: '#F59E0B',
  },
  contacted: {
    labelBn: 'যোগাযোগ সম্পন্ন (Contacted)',
    labelEn: 'Contacted',
    bg: '#DBEAFE',
    fg: '#1E40AF',
    border: '#3B82F6',
  },
  booked: {
    labelBn: 'ভাড়া নিশ্চিত (Booked)',
    labelEn: 'Booked',
    bg: '#D1FAE5',
    fg: '#065F46',
    border: '#10B981',
  },
  rejected: {
    labelBn: 'বাতিল (Rejected)',
    labelEn: 'Rejected',
    bg: '#F1F5F9',
    fg: '#475569',
    border: '#94A3B8',
  },
};

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const clean = (text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  const words = clean.split(' ');
  const lines: string[] = [];
  let currentLine = '';

  for (const word of words) {
    const testLine = currentLine ? `${currentLine} ${word}` : word;
    if (ctx.measureText(testLine).width <= maxWidth) {
      currentLine = testLine;
    } else {
      if (currentLine) {
        lines.push(currentLine);
      }
      // Handle single super long token
      if (ctx.measureText(word).width > maxWidth) {
        let partial = '';
        for (const ch of word) {
          if (ctx.measureText(partial + ch).width <= maxWidth) {
            partial += ch;
          } else {
            if (partial) lines.push(partial);
            partial = ch;
          }
        }
        currentLine = partial;
      } else {
        currentLine = word;
      }
    }
  }
  if (currentLine) lines.push(currentLine);
  return lines;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function createPageCanvas(): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = PAGE_WIDTH;
  canvas.height = PAGE_HEIGHT;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, PAGE_WIDTH, PAGE_HEIGHT);
  return { canvas, ctx };
}

function drawPageHeader(
  ctx: CanvasRenderingContext2D,
  logoImg: HTMLImageElement | null,
  generatedDateStr: string,
  isEn: boolean,
  landlordLabel?: string
) {
  // Deep Emerald Header Bar
  ctx.fillStyle = '#064E3B';
  ctx.fillRect(0, 0, PAGE_WIDTH, HEADER_HEIGHT);

  // Subtle accent stripe
  ctx.fillStyle = '#10B981';
  ctx.fillRect(0, HEADER_HEIGHT - 8, PAGE_WIDTH, 8);

  // Logo card
  const logoSize = 96;
  const logoX = MARGIN_X;
  const logoY = 38;
  drawRoundedRect(ctx, logoX, logoY, logoSize, logoSize, 20);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();

  if (logoImg) {
    ctx.save();
    drawRoundedRect(ctx, logoX + 4, logoY + 4, logoSize - 8, logoSize - 8, 16);
    ctx.clip();
    ctx.drawImage(logoImg, logoX + 4, logoY + 4, logoSize - 8, logoSize - 8);
    ctx.restore();
  }

  // Title & Subtitle
  const textX = logoX + logoSize + 28;
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 34px "Hind Siliguri", sans-serif';
  ctx.fillText(
    isEn ? 'House Rental BD — Rental Inquiries Summary' : 'বাসা বাড়ি ভাড়া — আবেদনপত্রের সারসংক্ষেপ',
    textX,
    78
  );

  ctx.fillStyle = '#A7F3D0';
  ctx.font = '500 20px "Hind Siliguri", sans-serif';
  ctx.fillText(
    isEn
      ? 'Prepared report for landlord records and archiving'
      : 'বাড়িওয়ালার ব্যক্তিগত রেকর্ড ও সংরক্ষণের জন্য প্রস্তুতকৃত প্রতিবেদন',
    textX,
    114
  );

  ctx.fillStyle = '#D1FAE5';
  ctx.font = '400 17px "Hind Siliguri", sans-serif';
  const metaLine = landlordLabel
    ? isEn
      ? `Generated: ${generatedDateStr}  •  Prepared by: ${landlordLabel}`
      : `তৈরির তারিখ: ${generatedDateStr}  •  প্রস্তুতকারক: ${landlordLabel}`
    : isEn
      ? `Generated: ${generatedDateStr}`
      : `তৈরির তারিখ: ${generatedDateStr}`;
  ctx.fillText(metaLine, textX, 146);
}

function drawSummaryCards(
  ctx: CanvasRenderingContext2D,
  startY: number,
  inquiries: RentalInquiry[],
  isEn: boolean
): number {
  const total = inquiries.length;
  const pending = inquiries.filter((i) => i.status === 'pending').length;
  const contacted = inquiries.filter((i) => i.status === 'contacted').length;
  const booked = inquiries.filter((i) => i.status === 'booked').length;
  const fmt = (n: number) => n.toLocaleString(isEn ? 'en-US' : 'bn-BD');

  const cards = [
    { label: isEn ? 'Total Inquiries' : 'মোট আবেদন', value: isEn ? fmt(total) : `${fmt(total)} টি`, bg: '#F8FAFC', border: '#CBD5E1', valColor: '#0F172A' },
    { label: isEn ? 'Pending' : 'অপেক্ষমাণ', value: isEn ? fmt(pending) : `${fmt(pending)} টি`, bg: '#FFFBEB', border: '#FCD34D', valColor: '#B45309' },
    { label: isEn ? 'Contacted' : 'যোগাযোগ সম্পন্ন', value: isEn ? fmt(contacted) : `${fmt(contacted)} টি`, bg: '#EFF6FF', border: '#93C5FD', valColor: '#1D4ED8' },
    { label: isEn ? 'Booked' : 'ভাড়া নিশ্চিত', value: isEn ? fmt(booked) : `${fmt(booked)} টি`, bg: '#ECFDF5', border: '#6EE7B7', valColor: '#047857' },
  ];

  const gap = 20;
  const cardW = (CONTENT_WIDTH - gap * 3) / 4;
  const cardH = 96;

  cards.forEach((c, idx) => {
    const x = MARGIN_X + idx * (cardW + gap);
    drawRoundedRect(ctx, x, startY, cardW, cardH, 16);
    ctx.fillStyle = c.bg;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = c.border;
    ctx.stroke();

    ctx.fillStyle = '#475569';
    ctx.font = '600 18px "Hind Siliguri", sans-serif';
    ctx.fillText(c.label, x + 20, startY + 34);

    ctx.fillStyle = c.valColor;
    ctx.font = 'bold 30px "Hind Siliguri", sans-serif';
    ctx.fillText(c.value, x + 20, startY + 74);
  });

  return startY + cardH + 32;
}

export interface PdfGenerationResult {
  fileName: string;
  totalInquiries: number;
}

export async function generateRentalInquirySummaryPdf(
  inquiries: RentalInquiry[],
  landlordLabel?: string,
  language?: AppLanguage
): Promise<PdfGenerationResult> {
  const isEn = (language || getStoredLanguage()) === 'en';
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed even if font readiness rejects
    }
  }

  const logoImg = await loadImage('/logo.jpg');
  const now = new Date();
  const generatedDateStr = now.toLocaleDateString(isEn ? 'en-US' : 'bn-BD', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const dateSlug = now.toISOString().split('T')[0];

  const pages: { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D }[] = [];

  const firstPage = createPageCanvas();
  drawPageHeader(firstPage.ctx, logoImg, generatedDateStr, isEn, landlordLabel);
  let cursorY = drawSummaryCards(firstPage.ctx, HEADER_HEIGHT + 32, inquiries, isEn);

  // Section heading
  firstPage.ctx.fillStyle = '#0F172A';
  firstPage.ctx.font = 'bold 24px "Hind Siliguri", sans-serif';
  firstPage.ctx.fillText(
    isEn ? 'Detailed Rental Inquiries List' : 'বিস্তারিত আবেদনপত্রের তালিকা',
    MARGIN_X,
    cursorY
  );
  cursorY += 20;

  let currentPage = firstPage;
  pages.push(currentPage);

  const maxY = PAGE_HEIGHT - FOOTER_HEIGHT - 24;

  if (inquiries.length === 0) {
    drawRoundedRect(currentPage.ctx, MARGIN_X, cursorY + 12, CONTENT_WIDTH, 140, 18);
    currentPage.ctx.fillStyle = '#F8FAFC';
    currentPage.ctx.fill();
    currentPage.ctx.strokeStyle = '#E2E8F0';
    currentPage.ctx.lineWidth = 1.5;
    currentPage.ctx.stroke();

    currentPage.ctx.fillStyle = '#64748B';
    currentPage.ctx.font = '600 22px "Hind Siliguri", sans-serif';
    currentPage.ctx.fillText(
      isEn ? 'No tenant rental inquiries received yet.' : 'কোনো ভাড়াটিয়ার আবেদনপত্র এখনো পাওয়া যায়নি।',
      MARGIN_X + 32,
      cursorY + 90
    );
  } else {
    inquiries.forEach((inq, index) => {
      const ctxMeasure = currentPage.ctx;
      ctxMeasure.font = 'bold 22px "Hind Siliguri", sans-serif';
      const titleLines = wrapText(
        ctxMeasure,
        `${isEn ? 'Property' : 'বাসা'}: ${inq.listingTitle}`,
        CONTENT_WIDTH - 48
      );

      ctxMeasure.font = '400 18px "Hind Siliguri", sans-serif';
      const messageLines = inq.message
        ? wrapText(ctxMeasure, `${isEn ? 'Message' : 'বার্তা'}: "${inq.message}"`, CONTENT_WIDTH - 68)
        : [];

      // Calculate exact card height
      const topBadgeHeight = 46;
      const titleBlockHeight = titleLines.length * 30 + 10;
      const infoRowsHeight = 76;
      const msgBlockHeight = messageLines.length > 0 ? messageLines.length * 26 + 32 : 0;
      const cardHeight = 20 + topBadgeHeight + titleBlockHeight + infoRowsHeight + msgBlockHeight + 22;

      if (cursorY + cardHeight > maxY) {
        const nextPage = createPageCanvas();
        drawPageHeader(nextPage.ctx, logoImg, generatedDateStr, isEn, landlordLabel);
        cursorY = HEADER_HEIGHT + 32;
        currentPage = nextPage;
        pages.push(currentPage);
      }

      const ctx = currentPage.ctx;
      const cardX = MARGIN_X;
      const cardY = cursorY;

      // Outer Card
      drawRoundedRect(ctx, cardX, cardY, CONTENT_WIDTH, cardHeight, 18);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#CBD5E1';
      ctx.stroke();

      // Left Emerald Accent Strip
      drawRoundedRect(ctx, cardX, cardY, 8, cardHeight, 4);
      ctx.fillStyle = '#059669';
      ctx.fill();

      let innerY = cardY + 28;
      const innerX = cardX + 28;

      // Serial & Status Badge Row
      ctx.fillStyle = '#0F172A';
      ctx.font = 'bold 20px "Hind Siliguri", sans-serif';
      const serialText = `#${index + 1}`;
      ctx.fillText(serialText, innerX, innerY + 18);

      const statusInfo = STATUS_META[inq.status] || STATUS_META.pending;
      const statusLabel = isEn ? statusInfo.labelEn : statusInfo.labelBn;
      ctx.font = 'bold 16px "Hind Siliguri", sans-serif';
      const badgeW = ctx.measureText(statusLabel).width + 28;
      const badgeX = innerX + ctx.measureText(serialText).width + 18;
      drawRoundedRect(ctx, badgeX, innerY - 4, badgeW, 32, 16);
      ctx.fillStyle = statusInfo.bg;
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = statusInfo.border;
      ctx.stroke();

      ctx.fillStyle = statusInfo.fg;
      ctx.fillText(statusLabel, badgeX + 14, innerY + 18);

      // Inquiry Date on right
      const createdDate = new Date(inq.createdAt).toLocaleDateString(isEn ? 'en-US' : 'bn-BD', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
      ctx.fillStyle = '#64748B';
      ctx.font = '500 17px "Hind Siliguri", sans-serif';
      const dateLabel = isEn ? `Applied: ${createdDate}` : `আবেদনের তারিখ: ${createdDate}`;
      const dateW = ctx.measureText(dateLabel).width;
      ctx.fillText(dateLabel, cardX + CONTENT_WIDTH - dateW - 24, innerY + 18);

      innerY += 46;

      // Listing Title
      ctx.fillStyle = '#0F172A';
      ctx.font = 'bold 22px "Hind Siliguri", sans-serif';
      titleLines.forEach((line) => {
        ctx.fillText(line, innerX, innerY + 18);
        innerY += 30;
      });
      innerY += 8;

      // Tenant Details Grid (2 columns)
      const col2X = innerX + CONTENT_WIDTH / 2 - 10;
      ctx.font = '500 18px "Hind Siliguri", sans-serif';

      ctx.fillStyle = '#334155';
      const profText = inq.profession ? ` (${inq.profession})` : '';
      const famText = inq.familyMembers
        ? isEn
          ? ` • Members: ${inq.familyMembers}`
          : ` • সদস্য: ${inq.familyMembers} জন`
        : '';
      ctx.fillText(`${isEn ? 'Tenant' : 'ভাড়াটিয়া'}: ${inq.tenantName}${profText}${famText}`, innerX, innerY + 16);

      ctx.fillStyle = '#047857';
      ctx.fillText(`${isEn ? 'Phone' : 'ফোন নম্বর'}: ${inq.tenantPhone}`, col2X, innerY + 16);
      innerY += 32;

      ctx.fillStyle = '#334155';
      ctx.fillText(
        `${isEn ? 'Email' : 'ইমেইল'}: ${inq.tenantEmail || (isEn ? 'N/A' : 'প্রযোজ্য নয়')}`,
        innerX,
        innerY + 16
      );
      ctx.fillText(
        `${isEn ? 'Move-in' : 'উঠতে চান'}: ${inq.proposedMoveInDate || (isEn ? 'Not specified' : 'উল্লেখ নেই')}`,
        col2X,
        innerY + 16
      );
      innerY += 36;

      // Message box if present
      if (messageLines.length > 0) {
        const msgBoxH = messageLines.length * 26 + 22;
        drawRoundedRect(ctx, innerX, innerY, CONTENT_WIDTH - 52, msgBoxH, 12);
        ctx.fillStyle = '#F8FAFC';
        ctx.fill();
        ctx.lineWidth = 1;
        ctx.strokeStyle = '#E2E8F0';
        ctx.stroke();

        ctx.fillStyle = '#334155';
        ctx.font = '400 18px "Hind Siliguri", sans-serif';
        messageLines.forEach((mLine, mIdx) => {
          ctx.fillText(mLine, innerX + 16, innerY + 26 + mIdx * 26);
        });
      }

      cursorY += cardHeight + 20;
    });
  }

  // Draw Footers & Compile PDF
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const totalPages = pages.length;
  pages.forEach((p, idx) => {
    const ctx = p.ctx;
    const footerY = PAGE_HEIGHT - FOOTER_HEIGHT;
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(MARGIN_X, footerY);
    ctx.lineTo(PAGE_WIDTH - MARGIN_X, footerY);
    ctx.stroke();

    ctx.fillStyle = '#64748B';
    ctx.font = '500 16px "Hind Siliguri", sans-serif';
    ctx.fillText(
      isEn
        ? 'House Rental BD (Basha Bari Vara) — Landlord Record Report'
        : 'বাসা বাড়ি ভাড়া (Basha Bari Vara) — বাড়িওয়ালাদের রেকর্ড প্রতিবেদন',
      MARGIN_X,
      footerY + 36
    );

    const pageLabel = isEn ? `Page ${idx + 1} / ${totalPages}` : `পৃষ্ঠা ${idx + 1} / ${totalPages}`;
    const pw = ctx.measureText(pageLabel).width;
    ctx.fillText(pageLabel, PAGE_WIDTH - MARGIN_X - pw, footerY + 36);

    if (idx > 0) {
      pdf.addPage();
    }
    const imgData = p.canvas.toDataURL('image/jpeg', 0.92);
    pdf.addImage(imgData, 'JPEG', 0, 0, 210, 297);
  });

  const fileName = `BashaBariVara-Inquiries-Summary-${dateSlug}.pdf`;
  pdf.save(fileName);

  return {
    fileName,
    totalInquiries: inquiries.length,
  };
}
