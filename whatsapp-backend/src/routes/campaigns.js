const express = require('express');
const router = express.Router();

// Rotas básicas para campanhas
router.get('/', (req, res) => {
  res.json({
    success: true,
    data: [],
    message: 'Lista de campanhas'
  });
});

router.get('/:id/logs', (req, res) => {
  const { id } = req.params;
  const { limit = 100, filter } = req.query;
  
  res.json({
    success: true,
    data: [],
    message: `Logs da campanha ${id}`
  });
});

router.get('/:id/logs/export', (req, res) => {
  const { id } = req.params;
  
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename=campaign-${id}-logs.csv`);
  res.send('timestamp,phoneNumber,status,message,error\n');
});

module.exports = router;
