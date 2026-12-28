export class ConsoleLogger {
  channel = 'log';
  constructor() {}
  show({ time = Date.now(), level = 'info', text }) {
    try {
      console.log(`{level: ${level},time: ${time}, msg: ${text}}`);
    } catch (err) {
      throw new Error(`Unable to log using ${this.channel}`, { cause: err });
    }
  }
}

export default new ConsoleLogger();
