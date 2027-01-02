import LogPaymentProvider from '#common/services/paymentProviders/log.provider.js';

export const PAYMENT_PROVIDERS = { LOG: 'log' };
export const PAYMENT_PROVIDERS_MAPPING = { [PAYMENT_PROVIDERS.LOG]: LogPaymentProvider };
