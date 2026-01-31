const XLSX = require('xlsx');
const path = require('path');
const excelPath = path.join(__dirname, '../testData/assignment.xlsx');
const workbook = XLSX.readFile(excelPath);
const sheetName = workbook.SheetNames[0];
const sheet = workbook.Sheets[sheetName];
const rows = XLSX.utils.sheet_to_json(sheet, { header: 1 });
console.log(JSON.stringify(rows, null, 2));
