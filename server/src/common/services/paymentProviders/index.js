import { PAYMENT_PROVIDERS } from '#common/constants/payment.constants.js';

const createPaymentProvider = (paymentConfig) => {
  const isProviderExist = Object.values(PAYMENT_PROVIDERS).some(
    (p) => p === paymentConfig.provider,
  );
  if (!isProviderExist) {
    throw new Error(`Error: Unknown payment provider ${paymentConfig.provider}`);
  }
  return {
    success: true,
  };
};

export default createPaymentProvider;
