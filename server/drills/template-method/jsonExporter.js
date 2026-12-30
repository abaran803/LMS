import Exporter from './exporter.js';

class JSONExporter extends Exporter {
  assignName() {
    this.fileName = 'export.json';
  }

  convertData(rows) {
    this.data = JSON.stringify(rows, null, 2);
  }
}

export default JSONExporter;
