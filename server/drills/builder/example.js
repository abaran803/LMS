import { RequestBuilder } from './requestBuilder.js';

const request1 = new RequestBuilder('/books')
  .method('POST')
  .body({ title: 'Clean Code' })
  .timeout(5000)
  .build();

const request2 = new RequestBuilder('/books').build();

const builder = new RequestBuilder('/books')
  .header('Accept', 'application/json')
  .header('X-Request-Id', 'abc')
  .query('genre', 'tech')
  .query('page', 2);

const first = builder.build();
const second = builder.query('page', 3).build();

console.log(request1);
console.log(request2);
console.log(first.header); // { Accept: 'application/json', 'X-Request-Id': 'abc' }
console.log(first.query); // { genre: 'tech', page: 2 }
console.log(second.query); // { genre: 'tech', page: 3 }
