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
  const { success, fail } = logger.info('Hii');
  success.forEach((element) => {
    console.log(element);
  });
  fail.forEach((element) => {
    console.log(element);
  });
};

main();
