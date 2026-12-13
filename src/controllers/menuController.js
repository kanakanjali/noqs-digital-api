const menuModel = require('../models/menuModel');

function listMenu(req, res) {
  const { category, diet, featured, search } = req.query;

  const result = menuModel.getMenu({
    category: category ? String(category).trim() : undefined,
    diet: diet ? String(diet).trim().toLowerCase() : undefined,
    featured: featured === 'true',
    search: search ? String(search) : undefined,
  });

  res.status(200).json({
    success: true,
    data: result,
  });
}

module.exports = {
  listMenu,
};
