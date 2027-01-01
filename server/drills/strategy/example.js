import { ALLOWED_DELIVERY_TYPES, DELIVERY_TYPE_MAPPING } from './checkout.constants.js';
import Checkout from './checkout.js';

const getRule = (type) => {
  const exists = Object.values(ALLOWED_DELIVERY_TYPES).find((o) => o === type);
  if (exists) {
    return DELIVERY_TYPE_MAPPING[type];
  }
  throw new Error('Incorrect delivery type selected');
};

const calculateDeliveryChangesAndPrint = (order, type) => {
  try {
    const calculateStandardDeliveryCharges = new Checkout(getRule(type)).getTotal(order);
    console.log(calculateStandardDeliveryCharges, `${type} delivery changes`);
  } catch (err) {
    console.log(err.message);
  }
};

const main = () => {
  const order = { itemsTotal: 500, weightKg: 3 };
  calculateDeliveryChangesAndPrint(order, ALLOWED_DELIVERY_TYPES.STANDARD);
  calculateDeliveryChangesAndPrint(order, ALLOWED_DELIVERY_TYPES.EXPRESS);
  calculateDeliveryChangesAndPrint(order, ALLOWED_DELIVERY_TYPES.PICKUP);
};

main();
