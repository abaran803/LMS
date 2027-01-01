import { ALLOWED_DELIVERY_TYPES, DELIVERY_TYPE_MAPPING } from './checkout.constants.js';

export default class Checkout {
  constructor(deliveryType) {
    this.deliveryType = this.#getRule(deliveryType);
  }
  #getRule(type) {
    if (!(type in ALLOWED_DELIVERY_TYPES)) {
      return DELIVERY_TYPE_MAPPING[type];
    }
    throw new Error('Incorrect delivery type selected');
  }
  getTotal(order) {
    return order.itemsTotal + this.deliveryType.calculateDeliveryCharges(order);
  }
}
