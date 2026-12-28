export class ConsoleLogger {
  constructor() {}
  show({ time = Date.now(), level = 'info', text }) {
    console.log(`{level: ${level}],time: ${time}, msg: ${text}}`);
  }
}

export default new ConsoleLogger();
