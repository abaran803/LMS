// React Query keys, one factory per resource. Keys are hierarchical, so a parent key matches
// every key under it: invalidating `QUERY_KEYS.users.all` refetches every user query, while
// `QUERY_KEYS.users.detail(userId)` targets one user. Never write a query key by hand elsewhere.
//
// Shape of a resource's factory (add only the keys a screen uses):
//   all              ['<resource>']
//   lists()          ['<resource>', 'list']
//   list(params)     ['<resource>', 'list', params]   params: filters, sort, page
//   details()        ['<resource>', 'detail']
//   detail(id)       ['<resource>', 'detail', id]

const userKeys = Object.freeze({
  all: ['users'],
  me: () => [...userKeys.all, 'me'],
  lists: () => [...userKeys.all, 'list'],
  list: (params) => [...userKeys.lists(), params],
  details: () => [...userKeys.all, 'detail'],
  detail: (userId) => [...userKeys.details(), userId],
});

const bookKeys = Object.freeze({
  all: ['books'],
  lists: () => [...bookKeys.all, 'list'],
  list: (params) => [...bookKeys.lists(), params],
  details: () => [...bookKeys.all, 'detail'],
  detail: (bookId) => [...bookKeys.details(), bookId],
});

// The signed-in user's loans and fines. `mine()` is their open loans (`GET /loans/me`),
// `history(params)` one page of their borrowing history (`GET /loans/history`), `fines(params)` one
// page of their fines with the summary (`GET /loans/fines`). Fines sit under `loans` so returning,
// renewing or borrowing (which invalidate `loans.all`) refreshes them too.
const loanKeys = Object.freeze({
  all: ['loans'],
  mine: () => [...loanKeys.all, 'me'],
  histories: () => [...loanKeys.all, 'history'],
  history: (params) => [...loanKeys.histories(), params],
  fineLists: () => [...loanKeys.all, 'fines'],
  fines: (params) => [...loanKeys.fineLists(), params],
});

// The signed-in user's reservations. `mine()` is their active ones (`GET /reservations/me`).
const reservationKeys = Object.freeze({
  all: ['reservations'],
  mine: () => [...reservationKeys.all, 'me'],
});

export const QUERY_KEYS = Object.freeze({
  users: userKeys,
  books: bookKeys,
  loans: loanKeys,
  reservations: reservationKeys,
});
