import { expect, test } from '@playwright/test';

test.describe('CEE Prep Nepal Public & Auth Smoke Suite', () => {
  test('homepage renders cleanly with no horizontal overflow on desktop and mobile', async ({
    page,
  }) => {
    await page.goto('/');

    await expect(
      page.getByRole('heading', { name: /Prepare Smarter\. Practice Better\. Get CEE Ready\./i })
    ).toBeVisible();
    await expect(page.getByRole('link', { name: /Start Free Mock Test/i }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: /Explore Plans/i })).toBeVisible();

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(hasHorizontalOverflow).toBe(false);
  });

  test('pricing page displays official NPR tiers accurately', async ({ page }) => {
    await page.goto('/pricing');
    await expect(page.getByText('NPR 0', { exact: true })).toBeVisible();
    await expect(page.getByText('NPR 200', { exact: true })).toBeVisible();
    await expect(page.getByText('NPR 350', { exact: true })).toBeVisible();
    await expect(page.getByText('NPR 1,000', { exact: true })).toBeVisible();
  });

  test('syllabus page renders all 5 MEC subjects cleanly', async ({ page }) => {
    await page.goto('/syllabus');
    await expect(page.getByRole('heading', { name: 'Physics' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Chemistry' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Botany' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Zoology' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Mental Agility Test' })).toBeVisible();
  });

  test('exam pattern page renders 200-question blueprint and scoring example', async ({ page }) => {
    await page.goto('/exam-pattern');
    await expect(page.getByText('Physics')).toBeVisible();
    await expect(page.getByText('Mental Agility Test')).toBeVisible();
    await expect(page.getByText(/142\.5\/200/)).toBeVisible();
  });

  test('private dashboard redirects unauthenticated visitors or prompts setup', async ({
    page,
  }) => {
    await page.goto('/dashboard');
    await expect(page.locator('body')).toContainText(/Log in|Supabase Environment Not Configured/i);
  });
});
