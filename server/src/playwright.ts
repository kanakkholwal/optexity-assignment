import { Browser, chromium } from 'playwright'



export async function runPlaywrightAutomation() {


    const OPTEXITY_EMAIL = process.env.OPTEXITY_EMAIL
    const OPTEXITY_PASSWORD = process.env.OPTEXITY_PASSWORD

    if (!OPTEXITY_EMAIL || !OPTEXITY_PASSWORD) {
        throw new Error('Missing OPTEXITY_EMAIL or OPTEXITY_PASSWORD environment variables')
    }



    console.log('Launching browser...')
    let browser: Browser | null = null;

    try {
        browser = await chromium.launch({
            headless: true,
            args: ['--no-sandbox', '--disable-setuid-sandbox']
        })
        const page = await browser.newPage()

        await page.goto('https://dashboard.optexity.com', { waitUntil: 'networkidle' })
        await page.fill('input[type="email"]', OPTEXITY_EMAIL)
        await page.fill('input[type="password"]', OPTEXITY_PASSWORD)
        await page.click('button[type="submit"]')

        // Wait for redirect
        await page.waitForURL('**/dashboard')

        // goto tasks page
        await page.goto('https://dashboard.optexity.com/tasks')
        console.log('Logged in and navigated to tasks page')

        // wait fetch results
        try {
            await page.waitForSelector('table.tasks-table tbody tr.task-row', { timeout: 10000 })
        } catch (e) {
            console.log("No tasks found or timed out waiting for rows.")
            return { totalLast24Hours: 0, tasks: [] }
        }

        console.log('Tasks data loaded, extracting...')

        // TODO: better approach: have date input selector to manually set date range. but html is not semantic enough

        // RAN INTO __name issue here before, solved with:https://playwright.dev/docs/evaluating
        const analyticsData = await page.locator(".tasks-section")
            .evaluate((container) => {

                const rows = Array.from(
                    container.querySelectorAll('table.tasks-table tbody tr.task-row')
                )

                const now = new Date()

                const tasks = rows.map(row => {
                    const cells = row.querySelectorAll('td')

                    const dateStr = cells[5]?.textContent?.trim()
                    let createdAt = null

                    if (dateStr && dateStr !== '-') {
                        const normalized = dateStr.replace(',', '')
                        const parsed = new Date(normalized)
                        // Check if valid date
                        if (!isNaN(parsed.getTime())) {
                            createdAt = parsed.toISOString()
                        }
                    }

                    return {
                        taskId: row.querySelector('.task-id-cell')?.getAttribute('title'),
                        workflow: row.querySelector('.workflow-name-cell')?.textContent?.trim(),
                        type: row.querySelector('.type-badge')?.textContent?.trim(),
                        status: row.querySelector('.status-badge')?.textContent?.trim(),
                        createdAt: createdAt,
                        completedAt: cells[6]?.textContent?.trim()
                    }
                })
                    .filter(task => {
                        if (!task.createdAt || task.status !== "success") return false

                        const taskDate = new Date(task.createdAt)
                        const diff = now.getTime() - taskDate.getTime()
                        const oneDayMs = 24 * 60 * 60 * 1000

                        return diff <= oneDayMs
                    })

                return {
                    count: tasks.length,
                    tasks
                }
            })

        console.log("[analyticsData]:", analyticsData)
        return analyticsData

    } catch (e) {
        console.log("No tasks found or timed out waiting for rows.")
        return { count: 0, tasks: [] }
    } finally {
        await browser?.close()
    }
}