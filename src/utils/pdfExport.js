import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatINR } from './format';

export const generatePDF = (result, inputs, userName = 'Valued User') => {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const years = result.inputs.years;

  const drawPageBorder = () => {
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.5);
    doc.rect(5, 5, 200, 287);
  };

  drawPageBorder();

  // Header
  doc.setFillColor(15, 23, 42);
  doc.rect(5, 5, 200, 45, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(28);
  doc.text('RetireWise', 15, 22);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(148, 163, 184);
  doc.text('A COMPREHENSIVE RETIREMENT WEALTH ANALYSIS', 15, 30);
  doc.line(15, 33, 85, 33);
  doc.setFontSize(12);
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.text(`PLAN PREPARED FOR: ${userName.toUpperCase()}`, 15, 42);
  doc.text(`DATE: ${new Date().toLocaleDateString('en-IN')}`, 160, 42);

  // glossary
  doc.setTextColor(30, 41, 59);
  doc.setFontSize(14);
  doc.text('1. Understanding the Core Concepts', 15, 62);
  autoTable(doc, {
    startY: 67,
    head: [['Term', 'Definition']],
    body: [
      ['Net Return', 'The portfolio growth after deducting management costs (Expense Ratio).'],
      ['Real Wealth', 'The value of your corpus in today\'s purchasing power, accounting for inflation.'],
      ['Sustainability', 'The estimated number of years your funds will last during retirement.'],
    ],
    styles: { fontSize: 9, cellPadding: 5 },
    headStyles: { fillColor: [30, 41, 59] },
    columnStyles: { 0: { fontStyle: 'bold', width: 45 } },
    margin: { left: 15, right: 15 },
  });

  // inputs
  const inputsY = doc.lastAutoTable.finalY + 12;
  doc.text('2. Your Planning Parameters', 15, inputsY);
  autoTable(doc, {
    startY: inputsY + 5,
    head: [['Parameter', 'Value']],
    body: [
      ['Monthly SIP', `₹${Number(inputs.monthlyInvestment).toLocaleString('en-IN')}`],
      ['Annual Step-Up', `${inputs.stepUpRate}%`],
      ['Gross Expected Return', `${inputs.annualReturn}%`],
      ['Expense Ratio', `${inputs.expenseRatio}%`],
      ['Net Expected Return', `${result.results.netReturnRate}%`],
      ['Planning Horizon', `${years} Years`],
    ],
    styles: { fontSize: 9, cellPadding: 5 },
    headStyles: { fillColor: [37, 99, 235] },
    margin: { left: 15, right: 15 },
  });

  // results
  const resultsY = doc.lastAutoTable.finalY + 12;
  doc.text('3. Strategic Wealth Projections', 15, resultsY);
  autoTable(doc, {
    startY: resultsY + 5,
    head: [['Strategic Result', 'Projected Value']],
    body: [
      ['Total Nominal Corpus', formatINR(result.results.nominalCorpus)],
      ['Real Wealth (Today\'s ₹)', formatINR(result.results.realCorpus)],
      ['Withdrawal (Future Value)', formatINR(result.results.monthlyIncomeFuture) + '/mo'],
      ['Sustainability Range', `${result.results.longevityYears} Years`],
      ['Confidence Level', result.results.confidence],
    ],
    styles: { fontSize: 9, cellPadding: 5 },
    headStyles: { fillColor: [16, 185, 129] },
    margin: { left: 15, right: 15 },
  });

  // footer
  const pageCount = doc.internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(`RetireWise Professional Financial Report | Page ${i} of ${pageCount}`, 15, 285);
    doc.setFontSize(7);
    doc.text('Disclaimer: Markets are unpredictable. This plan assumes steady returns. Real outcomes may vary.', 15, 290);
  }

  doc.save(`RetireWise_Pro_Report_${userName.replace(/\s+/g, '_')}.pdf`);
};
