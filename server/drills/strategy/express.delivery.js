export default class ExpressDelivery {
  calculateDeliveryCharges(order) {
    return 100 + 10 * order.weightKg;
  }
}
