import { revalidatePath } from "next/cache";

export function revalidateFinance() {
  revalidatePath("/", "layout");
  revalidatePath("/dashboard");
  revalidatePath("/wallet");
  revalidatePath("/expenses");
  revalidatePath("/income");
  revalidatePath("/investments");
  revalidatePath("/payables");
  revalidatePath("/debts");
  revalidatePath("/bills");
  revalidatePath("/settings");
}
