import './recipe-view.js';
import './ingredient-view.js';
import MealMateModel from './model.js';
import { MealMateController } from './controller.js';
import './week-plan-view.js';
import './shopping-list-view.js';

const model = new MealMateModel();

document.querySelector('recipe-list').model = model;
document.querySelector('ingredient-list').model = model;
document.querySelector('week-plan').model = model;
document.querySelector('shopping-list').model = model;

new MealMateController(model).init();