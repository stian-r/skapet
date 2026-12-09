import {
  index,
  layout,
  type RouteConfig,
  route,
} from "@react-router/dev/routes";

export default [
  layout("routes/app-layout.tsx", [
    index("routes/home.tsx"),
    route("uke", "routes/week.tsx"),
    route("handleliste", "routes/shopping.tsx"),
    route("kjoleskap", "routes/inventory.tsx"),
    route("oppskrifter", "routes/recipes.tsx"),
  ]),
] satisfies RouteConfig;
