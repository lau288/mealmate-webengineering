const STORAGE_KEY = 'mealmate-week-plan';

export default class WeekPlanDAO {
    load() {
        try {
            const data = localStorage.getItem(STORAGE_KEY);
            return data === null ? [] : JSON.parse(data);
        } catch (error) {
            console.warn('Wochenplan konnte nicht geladen werden:', error);
            return [];
        }
    }

    save(entries) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
        } catch (error) {
            console.warn('Wochenplan konnte nicht gespeichert werden:', error);
        }
    }
}