/**
 * Decides what a customer's wishlist should be right after sign-in.
 * - `storedOwner`: who the list kept in this browser belongs to: 'guest' (anonymous/guest session) or an account id.
 * - `owner`: who has just signed in ('guest' for an anonymous session, otherwise the account id).
 * The browser's copy is only merged when it is a guest list. A list that belonged to another account is never copied in,
 * and the saved list of the same account is the source of truth (so items removed elsewhere stay removed).
 */
export function resolveWishlist(storedOwner: string, owner: string, server: string[], local: string[]): { ids: string[]; toUpload: string[] } {
  if (storedOwner === 'guest') {
    const have = new Set(server);
    return { ids: [...new Set([...server, ...local])], toUpload: owner === 'guest' ? [] : local.filter((id) => !have.has(id)) };
  }
  return { ids: [...server], toUpload: [] };
}
