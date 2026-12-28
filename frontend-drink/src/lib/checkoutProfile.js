export function billingFields(profile, user) {
  return {
    name: profile?.fullName || user?.name || '',
    documentId: profile?.documentId || '',
    phone: profile?.phone || '',
    birthDate: profile?.birthDate || '',
  }
}

export async function saveBillingChanges(auth, form) {
  const profile = auth.customerProfile
  const saved = billingFields(profile, auth.user)
  if (profile?.isCheckoutProfileComplete && Object.keys(saved).every(key => saved[key] === form[key])) {
    return true
  }

  const result = await auth.completeAgeProfile({ ...form })
  if (!result) return false
  // The updated session omits the document, birth date and saved addresses.
  return Boolean(await auth.loadCustomerProfile())
}
