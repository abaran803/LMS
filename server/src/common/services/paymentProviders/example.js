import createPaymentProvider from '#common/services/paymentProviders/index.js';
const logHandler = async (amount, fineId, provider) => {
  try {
    const providerInstance = createPaymentProvider({ provider });
    const res = await providerInstance.charge(amount, fineId);
    console.log(res);
  } catch (err) {
    console.log(err.message);
  }
};

const main = () => {
  logHandler(10, 'fake-fine-id1', 'log');
  logHandler(20, 'fake-fine-id2', 'paypal');
};

main();
