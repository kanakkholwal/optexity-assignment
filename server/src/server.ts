import cors from 'cors';
import 'dotenv/config';
import express from "express";
import { createServer } from "node:http";
import { runOptexityAutomation } from './optexity';
import { runPlaywrightAutomation } from './playwright';


const app = express();

// Middleware
app.use(express.json());
app.use(cors())

app.get('/', (req, res) => {
  return res.status(200).json({ message: 'Hello from the server!' ,status:"ok"})
})


app.post('/playwright', async (req, res) => {
  try {

    const start = performance.now()
    const data = await runPlaywrightAutomation();
    const duration = performance.now() - start;

    return res.status(200).json({ duration: `${duration.toFixed(0)}ms`, success: true, data, })
  } catch (error) {
    console.error(error)
    return res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : 'Playwright automation failed',
      data: null,
      error
    })
  }
})

app.post('/optexity', async (req, res) => {
  try {

    const start = performance.now()
    const data = await runOptexityAutomation()
    const duration = performance.now() - start

    return res.status(200).json({ duration: `${duration.toFixed(0)}ms`, success: true, data, })

  } catch (error) {
    console.error(error)
    return res.status(500).json({ 
      success: false,
      message: error instanceof Error ? error.message : 'Optexity automation failed',
      data: null,
      error
    })
  }
})



// Create HTTP server
const server = createServer(app);

// Start the server
server.listen(8080, "0.0.0.0", () => {
  console.log(`Running in development mode at http://localhost:8080`);
});

