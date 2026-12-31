import { BORROW_MESSAGES } from '#modules/borrow/borrow.constants.js';
import BorrowingPolicy from '#modules/borrow/borrowing.policy.js';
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
  const hasUnpaidFines = false;
  const reservations = [];
  const currentTime = new Date('2026-12-29T11:53:39.989Z');

  const borrowingPolicy = new BorrowingPolicy();
  it('fails at already borrowed same book', () => {
    const tempBookId = 'fff39462-d867-4719-8393-337393e72008';
    expect(() =>
      borrowingPolicy.assertCanTakeIt({
        openLoans,
        bookId: tempBookId,
        currentTime,
        hasUnpaidFines,
        reservations,
      }),
    ).throw(BORROW_MESSAGES.ALREADY_BORROWED);
  });

  it('fails at overdue loans', () => {
    expect(() =>
      borrowingPolicy.assertCanTakeIt({
        openLoans,
        bookId,
        currentTime: new Date(currentTime.getTime() + 18 * 24 * 60 * 60 * 1000),
        hasUnpaidFines,
        reservations,
      }),
    ).throw(BORROW_MESSAGES.OVERDUE_LOANS);
  });

  it('fails at unpaid loans', () => {
    const temphasUnpaidFines = true;
    expect(() =>
      borrowingPolicy.assertCanTakeIt({
        openLoans,
        bookId,
        currentTime,
        hasUnpaidFines: temphasUnpaidFines,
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
    expect(() =>
      borrowingPolicy.assertCanTakeIt({
        openLoans: tempOpenLoans,
        bookId,
        currentTime,
        hasUnpaidFines,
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
    expect(
      borrowingPolicy.assertCanTakeIt({
        openLoans,
        bookId: tmpBookId,
        currentTime,
        hasUnpaidFines,
        reservations: tmpReservation,
      }),
    ).toBe(true);
  });

  it('borrows a new book', () => {
    const tmpOpenLoans = [];
    expect(
      borrowingPolicy.assertCanTakeIt({
        openLoans: tmpOpenLoans,
        bookId,
        currentTime,
        hasUnpaidFines,
        reservations,
      }),
    ).toEqual(true);
  });

  it('fails on borrow new book after total held limit reached', () => {
    const tmpReservations = [
      {
        id: 'cd1b1ed6-8330-4aac-a188-a160efe8d86b',
        bookId: 'fff949e2-84d7-4257-9699-560efe2830ad',
      },
    ];
    const tmpBookId = 'ffff8562-75bf-403f-8cd9-56ccdea3088c';
    expect(() =>
      borrowingPolicy.assertCanTakeIt({
        openLoans,
        bookId: tmpBookId,
        currentTime,
        hasUnpaidFines,
        reservations: tmpReservations,
      }),
    ).throw(BORROW_MESSAGES.LOAN_LIMIT_REACHED);
  });
});
