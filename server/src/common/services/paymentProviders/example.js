import LogPaymentProvider from '#common/services/paymentProviders/log.provider.js';
const logHandler = async (amount, fineId, shouldFail = false) => {
  const logProvider = shouldFail
    ? new LogPaymentProvider({ shouldFail })
    : new LogPaymentProvider();
  const res = await logProvider.charge(amount, fineId);
  console.log(res);
};

const main = () => {
  logHandler(10, 'fake-fine-id1');
  logHandler(20, 'fake-fine-id2', true);
};

main();
