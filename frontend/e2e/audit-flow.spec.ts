import { test, expect } from '@playwright/test';

test.describe('Privacy Auditor E2E Flow', () => {
  
  test('should load the dashboard and navigation', async ({ page }) => {
    // Go to the main dashboard
    await page.goto('/');
    
    // Expect a title "to contain" a substring.
    await expect(page).toHaveTitle(/Privacy Auditor/i);
    
    // Check if Sidebar is present
    await expect(page.locator('nav[aria-label="Main Navigation"]')).toBeVisible();
    
    // Check main dashboard headline
    await expect(page.locator('text=Security & Privacy Posture')).toBeVisible();
  });

  test('should navigate to the Audits page and show the New Audit button', async ({ page }) => {
    await page.goto('/audits');
    
    // Verify we are on the audits page
    await expect(page.locator('h1:has-text("Active Audits")')).toBeVisible();
    
    // Look for the "New Audit" button
    const newAuditBtn = page.locator('button:has-text("New Audit")');
    await expect(newAuditBtn).toBeVisible();
  });

  test('should verify placeholder routes load without crashing', async ({ page }) => {
    // Navigate to a placeholder route
    await page.goto('/reports');
    
    // Verify the universal Placeholder component renders properly
    await expect(page.locator('h1')).toContainText('Reports');
    await expect(page.locator('text=This module is currently under development')).toBeVisible();
  });
});
