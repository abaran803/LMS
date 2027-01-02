import {
  PAYMENT_PROVIDERS,
  PAYMENT_PROVIDERS_MAPPING,
} from '#common/constants/payment.constants.js';

const createPaymentProvider = (paymentConfig) => {
  const { provider } = paymentConfig;
  const isProviderExist = Object.values(PAYMENT_PROVIDERS).some((p) => p === provider);
  if (!isProviderExist) {
    throw new Error(`Error: Unknown payment provider ${provider}`);
  }
  return new PAYMENT_PROVIDERS_MAPPING[provider]();
};

export default createPaymentProvider;
