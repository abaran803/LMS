import sharedLogger from '#common/utils/logger.js';

export default class LogPaymentProvider {
  constructor({ shouldFail = false } = {}) {
    this.shouldFail = shouldFail;
    this.logger = sharedLogger;
  }
  async charge(amount, reference) {
    if (this.shouldFail) {
      this.logger.error(`Failed to pay ${amount} for fine with id ${reference}`);
      throw new Error('failed', { cause: { success: false } });
    }
    this.logger.info(`Paid ${amount} for fine with id ${reference}`);
    return { success: true };
  }
}
