import { cloneTemplate } from './template.js';

export class IngredientItem extends HTMLElement {
    #ingredient;
    #refs;

    constructor() {
        super();

        this.attachShadow({ mode: 'open' })
            .append(cloneTemplate('ingredient-item-template'));

        const $ = (selector) => this.shadowRoot.querySelector(selector);

        this.#refs = {
            name: $('.name'),
            details: $('.details'),
            deleteButton: $('.delete'),
            editButton: $('.edit'),
        };

        this.#refs.deleteButton.addEventListener('click', () => {
            this.dispatchEvent(new CustomEvent('delete-ingredient', {
                detail: { id: this.#ingredient.id },
                bubbles: true,
                composed: true
            }));
        });

        this.#refs.editButton.addEventListener('click', () => {
            this.dispatchEvent(new CustomEvent('edit-ingredient', {
                detail: { ingredient: this.#ingredient },
                bubbles: true,
                composed: true
            }));
        });
    }

    set ingredient(ingredient) {
        this.#ingredient = ingredient;
        this.#render();
    }

    #render() {
        this.#refs.name.textContent = this.#ingredient.name;
        this.#refs.details.textContent =
            `${this.#ingredient.unit} · ${this.#ingredient.category}`;
    }
}

if (!customElements.get('ingredient-item')) {
    customElements.define('ingredient-item', IngredientItem);
}

export class IngredientList extends HTMLElement {
    #model = null;
    #bound = false;
    #list;
    #empty;

    #handler = () => this.#render();

    constructor() {
        super();

        this.attachShadow({ mode: 'open' })
            .append(cloneTemplate('ingredient-list-template'));

        this.#list = this.shadowRoot.querySelector('.list');
        this.#empty = this.shadowRoot.querySelector('.empty');
    }

    set model(model) {
        this.#unbind();
        this.#model = model;

        if (this.isConnected) this.#bind();
    }

    connectedCallback() {
        if (this.#model && !this.#bound) this.#bind();
    }

    disconnectedCallback() {
        this.#unbind();
    }

    #bind() {
        this.#model.addEventListener('ingredient-added', this.#handler);
        this.#model.addEventListener('ingredient-updated', this.#handler);
        this.#model.addEventListener('ingredient-removed', this.#handler);
        this.#bound = true;
        this.#render();
    }

    #unbind() {
        if (!this.#model || !this.#bound) return;

        this.#model.removeEventListener('ingredient-added', this.#handler);
        this.#model.removeEventListener('ingredient-updated', this.#handler);
        this.#model.removeEventListener('ingredient-removed', this.#handler);
        this.#bound = false;
    }

    #render() {
        const ingredients = this.#model.getAllIngredients();

        this.#list.replaceChildren(...ingredients.map((ingredient) => {
            const item = document.createElement('ingredient-item');
            item.ingredient = ingredient;
            return item;
        }));

        this.#empty.hidden = ingredients.length > 0;
    }
}

if (!customElements.get('ingredient-list')) {
    customElements.define('ingredient-list', IngredientList);
}