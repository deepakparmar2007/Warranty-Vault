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
      addRow(
        `Document ${index + 1} access`,
        'Open this file from the Document Vault in Warranty Vault.',
      );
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

export function generateFullPortfolioPDF({ user, products }) {
  if (!user || !Array.isArray(products)) {
    throw new TypeError('User details and a product list are required to generate the portfolio report.');
  }

  const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;
  const columnWidths = [54, 32, 29, 30, 52, 29, 43];
  const columnHeaders = [
    'Product Name',
    'Category',
    'Purchase Date',
    'Price (INR)',
    'Serial / Invoice',
    'Expiry Date',
    'Status',
  ];
  const footerY = pageHeight - 8;
  let cursorY = 0;

  const protectedValue = products.reduce((total, product) => {
    const status = product.warrantyStatus?.status;
    const price = Number(product.purchasePrice);
    return status === 'Active' || status === 'Expiring Soon'
      ? total + (Number.isFinite(price) ? price : 0)
      : total;
  }, 0);

  function drawTableHeader() {
    pdf.setFillColor(238, 242, 255);
    pdf.rect(margin, cursorY, contentWidth, 10, 'F');
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(7.5);
    pdf.setTextColor(49, 46, 129);

    let x = margin;
    columnHeaders.forEach((header, index) => {
      const lines = pdf.splitTextToSize(header, columnWidths[index] - 4);
      pdf.text(lines, x + 2, cursorY + 4);
      x += columnWidths[index];
    });

    cursorY += 10;
    pdf.setTextColor(30, 41, 59);
  }

  function drawPageHeader(isFirstPage) {
    pdf.setFillColor(15, 23, 42);
    pdf.rect(0, 0, pageWidth, isFirstPage ? 34 : 18, 'F');
    pdf.setTextColor(255, 255, 255);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(isFirstPage ? 15 : 9);
    pdf.text(
      isFirstPage
        ? 'WARRANTY VAULT — COMPLETE ASSET & WARRANTY REPORT'
        : 'WARRANTY VAULT — COMPLETE ASSET & WARRANTY REPORT (CONTINUED)',
      margin,
      isFirstPage ? 13 : 11,
    );

    if (isFirstPage) {
      const generatedAt = new Intl.DateTimeFormat('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date());
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(8);
      pdf.text(`Prepared for ${printableValue(user.name)}  |  Generated ${generatedAt}`, margin, 24);

      const metricY = 41;
      const metricWidth = (contentWidth - 8) / 2;
      const protectedValueText = `INR ${currencyFormatter.format(protectedValue)}`;
      [
        ['TOTAL PRODUCTS', String(products.length)],
        ['TOTAL PROTECTED VALUE', protectedValueText],
      ].forEach(([label, value], index) => {
        const x = margin + index * (metricWidth + 8);
        pdf.setFillColor(248, 250, 252);
        pdf.roundedRect(x, metricY, metricWidth, 18, 2, 2, 'F');
        pdf.setTextColor(100, 116, 139);
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(7);
        pdf.text(label, x + 4, metricY + 6);
        pdf.setTextColor(15, 23, 42);
        pdf.setFontSize(11);
        pdf.text(pdf.splitTextToSize(value, metricWidth - 8), x + 4, metricY + 13);
      });
      cursorY = 68;
    } else {
      cursorY = 25;
    }

    pdf.setTextColor(30, 41, 59);
    drawTableHeader();
  }

  function startNextPage() {
    pdf.addPage();
    drawPageHeader(false);
  }

  function drawRow(product) {
    const values = [
      printableValue(product.name),
      printableValue(product.category),
      printableDate(product.purchaseDate),
      printableCurrency(product.purchasePrice),
      `Serial: ${printableValue(product.serialNumber)}\nInvoice: ${printableValue(product.invoiceNumber)}`,
      printableDate(product.expiryDate),
      printableValue(product.warrantyStatus?.status),
    ];
    const cellLines = values.map((value, index) =>
      pdf.splitTextToSize(value, columnWidths[index] - 4),
    );
    const rowHeight = Math.max(9, ...cellLines.map((lines) => lines.length * 3.7 + 4));
    if (cursorY + rowHeight > footerY - 5) {
      startNextPage();
    }

    pdf.setDrawColor(226, 232, 240);
    pdf.line(margin, cursorY + rowHeight, pageWidth - margin, cursorY + rowHeight);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(7.5);
    pdf.setTextColor(51, 65, 85);
    let x = margin;
    cellLines.forEach((lines, index) => {
      pdf.text(lines, x + 2, cursorY + 4);
      x += columnWidths[index];
    });
    cursorY += rowHeight;
  }

  drawPageHeader(true);
  if (products.length === 0) {
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(9);
    pdf.setTextColor(100, 116, 139);
    pdf.text('No products are currently recorded in this account.', margin + 2, cursorY + 8);
  } else {
    products.forEach(drawRow);
  }

  const pageCount = pdf.getNumberOfPages();
  for (let index = 1; index <= pageCount; index += 1) {
    pdf.setPage(index);
    pdf.setDrawColor(203, 213, 225);
    pdf.line(margin, pageHeight - 13, pageWidth - margin, pageHeight - 13);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(7);
    pdf.setTextColor(100, 116, 139);
    pdf.text('Generated via Warranty Vault. Details are based on user-entered records.', margin, footerY);
    pdf.text(`${index} / ${pageCount}`, pageWidth - margin, footerY, { align: 'right' });
  }

  pdf.save('Warranty-Vault-Complete-Report.pdf');
  return pdf;
}
