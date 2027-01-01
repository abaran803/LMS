import ExpressDelivery from './express.delivery.js';
import PickupDelivery from './pickup.delivery.js';
import StandardDelivery from './standard.delivery.js';

export const ALLOWED_DELIVERY_TYPES = {
  EXPRESS: 'express',
  PICKUP: 'pickup',
  STANDARD: 'standard',
};

export const DELIVERY_TYPE_MAPPING = {
  [ALLOWED_DELIVERY_TYPES.EXPRESS]: new ExpressDelivery(),
  [ALLOWED_DELIVERY_TYPES.PICKUP]: new PickupDelivery(),
  [ALLOWED_DELIVERY_TYPES.STANDARD]: new StandardDelivery(),
};
