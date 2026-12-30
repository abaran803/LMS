import Exporter from './exporter.js';

class CSVExporter extends Exporter {
  assignName() {
    this.fileName = 'export.csv';
  }

  toCsv(rows) {
    if (!Array.isArray(rows) || rows.length === 0) return '';

    const headers = [...new Set(rows.flatMap((row) => Object.keys(row)))];

    const escapeCell = (value) => {
      const text =
        value === null || value === undefined
          ? ''
          : typeof value === 'object'
            ? JSON.stringify(value)
            : String(value);

      return `"${text.replace(/"/g, '""')}"`;
    };

    return [
      headers.map(escapeCell).join(','),
      ...rows.map((row) => headers.map((header) => escapeCell(row[header])).join(',')),
    ].join('\n');
  }

  convertData(rows) {
    this.data = this.toCsv(rows);
  }
}

export default CSVExporter;
