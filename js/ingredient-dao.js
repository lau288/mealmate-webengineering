const STORAGE_KEY = 'mealmate-ingredients';

export default class IngredientDAO {
    load() {
        try {
            const data = localStorage.getItem(STORAGE_KEY);
            return data === null ? [] : JSON.parse(data);
        } catch (error) {
            console.warn('Zutaten konnten nicht geladen werden:', error);
            return [];
        }
    }

    save(ingredients) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(ingredients));
        } catch (error) {
            console.warn('Zutaten konnten nicht gespeichert werden:', error);
        }
    }
}