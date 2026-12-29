import { cloneTemplate } from './template.js';

export class MealMateController {
    #model;

    constructor(model) {
        this.#model = model;
    }

    init() {
        const $ = (selector) => document.querySelector(selector);
        const recipeForm = $('#recipe-form');
        const ingredientForm = $('#ingredient-form');
        const ingredientOptions = $('#recipe-ingredient-options');
        const recipeError = $('#recipe-error');
        const recipeList = $('recipe-list');
        const recipeStatusFilter = $('#recipe-status-filter');
        const recipeTitleSearch = $('#recipe-title-search');
        const recipeSort = $('#recipe-sort');
        const recipeIngredientFilter = $('#recipe-ingredient-filter');
        const recipeDetailDialog = $('#recipe-detail-dialog');

        const updateRecipeFilters = () => {
            recipeList.filters = {
                status: recipeStatusFilter.value,
                ingredientId: recipeIngredientFilter.value,
                title: recipeTitleSearch.value,
                sort: recipeSort.value
            };
        };

        recipeStatusFilter.addEventListener('change', updateRecipeFilters);
        recipeIngredientFilter.addEventListener('change', updateRecipeFilters);
        recipeTitleSearch.addEventListener('input', updateRecipeFilters);
        recipeSort.addEventListener('change', updateRecipeFilters);

        updateRecipeFilters();

        let editingRecipeId = null;

        const recipeSaveButton =
            recipeForm.querySelector('button[type="submit"]');
        const cancelRecipeEditButton = $('#cancel-recipe-edit');
        const deleteDialog = $('#delete-dialog');
        const deleteMessage = $('#delete-message');
        let deleteAction = null;

        let editingIngredientId = null;

        const ingredientSaveButton =
            ingredientForm.querySelector('button[type="submit"]');
        const cancelIngredientEditButton = $('#cancel-ingredient-edit');

        deleteDialog.addEventListener('close', () => {
            if (deleteDialog.returnValue === 'confirm' && deleteAction) {
                deleteAction();
            }

            deleteAction = null;
        });

        this.#fillIngredientOptions(ingredientOptions);

        this.#fillIngredientFilter(recipeIngredientFilter);

        this.#model.addEventListener('ingredient-added', () => {
            this.#fillIngredientOptions(ingredientOptions);
            this.#fillIngredientFilter(recipeIngredientFilter);
            updateRecipeFilters();
        });

        this.#model.addEventListener('ingredient-updated', () => {
            this.#fillIngredientOptions(ingredientOptions);
            this.#fillIngredientFilter(recipeIngredientFilter);
            updateRecipeFilters();
        });

        this.#model.addEventListener('ingredient-removed', () => {
            this.#fillIngredientOptions(ingredientOptions);
            this.#fillIngredientFilter(recipeIngredientFilter);
            updateRecipeFilters();
        });

        recipeForm.addEventListener('submit', (event) => {
            event.preventDefault();

            const selected = document.querySelectorAll(
                '#recipe-ingredient-options input[name="ingredient"]:checked'
            );

            const ingredients = Array.from(selected).map((checkbox) => ({
                ingredientId: Number(checkbox.value),
                amount: checkbox.parentElement.querySelector(
                    'input[name="amount"]'
                ).value
            }));

            const recipe = {
                title: $('#recipe-title').value,
                preparationTime: $('#preparation-time').value,
                portions: $('#portions').value,
                difficulty: $('#difficulty').value,
                description: $('#description').value,
                status: $('#recipe-status').value,
                ingredients
            };

            recipeError.hidden = true;
            let savedRecipe;

            if (editingRecipeId === null) {
                savedRecipe = this.#model.addRecipe(recipe);
            } else {
                savedRecipe = this.#model.updateRecipe({
                    ...recipe,
                    id: editingRecipeId
                });
            }

            if (savedRecipe) {
                recipeForm.reset();
                editingRecipeId = null;
                recipeSaveButton.textContent = 'Rezept speichern';
                cancelRecipeEditButton.hidden = true;
            } else {
                recipeError.hidden = false;
            }
        });

        ingredientForm.addEventListener('submit', (event) => {
            event.preventDefault();

            const ingredient = {
                name: $('#ingredient-name').value,
                unit: $('#ingredient-unit').value,
                category: $('#ingredient-category').value
            };

            let savedIngredient;

            if (editingIngredientId === null) {
                savedIngredient = this.#model.addIngredient(ingredient);
            } else {
                savedIngredient = this.#model.updateIngredient({
                    ...ingredient,
                    id: editingIngredientId
                });
            }

            if (savedIngredient) {
                ingredientForm.reset();
                editingIngredientId = null;
                ingredientSaveButton.textContent = 'Zutat speichern';
                cancelIngredientEditButton.hidden = true;
            }
        });

        $('recipe-list').addEventListener('delete-recipe', (event) => {
            deleteMessage.textContent =
                'Möchtest du dieses Rezept wirklich löschen?';

            deleteAction = () => {
                this.#model.removeRecipe(event.detail.id);
            };

            deleteDialog.showModal();
        });

        $('recipe-list').addEventListener('edit-recipe', (event) => {
            const recipe = event.detail.recipe;
            editingRecipeId = recipe.id;

            $('#recipe-title').value = recipe.title;
            $('#preparation-time').value = recipe.preparationTime;
            $('#portions').value = recipe.portions;
            $('#difficulty').value = recipe.difficulty;
            $('#description').value = recipe.description;
            $('#recipe-status').value = recipe.status;

            ingredientOptions
                .querySelectorAll('input[name="ingredient"]')
                .forEach((checkbox) => {
                    const recipeIngredient = recipe.ingredients.find(
                        (ingredient) =>
                            Number(ingredient.ingredientId) ===
                            Number(checkbox.value)
                    );

                    checkbox.checked = Boolean(recipeIngredient);

                    checkbox.parentElement.querySelector(
                        'input[name="amount"]'
                    ).value = recipeIngredient
                        ? recipeIngredient.amount
                        : '';
                });

            recipeSaveButton.textContent = 'Änderungen speichern';
            cancelRecipeEditButton.hidden = false;
        });

        recipeList.addEventListener('show-recipe-details', (event) => {
            const recipe = event.detail.recipe;

            $('#recipe-detail-title').textContent = recipe.title;
            $('#recipe-detail-meta').textContent =
                `${recipe.preparationTime} Minuten · ${recipe.portions} Portionen · ${recipe.difficulty} · ${recipe.status}`;
            $('#recipe-detail-description').textContent = recipe.description;

            const ingredientItems = [];

            for (const recipeIngredient of recipe.ingredients) {
                const ingredient = this.#model.getAllIngredients().find(
                    (currentIngredient) =>
                        currentIngredient.id === Number(recipeIngredient.ingredientId)
                );

                if (ingredient) {
                    const item = document.createElement('li');
                    item.textContent =
                        `${recipeIngredient.amount} ${ingredient.unit} ${ingredient.name}`;
                    ingredientItems.push(item);
                }
            }

            if (ingredientItems.length === 0) {
                const item = document.createElement('li');
                item.textContent = 'Keine Zutaten eingetragen.';
                ingredientItems.push(item);
            }

            $('#recipe-detail-ingredients').replaceChildren(...ingredientItems);
            recipeDetailDialog.showModal();
        });

        cancelRecipeEditButton.addEventListener('click', () => {
            recipeForm.reset();
            editingRecipeId = null;
            recipeSaveButton.textContent = 'Rezept speichern';
            cancelRecipeEditButton.hidden = true;
        });

        $('ingredient-list').addEventListener('edit-ingredient', (event) => {
            const ingredient = event.detail.ingredient;
            editingIngredientId = ingredient.id;

            $('#ingredient-name').value = ingredient.name;
            $('#ingredient-unit').value = ingredient.unit;
            $('#ingredient-category').value = ingredient.category;

            ingredientSaveButton.textContent = 'Änderungen speichern';
            cancelIngredientEditButton.hidden = false;
        });

        cancelIngredientEditButton.addEventListener('click', () => {
            ingredientForm.reset();
            editingIngredientId = null;
            ingredientSaveButton.textContent = 'Zutat speichern';
            cancelIngredientEditButton.hidden = true;
        });

        $('ingredient-list').addEventListener(
            'delete-ingredient',
            (event) => {
                deleteMessage.textContent =
                    'Möchtest du diese Zutat wirklich löschen?';

                deleteAction = () => {
                    const error = $('#ingredient-error');
                    const removed =
                        this.#model.removeIngredient(event.detail.id);

                    if (removed) {
                        error.hidden = true;
                    } else {
                        error.textContent =
                            'Diese Zutat wird noch in einem Rezept verwendet und kann nicht gelöscht werden.';
                        error.hidden = false;
                    }
                };

                deleteDialog.showModal();
            }
        );

        const weekPlanForm = $('#week-plan-form');
        const weekRecipeSelect = $('#week-recipe');

        this.#fillRecipeOptions(weekRecipeSelect);

        this.#model.addEventListener('recipe-added', () => {
            this.#fillRecipeOptions(weekRecipeSelect);
        });

        this.#model.addEventListener('recipe-updated', () => {
            this.#fillRecipeOptions(weekRecipeSelect);
        });

        this.#model.addEventListener('recipe-removed', () => {
            this.#fillRecipeOptions(weekRecipeSelect);
        });

        weekPlanForm.addEventListener('submit', (event) => {
            event.preventDefault();

            const entry = this.#model.addToWeekPlan(
                $('#week-recipe').value,
                $('#week-day').value,
                $('#week-meal').value
            );

            if (entry) {
                weekPlanForm.reset();
            }
        });

        $('week-plan').addEventListener(
            'delete-week-plan-entry',
            (event) => {
                deleteMessage.textContent =
                    'Möchtest du diesen Eintrag aus dem Wochenplan entfernen?';

                deleteAction = () => {
                    this.#model.removeWeekPlanEntry(event.detail.id);
                };

                deleteDialog.showModal();
            }
        );

        $('shopping-list').addEventListener(
            'toggle-shopping-item',
            (event) => {
                this.#model.toggleShoppingItem(event.detail.ingredientId);
            }
        );
    }

    #fillIngredientOptions(container) {
        container.replaceChildren(
            ...this.#model.getAllIngredients().map((ingredient) => {
                const option = cloneTemplate(
                    'recipe-ingredient-option-template'
                );

                option.querySelector(
                    'input[name="ingredient"]'
                ).value = ingredient.id;

                option.querySelector('.name').textContent =
                    `${ingredient.name} (${ingredient.unit})`;

                return option;
            })
        );
    }

    #fillIngredientFilter(container) {
        const currentValue = container.value;

        const allOption = document.createElement('option');
        allOption.value = '';
        allOption.textContent = 'Alle Zutaten';

        const options = this.#model.getAllIngredients().map((ingredient) => {
            const option = document.createElement('option');
            option.value = ingredient.id;
            option.textContent = `${ingredient.name} (${ingredient.unit})`;
            return option;
        });

        container.replaceChildren(allOption, ...options);
        container.value = currentValue;
    }

    #fillRecipeOptions(container) {
        const placeholder = container.querySelector('option[value=""]');

        const options = this.#model.getAllRecipes().map((recipe) => {
            const option = cloneTemplate('week-recipe-option-template')
                .querySelector('option');

            option.value = recipe.id;
            option.textContent = recipe.title;

            return option;
        });

        container.replaceChildren(placeholder, ...options);
    }
}