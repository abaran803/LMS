import sharedFileLogger from './fileLogger.js';
import sharedConsoleLogger from './consoleLogger.js';
import { LoggerService } from './logger.service.js';

export class LoggerModule {
  constructor({ loggerChannels = [sharedFileLogger, sharedConsoleLogger] } = {}) {
    const loggerService = new LoggerService({
      loggerChannels,
    });
    this.service = loggerService;
  }
}
