"use client";

import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import {
  formatKarachiDateTime,
  formatPKR,
  getKarachiDateString,
} from "@/lib/format";
import type { ExportTransactionsPayload } from "@/models/transaction";

const TYPE_LABELS: Record<"all" | "credit" | "debit", string> = {
  all: "All Transactions",
  credit: "Added (Credits) Only",
  debit: "Deducted (Debits) Only",
};

const CATEGORY_LABELS: Record<string, string> = {
  salary: "Salary",
  withdrawal: "Withdrawal",
  correction: "Correction",
};

function formatRangeDescription(filters: ExportTransactionsPayload["filters"]) {
  const typeLabel = TYPE_LABELS[filters.type];
  let dateLabel = "All dates";
  if (filters.from && filters.to) {
    dateLabel = `${filters.from} to ${filters.to}`;
  } else if (filters.from) {
    dateLabel = `From ${filters.from}`;
  } else if (filters.to) {
    dateLabel = `Up to ${filters.to}`;
  }
  return `Filter: ${typeLabel}  |  Date Range: ${dateLabel}`;
}

export function generateTransactionsPdf(data: ExportTransactionsPayload): void {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "pt",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const marginX = 40;

  // Header
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(24, 24, 27);
  doc.text("Money Tracker — Transaction Report", marginX, 46);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Generated: ${formatKarachiDateTime(data.generatedAt)} (Asia/Karachi)`,
    marginX,
    63
  );
  doc.text(formatRangeDescription(data.filters), marginX, 77);

  // Summary strip (4 metric boxes)
  const summaryY = 92;
  const summaryHeight = 46;
  const gap = 8;
  const boxWidth = (pageWidth - marginX * 2 - gap * 3) / 4;

  const summaryItems: {
    label: string;
    value: string;
    color: [number, number, number];
  }[] = [
    {
      label: "Opening Balance",
      value: formatPKR(data.summary.openingBalance),
      color: [24, 24, 27],
    },
    {
      label: "Total Added",
      value: `+${formatPKR(data.summary.totalAdded)}`,
      color: [5, 150, 105],
    },
    {
      label: "Total Deducted",
      value: `-${formatPKR(data.summary.totalDeducted)}`,
      color: [225, 29, 72],
    },
    {
      label: "Closing Balance",
      value: formatPKR(data.summary.closingBalance),
      color: [24, 24, 27],
    },
  ];

  summaryItems.forEach((item, i) => {
    const x = marginX + i * (boxWidth + gap);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(x, summaryY, boxWidth, summaryHeight, 4, 4, "FD");

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(item.label, x + 8, summaryY + 16);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    doc.setTextColor(item.color[0], item.color[1], item.color[2]);
    doc.text(item.value, x + 8, summaryY + 34);
  });

  // Table rows
  const tableRows = data.transactions.map((tx, idx) => {
    const isCredit = tx.type === "credit";
    return [
      String(idx + 1),
      formatKarachiDateTime(tx.createdAt),
      isCredit ? "Credit" : "Debit",
      CATEGORY_LABELS[tx.category] ?? tx.category,
      tx.note ?? "—",
      `${isCredit ? "+" : "-"}${formatPKR(tx.amount)}`,
      formatPKR(tx.balanceAfter),
    ];
  });

  autoTable(doc, {
    startY: summaryY + summaryHeight + 16,
    margin: { left: marginX, right: marginX, bottom: 44 },
    head: [
      [
        "#",
        "Date & Time",
        "Type",
        "Category",
        "Note",
        "Amount (PKR)",
        "Balance After",
      ],
    ],
    body:
      tableRows.length > 0
        ? tableRows
        : [["—", "No transactions in this range", "—", "—", "—", "—", "—"]],
    theme: "striped",
    showHead: "everyPage",
    styles: {
      font: "helvetica",
      fontSize: 8.5,
      cellPadding: 6,
      textColor: [39, 39, 42],
      valign: "middle",
    },
    headStyles: {
      fillColor: [24, 24, 27],
      textColor: [255, 255, 255],
      fontStyle: "bold",
      fontSize: 8.5,
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: {
      0: { cellWidth: 26, halign: "center" },
      1: { cellWidth: 102 },
      2: { cellWidth: 44 },
      3: { cellWidth: 62 },
      4: { cellWidth: "auto" },
      5: { cellWidth: 78, halign: "right", fontStyle: "bold" },
      6: { cellWidth: 78, halign: "right" },
    },
    didParseCell(hookData) {
      if (hookData.section !== "body" || data.transactions.length === 0) return;
      const tx = data.transactions[hookData.row.index];
      if (!tx) return;

      // Color credits green and debits red on Type (col 2) and Amount (col 5)
      if (hookData.column.index === 2 || hookData.column.index === 5) {
        if (tx.type === "credit") {
          hookData.cell.styles.textColor = [5, 150, 105];
        } else {
          hookData.cell.styles.textColor = [225, 29, 72];
        }
      }
    },
  });

  // Page numbers in footer: "Page X of Y"
  const totalPages = doc.getNumberOfPages();
  const pageHeight = doc.internal.pageSize.getHeight();
  for (let page = 1; page <= totalPages; page++) {
    doc.setPage(page);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(113, 113, 122);
    doc.text(`Page ${page} of ${totalPages}`, pageWidth - marginX, pageHeight - 22, {
      align: "right",
    });
    doc.text("Money Tracker — Private Ledger", marginX, pageHeight - 22);
  }

  const filename = `money-tracker-logs-${getKarachiDateString(new Date(data.generatedAt))}.pdf`;
  doc.save(filename);
}
