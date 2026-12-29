import { cloneTemplate } from './template.js';

export class ShoppingItem extends HTMLElement {
    #data;
    #check;
    #name;
    #amount;

    constructor() {
        super();

        this.attachShadow({ mode: 'open' })
            .append(cloneTemplate('shopping-item-template'));

        this.#check = this.shadowRoot.querySelector('.check');
        this.#name = this.shadowRoot.querySelector('.name');
        this.#amount = this.shadowRoot.querySelector('.amount');

        this.#check.addEventListener('change', () => {
            this.dispatchEvent(new CustomEvent('toggle-shopping-item', {
                detail: { ingredientId: this.#data.ingredientId },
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
        this.#check.checked = this.#data.checked;
        this.#name.textContent = this.#data.name;
        this.#name.className = this.#data.checked ? 'name checked' : 'name';
        this.#amount.textContent =
            `${this.#data.amount} ${this.#data.unit}`;
    }
}

if (!customElements.get('shopping-item')) {
    customElements.define('shopping-item', ShoppingItem);
}

export class ShoppingList extends HTMLElement {
    #model = null;
    #bound = false;
    #list;
    #empty;

    #handler = () => this.#render();

    constructor() {
        super();

        this.attachShadow({ mode: 'open' })
            .append(cloneTemplate('shopping-list-template'));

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
        this.#model.addEventListener('recipe-added', this.#handler);
        this.#model.addEventListener('recipe-updated', this.#handler);
        this.#model.addEventListener('recipe-removed', this.#handler);
        this.#model.addEventListener('ingredient-updated', this.#handler);
        this.#model.addEventListener('ingredient-removed', this.#handler);
        this.#model.addEventListener('shopping-item-updated', this.#handler);
        this.#bound = true;
        this.#render();
    }

    #unbind() {
        if (!this.#model || !this.#bound) return;

        this.#model.removeEventListener('week-plan-added', this.#handler);
        this.#model.removeEventListener('week-plan-removed', this.#handler);
        this.#model.removeEventListener('recipe-added', this.#handler);
        this.#model.removeEventListener('recipe-updated', this.#handler);
        this.#model.removeEventListener('recipe-removed', this.#handler);
        this.#model.removeEventListener('ingredient-updated', this.#handler);
        this.#model.removeEventListener('ingredient-removed', this.#handler);
        this.#model.removeEventListener('shopping-item-updated', this.#handler);
        this.#bound = false;
    }

    #render() {
        const items = this.#model.getShoppingList();

        this.#list.replaceChildren(...items.map((data) => {
            const item = document.createElement('shopping-item');
            item.data = data;
            return item;
        }));

        this.#empty.hidden = items.length > 0;
    }
}

if (!customElements.get('shopping-list')) {
    customElements.define('shopping-list', ShoppingList);
}