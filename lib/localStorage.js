const STORAGE_KEY = 'interiorDesigns';

export const saveDesign = (design) => {
  try {
    const designs = getSavedDesigns();
    const newDesign = {
      id: Date.now(),
      ...design,
      createdAt: new Date().toISOString(),
    };
    designs.unshift(newDesign);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(designs));
    return newDesign;
  } catch (error) {
    console.error('Error saving design to local storage:', error);
    throw error;
  }
};

export const getSavedDesigns = () => {
  try {
    const designs = localStorage.getItem(STORAGE_KEY);
    return designs ? JSON.parse(designs) : [];
  } catch (error) {
    console.error('Error getting designs from local storage:', error);
    return [];
  }
};

export const deleteDesign = (id) => {
  try {
    const designs = getSavedDesigns().filter(design => design.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(designs));
    return true;
  } catch (error) {
    console.error('Error deleting design from local storage:', error);
    return false;
  }
};

export const clearDesigns = () => {
  try {
    localStorage.removeItem(STORAGE_KEY);
    return true;
  } catch (error) {
    console.error('Error clearing designs from local storage:', error);
    return false;
  }
};
