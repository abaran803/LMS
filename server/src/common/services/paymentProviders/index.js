import { PAYMENT_PROVIDERS } from '#common/constants/payment.constants.js';
import LogPaymentProvider from '#common/services/paymentProviders/log.provider.js';

export const PAYMENT_PROVIDERS_MAPPING = { [PAYMENT_PROVIDERS.LOG]: LogPaymentProvider };

const createPaymentProvider = (paymentConfig) => {
  const { provider } = paymentConfig;
  const isProviderExist = Object.values(PAYMENT_PROVIDERS).some((p) => p === provider);
  if (!isProviderExist) {
    throw new Error(`Error: Unknown payment provider ${provider}`);
  }
  return new PAYMENT_PROVIDERS_MAPPING[provider]();
};

export default createPaymentProvider;
