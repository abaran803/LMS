const asyncPrint = (amount, reference) => {
  const promise = new Promise(
    (resolveInner) => {
      setTimeout(() => {
        resolveInner(`Paid ${amount} for fine with id ${reference}`);
      }, 2000);
    },
    (rejecterInner) => {
      rejecterInner(`Failed to pay ${amount} for fine with id ${reference}`);
    },
  );
  return promise;
};

export default asyncPrint;
