import { BORROW_MESSAGES } from '#modules/borrow/borrow.constants.js';
import { BorrowingPolicy } from '#modules/borrow/borrowing.policy.js';
import { describe, expect, it } from 'vitest';

describe('BorrowingPolicy', () => {
  const openLoans = [
    {
      bookId: 'fff39462-d867-4719-8393-337393e72008',
      dueAt: new Date('2027-03-24T03:14:55.513Z'),
    },
    {
      bookId: 'ffff4232-75bf-403f-8cd9-56cdg4a30dod',
      dueAt: new Date('2027-01-13T11:53:22.485Z'),
    },
  ];
  const bookId = 'fffc6d44-298a-4b30-b2fe-bd1c751a3ccf';
  const hasUnpaidLoans = false;
  const reservations = [];

  it('fails at already borrowed same book', () => {
    const tempBookId = 'fff39462-d867-4719-8393-337393e72008';
    const borrowingPolicy = new BorrowingPolicy();
    expect(() =>
      borrowingPolicy.assertCanTakeIt({
        openLoans,
        bookId: tempBookId,
        currentTime: Date.now(),
        hasUnpaidLoans,
        reservations,
      }),
    ).toThrow(BORROW_MESSAGES.ALREADY_BORROWED);
  });

  it('fails at overdue loans', () => {
    const borrowingPolicy = new BorrowingPolicy();
    expect(() =>
      borrowingPolicy.assertCanTakeIt({
        openLoans,
        bookId,
        currentTime: new Date(Date.now() + 18 * 24 * 60 * 60 * 1000),
        hasUnpaidLoans,
        reservations,
      }),
    ).throw(BORROW_MESSAGES.OVERDUE_LOANS);
  });

  it('fails at unpaid loans', () => {
    const tempHasUnpaidLoans = true;
    const borrowingPolicy = new BorrowingPolicy();
    expect(() =>
      borrowingPolicy.assertCanTakeIt({
        openLoans,
        bookId,
        currentTime: Date.now(),
        hasUnpaidLoans: tempHasUnpaidLoans,
        reservations,
      }),
    ).throw(BORROW_MESSAGES.UNPAID_FINES);
  });

  it('fails at maximum borrow limit reached', () => {
    const tempOpenLoans = [
      ...openLoans,
      {
        bookId: 'ffff38f9-6263-46bf-89bf-c79ef0ea5b10',
        dueAt: new Date('2027-01-13T11:53:39.989Z'),
      },
    ];
    const borrowingPolicy = new BorrowingPolicy();
    expect(() =>
      borrowingPolicy.assertCanTakeIt({
        openLoans: tempOpenLoans,
        bookId,
        currentTime: Date.now(),
        hasUnpaidLoans,
        reservations,
      }),
    ).throw(BORROW_MESSAGES.LOAN_LIMIT_REACHED);
  });

  it('borrows already reserved book', () => {
    const tmpReservation = [
      ...reservations,
      {
        id: 'b2b3bb77-8011-441c-999d-cd47032d3ac2',
        bookId: 'ffff4232-75bf-403f-8cd9-56cdcea30d0c',
      },
    ];
    const tmpBookId = 'ffff4232-75bf-403f-8cd9-56cdcea30d0c';
    const borrowingPolicy = new BorrowingPolicy();
    expect(
      borrowingPolicy.assertCanTakeIt({
        openLoans,
        bookId: tmpBookId,
        currentTime: Date.now(),
        hasUnpaidLoans,
        reservations: tmpReservation,
      }),
    ).toBe(true);
  });

  it('borrows a new book', () => {
    const tmpOpenLoans = [];
    const borrowingPolicy = new BorrowingPolicy();
    expect(
      borrowingPolicy.assertCanTakeIt({
        openLoans: tmpOpenLoans,
        bookId,
        currentTime: Date.now(),
        hasUnpaidLoans,
        reservations,
      }),
    ).toEqual(true);
  });
});
