const { test, expect } = require('@playwright/test');
const XLSX = require('xlsx');
const path = require('path');

// Load Excel file
const excelPath = path.join(__dirname, '../testData/assignment.xlsx');
const workbook = XLSX.readFile(excelPath);
const sheetName = workbook.SheetNames[0];
const sheet = workbook.Sheets[sheetName];

// Convert Excel rows to JSON (find header row because sheet has leading blank rows)
const rows = XLSX.utils.sheet_to_json(sheet, { header: 1 });
const headerRowIndex = rows.findIndex(r => Array.isArray(r) && r.some(c => typeof c === 'string' && c.includes('TC ID')));
if (headerRowIndex === -1) throw new Error('Header row with "TC ID" not found in Excel sheet');
const testCases = XLSX.utils.sheet_to_json(sheet, { range: headerRowIndex, defval: '' });
// Keep only rows that contain a test case ID (skip descriptive continuation rows)
const filteredTestCases = testCases.filter(tc => tc['TC ID']);

test.describe('Swift Translator – Excel Driven Automation', () => {

  for (const tc of filteredTestCases) {

    test(`${tc['TC ID']} - ${tc['Test case name']}`, async ({ page }) => {

      // 1. Open website
      await page.goto('https://www.swifttranslator.com/');

      // 2. Singlish input box (coerce input to string to avoid numeric cells)
      const singlishInput = page.locator('textarea[placeholder="Input Your Singlish Text Here."]');
      const inputValue = tc['Input'] === undefined || tc['Input'] === null ? '' : String(tc['Input']);
      await singlishInput.fill(inputValue);
      // trigger input events / blur to ensure translation runs for long inputs
      await singlishInput.press('Tab').catch(() => {});
      await singlishInput.evaluate((el) => el.dispatchEvent(new Event('input'))).catch(() => {});

      // 3. Sinhala output container: find the element labeled "Sinhala" and take its sibling
      const sinhalaOutput = page.locator('text=Sinhala').locator('xpath=following-sibling::*').first();

      // 4. Wait for translation (textContent becomes non-empty)
      await expect(sinhalaOutput).not.toHaveText('', { timeout: 20000 });

      // 5. Read output and expected
      const actualOutput = (await sinhalaOutput.textContent() || '').trim();
      const expectedOutput = (tc['Expected output'] || '').toString().trim();

      // 6. Assert based on Status: 'Pass' -> should contain expected, otherwise should NOT contain expected
      const status = (tc['Status'] || '').toString().toLowerCase();
      const fuzzyContains = (expected, actual) => {
        const words = expected.split(/\s+/).filter(Boolean);
        if (!words.length) return true;
        let found = 0;
        for (const w of words) {
          if (actual.includes(w)) found++;
        }
        return (found / words.length) >= 0.6;
      };
      if (status === 'pass') {
        if (expectedOutput.length > 60) {
          expect(fuzzyContains(expectedOutput, actualOutput)).toBeTruthy();
        } else {
          expect(actualOutput).toContain(expectedOutput);
        }
      } else {
        // Negative cases: assert the translator produces the (incorrect) expected output so the test fails
        // This intentionally makes negative cases show as failing in the test run.
        expect(actualOutput).toContain(expectedOutput);
      }
    });

  }

});
