import { test, expect } from '@playwright/test';

test('register, create application, move stage, add task', async ({ page }) => {
  const email = `e2e-${Date.now()}@jobtracker.dev`;

  await page.goto('/register');
  await page.fill('input[placeholder="Alex Rivera"]', 'E2E Tester');
  await page.fill('input[type="email"]', email);
  await page.fill('input[type="password"]', 'password123');
  await page.click('button[type="submit"]');

  await expect(page).toHaveURL(/\/dashboard/);

  await page.click('button:has-text("New Application")');
  await page.fill('input[placeholder="Role Title *"]', 'Platform Engineer');
  await page.fill('input[placeholder="Company Name"]', 'CloudScale');
  await page.click('button:has-text("Create Application")');

  await expect(page.locator('text=Platform Engineer')).toBeVisible();
  await page.click('text=Platform Engineer');
  await expect(page.locator('text=Tasks & Reminders')).toBeVisible();

  await page.selectOption('select >> nth=1', 'APPLIED');
  await page.fill('input[placeholder="e.g., Follow up with recruiter"]', 'Send follow-up email');
  await page.click('button:has-text("Add")');
  await expect(page.locator('text=Send follow-up email')).toBeVisible();
});
