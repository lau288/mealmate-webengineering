import { cloneTemplate } from './template.js';

export class WeekPlanItem extends HTMLElement {
    #data;
    #details;
    #deleteButton;

    constructor() {
        super();

        this.attachShadow({ mode: 'open' })
            .append(cloneTemplate('week-plan-item-template'));

        this.#details = this.shadowRoot.querySelector('.details');
        this.#deleteButton = this.shadowRoot.querySelector('.delete');

        this.#deleteButton.addEventListener('click', () => {
            this.dispatchEvent(new CustomEvent('delete-week-plan-entry', {
                detail: { id: this.#data.entry.id },
                bubbles: true,
                composed: true
            }));
        });
    }

    set data(data) {
        this.#data = data;
        this.#render();
    }

    #render() {
        this.#details.textContent =
            `${this.#data.entry.day} · ${this.#data.entry.meal} · ${this.#data.recipe.title}`;
    }
}

if (!customElements.get('week-plan-item')) {
    customElements.define('week-plan-item', WeekPlanItem);
}

export class WeekPlan extends HTMLElement {
    #model = null;
    #bound = false;
    #list;
    #empty;

    #handler = () => this.#render();

    constructor() {
        super();

        this.attachShadow({ mode: 'open' })
            .append(cloneTemplate('week-plan-template'));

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
        this.#model.addEventListener('week-plan-added', this.#handler);
        this.#model.addEventListener('week-plan-removed', this.#handler);
        this.#model.addEventListener('recipe-removed', this.#handler);
        this.#model.addEventListener('recipe-updated', this.#handler);
        this.#bound = true;
        this.#render();
    }

    #unbind() {
        if (!this.#model || !this.#bound) return;

        this.#model.removeEventListener('week-plan-added', this.#handler);
        this.#model.removeEventListener('week-plan-removed', this.#handler);
        this.#model.removeEventListener('recipe-removed', this.#handler);
        this.#model.removeEventListener('recipe-updated', this.#handler);
        this.#bound = false;
    }

    #render() {
        const entries = this.#model.getWeekPlan();

        this.#list.replaceChildren(...entries.map((entry) => {
            const item = document.createElement('week-plan-item');
            const recipe = this.#model.getAllRecipes()
                .find((currentRecipe) => currentRecipe.id === entry.recipeId);

            item.data = { entry, recipe };
            return item;
        }));

        this.#empty.hidden = entries.length > 0;
    }
}

if (!customElements.get('week-plan')) {
    customElements.define('week-plan', WeekPlan);
}