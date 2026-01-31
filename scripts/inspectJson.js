const XLSX = require('xlsx');
const path = require('path');
const excelPath = path.join(__dirname, '../testData/assignment.xlsx');
const workbook = XLSX.readFile(excelPath);
const sheet = workbook.Sheets[workbook.SheetNames[0]];
const objs = XLSX.utils.sheet_to_json(sheet);
console.log('Total rows:', objs.length);
console.log(JSON.stringify(objs.slice(0,10), null, 2));
