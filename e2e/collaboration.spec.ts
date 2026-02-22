import { test, expect } from '@playwright/test';

test.describe('Real-time Collaboration', () => {
  test('should sync note creation and movement across two browser instances', async ({ browser }) => {
    // 1. Setup two independent browser contexts (different "Ghost" identities)
    const contextA = await browser.newContext();
    const contextB = await browser.newContext();

    const pageA = await contextA.newPage();
    const pageB = await contextB.newPage();

    // 2. Browser A: Create a board
    await pageA.goto('/');
    await pageA.click('text=Initiate Board');
    
    // Wait for board to load and get the URL
    await pageA.waitForURL(/\/board\/[a-zA-Z0-9-]+/, { timeout: 15000 });
    const boardUrl = pageA.url();

    // 3. Browser B: Join the same board
    await pageB.goto(boardUrl);
    
    // Helper to ensure any onboarding/settings modal is closed
    const ensureModalClosed = async (page: any) => {
      // 1. Try Escape key
      await page.keyboard.press('Escape');
      await page.waitForTimeout(300);

      // 2. Try clicking the backdrop via JS (most reliable for overlays)
      await page.evaluate(() => {
        const backdrop = document.querySelector('.cursor-zoom-out') as HTMLElement;
        if (backdrop) backdrop.click();
      }).catch(() => {});
      
      // 3. Try searching for an "X" or "Close" button if still visible
      const closeBtn = page.locator('button:has(.lucide-x), button:has-text("Close")').first();
      if (await closeBtn.isVisible().catch(() => false)) {
        await closeBtn.click({ force: true }).catch(() => {});
      }

      await page.waitForTimeout(500);
    };

    // Wait for the board to finish "restoring workspace" loading state
    await pageA.waitForSelector('text=Workspace Origin', { timeout: 15000 });
    await pageB.waitForSelector('text=Workspace Origin', { timeout: 15000 });

    // Close modals on both
    await ensureModalClosed(pageA);
    await ensureModalClosed(pageB);

    // 4. Browser A: Create a note using the floating action menu
    const addNoteBtn = pageA.locator('button:has-text("Add Note")');
    await expect(addNoteBtn).toBeVisible({ timeout: 10000 });
    await addNoteBtn.click({ force: true });
    
    // Verify Browser A sees the note
    const noteA = pageA.locator('[data-note-drag="true"]').first();
    await expect(noteA).toBeVisible({ timeout: 10000 });

    // 5. Browser B: Verify the note appears automatically via WebSockets
    const noteB = pageB.locator('[data-note-drag="true"]').first();
    await expect(noteB).toBeVisible({ timeout: 10000 });

    // 6. Test Content Sync (Typing)
    const testMessage = "Hello from Browser A - " + Math.random().toString(36).substring(7);
    await noteA.click(); // Enter edit mode
    await pageA.locator('textarea').fill(testMessage);
    await pageA.keyboard.press('Control+Enter'); // Shortcut to save in my Note component (metaKey/ctrlKey)
    await pageA.waitForTimeout(500); // Wait for transition out of edit mode

    // Verify Browser B receives the text sync
    await expect(noteB).toContainText(testMessage, { timeout: 10000 });

    // 7. Browser B: Move the note and check spatial sync
    // Get current position in both
    const boxBeforeA = await noteA.boundingBox();
    const boxBeforeB = await noteB.boundingBox();
    if (!boxBeforeA || !boxBeforeB) throw new Error('Could not get bounding boxes');
    
    // Drag note in Browser B
    // We move relative to the center of the note
    await pageB.mouse.move(boxBeforeB.x + boxBeforeB.width / 2, boxBeforeB.y + boxBeforeB.height / 2);
    await pageB.mouse.down();
    // Use a large, unambiguous movement
    await pageB.mouse.move(boxBeforeB.x + boxBeforeB.width / 2 + 500, boxBeforeB.y + boxBeforeB.height / 2 + 500, { steps: 20 });
    await pageB.waitForTimeout(100); // Slight pause for stability
    await pageB.mouse.up();

    // 8. Browser A: Verify the note moved spatially
    await expect.poll(async () => {
      const box = await noteA.boundingBox();
      return box?.x;
    }, {
      message: "Note position should sync to Browser A",
      timeout: 10000,
    }).not.toBe(boxBeforeA.x);

    await contextA.close();
    await contextB.close();
  });
});
