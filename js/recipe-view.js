import { cloneTemplate } from './template.js';

export class RecipeItem extends HTMLElement {
    #recipe = null;
    #refs;

    constructor() {
        super();

        this.attachShadow({ mode: 'open' })
            .append(cloneTemplate('recipe-item-template'));

        const $ = (selector) => this.shadowRoot.querySelector(selector);

        this.#refs = {
            title: $('.title'),
            details: $('.details'),
            description: $('.description'),
            deleteButton: $('.delete'),
            editButton: $('.edit-recipe'),
            detailsButton: $('.show-details'),
        };

        this.#refs.deleteButton.addEventListener('click', () => {
            this.dispatchEvent(new CustomEvent('delete-recipe', {
                detail: { id: this.#recipe.id },
                bubbles: true,
                composed: true
            }));
        });

        this.#refs.editButton.addEventListener('click', () => {
            this.dispatchEvent(new CustomEvent('edit-recipe', {
                detail: { recipe: this.#recipe },
                bubbles: true,
                composed: true
            }));
        });

        this.#refs.detailsButton.addEventListener('click', () => {
            this.dispatchEvent(new CustomEvent('show-recipe-details', {
                detail: { recipe: this.#recipe },
                bubbles: true,
                composed: true
            }));
        });
    }

    set recipe(recipe) {
        this.#recipe = recipe;
        this.dataset.id = recipe.id;
        this.#render();
    }

    get recipe() {
        return this.#recipe;
    }

    #render() {
        this.#refs.title.textContent = this.#recipe.title;
        this.#refs.details.textContent =
            `${this.#recipe.preparationTime} Minuten · ${this.#recipe.portions} Portionen · ${this.#recipe.difficulty} · ${this.#recipe.status}`;
        this.#refs.description.textContent = this.#recipe.description;
    }
}

if (!customElements.get('recipe-item')) {
    customElements.define('recipe-item', RecipeItem);
}

export class RecipeList extends HTMLElement {
    #model = null;
    #filters = {
        status: '',
        title: '',
        sort: 'title'
    };
    #bound = false;
    #list;
    #empty;

    #handler = () => this.#render();

    constructor() {
        super();

        this.attachShadow({ mode: 'open' })
            .append(cloneTemplate('recipe-list-template'));

        this.#list = this.shadowRoot.querySelector('.list');
        this.#empty = this.shadowRoot.querySelector('.empty');
    }

    set model(model) {
        this.#unbind();
        this.#model = model;

        if (this.isConnected) this.#bind();
    }

    get model() {
        return this.#model;
    }

    set filters(filters) {
        this.#filters = filters;

        if (this.#model) {
            this.#render();
        }
    }

    connectedCallback() {
        if (this.#model && !this.#bound) this.#bind();
    }

    disconnectedCallback() {
        this.#unbind();
    }

    #bind() {
        this.#model.addEventListener('recipe-added', this.#handler);
        this.#model.addEventListener('recipe-updated', this.#handler);
        this.#model.addEventListener('recipe-removed', this.#handler);
        this.#bound = true;
        this.#render();
    }

    #unbind() {
        if (!this.#model || !this.#bound) return;

        this.#model.removeEventListener('recipe-added', this.#handler);
        this.#model.removeEventListener('recipe-updated', this.#handler);
        this.#model.removeEventListener('recipe-removed', this.#handler);
        this.#bound = false;
    }

    #render() {
        const allRecipes = this.#model.getAllRecipes();
        const recipes = this.#model.getFilteredRecipes(this.#filters);

        this.#list.replaceChildren(...recipes.map((recipe) => {
            const item = document.createElement('recipe-item');
            item.recipe = recipe;
            return item;
        }));

        this.#empty.hidden = recipes.length > 0;
        if (allRecipes.length === 0) {
            this.#empty.textContent = 'Noch keine Rezepte vorhanden.';
        } else if (recipes.length === 0) {
            this.#empty.textContent = 'Keine passenden Rezepte gefunden.';
        }
    }
}

if (!customElements.get('recipe-list')) {
    customElements.define('recipe-list', RecipeList);
}