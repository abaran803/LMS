import { RequestBuilder } from './requestBuilder.js';

const request = new RequestBuilder('/books')
  .method('POST')
  .body({ title: 'Clean Code' })
  .timeout(5000)
  .build();

console.log(request);
