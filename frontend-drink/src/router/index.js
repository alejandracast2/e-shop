import { createRouter, createWebHistory } from 'vue-router'

const home = () => import("../views/home.vue");
const products = () => import("../views/Products.vue");
const favorites = () => import("../views/Favorites.vue");
const account = () => import("../views/Account.vue");

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  scrollBehavior(to, from, saved) {
    if (saved) return saved
    if (to.path !== from.path || to.query.category !== from.query.category) return { top: 0 }
  },
  routes: [
    { path: '/ayuda', name: 'help', component: () => import('../views/Help.vue') },
    {
      path: "/",
      name: "home",
      component: home,
    },
    {
      path: "/products",
      name: "products",
      component: products,
    },
    {
      path: "/favorites",
      name: "favorites",
      component: favorites,
    },
    {
      path: "/account/addresses",
      name: "addresses",
      component: account,
    },
    {
      path: "/account/orders",
      name: "orders",
      component: account,
    },
    {
      path: "/account",
      name: "account",
      component: account,
    }
  ],
})

export default router
