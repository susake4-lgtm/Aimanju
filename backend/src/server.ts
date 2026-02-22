import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Basic health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API Routes placeholder
app.get('/api', (req, res) => {
  res.json({ message: 'Aimanju API Backend' });
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
