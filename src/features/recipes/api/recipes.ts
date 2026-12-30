import axios from "axios";

import { API_URL } from "@/config/api";

import type { Recipe } from "../types";

const getAllRecipes = async (): Promise<Recipe[]> => {
  try {
    const response = await axios.get<Recipe[]>(`${API_URL}/recipes`);
    // Without a backend address, the web server answers with the app's own page
    if (!Array.isArray(response.data)) {
      throw new Error("The backend did not return a list of recipes");
    }
    return response.data;
  } catch (error) {
    console.error("Error from getRecipes");
    console.error(error);
    throw new Error("Network response was not ok");
  }
};

const getRecipeById = async (id: string | undefined): Promise<Recipe> => {
  try {
    const response = await axios.get<Recipe>(`${API_URL}/recipes/${id}`);
    return response.data;
  } catch (error) {
    console.error("Error from getRecipeById");
    console.error(error);
    throw new Error("Network response was not ok");
  }
};

export { getAllRecipes, getRecipeById };
