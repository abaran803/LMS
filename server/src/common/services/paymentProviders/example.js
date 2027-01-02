import createPaymentProvider from '#common/services/paymentProviders/index.js';
import config from '#config/index.js';

const logHandler = async (amount, fineId, provider = config.PAYMENT_PROVIDER) => {
  try {
    const providerInstance = createPaymentProvider({ provider });
    const res = await providerInstance.charge(amount, fineId);
    console.log(res);
  } catch (err) {
    console.log(err.message);
  }
};

const main = () => {
  logHandler(10, 'fake-fine-id1');
  logHandler(20, 'fake-fine-id2', 'paypal');
};

main();
