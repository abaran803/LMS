import { LoggerModule } from './logger.module.js';

class Example {
  constructor() {
    const loggerModule = new LoggerModule();
    this.service = loggerModule.service;
  }
}

const main = () => {
  const exampleObject = new Example();
  const logger = exampleObject.service;
  logger.info('Hii');
};

main();
