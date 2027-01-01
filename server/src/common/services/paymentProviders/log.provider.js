import asyncPrint from '#common/services/paymentProviders/asyncPrint.js';

export default class LogPaymentProvider {
  constructor({ shouldFail = false } = {}) {
    this.shouldFail = shouldFail;
  }
  async charge(amount, reference) {
    if (this.shouldFail) {
      throw new Error(`Failed to pay fine ${amount} for fine with id ${reference}`);
    }
    const result = await asyncPrint(amount, reference);
    return result;
  }
}
