import Recipe from './recipe.js';
import Ingredient from './ingredient.js';
import WeekPlanEntry from './week-plan-entry.js';
import RecipeDAO from './recipe-dao.js';
import IngredientDAO from './ingredient-dao.js';
import WeekPlanDAO from './week-plan-dao.js';
import ShoppingListDAO from './shopping-list-dao.js';

export default class MealMateModel extends EventTarget {
    #recipes = new Map();
    #ingredients = new Map();
    #weekPlan = new Map();
    #shoppingListDAO;
    #checkedIngredients = new Map();

    #recipeDAO;
    #ingredientDAO;
    #weekPlanDAO;

    constructor() {
        super();
        this.#recipeDAO = new RecipeDAO();
        this.#ingredientDAO = new IngredientDAO();
        this.#weekPlanDAO = new WeekPlanDAO();
        this.#shoppingListDAO = new ShoppingListDAO();
        this.#load();
        this.#initializeInitialData();

    }

    getAllRecipes() {
        return [...this.#recipes.values()];
    }

    getFilteredRecipes(filters) {
        let recipes = this.getAllRecipes();

        if (filters.status) {
            recipes = recipes.filter(
                (recipe) => recipe.status === filters.status
            );
        }

        const searchText = filters.title.trim().toLowerCase();

        if (searchText) {
            recipes = recipes.filter((recipe) =>
                recipe.title.toLowerCase().includes(searchText)
            );
        }

        if (filters.ingredientId) {
            const ingredientId = Number(filters.ingredientId);

            recipes = recipes.filter((recipe) =>
                recipe.ingredients.find(
                    (entry) => Number(entry.ingredientId) === ingredientId
                )
            );
        }

        for (let i = 0; i < recipes.length; i++) {
            let smallestIndex = i;

            for (let j = i + 1; j < recipes.length; j++) {
                if (filters.sort === 'preparationTime') {
                    if (
                        recipes[j].preparationTime <
                        recipes[smallestIndex].preparationTime
                    ) {
                        smallestIndex = j;
                    }
                } else if (
                    recipes[j].title.toLowerCase() <
                    recipes[smallestIndex].title.toLowerCase()
                ) {
                    smallestIndex = j;
                }
            }

            if (smallestIndex !== i) {
                const temporaryRecipe = recipes[i];
                recipes[i] = recipes[smallestIndex];
                recipes[smallestIndex] = temporaryRecipe;
            }
        }

        return recipes;
    }

    getAllIngredients() {
        return [...this.#ingredients.values()];
    }

    getWeekPlan() {
        return [...this.#weekPlan.values()];
    }

    getShoppingList() {
        const items = new Map();

        for (const entry of this.getWeekPlan()) {
            const recipe = this.#recipes.get(entry.recipeId);
            if (!recipe) continue;

            for (const recipeIngredient of recipe.ingredients) {
                const ingredientId = Number(recipeIngredient.ingredientId);
                const ingredient = this.#ingredients.get(ingredientId);
                if (!ingredient) continue;

                if (!items.has(ingredientId)) {
                    items.set(ingredientId, {
                        ingredientId,
                        name: ingredient.name,
                        unit: ingredient.unit,
                        amount: 0,
                        checked: this.#checkedIngredients.get(ingredientId) ?? false
                    });
                }

                const item = items.get(ingredientId);
                item.amount += Number(recipeIngredient.amount);
            }
        }

        return [...items.values()];
    }

    addRecipe(data) {
        if (!this.#isValidRecipe(data)) return null;

        const recipe = new Recipe(
            data.title,
            data.preparationTime,
            data.portions,
            data.difficulty,
            data.description
        );

        recipe.ingredients = data.ingredients ?? [];
        recipe.status = data.status ?? 'Entwurf';

        this.#recipes.set(recipe.id, recipe);
        this.#commit('recipe-added', { recipe });
        return recipe;
    }

    updateRecipe(data) {
        if (!this.#recipes.has(data.id) || !this.#isValidRecipe(data)) return null;

        const recipe = new Recipe(
            data.title,
            data.preparationTime,
            data.portions,
            data.difficulty,
            data.description
        );

        recipe.id = data.id;
        recipe.ingredients = data.ingredients ?? [];
        recipe.status = data.status ?? 'Entwurf';

        this.#recipes.set(recipe.id, recipe);
        this.#commit('recipe-updated', { recipe });
        return recipe;
    }

    removeRecipe(id) {
        const recipe = this.#recipes.get(id);
        if (!recipe) return;

        this.#recipes.delete(id);

        for (const entry of this.getWeekPlan()) {
            if (entry.recipeId === id) {
                this.#weekPlan.delete(entry.id);
            }
        }

        this.#commit('recipe-removed', { recipe });
    }

    addIngredient(data) {
        if (!data.name?.trim()) return null;

        const ingredient = new Ingredient(data.name, data.unit, data.category);
        this.#ingredients.set(ingredient.id, ingredient);
        this.#commit('ingredient-added', { ingredient });
        return ingredient;
    }

    updateIngredient(data) {
        if (!this.#ingredients.has(data.id) || !data.name?.trim()) return null;

        const ingredient = new Ingredient(data.name, data.unit, data.category);
        ingredient.id = data.id;

        this.#ingredients.set(ingredient.id, ingredient);
        this.#commit('ingredient-updated', { ingredient });
        return ingredient;
    }

    removeIngredient(id) {
        const isUsed = this.getAllRecipes().some((recipe) =>
            recipe.ingredients.some((entry) => entry.ingredientId === id)
        );

        if (isUsed) return false;

        const ingredient = this.#ingredients.get(id);
        if (!ingredient) return false;

        this.#ingredients.delete(id);
        this.#commit('ingredient-removed', { ingredient });
        return true;
    }

    addToWeekPlan(recipeId, day, meal) {
        recipeId = Number(recipeId);

        if (!this.#recipes.has(recipeId) || !day || !meal) return null;

        const entry = new WeekPlanEntry(recipeId, day, meal);
        this.#weekPlan.set(entry.id, entry);
        this.#commit('week-plan-added', { entry });
        return entry;
    }

    removeWeekPlanEntry(id) {
        const entry = this.#weekPlan.get(id);
        if (!entry) return;

        this.#weekPlan.delete(id);
        this.#commit('week-plan-removed', { entry });
    }

    toggleShoppingItem(ingredientId) {
        ingredientId = Number(ingredientId);

        const checked = !this.#checkedIngredients.get(ingredientId);
        this.#checkedIngredients.set(ingredientId, checked);
        this.#saveShoppingList();

        this.dispatchEvent(new CustomEvent('shopping-item-updated', {
            detail: { ingredientId, checked }
        }));
    }

    #isValidRecipe(data) {
        if (!data || !data.title?.trim()) return false;

        const preparationTime = Number(data.preparationTime);
        const portions = Number(data.portions);

        if (!Number.isFinite(preparationTime) || preparationTime <= 0) return false;
        if (!Number.isFinite(portions) || portions <= 0) return false;

        const ingredients = data.ingredients ?? [];
        if (!Array.isArray(ingredients)) return false;

        for (const entry of ingredients) {
            const amount = Number(entry.amount);

            if (!this.#ingredients.has(Number(entry.ingredientId))) return false;
            if (!Number.isFinite(amount) || amount <= 0) return false;
        }

        return true;
    }

    #commit(eventName, detail) {
        this.#recipeDAO.save(this.getAllRecipes());
        this.#ingredientDAO.save(this.getAllIngredients());
        this.#weekPlanDAO.save(this.getWeekPlan());
        this.#saveShoppingList();
        this.dispatchEvent(new CustomEvent(eventName, { detail }));
    }

    #load() {
        for (const data of this.#recipeDAO.load()) {
            const recipe = new Recipe(
                data.title,
                data.preparationTime,
                data.portions,
                data.difficulty,
                data.description
            );

            recipe.id = data.id;
            recipe.ingredients = data.ingredients ?? [];
            recipe.status = data.status ?? 'Entwurf';

            this.#recipes.set(recipe.id, recipe);
            Recipe.id = Math.max(Recipe.id, Number(recipe.id));
        }

        for (const data of this.#ingredientDAO.load()) {
            const ingredient = new Ingredient(data.name, data.unit, data.category);
            ingredient.id = data.id;

            this.#ingredients.set(ingredient.id, ingredient);
            Ingredient.id = Math.max(Ingredient.id, Number(ingredient.id));
        }

        for (const data of this.#weekPlanDAO.load()) {
            if (!this.#recipes.has(Number(data.recipeId))) continue;

            const entry = new WeekPlanEntry(data.recipeId, data.day, data.meal);
            entry.id = data.id;

            this.#weekPlan.set(entry.id, entry);
            WeekPlanEntry.id = Math.max(WeekPlanEntry.id, Number(entry.id));
        }

        for (const item of this.#shoppingListDAO.load()) {
            this.#checkedIngredients.set(
                Number(item.ingredientId),
                Boolean(item.checked)
            );
        }
    }

    #saveShoppingList() {
        const items = [...this.#checkedIngredients].map(([ingredientId, checked]) => ({
            ingredientId,
            checked
        }));

        this.#shoppingListDAO.save(items);
    }

    #initializeInitialData() {
        const initialized = localStorage.getItem('mealmate-initialized');

        if (initialized !== null) {
            return;
        }

        if (this.#recipes.size === 0 && this.#ingredients.size === 0) {
            const flour = this.addIngredient({
                name: 'Mehl',
                unit: 'g',
                category: 'Backzutaten'
            });

            const sugar = this.addIngredient({
                name: 'Zucker',
                unit: 'g',
                category: 'Backzutaten'
            });

            const butter = this.addIngredient({
                name: 'Butter',
                unit: 'g',
                category: 'Milchprodukte'
            });

            const recipe = this.addRecipe({
                title: 'Einfacher Rührkuchen',
                preparationTime: 50,
                portions: 8,
                difficulty: 'einfach',
                description: 'Alle Zutaten verrühren und etwa 50 Minuten backen.',
                status: 'Veröffentlicht',
                ingredients: [
                    { ingredientId: flour.id, amount: 250 },
                    { ingredientId: sugar.id, amount: 150 },
                    { ingredientId: butter.id, amount: 125 }
                ]
            });

            if (recipe) {
                this.addToWeekPlan(recipe.id, 'Montag', 'Abend');
            }
        }

        localStorage.setItem('mealmate-initialized', 'true');
    }
}