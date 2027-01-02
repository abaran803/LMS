import createPaymentProvider from '#common/services/paymentProviders/index.js';
import LogPaymentProvider from '#common/services/paymentProviders/log.provider.js';
const logHandler = async (amount, fineId, provider, shouldFail = false) => {
  try {
    createPaymentProvider({ provider });
    const logProvider = shouldFail
      ? new LogPaymentProvider({ shouldFail })
      : new LogPaymentProvider();
    const res = await logProvider.charge(amount, fineId);
    console.log(res);
  } catch (err) {
    console.log(`Error: ${err.message}`);
  }
};

const main = () => {
  logHandler(10, 'fake-fine-id1', 'log');
  logHandler(20, 'fake-fine-id2', 'paypal', true);
};

main();
