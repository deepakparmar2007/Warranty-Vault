import { jsPDF } from 'jspdf';
import { formatDisplayDate } from './warrantyHelpers.js';

const FOOTER_NOTE =
  'Generated via Warranty Vault. Warranty details and validity are based on user-entered records and uploaded purchase documents.';
const currencyFormatter = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

function printableValue(value) {
  if (value === null || value === undefined || String(value).trim() === '') {
    return 'Not provided';
  }
  return String(value);
}

function printableDate(value) {
  try {
    return formatDisplayDate(value);
  } catch {
    return 'Not provided';
  }
}

function printableCurrency(value) {
  const amount = Number(value);
  return Number.isFinite(amount) ? `INR ${currencyFormatter.format(amount)}` : 'Not provided';
}

function sanitizeFileName(value) {
  const sanitized = String(value || 'Product')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return sanitized || 'Product';
}

export function generateClaimSummaryPDF({ user, product, documents = [] }) {
  if (!user || !product) {
    throw new TypeError('User and product details are required to generate a claim summary.');
  }

  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 18;
  const contentWidth = pageWidth - margin * 2;
  const footerLimit = pageHeight - 23;
  const labelWidth = 48;
  const valueX = margin + labelWidth;
  const valueWidth = contentWidth - labelWidth;
  let cursorY;

  function drawPageHeader(isFirstPage) {
    pdf.setFillColor(15, 23, 42);
    pdf.rect(0, 0, pageWidth, isFirstPage ? 44 : 19, 'F');
    pdf.setTextColor(255, 255, 255);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(isFirstPage ? 10 : 9);
    pdf.text('WARRANTY VAULT', margin, 11);

    if (isFirstPage) {
      pdf.setFontSize(17);
      pdf.text('WARRANTY CLAIM SUMMARY PACKET', margin, 23);
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(9);
      const generatedAt = new Intl.DateTimeFormat('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date());
      pdf.text(`Generated ${generatedAt}`, margin, 35);
      cursorY = 54;
    } else {
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(8);
      pdf.text('WARRANTY CLAIM SUMMARY PACKET - CONTINUED', margin, 11);
      cursorY = 28;
    }

    pdf.setTextColor(30, 41, 59);
  }

  function addContinuationPage() {
    pdf.addPage();
    drawPageHeader(false);
  }

  function ensureSpace(height) {
    if (cursorY + height > footerLimit) {
      addContinuationPage();
    }
  }

  function addSection(title) {
    ensureSpace(13);
    pdf.setFillColor(238, 242, 255);
    pdf.roundedRect(margin, cursorY - 5, contentWidth, 9, 2, 2, 'F');
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(10);
    pdf.setTextColor(49, 46, 129);
    pdf.text(title, margin + 3, cursorY + 1);
    pdf.setTextColor(30, 41, 59);
    cursorY += 11;
  }

  function addRow(label, value) {
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(9);
    const lines = pdf.splitTextToSize(printableValue(value), valueWidth);
    const rowHeight = Math.max(6, lines.length * 4.6) + 2;
    ensureSpace(rowHeight);

    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(71, 85, 105);
    pdf.text(label, margin, cursorY);
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(15, 23, 42);
    pdf.text(lines, valueX, cursorY);
    cursorY += rowHeight;
  }

  drawPageHeader(true);

  addSection('Section 1 - Owner Information');
  addRow('Name', user.name);
  addRow('Email', user.email);

  addSection('Section 2 - Product & Purchase Details');
  addRow('Product name', product.name);
  addRow('Category', product.category);
  addRow('Brand / Manufacturer', product.brand);
  addRow('Seller / Store', product.seller);
  addRow('Purchase date', printableDate(product.purchaseDate));
  addRow('Purchase price', printableCurrency(product.purchasePrice));
  addRow('Invoice number', product.invoiceNumber);
  addRow('Serial number', product.serialNumber);

  addSection('Section 3 - Warranty Coverage Summary');
  addRow(
    'Warranty period',
    `${printableValue(product.warrantyDuration)} ${printableValue(product.warrantyUnit)}`,
  );
  addRow('Calculated expiry date', printableDate(product.expiryDate));
  addRow('Current status', product.warrantyStatus?.status);
  const daysRemaining = product.warrantyStatus?.daysRemaining;
  addRow(
    'Days remaining',
    Number.isSafeInteger(daysRemaining)
      ? `${daysRemaining} ${daysRemaining === 1 || daysRemaining === -1 ? 'day' : 'days'}`
      : 'Not available',
  );

  addSection('Section 4 - Attached Supporting Documents');
  if (documents.length === 0) {
    addRow('Supporting documents', 'No documents are attached to this product.');
  } else {
    documents.forEach((document, index) => {
      addRow(`Document ${index + 1} type`, document.documentType);
      addRow(`Document ${index + 1} file`, document.fileName);
      addRow(`Document ${index + 1} cloud reference`, document.fileUrl);
      cursorY += 1;
    });
  }

  const pageCount = pdf.getNumberOfPages();
  for (let pageNumber = 1; pageNumber <= pageCount; pageNumber += 1) {
    pdf.setPage(pageNumber);
    pdf.setDrawColor(203, 213, 225);
    pdf.line(margin, pageHeight - 19, pageWidth - margin, pageHeight - 19);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(7);
    pdf.setTextColor(100, 116, 139);
    pdf.text(pdf.splitTextToSize(FOOTER_NOTE, contentWidth), margin, pageHeight - 14);
    pdf.text(`${pageNumber} / ${pageCount}`, pageWidth - margin, pageHeight - 5, { align: 'right' });
  }

  pdf.save(`Warranty-Claim-${sanitizeFileName(product.name)}.pdf`);
  return pdf;
}
