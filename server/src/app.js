const express = require('express');
const cors = require('cors');
const applications = require('./routes/applications');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();
app.use(cors());
app.use(express.json());
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/applications', applications);
app.use(notFound);
app.use(errorHandler);

module.exports = app;
