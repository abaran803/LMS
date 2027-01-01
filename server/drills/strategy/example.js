import { ALLOWED_DELIVERY_TYPES } from './checkout.constants.js';
import Checkout from './checkout.js';

const calculateDeliveryChangesAndPrint = (order, type) => {
  try {
    const calculateStandardDeliveryCharges = new Checkout(type).getTotal(order);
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
