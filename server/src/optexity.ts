const endpoint_name = 'optexity_view_task_logs';


const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export async function runOptexityAutomation() {
    const API_KEY = process.env.OPTEXITY_API_KEY;
    if (!API_KEY) throw new Error('Missing OPTEXITY_API_KEY environment variable');
    if (!process.env.OPTEXITY_EMAIL || !process.env.OPTEXITY_PASSWORD) {
        throw new Error('Missing OPTEXITY_EMAIL or OPTEXITY_PASSWORD environment variables');
    }

    console.log("Triggering Optexity automation...");

    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const dateString = yesterday.toISOString().split('T')[0];

    const payload = {
        endpoint_name: endpoint_name,
        input_parameters: {
            "email": [process.env.OPTEXITY_EMAIL!],
            "password": [process.env.OPTEXITY_PASSWORD!],
            "execution_date": [dateString]
        }
    };


    const triggerResponse = await fetch('http://localhost:9000/inference', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'x-api-key': API_KEY
        },
        body: JSON.stringify(payload)
    });

    if (!triggerResponse.ok) {
        const err = await triggerResponse.text();
        throw new Error(`Failed to trigger automation: ${err}`);
    }

    const initialResponse = await triggerResponse.json();
    console.log("Automation triggered. Task ID:", initialResponse.task_id);

    const automationTask = await pollForResults(initialResponse.task_id, API_KEY);
    console.log("[automationTask]:", automationTask);

    const finalResults = await fetch('https://api.optexity.com/api/v1/get_callback_data', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'x-api-key': API_KEY
        },
        body: JSON.stringify({
            task_id: automationTask.task_id,
            endpoint_name: endpoint_name
        })
    });

    if (!finalResults.ok) {
        const err = await triggerResponse.text();
        throw new Error(`Failed to trigger automation: ${err}`);
    }
    const finalResultsData = await finalResults.json();
    console.log("[finalResults]:", finalResultsData);

    const result = finalResultsData?.data?.output_data
    .filter((item: any) => typeof item?.json_data?.status === 'string')
    .map((item: any) => item?.json_data);

    return result;
}

async function pollForResults(task_id: string, apiKey: string) {
    const POLLING_INTERVAL_MS = 3000; // Check every 3 seconds
    const MAX_ATTEMPTS = 100; // Timeout after ~5 minutes

    let attempts = 0;

    while (attempts < MAX_ATTEMPTS) {
        attempts++;


        const response = await fetch(`https://api.optexity.com/api/v1/task_status?task_id=${task_id}`, {
            method: 'GET',
            headers: {
                'x-api-key': apiKey
            }
        });

        if (!response.ok) {
            console.error(`Polling error: ${response.statusText}`);
            await delay(POLLING_INTERVAL_MS);
            continue;
        }

        const data = await response.json();
        const status = data?.task?.status?.toLowerCase();

        console.log(`Polling attempt ${attempts}: Status is ${status}`);

        if (status === 'success' || status === 'failed') {
            return data.task || data.task || data;
        }

        if (!(status === 'queued' || status === 'running')) {
            throw new Error(`Automation failed with status: ${status}. Error: ${data.error || 'Unknown error'}`);
        }

        // If 'running' or 'queued', wait and try again
        await delay(POLLING_INTERVAL_MS);
    }

    throw new Error('Automation timed out after maximum polling attempts.');
}