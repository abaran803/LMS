import sharedFileLogger from './fileLogger.js';
import sharedConsoleLogger from './consoleLogger.js';
import { LoggerService } from './logger.service.js';

export class LoggerModule {
  constructor({ fileLogger = sharedFileLogger, consoleLogger = sharedConsoleLogger } = {}) {
    this.fileLogger = fileLogger;
    this.consoleLogger = consoleLogger;
    const loggerService = new LoggerService({
      loggerChannels: [this.fileLogger, this.consoleLogger],
    });
    this.service = loggerService;
  }
}
