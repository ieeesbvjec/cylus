import Razorpay from 'razorpay';

export function createRazorpayGateway({ getKeyId, getKeySecret }) {
  function client() {
    if (process.env.FUNCTIONS_EMULATOR === 'true') throw new Error('External payments disabled locally.');
    const gateway = new Razorpay({ key_id: getKeyId(), key_secret: getKeySecret() });
    gateway.api.rq.defaults.timeout = 8000;
    return gateway;
  }

  return {
    getPublicKeyId: () => getKeyId(),
    createOrder: (order) => client().orders.create(order),
    async findOrderByReceipt(receipt) {
      const result = await client().orders.all({ receipt, count: 10 });
      const matches = result.items.filter(order => order.receipt === receipt);
      if (matches.length > 1 || (result.items.length && !matches.length)) throw new Error('Ambiguous receipt lookup.');
      return matches[0] ?? null;
    },
    fetchPayment: (paymentId) => client().payments.fetch(paymentId),
    fetchOrder: (orderId) => client().orders.fetch(orderId),
    fetchPaymentsForOrder: (orderId) => client().orders.fetchPayments(orderId),
  };
}
