import { chromium } from "playwright";

const GMAIL_SUBS_URL = "https://mail.google.com/mail/u/0/#subscriptions";
const GMAIL_INBOX_URL = "https://mail.google.com/mail/u/0/#inbox";

// Path to your real Chrome user data folder and app
const CHROME_USER_DATA =
  "/Users/alexabraham/Library/Application Support/Google/Chrome";
const PROFILE_DIR = "Default"; // or "Profile 1" if you use a different Chrome profile
const CHROME_EXEC_PATH =
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

(async () => {
  console.log("🚀 Launching Chrome...");

  try {
    const browser = await chromium.launchPersistentContext(CHROME_USER_DATA, {
      headless: false,
      executablePath: CHROME_EXEC_PATH,
      args: [`--profile-directory=${PROFILE_DIR}`, "--start-maximized"],
    });
    console.log("✅ Chrome launched successfully.");

    const page = await browser.newPage();
    console.log("🌐 Opening Gmail Subscriptions page...");
    await page.goto(GMAIL_SUBS_URL, {
      waitUntil: "domcontentloaded",
      timeout: 60000,
    });
    console.log("✅ Page loaded.");
  } catch (err) {
    console.error("❌ Chrome failed to launch:", err.message);
  }

  try {
    console.log("🌐 Opening Gmail Subscriptions page...");
    await page.goto(GMAIL_SUBS_URL, {
      waitUntil: "domcontentloaded",
      timeout: 60000,
    });
    console.log("✅ Page loaded.");

    let totalUnsubscribed = 0;
    let runCount = 0;

    while (true) {
      runCount++;
      console.log(
        `\n🔁 Round ${runCount} — checking for unsubscribe buttons...`
      );
      await page.waitForTimeout(4000);

      const buttons = await page.$$("text=Unsubscribe");
      console.log(`📩 Found ${buttons.length} unsubscribe buttons.`);

      if (buttons.length === 0) {
        console.log("✅ No more unsubscribe buttons found. Exiting...");
        break;
      }

      for (const button of buttons) {
        try {
          await button.scrollIntoViewIfNeeded();
          await page.waitForTimeout(800);
          await button.click();
          console.log("🖱️ Clicked 'Unsubscribe'...");

          // Detect popup window
          const popup = await page
            .waitForEvent("popup", { timeout: 2500 })
            .catch(() => null);

          if (popup) {
            await popup.waitForLoadState("domcontentloaded");
            console.log(
              "🪟 Popup detected, attempting to confirm unsubscribe..."
            );
            const unsubBtn = await popup.$("text=Unsubscribe");
            const blockBtn = await popup.$("text=Block");
            if (unsubBtn) await unsubBtn.click();
            else if (blockBtn) await blockBtn.click();
            await popup.waitForTimeout(1500);
            await popup.close();
            console.log("✅ Closed popup.");
          } else {
            // Try to click in-page confirmation
            const confirmUnsub = await page.$("text=Unsubscribe");
            if (confirmUnsub) {
              await confirmUnsub.click();
              console.log("✅ Confirmed unsubscribe in-page.");
            } else {
              const blockBtn = await page.$("text=Block");
              if (blockBtn) {
                await blockBtn.click();
                console.log("🚫 Blocked sender instead.");
              }
            }
          }

          totalUnsubscribed++;
          await page.waitForTimeout(2500);
        } catch (err) {
          console.log("⚠️ Skipping one button due to error:", err.message);
        }
      }

      // Reload to load more subscriptions
      console.log("🔄 Reloading pages to fetch more subscriptions...");
      await page.goto(GMAIL_INBOX_URL);
      await page.waitForTimeout(2000);
      await page.goto(GMAIL_SUBS_URL);
    }

    console.log(
      `\n🎉 Done! Unsubscribed from approximately ${totalUnsubscribed} senders.`
    );
  } catch (error) {
    console.error("❌ Error during unsubscribe process:", error);
  } finally {
    await browser.close();
    console.log("🧹 Browser closed. All done!");
  }
})();
