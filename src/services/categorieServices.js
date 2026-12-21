import { api } from "../config/api";

export const getCategoriesService = () => api.get("/categories");
export const getCategoryByIdService = id => api.get(`/categories/${id}`);
