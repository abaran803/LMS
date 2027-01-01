export default class Checkout {
  constructor(deliveryType) {
    this.deliveryType = deliveryType;
  }
  getTotal(order) {
    return order.itemsTotal + this.deliveryType.calculateDeliveryCharges(order);
  }
}
