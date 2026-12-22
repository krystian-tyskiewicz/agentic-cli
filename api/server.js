import { createApp } from './app.js';

const port = process.env.PORT || 3000;
createApp(process.env.DATA_FILE || 'data.json').listen(port, () => console.log(`Gym API on :${port}`));
