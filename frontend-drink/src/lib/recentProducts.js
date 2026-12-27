import { storefrontEnvironment as store } from './storefrontApi'

const key = 'cantina:recent:' + (store.storeId || store.storeSlug || 'default')

export function recentIds() {
  try {
    const ids = JSON.parse(localStorage.getItem(key))
    return Array.isArray(ids) ? ids.filter(id => typeof id === 'string').slice(0, 8) : []
  } catch {
    return []
  }
}

export function rememberProduct(id) {
  try {
    localStorage.setItem(key, JSON.stringify([id, ...recentIds().filter(item => item !== id)].slice(0, 8)))
  } catch {
    // El catálogo también funciona con el almacenamiento local bloqueado.
  }
}
