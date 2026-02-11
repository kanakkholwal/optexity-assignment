import { useState } from "react";

function App() {
  const [playwrightData, setPlaywrightData] = useState(null)
  const [optexityData, setOptexityData] = useState(null)

  const [fetchingPlaywright, setFetchingPlaywright] = useState(false);
  const [fetchingOptexity, setFetchingOptexity] = useState(false);

  const handlePlaywrightClick = async () => {
    setFetchingPlaywright(true);
    try {
      const response = await fetch('http://localhost:8080/playwright', { method: 'POST' }).then(res => res.json())
      setPlaywrightData(response)
    } catch (error) {
      console.error('Error fetching Playwright data:', error)
      alert('Failed to fetch Playwright data. Please check the console for details.')
    } finally {
      setFetchingPlaywright(false);
    }
  }
  const handleOptexityClick = async () => {
    setFetchingOptexity(true);
    try {
      const response = await fetch('http://localhost:8080/optexity', { method: 'POST' }).then(res => res.json())
      setOptexityData(response)
    } catch (error) {
      console.error('Error fetching Optexity data:', error)
      alert('Failed to fetch Optexity data. Please check the console for details.')
    } finally {
      setFetchingOptexity(false);
    }
  }

  return (
    <>
      <h1>
        Playwright vs Optexity Automation Dashboard
      </h1>
      <div className="results">
        <div className="card">
         <div>
           <button onClick={() => handlePlaywrightClick()} disabled={fetchingPlaywright}>
            {fetchingPlaywright ? 'Fetching Playwright Data...' : 'Fetch Playwright Data'}
          </button>
         </div>
          {playwrightData && (
            <div className="playwright-results">
              <h2>Playwright Data</h2>
              <pre>{JSON.stringify(playwrightData, null, 2)}</pre>
            </div>
          )}
        </div>

        <div className="card">
        <div>
            <button onClick={() => handleOptexityClick()} disabled={fetchingOptexity}>
            {fetchingOptexity ? 'Fetching Optexity Data...' : 'Fetch Optexity Data'}
          </button>
        </div>


          {optexityData && (
            <div className="optexity-results">
              <h2>Optexity Data</h2>
              <pre>{JSON.stringify(optexityData, null, 2)}</pre>
            </div>
          )}        </div>
      </div>

    </>
  );
}

export default App;
