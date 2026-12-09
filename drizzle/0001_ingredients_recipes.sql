CREATE TYPE "public"."base_unit" AS ENUM('g', 'ml', 'stk', 'boks', 'pk', 'fedd', 'bunt');--> statement-breakpoint
CREATE TYPE "public"."unit" AS ENUM('g', 'kg', 'krm', 'ts', 'ss', 'ml', 'dl', 'l', 'stk', 'boks', 'pk', 'fedd', 'bunt');--> statement-breakpoint
CREATE TABLE "ingredients" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"household_id" uuid NOT NULL,
	"name" text NOT NULL,
	"base_unit" "base_unit" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ingredients_id_householdId_unique" UNIQUE("id","household_id")
);
--> statement-breakpoint
CREATE TABLE "recipe_ingredients" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"household_id" uuid NOT NULL,
	"recipe_id" uuid NOT NULL,
	"ingredient_id" uuid NOT NULL,
	"quantity" numeric(12, 3),
	"unit" "unit" NOT NULL,
	"position" integer NOT NULL,
	CONSTRAINT "recipe_ingredients_recipeId_ingredientId_unique" UNIQUE("recipe_id","ingredient_id")
);
--> statement-breakpoint
CREATE TABLE "recipes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"household_id" uuid NOT NULL,
	"name" text NOT NULL,
	"servings" integer NOT NULL,
	"instructions" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "recipes_id_householdId_unique" UNIQUE("id","household_id")
);
--> statement-breakpoint
ALTER TABLE "ingredients" ADD CONSTRAINT "ingredients_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recipe_ingredients" ADD CONSTRAINT "recipe_ingredients_recipe_id_household_id_recipes_id_household_id_fk" FOREIGN KEY ("recipe_id","household_id") REFERENCES "public"."recipes"("id","household_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recipe_ingredients" ADD CONSTRAINT "recipe_ingredients_ingredient_id_household_id_ingredients_id_household_id_fk" FOREIGN KEY ("ingredient_id","household_id") REFERENCES "public"."ingredients"("id","household_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recipes" ADD CONSTRAINT "recipes_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "ingredients_household_name_unique" ON "ingredients" USING btree ("household_id",lower("name"));--> statement-breakpoint
CREATE INDEX "recipe_ingredients_ingredient_id_index" ON "recipe_ingredients" USING btree ("ingredient_id");--> statement-breakpoint
CREATE INDEX "recipes_household_id_index" ON "recipes" USING btree ("household_id");