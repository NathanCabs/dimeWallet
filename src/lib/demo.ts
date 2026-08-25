export function isDemoOwner(userId: string | null | undefined) {
  const owner = process.env.DEMO_OWNER_USER_ID?.trim();
  return Boolean(owner && userId && userId === owner);
}
