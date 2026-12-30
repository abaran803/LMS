import CSVExporter from './csvExporter.js';
import JSONExporter from './jsonExporter.js';

const sampleData = [
  { name: 'Asha', age: 25 },
  { name: 'Ravi', age: 30 },
];

const csvResult = new CSVExporter().export(sampleData);
const jsonResult = new JSONExporter().export(sampleData);

console.log(csvResult);
console.log(jsonResult);
