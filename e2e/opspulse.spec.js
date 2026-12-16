import { expect, test } from '@playwright/test';

test.describe('OpsPulse E2E User Flows', () => {
  test('logs in as demo operator, views dashboard, creates a service, and manages an incident', async ({
    page,
  }) => {
    await page.goto('/login');
    await expect(page.getByRole('heading', { name: /sign in to opspulse/i })).toBeVisible();

    await page.getByLabel(/email address/i).fill('demo@opspulse.dev');
    await page.getByLabel(/password/i).fill('DemoPass123!');
    await page.getByRole('button', { name: /sign in/i }).click();

    // Overview dashboard loads with seeded data
    await expect(page.getByRole('heading', { name: /infrastructure overview/i })).toBeVisible();
    await expect(page.getByText('Auth Gateway API')).toBeVisible();

    // Navigate to Services and create a new service
    await page.getByRole('link', { name: /^services$/i }).click();
    await expect(page.getByRole('heading', { name: /monitored services/i })).toBeVisible();

    await page.getByRole('button', { name: /add service/i }).click();
    await page.getByLabel(/service name/i).fill('E2E Test Endpoint');
    await page.getByLabel(/endpoint url/i).fill('https://example.com/health');
    await page.getByRole('button', { name: /create service/i }).click();

    await expect(page.getByText('E2E Test Endpoint').first()).toBeVisible();

    // Navigate to Incidents and open a manual incident
    await page.getByRole('link', { name: /^incidents$/i }).click();
    await expect(page.getByRole('heading', { name: /^incidents$/i })).toBeVisible();

    await page.getByRole('button', { name: /open incident/i }).click();
    await page.getByLabel(/affected service/i).selectOption({ index: 1 });
    await page.getByLabel(/incident title/i).fill('E2E Latency Spike');
    await page.getByRole('dialog').getByRole('button', { name: /^open incident$/i }).click();

    await expect(page.getByText('E2E Latency Spike').first()).toBeVisible();

    // Navigate to Activity Logs
    await page.getByRole('link', { name: /activity logs/i }).click();
    await expect(page.getByRole('heading', { name: /activity logs/i })).toBeVisible();
    await expect(page.getByText(/E2E Test Endpoint/i).first()).toBeVisible();
  });
});
