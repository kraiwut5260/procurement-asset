import { ok } from "@/lib/api";
import { db, employeeWithDept, budgetWithRels } from "@/lib/db";

export async function GET() {
  const data = db();
  return ok({
    categories: data.categories.filter((x) => x.isActive).sort((a, b) => a.name.localeCompare(b.name)),
    types: data.types.filter((x) => x.isActive).sort((a, b) => a.name.localeCompare(b.name)),
    brands: data.brands.filter((x) => x.isActive).sort((a, b) => a.name.localeCompare(b.name)),
    units: data.units.filter((x) => x.isActive).sort((a, b) => a.name.localeCompare(b.name)),
    vendors: data.vendors.filter((x) => x.isActive).sort((a, b) => a.name.localeCompare(b.name)),
    departments: data.departments
      .filter((x) => x.isActive)
      .sort((a, b) => a.name.localeCompare(b.name)),
    employees: data.employees
      .filter((x) => x.isActive)
      .sort((a, b) => a.code.localeCompare(b.code))
      .map(employeeWithDept),
    budgets: data.budgets.filter((x) => x.isActive).map(budgetWithRels),
    fiscalYears: data.fiscalYears
      .filter((x) => x.isActive)
      .sort((a, b) => b.year - a.year),
  });
}
