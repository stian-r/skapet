import {
  index,
  layout,
  type RouteConfig,
  route,
} from "@react-router/dev/routes";

export default [
  layout("routes/auth-layout.tsx", [
    route("logg-inn", "routes/login.tsx"),
    route("registrer", "routes/register.tsx"),
  ]),
  route("logg-ut", "routes/logout.tsx"),
  layout("routes/app-layout.tsx", [
    index("routes/home.tsx"),
    route("uke", "routes/week.tsx"),
    route("uke/:date", "routes/meal-plan-day.tsx"),
    route("handleliste", "routes/shopping.tsx"),
    route("kjoleskap", "routes/inventory.tsx"),
    route("oppskrifter", "routes/recipes.tsx"),
    route("oppskrifter/ny", "routes/recipe-new.tsx"),
    route("oppskrifter/:recipeId", "routes/recipe.tsx"),
    route("oppskrifter/:recipeId/rediger", "routes/recipe-edit.tsx"),
    route("husstand", "routes/household.tsx"),
  ]),
] satisfies RouteConfig;
