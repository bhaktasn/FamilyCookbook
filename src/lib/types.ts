export type Family = {
  id: string;
  parent_family_id: string | null;
  name: string;
  description: string | null;
  lunch_servings: number;
  dinner_servings: number;
  meal_prep_email_day: number;
  meal_prep_email_time: string;
  timezone: string;
  created_by: string;
};

export type Recipe = {
  id: string;
  family_id: string;
  created_by: string;
  title: string;
  description: string | null;
  servings: number;
  prep_minutes: number | null;
  cook_minutes: number | null;
  cover_image_path: string | null;
  is_meal_prep: boolean;
  meal_prep_lunch: boolean;
  meal_prep_dinner: boolean;
  profiles?: { full_name: string | null; email: string | null } | null;
  families?: { name: string } | null;
};

export type Ingredient = {
  id: string;
  recipe_id: string;
  section: string | null;
  name: string;
  quantity: number | null;
  unit: string | null;
  sort_order: number;
};

export type Step = {
  id: string;
  recipe_id: string;
  instruction: string;
  image_path: string | null;
  sort_order: number;
};
