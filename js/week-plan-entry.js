export default class WeekPlanEntry {
    static id = 0;

    constructor(recipeId, day, meal) {
        this.id = ++WeekPlanEntry.id;
        this.recipeId = Number(recipeId);
        this.day = day;
        this.meal = meal;
    }
}