async def navigate_page(page, view):
    toggle = page.locator('#pageNavigationToggle')
    if await toggle.is_visible() and await toggle.get_attribute('aria-expanded') == 'false':
        await toggle.click()
    await page.locator(f'.page-link[data-page="{view}"]').click()
