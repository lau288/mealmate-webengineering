const STORAGE_KEY = 'mealmate-shopping-list';

export default class ShoppingListDAO {
    load() {
        try {
            const data = localStorage.getItem(STORAGE_KEY);
            return data === null ? [] : JSON.parse(data);
        } catch (error) {
            console.warn('Einkaufsliste konnte nicht geladen werden:', error);
            return [];
        }
    }

    save(items) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
        } catch (error) {
            console.warn('Einkaufsliste konnte nicht gespeichert werden:', error);
        }
    }
}