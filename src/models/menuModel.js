const { CATEGORIES, MENU_ITEMS } = require('../data/menuData');

function getMenu(filters = {}) {
  const { category, diet, featured, search } = filters;

  let items = MENU_ITEMS;

  if (category && category !== 'all') {
    if (category === 'featured') {
      items = items.filter((item) => item.featured);
    } else {
      items = items.filter((item) => item.category === category);
    }
  }

  if (diet && (diet === 'veg' || diet === 'non-veg')) {
    items = items.filter((item) => item.diet === diet);
  }

  if (featured === true) {
    items = items.filter((item) => item.featured);
  }

  if (search && search.trim()) {
    const q = search.trim().toLowerCase();
    items = items.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.categoryLabel.toLowerCase().includes(q)
    );
  }

  return {
    categories: CATEGORIES,
    items,
    total: items.length,
  };
}

function getMenuItemById(id) {
  return MENU_ITEMS.find((item) => item.id === id) || null;
}

module.exports = {
  getMenu,
  getMenuItemById,
};
