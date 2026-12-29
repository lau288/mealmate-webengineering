const STORAGE_KEY = 'mealmate-recipes';

export default class RecipeDAO {
    load() {
        try {
            const data = localStorage.getItem(STORAGE_KEY);
            return data === null ? [] : JSON.parse(data);
        } catch (error) {
            console.warn('Rezepte konnten nicht geladen werden:', error);
            return [];
        }
    }

    save(recipes) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(recipes));
        } catch (error) {
            console.warn('Rezepte konnten nicht gespeichert werden:', error);
        }
    }
}