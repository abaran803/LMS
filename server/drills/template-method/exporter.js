class Exporter {
  export(rows) {
    this.fileName = null;
    this.data = null;
    this.validateEmptiness(rows);
    this.assignName();
    this.convertData(rows);
    return { fileName: this.fileName, content: this.data };
  }

  validateEmptiness(rows) {
    if (!Array.isArray(rows)) {
      throw new Error('Incorrect data type');
    }
    if (rows.length === 0) {
      throw new Error('There is no row');
    }
  }

  assignName() {
    throw new Error('Implement assign name method in child class');
  }

  convertData(_rows) {
    throw new Error('Implement convert data method in child class');
  }
}

export default Exporter;
