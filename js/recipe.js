export default class Recipe {
    static id = 0;

    constructor(title, preparationTime, portions, difficulty, description) {
        this.id = ++Recipe.id;
        this.title = title;
        this.preparationTime = Number(preparationTime);
        this.portions = Number(portions);
        this.difficulty = difficulty;
        this.description = description;
        this.ingredients = [];
        this.status = 'Entwurf';
    }
}