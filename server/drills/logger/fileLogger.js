import fs from 'fs';
import path from 'path';

export class FileLogger {
  channel = 'file';

  constructor({ logPath = 'loggerData/file.txt' } = {}) {
    this.logPath = logPath;
  }
  show({ time = Date.now(), level = 'info', text }) {
    try {
      const readableDateTime = new Date(time).toLocaleString();
      const logToBeWrite = `{level: ${level},time: ${readableDateTime}, msg: ${text}}\n`;
      const filePath = path.join(process.cwd(), this.logPath);
      fs.appendFileSync(filePath, logToBeWrite);
    } catch (err) {
      throw new Error(`Unable to log using ${this.channel}`, { cause: err });
    }
  }
}

export default new FileLogger();
