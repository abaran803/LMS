import fs from 'fs';
import path from 'path';

export class FileLogger {
  constructor() {}
  show({ time = Date.now(), level = 'info', text }) {
    const readableDateTime = new Date(time).toLocaleString();
    const logToBeWrite = `{level: ${level}],time: ${readableDateTime}, msg: ${text}}\n`;
    const filePath = path.join(process.cwd(), 'server/drills/logger/loggerData/file.txt');
    fs.appendFileSync(filePath, logToBeWrite);
  }
}

export default new FileLogger();
