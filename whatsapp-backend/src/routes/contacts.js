const express = require('express');
const router = express.Router();

// Rotas básicas para contatos
router.get('/', (req, res) => {
  res.json({
    success: true,
    data: [],
    message: 'Lista de contatos'
  });
});

router.post('/', (req, res) => {
  res.json({
    success: true,
    data: { id: Date.now(), ...req.body },
    message: 'Contato criado'
  });
});

router.get('/:id', (req, res) => {
  res.json({
    success: true,
    data: { id: req.params.id },
    message: 'Contato encontrado'
  });
});

module.exports = router;
