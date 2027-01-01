import LogPaymentProvider from '#common/services/paymentProviders/log.provider.js';
const logHandler = (amount, fineId, shouldFail = false) => {
  const logProvider = shouldFail
    ? new LogPaymentProvider({ shouldFail })
    : new LogPaymentProvider();
  logProvider
    .charge(amount, fineId)
    .then((res) => console.log(res))
    .catch((err) => console.log(err.message));
};

const main = () => {
  logHandler(10, 'fake-fine-id1');
  logHandler(20, 'fake-fine-id2', true);
};

main();
