import sharedLogger from '#common/utils/logger.js';

export default class LogPaymentProvider {
  constructor({ shouldFail = false, logger = sharedLogger } = {}) {
    this.shouldFail = shouldFail;
    this.logger = logger;
  }
  async charge(amount, reference) {
    if (this.shouldFail) {
      this.logger.error(`Failed to pay ${amount} for fine with id ${reference}`);
      return { success: false };
    }
    this.logger.info(`Paid ${amount} for fine with id ${reference}`);
    return { success: true };
  }
}
