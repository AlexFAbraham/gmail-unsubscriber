from playwright.sync_api import sync_playwright
import time

GMAIL_SUBS_URL = "https://mail.google.com/mail/u/0/#subscriptions"
GMAIL_INBOX_URL = "https://mail.google.com/mail/u/0/#inbox"
CHROME_EXEC_PATH = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
USER_DATA_DIR = "/Users/alexabraham/Library/Application Support/Google/Chrome"

with sync_playwright() as p:
    print("🚀 Launching Chrome...")
    browser = p.chromium.launch_persistent_context(
        user_data_dir=USER_DATA_DIR,
        headless=False,
        executable_path=CHROME_EXEC_PATH,
        args=["--profile-directory=Default", "--start-maximized"]
    )

    page = browser.new_page()
    print("🌐 Opening Gmail Subscriptions page...")
    page.goto(GMAIL_SUBS_URL, wait_until="domcontentloaded", timeout=60000)

    total_unsub = 0
    while True:
        print("\n🔁 Checking for unsubscribe buttons...")
        time.sleep(4)
        buttons = page.query_selector_all("text=Unsubscribe")
        print(f"📩 Found {len(buttons)} unsubscribe buttons.")
        if not buttons:
            break

        for button in buttons:
            try:
                button.scroll_into_view_if_needed()
                time.sleep(0.5)
                button.click()
                time.sleep(2)

                # handle popup if any
                if len(browser.contexts) > 1:
                    popup = browser.contexts[-1].pages[0]
                    print("🪟 Popup detected...")
                    if unsub_btn := popup.query_selector("text=Unsubscribe"):
                        unsub_btn.click()
                    elif block_btn := popup.query_selector("text=Block"):
                        block_btn.click()
                    popup.close()
                    print("✅ Popup closed.")
                else:
                    if confirm_btn := page.query_selector("text=Unsubscribe"):
                        confirm_btn.click()
                    elif block_btn := page.query_selector("text=Block"):
                        block_btn.click()
                total_unsub += 1
                print(f"✅ Unsubscribed {total_unsub}")
                time.sleep(2)
            except Exception as e:
                print("⚠️ Skipped:", e)
        print("🔄 Refreshing page...")
        page.goto(GMAIL_INBOX_URL)
        time.sleep(2)
        page.goto(GMAIL_SUBS_URL)

    print(f"🎉 Done! Unsubscribed from {total_unsub} senders.")
    browser.close()
