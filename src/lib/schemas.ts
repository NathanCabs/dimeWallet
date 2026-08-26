import { z } from "zod";
import { ACCOUNT_COLOR_KEYS } from "@/lib/account-presets";
import { ACCOUNT_KINDS, BILL_KINDS, DEBT_KINDS } from "@/types/finance";

const optionalId = z.preprocess(
  (v) => (v === "" || v === null || v === undefined ? undefined : v),
  z.string().uuid().optional()
);

const requiredAccountId = z
  .string()
  .min(1, "Pick an account")
  .uuid("Pick an account");

const label = z.string().trim().min(1, "This field is required").max(60);

const hexColor = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

export const expenseSchema = z.object({
  amount: z.coerce.number().positive("Amount must be greater than 0"),
  category: label,
  note: z.string().max(200).optional().or(z.literal("")),
  date: z.string().min(1, "Date is required"),
  account_id: requiredAccountId,
  bill_id: optionalId,
});

export const incomeSchema = z.object({
  amount: z.coerce.number().positive("Amount must be greater than 0"),
  source: label,
  note: z.string().max(200).optional().or(z.literal("")),
  date: z.string().min(1, "Date is required"),
  account_id: requiredAccountId,
});

export const accountSchema = z
  .object({
    name: z.string().min(1, "Name is required").max(60),
    icon: z.string().min(1).max(32),
    color: z
      .string()
      .min(1)
      .max(32)
      .refine(
        (value) =>
          hexColor.test(value) ||
          (ACCOUNT_COLOR_KEYS as readonly string[]).includes(value),
        "Pick a valid color"
      ),
    account_kind: z.enum(ACCOUNT_KINDS),
    starting_balance: z.coerce.number().min(0, "Balance cannot be negative"),
    credit_limit: z.preprocess(
      (v) => (v === "" || v === null || v === undefined ? undefined : v),
      z.coerce.number().min(0).optional()
    ),
    due_day: z.preprocess(
      (v) => (v === "" || v === null || v === undefined ? undefined : v),
      z.coerce.number().int().min(1).max(31).optional()
    ),
    statement_day: z.preprocess(
      (v) => (v === "" || v === null || v === undefined ? undefined : v),
      z.coerce.number().int().min(1).max(31).optional()
    ),
    due_offset_days: z.preprocess(
      (v) => (v === "" || v === null || v === undefined ? undefined : v),
      z.coerce.number().int().min(0).optional()
    ),
    min_payment: z.preprocess(
      (v) => (v === "" || v === null || v === undefined ? undefined : v),
      z.coerce.number().min(0).optional()
    ),
    installments_total: z.preprocess(
      (v) => (v === "" || v === null || v === undefined ? undefined : v),
      z.coerce.number().int().min(1).optional()
    ),
    installments_remaining: z.preprocess(
      (v) => (v === "" || v === null || v === undefined ? undefined : v),
      z.coerce.number().int().min(0).optional()
    ),
  })
  .superRefine((data, ctx) => {
    const credit = data.account_kind !== "cash";
    if (credit && data.credit_limit == null) {
      ctx.addIssue({
        code: "custom",
        message: "Credit limit is required",
        path: ["credit_limit"],
      });
    }
    const total = data.installments_total;
    const remaining = data.installments_remaining;
    if (total != null && remaining != null && remaining > total) {
      ctx.addIssue({
        code: "custom",
        message: "Remaining cannot exceed total installments",
        path: ["installments_remaining"],
      });
    }
  });

export const profileSchema = z.object({
  country: z.string().min(2).max(8),
  currency: z.string().min(3).max(8),
});

export const investmentSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  type: label,
  value: z.coerce.number().positive("Value must be greater than 0"),
  note: z.string().max(200).optional().or(z.literal("")),
});

export const debtSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  kind: z.enum(DEBT_KINDS),
  balance: z.coerce.number().positive("Balance must be greater than 0"),
  interest_rate: z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? undefined : v),
    z.coerce.number().min(0).max(100).optional()
  ),
  min_payment: z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? undefined : v),
    z.coerce.number().min(0).optional()
  ),
  due_day: z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? undefined : v),
    z.coerce.number().int().min(1).max(31).optional()
  ),
});

export const billSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  kind: z.enum(BILL_KINDS),
  amount: z.coerce.number().positive("Amount must be greater than 0"),
  due_date: z.string().min(1, "Due date is required"),
  is_recurring: z.boolean(),
  is_paid: z.boolean(),
});

export const authSchema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const transferSchema = z.object({
  from_account_id: z.string().uuid("Pick an account to pay from"),
  to_account_id: z.string().uuid("Pick a credit account"),
  amount: z.coerce.number().positive("Amount must be greater than 0"),
  date: z.string().min(1, "Date is required"),
  note: z.string().max(200).optional().or(z.literal("")),
});

export type ExpenseFormValues = z.infer<typeof expenseSchema>;
export type IncomeFormValues = z.infer<typeof incomeSchema>;
export type InvestmentFormValues = z.infer<typeof investmentSchema>;
export type DebtFormValues = z.infer<typeof debtSchema>;
export type BillFormValues = z.infer<typeof billSchema>;
export type AccountFormValues = z.infer<typeof accountSchema>;
export type TransferFormValues = z.infer<typeof transferSchema>;
export type ProfileFormValues = z.infer<typeof profileSchema>;
