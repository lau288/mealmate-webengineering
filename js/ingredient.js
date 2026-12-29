export default class Ingredient {
    static id = 0;

    constructor(name, unit, category) {
        this.id = ++Ingredient.id;
        this.name = name;
        this.unit = unit;
        this.category = category;
    }
}