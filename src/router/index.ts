import { createRouter, createWebHistory } from 'vue-router';

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      name: 'home',
      component: () => import('@/views/HomeLauncherView.vue'),
      meta: { title: "Kopito's Helados — Centro de Control" },
    },
    {
      path: '/monitor-1',
      name: 'monitor-1',
      component: () => import('@/views/Monitor1View.vue'),
      meta: { title: "Kopito's — Monitor 1 (Carta de Sabores)", fullscreenSignage: true },
    },
    {
      path: '/monitor-2',
      name: 'monitor-2',
      component: () => import('@/views/Monitor2View.vue'),
      meta: { title: "Kopito's — Monitor 2 (Precios y Promos)", fullscreenSignage: true },
    },
    {
      path: '/admin',
      name: 'admin',
      component: () => import('@/views/AdminView.vue'),
      meta: { title: "Kopito's — Administración de Cartelería" },
    },
    {
      path: '/pos',
      name: 'pos',
      component: () => import('@/views/PosView.vue'),
      meta: { title: "Kopito's — Punto de Venta (POS)" },
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: '/',
    },
  ],
});

router.afterEach((to) => {
  if (typeof to.meta?.title === 'string') {
    document.title = to.meta.title;
  }
});

export default router;
