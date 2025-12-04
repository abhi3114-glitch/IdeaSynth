document.addEventListener('DOMContentLoaded', () => {
    const analyzeBtn = document.getElementById('analyzeBtn');
    const statusText = document.getElementById('statusText');
    const loader = document.getElementById('loader');

    analyzeBtn.addEventListener('click', async () => {
        analyzeBtn.disabled = true;
        const originalBtnText = analyzeBtn.innerHTML;
        analyzeBtn.innerHTML = 'Processing...';

        // Show loader
        loader.classList.add('active');
        statusText.textContent = 'Fetching history...';

        try {
            // 1. Fetch History
            // Get last 90 days
            const microsecondsPerDay = 1000 * 60 * 60 * 24 * 1000;
            const ninetyDaysAgo = (new Date).getTime() - (1000 * 60 * 60 * 24 * 90);

            const historyItems = await chrome.history.search({
                text: '',
                startTime: ninetyDaysAgo,
                maxResults: 10000 // Cap at 10k for performance
            });

            if (historyItems.length === 0) {
                throw new Error("No history found.");
            }

            statusText.textContent = `Found ${historyItems.length} items. Uploading...`;

            // 2. Format for Backend
            const formattedData = {
                "Browser History": historyItems.map(item => ({
                    url: item.url,
                    title: item.title,
                    visit_count: item.visitCount,
                    time_usec: (item.lastVisitTime || Date.now()) * 1000
                }))
            };

            // 3. Create Blob and FormData
            const jsonBlob = new Blob([JSON.stringify(formattedData)], { type: 'application/json' });
            const formData = new FormData();
            formData.append('file', jsonBlob, 'chrome_history_export.json');

            // 4. Upload to Backend
            const response = await fetch('http://localhost:8000/api/upload-history', {
                method: 'POST',
                body: formData
            });

            if (!response.ok) {
                const errText = await response.text();
                throw new Error(`Upload failed: ${response.status} ${errText}`);
            }

            const result = await response.json();

            statusText.textContent = 'Success! Redirecting...';
            statusText.style.color = '#4ade80'; // Green

            // 5. Trigger Processing
            try {
                await fetch(`http://localhost:8000/api/process/${result.job_id}/embed`, { method: "POST" });
            } catch (e) {
                console.warn("Triggering embed processing failed, but upload worked.", e);
            }

            // 6. Open Dashboard
            setTimeout(() => {
                chrome.tabs.create({ url: `http://localhost:3000/dashboard/${result.job_id}` });
                // Reset UI after a delay
                setTimeout(() => {
                    analyzeBtn.disabled = false;
                    analyzeBtn.innerHTML = originalBtnText;
                    loader.classList.remove('active');
                    statusText.textContent = 'Ready to synthesize';
                    statusText.style.color = '';
                }, 2000);
            }, 1000);

        } catch (error) {
            console.error(error);
            statusText.textContent = error.message;
            statusText.style.color = '#f87171'; // Red
            loader.classList.remove('active');
            analyzeBtn.disabled = false;
            analyzeBtn.innerHTML = originalBtnText;
        }
    });
});
